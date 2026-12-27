#!/usr/bin/env python3
"""Belluh's own map of the world: where two people might go, and what every place is called.

The open map's servers are run by volunteers. Some refuse the addresses our server calls from, the rest are often too
busy, and a couple's evening can't wait for either. So once a month we take the whole planet as open files and keep only
what a couple needs, in a form one small request can read.

  python3 scripts/map/build.py --in /tmp/map-in --out /tmp/map-out

In:   settlements, points of interest and addresses from OpenStreetMap (Layercake, by OpenStreetMap US, ODbL), and
      GeoNames' towns, regions, islands and stations (CC BY 4.0). Fetched when they aren't there yet: about 11 GB.
Out:  index.json, and places, names and around as <table>-<stamp>-<n>.bin: gzipped blocks of JSON, one after the other. The
      index says where each block starts, so whoever asks reads that block alone. The stamp is the day the data is from, so
      a new month never changes a file somebody is still reading. supabase/functions/_shared/ownmap.ts is the reader:
      what a row holds is written there; how a name is folded and a point becomes a number is in keys.py.
The result is a database made from OpenStreetMap, so it is under the ODbL too: NOTICE.txt says so and goes with it.

Needs: duckdb numpy scipy pyarrow regex (pip), and @rapideditor/country-coder (npm) for the borders.
"""
import argparse, gzip, hashlib, json, os, subprocess, sys, time, zipfile
import duckdb, numpy as np, regex
from scipy.spatial import cKDTree
from keys import SHARDS, fold, sample, shard, shorter, zcode

ap = argparse.ArgumentParser()
ap.add_argument('--in', dest='src', required=True)
ap.add_argument('--out', dest='out', required=True)
ap.add_argument('--only', choices=['places', 'names'])
ap.add_argument('--memory', default='5GB')
ap.add_argument('--tidy', action='store_true', help='take each big file away as soon as it has been read (a runner has 14 GB)')
args = ap.parse_args()
SRC, OUT, HERE = os.path.abspath(args.src), os.path.abspath(args.out), os.path.dirname(os.path.abspath(__file__))
os.makedirs(SRC, exist_ok=True); os.makedirs(OUT, exist_ok=True)
T0 = time.time()
# What's written has to be what the server looks for
if json.loads(json.dumps(sample())) != json.load(open(f'{HERE}/../../tests/map-keys.json', encoding='utf-8')): sys.exit('keys.py and tests/map-keys.json disagree: see keys.py')
say = lambda *a: print(f'{time.time() - T0:6.0f}s', *a, flush=True)

LAYERS = 'https://data.openstreetmap.us/layercake/'
GEONAMES = 'https://download.geonames.org/export/dump/'
FILE = 24_000_000                                           # no file is bigger than this, so any static host can keep them
ROWS = 1600                                                 # places in a block: about 60 KB to fetch


def fetch(url, path):
    """A big file in parts, six at a time: one long download is slow and breaks."""
    if os.path.exists(path): return
    size = int(subprocess.run(f"curl -sIL {url} | tr -d '\\r' | awk 'tolower($1)==\"content-length:\"{{n=$2}} END{{print n}}'", shell=True, capture_output=True, text=True).stdout.strip() or 0)
    part, n = 60_000_000, 0
    if size > part:
        n = (size + part - 1) // part
        subprocess.run(f"seq 0 {n - 1} | xargs -P 6 -I{{}} sh -c 'i={{}}; for t in 1 2 3 4 5; do curl -sfL -m 300 -o {path}.p$i -r $((i*{part}))-$((i*{part}+{part}-1)) {url} && exit 0; sleep 3; done; exit 1'", shell=True, check=True)
        with open(path + '.tmp', 'wb') as out:
            for i in range(n):
                with open(f'{path}.p{i}', 'rb') as f:
                    while (b := f.read(1 << 24)): out.write(b)
                os.remove(f'{path}.p{i}')
    else:
        subprocess.run(['curl', '-sfL', '-m', '300', '-o', path + '.tmp', url], check=True)
    if size and os.path.getsize(path + '.tmp') != size: sys.exit(f'{url} came in short')
    os.rename(path + '.tmp', path)
    say('fetched', os.path.basename(path), size)


def done(name):
    if args.tidy: os.remove(f'{SRC}/{name}')


