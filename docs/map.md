# Belluh's own map

Where two people might go, anywhere in the world, and what every place is called in the languages people call it by. Everything Belluh's server
does with a place reads it: the standing date, "find a ramen place in the Mission", the weather, a restaurant's number, the names of the places in photos.

## Why it's ours

On December 27, 2026 nobody could set up a standing date on the live site, and Bella couldn't see the weather or find a place to eat. OpenStreetMap's
search (Nominatim), the main Overpass server and Photon refuse the addresses Supabase's servers call from; the other Overpass server is often "too busy". They
are run by volunteers for people looking at maps, not for a product, and nothing in our tests showed it: from a laptop they all answer.

So once a month the whole planet is taken as open files and what a couple needs is kept in files of our own. A name becomes a point in one small request, what's around it
comes in a few, nobody is waited for, and nobody is told where somebody lives.

## What's in it (December 2026)

| Table | What | Rows |
|---|---|---|
| `names` | cities, neighborhoods, villages, islands, regions, stations, squares, postcodes, by every way people write them | 5.3 million spellings of 3.5 million places |
| `around` | towns and neighborhoods by where they are | 2.7 million |
| `places` | restaurants, bars, cafes, cinemas, museums, parks, viewpoints, florists, bakeries, hotels and 60 more kinds, with cuisine, opening hours, address, site, phone, diets and steps where the map has them | 5.9 million, one in four with hours |

About 390 MB in gzipped blocks. The index says where each block starts, so a lookup fetches some 40 KB of names and a few blocks of 40 KB of places.

## The pieces

- `scripts/map/build.py` makes it, in about eight minutes: from OpenStreetMap as OpenStreetMap US publishes it (Layercake: settlements, points of interest, addresses) and from GeoNames.
  `keys.py` holds how a name is folded and a point becomes a number; `country.mjs` which country a point is in.
- `.github/workflows/map.yml` runs it on the fifth of every month, and when something in `scripts/map` changes on main, and puts the files into the release called `map` of this repository. The files carry the day
  their data is from, and last month's stay, so nobody reads half of one and half of the other.
- `supabase/functions/_shared/ownmap.ts` reads it: `placeCalled` (a name becomes a place), `spotsAround`, `areaPlaces` (what an evening is planned from), `whereIs` (a point becomes a name).
  `MAP_BASE` is where the files are, several separated by commas, best first: any host that answers a request for part of a file will do.
- `supabase/functions/_shared/places.ts` reads what somebody asks for (`wanted`: "a quiet wine bar" is a bar that says wine; "Zuni Cafe" is a name) and weighs what's there (`choose`): how well it fits, how much care the map
  shows for it, how close it is, and whether it's open when they'd go. A place that's closed then isn't offered, unless they asked for it by name.

## How a name is read

- Their own country, their own clock and what's near them count for more, most of all when they say where they live (`home`): "Venice" in Los Angeles is a beach, asked about a trip it's Italy.
- "Kreuzberg, Berlin", "Berlin Kreuzberg", "台北信義區" and "the mission sf" come apart into two names that are near each other, and the one inside the other is meant.
- What was understood is read back under the field ("SoHo, New York City"), and Bella is told the whole of it.
- A street that isn't on the map is its city, and she says so (`rough`). A park, a museum or a station is where it is. What the map doesn't call by that name (下北沢, Wynwood) is looked up on Wikipedia, and believed only when the title has those words and it's in that city.
- `node --experimental-strip-types` with `MAP_BASE` on a real build is how to try a hundred names; the ones that taught us something are in `tests/ownmap.test.ts`.

## Which Chelsea

On December 27 three hundred parts of town that people go out in were asked of the map by the name alone, each by somebody in that country. **52 were somewhere else**: 祇園 was in Hiroshima, 명동 in Changwon, Chelsea in Massachusetts, 梅田 in Tokyo. Nothing had shown it: the list the map was checked with
had 43 names on it, chosen by whoever wrote the code. Three things came of it:

- **`lively` in `build.py`.** A part of town weighs more the more doors there are to open within 700 m of it. Of ten places called Gion, the one people mean when they'd like to go out is the one where there's somewhere to go, and neither a population nor an encyclopedia says that. In Japan, Korea, Taiwan, Hong Kong, China, Singapore and Thailand a station is what the streets around it are called.
- **`_shared/known.ts`.** Two thousand names people use for parts of town in 60 countries, with about where they are: also the ones no map has (Wynwood, Schanzenviertel, 해방촌, "the mission"). Written from memory and then held against the map: 1,450 are on it too, all but 50 within 1.8 km, and each of those was looked at. A name in here counts for somebody in that country and most of all near where they live
  (`around` in `abilities.ts`: the place in their standing date); far away it's a hint. "Fremont" is a part of Seattle to somebody in Seattle and a city to somebody in San Jose.
- **`check.mjs`** asks a new map for all of them, and for 141 more that are written down nowhere (`heldout.mjs`). In December 2026: 2,030 of 2,035 and 138 of 141. When one of the held out is wrong, find out why; don't write it into `known.ts`.

A phone in Melbourne, Salvador or Mumbai has another name for its clock than our list of zones (`Asia/Calcutta`): `sameClock` compares the hours, not the names.

## Halfway between two front doors

`inTheMiddle` takes the point in the middle (over the globe, so also across the date line), looks at the towns and neighborhoods around it, and weighs how evenly far each is from both, how little of a detour, how much of a place it is and
how many doors there are to open within 900 m: Oakland and San Jose meet in Union City, London and Oxford in Maidenhead, Shinjuku and Chiba in Urayasu, Milan and Turin in Vercelli. It's distance, not time: the map has no trains, so nobody is told how long it takes.

## Hours, and days when they don't hold

`hoursOn` gives a day's hours as pairs of minutes; the app writes them the way it's done where somebody lives ("Tue 5:00 – 10:00 PM", "火 17:00～21:30", `src/lib/openHours.ts`). `holidayOn` names the days on which places keep other hours or none, by country. On such a day a
card shows no hours and an evening counts nothing as sure to be open but a park. The moon's holidays are counted a day wide on either side, because the calendar that's built into JavaScript is worked out from the sky and is now and then a day off the one on the wall.

## When it can't be reached

The last answer for that place is used (`date_areas`, 180 days for a name, 30 for what's around it). Without one the open map's own servers are asked, and when they refuse, nobody has looked: the setup says to try again, never "not found",
and Bella says that she can't look just now. She's told never to name places from memory as if she had.

## What stands for it

OpenStreetMap's data is under the Open Database License: our files are made from it, so they are under it too, and say so (`NOTICE.txt` in the release). "Places from OpenStreetMap" stands on every date and under every reply of Bella's that names places.
GeoNames is CC BY 4.0. Both are named in the privacy policy.

## Doing it by hand

```
pip install duckdb numpy scipy pyarrow regex && (cd scripts/map && npm i --no-save @rapideditor/country-coder)
python3 scripts/map/build.py --in /tmp/map-in --out /tmp/map-out        # about 11 GB in, 390 MB out, 5 GB of memory
node scripts/map/serve.mjs /tmp/map-out 4300                            # then MAP_BASE=http://127.0.0.1:4300
```

A new kind of place goes in the lists at the top of `build.py`, and in `KINDS` and `LABEL` in `places.ts`. A new way to fold a name goes in both `keys.py` and `ownmap.ts`: `tests/map-keys.json` holds them to one list.
