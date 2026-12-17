"use strict";
/*
 * CHS-02: Automatic Vanishing-Ideal & Secant-Invariant Discovery Domains.
 *
 * Implements blind algebraic invariant discovery (no hardcoded locus menu)
 * powered by discover.js across:
 *   - Test 1: Cayley 2x2x2 degree-4 hyperdeterminant (330 monomials in Q^8)
 *   - Test 2A: Binary cubic discriminant Delta (35 monomials in Q^4) + symmetric
 *     2x2x2 Cayley hyperdeterminant bridge + Waring rank-3 obstructions
 *   - Test 2B: Strassen 3x3x3 slice-commutator secant ideal (171 monomials in
 *     GL_3^2-normalized chart Q^18) + homogeneous degree-4 lift C(T) + degree-9 F_9
 *   - Test 2C: Aronhold degree-4 invariant S for ternary cubics / symmetric
 *     3x3x3 tensors (715 monomials in Q^10)
 *   - Test 3: Function-field Vojta (r = 3, 4) blind linear-dependence / subsum
 *     ideal discovery from polynomial evaluations
 *   - Adversarial & negative controls (undersampling false loci, degree-too-low,
 *     transcendental/non-algebraic sequences, reducible variety join failure,
 *     and char-p Frobenius escape).
 */

const D = require("./discover.js");

function makeRng(seed) {
  let s = BigInt(seed);
  return (lo, hi) => {
    s = (s * 6364136223846793005n + 1442695040888963407n) & ((1n << 62n) - 1n);
    const span = BigInt(hi - lo + 1);
    return BigInt(lo) + (s % span);
  };
}

// ==================== Test 1: Cayley 2x2x2 Hyperdeterminant ====================

const CAYLEY_VARS = ["a000", "a001", "a010", "a011", "a100", "a101", "a110", "a111"];

function cayleyHyperdet(T) {
  const [a000, a001, a010, a011, a100, a101, a110, a111] = T.map(BigInt);
  const p0 = a000 * a111;
  const p1 = a001 * a110;
  const p2 = a010 * a101;
  const p3 = a011 * a100;
  return (
    p0 * p0 + p1 * p1 + p2 * p2 + p3 * p3
    - 2n * (p0 * p1 + p0 * p2 + p0 * p3 + p1 * p2 + p1 * p3 + p2 * p3)
    + 4n * (a000 * a011 * a101 * a110 + a001 * a010 * a100 * a111)
  );
}

function cayleyGroundTruthPoly(basis) {
  return D.polyFromLabelMap(basis, {
    "a000^2*a111^2": 1n,
    "a001^2*a110^2": 1n,
    "a010^2*a101^2": 1n,
    "a011^2*a100^2": 1n,
    "a000*a001*a110*a111": -2n,
    "a000*a010*a101*a111": -2n,
    "a000*a011*a100*a111": -2n,
    "a001*a010*a101*a110": -2n,
    "a001*a011*a100*a110": -2n,
    "a010*a011*a100*a101": -2n,
    "a000*a011*a101*a110": 4n,
    "a001*a010*a100*a111": 4n,
  });
}

function sampleCayleyTangentOrbit(rng) {
  // GL_2^3 orbit of W-state: u0⊗v0⊗w1 + u0⊗v1⊗w0 + u1⊗v0⊗w0
  const u0 = [rng(-3, 3), rng(-3, 3)], u1 = [rng(-3, 3), rng(-3, 3)];
  const v0 = [rng(-3, 3), rng(-3, 3)], v1 = [rng(-3, 3), rng(-3, 3)];
  const w0 = [rng(-3, 3), rng(-3, 3)], w1 = [rng(-3, 3), rng(-3, 3)];
  const t = new Array(8).fill(0n);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 2; k++) {
        t[i * 4 + j * 2 + k] =
          u0[i] * v0[j] * w1[k] + u0[i] * v1[j] * w0[k] + u1[i] * v0[j] * w0[k];
      }
    }
  }
  return t;
}

function sampleCayleyRank1(rng) {
  const u = [rng(-3, 3), rng(-3, 3)];
  const v = [rng(-3, 3), rng(-3, 3)];
  const w = [rng(-3, 3), rng(-3, 3)];
  const t = new Array(8);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 2; k++) {
        t[i * 4 + j * 2 + k] = u[i] * v[j] * w[k];
      }
    }
  }
  return t;
}

function runCayleyBlindDiscovery() {
  const rng = makeRng(20261216);
  const witnesses = [];
  // Mix of 340 tangent W-state orbits + 20 rank-1 tensors (all escaping/singular on V(Det))
  while (witnesses.length < 340) {
    const t = sampleCayleyTangentOrbit(rng);
    if (t.some((x) => x !== 0n)) witnesses.push(t);
  }
  while (witnesses.length < 360) {
    const t = sampleCayleyRank1(rng);
    if (t.some((x) => x !== 0n)) witnesses.push(t);
  }

  const heldOut = [];
  while (heldOut.length < 100) {
    const t = sampleCayleyTangentOrbit(rng);
    if (t.some((x) => x !== 0n)) heldOut.push(t);
  }

  const ambientPoints = [
    [1n, 0n, 0n, 0n, 0n, 0n, 0n, 1n],     // GHZ: Det = +1
    [1n, 0n, 0n, -1n, 0n, -1n, -1n, 0n],  // Neg-Det real rank 3: Det = -4
    [1n, 0n, 0n, 1n, 0n, 1n, 1n, 1n],     // Nonsquare Q rank 3: Det = +5
  ];

  const discovery = D.discoverVanishingIdeal(witnesses, 8, {
    minDegree: 1,
    maxDegree: 4,
    homogeneous: true,
    varNames: CAYLEY_VARS,
    ambientPoints,
    solver: "crt",
  });

  const recovered = discovery.kernel.kernelBasisInt[0];
  const groundTruth = cayleyGroundTruthPoly(discovery.basis);
  const exactIdentityMatch = D.polynomialsIdenticalUpToScalar(recovered, groundTruth);
  const terms = D.nonzeroTerms(recovered, discovery.basis);
  const l1Weight = terms.reduce((acc, t) => acc + D.absBig(BigInt(t.coeff)), 0n);

  let heldOutZeros = 0;
  for (const w of heldOut) {
    if (D.evalPolyInt(recovered, discovery.basis, w) === 0n) heldOutZeros++;
  }

  const ambientEvaluations = ambientPoints.map((p, idx) => ({
    label: ["GHZ", "neg_det_real_rank3", "nonsquare_Q_rank3"][idx],
    discoveredValue: D.evalPolyInt(recovered, discovery.basis, p).toString(),
    symbolicCayleyValue: cayleyHyperdet(p).toString(),
  }));

  // Active CEGIS undersampling refinement at d = 4 (starts at 240 witnesses -> spurious 90-dim kernel)
  const poolRng = makeRng(20261217);
  const pool = [];
  while (pool.length < 480) {
    const t = sampleCayleyTangentOrbit(poolRng);
    if (t.some((x) => x !== 0n)) pool.push(t);
  }
  const activeDeg4 = D.activeDiscoverIdeal({
    witnessPool: pool,
    heldOutWitnesses: heldOut,
    initialCount: 240,
    batchSize: 30,
    numVars: 8,
    degree: 4,
    homogeneous: true,
    varNames: CAYLEY_VARS,
    ambientPoints,
    solver: "crt",
  });
  const activeMatchesCayley =
    activeDeg4.kernel.kernelDim === 1 &&
    D.polynomialsIdenticalUpToScalar(activeDeg4.kernel.kernelBasisInt[0], groundTruth);

  // Undersampling false-locus rejection at d = 2 (20 witnesses < 36 monomials -> spurious 16-dim quadratic false locus)
  const activeDeg2FalseLocus = D.activeDiscoverIdeal({
    witnessPool: pool.slice(0, 120),
    heldOutWitnesses: heldOut,
    initialCount: 20,
    batchSize: 20,
    numVars: 8,
    degree: 2,
    homogeneous: true,
    varNames: CAYLEY_VARS,
    ambientPoints,
    solver: "crt",
  });

  return {
    numVars: 8,
    discoveredDegree: discovery.degree,
    numMonomialsAtDegree4: discovery.basis.size,
    kernelDim: discovery.kernel.kernelDim,
    nonzeroMonomialCount: terms.length,
    l1CoeffWeight: l1Weight.toString(),
    exactIdentityMatchAll330Monomials: exactIdentityMatch,
    allGeneratorsProper: discovery.allGeneratorsProper,
    heldOutVerified: `${heldOutZeros}/${heldOut.length}`,
    heldOutAllZero: heldOutZeros === heldOut.length,
    degreeEscalationTrace: discovery.trace,
    ambientEvaluations,
    discoveredPolynomial: D.formatPolynomial(recovered, discovery.basis, 20),
    nonzeroTerms: terms,
    activeUndersamplingDeg4: {
      initialWitnesses: 240,
      finalWitnesses: activeDeg4.finalActiveWitnesses,
      stabilized: activeDeg4.stabilized,
      matchesCayleyExactly: activeMatchesCayley,
      rounds: activeDeg4.rounds,
    },
    activeUndersamplingDeg2FalseLocus: {
      initialWitnesses: 20,
      initialSpuriousKernelDim: activeDeg2FalseLocus.rounds[0].kernelDim,
      finalKernelDim: activeDeg2FalseLocus.kernel.kernelDim,
      allSpuriousQuadraticsFalsified: activeDeg2FalseLocus.kernel.kernelDim === 0,
      rounds: activeDeg2FalseLocus.rounds,
    },
  };
}