class Blocks:
    """Blocks written one after the other into files no static host minds."""
    def __init__(self, name): self.name, self.n, self.f, self.at, self.table = name, -1, None, FILE, []
    def add(self, value):
        b = gzip.compress(json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0)
        if self.at + len(b) > FILE:
            if self.f: self.f.close()
            self.n += 1; self.at = 0; self.f = open(f'{OUT}/{self.name}-{STAMP}-{self.n}.bin', 'wb')
        self.f.write(b); self.table.append((self.n, self.at, len(b))); self.at += len(b)
    def close(self):
        if self.f: self.f.close()
        # Within a file blocks follow each other, so the lengths and where a new file begins say everything
        return {'sizes': [t[2] for t in self.table], 'first': [next(i for i, t in enumerate(self.table) if t[0] == k) for k in range(self.n + 1)]}


fetch(f'{LAYERS}settlements.parquet', f'{SRC}/settlements.parquet')
# The day the data is from is written in it: its newest change. And what it was made with, in four letters: the same day made another way is
# another map, and a file never changes while somebody reads it
db = duckdb.connect()
STAMP = db.sql(f"select strftime(max(timestamp), '%Y%m%d') from '{SRC}/settlements.parquet'").fetchall()[0][0] + hashlib.sha1(b''.join(open(f'{HERE}/{f}', 'rb').read() for f in ('build.py', 'keys.py'))).hexdigest()[:4]
db.sql(f"set memory_limit='{args.memory}'; set preserve_insertion_order=false; set temp_directory='{SRC}/tmp'")

# ---------- Where two people might go ----------

AMENITY = ['restaurant', 'fast_food', 'cafe', 'ice_cream', 'bar', 'pub', 'biergarten', 'nightclub', 'food_court', 'marketplace', 'cinema', 'theatre', 'arts_centre', 'music_venue', 'planetarium', 'karaoke_box', 'public_bath', 'library']
TOURISM = ['museum', 'gallery', 'viewpoint', 'aquarium', 'zoo', 'theme_park', 'camp_site', 'attraction', 'hotel']
LEISURE = ['park', 'garden', 'bowling_alley', 'ice_rink', 'miniature_golf', 'escape_game', 'amusement_arcade', 'dance', 'spa', 'sauna', 'water_park', 'beach_resort', 'stadium', 'golf_course', 'marina', 'nature_reserve', 'fitness_centre', 'swimming_pool']
SHOP = ['books', 'florist', 'bakery', 'pastry', 'confectionery', 'chocolate', 'jewelry', 'gift', 'wine', 'perfumery', 'art', 'antiques', 'tea', 'coffee', 'pottery', 'cheese', 'music', 'games', 'toys', 'mall', 'garden_centre']
CRAFT = ['brewery', 'winery']
SPORT = ['climbing', 'bowling', 'billiards', 'ice_skating', 'roller_skating', 'karting', 'padel', 'swimming', 'table_tennis', 'trampoline']
sql_list = lambda l: '(' + ','.join(f"'{x}'" for x in l) + ')'


