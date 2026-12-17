"use strict";
/*
 * CHS-03 Experiment 1: Blind Discovery of 4-Qubit (2x2x2x2) Entanglement &
 * Secant Invariants.
 *
 * Reuses CHS-02's certified multi-prime CRT + exact BigInt nullspace engine
 * (../compactness_height_synthesis_02/discover.js) on 16-variable 4-qubit
 * tensors T in Q^2 (x) Q^2 (x) Q^2 (x) Q^2:
 *
 *   1A. Blind Discovery of Luque-Thibon Degree-2 Invariant H(T) in the FULL
 *       136-monomial quadratic space (zero symmetry priors):
 *       - From GL_2^(x4) orbits of W_4 (+ rank-1 states): d=1 (16/16 -> 0),
 *         d=2 (135/136 -> 1), recovering all 8 exact signed terms of H(T)
 *         out of 136 monomials, certified proper on GHZ_4 (H=1), Bell(x)Bell
 *         (H=2), and explicit rank-4 witness T_4 (H=-1).
 *       - Independently from the union of all four 1-vs-3 biseparable splits
 *         (1|234, 2|134, 3|124, 4|123): recovers the exact same unique H(T)
 *         (while any single split leaves a 28-dim kernel).
 *       - Active CEGIS undersampling refinement at d=2 (90 -> 136+ witnesses).
 *       - Exact rank-2 factorization H(T1+T2) = prod det(u_m, v_m) verified on
 *         50/50 random rank-2 tensors.
 *
 *   1B. Blind Discovery of 4-Qubit Secant-3 Obstructions (L, M, N) & Complete
 *       3-Dim Quartic SL_2^(x4) Invariant Ring {H^2, L, M}:
 *       - On rank-<=3 4-qubit tensors sigma_3((P^1)^4): certified 0-kernel at
 *         full d=1 (16/16), full d=2 (136/136), and full d=3 (816/816 via
 *         exact lazy-reduced mod-32749 elimination; weight-0 d=3 is empty).
 *       - In the exact 60-monomial torus weight-0 degree-4 slice (out of
 *         C(19,4) = 3876 monomials): exact CRT kernel yields rank=58/60 ->
 *         kerDim=2, matching span_Q{L(T), M(T)} identically (24 terms each:
 *         4x4 flattening determinants det(T_(12)(34)) and det(T_(13)(24))).
 *       - Exact symbolic & empirical syzygy L(T) - M(T) + N(T) = 0 verified
 *         identically across all 60 weight-0 monomials and 50/50 generic T.
 *       - Group-difference blind discovery f(g*T) - f(T) = 0 on SL_2^(x4)
 *         yields exact rank=57/60 -> kerDim=3 = span_Q{H^2, L, M}, splitting
 *         into secant-3 obstructions {L, M} vs H^2 (H^2(GHZ_4) = 1 != 0).
 *       - Explicit integer rank-4 witness T_4 with ALL THREE flattenings
 *         simultaneously invertible (L=-1, M=1, N=2, H=-1), plus Bell-product
 *         invariant fingerprints and secant-2 (rank-<=2) degree-3 separation.
 */

const D = require("../compactness_height_synthesis_02/discover.js");

const VARS_4Q = Array.from({ length: 16 }, (_, i) => "a" + i.toString(2).padStart(4, "0"));

function makeRng(seed) {
  let s = BigInt(seed);
  return (lo, hi) => {
    s = (s * 6364136223846793005n + 1442695040888963407n) & ((1n << 62n) - 1n);
    const span = BigInt(hi - lo + 1);
    return BigInt(lo) + ((s >> 16n) % span);
  };
}

// ==================== 4-Qubit Tensor Operations & Exact Invariants ====================

function rank1Tensor(u, v, w, z) {
  const T = new Array(16);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 2; k++) {
        for (let l = 0; l < 2; l++) {
          T[(i << 3) | (j << 2) | (k << 1) | l] =
            BigInt(u[i]) * BigInt(v[j]) * BigInt(w[k]) * BigInt(z[l]);
        }
      }
    }
  }
  return T;
}

function addTensors(A, B) {
  const out = new Array(16);
  for (let i = 0; i < 16; i++) out[i] = A[i] + B[i];
  return out;
}

function sumTensors(list) {
  let acc = new Array(16).fill(0n);
  for (const T of list) acc = addTensors(acc, T);
  return acc;
}

function applyMat2Mode(T, g, mode) {
  const out = new Array(16).fill(0n);
  const shift = 3 - mode;
  for (let idx = 0; idx < 16; idx++) {
    const bit = (idx >> shift) & 1;
    const idx0 = idx & ~(1 << shift);
    const idx1 = idx0 | (1 << shift);
    out[idx] = g[bit][0] * T[idx0] + g[bit][1] * T[idx1];
  }
  return out;
}

function applyLocal4(T, gs) {
  let cur = T.slice();
  for (let m = 0; m < 4; m++) cur = applyMat2Mode(cur, gs[m], m);
  return cur;
}

function randGL2(rng, bound = 2) {
  while (true) {
    const a = rng(-bound, bound), b = rng(-bound, bound);
    const c = rng(-bound, bound), d = rng(-bound, bound);
    if (a * d - b * c !== 0n) return [[a, b], [c, d]];
  }
}

function randSL2(rng, bound = 2) {
  // Product of elementary unipotent matrices: det === 1 identically.
  const t1 = rng(-bound, bound), t2 = rng(-bound, bound), t3 = rng(-bound, bound);
  const a = 1n + t1 * t2, b = t1, c = t2, d = 1n;
  return [[a, a * t3 + b], [c, c * t3 + d]];
}