// ==================== Test 2A: Binary Cubic Discriminant Delta ====================

const BIN_CUBIC_VARS = ["a", "b", "c", "d"];

function binaryCubicDisc(a, b, c, d) {
  a = BigInt(a); b = BigInt(b); c = BigInt(c); d = BigInt(d);
  return b * b * c * c - 4n * a * c * c * c - 4n * b * b * b * d - 27n * a * a * d * d + 18n * a * b * c * d;
}

function binaryCubicGroundTruthPoly(basis) {
  // Normalized primitive positive leading coeff (27*a^2*d^2 = -Delta)
  return D.polyFromLabelMap(basis, {
    "a^2*d^2": 27n,
    "a*b*c*d": -18n,
    "a*c^3": 4n,
    "b^3*d": 4n,
    "b^2*c^2": -1n,
  });
}

function sampleTangentBinaryCubic(rng) {
  const p = rng(-4, 4), q = rng(-4, 4), r = rng(-4, 4), s = rng(-4, 4);
  // (p*x + q*y)^2 * (r*x + s*y)
  return [
    p * p * r,
    p * p * s + 2n * p * q * r,
    2n * p * q * s + q * q * r,
    q * q * s,
  ];
}

function runBinaryCubicDiscovery() {
  const rng = makeRng(31415926);
  const witnesses = [];
  while (witnesses.length < 48) {
    const f = sampleTangentBinaryCubic(rng);
    if (f.some((x) => x !== 0n)) witnesses.push(f);
  }
  const heldOut = [];
  while (heldOut.length < 60) {
    const f = sampleTangentBinaryCubic(rng);
    if (f.some((x) => x !== 0n)) heldOut.push(f);
  }

  const ambientPoints = [
    [1n, 0n, 0n, 1n],   // x^3 + y^3: Delta = -27 (Waring rank 2 over Q)
    [1n, 0n, -1n, 0n],  // x^3 - x*y^2: Delta = +4 (3 distinct real roots => real/Q Waring rank 3)
  ];

  // Uses DIRECT pure-BigInt exact rational RREF over Q!
  const discovery = D.discoverVanishingIdeal(witnesses, 4, {
    minDegree: 1,
    maxDegree: 4,
    homogeneous: true,
    varNames: BIN_CUBIC_VARS,
    ambientPoints,
    solver: "direct",
  });

  const recovered = discovery.kernel.kernelBasisInt[0];
  const groundTruth = binaryCubicGroundTruthPoly(discovery.basis);
  const exactIdentityMatch = D.polynomialsIdenticalUpToScalar(recovered, groundTruth);
  const terms = D.nonzeroTerms(recovered, discovery.basis);

  let heldOutZeros = 0;
  for (const w of heldOut) {
    if (D.evalPolyInt(recovered, discovery.basis, w) === 0n) heldOutZeros++;
  }

  // Exact symmetric 2x2x2 Cayley hyperdeterminant bridge:
  // 27 * Det(T_sym(t0, t1, t2, t3)) === -Delta(t0, 3*t1, 3*t2, t3)
  const bridgeRng = makeRng(161803);
  let symmetricBridgeVerified = 0;
  for (let i = 0; i < 25; i++) {
    const t0 = bridgeRng(-5, 5), t1 = bridgeRng(-5, 5), t2 = bridgeRng(-5, 5), t3 = bridgeRng(-5, 5);
    const hd = cayleyHyperdet([t0, t1, t1, t2, t1, t2, t2, t3]);
    const disc = binaryCubicDisc(t0, 3n * t1, 3n * t2, t3);
    if (27n * hd === -disc) symmetricBridgeVerified++;
  }

  // Border-Waring-rank-2 height divergence approaching 3*x^2*y on V(Delta):
  // f_M = (M*x + y)^3 - (M*x)^3 = 3*M^2*x^2*y + 3*M*x*y^2 + y^3
  const borderFamily = [];
  for (const M of [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]) {
    const Mb = BigInt(M);
    const coeffs = [0n, 3n * Mb * Mb, 3n * Mb, 1n];
    const disc = binaryCubicDisc(...coeffs);
    borderFamily.push({
      M,
      coeffs: coeffs.map(String),
      discriminant: disc.toString(),
      expectedFormulaNeg27M6: (-27n * (Mb ** 6n)).toString(),
      exactMatch: disc === -27n * (Mb ** 6n),
    });
  }

  // Active undersampling control (starts with 15 witnesses < 35 monomials -> 20-dim spurious kernel)
  const poolRng = makeRng(31415927);
  const pool = [];
  while (pool.length < 100) {
    const f = sampleTangentBinaryCubic(poolRng);
    if (f.some((x) => x !== 0n)) pool.push(f);
  }
  const active = D.activeDiscoverIdeal({
    witnessPool: pool,
    heldOutWitnesses: heldOut,
    initialCount: 15,
    batchSize: 8,
    numVars: 4,
    degree: 4,
    homogeneous: true,
    varNames: BIN_CUBIC_VARS,
    ambientPoints,
    solver: "direct",
  });

  return {
    numVars: 4,
    discoveredDegree: discovery.degree,
    numMonomialsAtDegree4: discovery.basis.size,
    kernelDim: discovery.kernel.kernelDim,
    solverMethod: discovery.kernel.method,
    nonzeroMonomialCount: terms.length,
    exactIdentityMatchAll35Monomials: exactIdentityMatch,
    allGeneratorsProper: discovery.allGeneratorsProper,
    heldOutVerified: `${heldOutZeros}/${heldOut.length}`,
    heldOutAllZero: heldOutZeros === heldOut.length,
    discoveredPolynomial: D.formatPolynomial(recovered, discovery.basis),
    degreeEscalationTrace: discovery.trace,
    ambientEvaluations: [
      { form: "x^3 + y^3", delta: binaryCubicDisc(1, 0, 0, 1).toString(), waringRankQ: 2 },
      { form: "x^3 - x*y^2", delta: binaryCubicDisc(1, 0, -1, 0).toString(), waringRankQ: 3, obstruction: "positive_discriminant_gt_0" },
      { form: "x^2*y", delta: binaryCubicDisc(0, 1, 0, 0).toString(), catalecticantMinor_b2_3ac: "1", waringRankQ: 3, obstruction: "tangent_locus_V(Delta)_nonzero_catalecticant" },
    ],
    symmetricHyperdetBridgeChecked: `${symmetricBridgeVerified}/25`,
    symmetricHyperdetBridgeAllExact: symmetricBridgeVerified === 25,
    borderWaringRank2Divergence: borderFamily,
    activeUndersampling: {
      initialWitnesses: 15,
      finalWitnesses: active.finalActiveWitnesses,
      stabilized: active.stabilized,
      matchesDeltaExactly:
        active.kernel.kernelDim === 1 &&
        D.polynomialsIdenticalUpToScalar(active.kernel.kernelBasisInt[0], groundTruth),
      rounds: active.rounds,
    },
  };
}

