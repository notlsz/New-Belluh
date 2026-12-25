// The eye behind Other Half (docs/other-half.md): finds the face in a photo, its points, and the person's outline, then lays
// the face on the same lines as every other face, so any half fits any other. All of it runs on the phone that took the
// picture; a photo never goes anywhere to be looked at. No library, no memory of anyone: the numbers live as long as the page.
//
//   photo(w, h)  room for a picture (RGBA)         find()   how many faces, the nearest first
//   wake(file)   the networks (convert.py)         face(i)  the points of one (-1: where they just were, for a camera)
//   cut(width)   the finished portrait: shades of grey, then how solid each place is          said()  what was measured
//
// One source for the three it's built for: WebAssembly with and without vector instructions (build.sh), and a plain library
// (cc -O3 -ffast-math -shared -fPIC) for holding it against Google's own runtime.
typedef unsigned char u8; typedef signed char i8;
typedef float v4 __attribute__((vector_size(16), aligned(4)));
#define EACH(i, n) for (int i = 0; i < (n); i++)
#define LOAD(p) (*(const v4 *)(p))
#define PUT(p) (*(v4 *)(p))
#define ALL(x) ((v4){(x), (x), (x), (x)})

#ifdef __wasm__
#define OUT(name) __attribute__((export_name(#name)))
extern u8 __heap_base; static u8 *top;
static void *take(int n) { if (!top) top = &__heap_base; u8 *p = (u8 *)(((unsigned long)top + 15) & ~15ul); top = p + n;
  unsigned long have = __builtin_wasm_memory_size(0) * 65536ul; if ((unsigned long)top > have) __builtin_wasm_memory_grow(0, ((unsigned long)top - have + 65535) / 65536); return p; }
#else
#include <stdlib.h>
#define OUT(name)
static void *take(int n) { return aligned_alloc(16, (n + 15) & ~15); }
#endif
void *memset(void *d, int c, unsigned long n) { u8 *p = d; while (n--) *p++ = c; return d; }
void *memcpy(void *d, const void *s, unsigned long n) { u8 *p = d; const u8 *q = s; while (n--) *p++ = *q++; return d; }
static inline float lo(float a, float b) { return a < b ? a : b; } static inline float hi(float a, float b) { return a > b ? a : b; }
static inline float in(float x, float a, float b) { return hi(a, lo(b, x)); } static inline float mag(float x) { return x < 0 ? -x : x; }
static inline float root(float x) { return __builtin_sqrtf(x); } static inline int whole(float x) { int i = (int)x; return i - (x < i); }
static float ex(float x) { x = in(x, -80, 80) * 1.44269504f; int i = whole(x); float f = x - i; union { int i; float f; } u = {(i + 127) << 23};
  return u.f * (1 + f * (.69314718f + f * (.24022651f + f * (.05550411f + f * (.00961813f + f * .00133336f))))); }
static float ln(float x) { union { float f; int i; } u = {x}; int e = (u.i >> 23) - 127; u.i = (u.i & 0x7fffff) | 0x3f800000; float m = (u.f - 1) / (u.f + 1), q = m * m; return e * .69314718f + 2 * m * (1 + q * (1 / 3.f + q * (.2f + q * (1 / 7.f + q / 9)))); }
static float sig(float x) { return 1 / (1 + ex(-x)); }

// ---- The networks -------------------------------------------------------------------------------------------------------
enum { CONV = 1, DW, ADD, MUL, PADC, MAXP, AVGP, UP2, TCONV, ACT };
typedef struct { int at, h, w, c; } T;                                        // a picture of numbers: where, and how large
typedef struct { int type, a, b, out, kh, kw, sh, sw, pt, pl, act, w, bias, slope, r0, r1; } Op;
typedef struct { int nt, no, arena, first, n, last[4], bytes; const T *t; const Op *o; float *x, **w, **bias, **slope; } Net;
static Net finder, points, outline;
#define ROW(c) (((c) + 3) & ~3)                                              // every row of channels is a whole number of fours