function sampleRank1(rng, bound = 2) {
  while (true) {
    const u = [rng(-bound, bound), rng(-bound, bound)];
    const v = [rng(-bound, bound), rng(-bound, bound)];
    const w = [rng(-bound, bound), rng(-bound, bound)];
    const z = [rng(-bound, bound), rng(-bound, bound)];
    const T = rank1Tensor(u, v, w, z);
    if (T.some((x) => x !== 0n)) return { T, factors: [u, v, w, z] };
  }
}

function sampleRankK(rng, k, bound = 2) {
  while (true) {
    const terms = [];
    for (let r = 0; r < k; r++) terms.push(sampleRank1(rng, bound).T);
    const T = sumTensors(terms);
    if (T.some((x) => x !== 0n)) return T;
  }
}

function sampleBisep1vs3(rng, splitMode, bound = 2) {
  while (true) {
    const u = [rng(-bound, bound), rng(-bound, bound)];
    const B = Array.from({ length: 8 }, () => rng(-bound, bound));
    const T = new Array(16);
    for (let idx = 0; idx < 16; idx++) {
      const bits = [(idx >> 3) & 1, (idx >> 2) & 1, (idx >> 1) & 1, idx & 1];
      const mBit = bits[splitMode];
      const rem = bits.filter((_, i) => i !== splitMode);
      const bIdx = (rem[0] << 2) | (rem[1] << 1) | rem[2];
      T[idx] = u[mBit] * B[bIdx];
    }
    if (T.some((x) => x !== 0n)) return T;
  }
}

function evalH4(T) {
  const a = T.map(BigInt);
  return (
    a[0] * a[15] -
    a[1] * a[14] -
    a[2] * a[13] +
    a[3] * a[12] -
    a[4] * a[11] +
    a[5] * a[10] +
    a[6] * a[9] -
    a[7] * a[8]
  );
}

function det3(m) {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function det4(mat) {
  let res = 0n;
  for (let c = 0; c < 4; c++) {
    const sub = [];
    for (let r = 1; r < 4; r++) {
      const row = [];
      for (let j = 0; j < 4; j++) if (j !== c) row.push(mat[r][j]);
      sub.push(row);
    }
    const term = mat[0][c] * det3(sub);
    res += c % 2 === 0 ? term : -term;
  }
  return res;
}

function flat12_34(T) {
  return Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 4 }, (_, c) => BigInt(T[(r << 2) | c]))
  );
}

function flat13_24(T) {
  return Array.from({ length: 4 }, (_, r) => {
    const i = (r >> 1) & 1, k = r & 1;
    return Array.from({ length: 4 }, (_, c) => {
      const j = (c >> 1) & 1, l = c & 1;
      return BigInt(T[(i << 3) | (j << 2) | (k << 1) | l]);
    });
  });
}

function flat14_23(T) {
  return Array.from({ length: 4 }, (_, r) => {
    const i = (r >> 1) & 1, l = r & 1;
    return Array.from({ length: 4 }, (_, c) => {
      const j = (c >> 1) & 1, k = c & 1;
      return BigInt(T[(i << 3) | (j << 2) | (k << 1) | l]);
    });
  });
}

const evalL4 = (T) => det4(flat12_34(T));
const evalM4 = (T) => det4(flat13_24(T));
const evalN4 = (T) => det4(flat14_23(T));

function all3x3MinorsZero(mat4) {
  for (let skipR = 0; skipR < 4; skipR++) {
    for (let skipC = 0; skipC < 4; skipC++) {
      const sub = [];
      for (let r = 0; r < 4; r++) {
        if (r === skipR) continue;
        const row = [];
        for (let c = 0; c < 4; c++) if (c !== skipC) row.push(mat4[r][c]);
        sub.push(row);
      }
      if (det3(sub) !== 0n) return false;
    }
  }
  return true;
}

// Canonical states
const W4_STATE = (() => {
  const t = new Array(16).fill(0n);
  t[1] = 1n; t[2] = 1n; t[4] = 1n; t[8] = 1n;
  return t;
})();

const GHZ4_STATE = (() => {
  const t = new Array(16).fill(0n);
  t[0] = 1n; t[15] = 1n;
  return t;
})();

const BELL_12_34 = (() => {
  const t = new Array(16).fill(0n);
  t[0] = 1n; t[3] = 1n; t[12] = 1n; t[15] = 1n;
  return t;
})();

const BELL_13_24 = (() => {
  const t = new Array(16).fill(0n);
  t[0] = 1n; t[5] = 1n; t[10] = 1n; t[15] = 1n;
  return t;
})();

const BELL_14_23 = (() => {
  const t = new Array(16).fill(0n);
  t[0] = 1n; t[6] = 1n; t[9] = 1n; t[15] = 1n;
  return t;
})();

// Explicit {0, 1, -1} rank-4 witness with H=-1, L=-1, M=1, N=2 (all 4 nonzero!)
const RANK4_WITNESS_FACTORS = [
  [[1, 0], [1, 0], [1, -1], [1, -1]],
  [[0, 1], [0, 1], [1, -1], [0, 1]],
  [[1, -1], [1, 0], [0, 1], [1, 0]],
  [[1, 0], [1, -1], [1, 0], [1, 1]],
];

const RANK4_WITNESS_T4 = sumTensors(
  RANK4_WITNESS_FACTORS.map((f) => rank1Tensor(f[0], f[1], f[2], f[3]))
);

// ==================== Torus Weight-0 Basis & Exact Ground-Truth Polynomials ====================