def places():
    fetch(f'{LAYERS}pois.parquet', f'{SRC}/pois.parquet')
    keep = f'{SRC}/keep.parquet'
    db.sql(f"""copy (
      select type, id,
        case when amenity in {sql_list(AMENITY)} then amenity
             when tourism in {sql_list([t for t in TOURISM if t not in ('attraction', 'hotel')])} then tourism
             when leisure in {sql_list(LEISURE)} then leisure
             when "natural" = 'beach' then 'beach'
             when shop in {sql_list(SHOP)} then 'shop:' || shop
             when craft in {sql_list(CRAFT)} then 'craft:' || craft
             when tourism in ('attraction', 'hotel') then tourism
             else coalesce('sport:' || list_filter({SPORT!r}, lambda x: contains(sport, x))[1], 'sports_centre') end k,
        trim(name[1]) n, trim(map_extract_value(names, 'en')[1]) en, cuisine, opening_hours h, website w, phone p, brand is not null or "brand:wikidata" is not null b,
        wikidata is not null q, wikipedia is not null wp, diets, map_extract_value(drinks, 'wine') wine, wheelchair wc, year(timestamp) y,
        (bbox.ymin + bbox.ymax) / 2 lat, (bbox.xmin + bbox.xmax) / 2 lng, greatest(bbox.ymax - bbox.ymin, bbox.xmax - bbox.xmin) size
      from '{SRC}/pois.parquet'
      where bbox.ymin is not null and len(name) > 0 and length(trim(name[1])) between 2 and 80 and coalesce(access, 'yes') not in ('private', 'no')
        and coalesce(lower(opening_hours), '') not in ('off', 'closed') and not regexp_matches(lower(name[1]), '(permanently closed|\\(closed\\)|閉店|閉業|已关闭|폐업)')
        and (amenity in {sql_list([a for a in AMENITY if a != 'fast_food'])}
          or (amenity = 'fast_food' and cuisine is not null and "brand:wikidata" is null)
          or tourism in {sql_list([t for t in TOURISM if t != 'hotel'])}
          or (tourism = 'hotel' and (website is not null or wikidata is not null))
          or leisure in {sql_list(LEISURE)} or leisure = 'sports_centre' or shop in {sql_list(SHOP)} or craft in {sql_list(CRAFT)} or "natural" = 'beach')
    ) to '{keep}' (format parquet, compression zstd)""")
    say('places kept', db.sql(f"select count(*) from '{keep}'").fetchall()[0][0])
    done('pois.parquet'); fetch(f'{LAYERS}addresses.parquet', f'{SRC}/addresses.parquet')
    db.sql(f"""copy (select type, id, "addr:housenumber" no, coalesce("addr:street", "addr:place") st, "addr:full" fu,
        concat_ws('', coalesce("addr:quarter", "addr:suburb"), "addr:neighbourhood", "addr:block_number") jp, "addr:block_number" is not null block
      from '{SRC}/addresses.parquet' a semi join '{keep}' using (type, id)) to '{SRC}/adr.parquet' (format parquet, compression zstd)""")
    say('addresses', db.sql(f"select count(*) from '{SRC}/adr.parquet'").fetchall()[0][0])
    done('addresses.parquet')
    # How much care the map shows for a place, as readArea() counts it: a site, hours, a cuisine, a listing elsewhere.
    # Chains rank below, and so does what nobody has looked at for eight years.
    q = db.sql(f"""
      with a as (select k.*, case when st is not null then st || coalesce('|' || no, '') when fu is not null then fu when block then jp || coalesce('-' || no, '') end adr
        from '{keep}' k left join (select distinct on (type, id) * from '{SRC}/adr.parquet') using (type, id))
      select n, case when en is not null and en <> n then en end en, k, round(lat, 5) lat, round(lng, 5) lng, array_to_string(cuisine[1:4], ',') cu, adr, h,
        case when w like 'http%' then regexp_replace(regexp_replace(w, '^https://', ''), '[?#].*$', '') end w, regexp_replace(split_part(p, ';', 1), '[^0-9+]', '', 'g') p,
        list_filter(['vegetarian', 'vegan', 'halal', 'kosher', 'gluten_free'], lambda x: map_extract_value(diets, x) in ('yes', 'only', 'designated')) d, wine in ('yes', 'served', 'retail') wine, wc,
        (case when w is not null then 2 else 0 end) + (case when q and not b then 3 else 0 end) + (case when wp and not b then 1.5 else 0 end) + (case when len(cuisine) > 0 then 1 else 0 end) + (case when h is not null then 2 else 0 end)
          - (case when b then 4 else 0 end) + (case when y >= {time.gmtime().tm_year - 2} then 0.5 when y <= {time.gmtime().tm_year - 8} then -1.5 else 0 end)
          + (case when k in ('park', 'garden', 'beach') then least(2, size * 200) else 0 end) r
      from a""").to_arrow_table().to_pydict()
    n = len(q['n']); lat, lng = np.array(q['lat'], dtype=float), np.array(q['lng'], dtype=float)
    z = zcode(lat, lng); order = np.argsort(z, kind='stable')
    say('sorted', n)
    out, starts, row = Blocks('places'), [], []
    seen = set()
    TAG = {'vegetarian': 1, 'vegan': 2, 'halal': 4, 'kosher': 8, 'gluten_free': 16}
    # A square never starts in the middle of a block: everything with one number is in the same one
    for c, i in enumerate(order):
        zi = int(z[i])
        if row and len(row) >= ROWS and zi != last:
            out.add(row); row = []; seen = set()
        if not row: starts.append(zi)
        last = zi
        key = (q['n'][i].lower(), round(q['lat'][i], 3), round(q['lng'][i], 3))
        if key in seen: continue
        seen.add(key)
        p = q['p'][i] or ''
        tags = sum(TAG[t] for t in q['d'][i] or []) + (32 if q['wc'][i] == 'yes' else 64 if q['wc'][i] == 'no' else 0) + (128 if q['wine'][i] else 0)
        r = [q['n'][i], q['k'][i], round(q['lat'][i] * 1e5), round(q['lng'][i] * 1e5), round(float(q['r'][i]) * 2) / 2, q['cu'][i] or 0, (q['h'][i] or '')[:220] or 0, (q['adr'][i] or '')[:90] or 0, (q['w'][i] or '')[:110] or 0,
             p if p.startswith('+') and 9 <= len(p) <= 16 else p if 9 <= len(p) <= 11 else 0, tags, (q['en'][i] or '')[:80] or 0]
        if r[4] == int(r[4]): r[4] = int(r[4])
        while r[-1] == 0: r.pop()
        row.append(r)
    if row: out.add(row)
    t = out.close(); t['starts'] = starts
    say('places', n, 'blocks', len(starts), 'bytes', sum(t['sizes']))
    return t


