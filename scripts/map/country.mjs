// Which country a point is in: "lat<TAB>lng" a line in, its two letters a line out ('' at sea). Used by build.py.
// node scripts/map/country.mjs points.tsv countries.txt   (npm i --no-save @rapideditor/country-coder)
import { createReadStream, createWriteStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { iso1A2Code } from '@rapideditor/country-coder';

const [, , from, to] = process.argv, out = createWriteStream(to);
let some = [];
for await (const line of createInterface({ input: createReadStream(from) })) {
  const [lat, lng] = line.split('\t').map(Number);
  some.push(iso1A2Code([lng, lat], { level: 'territory' }) ?? '');   // Hong Kong and Puerto Rico are places of their own to the people there
  if (some.length === 50_000) { out.write(some.join('\n') + '\n'); some = []; }
}
out.end(some.join('\n') + '\n');