// ==================== Test 2B: Strassen 3x3x3 Secant Commutator Ideal ====================

function m3Mul(A, B) {
  const C = [
    [0n, 0n, 0n],
    [0n, 0n, 0n],
    [0n, 0n, 0n],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let s = 0n;
      for (let k = 0; k < 3; k++) s += A[i][k] * B[k][j];
      C[i][j] = s;
    }
  }
  return C;
}

function m3Sub(A, B) {
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i][j] - B[i][j]));
}

function m3Det(A) {
  return (
    A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
    - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
    + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
  );
}

function m3Adj(A) {
  const c = (r1, r2, c1, c2) => A[r1][c1] * A[r2][c2] - A[r1][c2] * A[r2][c1];
  return [
    [c(1, 2, 1, 2), -c(0, 2, 1, 2), c(0, 1, 1, 2)],
    [-c(1, 2, 0, 2), c(0, 2, 0, 2), -c(0, 1, 0, 2)],
    [c(1, 2, 0, 1), -c(0, 2, 0, 1), c(0, 1, 0, 1)],
  ];
}

function m3IsZero(A) {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (A[i][j] !== 0n) return false;
  return true;
}

function m3Flatten(A) {
  return [A[0][0], A[0][1], A[0][2], A[1][0], A[1][1], A[1][2], A[2][0], A[2][1], A[2][2]];
}

function build333RankR(terms) {
  const slices = [0, 1, 2].map(() => [
    [0n, 0n, 0n],
    [0n, 0n, 0n],
    [0n, 0n, 0n],
  ]);
  for (const [u, v, w] of terms) {
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          slices[k][i][j] += BigInt(u[i]) * BigInt(v[j]) * BigInt(w[k]);
        }
      }
    }
  }
  return slices;
}

function strassenCommutator(A0, A1, A2) {
  const adj0 = m3Adj(A0);
  return m3Sub(m3Mul(m3Mul(A1, adj0), A2), m3Mul(m3Mul(A2, adj0), A1));
}

function strassenChartPoint(A0, A1, A2) {
  // Exact denominator-cleared GL_3^2-normalized chart: (B1, B2) = det(A0) * (A1*A0^-1, A2*A0^-1)
  // = (A1 * adj(A0), A2 * adj(A0)) in Q^18 (projectively identical to (A1*A0^-1, A2*A0^-1)).
  const adj0 = m3Adj(A0);
  const B1 = m3Mul(A1, adj0);
  const B2 = m3Mul(A2, adj0);
  return m3Flatten(B1).concat(m3Flatten(B2));
}

function strassenCommGroundTruthVectors(basis) {
  // Symbolic coefficients of the 9 commutator entries (B1*B2 - B2*B1)_{i,j} on basis
  const vecs = [];
  const labelFor = (prefix, r, c) => `${prefix}_${r}${c}`;
  const idxMap = new Map();
  for (let i = 0; i < basis.monomials.length; i++) idxMap.set(basis.monomials[i].label, i);

  function addMon(vec, varA, varB, coeff) {
    const ab = `${varA}*${varB}`;
    const ba = `${varB}*${varA}`;
    if (varA === varB) {
      vec[idxMap.get(`${varA}^2`)] += coeff;
    } else if (idxMap.has(ab)) {
      vec[idxMap.get(ab)] += coeff;
    } else {
      vec[idxMap.get(ba)] += coeff;
    }
  }

  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const vec = new Array(basis.size).fill(0n);
      for (let k = 0; k < 3; k++) {
        addMon(vec, labelFor("B1", i, k), labelFor("B2", k, j), 1n);
        addMon(vec, labelFor("B2", i, k), labelFor("B1", k, j), -1n);
      }
      vecs.push(vec);
    }
  }
  return vecs;
}

function flatteningRank3Cert(slices) {
  // Compute exact 3x9 flattenings in all 3 modes and verify each has a nonzero 3x3 minor!
  const F1 = [0, 1, 2].map((i) => {
    const row = [];
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) row.push(slices[k][i][j]);
    return row;
  });
  const F2 = [0, 1, 2].map((j) => {
    const row = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) row.push(slices[k][i][j]);
    return row;
  });
  const F3 = [0, 1, 2].map((k) => m3Flatten(slices[k]));

  const firstNonzeroMinor = (F) => {
    for (let c0 = 0; c0 < 9; c0++) {
      for (let c1 = c0 + 1; c1 < 9; c1++) {
        for (let c2 = c1 + 1; c2 < 9; c2++) {
          const sub = [0, 1, 2].map((r) => [F[r][c0], F[r][c1], F[r][c2]]);
          const det = m3Det(sub);
          if (det !== 0n) return { cols: [c0, c1, c2], det: det.toString() };
        }
      }
    }
    return null;
  };
  return {
    mode1: firstNonzeroMinor(F1),
    mode2: firstNonzeroMinor(F2),
    mode3: firstNonzeroMinor(F3),
  };
}

