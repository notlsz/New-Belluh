// A ridiculous museum frame, once, in no color: how light and how dark each point of it is, and where it shines. The page lays any color under it
// (src/components/draw/Frame.tsx). A relief: heights first, then the light on them.  ./frame <width> [cloth]  writes frame.f32 or cloth.f32 (shade, shine, coverage)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define PI 3.14159265f
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { float t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline float mx(float a, float b) { return a > b ? a : b; }
static const float OX = 500, OY = 625, HW = 760, YT = 972, YB = 872; // half the opening; the picture goes this far to the sides, up and down
typedef struct { int n; float x[64], y[64], r[64], lo[2], hi[2]; } Tube;
static Tube T[48]; static int nT = 0;
static void box(Tube *t) { t->lo[0] = t->lo[1] = 1e9; t->hi[0] = t->hi[1] = -1e9; for (int i = 0; i < t->n; i++) { t->lo[0] = fminf(t->lo[0], t->x[i] - t->r[i]); t->hi[0] = fmaxf(t->hi[0], t->x[i] + t->r[i]); t->lo[1] = fminf(t->lo[1], t->y[i] - t->r[i]); t->hi[1] = fmaxf(t->hi[1], t->y[i] + t->r[i]); } }
// A scroll: goes from (x,y) in direction a, bending more and more until it has curled up
static void scroll(float x, float y, float a, float len, float bend, float curl, float r0, float r1, float end) {
  Tube *t = &T[nT++]; int n = 60; t->n = n; float ds = len / (n - 1), k0 = bend, k1 = curl;
  for (int i = 0; i < n; i++) { float u = i / (float)(n - 1); t->x[i] = x; t->y[i] = y; t->r[i] = (r0 + (r1 - r0) * u) * (u > .93f ? 1 + end * ss(.93f, 1, u) : 1) * ss(.30f, .56f, u); a += (k0 + (k1 - k0) * powf(u, 2.6f)) * ds; x += cosf(a) * ds; y += sinf(a) * ds; }
  box(t);
}
static float tubes(float x, float y, float lift) {
  float h = 0;
  for (int k = 0; k < nT; k++) { Tube *t = &T[k]; if (x < t->lo[0] || x > t->hi[0] || y < t->lo[1] || y > t->hi[1]) continue;
    for (int i = 0; i + 1 < t->n; i++) { float ax = t->x[i], ay = t->y[i], bx = t->x[i + 1] - ax, by = t->y[i + 1] - ay, u = cl(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by + 1e-9f), 0, 1), dx = x - ax - bx * u, dy = y - ay - by * u, r = t->r[i] + (t->r[i + 1] - t->r[i]) * u, d2 = dx * dx + dy * dy; if (d2 < r * r) { float z = sqrtf(r * r - d2); h = mx(h, lift + z * 1.02f); } } }
  return h;
}
static inline float ball(float x, float y, float cx, float cy, float r, float lift, float k) { float d = (x - cx) * (x - cx) + (y - cy) * (y - cy); return d < r * r ? lift + sqrtf(r * r - d) * k : 0; }
// A leaf: fat at the bottom, pointed at the top, with a vein
static float leaf(float x, float y, float cx, float cy, float a, float L, float W, float lift, float high) {
  float dx = x - cx, dy = y - cy, u = (dx * cosf(a) + dy * sinf(a)) / L, w = (-dx * sinf(a) + dy * cosf(a)); if (u < 0 || u > 1) return 0;
  float wide = W * powf(sinf(PI * powf(u, .62f)), .8f) + 1e-4f, q = w / wide; if (fabsf(q) >= 1) return 0;
  float dome = sqrtf(1 - q * q), vein = exp(-q * q * 26) * .22f; return lift + high * (dome - vein) * (.55f + .45f * sinf(PI * powf(u, .8f)));
}
// A shell: ribs that open from one point
static float shell(float x, float y, float cx, float cy, float a, float R, float spread, int ribs, float lift, float high) {
  float dx = x - cx, dy = y - cy, r = sqrtf(dx * dx + dy * dy), th = atan2f(dy, dx) - a; while (th > PI) th -= 2 * PI; while (th < -PI) th += 2 * PI; float t = th / spread; if (fabsf(t) > 1) return 0;
  float w = cosf(t * PI * ribs * .5f), lobe = fabsf(w), edge = R * (.86f + .14f * powf(lobe, .7f)) * (1 - .16f * t * t); if (r > edge) return 0;
  float u = r / edge, body = powf(sinf(PI * cl(.06f + .9f * u, 0, 1)), .55f); float side = sqrtf(cl(1 - powf(fabsf(t), 6), 0, 1)); return lift + high * body * side * (.62f + .38f * powf(lobe, .75f) * (.35f + .65f * u));
}
static float heart(float x, float y, float cx, float cy, float s, float lift, float high) {
  float X = (x - cx) / s, Y = (y - cy) / s + .12f, a = X * X + Y * Y - 1, f = a * a * a - X * X * Y * Y * Y; if (f > 0) return 0;
  float k = cl(powf(-f, .22f), 0, 1); return lift + high * sqrtf(cl(1 - (1 - k) * (1 - k), 0, 1));
}
static float height(float X, float Y) { // y up
  float x = fabsf(X), y = fabsf(Y), h = 0; int top = Y > 0;
  float dx = x - OX, dy = y - OY, d = mx(dx, dy); if (d < 0) return 0;
  // The molding, cut at 45 degrees in the corners
  if (d < 176) {
    float p = 8; p = mx(p, 10 * ss(0, 10, d)); if (d > 36 && d < 66) p = 15 - 7 * sinf(PI * (d - 36) / 30);
    float t = (d - 108) / 50; if (fabsf(t) < 1) p = mx(p, 12 + 34 * sqrtf(1 - t * t)); t = (d - 164) / 12; if (fabsf(t) < 1) p = mx(p, 8 + 14 * sqrtf(1 - t * t)); h = p;
    // Pearls along the picture
    float s = dx > dy ? y : x, lim = dx > dy ? OY : OX; float n = floorf(lim * 2 / 31.f), gap = (lim * 2 + 44) / n, c = (floorf((s + gap * .5f) / gap)) * gap; float ex = dx > dy ? d - 21 : s - c, ey = dx > dy ? s - c : d - 21; float b = ex * ex + ey * ey; if (b < 12.2f * 12.2f) h = mx(h, 10 + sqrtf(12.2f * 12.2f - b) * 1.05f);
    // Leaves around the thick part, from the corners to the middle of each side
    if (d > 58 && d < 158) { float mid = dx > dy ? 1 : 0, len = mid ? OY : OX; float first = 150, last = len - 120; int N = (int)((last - first) / 46); float step = (last - first) / N; float q = s, e = d - 108; int i0 = (int)((q - first) / step);
      for (int i = i0 - 2; i <= i0 + 2; i++) { if (i < 0 || i >= N) continue; float at = first + i * step; for (int k = -1; k <= 1; k++) { float a = k * .58f, L = k ? 78 : 84, W = k ? 19.f : 16.f, off = k * 6.f; float zz = 40 - fabsf(e) * .16f - k * k * 4; h = mx(h, leaf(q, e, at, off, a, L, W, zz, k ? 19 : 25)); } } }
  }
  h = mx(h, tubes(x, y, 26));
  // The corners
  { float cx = OX + 74, cy = OY + 74, a = PI / 4; h = mx(h, shell(x, y, cx - 18, cy - 18, a, 176, 1.24f, 9, 34, 52)); h = mx(h, ball(x, y, cx - 2, cy - 2, 30, 62, 1.02f)); for (int k = -1; k <= 1; k += 2) { float b = a + k * 1.62f; h = mx(h, leaf(x, y, cx + cosf(b) * 8, cy + sinf(b) * 8, b + k * .12f, 116, 27, 44, 26)); } }
  // The middle of the sides
  { float cx = OX + 108, a = 0; h = mx(h, shell(x, y, cx - 44, 0, a, 122, 1.02f, 7, 36, 42)); h = mx(h, ball(x, y, cx - 40, 0, 23, 56, 1.02f)); for (int k = -1; k <= 1; k += 2) h = mx(h, leaf(x, y, cx - 30, k * 10, k * (PI / 2 - .1f), 88, 21, 42, 22)); }
  if (!top) { float cy = OY + 108; h = mx(h, shell(x, y, 0, cy - 44, PI / 2, 122, 1.02f, 7, 36, 42)); h = mx(h, ball(x, y, 0, cy - 40, 23, 56, 1.02f)); for (int k = -1; k <= 1; k += 2) h = mx(h, leaf(x, y, k * 10, cy - 30, PI / 2 - k * (PI / 2 - .1f), 88, 21, 42, 22)); }
  else { // and the crown: a heart in a shell
    float cy = OY + 112; h = mx(h, shell(x, y, 0, cy - 52, PI / 2, 208, 1.12f, 11, 34, 56)); for (int k = -1; k <= 1; k += 2) { h = mx(h, leaf(x, y, k * 30, cy - 26, PI / 2 - k * (PI / 2 - .2f), 150, 27, 44, 26)); h = mx(h, leaf(x, y, k * 26, cy - 34, PI / 2 - k * (PI / 2 + .12f), 128, 21, 46, 22)); }
    h = mx(h, heart(x, y, 0, cy + 16, 62, 74, 62));
  }
  return h;
}
// The cloth that hides it until both have drawn: hung over the crown and the corners, falling in folds
static float fold(float u) { float s = sinf(u); return (s > 0 ? powf(s, .8f) : -powf(-s, 1.25f) * .62f); }
static float cloth(float X, float Y) {
  float x = X, w = 728 + 9 * sinf(Y * .006f) + 6 * sinf(Y * .017f + (X > 0 ? 1.3f : 0)) - 40 * ss(500, 860, Y), top = 826 + 40 * expf(-powf((fabsf(x) - 636) / 84, 2)) + 116 * expf(-powf(x / 158, 2)) - 16 * expf(-powf((fabsf(x) - 372) / 160, 2)) - 90 * ss(676, 735, fabsf(x));
  float hem = -822 + 15 * sinf(x * .021f + .6f) + 9 * sinf(x * .049f + 1.9f) - 26 * ss(420, 690, fabsf(x)); if (fabsf(x) > w || Y > top || Y < hem) return 0;
  float down = cl((top - Y) / 1500, 0, 1), open = ss(0, .42f, down), h = 78;
  // From three places it hangs from, the folds spread and run down
  float warp = x + 34 * sinf(Y * .0031f + x * .004f) * open + 12 * sinf(Y * .0083f + 2) * open, amp = 6 + 33 * open;
  h += amp * (.62f * fold(warp * .0415f + 1.1f) + .38f * fold(warp * .0702f + .7f * sinf(Y * .0021f) + 2.4f) + .20f * fold(warp * .121f + 4));
  // Between them it sags
  for (int k = 0; k < 5; k++) { float c = fabsf(x) - 318, sag = 768 - 66 * k - (64 + 17 * k) * (1 - c * c / (292.f * 292.f)), e = (Y - sag) / (20 + 5 * k), in = ss(300, 190, fabsf(c)); h += in * (15 - 2.4f * k) * exp(-e * e) * (1 - open * .5f); }
  h += 30 * expf(-powf(x / 120, 2) - powf((Y - 876) / 74, 2)) + 24 * expf(-powf((fabsf(x) - 636) / 70, 2) - powf((Y - 800) / 66, 2));
  float edge = fminf(fminf(w - fabsf(x), top - Y), (Y - hem) * .8f); return h * powf(cl(edge / 46, 0, 1), .42f);
}
static void ornaments(void) {
  // Big curls that leave the corners along both sides and end outside the frame, and two that carry the crown
  scroll(OX - 34, OY + 104, PI - .16f, 372, .0010f, -.0800f, 27, 10, 1.15f); scroll(OX + 104, OY - 34, -PI / 2 + .16f, 372, -.0010f, .0800f, 27, 10, 1.15f);
  scroll(OX + 112, 96, PI / 2 - .10f, 250, .0014f, -.1050f, 21, 9, 1.1f);
  scroll(118, OY + 118, -.12f, 268, .0016f, .1010f, 25, 10, 1.15f);
}
static float *blur(const float *a, int W, int H, int r) { // three boxes make a soft one
  float *o = malloc(sizeof(float) * (size_t)W * H), *t = malloc(sizeof(float) * (size_t)W * H); memcpy(o, a, sizeof(float) * (size_t)W * H);
  for (int k = 0; k < 3; k++) {
#pragma omp parallel for
    for (int y = 0; y < H; y++) { double s = 0; for (int x = -r; x <= r; x++) s += o[(size_t)y * W + (x < 0 ? 0 : x >= W ? W - 1 : x)]; for (int x = 0; x < W; x++) { t[(size_t)y * W + x] = s / (2 * r + 1); int a1 = x + r + 1, b = x - r; s += o[(size_t)y * W + (a1 >= W ? W - 1 : a1)] - o[(size_t)y * W + (b < 0 ? 0 : b)]; } }
#pragma omp parallel for
    for (int x = 0; x < W; x++) { double s = 0; for (int y = -r; y <= r; y++) s += t[(size_t)(y < 0 ? 0 : y >= H ? H - 1 : y) * W + x]; for (int y = 0; y < H; y++) { o[(size_t)y * W + x] = s / (2 * r + 1); int a1 = y + r + 1, b = y - r; s += t[(size_t)(a1 >= H ? H - 1 : a1) * W + x] - t[(size_t)(b < 0 ? 0 : b) * W + x]; } }
  }
  free(t); return o;
}
int main(int argc, char **argv) {
  int W = atoi(argv[1]), over = argc > 2 && !strcmp(argv[2], "cloth"), H = (int)(W * (YT + YB) / (2 * HW) + .5f); float px = 2 * HW / W; size_t n = (size_t)W * H; ornaments(); float *h = malloc(n * 4), *out = calloc(n * 3, 4);
#pragma omp parallel for schedule(dynamic, 16)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) h[(size_t)y * W + x] = (over ? cloth : height)((x + .5f) * px - HW, YT - (y + .5f) * px);
  float *hs = blur(h, W, H, (int)(1.1f / px + .5f) > 0 ? (int)(1.1f / px + .5f) : 1), *b1 = blur(h, W, H, (int)(7 / px)), *b2 = blur(h, W, H, (int)(20 / px));
  // Light from the upper left, a softer one from the right, and what's around: a bright room above, the floor below
  float L[3] = { -.50f, .62f, .61f }, F[3] = { .74f, .10f, .66f }, HL[3], HR[3]; { float v[3] = { -.42f, .60f, 1.68f }, l = sqrtf(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); for (int i = 0; i < 3; i++) HL[i] = v[i] / l; float w[3] = { .62f, .30f, 1.72f }; l = sqrtf(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); for (int i = 0; i < 3; i++) HR[i] = w[i] / l; }
#pragma omp parallel for schedule(dynamic, 16)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    size_t i = (size_t)y * W + x; if (h[i] <= 0) continue; int x0 = x > 0 ? x - 1 : 0, x1 = x < W - 1 ? x + 1 : x, y0 = y > 0 ? y - 1 : 0, y1 = y < H - 1 ? y + 1 : y;
    float gx = (hs[(size_t)y * W + x1] - hs[(size_t)y * W + x0]) / ((x1 - x0) * px), gy = -(hs[(size_t)y1 * W + x] - hs[(size_t)y0 * W + x]) / ((y1 - y0) * px), l = 1 / sqrtf(gx * gx + gy * gy + 1), nx = -gx * l, ny = -gy * l, nz = l;
    float ao = cl(1 - .030f * mx(b1[i] - hs[i], 0) - .0085f * mx(b2[i] - hs[i], 0), .25f, 1), cave = cl(1 + .010f * (hs[i] - b1[i]), .8f, 1.12f);
    float sh = 1, z0 = hs[i] + .8f; for (int k = 1; k < 46; k++) { float t = 1.6f * k + .035f * k * k, sx = x + L[0] / L[2] * t / px, sy = y - L[1] / L[2] * t / px; int ix = (int)sx, iy = (int)sy; if (ix < 0 || iy < 0 || ix >= W || iy >= H) break; float over = hs[(size_t)iy * W + ix] - (z0 + t); if (over > 0) sh = fminf(sh, 1 - cl(over / (2.5f + t * .16f), 0, 1)); if (sh <= 0) break; }
    float dl = cl((nx * L[0] + ny * L[1] + nz * L[2] + .22f) / 1.22f, 0, 1), df = cl((nx * F[0] + ny * F[1] + nz * F[2] + .4f) / 1.4f, 0, 1), sky = .5f + .5f * ny, hl = cl(nx * HL[0] + ny * HL[1] + nz * HL[2], 0, 1), hr = cl(nx * HR[0] + ny * HR[1] + nz * HR[2], 0, 1);
    float s = ao * (.20f + .17f * sky + .17f * df) * cave + .62f * dl * (.12f + .88f * sh);
    float spec = (.17f * powf(hl, 16) + .85f * powf(hl, 170)) * (.25f + .75f * sh) * ao + .20f * powf(hr, 70) * ao + .10f * powf(1 - nz, 2) * sky * ao;
    if (over) spec = .10f * powf(hl, 5) * ao + .16f * powf(1 - nz, 1.6f) * sky * ao; // velvet: its edges shine, its middle doesn't
    out[i * 3] = s; out[i * 3 + 1] = spec; out[i * 3 + 2] = 1;
  }
  FILE *f = fopen(over ? "cloth.f32" : "frame.f32", "wb"); fwrite(out, 4, n * 3, f); fclose(f); printf("%d %d\n", W, H); return 0;
}
