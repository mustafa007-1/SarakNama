"""Trains both models, tests them on a later year, and writes the files the website reads.

    python ml/train.py path/to/RTA.csv

1. Learn from January 2020 to December 2022, choosing the tree count on the second half of 2022.
2. Test on January to July 2023, which neither model has seen.
3. Refit the same recipe on every record and export it. The published scores are from step 2.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, log_loss, roc_auc_score
from xgboost import XGBClassifier

sys.path.insert(0, str(Path(__file__).parent))
from features import AGE_KEYS, CAUSE_KEYS, FEATURES, VEHICLES, WEATHERS, load, matrix  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web/public/data"
SMALLEST_GROUP = 10  # smaller groups are never published, so no single person can be picked out
SEED = 7


def plain():
    return LogisticRegression(C=0.3, max_iter=5000)


def trees(rounds, early=None):
    return XGBClassifier(
        n_estimators=rounds, max_depth=3, learning_rate=0.03, subsample=0.8, colsample_bytree=0.6, min_child_weight=10,
        objective="multi:softprob", eval_metric="mlogloss", early_stopping_rounds=early, n_jobs=2, random_state=SEED,
    )


def measures(y, p):
    hurt, died = y > 0, y == 2
    order = np.argsort(-p[:, 2])
    top = order[: len(y) // 10]
    return {
        "auc_died": roc_auc_score(died, p[:, 2]),
        "auc_serious": roc_auc_score(hurt, p[:, 1] + p[:, 2]),
        "ap_died": average_precision_score(died, p[:, 2]),
        "log_loss": log_loss(y, p, labels=[0, 1, 2]),
        "deaths_in_top_tenth": died[top].sum() / died.sum(),
        "expected_died": p[:, 2].mean() * 1000,
        "expected_serious": p[:, 1].mean() * 1000,
    }


def with_ranges(y, p, groups, draws=1000):
    """95% ranges from redrawing whole emergencies, because people in one crash are not independent."""
    rng = np.random.default_rng(SEED)
    _, code = np.unique(groups, return_inverse=True)
    rows = np.split(np.argsort(code, kind="stable"), np.cumsum(np.bincount(code))[:-1])
    runs = []
    for _ in range(draws):
        i = np.concatenate([rows[k] for k in rng.integers(0, len(rows), len(rows))])
        runs.append(measures(y[i], p[i]))
    point = measures(y, p)
    return {k: {"value": round(float(v), 4), "low": round(float(np.percentile([r[k] for r in runs], 2.5)), 4),
                "high": round(float(np.percentile([r[k] for r in runs], 97.5)), 4)} for k, v in point.items()}


def calibration(y, p, k, edges):
    """Of the people given a chance in each band, how many really had that outcome?"""
    out = []
    band = np.digitize(p[:, k], edges)
    for b in range(len(edges) + 1):
        m = band == b
        if m.sum() >= 50:
            out.append({"people": int(m.sum()), "said": round(float(p[m, k].mean() * 1000), 1), "was": round(float((y[m] == k).mean() * 1000), 1)})
    return out


def export_trees(model):
    """Every split asks "is this 0/1 input set?", so a tree is a nested list: [input, answer if not, answer if set]."""
    booster = model.get_booster()
    booster.feature_names = [str(i) for i in range(len(FEATURES))]

    def walk(n):
        if "leaf" in n:
            return round(n["leaf"], 6)
        kids = {c["nodeid"]: c for c in n["children"]}
        assert 0 < n["split_condition"] <= 1, "a split on something that is not 0/1"
        return [int(n["split"]), walk(kids[n["yes"]]), walk(kids[n["no"]])]

    rounds = [walk(json.loads(t)) for t in booster.get_dump(dump_format="json")]
    base = json.loads(booster.save_config())["learner"]["learner_model_param"]["base_score"]
    base = [float(v) for v in base.strip("[]").split(",")]
    return {"base": base if len(base) == 3 else base * 3, "trees": rounds}


def group(d):
    n = len(d)
    return {"n": n, "serious": int((d.outcome == 1).sum()), "died": int((d.outcome == 2).sum())}


def patterns(d):
    """Counts for the charts, for everyone and for each group a visitor can choose."""
    night = (d.hour < 6) | (d.hour >= 18)
    segments = {"all": d.index == d.index, **{v: d[v] > 0 for v in VEHICLES}, "female": d.female == 1, "male": d.female == 0,
                **{f"age_{a}": d.age == a for a in AGE_KEYS}, "night": night, "day": ~night, "rainy": d.weather == "rainy"}
    out = {}
    for name, m in segments.items():
        s = d[m]
        by = lambda col, keys: [group(s[s[col] == k]) for k in keys]  # noqa: E731
        out[name] = {
            **group(s), "emergencies": int(s.emergency.nunique()),
            "hour": by("hour", range(24)), "weekday": by("weekday", range(7)), "month": by("month", range(1, 13)),
            "age": by("age", AGE_KEYS), "cause": by("cause", CAUSE_KEYS), "weather": by("weather", WEATHERS),
            "vehicle": [group(s[s[v] > 0]) for v in VEHICLES],
            "response": {"median": float(s.response.median()), "within7": round(float((s.response.dropna() <= 7).mean()), 4)},
            "grid": pd.crosstab(s.weekday, s.hour).reindex(index=range(7), columns=range(24), fill_value=0).to_numpy().tolist(),
        }
    return out


def hide_small(node):
    """Groups under SMALLEST_GROUP lose their outcome counts. The number of people stays."""
    if isinstance(node, dict):
        if "died" in node and node["n"] < SMALLEST_GROUP:
            node["serious"] = node["died"] = None
        for v in node.values():
            hide_small(v)
    elif isinstance(node, list):
        for v in node:
            hide_small(v)
    return node


def alike(d):
    """What really happened to people in crashes with the same vehicles, by day and by night."""
    names = list(VEHICLES)
    key = sum((d[v] > 0).astype(int) * 2**i for i, v in enumerate(names))
    night = ((d.hour < 6) | (d.hour >= 18)).astype(int)
    out = {}
    for (k, n), s in d.groupby([key, night]):
        if len(s) >= SMALLEST_GROUP:
            g = group(s)
            out[f"{k}-{n}"] = [g["n"], g["serious"], g["died"]]
    return out


def made_up(n):
    """Random inputs that belong to nobody, so no real record is published with the tests."""
    rng = np.random.default_rng(SEED)
    d = pd.DataFrame({"hour": rng.integers(0, 24, n), "weekday": rng.integers(0, 7, n), "month": rng.integers(1, 13, n), "weather": rng.choice(WEATHERS, n),
                      "age": rng.choice(AGE_KEYS, n), "female": rng.integers(0, 2, n), "cause": rng.choice(CAUSE_KEYS, n), "people": rng.integers(1, 5, n)})
    for v in VEHICLES:
        d[v] = rng.choice([0, 1, 2], n, p=[0.75, 0.18, 0.07])
    return d


def main(path):
    d = load(path)
    X, y = matrix(d), d.outcome.to_numpy()
    learn, choose, test = d.time < "2022-07-01", (d.time >= "2022-07-01") & (d.time < "2023-01-01"), d.time >= "2023-01-01"
    learn, choose, test = learn.to_numpy(), choose.to_numpy(), test.to_numpy()
    before = learn | choose

    stop = trees(1500, early=60).fit(X[learn], y[learn], eval_set=[(X[choose], y[choose])], verbose=False)
    rounds = int(stop.best_iteration + 1)
    answers = {
        "plain": plain().fit(X[before], y[before]).predict_proba(X[test]),
        "trees": trees(rounds).fit(X[before], y[before]).predict_proba(X[test]),
        "average": np.tile(np.bincount(y[before]) / before.sum(), (test.sum(), 1)),
    }
    answers["both"] = (answers["plain"] + answers["trees"]) / 2
    groups = d.emergency[test].to_numpy()
    scores = {k: with_ranges(y[test], p, groups) for k, p in answers.items()}
    scores["average"] = {"log_loss": scores["average"]["log_loss"]}  # the same answer for everybody cannot rank people
    both = answers["both"]

    # Which inputs matter: shuffle one topic at a time in the test year and see how far the score falls.
    topics = {"vehicles": ["has_", "two_motorbikes", "bike_and_heavy", "heavy_at_night"], "time": ["hours_", "heavy_at_night"], "cause": ["cause_"], "age": ["age_"],
              "people": ["people_"], "season": ["season_"], "weather": ["weather_"], "sex": ["female"], "weekend": ["weekend"]}
    a, b = plain().fit(X[before], y[before]), trees(rounds).fit(X[before], y[before])
    rng, importance = np.random.default_rng(SEED), {}
    full = measures(y[test], both)
    for topic, heads in topics.items():
        cols = [i for i, f in enumerate(FEATURES) if any(f.startswith(h) for h in heads)]
        drops = []
        for _ in range(20):
            Z = X[test].copy()
            Z[:, cols] = Z[rng.permutation(len(Z))][:, cols]
            m = measures(y[test], (a.predict_proba(Z) + b.predict_proba(Z)) / 2)
            drops.append([full["auc_died"] - m["auc_died"], full["auc_serious"] - m["auc_serious"]])
        importance[topic] = [round(float(v), 4) for v in np.mean(drops, 0)]

    final_plain, final_trees = plain().fit(X, y), trees(rounds).fit(X, y)
    OUT.mkdir(parents=True, exist_ok=True)
    dump = lambda name, v: (OUT / name).write_text(json.dumps(v, separators=(",", ":")), encoding="utf-8")  # noqa: E731
    dump("model.json", {
        "features": FEATURES, "people": len(d), "died": int((y == 2).sum()),
        "plain": {"intercept": np.round(final_plain.intercept_, 6).tolist(), "weights": np.round(final_plain.coef_, 6).tolist()},
        "boosted": export_trees(final_trees), "alike": alike(d),
    })
    test_y = y[test]
    dump("patterns.json", {"from": str(d.time.min().date()), "to": str(d.time.max().date()), "vehicles": list(VEHICLES), "causes": CAUSE_KEYS, "ages": AGE_KEYS,
                           "weathers": WEATHERS, "smallest": SMALLEST_GROUP, "segments": hide_small(patterns(d))})
    dump("scores.json", {
        "learn": {"people": int(before.sum()), "from": "2020-01-01", "to": "2022-12-31"},
        "test": {"people": int(test.sum()), "from": "2023-01-01", "to": str(d.time.max().date()), "serious": int((test_y == 1).sum()), "died": int((test_y == 2).sum())},
        "rounds": rounds, "scores": scores, "importance": importance,
        "calibration": {"died": calibration(test_y, both, 2, [0.005, 0.01, 0.02, 0.05, 0.15]), "serious": calibration(test_y, both, 1, [0.17, 0.2, 0.23, 0.27, 0.32])},
    })
    # Answers of the real Python models for made-up inputs. The website's own tests must reproduce them.
    pick = made_up(120)
    Xp = matrix(pick)
    cases = [{"input": {"hour": int(r.hour), "weekday": int(r.weekday), "month": int(r.month), "weather": r.weather, "age": r.age, "female": bool(r.female), "cause": r.cause,
                        "people": int(r.people), "vehicles": {v: int(getattr(r, v)) for v in VEHICLES if getattr(r, v) > 0}},
              "plain": np.round(p, 6).tolist(), "trees": np.round(q, 6).tolist()}
             for r, p, q in zip(pick.itertuples(), final_plain.predict_proba(Xp), final_trees.predict_proba(Xp))]
    fixture = ROOT / "web/src/model/fixtures.json"
    fixture.parent.mkdir(parents=True, exist_ok=True)
    fixture.write_text(json.dumps(cases, separators=(",", ":")), encoding="utf-8")

    for k, s in scores.items():
        print(f"{k:8}", {m: (v["value"], v["low"], v["high"]) for m, v in s.items()})
    print("rounds", rounds, "\nimportance", importance)
    print("calibration", json.dumps(calibration(test_y, both, 2, [0.005, 0.01, 0.02, 0.05, 0.15])), json.dumps(calibration(test_y, both, 1, [0.17, 0.2, 0.23, 0.27, 0.32])))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ROOT / "data/raw/RTA.csv")