function runStrassen333Discovery() {
  const varNames = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) varNames.push(`B1_${i}${j}`);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) varNames.push(`B2_${i}${j}`);

  const rng = makeRng(27182818);
  const randVec = () => [rng(-2, 2), rng(-2, 2), rng(-2, 2)];

  // Sample 220 rank-<=3 3x3x3 tensors with invertible A0, map to chart Q^18
  const witnesses = [];
  while (witnesses.length < 220) {
    const terms = [
      [randVec(), randVec(), randVec()],
      [randVec(), randVec(), randVec()],
      [randVec(), randVec(), randVec()],
    ];
    const [A0, A1, A2] = build333RankR(terms);
    if (m3Det(A0) !== 0n) {
      const pt = strassenChartPoint(A0, A1, A2);
      if (pt.some((x) => x !== 0n)) witnesses.push(pt);
    }
  }

  // Explicit rank-4 witness T4 whose all 3 flattenings have full rank 3!
  const T4Terms = [
    [[1, 0, 0], [1, 0, 0], [1, 0, 0]],
    [[0, 1, 0], [0, 1, 0], [1, 1, 0]],
    [[0, 0, 1], [0, 0, 1], [1, 0, 1]],
    [[1, 1, 0], [0, 1, 1], [0, 1, 1]],
  ];
  const T4 = build333RankR(T4Terms);
  const T4Chart = strassenChartPoint(T4[0], T4[1], T4[2]);
  const T4FlatteningCerts = flatteningRank3Cert(T4);
  const T4Comm = strassenCommutator(T4[0], T4[1], T4[2]);

  // Also a generic rank-5 witness certifying Strassen's degree-9 hypersurface F9 != 0
  const T5Terms = [
    [[1, 0, 0], [1, 0, 0], [1, 0, 0]],
    [[0, 1, 0], [0, 1, 0], [1, 1, 0]],
    [[0, 0, 1], [0, 0, 1], [1, 0, 1]],
    [[1, 1, 0], [0, 1, 1], [0, 1, 1]],
    [[0, 1, 1], [1, 0, 1], [1, 2, -1]],
  ];
  const T5 = build333RankR(T5Terms);
  const T5Chart = strassenChartPoint(T5[0], T5[1], T5[2]);

  const discovery = D.discoverVanishingIdeal(witnesses, 18, {
    minDegree: 1,
    maxDegree: 2,
    homogeneous: true,
    varNames,
    ambientPoints: [T4Chart, T5Chart],
    solver: "crt",
  });

  const groundTruthVecs = strassenCommGroundTruthVectors(discovery.basis);
  const exactIdealSpanMatch = D.exactSubspaceEqual(discovery.kernel.kernelBasisInt, groundTruthVecs);

  // Check homogeneous degree-4 lift C(T) = A1 adj(A0) A2 - A2 adj(A0) A1 on 50 rank-3 tensors (incl. 10 singular det(A0)=0!)
  let rank3VerifiedNonSing = 0;
  let rank3VerifiedSingularA0 = 0;
  for (let i = 0; i < 40; i++) {
    const terms = [
      [randVec(), randVec(), randVec()],
      [randVec(), randVec(), randVec()],
      [randVec(), randVec(), randVec()],
    ];
    const [A0, A1, A2] = build333RankR(terms);
    if (m3IsZero(strassenCommutator(A0, A1, A2))) rank3VerifiedNonSing++;
  }
  for (let i = 0; i < 10; i++) {
    // Force w0[2] = 0 so det(A0) = 0 identically!
    const terms = [
      [randVec(), randVec(), [rng(-2, 2), rng(-2, 2), rng(-2, 2)]],
      [randVec(), randVec(), [rng(-2, 2), rng(-2, 2), rng(-2, 2)]],
      [randVec(), randVec(), [0n, rng(-2, 2), rng(-2, 2)]],
    ];
    const [A0, A1, A2] = build333RankR(terms);
    if (m3Det(A0) === 0n && m3IsZero(strassenCommutator(A0, A1, A2))) rank3VerifiedSingularA0++;
  }

  // Verify Strassen's degree-9 hypersurface F9(T) = det(C(T)) / det(A0) on 25 rank-4 tensors and 10 rank-5 tensors
  let rank4F9Zero = 0;
  let rank4CommNonzero = 0;
  for (let i = 0; i < 25; i++) {
    let slices;
    do {
      slices = build333RankR([
        [randVec(), randVec(), randVec()],
        [randVec(), randVec(), randVec()],
        [randVec(), randVec(), randVec()],
        [randVec(), randVec(), randVec()],
      ]);
    } while (m3Det(slices[0]) === 0n);
    const C = strassenCommutator(slices[0], slices[1], slices[2]);
    if (!m3IsZero(C)) rank4CommNonzero++;
    if (m3Det(C) === 0n) rank4F9Zero++;
  }

  let rank5F9Nonzero = 0;
  let rank5ExactDivByDetA0 = 0;
  for (let i = 0; i < 10; i++) {
    let slices, d0, dC;
    do {
      slices = build333RankR([
        [randVec(), randVec(), randVec()],
        [randVec(), randVec(), randVec()],
        [randVec(), randVec(), randVec()],
        [randVec(), randVec(), randVec()],
        [randVec(), randVec(), randVec()],
      ]);
      d0 = m3Det(slices[0]);
      if (d0 !== 0n) dC = m3Det(strassenCommutator(slices[0], slices[1], slices[2]));
    } while (d0 === 0n || dC === 0n);
    rank5F9Nonzero++;
    if (dC % d0 === 0n) rank5ExactDivByDetA0++;
  }

  return {
    chartNumVars: 18,
    discoveredDegree: discovery.degree,
    numMonomialsAtDegree2: discovery.basis.size,
    discoveredIdealDim: discovery.kernel.kernelDim,
    expectedCommutatorIdealDim: 8,
    exactSubspaceMatchWithCommutatorIdeal: exactIdealSpanMatch,
    degreeEscalationTrace: discovery.trace.map((t) => ({
      degree: t.degree,
      numMonomials: t.numMonomials,
      rank: t.rank,
      kernelDim: t.kernelDim,
      method: t.method,
    })),
    sampleDiscoveredGenerators: discovery.kernel.kernelBasisInt
      .slice(0, 3)
      .map((v) => D.formatPolynomial(v, discovery.basis, 20)),
    homogeneousDegree4Lift: {
      rank3GeneralZero: `${rank3VerifiedNonSing}/40`,
      rank3SingularA0Zero: `${rank3VerifiedSingularA0}/10`,
      all50Rank3Zero: rank3VerifiedNonSing === 40 && rank3VerifiedSingularA0 === 10,
      rank4WitnessT4: {
        detA0: m3Det(T4[0]).toString(),
        commutatorNonzero: !m3IsZero(T4Comm),
        commutatorMatrix: T4Comm.map((r) => r.map(String)),
        detCommutator: m3Det(T4Comm).toString(),
        flatteningRank3Minors: T4FlatteningCerts,
        allFlatteningsRank3:
          Boolean(T4FlatteningCerts.mode1 && T4FlatteningCerts.mode2 && T4FlatteningCerts.mode3),
      },
      strassenDegree9F9: {
        rank4VanishingCount: `${rank4F9Zero}/25`,
        rank4WithNonzeroCommutator: `${rank4CommNonzero}/25`,
        rank5NonzeroCount: `${rank5F9Nonzero}/10`,
        rank5ExactDivisibilityByDetA0: `${rank5ExactDivByDetA0}/10`,
        T5DetA0: m3Det(T5[0]).toString(),
        T5DetC: m3Det(strassenCommutator(T5[0], T5[1], T5[2])).toString(),
        T5F9Value: (m3Det(strassenCommutator(T5[0], T5[1], T5[2])) / m3Det(T5[0])).toString(),
      },
    },
  };
}