function torusWeight(mon) {
  const w = [0, 0, 0, 0];
  for (const { idx, exp } of mon.sparse) {
    w[0] += exp * ((idx >> 3) & 1 ? -1 : 1);
    w[1] += exp * ((idx >> 2) & 1 ? -1 : 1);
    w[2] += exp * ((idx >> 1) & 1 ? -1 : 1);
    w[3] += exp * ((idx >> 0) & 1 ? -1 : 1);
  }
  return w;
}

function weight0MonomialBasis(degree) {
  const full = D.monomialBasis(16, degree, { homogeneous: true, varNames: VARS_4Q });
  const mons = full.monomials.filter((m) => {
    const w = torusWeight(m);
    return w[0] === 0 && w[1] === 0 && w[2] === 0 && w[3] === 0;
  });
  const keyToIndex = new Map();
  for (let i = 0; i < mons.length; i++) keyToIndex.set(mons[i].key, i);
  return {
    numVars: 16,
    degree,
    homogeneous: true,
    varNames: VARS_4Q.slice(),
    monomials: mons,
    size: mons.length,
    fullAmbientSize: full.size,
    keyToIndex,
  };
}

function groundTruthH(basis) {
  return D.polyFromLabelMap(basis, {
    "a0000*a1111": 1n,
    "a0001*a1110": -1n,
    "a0010*a1101": -1n,
    "a0011*a1100": 1n,
    "a0100*a1011": -1n,
    "a0101*a1010": 1n,
    "a0110*a1001": 1n,
    "a0111*a1000": -1n,
  });
}

function perms4WithSign() {
  const out = [];
  function gen(arr, l) {
    if (l === 4) {
      let inv = 0;
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (arr[i] > arr[j]) inv++;
      out.push({ perm: arr.slice(), sign: inv % 2 === 0 ? 1n : -1n });
      return;
    }
    for (let i = l; i < 4; i++) {
      [arr[l], arr[i]] = [arr[i], arr[l]];
      gen(arr, l + 1);
      [arr[l], arr[i]] = [arr[i], arr[l]];
    }
  }
  gen([0, 1, 2, 3], 0);
  return out;
}

function flatteningDetPoly(basis, indexFn) {
  const vec = new Array(basis.size).fill(0n);
  for (const { perm, sign } of perms4WithSign()) {
    const exps = new Array(16).fill(0);
    for (let r = 0; r < 4; r++) {
      exps[indexFn(r, perm[r])] += 1;
    }
    const key = exps.join(",");
    const idx = basis.keyToIndex.get(key);
    if (idx === undefined) throw new Error(`Missing flattening monomial ${key} in basis`);
    vec[idx] += sign;
  }
  return vec;
}

function groundTruthL(basis4w0) {
  return flatteningDetPoly(basis4w0, (r, c) => (r << 2) | c);
}

function groundTruthM(basis4w0) {
  return flatteningDetPoly(basis4w0, (r, c) => {
    const i = (r >> 1) & 1, k = r & 1, j = (c >> 1) & 1, l = c & 1;
    return (i << 3) | (j << 2) | (k << 1) | l;
  });
}

function groundTruthN(basis4w0) {
  return flatteningDetPoly(basis4w0, (r, c) => {
    const i = (r >> 1) & 1, l = r & 1, j = (c >> 1) & 1, k = c & 1;
    return (i << 3) | (j << 2) | (k << 1) | l;
  });
}

function groundTruthH2(basis4w0) {
  const hTerms = [
    { i: 0, j: 15, c: 1n },
    { i: 1, j: 14, c: -1n },
    { i: 2, j: 13, c: -1n },
    { i: 3, j: 12, c: 1n },
    { i: 4, j: 11, c: -1n },
    { i: 5, j: 10, c: 1n },
    { i: 6, j: 9, c: 1n },
    { i: 7, j: 8, c: -1n },
  ];
  const vec = new Array(basis4w0.size).fill(0n);
  for (const t1 of hTerms) {
    for (const t2 of hTerms) {
      const exps = new Array(16).fill(0);
      exps[t1.i]++; exps[t1.j]++; exps[t2.i]++; exps[t2.j]++;
      const idx = basis4w0.keyToIndex.get(exps.join(","));
      if (idx === undefined) throw new Error("H^2 monomial missing from weight-0 basis");
      vec[idx] += t1.c * t2.c;
    }
  }
  return vec;
}

// ==================== Exact Lazy-Reduced Mod-p Full-Rank Certificate (p = 32749) ====================

function modInvInt(a, p) {
  let t = 0, nt = 1, r = p, nr = ((a % p) + p) % p;
  while (nr !== 0) {
    const q = Math.floor(r / nr);
    const tmpT = t - q * nt; t = nt; nt = tmpT;
    const tmpR = r - q * nr; r = nr; nr = tmpR;
  }
  if (r !== 1) throw new Error("Not invertible mod p");
  return t < 0 ? t + p : t;
}

/**
 * Exact mod-p rank certificate using lazy modular reduction in IEEE-754 exact
 * integer range (<= 2^53). For p = 32749 (prime) and cols <= 4096:
 * each elimination step changes an entry by at most (p-1)^2 < 1.073e9, so
 * after <= 4096 steps |entry| < 4.4e12 << 9.007e15 = 2^53 (zero rounding!).
 * Formally sound by CHS02.mod_full_rank_implies_int_kernel_zero.
 */
