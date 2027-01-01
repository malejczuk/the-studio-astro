# Makes src/towns.tsv: cities and towns everywhere, and villages and hamlets in the countries named in SMALL, from
# Overture Maps' divisions (src/divisions.parquet), which come from OpenStreetMap. places.py adds the ones it lacks.
import duckdb

SMALL = "('CA')"  # all of the world's villages and hamlets would be 3.3 million places, too many for a phone
duckdb.sql(f"""
copy (
  select country, coalesce(region, ''), coalesce(names.common['en'], names."primary") as name,
    round(bbox.ymin, 4), round(bbox.xmin, 4), class
  from 'src/divisions.parquet'
  where subtype = 'locality' and name is not null
    and (class in ('city', 'town') or country in {SMALL} and class in ('village', 'hamlet'))
  order by case class when 'city' then 0 when 'town' then 1 when 'village' then 2 else 3 end, country, name, id
) to 'src/towns.tsv' (delimiter '\t', header false, quote '')
""")
