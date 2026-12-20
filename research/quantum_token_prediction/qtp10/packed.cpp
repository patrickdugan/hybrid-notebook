// QTP-09. Serving rows are immutable. The QTP-08 builder runs in a different
// process.
#include "base/runtime.cpp"
#include <fstream>
#include <limits>

struct SlimRow {
  uint64_t key;
  uint32_t begin, total;
};
struct Header {
  uint64_t magic, nrow, nedge, limit;
};
static_assert(sizeof(SlimRow) == 16 && sizeof(Header) == 32);

extern "C" int pack(Book *b, unsigned cutoff, const char *path) {
  std::vector<SlimRow> rows;
  for (const auto &pair : b->rows) {
    if (!pair.first || (cutoff && unsigned(pair.second.tot) >= cutoff))
      rows.push_back({pair.first, 0, uint32_t(pair.second.tot)});
  }
  std::sort(rows.begin(), rows.end(),
            [](SlimRow a, SlimRow b) { return a.key < b.key; });
  std::vector<uint32_t> edges;
  for (auto &r : rows) {
    r.begin = edges.size();
    for (int j = b->rows.at(r.key).head; j != -1; j = b->edges[j].next) {
      auto e = b->edges[j];
      if (e.n <= 0 || e.n >= (1 << 23) || e.id >= V || e.id < 0)
        return -1;
      edges.push_back((uint32_t(e.n) << 9) | uint32_t(e.id));
    }
  }
  Header h{909512, rows.size(), edges.size(), cutoff};
  rows.push_back({UINT64_MAX, uint32_t(edges.size()), 0});
  std::ofstream f(path, std::ios::binary);
  f.write((const char *)&h, sizeof(h));
  f.write((const char *)rows.data(), sizeof(SlimRow) * rows.size());
  f.write((const char *)edges.data(), sizeof(uint32_t) * edges.size());
  f.close();
  return f ? 0 : -2;
}

static void lookup(const Header *data, const int64_t *h, int len, float *out,
                   float *stat) {
  const SlimRow *rows = (const SlimRow *)(data + 1);
  const uint32_t *edges = (const uint32_t *)(rows + data->nrow + 1);
  float base[V];
  uint64_t key = 0;
  const SlimRow *r = rows;
  for (int k = 0; k <= std::min(len, DEPTH); k++) {
    if (k) {
      key = (key << 10) + h[len - k] + 1;
      r = std::lower_bound(
          rows, rows + data->nrow, key,
          [](const SlimRow &r, uint64_t k) { return r.key < k; });
      if (r->key != key)
        break;
    }
    uint32_t types = r[1].begin - r[0].begin;
    float inv = 1.f / (r->total + (k ? float(types) : V * .5f));
    if (!k)
      std::fill(out, out + V, .5f * inv);
    else
      for (int i = 0; i < V; i++)
        out[i] *= (types * inv);
    for (uint32_t j = r->begin; j < r[1].begin; j++) {
      uint32_t edge = edges[j];
      out[edge & 511] += (edge >> 9) * inv;
    }
    if (!k)
      std::copy(out, out + V, base);
    stat[0] = k;
    stat[1] = r->total;
    stat[2] = types;
  }
  for (int i = 0; i < V; i++)
    out[i] = std::log(.98f * out[i] + .02f * base[i]);
}
extern "C" void scan_packed(const Header *data, const int64_t *x, int blocks,
                            float *out, float *st) {
  for (int i = 0; i < blocks * 64; i++)
    lookup(data, x + i - i % 64, 1 + i % 64, out + size_t(i) * V, st + 3 * i);
}
// Use the same online scorer for both storage formats. coeff is a row-major 5 x
// 2 matrix.
extern "C" void fused(const void *index, bool original, const int64_t *h,
                      int len, const double *coeff, float *z, bool hybrid) {
  float st[3] = {}, q[V];
  if (original)
    ((Book *)index)->read(h, len, q, st, -1);
  else
    lookup((const Header *)index, h, len, q, st);
  double n = st[1], d = st[2];
  const double x[] = {1, st[0] / 5., std::log1p(n) / 10, std::log1p(d) / 6,
                      n / std::max(n + d, 1.)};
  double a = 0, b = 0;
  for (int i = 0; i < 5; i++) {
    a += coeff[2 * i] * x[i];
    b += coeff[2 * i + 1] * x[i];
  }
  if (hybrid)
    for (int i = 0; i < V; i++)
      z[i] = float(a) * z[i] + float(b) * q[i];
  else
    for (int i = 0; i < V; i++)
      z[i] = float(b) * q[i];
}