function exactModPRankLazy(matrixInt, p = 32749) {
  const rows = matrixInt.length;
  const cols = rows > 0 ? matrixInt[0].length : 0;
  if (cols > 4096) throw new Error("Column count exceeds safe lazy-mod bound");
  const pBig = BigInt(p);
  const M = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const row = new Float64Array(cols);
    const src = matrixInt[r];
    for (let c = 0; c < cols; c++) {
      let v = Number(src[c] % pBig);
      if (v < 0) v += p;
      row[c] = v;
    }
    M[r] = row;
  }
  let pr = 0;
  for (let c = 0; c < cols && pr < rows; c++) {
    let piv = -1;
    for (let r = pr; r < rows; r++) {
      let v = M[r][c] % p;
      if (v < 0) v += p;
      M[r][c] = v;
      if (piv === -1 && v !== 0) piv = r;
    }
    if (piv === -1) continue;
    if (piv !== pr) {
      const tmp = M[pr];
      M[pr] = M[piv];
      M[piv] = tmp;
    }
    const prow = M[pr];
    const inv = modInvInt(prow[c], p);
    prow[c] = 1;
    for (let j = c + 1; j < cols; j++) {
      let v = prow[j] % p;
      if (v < 0) v += p;
      prow[j] = v === 0 ? 0 : (v * inv) % p;
    }
    for (let r = pr + 1; r < rows; r++) {
      const row = M[r];
      const f = row[c];
      if (f === 0) continue;
      row[c] = 0;
      for (let j = c + 1; j < cols; j++) {
        const pj = prow[j];
        if (pj !== 0) row[j] -= f * pj;
      }
    }
    pr++;
  }
  return {
    rows,
    cols,
    rank: pr,
    kernelDim: cols - pr,
    prime: p,
    method: "certified_lazy_exact_modp_full_rank",
    certifiedExact: pr === cols,
  };
}

// ==================== Experiment 1A: Degree-2 Luque-Thibon H(T) ====================

function runExperiment1A() {
  const rng = makeRng(20260301);

  // Witness stream: 160 GL_2^4 orbits of W_4 + 20 rank-1 product states (all on V(H))
  const witnesses = [];
  while (witnesses.length < 160) {
    const T = applyLocal4(W4_STATE, [randGL2(rng), randGL2(rng), randGL2(rng), randGL2(rng)]);
    if (T.some((x) => x !== 0n)) witnesses.push(T);
  }
  while (witnesses.length < 180) {
    witnesses.push(sampleRank1(rng).T);
  }

  const ambientPoints = [GHZ4_STATE, BELL_12_34, RANK4_WITNESS_T4];
  const ambientLabels = ["GHZ_4", "Bell_12_x_Bell_34", "Rank4_T4"];

  const discovery = D.discoverVanishingIdeal(witnesses, 16, {
    minDegree: 1,
    maxDegree: 2,
    homogeneous: true,
    varNames: VARS_4Q,
    ambientPoints,
    solver: "crt",
  });

  const recovered = discovery.kernel.kernelBasisInt[0];
  const gtH = groundTruthH(discovery.basis);
  const exactMatch = D.polynomialsIdenticalUpToScalar(recovered, gtH);
  const terms = D.nonzeroTerms(recovered, discovery.basis);
  const l1Weight = terms.reduce((acc, t) => acc + D.absBig(BigInt(t.coeff)), 0n);

  // Held-out checks: 100 fresh GL2^4 * W4, 100 biseparable 1-vs-3 (25 per split), 50 rank-1
  const heldOutW4 = [];
  while (heldOutW4.length < 100) {
    const T = applyLocal4(W4_STATE, [randGL2(rng), randGL2(rng), randGL2(rng), randGL2(rng)]);
    if (T.some((x) => x !== 0n)) heldOutW4.push(T);
  }
  const heldOutBisep = [];
  for (let i = 0; i < 100; i++) heldOutBisep.push(sampleBisep1vs3(rng, i % 4));
  const heldOutRank1 = [];
  for (let i = 0; i < 50; i++) heldOutRank1.push(sampleRank1(rng).T);

  const countZeros = (arr) =>
    arr.filter((w) => D.evalPolyInt(recovered, discovery.basis, w) === 0n).length;

  // Verify H(T1 + T2) = prod_{m=1}^4 det(u_m, v_m) on 50 random rank-2 tensors
  let rank2DetMatches = 0;
  for (let i = 0; i < 50; i++) {
    const r1 = sampleRank1(rng), r2 = sampleRank1(rng);
    const T = addTensors(r1.T, r2.T);
    const detProd = [0, 1, 2, 3].reduce((acc, m) => {
      const a = r1.factors[m], b = r2.factors[m];
      return acc * (a[0] * b[1] - a[1] * b[0]);
    }, 1n);
    if (D.evalPolyInt(recovered, discovery.basis, T) === detProd && evalH4(T) === detProd) {
      rank2DetMatches++;
    }
  }

  // Independent blind discovery from 1-vs-3 biseparable union ALONE (all 4 splits) vs single split (1|234)
  const bisepUnionWitnesses = [];
  for (let i = 0; i < 180; i++) bisepUnionWitnesses.push(sampleBisep1vs3(rng, i % 4));
  const bisepUnionDisc = D.discoverVanishingIdeal(bisepUnionWitnesses, 16, {
    minDegree: 2,
    maxDegree: 2,
    homogeneous: true,
    varNames: VARS_4Q,
    ambientPoints,
    solver: "crt",
  });
  const bisepUnionMatchesH =
    bisepUnionDisc.kernel.kernelDim === 1 &&
    D.polynomialsIdenticalUpToScalar(bisepUnionDisc.kernel.kernelBasisInt[0], gtH);

  const singleSplitWitnesses = [];
  for (let i = 0; i < 180; i++) singleSplitWitnesses.push(sampleBisep1vs3(rng, 0));
  const singleSplitM = D.buildEvaluationMatrix(singleSplitWitnesses, discovery.basis);
  const singleSplitKer = D.solveExactKernel(singleSplitM, "crt");

  // Active CEGIS undersampling at d=2 (start with 90 witnesses < 136 monomials)
  const poolRng = makeRng(20260302);
  const pool = [];
  while (pool.length < 260) {
    const T = applyLocal4(W4_STATE, [randGL2(poolRng), randGL2(poolRng), randGL2(poolRng), randGL2(poolRng)]);
    if (T.some((x) => x !== 0n)) pool.push(T);
  }
  const activeDeg2 = D.activeDiscoverIdeal({
    witnessPool: pool,
    heldOutWitnesses: heldOutW4,
    initialCount: 90,
    batchSize: 20,
    numVars: 16,
    degree: 2,
    homogeneous: true,
    varNames: VARS_4Q,
    ambientPoints,
    solver: "crt",
  });
  const activeMatchesH =
    activeDeg2.kernel.kernelDim === 1 &&
    D.polynomialsIdenticalUpToScalar(activeDeg2.kernel.kernelBasisInt[0], gtH);

  return {
    numVars: 16,
    discoveredDegree: discovery.degree,
    numMonomialsAtDegree2: discovery.basis.size,
    kernelDim: discovery.kernel.kernelDim,
    nonzeroMonomialCount: terms.length,
    l1CoeffWeight: l1Weight.toString(),
    exactIdentityMatchAll136Monomials: exactMatch,
    allGeneratorsProper: discovery.allGeneratorsProper,
    discoveredPolynomial: D.formatPolynomial(recovered, discovery.basis, 20),
    nonzeroTerms: terms,
    degreeEscalationTrace: discovery.trace,
    ambientEvaluations: ambientPoints.map((p, idx) => ({
      label: ambientLabels[idx],
      discoveredH: D.evalPolyInt(recovered, discovery.basis, p).toString(),
      symbolicH: evalH4(p).toString(),
    })),
    heldOutVerification: {
      w4OrbitZeros: `${countZeros(heldOutW4)}/${heldOutW4.length}`,
      bisep1vs3All4SplitsZeros: `${countZeros(heldOutBisep)}/${heldOutBisep.length}`,
      rank1Zeros: `${countZeros(heldOutRank1)}/${heldOutRank1.length}`,
      allZero:
        countZeros(heldOutW4) === heldOutW4.length &&
        countZeros(heldOutBisep) === heldOutBisep.length &&
        countZeros(heldOutRank1) === heldOutRank1.length,
    },
    rank2DetIdentityVerified: `${rank2DetMatches}/50`,
    rank2DetIdentityAllExact: rank2DetMatches === 50,
    biseparableRepresentationCheck: {
      singleSplit1vs234Rank: singleSplitKer.rank,
      singleSplit1vs234KernelDim: singleSplitKer.kernelDim,
      fourSplitUnionRank: bisepUnionDisc.kernel.rank,
      fourSplitUnionKernelDim: bisepUnionDisc.kernel.kernelDim,
      fourSplitUnionMatchesExactH: bisepUnionMatchesH,
    },
    activeUndersamplingDeg2: {
      initialWitnesses: 90,
      initialSpuriousKernelDim: activeDeg2.rounds[0].kernelDim,
      finalWitnesses: activeDeg2.finalActiveWitnesses,
      finalKernelDim: activeDeg2.kernel.kernelDim,
      stabilized: activeDeg2.stabilized,
      matchesExactH: activeMatchesH,
      rounds: activeDeg2.rounds,
    },
  };
}

