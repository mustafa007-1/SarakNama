# District map

`web/public/data/map.json` is made once, from the `ADM3` file for Pakistan at [geoBoundaries](https://www.geoboundaries.org) (`geoBoundaries-PAK-ADM3_simplified.geojson`).

```bash
python scripts/build_map.py geoBoundaries-PAK-ADM3_simplified.geojson build
cd build
npx mapshaper tehsils.json -clean -each 'p=province,d=district' -filter-fields p,d -dissolve p,d + name=units \
  -simplify 22% weighted keep-shapes -clean -o units.json format=geojson
npx mapshaper units.json -filter 'd!=null' + name=districts -each 'id=d' -filter-fields id \
  -target units -dissolve p + name=provinces -each 'id=p' -filter-fields id \
  -target districts,provinces -o map.json format=topojson quantization=20000
```