# ---------- What every place is called ----------

BASE = {'city': 5.0, 'borough': 4.4, 'town': 3.9, 'suburb': 3.6, 'quarter': 3.4, 'neighbourhood': 3.3, 'village': 2.4}
CODE = {'city': 'c', 'borough': 'b', 'town': 't', 'suburb': 's', 'quarter': 'q', 'neighbourhood': 'n', 'village': 'v', 'island': 'i', 'region': 'r', 'state': 'a'}
# What people say besides towns: "the weather in Bali", "Tuscany", "near Shibuya station". How well known one is shows in
# how many languages have a name for it. (kind, where it starts, how much being known adds, the fewest names it takes)
MORE = {
    'PPLX': ('suburb', 3.2, .5, 0), 'ADM1': ('state', 3.4, 1.4, 0), 'ADM2': ('region', 2.7, 1.5, 1), 'ADM3': ('town', 2.6, .4, 1),
    'ISL': ('island', 2.7, 1.9, 1), 'ISLS': ('island', 2.8, 1.9, 1), 'ISLX': ('island', 2.3, 1, 1), 'PEN': ('region', 2.3, 1, 2), 'CAPE': ('region', 2.2, 1, 3), 'RGN': ('region', 2.9, 1.2, 1), 'RGNE': ('region', 2.9, 1.2, 1), 'AREA': ('region', 2.3, 1, 3),
    'VAL': ('region', 2.3, 1, 3), 'LK': ('region', 2.3, 1.2, 3), 'LKS': ('region', 2.3, 1.2, 3), 'BCH': ('neighbourhood', 2.5, 1, 1), 'RSTN': ('neighbourhood', 2.7, .3, 1), 'MTRO': ('neighbourhood', 2.7, .3, 0), 'SQR': ('neighbourhood', 2.6, .8, 1), 'PRK': ('neighbourhood', 2.5, 1, 1),
    'AIRP': ('neighbourhood', 2.5, .5, 2), 'UNIV': ('neighbourhood', 2.5, .5, 1), 'PAL': ('neighbourhood', 2.5, .8, 1), 'GDN': ('neighbourhood', 2.5, .8, 1), 'OAS': ('village', 2.3, .8, 1),
}


ZIPS = ['US', 'CA', 'GB', 'AU', 'DE', 'FR']                 # where people say where they live by a postcode
# Where a part of town is called by its station: 神保町, 人形町, 難波, Thong Lo
BY_TRAIN = {'JP', 'KR', 'TW', 'HK', 'CN', 'SG', 'TH'}
STATION = regex.compile(r'( (metro|mrt|bts|subway|railway|train))?( station| eki|-eki|[-]?yeok)$|(捷運|地鐵|地铁)?[駅站驛]$|(?<=..)역$|^สถานี(รถไฟฟ้า)?', regex.I)