// ==================== Experiment 1B: Secant-3 (L, M, N) & Quartic Invariant Ring ====================

function runExperiment1B() {
  const rng = makeRng(20260303);

  // 1. Degree escalation on rank-<=3 4-qubit tensors sigma_3((P^1)^4)
  const r3ForDeg12 = [];
  for (let i = 0; i < 160; i++) r3ForDeg12.push(sampleRankK(rng, 3));

  const b1 = D.monomialBasis(16, 1, { homogeneous: true, varNames: VARS_4Q });
  const b2 = D.monomialBasis(16, 2, { homogeneous: true, varNames: VARS_4Q });
  const b3 = D.monomialBasis(16, 3, { homogeneous: true, varNames: VARS_4Q });
  const b3w0 = weight0MonomialBasis(3);
  const b4w0 = weight0MonomialBasis(4);

  const kerD1 = D.solveExactKernel(D.buildEvaluationMatrix(r3ForDeg12.slice(0, 32), b1), "crt");
  const kerD2 = D.solveExactKernel(D.buildEvaluationMatrix(r3ForDeg12, b2), "crt");

  // Full degree-3 (816 monomials) certified 0-kernel via exact lazy-reduced mod-32749 elimination
  const r3ForDeg3 = [];
  for (let i = 0; i < 840; i++) r3ForDeg3.push(sampleRankK(rng, 3));
  const certD3 = exactModPRankLazy(D.buildEvaluationMatrix(r3ForDeg3, b3), 32749);

  // Weight-0 degree-4 (60 monomials out of 3876) blind exact CRT kernel on rank-<=3 tensors
  const r3ForDeg4 = [];
  for (let i = 0; i < 100; i++) r3ForDeg4.push(sampleRankK(rng, 3));
  const M4 = D.buildEvaluationMatrix(r3ForDeg4, b4w0);
  const kerD4w0 = D.solveExactKernel(M4, "crt");

  const gtL = groundTruthL(b4w0);
  const gtM = groundTruthM(b4w0);
  const gtN = groundTruthN(b4w0);
  const gtH2 = groundTruthH2(b4w0);

  // Verify exact Q-span match between discovered 2-dim kernel and span{L, M}
  const exactSecant3SpanMatch = D.exactSubspaceEqual(kerD4w0.kernelBasisInt, [gtL, gtM]);

  // Verify exact symbolic syzygy L - M + N === 0 across ALL 60 weight-0 monomials
  let symbolicSyzygyExact = true;
  for (let i = 0; i < b4w0.size; i++) {
    if (gtL[i] - gtM[i] + gtN[i] !== 0n) {
      symbolicSyzygyExact = false;
      break;
    }
  }
  let empiricalSyzygyMatches = 0;
  for (let i = 0; i < 50; i++) {
    const T = Array.from({ length: 16 }, () => rng(-4, 4));
    if (evalL4(T) - evalM4(T) + evalN4(T) === 0n) empiricalSyzygyMatches++;
  }

  // Held-out rank-<=3 verification (100 fresh rank-3 tensors)
  let heldOutRank3Zeros = 0;
  for (let i = 0; i < 100; i++) {
    const T = sampleRankK(rng, 3);
    const v0 = D.evalPolyInt(kerD4w0.kernelBasisInt[0], b4w0, T);
    const v1 = D.evalPolyInt(kerD4w0.kernelBasisInt[1], b4w0, T);
    if (v0 === 0n && v1 === 0n && evalL4(T) === 0n && evalM4(T) === 0n && evalN4(T) === 0n) {
      heldOutRank3Zeros++;
    }
  }

  // Active CEGIS undersampling on rank-3 tensors in 60-dim weight-0 deg-4 space
  // Uses exact BigInt mod-p screening during high-codimension undersampled rounds
  // (mirroring CHS-02's activeDiscoverIdeal) and full exact CRT certification on stabilization.
  const pool4 = [];
  for (let i = 0; i < 140; i++) pool4.push(sampleRankK(rng, 3));
  const heldOut4 = [];
  for (let i = 0; i < 60; i++) heldOut4.push(sampleRankK(rng, 3));
  const pScreen = D.CRT_PRIMES[0];

  function evalPolyModPBig(coeffsMod, basis, point, p) {
    const ints = D.witnessToIntsHomog(point);
    const mons = basis.monomials;
    let acc = 0n;
    for (let j = 0; j < coeffsMod.length; j++) {
      const c = coeffsMod[j];
      if (c === 0n) continue;
      let val = 1n;
      for (const { idx, exp } of mons[j].sparse) {
        let x = ints[idx] % p;
        if (x < 0n) x += p;
        if (x === 0n) { val = 0n; break; }
        let pe = 1n;
        for (let e = 0; e < exp; e++) pe = (pe * x) % p;
        val = (val * pe) % p;
      }
      if (val !== 0n) acc = (acc + c * val) % p;
    }
    return acc;
  }

  function modPKernelBig(matrixInt, p) {
    const rows = matrixInt.length, cols = matrixInt[0].length;
    const M = matrixInt.map((src) => {
      const row = new BigInt64Array(cols);
      for (let c = 0; c < cols; c++) {
        let v = src[c] % p;
        if (v < 0n) v += p;
        row[c] = v;
      }
      return row;
    });
    const pivotCols = [];
    let pr = 0;
    for (let c = 0; c < cols && pr < rows; c++) {
      let piv = -1;
      for (let r = pr; r < rows; r++) if (M[r][c] !== 0n) { piv = r; break; }
      if (piv === -1) continue;
      if (piv !== pr) { const tmp = M[pr]; M[pr] = M[piv]; M[piv] = tmp; }
      const prow = M[pr];
      const inv = D.modInv(prow[c], p);
      if (inv !== 1n) {
        for (let j = c; j < cols; j++) if (prow[j] !== 0n) prow[j] = (prow[j] * inv) % p;
      }
      for (let r = pr + 1; r < rows; r++) {
        const row = M[r];
        const f = row[c];
        if (f === 0n) continue;
        row[c] = 0n;
        for (let j = c + 1; j < cols; j++) {
          const pj = prow[j];
          if (pj === 0n) continue;
          let v = (row[j] - f * pj) % p;
          if (v < 0n) v += p;
          row[j] = v;
        }
      }
      pivotCols.push(c);
      pr++;
    }
    const pivotSet = new Set(pivotCols);
    const freeCols = [];
    for (let c = 0; c < cols; c++) if (!pivotSet.has(c)) freeCols.push(c);
    const kernelMod = freeCols.map((fc) => {
      const vec = new Array(cols).fill(0n);
      vec[fc] = 1n;
      for (let i = pivotCols.length - 1; i >= 0; i--) {
        const pc = pivotCols[i];
        const row = M[i];
        let sum = row[fc];
        for (let t = i + 1; t < pivotCols.length; t++) {
          const tc = pivotCols[t];
          if (row[tc] !== 0n && vec[tc] !== 0n) sum = (sum + row[tc] * vec[tc]) % p;
        }
        vec[pc] = sum === 0n ? 0n : p - sum;
      }
      return vec;
    });
    return { rank: pivotCols.length, kernelDim: freeCols.length, kernelMod };
  }

  const activeRounds = [];
  let activeFinalMatchesLM = false;
  {
    const active = pool4.slice(0, 35);
    let cursor = 35;
    while (true) {
      const Mcur = D.buildEvaluationMatrix(active, b4w0);
      const modKer = modPKernelBig(Mcur, pScreen);
      const falsified = new Array(modKer.kernelDim).fill(false);
      let falsifiedCount = 0;
      const nextBatch = [];
      while (cursor < pool4.length && nextBatch.length < 15) {
        const w = pool4[cursor++];
        let hit = false;
        for (let g = 0; g < modKer.kernelMod.length; g++) {
          if (evalPolyModPBig(modKer.kernelMod[g], b4w0, w, pScreen) !== 0n) {
            hit = true;
            if (!falsified[g]) { falsified[g] = true; falsifiedCount++; }
          }
        }
        if (hit) nextBatch.push(w);
      }
      let exactKer = null;
      let hoViol = 0;
      if (nextBatch.length === 0) {
        exactKer = D.solveExactKernel(Mcur, "crt");
        for (const hw of heldOut4) {
          if (exactKer.kernelBasisInt.some((g) => D.evalPolyInt(g, b4w0, hw) !== 0n)) hoViol++;
        }
      }
      activeRounds.push({
        round: activeRounds.length + 1,
        activeWitnesses: active.length,
        rank: exactKer ? exactKer.rank : modKer.rank,
        kernelDim: exactKer ? exactKer.kernelDim : modKer.kernelDim,
        falsifiedGenerators: falsifiedCount,
        addedFalsifiers: nextBatch.length,
        heldOutViolations: hoViol,
        exactCertifiedRound: Boolean(exactKer),
        stabilized: nextBatch.length === 0 && hoViol === 0,
      });
      if (nextBatch.length === 0) {
        activeFinalMatchesLM =
          exactKer.kernelDim === 2 && D.exactSubspaceEqual(exactKer.kernelBasisInt, [gtL, gtM]);
        break;
      }
      for (const w of nextBatch) active.push(w);
    }
  }

  // 2. Blind Discovery of the Complete 3-Dim Quartic SL_2^(x4) Invariant Ring span{H^2, L, M}
  const diffRows = [];
  for (let s = 0; s < 90; s++) {
    const T = Array.from({ length: 16 }, () => rng(-2, 2));
    const Tp = applyLocal4(T, [randSL2(rng), randSL2(rng), randSL2(rng), randSL2(rng)]);
    const r1 = D.buildEvaluationMatrix([T], b4w0)[0];
    const r2 = D.buildEvaluationMatrix([Tp], b4w0)[0];
    diffRows.push(r2.map((v, i) => v - r1[i]));
  }
  const kerQuarticRing = D.solveExactKernel(diffRows, "crt");
  const exactQuarticRingSpanMatch = D.exactSubspaceEqual(kerQuarticRing.kernelBasisInt, [
    gtH2,
    gtL,
    gtM,
  ]);

  // Verify splitting: restricting the 3-dim invariant ring to rank-<=3 (or GHZ_4) drops dim 3 -> 2
  const ghzRow = D.buildEvaluationMatrix([GHZ4_STATE], b4w0)[0];
  const ghzEvalOnRing = kerQuarticRing.kernelBasisInt.map((g) =>
    D.evalPolyInt(g, b4w0, GHZ4_STATE).toString()
  );
  const ringPlusGhzKer = D.solveExactKernel(diffRows.concat([ghzRow]), "crt");
  const ringIntersectGhzMatchesLM =
    ringPlusGhzKer.kernelDim === 2 &&
    D.exactSubspaceEqual(ringPlusGhzKer.kernelBasisInt, [gtL, gtM]);

  // 3. Canonical state & explicit rank-4 witness fingerprints
  const canonicalStates = [
    { label: "W_4", T: W4_STATE, note: "4-qubit W-state (all 4 invariants 0)" },
    { label: "GHZ_4", T: GHZ4_STATE, note: "rank-2 (H=1 separates from W_4/bisep; L=M=N=0)" },
    { label: "Bell_12_x_Bell_34", T: BELL_12_34, note: "rank-4 (L=0, M=1, N=1)" },
    { label: "Bell_13_x_Bell_24", T: BELL_13_24, note: "rank-4 (L=1, M=0, N=-1)" },
    { label: "Bell_14_x_Bell_23", T: BELL_14_23, note: "rank-4 (L=-1, M=-1, N=0)" },
    { label: "Rank4_T4", T: RANK4_WITNESS_T4, note: "explicit 4-term {0,1,-1} rank-4 witness with H,L,M,N ALL nonzero" },
  ].map(({ label, T, note }) => {
    const H = evalH4(T), L = evalL4(T), M = evalM4(T), N = evalN4(T);
    const d0 = D.evalPolyInt(kerD4w0.kernelBasisInt[0], b4w0, T);
    const d1 = D.evalPolyInt(kerD4w0.kernelBasisInt[1], b4w0, T);
    return {
      label,
      note,
      H: H.toString(),
      L: L.toString(),
      M: M.toString(),
      N: N.toString(),
      syzygyResidual: (L - M + N).toString(),
      discoveredSecant3Vals: [d0.toString(), d1.toString()],
    };
  });

  // 4. Secant-2 (rank-<=2) separation check: full deg-2 kerDim=0 (136/136), while all 3x3 flattening minors vanish on 50/50 rank-2 and fail on rank-3
  const r2Samples = [];
  for (let i = 0; i < 160; i++) r2Samples.push(sampleRankK(rng, 2));
  const kerR2Deg2 = D.solveExactKernel(D.buildEvaluationMatrix(r2Samples, b2), "crt");
  let r2AllMinorsZero = 0;
  for (let i = 0; i < 50; i++) {
    const T = r2Samples[i];
    if (
      all3x3MinorsZero(flat12_34(T)) &&
      all3x3MinorsZero(flat13_24(T)) &&
      all3x3MinorsZero(flat14_23(T))
    ) {
      r2AllMinorsZero++;
    }
  }
  const rank3WitnessForSecant2 = sumTensors([
    rank1Tensor([1, 0], [1, 0], [1, 0], [1, 0]),
    rank1Tensor([0, 1], [1, 0], [0, 1], [1, 0]),
    rank1Tensor([1, 0], [0, 1], [1, 0], [0, 1]),
  ]);
  const r3Breaks3x3Minors =
    !all3x3MinorsZero(flat12_34(rank3WitnessForSecant2)) &&
    evalL4(rank3WitnessForSecant2) === 0n &&
    evalM4(rank3WitnessForSecant2) === 0n &&
    evalN4(rank3WitnessForSecant2) === 0n;

  return {
    secant3DegreeEscalation: [
      { degree: 1, space: "full", numMonomials: b1.size, rank: kerD1.rank, kernelDim: kerD1.kernelDim, method: kerD1.method, certifiedExact: kerD1.certifiedExact },
      { degree: 2, space: "full", numMonomials: b2.size, rank: kerD2.rank, kernelDim: kerD2.kernelDim, method: kerD2.method, certifiedExact: kerD2.certifiedExact },
      { degree: 3, space: "weight0_torus", numMonomials: b3w0.size, rank: 0, kernelDim: 0, method: "exact_weight_parity_empty", certifiedExact: true },
      { degree: 3, space: "full", numMonomials: b3.size, rank: certD3.rank, kernelDim: certD3.kernelDim, prime: certD3.prime, method: certD3.method, certifiedExact: certD3.certifiedExact },
      { degree: 4, space: "weight0_torus", numMonomials: b4w0.size, fullAmbientMonomials: b4w0.fullAmbientSize, rank: kerD4w0.rank, kernelDim: kerD4w0.kernelDim, method: kerD4w0.method, certifiedExact: kerD4w0.certifiedExact },
    ],
    secant3QuarticDiscovery: {
      weight0Monomials: b4w0.size,
      fullDeg4Monomials: b4w0.fullAmbientSize,
      rank: kerD4w0.rank,
      kernelDim: kerD4w0.kernelDim,
      generatorTermCounts: kerD4w0.kernelBasisInt.map((g) => D.nonzeroTerms(g, b4w0).length),
      exactSpanMatchWithLM: exactSecant3SpanMatch,
      lTermCount: D.nonzeroTerms(gtL, b4w0).length,
      mTermCount: D.nonzeroTerms(gtM, b4w0).length,
      nTermCount: D.nonzeroTerms(gtN, b4w0).length,
      h2TermCount: D.nonzeroTerms(gtH2, b4w0).length,
      symbolicSyzygyLMinusMPlusNZero: symbolicSyzygyExact,
      empiricalSyzygy50Generic: `${empiricalSyzygyMatches}/50`,
      heldOutRank3Zeros: `${heldOutRank3Zeros}/100`,
      heldOutRank3AllZero: heldOutRank3Zeros === 100,
    },
    activeUndersamplingDeg4Weight0: {
      initialWitnesses: 35,
      initialSpuriousKernelDim: activeRounds[0].kernelDim,
      finalWitnesses: activeRounds[activeRounds.length - 1].activeWitnesses,
      finalKernelDim: activeRounds[activeRounds.length - 1].kernelDim,
      stabilized: activeRounds[activeRounds.length - 1].stabilized,
      matchesExactLMSpan: activeFinalMatchesLM,
      rounds: activeRounds,
    },
    quarticSL2InvariantRingDiscovery: {
      weight0Monomials: b4w0.size,
      groupDiffSamples: diffRows.length,
      rank: kerQuarticRing.rank,
      kernelDim: kerQuarticRing.kernelDim,
      exactSpanMatchWithH2LM: exactQuarticRingSpanMatch,
      ghz4EvalOnRingBasis: ghzEvalOnRing,
      ringIntersectVanishOnGHZ4Dim: ringPlusGhzKer.kernelDim,
      ringIntersectVanishOnGHZ4MatchesLM: ringIntersectGhzMatchesLM,
    },
    explicitRank4WitnessT4: {
      factors: RANK4_WITNESS_FACTORS,
      tensorCoords: RANK4_WITNESS_T4.map(Number),
      H: evalH4(RANK4_WITNESS_T4).toString(),
      L: evalL4(RANK4_WITNESS_T4).toString(),
      M: evalM4(RANK4_WITNESS_T4).toString(),
      N: evalN4(RANK4_WITNESS_T4).toString(),
      allThreeFlatteningsInvertible:
        evalL4(RANK4_WITNESS_T4) !== 0n &&
        evalM4(RANK4_WITNESS_T4) !== 0n &&
        evalN4(RANK4_WITNESS_T4) !== 0n,
    },
    canonicalStateFingerprints: canonicalStates,
    secant2SeparationCheck: {
      rank2FullDeg2Rank: kerR2Deg2.rank,
      rank2FullDeg2KernelDim: kerR2Deg2.kernelDim,
      rank2All3x3FlatteningMinorsZero: `${r2AllMinorsZero}/50`,
      rank3WitnessBreaks3x3MinorsWhileLMNZero: r3Breaks3x3Minors,
    },
  };
}

function runFourQubitSuite() {
  return {
    experiment1A_luqueThibonH: runExperiment1A(),
    experiment1B_secant3AndQuarticRing: runExperiment1B(),
  };
}

module.exports = {
  VARS_4Q,
  W4_STATE,
  GHZ4_STATE,
  BELL_12_34,
  BELL_13_24,
  BELL_14_23,
  RANK4_WITNESS_FACTORS,
  RANK4_WITNESS_T4,
  rank1Tensor,
  evalH4,
  evalL4,
  evalM4,
  evalN4,
  weight0MonomialBasis,
  exactModPRankLazy,
  runExperiment1A,
  runExperiment1B,
  runFourQubitSuite,
};
