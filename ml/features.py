"""Turns a Rescue 1122 record (or a visitor's choices) into model inputs.

The website repeats this in web/src/model/features.ts. tests/test_parity.py and
web/src/model/model.test.ts hold both versions to the same answers.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

VEHICLES = {  # name used here -> column in RTA.csv (the spelling is the source's own)
    "motorbike": "BikesInvolved",
    "car": "CarsInvolved",
    "rickshaw": "RickshawsInvolved",
    "van": "VansInvolved",
    "bus": "BusesInvolved",
    "truck": "TrucksInvolved",
    "tractor": "TractorInvovled",
    "bicycle": "BicycleInvovled",
    "cart": "CartInvovled",
    "train": "TrainsInvovled",
    "other": "OthersInvolved",
}
AGES = {"<20": "u20", "20-30": "20s", "31-40": "30s", "41-50": "40s", "above 50": "50p"}
AGE_KEYS = list(AGES.values())
WEATHERS = ["sunny", "overcast", "rainy"]
CAUSES = {
    "Over Speed": "speed",
    "Carelessness": "careless",
    "U Turn": "uturn",
    "Wrong Turn": "wrongturn",
    "Tyre Burst": "tyre",
    "One Wheeling": "wheelie",
    "Others": "other",
}
CAUSE_KEYS = list(CAUSES.values())
HOUR_BLOCKS = 8  # three hours each, from midnight
SEASONS = {12: 0, 1: 0, 2: 0, 3: 1, 4: 1, 5: 1, 6: 2, 7: 2, 8: 2, 9: 3, 10: 3, 11: 3}
OUTCOMES = ["minor", "serious", "died"]

# Left out on purpose. InjuryType, PatientStatus and ACCLASS are the answer itself, response time is known only
# afterwards, and schooling says something about a person's income, not about the crash.


def load(path) -> pd.DataFrame:
    """RTA.csv as one tidy row per person."""
    raw = pd.read_csv(path, low_memory=False)
    t = pd.to_datetime(raw["CallTime"], format="%m-%d-%y %H:%M")
    d = pd.DataFrame(
        {
            "time": t,
            "year": t.dt.year,
            "month": t.dt.month,
            "weekday": t.dt.weekday,
            "hour": t.dt.hour,
            "weather": raw["Weather"].str.lower(),
            "age": raw["Age Range"].map(AGES),
            "female": (raw["Gender"] == "Female").astype(int),
            "cause": raw["Cause"].map(CAUSES),
            "people": raw["TotalPatientsInEmergency"],
            "response": raw["responsetime"],
            "injury": raw["InjuryType"],
        }
    )
    for name, column in VEHICLES.items():
        d[name] = raw[column].clip(upper=2)
    died = raw["ACCLASS"] == "Fatal"
    d["outcome"] = np.where(died, 2, np.where(raw["InjuryType"] != "Minor", 1, 0))
    # One emergency can hold several people. Numbers restart, so the call time is part of the key.
    d["emergency"] = raw["Year"].astype(str) + "/" + raw["EcNumber"].astype(str) + "/" + raw["CallTime"]
    if d.drop(columns=["response"]).isna().any().any():
        raise ValueError("RTA.csv holds a value that is not in the lists above")
    return d


FEATURES = (
    [f"hours_{i}" for i in range(HOUR_BLOCKS)]
    + ["weekend"]
    + [f"season_{i}" for i in range(4)]
    + [f"weather_{w}" for w in WEATHERS]
    + [f"age_{a}" for a in AGE_KEYS]
    + ["female"]
    + [f"cause_{c}" for c in CAUSE_KEYS]
    + ["people_2", "people_3plus"]
    + [f"has_{v}" for v in VEHICLES]
    + ["two_motorbikes", "bike_and_heavy", "heavy_at_night"]
)


def matrix(d: pd.DataFrame) -> np.ndarray:
    x = pd.DataFrame(index=d.index)
    for i in range(HOUR_BLOCKS):
        x[f"hours_{i}"] = d["hour"] // (24 // HOUR_BLOCKS) == i
    x["weekend"] = d["weekday"] >= 5
    season = d["month"].map(SEASONS)
    for i in range(4):
        x[f"season_{i}"] = season == i
    for w in WEATHERS:
        x[f"weather_{w}"] = d["weather"] == w
    for a in AGE_KEYS:
        x[f"age_{a}"] = d["age"] == a
    x["female"] = d["female"]
    for c in CAUSE_KEYS:
        x[f"cause_{c}"] = d["cause"] == c
    x["people_2"], x["people_3plus"] = d["people"] == 2, d["people"] >= 3
    for v in VEHICLES:
        x[f"has_{v}"] = d[v] > 0
    heavy = (d["truck"] > 0) | (d["bus"] > 0) | (d["tractor"] > 0)
    night = (d["hour"] < 6) | (d["hour"] >= 18)
    x["two_motorbikes"] = d["motorbike"] >= 2
    x["bike_and_heavy"] = (d["motorbike"] > 0) & heavy
    x["heavy_at_night"] = heavy & night
    return x[FEATURES].to_numpy("float32")