// ==================== Test 2C: Aronhold's Degree-4 Invariant S (10 vars, 715 monomials) ====================

const ARONHOLD_VARS = ["c300", "c210", "c201", "c120", "c111", "c102", "c030", "c021", "c012", "c003"];

function aronholdGroundTruthPoly(basis) {
  // Classical 25-term Aronhold invariant S(c) normalized with primitive integer coefficients
  // (such that on the Hesse pencil x^3 + y^3 + z^3 + 6*m*x*y*z, S = 1296*(m^4 - m)).
  return D.polyFromLabelMap(basis, {
    "c300*c120*c021*c003": 144n,
    "c300*c120*c012^2": -48n,
    "c300*c111*c030*c003": -216n,
    "c300*c111*c021*c012": 24n,
    "c300*c102*c030*c012": 144n,
    "c300*c102*c021^2": -48n,
    "c210^2*c021*c003": -48n,
    "c210^2*c012^2": 16n,
    "c210*c201*c030*c003": 144n,
    "c210*c201*c021*c012": -16n,
    "c210*c120*c111*c003": 24n,
    "c210*c120*c102*c012": -16n,
    "c210*c111^2*c012": -8n,
    "c210*c111*c102*c021": 24n,
    "c210*c102^2*c030": -48n,
    "c201^2*c030*c012": -48n,
    "c201^2*c021^2": 16n,
    "c201*c120^2*c003": -48n,
    "c201*c120*c111*c012": 24n,
    "c201*c120*c102*c021": -16n,
    "c201*c111^2*c021": -8n,
    "c201*c111*c102*c030": 24n,
    "c120^2*c102^2": 16n,
    "c120*c111^2*c102": -8n,
    "c111^4": 1n,
  });
}

function ternaryCubeVec(a, b, c) {
  return [
    a * a * a,
    3n * a * a * b,
    3n * a * a * c,
    3n * a * b * b,
    6n * a * b * c,
    3n * a * c * c,
    b * b * b,
    3n * b * b * c,
    3n * b * c * c,
    c * c * c,
  ];
}

function sampleTernary3Cubes(rng) {
  const v = new Array(10).fill(0n);
  for (let k = 0; k < 3; k++) {
    const cv = ternaryCubeVec(rng(-3, 3), rng(-3, 3), rng(-3, 3));
    for (let i = 0; i < 10; i++) v[i] += cv[i];
  }
  return v;
}

function runAronholdDiscovery() {
  const rng = makeRng(271828);
  const witnesses = [];
  while (witnesses.length < 740) {
    const v = sampleTernary3Cubes(rng);
    if (v.some((x) => x !== 0n)) witnesses.push(v);
  }
  const heldOut = [];
  while (heldOut.length < 50) {
    const v = sampleTernary3Cubes(rng);
    if (v.some((x) => x !== 0n)) heldOut.push(v);
  }

  // Hesse cubic f_m = x^3 + y^3 + z^3 + 6*m*x*y*z
  const hesseOf = (m) => [1n, 0n, 0n, 0n, 6n * BigInt(m), 0n, 1n, 0n, 0n, 1n];
  const discovery = D.discoverVanishingIdeal(witnesses, 10, {
    minDegree: 1,
    maxDegree: 4,
    homogeneous: true,
    varNames: ARONHOLD_VARS,
    ambientPoints: [hesseOf(2), hesseOf(-1)],
    solver: "crt",
  });

  const recovered = discovery.kernel.kernelBasisInt[0];
  const groundTruth = aronholdGroundTruthPoly(discovery.basis);
  const exactIdentityMatch = D.polynomialsIdenticalUpToScalar(recovered, groundTruth);
  const terms = D.nonzeroTerms(recovered, discovery.basis);

  let heldOutZeros = 0;
  for (const w of heldOut) {
    if (D.evalPolyInt(recovered, discovery.basis, w) === 0n) heldOutZeros++;
  }

  const hessePencil = [-2, -1, 0, 1, 2, 3].map((m) => {
    const mb = BigInt(m);
    const val = D.evalPolyInt(recovered, discovery.basis, hesseOf(m));
    const expected = 1296n * (mb ** 4n - mb);
    return {
      m,
      value: val.toString(),
      expected1296_m4_minus_m: expected.toString(),
      exactMatch: val === expected,
      waringRankLowerBound: val === 0n ? "<=3 (on V(S))" : ">=4 (certified outside V(S))",
    };
  });

  return {
    numVars: 10,
    discoveredDegree: discovery.degree,
    numMonomialsAtDegree4: discovery.basis.size,
    kernelDim: discovery.kernel.kernelDim,
    nonzeroMonomialCount: terms.length,
    exactIdentityMatchAll715Monomials: exactIdentityMatch,
    allGeneratorsProper: discovery.allGeneratorsProper,
    heldOutVerified: `${heldOutZeros}/${heldOut.length}`,
    heldOutAllZero: heldOutZeros === heldOut.length,
    degreeEscalationTrace: discovery.trace.map((t) => ({
      degree: t.degree,
      numMonomials: t.numMonomials,
      rank: t.rank,
      kernelDim: t.kernelDim,
      method: t.method,
    })),
    hessePencilChecks: hessePencil,
    discoveredPolynomial: D.formatPolynomial(recovered, discovery.basis, 30),
  };
}

// ==================== Test 3: Function-Field Vojta Blind Subsum / Linear-Dependence Discovery ====================

function pTrim(c) {
  const r = c.slice();
  while (r.length > 0 && D.qIsZero(r[r.length - 1])) r.pop();
  return r;
}
const pZero = () => [];
const pConst = (q) => (D.qIsZero(q) ? [] : [q]);
const pFromInts = (arr) => pTrim(arr.map((x) => D.Q(BigInt(x), 1n)));
const pIsZero = (p) => p.length === 0;
const pDeg = (p) => p.length - 1;
const pLead = (p) => (p.length === 0 ? D.Q0 : p[p.length - 1]);

function pMonic(p) {
  if (p.length === 0) return [];
  const lc = pLead(p);
  return p.map((c) => D.qDiv(c, lc));
}

function pAdd(a, b) {
  const n = Math.max(a.length, b.length);
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = D.qAdd(a[i] || D.Q0, b[i] || D.Q0);
  return pTrim(out);
}

function pSub(a, b) {
  const n = Math.max(a.length, b.length);
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = D.qSub(a[i] || D.Q0, b[i] || D.Q0);
  return pTrim(out);
}

function pNeg(a) {
  return a.map(D.qNeg);
}

function pScaleInt(a, k) {
  const qk = D.Q(BigInt(k), 1n);
  if (qk.n === 0n) return [];
  return pTrim(a.map((c) => D.qMul(c, qk)));
}

function pMul(a, b) {
  if (a.length === 0 || b.length === 0) return [];
  const out = new Array(a.length + b.length - 1).fill(D.Q0);
  for (let i = 0; i < a.length; i++) {
    if (D.qIsZero(a[i])) continue;
    for (let j = 0; j < b.length; j++) {
      if (D.qIsZero(b[j])) continue;
      out[i + j] = D.qAdd(out[i + j], D.qMul(a[i], b[j]));
    }
  }
  return pTrim(out);
}