def lively():
    """How many doors there are to open within some 700 m of a point. Of ten places called Gion or Chelsea, the one people mean when
    they'd like to go out is the one where there's somewhere to go, and no population or encyclopedia says that."""
    q = db.sql(f"""select lat, lng from '{SRC}/keep.parquet' where k in ('restaurant', 'cafe', 'bar', 'pub', 'biergarten', 'nightclub', 'cinema', 'theatre', 'music_venue', 'ice_cream', 'museum', 'gallery', 'arts_centre')""").to_arrow_table()
    A = .0025
    row = lambda la: np.floor(la / A).astype(np.int64)
    col = lambda y, ln: np.floor(ln * np.cos(np.radians((y + .5) * A)) / A).astype(np.int64)
    la, ln = q['lat'].to_numpy(), q['lng'].to_numpy(); y = row(la)
    cells, n = np.unique(y * 1_000_000 + col(y, ln), return_counts=True)
    def around(la, ln):
        total, y = np.zeros(len(la)), row(la)
        for dy in range(-2, 3):
            x = col(y + dy, ln)
            for dx in range(-2, 3):
                k = (y + dy) * 1_000_000 + x + dx; i = np.minimum(np.searchsorted(cells, k), len(cells) - 1)
                total += np.where(cells[i] == k, n[i], 0)
        return np.clip(.9 * (np.log10(1 + total) - 1), 0, 1.6)
    return around


