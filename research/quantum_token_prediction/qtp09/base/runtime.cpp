// Serving only. No input to the training table changes after compilation.
#include "counts.cpp"
struct Term {
  float scale, bias[V];
};
struct Compiled {
  Book *book;
  double w[10];
  std::unordered_map<uint64_t, Term> hot;
  explicit Compiled(Book *b, const double *weights, size_t cap) : book(b) {
    std::copy(weights, weights + 10, w);
    // Precompute the most frequent contexts using only training counts.
    std::vector<std::pair<int, uint64_t>> rank;
    rank.reserve(b->rows.size());
    for (auto &item : b->rows)
      rank.push_back({-item.second.tot, item.first});
    cap = std::min(cap, rank.size());
    std::partial_sort(rank.begin(), rank.begin() + cap, rank.end());
    hot.reserve(cap);
    for (size_t i = 0; i < cap; i++) {
      uint64_t key = rank[i].second;
      int64_t h[DEPTH];
      int n = 0;
      for (uint64_t part = key; part; part >>= 10)
        h[n++] = (part & 1023) - 1;
      expand(h, n, hot[key]);
    }
  }
  void expand(const int64_t *h, int len, Term &term) const {
    float st[3] = {};
    book->read(h, len, term.bias, st, -1);
    double n = st[1], d = st[2];
    double x[] = {1, st[0] / 5., std::log1p(n) / 10, std::log1p(d) / 6,
                  n / std::max(n + d, 1.)};
    double a = 0, b = 0;
    for (int i = 0; i < 5; i++) {
      a += w[2 * i] * x[i];
      b += w[2 * i + 1] * x[i];
    }
    term.scale = float(a);
    for (float &v : term.bias)
      v *= float(b);
  }
  bool score(const int64_t *h, int len, float *z, bool use_cache) const {
    // Every populated longer key has all its shorter suffixes.
    const Term *t = nullptr;
    Term tmp;
    if (use_cache) {
      uint64_t key = 0;
      for (int i = 1; i <= std::min(len, DEPTH); i++) {
        uint64_t next = (key << 10) + h[len - i] + 1;
        if (book->rows.find(next) == book->rows.end())
          break;
        key = next;
      }
      auto hit = hot.find(key);
      if (hit != hot.end())
        t = &hit->second;
    }
    bool ok = t != nullptr;
    if (!ok) {
      expand(h, len, tmp);
      t = &tmp;
    }
    for (int i = 0; i < V; i++)
      z[i] = t->scale * z[i] + t->bias[i];
    return ok;
  }
};
extern "C" {
Compiled *compile_book(Book *b, const double *w, size_t cap) {
  return new Compiled(b, w, cap);
}
void free_head(Compiled *c) { delete c; }
int fuse(Compiled *c, const int64_t *h, int len, float *z, int use) {
  return c->score(h, len, z, use);
}
size_t hot_size(Compiled *c) { return c->hot.size() * sizeof(Term); }
}
// Optional skip table. Its logits contain no information from held-out labels.
struct SkipRow {
  double confidence;
  float z[V];
};
struct Gate {
  const Compiled *head;
  std::unordered_map<uint64_t, SkipRow> skip;
  Gate(const Compiled *c, double inv) : head(c) {
    skip.reserve(c->hot.size());
    for (const auto &item : c->hot) {
      auto &r = skip[item.first];
      int64_t h[DEPTH];
      int n = 0;
      for (uint64_t part = item.first; part; part >>= 10)
        h[n++] = (part & 1023) - 1;
      float st[3] = {};
      c->book->read(h, n, r.z, st, -1);
      double sum = 0, mx = 0;
      for (float &v : r.z) {
        v *= float(inv);
        double p = std::exp(double(v));
        sum += p;
        mx = std::max(mx, p);
      }
      r.confidence = mx / sum;
    }
  }
  const SkipRow *find(const int64_t *h, int len) const {
    uint64_t key = 0;
    for (int i = 1; i <= std::min(len, DEPTH); i++) {
      uint64_t next = (key << 10) + h[len - i] + 1;
      if (head->book->rows.find(next) == head->book->rows.end())
        break;
      key = next;
    }
    auto it = skip.find(key);
    return it == skip.end() ? nullptr : &it->second;
  }
};
extern "C" {
Gate *make_gate(Compiled *c, double inv) { return new Gate(c, inv); }
void free_gate(Gate *g) { delete g; }
size_t gate_size(Gate *g) { return g->skip.size() * sizeof(SkipRow); }
bool try_skip(Gate *g, const int64_t *h, int len, double threshold, float *z) {
  auto r = g->find(h, len);
  if (!r || r->confidence < threshold)
    return false;
  std::copy(r->z, r->z + V, z);
  return true;
}
void confidence(Gate *g, const int64_t *x, int n, int t, double *out) {
  for (int i = 0; i < n; i++) {
    auto r = g->find(x + i - i % t, 1 + i % t);
    out[i] = r ? r->confidence : -1.;
  }
}
}