function pPow(a, e) {
  let res = pConst(D.Q1);
  let base = a;
  let k = e;
  while (k > 0) {
    if (k & 1) res = pMul(res, base);
    k >>= 1;
    if (k > 0) base = pMul(base, base);
  }
  return res;
}

function pDivMod(a, b) {
  if (b.length === 0) throw new Error("Polynomial division by zero");
  let rem = pTrim(a);
  const db = pDeg(b);
  const lcb = pLead(b);
  if (pDeg(rem) < db) return { q: [], r: rem };
  const quot = new Array(pDeg(rem) - db + 1).fill(D.Q0);
  while (rem.length > 0 && pDeg(rem) >= db) {
    const shift = pDeg(rem) - db;
    const factor = D.qDiv(pLead(rem), lcb);
    quot[shift] = factor;
    for (let i = 0; i <= db; i++) {
      rem[shift + i] = D.qSub(rem[shift + i], D.qMul(factor, b[i]));
    }
    rem = pTrim(rem);
  }
  return { q: pTrim(quot), r: rem };
}

function pGcd(a, b) {
  let x = pMonic(a);
  let y = pMonic(b);
  while (y.length > 0) {
    const { r } = pDivMod(x, y);
    x = y;
    y = pMonic(r);
  }
  return x;
}

function pDeriv(a) {
  if (a.length <= 1) return [];
  const out = new Array(a.length - 1);
  for (let i = 1; i < a.length; i++) out[i - 1] = D.qMul(a[i], D.Q(BigInt(i), 1n));
  return pTrim(out);
}

function pEvalQ(p, t) {
  const qt = D.toQ(t);
  let acc = D.Q0;
  for (let i = p.length - 1; i >= 0; i--) {
    acc = D.qAdd(D.qMul(acc, qt), p[i]);
  }
  return acc;
}

function polyTruncatedDegree(f, t) {
  let g = pMonic(f);
  for (let k = 0; k < t; k++) {
    if (pDeg(g) <= 0) break;
    g = pGcd(g, pDeriv(g));
  }
  return pDeg(f) - pDeg(g);
}

function polyDet(mat) {
  const n = mat.length;
  if (n === 0) return pConst(D.Q1);
  if (n === 1) return mat[0][0];
  if (n === 2) return pSub(pMul(mat[0][0], mat[1][1]), pMul(mat[0][1], mat[1][0]));
  let acc = pZero();
  for (let col = 0; col < n; col++) {
    if (pIsZero(mat[0][col])) continue;
    const sub = [];
    for (let r = 1; r < n; r++) {
      const row = [];
      for (let c = 0; c < n; c++) if (c !== col) row.push(mat[r][c]);
      sub.push(row);
    }
    const term = pMul(mat[0][col], polyDet(sub));
    acc = col % 2 === 0 ? pAdd(acc, term) : pSub(acc, term);
  }
  return acc;
}

function wronskian(polys) {
  const r = polys.length;
  const mat = Array.from({ length: r }, () => new Array(r));
  for (let i = 0; i < r; i++) {
    let cur = polys[i];
    for (let j = 0; j < r; j++) {
      mat[i][j] = cur;
      if (j + 1 < r) cur = pDeriv(cur);
    }
  }
  return polyDet(mat);
}

function formatLinearRelation(vec) {
  const parts = [];
  for (let i = 0; i < vec.length; i++) {
    const c = vec[i];
    if (c === 0n) continue;
    const sign = c < 0n ? "-" : "+";
    const absC = D.absBig(c);
    const body = absC === 1n ? `f${i}` : `${absC}*f${i}`;
    parts.push({ sign, body });
  }
  if (parts.length === 0) return "0";
  let s = parts[0].sign === "-" ? `-${parts[0].body}` : parts[0].body;
  for (let i = 1; i < parts.length; i++) s += ` ${parts[i].sign} ${parts[i].body}`;
  return `${s} = 0`;
}