def names():
    life = lively(); say('where there is somewhere to go')
    for f in ('cities500.zip', 'admin1CodesASCII.txt', 'allCountries.zip'): fetch(GEONAMES + f, f'{SRC}/{f}')
    fields = ['id', 'name', 'plain', 'alts', 'lat', 'lng', 'fc', 'code', 'cc', 'cc2', 'a1', 'a2', 'a3', 'a4', 'pop', 'elev', 'dem', 'tz', 'mod']
    types = ', '.join(f"'{f}': '{'DOUBLE' if f in ('lat', 'lng') else 'BIGINT' if f == 'pop' else 'VARCHAR'}'" for f in fields)
    subprocess.run(f"unzip -p {SRC}/allCountries.zip > {SRC}/more.tsv", shell=True, check=True)
    more = db.sql(f"""select name, plain, alts, lat, lng, code, cc, a1, coalesce(pop, 0) pop, case when coalesce(alts, '') = '' then 0 else len(string_split(alts, ',')) end known
      from read_csv('{SRC}/more.tsv', delim='\t', header=false, quote='', escape='', columns={{{types}}})
      where cc is not null and code in {sql_list(MORE)} and (case when coalesce(alts, '') = '' then 0 else len(string_split(alts, ',')) end) >= case code {' '.join(f"when '{k}' then {v[3]}" for k, v in MORE.items())} end""").to_arrow_table().to_pydict()
    os.remove(f'{SRC}/more.tsv'); done('allCountries.zip')
    say('islands, regions, stations', len(more['name']))
    s = db.sql(f"""select place, name, map_keys(names) lk, map_values(names) lv, alt_name, map_values(alt_names) av, official_name, wikidata is not null q, population pop,
        (bbox.ymin + bbox.ymax) / 2 lat, (bbox.xmin + bbox.xmax) / 2 lng
      from '{SRC}/settlements.parquet' where bbox.ymin is not null and place in {sql_list(BASE)}""").to_arrow_table().to_pydict()
    n = len(s['name']); lat, lng = np.array(s['lat'], dtype=float), np.array(s['lng'], dtype=float)
    say('settlements', n)
    with open(f'{SRC}/ll.tsv', 'w') as f: f.writelines(f'{a:.5f}\t{b:.5f}\n' for a, b in zip(lat, lng))
    subprocess.run(['node', f'{HERE}/country.mjs', f'{SRC}/ll.tsv', f'{SRC}/cc.txt'], check=True)
    cc = open(f'{SRC}/cc.txt').read().split('\n')[:n]
    say('countries')

    region = {}
    for line in open(f'{SRC}/admin1CodesASCII.txt', encoding='utf-8'):
        code, name, ascii_name, _ = line.rstrip('\n').split('\t'); region[code] = name
    towns = []
    with zipfile.ZipFile(f'{SRC}/cities500.zip') as z:
        for line in z.read('cities500.txt').decode('utf-8').split('\n'):
            c = line.split('\t')
            if len(c) > 17: towns.append((c[1], c[2], c[3], float(c[4]), float(c[5]), c[7], c[8], c[10], int(c[14] or 0)))
    say('towns', len(towns))
    unit = lambda la, ln: np.stack([np.cos(np.radians(la)) * np.cos(np.radians(ln)), np.cos(np.radians(la)) * np.sin(np.radians(ln)), np.sin(np.radians(la))], axis=1)
    tl, tg = np.array([t[3] for t in towns]), np.array([t[4] for t in towns])
    tree = cKDTree(unit(tl, tg))
    # A neighbourhood belongs to the city that weighs most where it is: a big one further away before a small one close by
    big = [i for i, t in enumerate(towns) if t[8] >= 20000 and t[5] not in ('PPLX', 'PPLQ', 'PPLH', 'PPLW')]
    bl, bg, bp = tl[big], tg[big], np.log10(np.array([towns[i][8] for i in big], dtype=float))
    bigtree = cKDTree(unit(bl, bg))

    def parents(la, ln):
        d, i = bigtree.query(unit(la, ln), k=24, workers=-1)
        km = 2 * 6371 * np.arcsin(np.minimum(1, d / 2))
        v = np.where(km <= 45, bp[i] - km / 14, -9)
        b = np.argmax(v, axis=1); r = np.arange(len(la))
        return np.where(v[r, b] > -9, i[r, b], -1)

    # Six million spellings don't fit in memory as Python keeps them: they go to a file, are sorted there, and are read back in order
    rows, spell = [], open(f'{SRC}/spelled.tsv', 'w', encoding='utf-8')

    WRITTEN_OUT = regex.compile(r'pinyin|Latn|[_-]rm$|romaji|hepburn|wade|translit', regex.I)
    LATIN = regex.compile(r'^[\p{Latin}\p{N}\p{P}\p{Z}\p{M}]+$')

    def add(name, spelled, la, ln, country, kind, score, parent, reg):
        """`spelled`: what it's called, each with how much less it means this place (0: its own name)"""
        i = len(rows)
        # Most people who say "Chinatown" live in a big city
        if parent and kind in ('suburb', 'quarter', 'neighbourhood', 'borough'): score += max(-.3, min(.5, .25 * (parent[1] - 5)))
        rows.append([name[:60], round(la * 1e4), round(ln * 1e4), country, CODE[kind], round(score, 1), parent[0] if parent else 0, reg or 0])
        ks = {}
        for x, less in spelled:
            k = fold(x)
            if not k: continue
            if less < ks.get(k, (9,))[0]: ks[k] = (less, 1)
            part = shorter(k)
            if part != k and less + .4 < ks.get(part, (9,))[0]: ks[part] = (less + .4, 0)
        for k, (less, whole) in ks.items():
            if 2 <= len(k) <= 60 or (len(k) == 1 and ord(k) > 0x2e80): spell.write(f'{shard(k):04d}\t{k}\t{i}\t{less:.1f}\t{whole}\n')

    near = tree.query(unit(lat, lng), k=1, workers=-1)[1]
    small = np.array([p in ('suburb', 'quarter', 'neighbourhood', 'borough') for p in s['place']])
    par = np.full(n, -1); par[small] = parents(lat[small], lng[small])
    up = lambda j: (towns[big[j]][0], float(bp[j])) if j >= 0 else None
    # An alternate name in plain letters may be how somebody far away writes something else: "Bali" is Paris in pinyin
    others = lambda alts, less: [(x, less if LATIN.match(x) else .1) for x in alts.split(',') if x and not x.startswith('http')]
    say('who belongs to whom')
    # A city is known by how many live there. What's in it, or a small town, by whether there's a reason to go
    doors = np.where(np.array(s['place']) == 'city', 0, life(lat, lng))
    WORLD = {'en', 'ja', 'ja-Hira', 'ko', 'zh', 'zh-Hans', 'zh-Hant', 'es', 'pt', 'fr', 'it', 'de', 'ar', 'hi', 'id', 'vi', 'th', 'tr', 'pl', 'nl', 'uk', 'bn', 'ur', 'fa', 'he', 'ms', 'sv', 'ro', 'cs', 'el', 'hu', 'fi', 'da', 'no', 'tl', 'ca', 'eu', 'gl', 'nn', 'nb', 'ta', 'te', 'mr', 'ja_rm', 'ja-Latn', 'ko-Latn', 'int_name'}
    for i in range(n):
        if not cc[i]: continue
        place, name = s['place'][i], s['name'][i].strip()
        langs, own = s['lk'][i] or [], 0
        spelled = [(name, 0), *((x, .1) for x in (s['alt_name'][i] or '').split(';')), *((x, .3) for v in s['av'][i] or [] for x in v.split(';'))]
        if s['official_name'][i]: spelled.append((s['official_name'][i], .2))
        for k, v in zip(langs, s['lv'][i] or []):
            # How a name is written out in our letters helps at home ("Shimokitazawa"); abroad it's somebody else's place: Paris is "Bali" in pinyin
            if WRITTEN_OUT.search(k) and cc[i] not in ('JP', 'CN', 'TW', 'HK', 'KR', 'TH'): continue
            # What others call it says less than what it's called there or in English, unless it's in letters of its own
            if k in WORLD or place == 'city': spelled += [(x, 0 if k in ('en', 'int_name') or v == name or not LATIN.match(x) else .6) for x in v.split(';')]
        # "蘇豪 SoHo", "Izola / Isola": two names in one
        if '/' in name: spelled += [(x, 0) for x in name.split('/')]
        elif regex.search(r'[\u2e80-\uffdc]', name) and regex.search(r'[A-Za-z]{3}', name): spelled += [(regex.sub(r'[\u2e80-\uffdc]+', ' ', name), 0), (regex.sub(r'[^\u2e80-\uffdc]+', '', name), 0)]
        pop = s['pop'][i] or 0
        score = (max(BASE[place] - 1.4, float(np.log10(pop)) + .1) if 1 < pop < 5e7 else BASE[place] - (.6 if place == 'city' else 0)) + (.2 if s['q'][i] else 0) + min(1, .15 * float(np.log2(1 + len(langs))))
        t = towns[near[i]]
        en = s['lv'][i][langs.index('en')] if 'en' in langs else None
        add(en if en and not regex.search(r'[A-Za-z]', name) else name, spelled, lat[i], lng[i], cc[i], place, min(score + doors[i], 8), up(par[i]), t[7] if t[6] == cc[i] else None)
    osm = len(rows)
    say('names from OpenStreetMap', osm)
    del s, cc, par, small, near
    tpar, doors = parents(tl, tg), life(tl, tg)
    for i, (name, plain, alts, la, ln, code, country, a1, pop) in enumerate(towns):
        section = code == 'PPLX'
        if code in ('PPLQ', 'PPLH', 'PPLW'): continue
        kind = 'suburb' if section else 'city' if pop >= 100000 or code in ('PPLC', 'PPLA') else 'town' if pop >= 8000 else 'village'
        score = float(np.log10(pop)) + .1 if pop > 100 else BASE[kind] - (.6 if kind == 'city' else .2)
        add(name, [(name, 0), (plain, 0), *others(alts, 2)], la, ln, country, kind, min(score + (doors[i] if kind != 'city' else 0), 8), up(tpar[i]) if section else None, a1)
    settled = len(rows)
    say('and from GeoNames', settled)
    ml, mg = np.array(more['lat'], dtype=float), np.array(more['lng'], dtype=float); mpar, doors = parents(ml, mg), life(ml, mg)
    for i, (name, code, known, pop) in enumerate(zip(more['name'], more['code'], more['known'], more['pop'])):
        kind, base, adds, _ = MORE[code]
        score = base + adds * min(1.8, .3 * float(np.log2(1 + known))) + (min(1, max(0, float(np.log10(pop)) - 4) * .4) if pop > 1000 and kind in ('island', 'suburb') else 0)
        spelled = [(name, 0), (more['plain'][i] or '', 0), *others(more['alts'][i] or '', .8)]
        if kind in ('suburb', 'neighbourhood'): score += doors[i]
        if code in ('RSTN', 'MTRO') and more['cc'][i] in BY_TRAIN:
            score += .7; spelled += [(short, less) for x, less in spelled if (short := STATION.sub('', x.strip())) != x.strip() and len(short) > 1]
        add(name, spelled, ml[i], mg[i], more['cc'][i], kind, score, up(mpar[i]) if kind in ('suburb', 'neighbourhood') else None, more['a1'][i])
    say('and islands, regions, stations', len(rows))
    for country in ZIPS:
        fetch(f'{GEONAMES}../zip/{country}.zip', f'{SRC}/zip-{country}.zip')
        with zipfile.ZipFile(f'{SRC}/zip-{country}.zip') as z:
            for line in {x for x in z.read(f'{country}.txt').decode('utf-8').split('\n') if x}:
                c = line.split('\t')
                if len(c) > 10 and c[9] and c[10]: add(c[1], [(c[1], 0)], float(c[9]), float(c[10]), country, 'neighbourhood', 2.5, (c[2], 5.0), c[4] or None)
    say('and postcodes', len(rows))
    spell.close(); del towns, tree, bigtree, more

    # The same places by where they are: what a point is called, for a photo's square or the middle between two people
    la, ln = np.array([r[1] / 1e4 for r in rows[:settled]]), np.array([r[2] / 1e4 for r in rows[:settled]])
    z = zcode(la, ln); here, starts, some, last = Blocks('around'), [], [], None
    for i in np.argsort(z, kind='stable'):
        zi = int(z[i])
        if len(some) >= ROWS and zi != last: here.add(some); some = []
        if not some: starts.append(zi)
        last = zi; r = list(rows[i])
        while r[-1] == 0: r.pop()
        some.append(r)
    here.add(some); a = here.close(); a['starts'] = starts
    say('around', settled, 'blocks', len(starts), 'bytes', sum(a['sizes']))

    subprocess.run(f'LC_ALL=C sort -S 1200M -T {SRC} -o {SRC}/spelled.sorted {SRC}/spelled.tsv', shell=True, check=True)
    say('sorted')
    out, block, at, n_keys, key, ids = Blocks('names'), {}, 0, 0, None, {}

    def close_key():
        nonlocal n_keys
        if key is None: return
        best, twice = [], {}
        # OpenStreetMap knows what kind of place it is, GeoNames how many live there: of two that are the same place, one with both
        for i in sorted(ids, key=lambda i: (i >= osm, ids[i][0] - rows[i][5])):
            r = rows[i]; (less, whole), by = ids[i], 500 if i >= osm else 150; w = round(r[5] - less, 1)
            same = next((o for o in best if abs(r[1] - o[1]) < by and abs(r[2] - o[2]) < by * 1.4 and (r[4] in 'ar') == (o[4] in 'arAR')), None)
            if same:
                # A quarter, its station and its own page in the other list: the Daikanyama people mean, not the one in the hills
                n = twice[id(same)] = twice.get(id(same), 0) + 1
                same[5] = round(max(same[5], w) + (.3 if n < 3 and same[5] < 5.5 else 0), 1); same[4] = same[4].lower() if whole else same[4]; continue
            # The kind in capitals: this is only a part of its name
            if len(best) < 9000: best.append([*r[:4], r[4] if whole else r[4].upper(), w, *r[6:]])
        best.sort(key=lambda r: -r[5])
        v = [[*(r[1:6]), 0 if key.title() == r[0] else r[0], *(r[6:])] for r in best]
        for r in v:
            while r[-1] == 0: r.pop()
        block[key] = v; n_keys += 1

    for line in open(f'{SRC}/spelled.sorted', encoding='utf-8'):
        sh, k, i, less, whole = line.rstrip('\n').split('\t'); sh = int(sh)
        if k != key:
            close_key(); key, ids = k, {}
            while at < sh: out.add(block); block = {}; at += 1
        ids[int(i)] = (float(less), whole == '1')
    close_key()
    while at < SHARDS: out.add(block); block = {}; at += 1
    t = out.close()
    for f in ('spelled.tsv', 'spelled.sorted', 'll.tsv', 'cc.txt'): os.remove(f'{SRC}/{f}')
    say('names', n_keys, 'bytes', sum(t['sizes']))
    t['regions'] = {k: v for k, v in region.items()}
    return t, a


index, old = {'v': 1}, f'{OUT}/index.json'
if args.only and os.path.exists(old): index = json.load(open(old))
index |= {'made': f'{STAMP[:4]}-{STAMP[4:6]}-{STAMP[6:8]}', 'stamp': STAMP}
if args.only != 'names': index['places'] = places()
if args.only != 'places': index['names'], index['around'] = names()
json.dump(index, open(old, 'w'), ensure_ascii=False, separators=(',', ':'))
open(f'{OUT}/NOTICE.txt', 'w').write("""Belluh's own map

Made from OpenStreetMap (© OpenStreetMap contributors, https://www.openstreetmap.org/copyright), as published by
OpenStreetMap US in Layercake, and from GeoNames (https://www.geonames.org, CC BY 4.0).

This database is made available under the Open Database License: https://opendatacommons.org/licenses/odbl/1-0/.
Any rights in individual contents of the database are licensed under the Database Contents License:
https://opendatacommons.org/licenses/dbcl/1-0/
""")
say('index', os.path.getsize(old), 'bytes')