static const int *wake1(Net *N, const int *p) {
  N->nt = p[0]; N->no = p[1]; N->arena = p[2]; N->first = p[3]; N->n = p[4]; EACH(i, 4) N->last[i] = p[5 + i]; N->bytes = p[9]; p += 10;
  N->t = (const T *)p; p += N->nt * 4; N->o = (const Op *)p; p += N->no * 16; const u8 *blob = (const u8 *)p;
  N->x = take(N->arena * 4 + 64); N->w = take(N->no * sizeof(void *)); N->bias = take(N->no * sizeof(void *)); N->slope = take(N->no * sizeof(void *));
  EACH(i, N->no) { const Op *o = N->o + i; const T *a = N->t + o->a, *y = N->t + o->out; int C = a->c, O = y->c, R = ROW(O); N->w[i] = N->bias[i] = N->slope[i] = 0;
    if (o->slope >= 0) { float *s = N->slope[i] = take(R * 4 + 16); memset(s, 0, R * 4); memcpy(s, blob + o->slope, O * 4); }
    if (o->w < 0) continue;
    float *b = N->bias[i] = take(R * 4 + 32), scale[1]; memset(b, 0, R * 4 + 32); memcpy(b, blob + o->bias, O * 4);
    const float *sc = (const float *)(blob + o->w); (void)scale;
    if (o->type == DW) { const i8 *q = (const i8 *)(sc + O); int K = o->kh * o->kw; float *w = N->w[i] = take(K * R * 4 + 16); memset(w, 0, K * R * 4); EACH(c, O) EACH(k, K) w[k * R + c] = q[c * K + k] * sc[c]; }
    else { int K = o->kh * o->kw * C, B = R; const i8 *q = (const i8 *)(sc + O); float *w = N->w[i] = take(K * B * 4 + 32), *d = w;   // eight outputs at a time, then four
      for (int s = 0; s < B; ) { int g = B - s >= 8 ? 8 : 4; EACH(k, K) EACH(j, g) *d++ = s + j < O ? q[(s + j) * K + k] * sc[s + j] : 0; s += g; } }
  }
  return (const int *)(blob + N->bytes);
}
OUT(wake) int wake(const int *file) { if (file[0] != 0x464c4148 || file[1] != 1) return 0; wake1(&outline, wake1(&points, wake1(&finder, file + 3))); return 1; }

static void act(float *y, int n, int kind, const float *slope, int R) {
  const v4 z = {0};
  if (kind == 1) for (int i = 0; i < n; i += 4) { v4 v = LOAD(y + i); PUT(y + i) = (v4)((__typeof__(v > z))v & (v > z)); }
  else if (kind == 2) for (int i = 0; i < n; i++) { float v = y[i]; y[i] = v * in(v + 3, 0, 6) * (1 / 6.f); }
  else if (kind == 3) for (int i = 0; i < n; i += R) for (int c = 0; c < R; c += 4) { v4 v = LOAD(y + i + c), s = v * LOAD(slope + c); __typeof__(v < z) m = v < z; PUT(y + i + c) = (v4)(((__typeof__(m))s & m) | ((__typeof__(m))v & ~m)); }
  else if (kind == 4) EACH(i, n) y[i] = sig(y[i]);
}
static void run(Net *N) {
  EACH(i, N->no) {
    const Op *o = N->o + i; const T *A = N->t + o->a, *Y = N->t + o->out, *Z = o->b >= 0 ? N->t + o->b : 0;
    const float *a = N->x + A->at, *z = Z ? N->x + Z->at : 0; float *y = N->x + Y->at; int C = A->c, S = ROW(C), O = Y->c, R = ROW(O), n = Y->h * Y->w * R;
    if (o->type == CONV) {
      EACH(oy, Y->h) EACH(ox, Y->w) {
        int y0 = oy * o->sh - o->pt, x0 = ox * o->sw - o->pl, ka = y0 < 0 ? -y0 : 0, kb = A->h - y0 < o->kh ? A->h - y0 : o->kh, la = x0 < 0 ? -x0 : 0, lb = A->w - x0 < o->kw ? A->w - x0 : o->kw;
        float *out = y + (oy * Y->w + ox) * R; const float *w = N->w[i], *b = N->bias[i];
        for (int s = 0; s < R; ) { int g = R - s >= 8 ? 8 : 4; v4 p = LOAD(b + s), q = g == 8 ? LOAD(b + s + 4) : p;
          for (int k = ka; k < kb; k++) for (int l = la; l < lb; l++) { const float *e = a + ((y0 + k) * A->w + x0 + l) * S, *v = w + (k * o->kw + l) * C * g;
            if (g == 8) EACH(c, C) { v4 u = ALL(e[c]); p += u * LOAD(v + c * 8); q += u * LOAD(v + c * 8 + 4); } else EACH(c, C) p += ALL(e[c]) * LOAD(v + c * 4); }
          PUT(out + s) = p; if (g == 8) PUT(out + s + 4) = q; w += o->kh * o->kw * C * g; s += g; }
      }
    } else if (o->type == DW) {
      const float *w = N->w[i], *b = N->bias[i];
      EACH(oy, Y->h) EACH(ox, Y->w) {
        int y0 = oy * o->sh - o->pt, x0 = ox * o->sw - o->pl, ka = y0 < 0 ? -y0 : 0, kb = A->h - y0 < o->kh ? A->h - y0 : o->kh, la = x0 < 0 ? -x0 : 0, lb = A->w - x0 < o->kw ? A->w - x0 : o->kw;
        float *out = y + (oy * Y->w + ox) * R;
        for (int c = 0; c < R; c += 4) { v4 p = LOAD(b + c); for (int k = ka; k < kb; k++) for (int l = la; l < lb; l++) p += LOAD(a + ((y0 + k) * A->w + x0 + l) * S + c) * LOAD(w + (k * o->kw + l) * R + c); PUT(out + c) = p; }
      }
    } else if (o->type == ADD) for (int k = 0; k < n; k += 4) PUT(y + k) = LOAD(a + k) + LOAD(z + k);
    else if (o->type == MUL) for (int k = 0; k < n; k += R) for (int c = 0; c < R; c += 4) PUT(y + k + c) = LOAD(a + k + c) * LOAD(z + c);   // the second is one row, for all
    else if (o->type == PADC) EACH(p, Y->h * Y->w) { float *d = y + p * R; const float *s = a + p * S; EACH(c, C) d[c] = s[c]; for (int c = C; c < R; c++) d[c] = 0; }
    else if (o->type == MAXP) EACH(oy, Y->h) EACH(ox, Y->w) for (int c = 0; c < R; c += 4) { v4 m = ALL(-1e30f); EACH(k, o->kh) EACH(l, o->kw) { v4 v = LOAD(a + ((oy * o->sh + k) * A->w + ox * o->sw + l) * S + c); __typeof__(v > m) g = v > m; m = (v4)(((__typeof__(g))v & g) | ((__typeof__(g))m & ~g)); } PUT(y + (oy * Y->w + ox) * R + c) = m; }
    else if (o->type == AVGP) for (int c = 0; c < R; c += 4) { v4 m = {0}; int k = A->h * A->w; EACH(p, k) m += LOAD(a + p * S + c); PUT(y + c) = m * ALL(1.f / k); }
    else if (o->type == UP2) EACH(oy, Y->h) EACH(ox, Y->w) {
      float fy = hi(0, (oy + .5f) * A->h / Y->h - .5f), fx = hi(0, (ox + .5f) * A->w / Y->w - .5f); int y0 = fy, x0 = fx, y1 = y0 + 1 < A->h ? y0 + 1 : y0, x1 = x0 + 1 < A->w ? x0 + 1 : x0; fy -= y0; fx -= x0;
      const float *p = a + (y0 * A->w + x0) * S, *q = a + (y0 * A->w + x1) * S, *r = a + (y1 * A->w + x0) * S, *s = a + (y1 * A->w + x1) * S; float *d = y + (oy * Y->w + ox) * R;
      v4 X = ALL(fx), W = ALL(fy); for (int c = 0; c < R; c += 4) { v4 u = LOAD(p + c) + (LOAD(q + c) - LOAD(p + c)) * X, v = LOAD(r + c) + (LOAD(s + c) - LOAD(r + c)) * X; PUT(d + c) = u + (v - u) * W; }
    } else if (o->type == TCONV) { const float *w = N->w[i], b = N->bias[i][0]; EACH(iy, A->h) EACH(ix, A->w) EACH(k, 2) EACH(l, 2) { const float *e = a + (iy * A->w + ix) * S; float s = b; EACH(c, C) s += e[c] * w[((k * 2 + l) * C + c) * 4]; y[((iy * 2 + k) * Y->w + ix * 2 + l) * R] = s; } }
    else if (o->type == ACT) { if (y != a) EACH(k, n) y[k] = a[k]; }
    if (o->act) act(y, n, o->act, N->slope[i], R);
  }
}
static const float *last(Net *N, int i) { return N->x + N->t[N->last[i]].at; }

