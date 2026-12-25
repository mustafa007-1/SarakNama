"""Joins tehsil outlines (geoBoundaries, PBS 2017) into the 37 districts Rescue 1122 reports on, and into provinces.

    python scripts/build_map.py geoBoundaries-PAK-ADM3_simplified.geojson out_dir
    npx mapshaper ...            (the exact command is in scripts/README.md)
"""
import json
import sys
from pathlib import Path

DISTRICTS = {
    "Attock": "ATTOCK,FATEH JANG,HASSANABDAL,HAZRO,JAND,PINDI GHEB",
    "Bahawalnagar": "BAHAWALNAGAR,CHISHTIAN,FORT ABBAS,HAROONABAD,MINCHINABAD",
    "Bahawalpur": "AHMADPUR EAST,BAHAWALPUR,BAHAWALPUR CITY,HASILPUR,KHAIRPUR TAMEWALI,YAZMAN",
    "Bhakkar": "BHAKKAR,DARYA KHAN,KALUR KOT,MANKERA",
    "Chakwal": "CHAKWAL,CHOA SAIDAN SHAH,KALLAR KAHAR,TALA GANG",
    "Chiniot": "BHAWANA,CHINIOT,LALIAN",
    "Dera Ghazi Khan": "DE-EXCLUDED AREA D.G.KHAN,DERA GHAZI KHAN,TAUNSA",
    "Faisalabad": "CHAK JHUMRA,FAISALABAD CITY,FAISALABAD SADDAR,JARANWALA,SAMUNDARI,TANDLIANWALA",
    "Gujranwala": "GUJRANWALA,GUJRANWALA CITY,KAMOKE,NOWSHERA VIRKHAN,WAZIRABAD",
    "Gujrat": "GUJRAT,KHARIAN,SARAI ALAMGIR",
    "Hafizabad": "HAFIZABAD,PINDI BHATTIAN",
    "Jhang": "18-HAZARI,AHMEDPUR SIAL,JHANG,SHORKOT",
    "Jhelum": "DINA,JHELUM,PIND DADAN KHAN,SOHAWA",
    "Kasur": "CHUNIAN,KASUR,KOT RADHA KISHAN,PATTOKI",
    "Khanewal": "JAHANIAN,KABIRWALA,KHANEWAL,MIAN CHANNU",
    "Khushab": "KHUSHAB,NOORPUR,QAIDABAD",
    "Lahore": "LAHORE CANTT,LAHORE CITY",
    "Layyah": "CHAUBARA,KAROR LAL ESAN,LAYYAH",
    "Lodhran": "DUNYA PUR,KARORPACCA,LODHRAN",
    "Mandi Bahauddin": "MALAKWAL,MANDI BAHAUDDIN,PHALIA",
    "Mianwali": "ISAKHEL,MIANWALI,PIPLAN",
    "Multan": "JALALPUR PIRWALA,MULTAN CITY,MULTAN SADDAR,SHUJABAD",
    "Murree": "MURREE,KOTLI SATTIAN",
    "Muzaffargarh": "ALIPUR,JATOI,KOT ADDU,MUZAFFARGARH",
    "Nankana Sahib": "NANKANA SAHAB,SHAH KOT,SHANGLA HILL",
    "Narowal": "NAROWAL,SHAKARGARH,ZAFARWAL",
    "Okara": "DEPALPUR,OKARA,RENALA KHURD",
    "Pakpattan": "ARIFWALA,PAK PATTAN",
    "Rahim Yar Khan": "KHAN PUR,LIAQAT PUR,RAHIM YAR KHAN,SADIQABAD",
    "Rajanpur": "DE-EXCLUDED AREA RAJANPUR,JAMPUR,RAJANPUR,ROJHAN",
    "Rawalpindi": "GUJAR KHAN,KAHUTA,KALLAR SAYYEDAN,RAWALPINDI,TAXILA",
    "Sahiwal": "CHICHAWATNI,SAHIWAL",
    "Sargodha": "BHALWAL,KOT MOMIN,SAHIWAL#2,SARGODHA,SHAHPUR,SILLANWALI",
    "Sheikhupura": "FEROZEWALA,MURIDKE,SAFDARABAD,SHARAK PUR,SHEIKHUPURA",
    "Sialkot": "DASKA,PASRUR,SAMBRIAL,SIALKOT",
    "Toba Tek Singh": "GOJRA,KAMALIA,TOBA TEK SINGH",
    "Vehari": "BUREWALA,MAILSI,VEHARI",
}
# The file lists tehsils province by province: (first name in the block, province)
BLOCKS = [("BAGH", "Azad Jammu and Kashmir"), ("Awaran", "Balochistan"), ("DISPUTED TERRITORY", "Disputed territory"), ("BAR CHAMARKAND", "Khyber Pakhtunkhwa"),
          ("ISLAMABAD", "Islamabad"), ("ASTORE", "Gilgit-Baltistan"), ("ABBOTTABAD", "Khyber Pakhtunkhwa"), ("ATTOCK", "Punjab"), ("Badin", "Sindh"),
          ("Peshawar I", "Khyber Pakhtunkhwa"), ("GADAP TOWN", "Sindh"), ("KAMALIA", "Punjab")]

source, out = json.load(open(sys.argv[1], encoding="utf-8")), Path(sys.argv[2])
where = {t: d for d, names in DISTRICTS.items() for t in names.split(",")}
province, starts, seen, used = None, dict(BLOCKS), {}, set()
for f in source["features"]:
    name = f["properties"]["shapeName"].strip()
    province = starts.get(name, province)
    district = None
    if province == "Punjab":
        seen[name] = seen.get(name, 0) + 1
        key = name if seen[name] == 1 else f"{name}#{seen[name]}"
        district = where[key]
        used.add(key)
    f["properties"] = {"province": province, "district": district}
assert used == set(where), f"tehsils not found: {set(where) - used}"
out.mkdir(parents=True, exist_ok=True)
json.dump(source, open(out / "tehsils.json", "w", encoding="utf-8"))
print(len(source["features"]), "tehsils in", len(DISTRICTS), "districts")