function reduceModuloAllOnes(vec) {
  // Choose shift c matching the most frequent entry of vec so v - c*(1,...,1) has minimal support!
  const counts = new Map();
  for (const x of vec) {
    const k = x.toString();
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  let bestVal = 0n;
  let bestCount = -1;
  for (const [k, cnt] of counts.entries()) {
    const v = BigInt(k);
    if (cnt > bestCount || (cnt === bestCount && D.absBig(v) < D.absBig(bestVal))) {
      bestCount = cnt;
      bestVal = v;
    }
  }
  const shifted = vec.map((x) => x - bestVal);
  return D.normalizePrimitiveIntVec(shifted);
}

function evalLinearRelationOnTuple(relVec, F) {
  let acc = pZero();
  for (let i = 0; i < relVec.length; i++) {
    if (relVec[i] !== 0n) acc = pAdd(acc, pScaleInt(F[i], relVec[i]));
  }
  return acc;
}

/**
 * Blindly discover proper linear-dependence / subsum relations from raw
 * point evaluations of an escaping tuple F = (f_0, ..., f_r) in Q[t]^{r+1}.
 * Does NOT hardcode pair_subsum or proper_subsum!
 */
function discoverVojtaRelationsFromEvaluations(F) {
  const m = F.length; // r + 1
  const maxDeg = Math.max(...F.map(pDeg));
  const numEvals = maxDeg + 2; // exact polynomial interpolation uniqueness bound
  const evalMatrix = [];
  for (let t = 0; t < numEvals; t++) {
    const row = F.map((fi) => pEvalQ(fi, BigInt(t)));
    evalMatrix.push(row);
  }
  const rref = D.exactRationalRREF(evalMatrix);

  // Filter out the trivial ambient sum relation (1, 1, ..., 1) and extract minimal-support proper relations
  const properRelations = [];
  const seenKeys = new Set();
  for (const rawVec of rref.kernelBasisInt) {
    const allEqual = rawVec.every((x) => x === rawVec[0]);
    if (allEqual) continue;
    const minimal = reduceModuloAllOnes(rawVec);
    if (minimal.every((x) => x === 0n)) continue;
    const key = minimal.map(String).join(",");
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    // Exact symbolic verification in Q[t]
    const symZero = pIsZero(evalLinearRelationOnTuple(minimal, F));
    const isZeroOneSubsum = minimal.every((x) => x === 0n || x === 1n);
    const supportSize = minimal.filter((x) => x !== 0n).length;
    properRelations.push({
      coeffs: minimal,
      coeffsStr: minimal.map(String),
      label: formatLinearRelation(minimal),
      supportSize,
      isSubsumRelation: isZeroOneSubsum,
      symbolicallyVerifiedZeroInQt: symZero,
    });
  }

  return {
    numEvals,
    evalKernelDim: rref.kernelDim,
    properRelations,
  };
}

function runVojtaBlindSubsumDiscovery() {
  const tPoly = pFromInts([0, 1]);
  const onePoly = pFromInts([1]);
  const results = [];

  for (const r of [3, 4]) {
    const tri = (r * (r - 1)) / 2;
    const trunc = r - 1;

    // Generic non-degenerate ambient witness for properness verification (W != 0, satisfies BM bound)
    const ambientF = [];
    let ambSum = pZero();
    for (let i = 0; i < r; i++) {
      const fi = pPow(pFromInts([-(i + 1), 1]), r + 1 + i);
      ambientF.push(fi);
      ambSum = pAdd(ambSum, fi);
    }
    ambientF.push(pNeg(ambSum));
    const ambW = wronskian(ambientF.slice(0, r));
    const ambMaxDeg = Math.max(...ambientF.map(pDeg));
    const ambSumN = ambientF.reduce((acc, fi) => acc + polyTruncatedDegree(fi, trunc), 0);

    // Escaping high-degree counterexamples with NO hardcoded locus names
    const escapingStream =
      r === 3
        ? [
            {
              name: "escape_pair_01",
              F: [pPow(tPoly, 14), pNeg(pPow(tPoly, 14)), onePoly, pNeg(onePoly)],
            },
            {
              name: "escape_pair_02",
              F: [
                pPow(tPoly, 14),
                pPow(pFromInts([-1, 1]), 14),
                pNeg(pPow(tPoly, 14)),
                pNeg(pPow(pFromInts([-1, 1]), 14)),
              ],
            },
            {
              name: "escape_pair_12",
              F: [
                pPow(pFromInts([-1, 1]), 14),
                pPow(tPoly, 14),
                pNeg(pPow(tPoly, 14)),
                pNeg(pPow(pFromInts([-1, 1]), 14)),
              ],
            },
          ]
        : [
            {
              name: "escape_pair_01_r4",
              F: [
                pPow(tPoly, 16),
                pNeg(pPow(tPoly, 16)),
                pFromInts([1, 0, 1]),
                pFromInts([2, -1]),
                pFromInts([-3, 1, -1]),
              ],
            },
            {
              name: "escape_triple_subsum_012_r4",
              // Irreducible 3-term subsum f0 + f1 + f2 = 0 (no pair among f0,f1,f2 is proportional!):
              // f0 = t^16*(t+1), f1 = t^16*(t-2), f2 = t^16*(-2t+1), f3 = (t-1)^16, f4 = -(t-1)^16
              F: [
                pMul(pPow(tPoly, 16), pFromInts([1, 1])),
                pMul(pPow(tPoly, 16), pFromInts([-2, 1])),
                pMul(pPow(tPoly, 16), pFromInts([1, -2])),
                pPow(pFromInts([-1, 1]), 16),
                pNeg(pPow(pFromInts([-1, 1]), 16)),
              ],
            },
            {
              name: "escape_weighted_linear_dep_r4",
              // Non-subsum weighted linear dependence 2*f0 - f1 = 0 (plus 3*f0 + f2 = 0):
              // f0 = t^20, f1 = 2*t^20, f2 = -3*t^20, f3 = (t-1)^20, f4 = -(t-1)^20
              F: [
                pPow(tPoly, 20),
                pScaleInt(pPow(tPoly, 20), 2),
                pScaleInt(pPow(tPoly, 20), -3),
                pPow(pFromInts([-1, 1]), 20),
                pNeg(pPow(pFromInts([-1, 1]), 20)),
              ],
            },
          ];

    const joinedLocus = [];
    const steps = [];

    for (const ex of escapingStream) {
      const sumCheck = ex.F.reduce((acc, fi) => pAdd(acc, fi), pZero());
      if (!pIsZero(sumCheck)) throw new Error(`Sum != 0 in ${ex.name}`);

      const maxDeg = Math.max(...ex.F.map(pDeg));
      const sumN = ex.F.reduce((acc, fi) => acc + polyTruncatedDegree(fi, trunc), 0);
      const violatesBound = maxDeg + tri > sumN;
      const W = wronskian(ex.F.slice(0, r));
      const wronskianZero = pIsZero(W);

      const alreadyCovered = joinedLocus.some((g) => pIsZero(evalLinearRelationOnTuple(g.coeffs, ex.F)));
      const disc = discoverVojtaRelationsFromEvaluations(ex.F);

      const newlyJoined = [];
      for (const rel of disc.properRelations) {
        const properOnAmbient = !pIsZero(evalLinearRelationOnTuple(rel.coeffs, ambientF));
        const dup = joinedLocus.some((g) => g.label === rel.label);
        if (rel.symbolicallyVerifiedZeroInQt && properOnAmbient && !dup) {
          joinedLocus.push(rel);
          newlyJoined.push({
            label: rel.label,
            supportSize: rel.supportSize,
            isSubsumRelation: rel.isSubsumRelation,
            properOnAmbient,
            symbolicallyVerifiedZeroInQt: rel.symbolicallyVerifiedZeroInQt,
          });
        }
      }

      steps.push({
        witness: ex.name,
        maxDeg,
        sumNTrunc: sumN,
        sharpBoundLHS: maxDeg + tri,
        violatesBound,
        wronskianZero,
        alreadyCoveredByPreviousZ: alreadyCovered,
        numEvaluationPoints: disc.numEvals,
        evalKernelDim: disc.evalKernelDim,
        newlyDiscoveredRelations: newlyJoined,
        cumulativeLocusSize: joinedLocus.length,
      });
    }

    // Verify all 15 non-degenerate coprime sums stay outside EVERY discovered relation AND satisfy BM bound
    let nonDegPassed = 0;
    for (let baseDeg = r; baseDeg <= r + 4; baseDeg++) {
      for (let shift = 0; shift < 3; shift++) {
        const F = [];
        let sum = pZero();
        for (let i = 0; i < r; i++) {
          const fi = pPow(pFromInts([-(i + shift), 1]), baseDeg + i);
          F.push(fi);
          sum = pAdd(sum, fi);
        }
        F.push(pNeg(sum));
        const outsideJoined = joinedLocus.every((g) => !pIsZero(evalLinearRelationOnTuple(g.coeffs, F)));
        const W = wronskian(F.slice(0, r));
        const maxDeg = Math.max(...F.map(pDeg));
        const sumN = F.reduce((acc, fi) => acc + polyTruncatedDegree(fi, trunc), 0);
        if (outsideJoined && !pIsZero(W) && maxDeg + tri <= sumN) nonDegPassed++;
      }
    }

    results.push({
      r,
      truncOrder: trunc,
      sharpOffset: -tri,
      ambientWitnessVerified: !pIsZero(ambW) && ambMaxDeg + tri <= ambSumN,
      steps,
      joinedLocusLabels: joinedLocus.map((g) => g.label),
      allEscapingWitnessesHaveWronskianZero: steps.every((s) => s.wronskianZero),
      nonDegenerateSuitePassed: `${nonDegPassed}/15`,
      convergedToExactBound: nonDegPassed === 15 && steps.every((s) => s.wronskianZero),
    });
  }

  return results;
}

// ==================== Adversarial & Negative Controls ====================

function fpTrim(c, p) {
  const r = c.map((x) => D.modPos(BigInt(x), p));
  while (r.length > 0 && r[r.length - 1] === 0n) r.pop();
  return r;
}

function fpDeriv(a, p) {
  if (a.length <= 1) return [];
  const out = [];
  for (let i = 1; i < a.length; i++) out.push(D.modPos(a[i] * BigInt(i), p));
  return fpTrim(out, p);
}

function fpMul(a, b, p) {
  if (a.length === 0 || b.length === 0) return [];
  const out = new Array(a.length + b.length - 1).fill(0n);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      out[i + j] = D.modPos(out[i + j] + a[i] * b[j], p);
    }
  }
  return fpTrim(out, p);
}