// ---- The photo ----------------------------------------------------------------------------------------------------------
#define LEVELS 6
static u8 *pix[LEVELS]; static int pw[LEVELS], ph[LEVELS], room, fresh;
OUT(room) u8 *room_for(int bytes) { return take(bytes); }
OUT(photo) u8 *photo(int w, int h) {
  int need = w * h * 4; if (need > room) { pix[0] = take(need); int n = need; for (int i = 1; i < LEVELS; i++) pix[i] = take(n = n / 4 + (w + h) * 4 + 64); room = need; }
  pw[0] = w; ph[0] = h; fresh = 1; return pix[0];
}
static void halve(void) {                                                     // each level half the size of the last, so shrinking never sparkles
  if (!fresh) return; fresh = 0;
  for (int i = 1; i < LEVELS; i++) { int W = pw[i] = hi(1, pw[i - 1] / 2), H = ph[i] = hi(1, ph[i - 1] / 2), P = pw[i - 1] * 4; const u8 *s = pix[i - 1]; u8 *d = pix[i];
    EACH(y, H) EACH(x, W) { const u8 *q = s + y * 2 * P + x * 8; int e = pw[i - 1] > 1 ? 4 : 0, f = ph[i - 1] > 1 ? P : 0; EACH(c, 3) d[c] = (q[c] + q[c + e] + q[c + f] + q[c + e + f] + 2) >> 2; d += 4; } }
}
static inline void at(int l, float x, float y, float *c) {                    // a color between four pixels, the edge carried on past the edge
  float k = 1.f / (1 << l); x = in(x * k - .5f, 0, pw[l] - 1.001f); y = in(y * k - .5f, 0, ph[l] - 1.001f); if (x < 0) x = 0; if (y < 0) y = 0;
  int X = x, Y = y; x -= X; y -= Y; const u8 *p = pix[l] + (Y * pw[l] + X) * 4, *q = p + (Y + 1 < ph[l] ? pw[l] * 4 : 0); int e = X + 1 < pw[l] ? 4 : 0;
  EACH(i, 3) { float a = p[i] + (p[i + e] - p[i]) * x, b = q[i] + (q[i + e] - q[i]) * x; c[i] = a + (b - a) * y; }
}
static int level(float s) { int l = 0; while (s > 1.5f && l < LEVELS - 1) { s *= .5f; l++; } return l; }
/** Fills a network's first picture from the photo: m says where each of its places is, k and b what a shade of 0 to 255 becomes */
static void show(Net *N, const float *m, float k, float b) {
  halve(); const T *t = N->t + N->first; float *d = N->x + t->at, c[3]; int l = level(root(m[0] * m[0] + m[3] * m[3]));
  EACH(y, t->h) EACH(x, t->w) { float u = x + .5f, v = y + .5f; at(l, m[0] * u + m[1] * v + m[2], m[3] * u + m[4] * v + m[5], c); EACH(i, 3) d[i] = c[i] * k + b; d[3] = 0; d += 4; }
}

