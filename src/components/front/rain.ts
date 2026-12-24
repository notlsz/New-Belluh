// The window behind the two of them, moving: a few drops run down the glass, and now and then a car goes by outside and lights up
// the rain. Drawn over the photo with the photo's own pixels, only where there's glass and nobody in front of it (the mask is
// public/milestones/first-date-glass.webp). Fetched once the page is up (HeroPhoto.tsx); never for people who asked for less
// motion or less data, and it stops by itself on a phone that finds it hard.
const W = 928, H = 1152, X = 372, Y = 142, GW = 530, GH = 620;                  // the photo, and the glass in it
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Drop { x: number; y: number; r: number; v: number; to: number; turn: number; dx: number; bead: number; path: { x: number; y: number; at: number }[] }
interface Bead { x: number; y: number; r: number; at: number; life: number }
interface Car { from: number; way: 1 | -1; y: number; tall: number; wide: number; ms: number; warm: boolean; at: number }

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export function rain(canvas: HTMLCanvasElement): () => void {
  const c = canvas.getContext('2d'), photo = canvas.parentElement?.querySelector('img');
  let gone = false, raf = 0, last = 0, seen = true, before = 0, look = 11, gaps: number[] = [];
  if (!c || !photo) return () => {};
  const drops: Drop[] = [], beads: Bead[] = [];
  const drop = (y: number): Drop => ({ x: X + rnd(0.06, 0.97) * GW, y, r: rnd(4.4, 8.2), v: 0, to: rnd(4, 30), turn: 0, dx: 0, bead: 0, path: [] });
  let car: Car | null = null, next = 900, born = 0, dry: HTMLCanvasElement, wet: HTMLCanvasElement, wiped: CanvasPattern, mask: HTMLImageElement;
  const small = sheet(GW / 2, GH / 2), s = small.getContext('2d')!;

  const step = (now: number, dt: number) => {
    if (drops.length < 8 && now > born) { drops.push(drop(Y - 8)); born = now + rnd(500, 1900); }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      // It holds on, lets go, holds on again
      if (now > d.turn) { d.to = Math.random() < 0.42 ? rnd(150, 330) * (d.r / 6) : rnd(3, 34); d.turn = now + rnd(260, 1500); d.dx = rnd(-9, 9); }
      d.v += (d.to - d.v) * Math.min(1, dt * 5); d.y += d.v * dt; d.x += d.dx * dt * Math.min(1, d.v / 90);
      const p = d.path[d.path.length - 1]; if (!p || d.y - p.y > 5) d.path.push({ x: d.x, y: d.y, at: now });
      if (d.y > d.bead) { if (d.v > 90 && Math.random() < 0.55) beads.push({ x: d.x + rnd(-2.4, 2.4), y: d.y - d.r * 1.4, r: d.r * rnd(0.12, 0.32), at: now, life: rnd(1500, 5200) }); d.bead = d.y + rnd(9, 70); d.r = Math.max(2.6, d.r - 0.05); }
      while (d.path.length && now - d.path[0].at > 4200) d.path.shift();
      if (d.y > Y + GH + 40 && !d.path.length) drops.splice(i, 1);
    }
    for (let i = beads.length - 1; i >= 0; i--) if (now - beads[i].at > beads[i].life) beads.splice(i, 1);
    if (!car && now > next) { const way = Math.random() < 0.5 ? 1 : -1; car = { from: way > 0 ? -200 : GW + 200, way, y: GH * rnd(0.36, 0.6), tall: rnd(230, 330), wide: rnd(150, 230), ms: rnd(2300, 3300), warm: Math.random() < 0.35, at: now }; }
    if (car && now - car.at > car.ms) { car = null; next = now + rnd(5200, 9500); }
  };

  /** What a drop shows is the street behind it, small and upside down */
  const lens = (x: number, y: number, r: number, tall: number) => {
    const w = r * 13, h = r * 13 * tall;
    c.save(); c.beginPath(); c.ellipse(x, y, r, r * tall, 0, 0, 7); c.clip();
    c.translate(x, y); c.scale(-1, -1); c.drawImage(dry, Math.max(0, Math.min(W - w, x - w / 2)), Math.max(0, Math.min(H - h, y - h / 2)), w, h, -r, -r * tall, r * 2, r * tall * 2); c.restore();
    c.fillStyle = 'rgba(214,236,232,.13)'; c.beginPath(); c.ellipse(x, y, r, r * tall, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.72)'; c.beginPath(); c.ellipse(x - r * 0.32, y - r * tall * 0.42, r * 0.2, r * 0.3, 0.5, 0, 7); c.fill();
    c.strokeStyle = 'rgba(226,244,240,.34)'; c.lineWidth = Math.max(0.6, r * 0.16); c.beginPath(); c.arc(x, y + r * (tall - 1) * 0.6, r * 0.8, 0.35, 2.6); c.stroke();
  };

  const draw = (now: number) => {
    // Only the glass is touched, a third of the photo: nothing is ever drawn, or left over, outside it
    c.save(); c.beginPath(); c.rect(X, Y, GW, GH); c.clip(); c.clearRect(X, Y, GW, GH);
    // Where a drop has run, the glass is wiped for a while: the street without the rain on it
    c.lineCap = 'round'; c.strokeStyle = wiped;
    for (const d of drops) {
      if (d.path.length < 2) continue;
      c.globalAlpha = Math.min(0.78, d.path.length / 24); c.lineWidth = d.r * 1.3; c.beginPath(); c.moveTo(d.path[0].x, d.path[0].y); for (const q of d.path) c.lineTo(q.x, q.y); c.lineTo(d.x, d.y); c.stroke();
    }
    c.globalAlpha = 1;
    for (const b of beads) { const k = 1 - (now - b.at) / b.life; c.fillStyle = `rgba(206,230,226,${(0.4 * Math.min(1, k * 2)).toFixed(3)})`; c.beginPath(); c.ellipse(b.x, b.y, b.r * (0.5 + k / 2), b.r * (0.6 + k / 2), 0, 0, 7); c.fill(); }
    for (const d of drops) if (d.y < Y + GH + 20) lens(d.x, d.y, d.r, 1.18 + Math.min(0.75, d.v / 330));
    if (car) {
      // The light shows on the rain and not on the street, so every drop it passes flares up
      const k = (now - car.at) / car.ms, x = (car.from + car.way * k * (GW + 400)) / 2, y = car.y / 2, up = Math.sin(Math.min(1, k) * Math.PI) ** 0.6;
      s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, GW / 2, GH / 2);
      s.save(); s.translate(x, y); s.scale(car.wide / 2, car.tall / 2); const g = s.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,255,255,${up})`); g.addColorStop(0.35, `rgba(255,255,255,${up * 0.62})`); g.addColorStop(1, 'rgba(255,255,255,0)'); s.fillStyle = g; s.fillRect(-1, -1, 2, 2); s.restore();
      s.globalCompositeOperation = 'source-in'; s.drawImage(wet, 0, 0);
      c.drawImage(small, X, Y, GW, GH);
      c.save(); c.translate(X + x * 2, Y + y * 2); c.scale(car.wide, car.tall); const h = c.createRadialGradient(0, 0, 0, 0, 0, 1), tint = car.warm ? '255,196,120' : '196,226,222'; h.addColorStop(0, `rgba(${tint},${(up * 0.2).toFixed(3)})`); h.addColorStop(1, `rgba(${tint},0)`); c.fillStyle = h; c.fillRect(-1, -1, 2, 2); c.restore();
    }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(mask, 0, 0, W, H); c.restore();
  };

  /** A phone that finds it hard shows it in how far apart its frames come, and the first few already say so: then the photo goes
   *  back to being a photo. The middle one is what counts, so one slow moment while the page is still settling doesn't end it. */
  const hard = () => { const mid = [...gaps].sort((a, b) => a - b)[gaps.length >> 1]; gaps = []; look = 90; return mid > 26; };
  const tick = (now: number) => {
    raf = 0; if (gone || !seen) return;
    gaps.push(now - before); before = now; if (gaps.length === look && hard()) { stop(); c.clearRect(0, 0, W, H); return; }
    raf = requestAnimationFrame(tick); if (now - last < 31) return;                 // thirty a second is plenty for rain
    const dt = Math.min(0.1, (now - last) / 1000 || 0.03); last = now; step(now, dt); draw(now);
  };
  const wake = () => { if (!raf && !gone && seen && !document.hidden && dry) { last = before = performance.now(); gaps = []; raf = requestAnimationFrame(tick); } };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0; } }) : null;
  const tab = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); };
  const stop = () => { gone = true; cancelAnimationFrame(raf); io?.disconnect(); document.removeEventListener('visibilitychange', tab); };

  Promise.all([photo.decode().catch(() => {}), load('/milestones/first-date-glass.webp')]).then(([, m]) => {
    if (gone) return;
    mask = m; dry = sheet(W, H); dry.getContext('2d')!.drawImage(photo, 0, 0, W, H);
    // The street without the rain (made very small and large again), and the rain without the street
    const tiny = sheet(W / 16, H / 16), far = sheet(W, H), a = tiny.getContext('2d')!, b = far.getContext('2d')!; a.imageSmoothingQuality = b.imageSmoothingQuality = 'high';
    a.drawImage(dry, 0, 0, W / 16, H / 16); b.drawImage(tiny, 0, 0, W, H);
    wet = sheet(GW / 2, GH / 2); const e = wet.getContext('2d', { willReadFrequently: true })!, n = GW / 2, k = GH / 2;
    e.drawImage(far, X, Y, GW, GH, 0, 0, n, k); const street = e.getImageData(0, 0, n, k).data; e.drawImage(dry, X, Y, GW, GH, 0, 0, n, k); const all = e.getImageData(0, 0, n, k), px = all.data;
    for (let i = 0; i < px.length; i += 4) { const over = Math.max(px[i], px[i + 1], px[i + 2]) - 0.82 * Math.max(street[i], street[i + 1], street[i + 2]) - 6; px[i] = 236; px[i + 1] = 250; px[i + 2] = 246; px[i + 3] = Math.max(0, Math.min(255, over * 3.4)); }
    e.putImageData(all, 0, 0); wiped = c.createPattern(far, 'no-repeat')!;
    const now = performance.now(); next = now + 900;
    // It's been raining for a while when they arrive
    for (let i = 0; i < 5; i++) drops.push(drop(Y + rnd(0.05, 0.8) * GH));
    born = now + 700; io?.observe(canvas); document.addEventListener('visibilitychange', tab); wake();
  }).catch(() => { /* no mask: the photo stays as it is */ });
  return stop;
}
