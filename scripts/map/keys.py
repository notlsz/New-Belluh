"""How a name and a point are written on Belluh's own map. supabase/functions/_shared/ownmap.ts reads what this writes, so
the two must agree to the letter: both are held to tests/map-keys.json (here by build.py before it starts, there by
tests/ownmap.test.ts). After changing one of them, change the other, then: python3 scripts/map/keys.py > tests/map-keys.json
"""
import json, unicodedata
import numpy as np, regex

SHARDS = 4096                                               # blocks of names

LETTERS = str.maketrans({'ß': 'ss', 'ı': 'i', 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'đ': 'd', 'ł': 'l', 'ð': 'd', 'þ': 'th', "'": '', '’': '', '‘': '', 'ʼ': '', '`': '', '´': '', 'ʻ': ''})
NOT_WORD = regex.compile(r'[^\p{L}\p{N}\p{M}]+')
MARKS = regex.compile(r'\p{Mn}+')
ARTICLE = regex.compile(r'^(the|le|la|les|el|los|las|il|lo|gli|der|die|das|den|al|o|os|as) (?=.)')
KIND_WORD = regex.compile(r'(?<=.) (district|neighborhood|neighbourhood|area|quarter|ward|city|town|village|borough|county|viertel|kiez|mahallesi|mah|dong|gu|ku|station)$')
CJK_KIND = regex.compile(r'(?<=^.{2,})(特别行政区|特別行政區|特别市|特別市|광역시|특별시|街道|地区|地區|商圈|区|區|市|町|村|镇|鎮|里|都|県|縣|府|省|駅|站|驛|구|동|시|읍|면|역)$')


def fold(s):
    """'Malasaña' and 'malasana' are one name; so are 'St. John's' and 'saint johns'."""
    s = s.lower().translate(LETTERS)
    s = unicodedata.normalize('NFC', MARKS.sub('', unicodedata.normalize('NFKD', s)))
    s = NOT_WORD.sub(' ', s).strip()
    return ' '.join('st' if w == 'saint' else 'mt' if w == 'mount' else w for w in s.split(' '))


def shorter(k):
    """'mission district' is also 'mission', '渋谷区' also '渋谷'. The same name when there is nothing to leave out."""
    for r in (ARTICLE, KIND_WORD): k = r.sub('', k)
    n = regex.sub(CJK_KIND, '', unicodedata.normalize('NFC', k))
    return n or k


def shard(k):
    h = 2166136261
    for ch in k: h = ((h ^ ord(ch)) * 16777619) & 0xffffffff
    return h % SHARDS


def spread(v):
    v = v.astype(np.uint64)
    for s, m in ((8, 0x00FF00FF), (4, 0x0F0F0F0F), (2, 0x33333333), (1, 0x55555555)): v = (v | (v << np.uint64(s))) & np.uint64(m)
    return v


def zcode(lat, lng):
    """A point as one number that keeps neighbours together: 16 bits each way, about 600 by 300 meters at the equator"""
    x = np.clip((lng + 180) / 360 * 65536, 0, 65535).astype(np.uint32)
    y = np.clip((90 - lat) / 180 * 65536, 0, 65535).astype(np.uint32)
    return spread(x) | (spread(y) << np.uint64(1))


NAMES = ['Mission District', 'the mission', 'Malasaña', "St. John's", 'Saint-Germain-des-Prés', 'Mount Pleasant', 'Kadıköy', 'İstanbul', 'Straße des 17. Juni', 'Nørrebro', 'Ærøskøbing', 'Łódź', 'Đà Lạt', 'Quận 1',
         '渋谷区', '下北沢駅', '京都', '東京都', '神奈川県', '台北信義區', '静安区', '강남구', '성수동', '강남역', 'ทองหล่อ', 'बांद्रा', 'الزمالك', 'Поділ', 'Θεσσαλονίκη', 'תל אביב', 'Le Marais', 'La Condesa', 'El Born', 'Al Zamalek', 'Shibuya Station', 'Marin County', 'New York City',
         'Glockenbachviertel', 'Beşiktaş Mah.', '’s-Hertogenbosch', 'L’Aquila', 'ʻEwa Beach', 'SoHo', '蘇豪 SoHo', 'Zürich (Kreis 4)', '94110', 'O', 'The', '區']
POINTS = [(37.76, -122.42), (0, 0), (51.5074, -0.1278), (-33.8688, 151.2093), (35.6595, 139.7005), (89.9, 179.99), (-89.9, -180), (90, 180), (-54.8, -68.3), (71.29, -156.79)]


def sample():
    z = zcode(np.array([p[0] for p in POINTS], dtype=float), np.array([p[1] for p in POINTS], dtype=float))
    return {'names': [[n, fold(n), shorter(fold(n)), shard(fold(n))] for n in NAMES], 'points': [[*p, int(c)] for p, c in zip(POINTS, z)]}


if __name__ == '__main__': print(json.dumps(sample(), ensure_ascii=False, indent=1))
