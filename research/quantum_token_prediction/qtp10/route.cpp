// QTP-10. The longest observed suffix identifies both reference distributions.
#include "packed.cpp"
#include <utility>

static inline const SlimRow *firstrow(const Header *idx) {
  return reinterpret_cast<const SlimRow *>(idx + 1);
}
static inline const SlimRow *searchrow(const Header *idx, uint64_t key) {
  const SlimRow *rows = firstrow(idx);
  return std::lower_bound(
      rows, rows + idx->nrow, key,
      [](const SlimRow &r, uint64_t k) { return r.key < k; });
}
static inline uint32_t deepest(const Header *idx, const int64_t *h, int len) {
  const SlimRow *base = firstrow(idx), *r = base;
  for (int j = 1; j <= std::min(len, DEPTH); j++) {
    uint64_t key = (r->key << 10) + h[len - j] + 1;
    auto next = searchrow(idx, key);
    if (next->key != key)
      break;
    r = next;
  }
  return uint32_t(r - base);
}
extern "C" void row_ids(const Header *idx, const int64_t *x, int n,
                        uint32_t *ids) {
  for (int i = 0; i < n; i++)
    ids[i] = deepest(idx, x + i - i % 64, i % 64 + 1);
}
static void probs(const Header *idx, uint64_t key, float inverse, double *p) {
  int64_t h[DEPTH];
  int len = 0;
  while (key) {
    h[len++] = (key & 1023) - 1;
    key >>= 10;
  }
  float q[V], stats[3] = {};
  lookup(idx, h, len, q, stats);
  double sum = 0;
  for (int i = 0; i < V; i++) {
    p[i] = std::exp(double(inverse * q[i]));
    sum += p[i];
  }
  for (int i = 0; i < V; i++)
    p[i] /= sum;
}
extern "C" void rules(const Header *idx, float inv, size_t start, size_t stop,
                      double *out) {
  auto rows = firstrow(idx);
  for (size_t j = start; j < stop; j++, out += 5) {
    double p[V], s[V];
    const SlimRow *r = rows + j;
    probs(idx, r->key, inv, p);
    double h = 0, top = 0, second = 0;
    for (double a : p) {
      h -= a * std::log(a);
      if (a > top) {
        second = top;
        top = a;
      } else
        second = std::max(second, a);
    }
    out[0] = h;
    out[1] = 1 - top;
    out[2] = second - top;
    out[3] = out[4] = 0;
    if (!j || r->total >= 4)
      continue;
    while (r->key && r->total < 4)
      r = searchrow(idx, r->key >> 10);
    probs(idx, r->key, inv, s);
    for (int i = 0; i < V; i++) {
      double a = p[i], b = s[i], m = .5 * (a + b);
      out[3] += std::abs(a - b) * .5;
      out[4] += .5 * (a * std::log(a / m) + b * std::log(b / m));
    }
  }
}
// Streaming scorer. An optional code lookup uses the same index and no second
// distribution.
extern "C" int prefix(const Header *idx, const int64_t *h, int n,
                      const uint8_t *codes, float inv, float *raw, float *logq,
                      float *st) {
  lookup(idx, h, n, raw, st);
  for (int j = 0; j < V; j++)
    logq[j] = inv * raw[j];
  if (!codes)
    return 0;
  uint32_t id = deepest(idx, h, n);
  return (codes[id / 4] >> (2 * (id % 4))) & 3;
}
extern "C" void fuse_readout(float *logits, const float *raw, const float *st,
                             const double *w) {
  double n = st[1], d = st[2];
  double f[] = {1, st[0] / 5., std::log1p(n) / 10, std::log1p(d) / 6,
                n / std::max(1., n + d)};
  double a = 0, b = 0;
  for (int i = 0; i < 5; i++) {
    a += f[i] * w[2 * i];
    b += f[i] * w[2 * i + 1];
  }
  for (int j = 0; j < V; j++)
    logits[j] = float(a) * logits[j] + float(b) * raw[j];
}
// First-layer K and V depend only on the observed input and position.
// Reconstruct exactly the missing span when queried. No prior attention outputs
// are required.
struct Projection {
  const float *token, *position, *shift, *invstd, *embedding, *pos;
  float *h, *q, *k, *v;
};
extern "C" void project(Projection *p, const int64_t *ids, int start,
                        int last) {
  for (int i = start; i <= last; i++) {
    const int id = ids[i];
    float scale = p->invstd[i * V + id];
    const float *tok = p->token + 192 * id, *pos = p->position + 192 * i;
    for (int j = 0; j < 64; j++) {
      int at = (j / 16) * 1024 + i * 16 + (j % 16);
      p->k[at] = p->shift[64 + j] + scale * (tok[64 + j] + pos[64 + j]);
      p->v[at] = p->shift[128 + j] + scale * (tok[128 + j] + pos[128 + j]);
    }
    if (i == last)
      for (int j = 0; j < 64; j++) {
        p->q[j] = p->shift[j] + scale * (tok[j] + pos[j]);
        p->h[j] = p->embedding[id * 64 + j] + p->pos[i * 64 + j];
      }
  }
}