// ---- Finding a face -----------------------------------------------------------------------------------------------------
typedef struct { float s, x0, y0, x1, y1, ex, ey, fx, fy; } Face;              // how sure, its box, the two eyes
static Face faces[16]; static int seen;
static float over(const Face *a, const Face *b) { float w = lo(a->x1, b->x1) - hi(a->x0, b->x0), h = lo(a->y1, b->y1) - hi(a->y0, b->y0); if (w <= 0 || h <= 0) return 0; float i = w * h; return i / ((a->x1 - a->x0) * (a->y1 - a->y0) + (b->x1 - b->x0) * (b->y1 - b->y0) - i); }
OUT(find) int find(void) {
  static Face c[896]; int n = 0; float M = hi(pw[0], ph[0]), s = M / 128, ox = (M - pw[0]) / 2, oy = (M - ph[0]) / 2, m[6] = {s, 0, -ox, 0, s, -oy};
  show(&finder, m, 1 / 127.5f, -1);
  { const T *t = finder.t + finder.first; float *d = finder.x + t->at; EACH(y, 128) EACH(x, 128) { float u = (x + .5f) * s - ox, v = (y + .5f) * s - oy; if (u < 0 || v < 0 || u > pw[0] || v > ph[0]) { float *p = d + (y * 128 + x) * 4; p[0] = p[1] = p[2] = -1; } } }   // nothing beyond the photo
  run(&finder);
  EACH(g, 2) { int S = g ? 8 : 16, K = g ? 6 : 2, sr = ROW(K), br = ROW(K * 16); const float *sc = last(&finder, g ? 1 : 0), *bx = last(&finder, g ? 3 : 2);
    EACH(y, S) EACH(x, S) EACH(k, K) { float q = sc[(y * S + x) * sr + k]; if (q < 0) continue; const float *b = bx + (y * S + x) * br + k * 16; float ax = (x + .5f) / S, ay = (y + .5f) / S;
      float X = b[0] / 128 + ax, Y = b[1] / 128 + ay, W = b[2] / 256, H = b[3] / 256; Face *f = c + n++; f->s = sig(q);
#define PX(v) ((v) * M - ox)
#define PY(v) ((v) * M - oy)
      f->x0 = PX(X - W); f->x1 = PX(X + W); f->y0 = PY(Y - H); f->y1 = PY(Y + H); f->ex = PX(b[4] / 128 + ax); f->ey = PY(b[5] / 128 + ay); f->fx = PX(b[6] / 128 + ax); f->fy = PY(b[7] / 128 + ay); } }
  for (seen = 0; seen < 16; seen++) {                                         // the surest one, with every guess that means the same face
    int best = -1; EACH(i, n) if (c[i].s > 0 && (best < 0 || c[i].s > c[best].s)) best = i; if (best < 0) break;
    Face b = c[best], f = {0}; float w = 0; EACH(i, n) if (c[i].s > 0 && (i == best || over(&b, c + i) > .3f)) { float q = c[i].s; w += q; EACH(j, 8) ((float *)&f)[j + 1] += ((float *)(c + i))[j + 1] * q; c[i].s = 0; }
    EACH(j, 8) ((float *)&f)[j + 1] /= w; f.s = b.s; faces[seen] = f; }
  EACH(i, seen) for (int j = i + 1; j < seen; j++) if ((faces[j].x1 - faces[j].x0) * faces[j].s > (faces[i].x1 - faces[i].x0) * faces[i].s) { Face t = faces[i]; faces[i] = faces[j]; faces[j] = t; }
  return seen;
}