function fpPow(a, e, p) {
  let res = [1n];
  let base = fpTrim(a, p);
  let k = e;
  while (k > 0) {
    if (k & 1) res = fpMul(res, base, p);
    k >>= 1;
    if (k > 0) base = fpMul(base, base, p);
  }
  return res;
}

function fpSub(a, b, p) {
  const n = Math.max(a.length, b.length);
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = D.modPos((a[i] || 0n) - (b[i] || 0n), p);
  return fpTrim(out, p);
}

function runNegativeControls(cayleyRes, binCubicRes, strassenRes, aronholdRes) {
  const rejected = [];

  // Control 1: Undersampling false-locus control (verified across Cayley d=2, Cayley d=4, Binary Cubic d=4)
  if (!cayleyRes.activeUndersamplingDeg2FalseLocus.allSpuriousQuadraticsFalsified) {
    throw new Error("Cayley d=2 spurious quadratic false locus was not falsified");
  }
  if (!cayleyRes.activeUndersamplingDeg4.matchesCayleyExactly) {
    throw new Error("Cayley d=4 active refinement did not converge");
  }
  if (!binCubicRes.activeUndersampling.matchesDeltaExactly) {
    throw new Error("Binary cubic active refinement did not converge");
  }
  rejected.push("undersampling_spurious_quadratic_false_locus_cayley_d2");
  rejected.push("undersampling_spurious_high_codim_cayley_d4_falsified");
  rejected.push("undersampling_spurious_high_codim_bincubic_d4_falsified");

  // Control 2: Degree-too-low certified 0-kernel controls across all 4 algebraic varieties
  const degTooLowChecks = [
    { variety: "Cayley_2x2x2", checkedDegrees: [1, 2, 3], allZeroKernel: cayleyRes.degreeEscalationTrace.slice(0, 3).every((s) => s.kernelDim === 0) },
    { variety: "BinaryCubic_Delta", checkedDegrees: [1, 2, 3], allZeroKernel: binCubicRes.degreeEscalationTrace.slice(0, 3).every((s) => s.kernelDim === 0) },
    { variety: "Strassen_3x3x3_Chart", checkedDegrees: [1], allZeroKernel: strassenRes.degreeEscalationTrace[0].kernelDim === 0 },
    { variety: "Aronhold_S_TernaryCubic", checkedDegrees: [1, 2, 3], allZeroKernel: aronholdRes.degreeEscalationTrace.slice(0, 3).every((s) => s.kernelDim === 0) },
  ];
  for (const c of degTooLowChecks) {
    if (!c.allZeroKernel) throw new Error(`Degree-too-low failed for ${c.variety}`);
    rejected.push(`degree_too_low_zero_kernel:${c.variety}`);
  }

  // Control 3: Non-algebraic / transcendental locus negative control: (n, 2^n) in affine Q^2 up to degree 6!
  const expWitnesses = [];
  for (let n = 0; n < 35; n++) expWitnesses.push([BigInt(n), 1n << BigInt(n)]);
  const expDisc = D.discoverVanishingIdeal(expWitnesses, 2, {
    minDegree: 1,
    maxDegree: 6,
    homogeneous: false,
    varNames: ["x", "y"],
    solver: "crt",
  });
  if (expDisc.found !== false) {
    throw new Error("Transcendental sequence (n, 2^n) should have 0-dim vanishing ideal up to degree 6");
  }
  rejected.push("non_algebraic_exponential_curve_no_vanishing_poly_deg_le_6");

  // Control 4: Reducible ambient variety X = V(xy) blind branch discovery + improper join rejection
  const branch1 = [[0n, 1n], [0n, 2n], [0n, -3n]];
  const branch2 = [[1n, 0n], [2n, 0n], [-3n, 0n]];
  const ambientX = [];
  for (let k = -4; k <= 4; k++) {
    if (k !== 0) {
      ambientX.push([0n, BigInt(k)]);
      ambientX.push([BigInt(k), 0n]);
    }
  }
  const d1 = D.discoverVanishingIdeal(branch1, 2, {
    minDegree: 1,
    maxDegree: 1,
    homogeneous: true,
    varNames: ["x", "y"],
    ambientPoints: ambientX,
    solver: "direct",
  });
  const d2 = D.discoverVanishingIdeal(branch2, 2, {
    minDegree: 1,
    maxDegree: 1,
    homogeneous: true,
    varNames: ["x", "y"],
    ambientPoints: ambientX,
    solver: "direct",
  });
  const g1ProperOnX = d1.allGeneratorsProper;
  const g2ProperOnX = d2.allGeneratorsProper;
  // Product join g1(p) * g2(p) on all ambient points of X = V(xy)
  const joinNonzeroOnX = ambientX.some(
    (p) =>
      D.evalPolyInt(d1.kernel.kernelBasisInt[0], d1.basis, p) *
        D.evalPolyInt(d2.kernel.kernelBasisInt[0], d2.basis, p) !== 0n
  );
  if (!(g1ProperOnX && g2ProperOnX && !joinNonzeroOnX)) {
    throw new Error("Reducible variety V(xy) join failure control did not behave as expected");
  }
  rejected.push("reducible_variety_V(xy)_discovered_branch_join_improper");

  // Control 5: Characteristic-p Frobenius escape (t^(p^k), 1, -(t+1)^(p^k)) over F_p[t]
  const charPEscapes = [];
  for (const p of [2n, 3n, 5n, 7n]) {
    for (const k of [1, 2]) {
      const deg = Number(p ** BigInt(k));
      const a = fpPow([0n, 1n], deg, p);
      const b = [1n];
      const W = fpSub(fpMul(a, fpDeriv(b, p), p), fpMul(fpDeriv(a, p), b, p), p);
      if (W.length !== 0) throw new Error(`Char p=${p} k=${k} Wronskian nonzero`);
      charPEscapes.push({ p: Number(p), k, degree: deg, wronskianZero: true });
    }
  }
  rejected.push("char_p_frobenius_escape_wronskian_vanishes");

  return {
    status: "CHS02_NEGATIVE_CONTROLS_PASS",
    rejectedCount: rejected.length,
    rejected,
    degreeTooLowChecks: degTooLowChecks,
    transcendentalExponentialControl: {
      sequence: "(n, 2^n) for n = 0..34",
      maxDegreeTested: 6,
      foundAnyVanishingPoly: expDisc.found,
      trace: expDisc.trace.map((t) => ({
        degree: t.degree,
        numMonomials: t.numMonomials,
        rank: t.rank,
        kernelDim: t.kernelDim,
      })),
    },
    reducibleVarietyControl: {
      ambientVariety: "V(x*y) in Q^2",
      discoveredBranch1: D.formatPolynomial(d1.kernel.kernelBasisInt[0], d1.basis),
      discoveredBranch2: D.formatPolynomial(d2.kernel.kernelBasisInt[0], d2.basis),
      branch1ProperOnX: g1ProperOnX,
      branch2ProperOnX: g2ProperOnX,
      productJoinProperOnX: joinNonzeroOnX,
    },
    charPEscapes,
  };
}

module.exports = {
  cayleyHyperdet,
  binaryCubicDisc,
  strassenCommutator,
  runCayleyBlindDiscovery,
  runBinaryCubicDiscovery,
  runStrassen333Discovery,
  runAronholdDiscovery,
  runVojtaBlindSubsumDiscovery,
  runNegativeControls,
};
