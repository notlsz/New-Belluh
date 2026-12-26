// A hand that draws on Belluh's paper with a mouse, in real time (docs/draw-me.md). Not a good one.
/** A face: an outline, two eyes, a mouth and some hair, in `ms` */
export const FACE = [[[500, 250], [330, 330], [270, 560], [340, 800], [500, 900], [660, 800], [730, 560], [670, 330], [500, 250]], [[420, 500], [421, 540]], [[580, 500], [581, 540]], [[400, 690], [500, 760], [600, 690]], [[330, 330], [380, 190], [430, 300], [500, 160], [560, 300], [640, 190], [670, 330]]];
export async function drawFace(p, { ms = 2600, lines = FACE, wait = true } = {}) {
  const paper = p.getByTestId('paper'); await paper.waitFor(); await p.waitForTimeout(250); const r = await paper.boundingBox(), at = q => [r.x + q[0] / 1000 * r.width, r.y + q[1] / 1250 * r.height], n = lines.reduce((s, l) => s + l.length, 0), step = Math.max(8, ms / n / 5);
  for (const l of lines) { await p.mouse.move(...at(l[0])); await p.mouse.down(); for (let i = 1; i < l.length; i++) for (let k = 1; k <= 5; k++) { await p.mouse.move(...at([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 5, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 5])); await p.waitForTimeout(step); } await p.mouse.up(); }
  if (wait) await p.getByTestId('finish').waitFor({ timeout: 14_000 });
}
