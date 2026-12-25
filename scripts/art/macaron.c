// A macaron, once, in no color: how light and how dark each point of it is. The page lays any color under it.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { V a = { x, y, z }; return a; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V norm(V a) { return mul(a, 1.f / sqrtf(dot(a, a) + 1e-20f)); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float smax(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0) / k; return fmaxf(a, b) + h * h * k * .25f; }
static inline float smin(float a, float b, float k) { return -smax(-a, -b, k); }
static inline unsigned h3(int x, int y, int z) { unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u + (unsigned)z * 2147483647u + 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
static float worley(V p) { // distance to the nearest crumb
  int ix = (int)floorf(p.x), iy = (int)floorf(p.y), iz = (int)floorf(p.z); float best = 9;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) {
    unsigned h = h3(ix + a, iy + b, iz + c); float dx = ix + a + (h & 1023) / 1023.f - p.x, dy = iy + b + ((h >> 10) & 1023) / 1023.f - p.y, dz = iz + c + ((h >> 20) & 1023) / 1023.f - p.z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
  return sqrtf(best);
}
static float vnoise(V p) {
  int ix = (int)floorf(p.x), iy = (int)floorf(p.y), iz = (int)floorf(p.z); float fx = p.x - ix, fy = p.y - iy, fz = p.z - iz; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
#define H(a, b, c) ((h3(ix + a, iy + b, iz + c) & 65535) / 65535.f)
  float x00 = H(0,0,0) + (H(1,0,0) - H(0,0,0)) * fx, x10 = H(0,1,0) + (H(1,1,0) - H(0,1,0)) * fx, x01 = H(0,0,1) + (H(1,0,1) - H(0,0,1)) * fx, x11 = H(0,1,1) + (H(1,1,1) - H(0,1,1)) * fx;
  float y0 = x00 + (x10 - x00) * fy, y1 = x01 + (x11 - x01) * fy; return y0 + (y1 - y0) * fz;
}
static float shell(V p, float y0, float h, float seed) { // the dome and its frilly foot, y up
  float r = sqrtf(p.x * p.x + p.z * p.z), y = p.y - y0;
  float yy = fmaxf(y, 0) / h, f = powf(r / 1.f, 2.7f) + powf(yy, 2.15f), k = powf(f + 1e-6f, 1 / 2.4f), dome = (k - 1) * h * .82f;
  dome = smax(dome, -y - .015f, .05f);
  float a = .1f, b = .074f, yc = y0 - .046f, dy = p.y - yc, dr = fmaxf(r - .892f, 0), foot = (sqrtf(dr * dr / (a * a) + dy * dy / (b * b)) - 1) * b * .9f;
  if (foot < .09f) { V q = v(p.x * 13.5f + seed, p.y * 14.f + seed * 2, p.z * 13.5f - seed); float w = worley(q), w2 = worley(v(q.x * 2.1f + 7, q.y * 2.1f, q.z * 2.1f)); foot += (w - .46f) * .042f + (w2 - .5f) * .012f; }
  return smin(dome, foot, .018f);
}
static float cream(V p) { float r = sqrtf(p.x * p.x + p.z * p.z), t = p.y / .1f, R = .93f - .05f * t * t + .012f * sinf(atan2f(p.z, p.x) * 7 + 1.3f) ; return smax(fabsf(p.y) - .1f, r - R, .06f) * .8f; }
static float part(V p, int id) { return id == 0 ? shell(p, .175f, .47f, 0) : id == 2 ? shell(v(p.x, -p.y, p.z), .175f, .33f, 5) : cream(p); }
static float all(V p) { return fminf(fminf(part(p, 0), part(p, 1)), part(p, 2)); }
static V grad(V p, int id) { const float e = .0016f; return norm(v(part(v(p.x + e, p.y, p.z), id) - part(v(p.x - e, p.y, p.z), id), part(v(p.x, p.y + e, p.z), id) - part(v(p.x, p.y - e, p.z), id), part(v(p.x, p.y, p.z + e), id) - part(v(p.x, p.y, p.z - e), id))); }
static float shadow(V p, V l) { float t = .03f, s = 1; for (int i = 0; i < 34 && t < 2.6f; i++) { float d = all(add(p, mul(l, t))); s = fminf(s, .5f + .5f * d / (.13f * t)); if (s < 0) break; t += clampf(d, .018f, .16f); } s = fmaxf(s, 0); return s * s * (3 - 2 * s); }
static float occ(V p, V n) { float o = 0, w = 1; for (int i = 1; i <= 6; i++) { float h = .012f + .052f * i; o += (h - all(add(p, mul(n, h)))) * w; w *= .72f; } return clampf(1 - 1.55f * o, 0, 1); }
int main(int argc, char **argv) {
  int W = atoi(argv[1]), H = atoi(argv[2]), N = argc > 3 ? atoi(argv[3]) : 4; float el = 13 * M_PI / 180, zoom = 1.115f;
  V eye = v(0, sinf(el) * 9 + .05f, cosf(el) * 9), fw = norm(v(0, -sinf(el), -cosf(el))), rt = v(1, 0, 0), up = v(0, cosf(el), -sinf(el)), L = norm(v(-.55f, .95f, .62f)), F = norm(v(.8f, .1f, .7f)), S = norm(v(-.62f, 1.25f, -.05f));
  for (int id = 0; id < 3; id++) {
    float *out = calloc((size_t)W * H * 3, sizeof(float)); // shade, shine, coverage
#pragma omp parallel for schedule(dynamic, 8)
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      float ss = 0, sp = 0, cov = 0;
      for (int a = 0; a < N; a++) for (int b = 0; b < N; b++) {
        float u = ((x + (a + .5f) / N) / W * 2 - 1) * zoom, w = -((y + (b + .5f) / N) / H * 2 - 1) * zoom * H / W;
        // nearly flat perspective: nine away
        V d = norm(add(fw, add(mul(rt, u / 9), mul(up, w / 9)))), p; float t = 7.4f; int hit = 0;
        for (int i = 0; i < 150; i++) { p = add(eye, mul(d, t)); float e = part(p, id); if (e < .0007f) { hit = 1; break; } t += e * .7f; if (t > 11) break; }
        if (!hit) continue;
        V n = grad(p, id); // the skin of a shell isn't glass: a breath of roughness
        if (id != 1) { V q = mul(p, 34); n = norm(add(n, mul(v(vnoise(q) - .5f, vnoise(v(q.y + 9, q.z, q.x)) - .5f, vnoise(v(q.z, q.x + 5, q.y)) - .5f), .055f))); }
        V o = add(p, mul(n, .006f)); float ao = occ(o, n), sh = shadow(o, L), nl = dot(n, L), dif = clampf((nl + .28f) / 1.28f, 0, 1), fill = clampf((dot(n, F) + .4f) / 1.4f, 0, 1), sky = .5f + .5f * n.y, rim = powf(1 - clampf(-dot(n, d), 0, 1), 3);
        float s = ao * (.40f * sky + .47f * (1 - sky) + .2f * fill) + .46f * dif * (.16f + .84f * sh);
        V hv = norm(add(S, mul(d, -1))); float nh = clampf(dot(n, hv), 0, 1); float spec = (id == 1 ? .06f : .22f) * powf(nh, 12) * ao + (id == 1 ? .05f : .3f) * powf(nh, 90) * ao + .10f * rim * ao * sky;
        ss += s; sp += spec; cov += 1;
      }
      float *o = out + (size_t)(y * W + x) * 3; if (cov > 0) { o[0] = ss / cov; o[1] = sp / cov; } o[2] = cov / (N * N);
    }
    char name[32]; sprintf(name, "p%d.f32", id); FILE *f = fopen(name, "wb"); fwrite(out, sizeof(float), (size_t)W * H * 3, f); fclose(f); free(out);
  }
  return 0;
}