// ---- Its points ---------------------------------------------------------------------------------------------------------
enum { EYE_A = 0, EYE_B = 6, MID = 12, TIP = 21, BASE = 23, LIP_A = 26, LIP_B = 27, CHIN = 32, BROW_A = 33, BROW_B, SIDE_A, SIDE_B, MOUTH_A, MOUTH_B, IN_A, IN_B, POINTS };
static float P[POINTS][2], V[8]; static int had;                              // V: how sure, turned, eye to mouth in the photo's pixels, light, how tall in it, eyes open
OUT(said) const float *said(void) { return V; }
OUT(face) float face(int which) {
  float cx, cy, s, dx, dy;
  if (which >= 0) { if (which >= seen) return 0; Face *f = faces + which; cx = (f->x0 + f->x1) / 2; cy = (f->y0 + f->y1) / 2; s = hi(f->x1 - f->x0, f->y1 - f->y0) * 1.5f; dx = f->fx - f->ex; dy = f->fy - f->ey; had = 0; }
  EACH(pass, which < 0 ? 1 : 2) {
    if (which < 0 || pass) { if (which < 0 && !had) return 0; float a = 1e9f, b = 1e9f, c = -1e9f, d = -1e9f; EACH(i, POINTS) { a = lo(a, P[i][0]); b = lo(b, P[i][1]); c = hi(c, P[i][0]); d = hi(d, P[i][1]); } cx = (a + c) / 2; cy = (b + d) / 2; s = hi(c - a, d - b) * 1.5f; dx = P[EYE_B][0] - P[EYE_A][0]; dy = P[EYE_B][1] - P[EYE_A][1]; }
    float r = root(dx * dx + dy * dy) + 1e-6f, u = dx / r * s / 192, v = dy / r * s / 192, m[6] = {u, -v, cx - 96 * u + 96 * v, v, u, cy - 96 * v - 96 * u};
    show(&points, m, 1 / 255.f, 0); run(&points);
    const float *q = last(&points, 0); EACH(i, POINTS) { float x = q[i * 3], y = q[i * 3 + 1]; P[i][0] = m[0] * x + m[1] * y + m[2]; P[i][1] = m[3] * x + m[4] * y + m[5]; }
    V[0] = sig(last(&points, 1)[0]);
  }
  had = V[0] > .5f; return V[0];
}

