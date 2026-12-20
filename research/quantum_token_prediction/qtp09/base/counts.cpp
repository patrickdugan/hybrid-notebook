// Fixed-vocabulary suffix notebook. Entries are irreversible append-only counts
// during the single chronological training scan, then read-only for all
// inference.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <unordered_map>
#include <vector>
constexpr int V = 512, DEPTH = 5;
struct Edge {
  int id, n, next;
};
struct Row {
  int tot = 0, n = 0, head = -1;
};
struct Book {
  std::unordered_map<uint64_t, Row> rows;
  std::vector<Edge> edges;
  void add(uint64_t key, int y) {
    Row &r = rows[key];
    r.tot++;
    for (int j = r.head; j != -1; j = edges[j].next)
      if (edges[j].id == y) {
        ++edges[j].n;
        return;
      }
    edges.push_back({y, 1, r.head});
    r.head = int(edges.size()) - 1;
    ++r.n;
  }
  void read(const int64_t *h, int len, float *out, float *stat, int y) {
    float base[V];
    uint64_t key = 0;
    for (int k = 0; k <= std::min(len, DEPTH); ++k) {
      if (k)
        key = (key << 10) + h[len - k] + 1;
      auto it = rows.find(key);
      if (k && it == rows.end()) {
        if (y < 0)
          break;
        add(key, y);
        continue; // higher orders cannot exist either
      }
      Row r = it == rows.end() ? Row{} : it->second;
      float inv = 1.f / (r.tot + (k ? r.n : V * .5f));
      if (!k)
        std::fill(out, out + V, .5f * inv);
      else
        for (int i = 0; i < V; i++)
          out[i] *= (r.n * inv);
      for (int j = r.head; j != -1; j = edges[j].next)
        out[edges[j].id] += edges[j].n * inv;
      if (!k)
        std::copy(out, out + V, base);
      stat[0] = k;
      stat[1] = r.tot;
      stat[2] = r.n;
      if (y >= 0)
        add(key, y);
    }
    for (int i = 0; i < V; i++)
      out[i] = std::log(.98f * out[i] + .02f * base[i]);
  }
};
extern "C" {
Book *make_book() { return new Book(); }
void dispose(Book *b) { delete b; }
void batch(Book *b, const int64_t *a, int n, int T, float *out, float *st,
           int train) {
  for (int i = 0; i < n; i++)
    b->read(a + i - i % T, 1 + i % T, out + i * V, st + 3 * i,
            train ? a[i + 1] : -1);
}
void one(Book *b, const int64_t *h, int len, float *out, float *st) {
  b->read(h, len, out, st, -1);
}
size_t nrow(Book *b) { return b->rows.size(); }
size_t nedge(Book *b) { return b->edges.size(); }
}
extern "C" void build(Book *b, const int64_t *a, int n, int T) {
  for (int i = 0; i < n; i++) {
    uint64_t key = 0;
    for (int k = 0; k <= std::min(DEPTH, 1 + i % T); k++) {
      if (k)
        key = (key << 10) + a[i + 1 - k] + 1;
      b->add(key, a[i + 1]);
    }
  }
}