// ---- The portrait -------------------------------------------------------------------------------------------------------
// On a sheet 1240 wide and 1500 tall the eyes are at 640 and the mouth at 930, whoever it is; the nose, the brows and the
// chin meet the average there, most where the two halves touch and not at all further out, so everyone still looks like themselves.
#define SHEET_W 1240.f
#define SHEET_H 1500.f
#define EYES 640.f
#define MOUTH 930.f
#define E2M (MOUTH - EYES)
static float ease(float t) { t = in(t, 0, 1); return t * t * (3 - 2 * t); }
static float along(const float *x, const float *y, int n, float v) { if (v <= x[0]) return y[0]; for (int i = 1; i < n; i++) if (v <= x[i]) return y[i - 1] + (y[i] - y[i - 1]) * (v - x[i - 1]) / hi(1e-4f, x[i] - x[i - 1]); return y[n - 1]; }
static float M[6], DX[1501], DY[1501];
static void place(void) {
  float a[2] = {0}, b[2] = {0}, q[POINTS][2]; EACH(i, 6) EACH(k, 2) { a[k] += P[EYE_A + i][k] / 6; b[k] += P[EYE_B + i][k] / 6; }
  float ox = (a[0] + b[0]) / 2, oy = (a[1] + b[1]) / 2, mx = (P[LIP_A][0] + P[LIP_B][0]) / 2 - ox, my = (P[LIP_A][1] + P[LIP_B][1]) / 2 - oy, ux = b[0] - a[0], uy = b[1] - a[1], r = root(ux * ux + uy * uy) + 1e-6f, g = root(mx * mx + my * my) + 1e-6f;
  ux = ux / r * 2 + my / g; uy = uy / r * 2 - mx / g; r = root(ux * ux + uy * uy); ux /= r; uy /= r;         // upright by the eyes, and by the line from them to the mouth
  float d = -uy * mx + ux * my, k = E2M / hi(d, 1e-3f); V[2] = d;
  EACH(i, POINTS) { float x = P[i][0] - ox, y = P[i][1] - oy; q[i][0] = (ux * x + uy * y) * k + SHEET_W / 2; q[i][1] = (-uy * x + ux * y) * k + EYES; }
  M[0] = ux / k; M[1] = -uy / k; M[3] = uy / k; M[4] = ux / k; M[2] = ox - M[0] * SHEET_W / 2 - M[1] * EYES; M[5] = oy - M[3] * SHEET_W / 2 - M[4] * EYES;
  float w = 1e-3f + (q[SIDE_B][0] - q[SIDE_A][0]); V[1] = ((q[TIP][0] - q[SIDE_A][0]) - (q[SIDE_B][0] - q[TIP][0])) / w;
  V[5] = ((q[3][1] - q[2][1]) / hi(1, q[1][0] - q[0][0]) + (q[9][1] - q[8][1]) / hi(1, q[6][0] - q[7][0])) / 2;
  float brow = (q[BROW_A][1] + q[BROW_B][1]) / 2, mouth = (q[LIP_A][1] + q[LIP_B][1]) / 2, cb = EYES - .36f * E2M, cn = EYES + .62f * E2M, cc = EYES + 1.62f * E2M, G = .10f * E2M;
  float sb = cb + in(brow - cb, -G, G), sn = cn + in(q[BASE][1] - cn, -G, G), sc = cc + in(q[CHIN][1] - cc, -G, G);
  float X[9] = {0, cb - 160, cb, EYES, cn, MOUTH, cc, cc + 220, SHEET_H}, Y[9] = {0, cb - 160 + (sb - cb) * .6f, sb, EYES, sn, mouth, sc, cc + 220 + (sc - cc) * .6f, SHEET_H};
  float ly[CHIN - MID + 1], lx[CHIN - MID + 1]; int n = 0; EACH(i, CHIN - MID + 1) { float yy = q[MID + i][1], xx = q[MID + i][0]; int j = n++; while (j > 0 && ly[j - 1] > yy) { ly[j] = ly[j - 1]; lx[j] = lx[j - 1]; j--; } ly[j] = yy; lx[j] = xx; }
  static float t[1501]; EACH(y, 1501) { DY[y] = along(X, Y, 9, y) - y; t[y] = in(along(ly, lx, n, y + DY[y]) - SHEET_W / 2, -90, 90); }
  EACH(y, 1501) { float s = 0; for (int j = -30; j <= 30; j++) s += t[y + j < 0 ? 0 : y + j > 1500 ? 1500 : y + j]; DX[y] = s / 61; }
}
/** Where in the photo a place on the sheet comes from */
static inline void from(float x, float y, float *u, float *v) {
  int r = in(y, 0, 1500); float o = mag(x - SHEET_W / 2), sx = x + DX[r] * (1 - ease((o - 10) / 330)), sy = y + DY[r] * (1 - ease((o - 60) / 420)); *u = M[0] * sx + M[1] * sy + M[2]; *v = M[3] * sx + M[4] * sy + M[5];
}
static u8 *paper; static float *A1, *A2, *A3, *A4, *A5; static int most;
static void blur(const float *s, float *d, float *t, int w, int h, int r) {    // the mean of a square around each place, in two passes
  EACH(y, h) { const float *p = s + y * w; float a = 0; for (int x = -r; x <= r; x++) a += p[x < 0 ? 0 : x >= w ? w - 1 : x]; EACH(x, w) { t[y * w + x] = a / (2 * r + 1); a += p[x + r + 1 >= w ? w - 1 : x + r + 1] - p[x - r < 0 ? 0 : x - r]; } }
  static float a[1200]; EACH(x, w) a[x] = 0; for (int y = -r; y <= r; y++) { const float *p = t + (y < 0 ? 0 : y >= h ? h - 1 : y) * w; EACH(x, w) a[x] += p[x]; }
  float k = 1.f / (2 * r + 1); EACH(y, h) { const float *p = t + (y + r + 1 >= h ? h - 1 : y + r + 1) * w, *q = t + (y - r < 0 ? 0 : y - r) * w; float *o = d + y * w; EACH(x, w) { o[x] = a[x] * k; a[x] += p[x] - q[x]; } }
}
static float held[256 * 256]; static int holding;
/** `steady`: 0 for a photo, else how much of the last outline stays, for a camera that shows one after another */
OUT(cut) u8 *cut(int W, float steady) {
  int H = W * 75 / 62, N = W * H, w = W > 600 ? W / 2 : W, h = W > 600 ? H / 2 : H, n = w * h; float k = SHEET_W / W;
  if (N > most) { paper = take(N * 2); A1 = take(N * 4); A2 = take(N * 4); A3 = take(N * 4); A4 = take(N * 4); A5 = take(N * 4); most = N; }
  u8 *g = paper, *al = paper + N; place(); halve();
  float s = root(M[0] * M[0] + M[3] * M[3]);                                  // photo pixels to one of the sheet's
  { const T *t = outline.t + outline.first; float *d = outline.x + t->at, c[3], u, v; int l = level(s * SHEET_H / 256); EACH(y, 256) EACH(x, 256) { from((x + .5f) * SHEET_W / 256, (y + .5f) * SHEET_H / 256, &u, &v); at(l, u, v, c); EACH(i, 3) d[i] = c[i] / 255; d[3] = 0; d += 4; } }
  run(&outline);
  static float m[256 * 256]; { const float *q = last(&outline, 0); int R = ROW(1); EACH(i, 65536) m[i] = q[i * R]; }
  // Only the one the face belongs to: whoever stands behind isn't part of it
  { static u8 mark[65536]; static int line[65536]; int a = 0, b = 0; memset(mark, 0, 65536); int y0 = 256 * EYES / SHEET_H, y1 = 256 * MOUTH / SHEET_H; for (int y = y0; y <= y1; y += 6) for (int x = 100; x <= 156; x += 8) { int i = y * 256 + x; if (m[i] > .4f && !mark[i]) { mark[i] = 1; line[b++] = i; } }
    while (a < b) { int i = line[a++], x = i & 255, y = i >> 8; if (x > 0 && !mark[i - 1] && m[i - 1] > .4f) { mark[i - 1] = 1; line[b++] = i - 1; } if (x < 255 && !mark[i + 1] && m[i + 1] > .4f) { mark[i + 1] = 1; line[b++] = i + 1; } if (y > 0 && !mark[i - 256] && m[i - 256] > .4f) { mark[i - 256] = 1; line[b++] = i - 256; } if (y < 255 && !mark[i + 256] && m[i + 256] > .4f) { mark[i + 256] = 1; line[b++] = i + 256; } }
    if (b > 2000) EACH(i, 65536) if (!mark[i] && m[i] > .4f) m[i] = 0; }
  // How far out hair may reach: a little past the outline, never across the room
  static float reach[256 * 256], pass[256 * 256]; EACH(y, 256) EACH(x, 256) { float q = 0; for (int j = x < 6 ? 0 : x - 6; j <= x + 6 && j < 256; j++) q = hi(q, m[y * 256 + j]); pass[y * 256 + x] = q; }
  EACH(y, 256) EACH(x, 256) { float q = 0; for (int j = y < 4 ? 0 : y - 4; j <= y + 4 && j < 256; j++) q = hi(q, pass[j * 256 + x]); reach[y * 256 + x] = in(q * 1.6f - .3f, 0, 1); }
  static float soft_[256 * 256]; blur(reach, soft_, pass, 256, 256, 3);
  if (steady > 0 && holding) EACH(i, 65536) held[i] = m[i] = m[i] + (held[i] - m[i]) * steady; else if (steady > 0) EACH(i, 65536) held[i] = m[i]; holding = steady > 0;

  // Shades of grey, a little more of the red in them: skin comes out even and eyes stay dark
  { int l = level(s * k / 1.1f), Q = pw[l], Z = ph[l]; const u8 *p = pix[l]; float f = 1.f / (1 << l), u, v; int soft = s * k * f > .9f;
#define GREY(X, Y) (o = p + ((Y) * Q + (X)) * 4, o[0] * .40f + o[1] * .48f + o[2] * .12f)
    EACH(y, H) EACH(x, W) { from((x + .5f) * k, (y + .5f) * k, &u, &v); int away = u < 0 || v < 0 || u > pw[0] || v > ph[0]; const u8 *o; u = in(u * f - .5f, 0, Q - 1.001f); v = in(v * f - .5f, 0, Z - 1.001f); int X = u, Y = v; float a = u - X, b = v - Y, z = 0;
      if (soft || X < 1 || Y < 1 || X > Q - 3 || Y > Z - 3) { int e = X + 1 < Q ? X + 1 : X, d = Y + 1 < Z ? Y + 1 : Y; float q = GREY(X, Y), r = GREY(e, Y), t = GREY(X, d), j = GREY(e, d); q += (r - q) * a; t += (j - t) * a; z = q + (t - q) * b; }
      else { float wx[4] = {a * (-.5f + a * (1 - .5f * a)), 1 + a * a * (-2.5f + 1.5f * a), a * (.5f + a * (2 - 1.5f * a)), a * a * (-.5f + .5f * a)}, wy[4] = {b * (-.5f + b * (1 - .5f * b)), 1 + b * b * (-2.5f + 1.5f * b), b * (.5f + b * (2 - 1.5f * b)), b * b * (-.5f + .5f * b)}; EACH(j, 4) { float r = 0; EACH(i, 4) r += GREY(X + i - 1, Y + j - 1) * wx[i]; z += r * wy[j]; } }
      g[y * W + x] = in(z + .5f, 0, 255); A5[y * W + x] = away; } }

  // The outline follows what's in the picture (a guided filter), down to the hair
  { int q = W / w, r = w > 600 ? 12 : (int)(w * .019f) + 1; float *I = A1, *p = A2;
    EACH(y, h) EACH(x, w) { int S = 0; EACH(j, q) EACH(i, q) S += g[(y * q + j) * W + x * q + i]; I[y * w + x] = S / (255.f * q * q); float fx = in((x + .5f) * 256 / w - .5f, 0, 254.99f), fy = in((y + .5f) * 256 / h - .5f, 0, 254.99f); int X = fx, Y = fy; fx -= X; fy -= Y; const float *o = m + Y * 256 + X; float a = o[0] + (o[1] - o[0]) * fx, b = o[256] + (o[257] - o[256]) * fx; p[y * w + x] = a + (b - a) * fy; }
    static float *B1, *B2, *B3; static int had2; if (n > had2) { B1 = take(n * 4); B2 = take(n * 4); B3 = take(n * 4); had2 = n; }
    blur(I, B1, A4, w, h, r); blur(p, B2, A4, w, h, r); EACH(i, n) A3[i] = I[i] * p[i]; blur(A3, B3, A4, w, h, r); EACH(i, n) { A3[i] = I[i] * I[i]; B3[i] -= B1[i] * B2[i]; }
    blur(A3, A2, A4, w, h, r); EACH(i, n) { float v = A2[i] - B1[i] * B1[i], a = B3[i] / (v + 1e-4f); A3[i] = a; B3[i] = B2[i] - a * B1[i]; }
    blur(A3, B1, A4, w, h, r); blur(B3, B2, A4, w, h, r);
    EACH(y, H) EACH(x, W) { int i = y * W + x; float a, b; if (q == 1) { a = B1[i]; b = B2[i]; } else { float fx = in((x + .5f) / q - .5f, 0, w - 1.01f), fy = in((y + .5f) / q - .5f, 0, h - 1.01f); int X = fx, Y = fy; fx -= X; fy -= Y; int o = Y * w + X; float c = B1[o] + (B1[o + 1] - B1[o]) * fx, d = B1[o + w] + (B1[o + w + 1] - B1[o + w]) * fx; a = c + (d - c) * fy; c = B2[o] + (B2[o + 1] - B2[o]) * fx; d = B2[o + w] + (B2[o + w + 1] - B2[o + w]) * fx; b = c + (d - c) * fy; }
      float fx = in((x + .5f) * 256 / W - .5f, 0, 254.99f), fy = in((y + .5f) * 256 / H - .5f, 0, 254.99f); int X = fx, Y = fy; fx -= X; fy -= Y; const float *o = soft_ + Y * 256 + X; float c = o[0] + (o[1] - o[0]) * fx, d = o[256] + (o[257] - o[256]) * fx;
      al[i] = in((a * g[i] / 255 + b - .18f) / .64f, 0, 1) * (c + (d - c) * fy) * 255 * (1 - A5[i]) + .5f; } }
  // Where the photo ends before the sheet does, the person fades out instead of being cut
  { int f = hi(4, W / 26); EACH(x, W) { int e = H; while (e > 0 && A5[(e - 1) * W + x] > .5f) e--; if (e < H) for (int y = e - f < 0 ? 0 : e - f; y < e; y++) al[y * W + x] = al[y * W + x] * (e - y) / f; } int e = H; while (e > 0 && A5[(e - 1) * W + W / 2] > .5f) e--; V[4] = (float)e / H; }

  // Levels from the person alone: their darkest is dark and their brightest is light. Nobody's skin is moved towards anybody
  // else's: a face in the dark is lifted a little, and never past its own highlights.
  { int c[256] = {0}, all = 0, a = 0, x = 0, y = 255; float light = 0; EACH(i, N) if (al[i] > 230) { c[g[i]]++; all++; light += g[i]; } V[3] = all ? light / all / 255 : 0;
    while (x < 255 && (a += c[x]) < all / 100) x++; a = 0; while (y > 0 && (a += c[y]) < all / 200) y--;
    float d = x, e = hi(y, d + 110), t[256]; if (all < 100) { d = 0; e = 255; }
    static float ld, le; if (steady > 0 && holding == 1 && le > 0) { d = ld + (d - ld) * (1 - steady); e = le + (e - le) * (1 - steady); } ld = d; le = e;
    // A bright face keeps its shape: what would come out as paper is held back until its middle is a middle
    float mean = 0; if (all) EACH(i, 256) mean += c[i] * in((i - d) / (e - d), 0, 1) / all; float bend = mean > .46f ? in(1 + (mean - .46f) * 2.6f, 1, 1.7f) : 1;
    static float lb; if (steady > 0 && holding == 1 && lb > 0) bend = lb + (bend - lb) * (1 - steady); lb = bend;
    EACH(i, 256) { float v = in((i - d) / (e - d), 0, 1); v = v > 0 ? ex(bend * ln(v)) : 0; v += .07f * v * (1 - v) * (2 * v - 1) * 4; t[i] = in(5 + v * 247, 0, 255); }
    EACH(i, N) g[i] = t[g[i]] + .5f; }
  return paper;
}
#ifndef __wasm__
// For holding it against Google's own runtime: one network at a time, a picture in and any of its tensors out
Net *net(int i) { return i == 0 ? &finder : i == 1 ? &points : &outline; }
float *tensor(int i, int t) { Net *N = net(i); return N->x + N->t[t].at; }
void go(int i) { run(net(i)); }
float *where_points(void) { return P[0]; }
#endif
