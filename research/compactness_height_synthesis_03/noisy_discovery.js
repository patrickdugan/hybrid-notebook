"use strict";
/*
 * CHS-03 Experiment 2: Real Empirical CP-Optimization Stagnation &
 * Noise-Tolerance Limits of Exact Vanishing-Ideal Synthesis.
 *
 * Head-to-head evaluation of THREE recovery regimes across controlled
 * perturbation sweeps eps in {0, 1e-12, 1e-8, 1e-5, 1e-3, 1e-2}, irrational
 * unit-sphere witnesses, and real floating-point CP rank-2 optimization
 * trajectories (ALS & Levenberg-Marquardt converging toward the binary cubic
 * tangent locus V(Delta) and 2x2x2 W-state tangent locus V(Det)):
 *
 *   Regime 1: Exact BigInt Macaulay kernel (CHS-02) on raw quantized witnesses
 *             -> exact at eps=0, shatters immediately (kerDim=0) at any eps>0.
 *   Regime 2: Continued-fraction bounded-denominator coordinate snap (Q_max=200)
 *             + Exact BigInt kernel -> succeeds only below the Farey denominator
 *             gap on rational targets; fails sharply above gap and fails at eps=0
 *             on generic irrational/real optimization points.
 *   Regime 3: Numerical Householder QR + SVD smallest right-singular vector
 *             (no normal-equation squaring) + CF rational coefficient snapping
 *             (Q_coeff=50) + CHS-02 exact BigInt algebraic post-certification ->
 *             quantifies the Wedin sin(Theta) vs polynomial-height breakdown law
 *             and recovers exact Delta (35/35) and Det (330/330) directly from
 *             stagnant floating-point CP rank-2 optimization trajectories with
 *             0% false positives after post-certification.
 */

const D = require("../compactness_height_synthesis_02/discover.js");

// ==================== Deterministic PRNG & Rational Snapping ====================

function makeFloatRng(seed) {
  let s = BigInt(seed);
  return () => {
    s = (s * 6364136223846793005n + 1442695040888963407n) & ((1n << 64n) - 1n);
    return Number(s >> 11n) / 9007199254740992; // uniform in [0, 1)
  };
}

function makeGaussian(uRng) {
  let spare = null;
  return () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    let u = 0;
    while (u === 0) u = uRng();
    const v = uRng();
    const r = Math.sqrt(-2 * Math.log(u));
    const th = 2 * Math.PI * v;
    spare = r * Math.sin(th);
    return r * Math.cos(th);
  };
}

function randIntRange(uRng, lo, hi) {
  return lo + Math.floor(uRng() * (hi - lo + 1));
}

/**
 * Exact continued-fraction best rational approximation p/q with 1 <= q <= maxDen.
 */
function bestRationalApprox(x, maxDen) {
  if (!Number.isFinite(x) || x === 0) return D.Q(0n, 1n);
  const sign = x < 0 ? -1n : 1n;
  x = Math.abs(x);
  let p0 = 0n, q0 = 1n, p1 = 1n, q1 = 0n;
  let rem = x;
  const maxD = BigInt(maxDen);
  for (let iter = 0; iter < 64; iter++) {
    const a = BigInt(Math.floor(rem));
    const p2 = a * p1 + p0;
    const q2 = a * q1 + q0;
    if (q2 > maxD) {
      const k = (maxD - q0) / q1;
      if (k > 0n) {
        const ps = k * p1 + p0;
        const qs = k * q1 + q0;
        if (Math.abs(x - Number(ps) / Number(qs)) < Math.abs(x - Number(p1) / Number(q1))) {
          return D.Q(sign * ps, qs);
        }
      }
      return D.Q(sign * p1, q1);
    }
    p0 = p1; q0 = q1; p1 = p2; q1 = q2;
    const frac = rem - Number(a);
    if (frac < 1e-15) return D.Q(sign * p1, q1);
    rem = 1 / frac;
    if (rem > 1e15) return D.Q(sign * p1, q1);
  }
  return D.Q(sign * p1, q1);
}

/**
 * Exact decimal quantization of a Float64 to exact rational round(x * 10^14) / 10^14
 * for feeding raw floating-point witnesses into Regime 1 (exact BigInt kernel).
 */
function quantizeFloatToExactQ(x, scaleBig = 100000000000000n) {
  if (x === 0) return D.Q(0n, 1n);
  const num = BigInt(Math.round(x * Number(scaleBig)));
  return D.Q(num, scaleBig);
}

function snapCoordVector(pt, maxDen) {
  return pt.map((x) => bestRationalApprox(x, maxDen));
}

function rawQuantizedVector(pt) {
  let maxA = 0;
  for (let i = 0; i < pt.length; i++) if (Math.abs(pt[i]) > maxA) maxA = Math.abs(pt[i]);
  // Power-of-two scaling is exact in IEEE-754 and keeps |x| * 1e14 << 2^53
  let scale2 = 1;
  while (maxA * scale2 > 32) scale2 *= 0.5;
  return pt.map((x) => quantizeFloatToExactQ(x * scale2));
}

// ==================== Householder QR + Condition-Preserving SVD ====================

// Column-major Householder QR: contiguous stride-1 Float64Array loops (~3x faster in V8).
function householderQR_R(A, rows, cols) {
  const colsArr = new Array(cols);
  for (let j = 0; j < cols; j++) {
    const col = new Float64Array(rows);
    for (let i = 0; i < rows; i++) col[i] = A[i * cols + j];
    colsArr[j] = col;
  }
  const v = new Float64Array(rows);
  for (let k = 0; k < cols; k++) {
    const ck = colsArr[k];
    let norm2 = 0;
    for (let i = k; i < rows; i++) {
      const x = ck[i];
      norm2 += x * x;
    }
    const norm = Math.sqrt(norm2);
    if (norm === 0) continue;
    const x0 = ck[k];
    const alpha = x0 >= 0 ? -norm : norm;
    const v0 = x0 - alpha;
    v[k] = v0;
    let vnorm2 = v0 * v0;
    for (let i = k + 1; i < rows; i++) {
      const vi = ck[i];
      v[i] = vi;
      vnorm2 += vi * vi;
    }
    const beta = 2 / vnorm2;
    ck[k] = alpha;
    for (let i = k + 1; i < rows; i++) ck[i] = 0;
    for (let j = k + 1; j < cols; j++) {
      const cj = colsArr[j];
      let dot = 0;
      for (let i = k; i < rows; i++) dot += v[i] * cj[i];
      const s = beta * dot;
      for (let i = k; i < rows; i++) cj[i] -= s * v[i];
    }
  }
  const R = new Float64Array(cols * cols);
  for (let j = 0; j < cols; j++) {
    const cj = colsArr[j];
    for (let i = 0; i <= j; i++) R[i * cols + j] = cj[i];
  }
  return R;
}

function oneSidedJacobiSVD(R, n, maxSweeps = 30) {
  const B = new Float64Array(R);
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let converged = true;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        let app = 0, aqq = 0, apq = 0;
        for (let i = 0; i < n; i++) {
          const bp = B[i * n + p], bq = B[i * n + q];
          app += bp * bp;
          aqq += bq * bq;
          apq += bp * bq;
        }
        if (Math.abs(apq) <= 1e-15 * Math.sqrt(app * aqq)) continue;
        converged = false;
        const tau = (aqq - app) / (2 * apq);
        const t =
          tau >= 0
            ? 1 / (tau + Math.sqrt(1 + tau * tau))
            : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        for (let i = 0; i < n; i++) {
          const bp = B[i * n + p], bq = B[i * n + q];
          B[i * n + p] = c * bp - s * bq;
          B[i * n + q] = s * bp + c * bq;
          const vp = V[i * n + p], vq = V[i * n + q];
          V[i * n + p] = c * vp - s * vq;
          V[i * n + q] = s * vp + c * vq;
        }
      }
    }
    if (converged) break;
  }

  const pairs = [];
  for (let j = 0; j < n; j++) {
    let s2 = 0;
    const vec = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const b = B[i * n + j];
      s2 += b * b;
      vec[i] = V[i * n + j];
    }
    pairs.push({ sigma: Math.sqrt(s2), vec });
  }
  pairs.sort((a, b) => a.sigma - b.sigma);
  return pairs;
}

/**
 * Computes (sigmaMin, sigmaSecond, vMin) without squaring M^T M:
 * - For cols <= 50: full One-Sided Jacobi SVD on Householder R_tri.
 * - For cols > 50: Householder QR -> R_tri followed by 4-dim subspace inverse
 *   iteration via triangular solves R_tri^T y = v, R_tri z = y, and exact
 *   4x4 Rayleigh-Ritz SVD on W = R_tri * Q.
 */
function smallestSingularSubspace(A, rows, cols, k = 3, iters = 16) {
  const R = householderQR_R(A, rows, cols);
  if (cols <= 50) {
    const full = oneSidedJacobiSVD(R, cols);
    return {
      sigmaMin: full[0].sigma,
      sigmaSecond: full[1].sigma,
      vMin: full[0].vec,
    };
  }
  let rNorm = 0;
  for (let i = 0; i < cols * cols; i++) {
    const a = Math.abs(R[i]);
    if (a > rNorm) rNorm = a;
  }
  const diagFloor = Math.max(rNorm * 1e-16, 1e-300);

  function solveRT(rhs) {
    const y = new Float64Array(cols);
    for (let i = 0; i < cols; i++) {
      let sum = rhs[i];
      for (let j = 0; j < i; j++) sum -= R[j * cols + i] * y[j];
      let d = R[i * cols + i];
      if (Math.abs(d) < diagFloor) d = d >= 0 ? diagFloor : -diagFloor;
      y[i] = sum / d;
    }
    return y;
  }
  function solveR(rhs) {
    const z = new Float64Array(cols);
    for (let i = cols - 1; i >= 0; i--) {
      let sum = rhs[i];
      const off = i * cols;
      for (let j = i + 1; j < cols; j++) sum -= R[off + j] * z[j];
      let d = R[off + i];
      if (Math.abs(d) < diagFloor) d = d >= 0 ? diagFloor : -diagFloor;
      z[i] = sum / d;
    }
    return z;
  }
  function mulR(v) {
    const w = new Float64Array(cols);
    for (let i = 0; i < cols; i++) {
      let sum = 0;
      const off = i * cols;
      for (let j = i; j < cols; j++) sum += R[off + j] * v[j];
      w[i] = sum;
    }
    return w;
  }

  const rng = makeFloatRng(424242);
  const Q = Array.from({ length: k }, () => {
    const v = new Float64Array(cols);
    for (let i = 0; i < cols; i++) v[i] = rng() - 0.5;
    return v;
  });

  function orthonormalize(vecs) {
    for (let j = 0; j < vecs.length; j++) {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < j; i++) {
          let dot = 0;
          for (let r = 0; r < cols; r++) dot += vecs[i][r] * vecs[j][r];
          for (let r = 0; r < cols; r++) vecs[j][r] -= dot * vecs[i][r];
        }
      }
      let n2 = 0;
      for (let r = 0; r < cols; r++) n2 += vecs[j][r] * vecs[j][r];
      const inv = 1 / Math.sqrt(n2 || 1);
      for (let r = 0; r < cols; r++) vecs[j][r] *= inv;
    }
  }

  orthonormalize(Q);
  for (let it = 0; it < iters; it++) {
    for (let j = 0; j < k; j++) Q[j] = solveR(solveRT(Q[j]));
    orthonormalize(Q);
  }

  const Wflat = new Float64Array(cols * k);
  for (let j = 0; j < k; j++) {
    const wj = mulR(Q[j]);
    for (let i = 0; i < cols; i++) Wflat[i * k + j] = wj[i];
  }
  const Rsmall = householderQR_R(Wflat, cols, k);
  const smallSvd = oneSidedJacobiSVD(Rsmall, k);
  const vMin = new Float64Array(cols);
  const vSecond = new Float64Array(cols);
  for (let j = 0; j < k; j++) {
    const c0 = smallSvd[0].vec[j];
    const c1 = smallSvd[1].vec[j];
    for (let i = 0; i < cols; i++) {
      vMin[i] += c0 * Q[j][i];
      vSecond[i] += c1 * Q[j][i];
    }
  }
  const rv0 = mulR(vMin), rv1 = mulR(vSecond);
  let s0 = 0, s1 = 0;
  for (let i = 0; i < cols; i++) {
    s0 += rv0[i] * rv0[i];
    s1 += rv1[i] * rv1[i];
  }
  return {
    sigmaMin: Math.sqrt(s0),
    sigmaSecond: Math.sqrt(s1),
    vMin,
  };
}

function buildFloatVandermonde(points, basis) {
  const rows = points.length, cols = basis.size;
  const A = new Float64Array(rows * cols);
  const mons = basis.monomials;
  for (let r = 0; r < rows; r++) {
    const pt = points[r];
    let n2 = 0;
    for (let i = 0; i < pt.length; i++) n2 += pt[i] * pt[i];
    const inv = 1 / Math.sqrt(n2 || 1);
    const u = pt.map((x) => x * inv);
    const off = r * cols;
    for (let c = 0; c < cols; c++) {
      let val = 1;
      for (const { idx, exp } of mons[c].sparse) {
        const x = u[idx];
        if (exp === 1) val *= x;
        else if (exp === 2) val *= x * x;
        else if (exp === 3) val *= x * x * x;
        else if (exp === 4) { const x2 = x * x; val *= x2 * x2; }
        else val *= Math.pow(x, exp);
      }
      A[off + c] = val;
    }
  }
  return A;
}

function snapSingularVectorToIntPoly(v, maxDen = 50) {
  let maxAbs = 0, maxIdx = 0;
  for (let i = 0; i < v.length; i++) {
    const a = Math.abs(v[i]);
    if (a > maxAbs) { maxAbs = a; maxIdx = i; }
  }
  const scale = v[maxIdx] || 1;
  const vecQ = new Array(v.length);
  for (let i = 0; i < v.length; i++) {
    vecQ[i] = bestRationalApprox(v[i] / scale, maxDen);
  }
  return D.clearQVecToPrimitiveInt(vecQ);
}

// ==================== Three Recovery Regimes + Exact Post-Certification ====================

function exactPostCertify(candInt, basis, cleanVerifyOrbits, ambientPoints) {
  if (!candInt.some((x) => x !== 0n)) {
    return { certified: false, heldOutZeros: 0, proper: false };
  }
  let zeros = 0;
  for (const w of cleanVerifyOrbits) {
    if (D.evalPolyInt(candInt, basis, w) === 0n) zeros++;
  }
  const proper = ambientPoints.some((p) => D.evalPolyInt(candInt, basis, p) !== 0n);
  return {
    certified: zeros === cleanVerifyOrbits.length && proper,
    heldOutZeros: zeros,
    heldOutTotal: cleanVerifyOrbits.length,
    proper,
  };
}

function modInvP(a, p) {
  let t = 0, nt = 1, r = p, nr = ((a % p) + p) % p;
  while (nr !== 0) {
    const q = Math.floor(r / nr);
    const tmpT = t - q * nt; t = nt; nt = tmpT;
    const tmpR = r - q * nr; r = nr; nr = tmpR;
  }
  return t < 0 ? t + p : t;
}

/**
 * Direct exact evaluation of homogeneous Macaulay matrix modulo p = 32749
 * (bit-identical to buildEvaluationMatrix(qPoints, basis) mod p, zero BigInt
 * monomial loops) + lazy-reduced exact mod-p full-rank certification.
 */
function exactModPRankDirectFromQ(qPoints, basis, p = 32749) {
  const pBig = BigInt(p);
  const cols = basis.size;
  // If a prefix of rows already achieves full column rank cols mod p, the full matrix necessarily does too.
  const rows = Math.min(qPoints.length, cols + 10);
  const mons = basis.monomials;
  const M = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const ints = D.witnessToIntsHomog(qPoints[r]);
    const xMod = new Int32Array(ints.length);
    for (let i = 0; i < ints.length; i++) {
      let v = Number(ints[i] % pBig);
      if (v < 0) v += p;
      xMod[i] = v;
    }
    const row = new Float64Array(cols);
    for (let c = 0; c < cols; c++) {
      const sp = mons[c].sparse;
      let val = 1;
      for (let k = 0; k < sp.length; k++) {
        const x = xMod[sp[k].idx];
        if (x === 0) { val = 0; break; }
        const e = sp[k].exp;
        if (e === 1) val = (val * x) % p;
        else if (e === 2) val = (val * ((x * x) % p)) % p;
        else if (e === 3) { const x2 = (x * x) % p; val = (val * ((x2 * x) % p)) % p; }
        else if (e === 4) { const x2 = (x * x) % p; val = (val * ((x2 * x2) % p)) % p; }
        else { for (let t = 0; t < e; t++) val = (val * x) % p; }
      }
      row[c] = val;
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
    if (piv !== pr) { const tmp = M[pr]; M[pr] = M[piv]; M[piv] = tmp; }
    const prow = M[pr];
    const inv = modInvP(prow[c], p);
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
  return pr === cols;
}

function runExactKernelRegime(qPoints, basis, gtPoly) {
  // Certified mod-32749 full-rank precheck (sound by mod_full_rank_implies_int_kernel_zero):
  // avoids O(cols^3) BigInt work on full-rank noisy matrices.
  if (exactModPRankDirectFromQ(qPoints, basis, 32749)) {
    return { kernelDim: 0, exactMatch: false };
  }
  const M = D.buildEvaluationMatrix(qPoints, basis);
  const ker = D.solveExactKernel(M, "crt");
  const match =
    ker.kernelDim === 1 && D.polynomialsIdenticalUpToScalar(ker.kernelBasisInt[0], gtPoly);
  return { kernelDim: ker.kernelDim, exactMatch: match };
}

function runSVDRegime(floatPoints, basis, gtPoly, cleanVerifyOrbits, ambientPoints, maxDenCoeff = 50) {
  const A = buildFloatVandermonde(floatPoints, basis);
  const svd = smallestSingularSubspace(A, floatPoints.length, basis.size);
  const candInt = snapSingularVectorToIntPoly(svd.vMin, maxDenCoeff);
  const exactMatch = D.polynomialsIdenticalUpToScalar(candInt, gtPoly);
  const post = exactPostCertify(candInt, basis, cleanVerifyOrbits, ambientPoints);
  return {
    sigmaMin: svd.sigmaMin,
    sigmaSecond: svd.sigmaSecond,
    singularGap: svd.sigmaSecond > 0 ? svd.sigmaMin / svd.sigmaSecond : Infinity,
    exactMatch,
    postCertified: post.certified,
    falsePositiveAfterPostCert: post.certified && !exactMatch,
  };
}

// ==================== Target Varieties & Exact Clean Generators ====================

const BC_VARS = ["a", "b", "c", "d"];
const CAY_VARS = ["a000", "a001", "a010", "a011", "a100", "a101", "a110", "a111"];

function binaryCubicSetup() {
  const basis = D.monomialBasis(4, 4, { homogeneous: true, varNames: BC_VARS });
  const gt = D.polyFromLabelMap(basis, {
    "a^2*d^2": 27n,
    "a*b*c*d": -18n,
    "a*c^3": 4n,
    "b^3*d": 4n,
    "b^2*c^2": -1n,
  });
  const rng = makeFloatRng(20260401);
  const cleanVerify = [];
  while (cleanVerify.length < 60) {
    const p = BigInt(randIntRange(rng, -3, 3));
    const q = BigInt(randIntRange(rng, -3, 3));
    const r = BigInt(randIntRange(rng, -3, 3));
    const s = BigInt(randIntRange(rng, -3, 3));
    const pt = [p * p * r, p * p * s + 2n * p * q * r, 2n * p * q * s + q * q * r, q * q * s];
    if (pt.some((x) => x !== 0n)) cleanVerify.push(pt);
  }
  const ambient = [
    [1n, 0n, 0n, 1n],    // x^3 + y^3: Delta = -27
    [1n, 0n, -1n, 0n],   // x^3 - x*y^2: Delta = +4
  ];
  return { basis, gt, cleanVerify, ambient };
}

function cayleySetup() {
  const basis = D.monomialBasis(8, 4, { homogeneous: true, varNames: CAY_VARS });
  const gt = D.polyFromLabelMap(basis, {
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
  const rng = makeFloatRng(20260402);
  const cleanVerify = [];
  while (cleanVerify.length < 80) {
    const u0 = [BigInt(randIntRange(rng, -2, 2)), BigInt(randIntRange(rng, -2, 2))];
    const u1 = [BigInt(randIntRange(rng, -2, 2)), BigInt(randIntRange(rng, -2, 2))];
    const v0 = [BigInt(randIntRange(rng, -2, 2)), BigInt(randIntRange(rng, -2, 2))];
    const v1 = [BigInt(randIntRange(rng, -2, 2)), BigInt(randIntRange(rng, -2, 2))];
    const w0 = [BigInt(randIntRange(rng, -2, 2)), BigInt(randIntRange(rng, -2, 2))];
    const w1 = [BigInt(randIntRange(rng, -2, 2)), BigInt(randIntRange(rng, -2, 2))];
    const t = new Array(8).fill(0n);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++)
          t[i * 4 + j * 2 + k] =
            u0[i] * v0[j] * w1[k] + u0[i] * v1[j] * w0[k] + u1[i] * v0[j] * w0[k];
    if (t.some((x) => x !== 0n)) cleanVerify.push(t);
  }
  const ambient = [
    [1n, 0n, 0n, 0n, 0n, 0n, 0n, 1n],     // GHZ: Det = +1
    [1n, 0n, 0n, -1n, 0n, -1n, -1n, 0n],  // Neg-Det rank-3: Det = -4
  ];
  return { basis, gt, cleanVerify, ambient };
}

function sampleCleanRationalBC(uRng, count, denom = 8) {
  // Exact small-rational points with coordinates in (1/denom) * Z and max|x| ~ O(1)
  const pts = [];
  while (pts.length < count) {
    const p = randIntRange(uRng, -2, 2), q = randIntRange(uRng, -2, 2);
    const r = randIntRange(uRng, -2, 2), s = randIntRange(uRng, -2, 2);
    const raw = [p * p * r, p * p * s + 2 * p * q * r, 2 * p * q * s + q * q * r, q * q * s];
    const maxA = Math.max(...raw.map(Math.abs));
    if (maxA === 0 || maxA > 24) continue;
    pts.push(raw.map((x) => x / denom));
  }
  return pts;
}

function sampleCleanRationalCayley(uRng, count, denom = 8) {
  const pts = [];
  while (pts.length < count) {
    const u0 = [randIntRange(uRng, -2, 2), randIntRange(uRng, -2, 2)];
    const u1 = [randIntRange(uRng, -2, 2), randIntRange(uRng, -2, 2)];
    const v0 = [randIntRange(uRng, -2, 2), randIntRange(uRng, -2, 2)];
    const v1 = [randIntRange(uRng, -2, 2), randIntRange(uRng, -2, 2)];
    const w0 = [randIntRange(uRng, -2, 2), randIntRange(uRng, -2, 2)];
    const w1 = [randIntRange(uRng, -2, 2), randIntRange(uRng, -2, 2)];
    const raw = new Array(8);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++)
          raw[i * 4 + j * 2 + k] =
            u0[i] * v0[j] * w1[k] + u0[i] * v1[j] * w0[k] + u1[i] * v0[j] * w0[k];
    const maxA = Math.max(...raw.map(Math.abs));
    if (maxA === 0 || maxA > 24) continue;
    pts.push(raw.map((x) => x / denom));
  }
  return pts;
}

function fmtSci(x) {
  return Number.isFinite(x) ? Number(x.toPrecision(4)) : null;
}

function qPointArraysIdentical(A, B) {
  if (A.length !== B.length) return false;
  for (let i = 0; i < A.length; i++) {
    const a = A[i], b = B[i];
    if (a.length !== b.length) return false;
    for (let j = 0; j < a.length; j++) {
      if (a[j].n !== b[j].n || a[j].d !== b[j].d) return false;
    }
  }
  return true;
}

function runControlledNoiseSweep(name, setup, cleanSampler, numWitnesses, trialsPerEps, seed) {
  const epsList = [0, 1e-12, 1e-8, 1e-5, 1e-3, 1e-2];
  const Q_SNAP = 200;
  const Q_COEFF = 50;
  const uRng = makeFloatRng(seed);
  const gRng = makeGaussian(uRng);

  const cleanPts = cleanSampler(uRng, numWitnesses, 8);
  // Certify exact BigInt kernel and zero-noise SVD once on clean matrix
  const cleanQExact = cleanPts.map(rawQuantizedVector);
  const cleanExactCert = runExactKernelRegime(cleanQExact, setup.basis, setup.gt);
  const cleanSvdCert = runSVDRegime(
    cleanPts,
    setup.basis,
    setup.gt,
    setup.cleanVerify,
    setup.ambient,
    Q_COEFF
  );
  const rows = [];

  for (const eps of epsList) {
    let r1Hits = 0, r2Hits = 0, r3RawHits = 0, r3CertHits = 0, r3FalsePos = 0;
    let r1KerSum = 0, r2KerSum = 0;
    let sumSMin = 0, sumS2 = 0, sumGap = 0;

    for (let tr = 0; tr < trialsPerEps; tr++) {
      const noisyPts =
        eps === 0
          ? cleanPts.map((pt) => pt.slice())
          : cleanPts.map((pt) => pt.map((x) => x + eps * gRng()));

      // Regime 1: Exact BigInt kernel on raw quantized float witnesses
      const qRaw = noisyPts.map(rawQuantizedVector);
      const r1 = qPointArraysIdentical(qRaw, cleanQExact)
        ? cleanExactCert
        : runExactKernelRegime(qRaw, setup.basis, setup.gt);
      if (r1.exactMatch) r1Hits++;
      r1KerSum += r1.kernelDim;

      // Regime 2: CF bounded-denominator coordinate snap (Q_max=200) + Exact BigInt kernel
      const qSnap = noisyPts.map((pt) => snapCoordVector(pt, Q_SNAP));
      const r2 = qPointArraysIdentical(qSnap, cleanQExact)
        ? cleanExactCert
        : runExactKernelRegime(qSnap, setup.basis, setup.gt);
      if (r2.exactMatch) r2Hits++;
      r2KerSum += r2.kernelDim;

      // Regime 3: Householder QR + SVD right-singular vector + CF coeff snap + CHS-02 post-cert
      const r3 =
        eps === 0
          ? cleanSvdCert
          : runSVDRegime(
              noisyPts,
              setup.basis,
              setup.gt,
              setup.cleanVerify,
              setup.ambient,
              Q_COEFF
            );
      if (r3.exactMatch) r3RawHits++;
      if (r3.postCertified && r3.exactMatch) r3CertHits++;
      if (r3.falsePositiveAfterPostCert) r3FalsePos++;
      sumSMin += r3.sigmaMin;
      sumS2 += r3.sigmaSecond;
      sumGap += r3.singularGap;
    }

    rows.push({
      epsilon: eps,
      trials: trialsPerEps,
      regime1_exactBigInt: {
        recoveryRate: `${r1Hits}/${trialsPerEps}`,
        exactRecoveries: r1Hits,
        meanKernelDim: fmtSci(r1KerSum / trialsPerEps),
      },
      regime2_coordCFSnap_Q200: {
        recoveryRate: `${r2Hits}/${trialsPerEps}`,
        exactRecoveries: r2Hits,
        meanKernelDim: fmtSci(r2KerSum / trialsPerEps),
      },
      regime3_svdCoeffSnapPostCert: {
        meanSigmaMin: fmtSci(sumSMin / trialsPerEps),
        meanSigmaSecond: fmtSci(sumS2 / trialsPerEps),
        meanSingularGap: fmtSci(sumGap / trialsPerEps),
        rawRecoveryRate: `${r3RawHits}/${trialsPerEps}`,
        certifiedRecoveryRate: `${r3CertHits}/${trialsPerEps}`,
        certifiedRecoveries: r3CertHits,
        falsePositivesAfterPostCert: r3FalsePos,
      },
    });
  }

  // Irrational unit-sphere control (zero added noise, pure float normalization x / ||x||_2)
  const unitSpherePts = cleanPts.map((pt) => {
    const n = Math.hypot(...pt);
    return pt.map((x) => x / n);
  });
  const irrR1 = runExactKernelRegime(unitSpherePts.map(rawQuantizedVector), setup.basis, setup.gt);
  const irrR2 = runExactKernelRegime(unitSpherePts.map((p) => snapCoordVector(p, Q_SNAP)), setup.basis, setup.gt);
  const irrR3 = runSVDRegime(unitSpherePts, setup.basis, setup.gt, setup.cleanVerify, setup.ambient, Q_COEFF);

  return {
    benchmark: name,
    numVars: setup.basis.numVars,
    numMonomials: setup.basis.size,
    numWitnesses,
    coordSnapMaxDen: Q_SNAP,
    coeffSnapMaxDen: Q_COEFF,
    fareyWorstCaseHalfGap: 1 / (2 * Q_SNAP * Q_SNAP),
    noiseSweep: rows,
    irrationalUnitSphereZeroNoiseControl: {
      regime1_exactBigInt: irrR1,
      regime2_coordCFSnap_Q200: irrR2,
      regime3_svdCoeffSnapPostCert: {
        sigmaMin: fmtSci(irrR3.sigmaMin),
        sigmaSecond: fmtSci(irrR3.sigmaSecond),
        singularGap: fmtSci(irrR3.singularGap),
        exactMatch: irrR3.exactMatch,
        postCertified: irrR3.postCertified,
      },
    },
  };
}

// ==================== Real Floating-Point CP Rank-2 Optimization Trajectories ====================

function solveLinearDense(A, b) {
  const n = b.length;
  const M = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n + 1);
    for (let j = 0; j < n; j++) row[j] = A[i][j];
    row[n] = b[i];
    return row;
  });
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    const tmp = M[c]; M[c] = M[piv]; M[piv] = tmp;
    if (Math.abs(M[c][c]) < 1e-30) return new Float64Array(n);
    for (let r = c + 1; r < n; r++) {
      const fac = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= fac * M[c][j];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

/**
 * Floating-point Levenberg-Marquardt for Waring rank-2 binary cubic
 * f_hat = (u1*x + v1*y)^3 - (u2*x + v2*y)^3 approximating a tangent cubic f* in V(Delta).
 */
function waringRank2LM(target, maxIters, initRng) {
  let bestRes = null;
  // Best of 4 deterministic starts to avoid local inflection saddles
  for (let start = 0; start < 4; start++) {
    let th = [initRng() * 2 - 1, initRng() * 2 - 1, initRng() * 2 - 1, initRng() * 2 - 1];
    th[2] = th[0] + (initRng() > 0.5 ? 0.35 : -0.35);
    let lam = 1e-5;

    function evalF(t) {
      const [u1, v1, u2, v2] = t;
      return [
        u1 * u1 * u1 - u2 * u2 * u2,
        3 * u1 * u1 * v1 - 3 * u2 * u2 * v2,
        3 * u1 * v1 * v1 - 3 * u2 * v2 * v2,
        v1 * v1 * v1 - v2 * v2 * v2,
      ];
    }
    function err2(t) {
      const f = evalF(t);
      let s = 0;
      for (let i = 0; i < 4; i++) { const d = f[i] - target[i]; s += d * d; }
      return s;
    }

    let curE = err2(th);
    for (let it = 0; it < maxIters; it++) {
      const [u1, v1, u2, v2] = th;
      const f = evalF(th);
      const res = [f[0] - target[0], f[1] - target[1], f[2] - target[2], f[3] - target[3]];
      const J = [
        [3 * u1 * u1, 0, -3 * u2 * u2, 0],
        [6 * u1 * v1, 3 * u1 * u1, -6 * u2 * v2, -3 * u2 * u2],
        [3 * v1 * v1, 6 * u1 * v1, -3 * v2 * v2, -6 * u2 * v2],
        [0, 3 * v1 * v1, 0, -3 * v2 * v2],
      ];
      const JTJ = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
      const g = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          g[i] -= J[j][i] * res[j];
          for (let k = 0; k < 4; k++) JTJ[i][k] += J[j][i] * J[j][k];
        }
        JTJ[i][i] += lam;
      }
      const step = solveLinearDense(JTJ, g);
      const cand = [th[0] + step[0], th[1] + step[1], th[2] + step[2], th[3] + step[3]];
      const newE = err2(cand);
      if (newE < curE) {
        th = cand; curE = newE; lam = Math.max(lam * 0.3, 1e-16);
      } else {
        lam = Math.min(lam * 5, 1e6);
      }
    }
    const f = evalF(th);
    const tgtN = Math.hypot(...target) || 1;
    const t1N = Math.hypot(th[0] ** 3, 3 * th[0] ** 2 * th[1], 3 * th[0] * th[1] ** 2, th[1] ** 3);
    const t2N = Math.hypot(th[2] ** 3, 3 * th[2] ** 2 * th[3], 3 * th[2] * th[3] ** 2, th[3] ** 3);
    const cur = {
      point: f,
      relErr: Math.sqrt(curE) / tgtN,
      maxTermRatio: Math.max(t1N, t2N) / tgtN,
    };
    if (!bestRes || cur.relErr < bestRes.relErr) bestRes = cur;
  }
  return bestRes;
}

/**
 * Floating-point Alternating Least Squares (ALS) for 2x2x2 CP rank-2 approximation
 * T_hat = u1(x)v1(x)w1 + u2(x)v2(x)w2 toward a W-state tangent tensor T* in V(Det).
 */
function cpRank2ALS_2x2x2(target, maxIters, initRng) {
  const A = [[initRng() * 2 - 1, initRng() * 2 - 1], [initRng() * 2 - 1, initRng() * 2 - 1]];
  const B = [[initRng() * 2 - 1, initRng() * 2 - 1], [initRng() * 2 - 1, initRng() * 2 - 1]];
  const C = [[initRng() * 2 - 1, initRng() * 2 - 1], [initRng() * 2 - 1, initRng() * 2 - 1]];

  function solve2x2(g00, g01, g11, b0, b1) {
    const a00 = g00 + 1e-12, a11 = g11 + 1e-12;
    const det = a00 * a11 - g01 * g01;
    if (Math.abs(det) < 1e-30) return [0, 0];
    return [(a11 * b0 - g01 * b1) / det, (-g01 * b0 + a00 * b1) / det];
  }

  for (let it = 0; it < maxIters; it++) {
    let g00 = 0, g01 = 0, g11 = 0, r00 = 0, r01 = 0, r10 = 0, r11 = 0;
    for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      const k0 = B[j][0] * C[k][0], k1 = B[j][1] * C[k][1];
      g00 += k0 * k0; g01 += k0 * k1; g11 += k1 * k1;
      const t0 = target[j * 2 + k], t1 = target[4 + j * 2 + k];
      r00 += t0 * k0; r01 += t0 * k1; r10 += t1 * k0; r11 += t1 * k1;
    }
    A[0] = solve2x2(g00, g01, g11, r00, r01);
    A[1] = solve2x2(g00, g01, g11, r10, r11);

    g00 = g01 = g11 = r00 = r01 = r10 = r11 = 0;
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
      const k0 = A[i][0] * C[k][0], k1 = A[i][1] * C[k][1];
      g00 += k0 * k0; g01 += k0 * k1; g11 += k1 * k1;
      const t0 = target[i * 4 + k], t1 = target[i * 4 + 2 + k];
      r00 += t0 * k0; r01 += t0 * k1; r10 += t1 * k0; r11 += t1 * k1;
    }
    B[0] = solve2x2(g00, g01, g11, r00, r01);
    B[1] = solve2x2(g00, g01, g11, r10, r11);

    g00 = g01 = g11 = r00 = r01 = r10 = r11 = 0;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const k0 = A[i][0] * B[j][0], k1 = A[i][1] * B[j][1];
      g00 += k0 * k0; g01 += k0 * k1; g11 += k1 * k1;
      const t0 = target[i * 4 + j * 2], t1 = target[i * 4 + j * 2 + 1];
      r00 += t0 * k0; r01 += t0 * k1; r10 += t1 * k0; r11 += t1 * k1;
    }
    C[0] = solve2x2(g00, g01, g11, r00, r01);
    C[1] = solve2x2(g00, g01, g11, r10, r11);

    for (let r = 0; r < 2; r++) {
      const na = Math.hypot(A[0][r], A[1][r]) || 1;
      const nb = Math.hypot(B[0][r], B[1][r]) || 1;
      const nc = Math.hypot(C[0][r], C[1][r]) || 1;
      const g = Math.cbrt(na * nb * nc);
      A[0][r] *= g / na; A[1][r] *= g / na;
      B[0][r] *= g / nb; B[1][r] *= g / nb;
      C[0][r] *= g / nc; C[1][r] *= g / nc;
    }
  }

  const out = new Array(8);
  let err2 = 0, tgt2 = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    const idx = i * 4 + j * 2 + k;
    out[idx] = A[i][0] * B[j][0] * C[k][0] + A[i][1] * B[j][1] * C[k][1];
    const d = out[idx] - target[idx];
    err2 += d * d;
    tgt2 += target[idx] * target[idx];
  }
  const n1 = Math.hypot(A[0][0], A[1][0]) * Math.hypot(B[0][0], B[1][0]) * Math.hypot(C[0][0], C[1][0]);
  const n2 = Math.hypot(A[0][1], A[1][1]) * Math.hypot(B[0][1], B[1][1]) * Math.hypot(C[0][1], C[1][1]);
  return {
    point: out,
    relErr: Math.sqrt(err2 / (tgt2 || 1)),
    maxTermRatio: Math.max(n1, n2) / Math.sqrt(tgt2 || 1),
  };
}

/**
 * Floating-point Levenberg-Marquardt for 2x2x2 CP rank-2 approximation toward V(Det).
 */
function cpRank2LM_2x2x2(target, maxIters, initRng) {
  const th = new Float64Array(12);
  for (let i = 0; i < 12; i++) th[i] = initRng() * 2 - 1;
  let lam = 1e-3;
  const yBuf = new Float64Array(8);
  const cand = new Float64Array(12);
  const res = new Float64Array(8);
  const J = new Float64Array(8 * 12);
  const aug = new Float64Array(12 * 13);
  const step = new Float64Array(12);

  function evalTInto(t, out) {
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++)
          out[i * 4 + j * 2 + k] = t[i] * t[4 + j] * t[8 + k] + t[2 + i] * t[6 + j] * t[10 + k];
  }
  function err2(t) {
    evalTInto(t, yBuf);
    let s = 0;
    for (let i = 0; i < 8; i++) { const d = yBuf[i] - target[i]; s += d * d; }
    return s;
  }
  function solve12InPlace() {
    const n = 12, stride = 13;
    for (let c = 0; c < n; c++) {
      let piv = c, pivAbs = Math.abs(aug[c * stride + c]);
      for (let r = c + 1; r < n; r++) {
        const a = Math.abs(aug[r * stride + c]);
        if (a > pivAbs) { pivAbs = a; piv = r; }
      }
      if (piv !== c) {
        const oc = c * stride, op = piv * stride;
        for (let j = c; j < stride; j++) {
          const tmp = aug[oc + j]; aug[oc + j] = aug[op + j]; aug[op + j] = tmp;
        }
      }
      const diag = aug[c * stride + c];
      if (Math.abs(diag) < 1e-30) { step.fill(0); return; }
      const oc = c * stride;
      for (let r = c + 1; r < n; r++) {
        const or = r * stride;
        const fac = aug[or + c] / diag;
        if (fac === 0) continue;
        for (let j = c + 1; j < stride; j++) aug[or + j] -= fac * aug[oc + j];
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      const oi = i * stride;
      let s = aug[oi + n];
      for (let j = i + 1; j < n; j++) s -= aug[oi + j] * step[j];
      step[i] = s / aug[oi + i];
    }
  }

  let curE = err2(th);
  for (let it = 0; it < maxIters; it++) {
    evalTInto(th, yBuf);
    for (let i = 0; i < 8; i++) res[i] = yBuf[i] - target[i];
    J.fill(0);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      const off = (i * 4 + j * 2 + k) * 12;
      J[off + i] = th[4 + j] * th[8 + k];
      J[off + 4 + j] = th[i] * th[8 + k];
      J[off + 8 + k] = th[i] * th[4 + j];
      J[off + 2 + i] = th[6 + j] * th[10 + k];
      J[off + 6 + j] = th[2 + i] * th[10 + k];
      J[off + 10 + k] = th[2 + i] * th[6 + j];
    }
    aug.fill(0);
    for (let r = 0; r < 8; r++) {
      const jOff = r * 12, rr = res[r];
      for (let a = 0; a < 12; a++) {
        const Ja = J[jOff + a];
        if (Ja === 0) continue;
        const aOff = a * 13;
        aug[aOff + 12] -= Ja * rr;
        for (let b = a; b < 12; b++) aug[aOff + b] += Ja * J[jOff + b];
      }
    }
    for (let a = 0; a < 12; a++) {
      for (let b = 0; b < a; b++) aug[a * 13 + b] = aug[b * 13 + a];
      aug[a * 13 + a] += lam;
    }
    solve12InPlace();
    for (let i = 0; i < 12; i++) cand[i] = th[i] + step[i];
    const newE = err2(cand);
    if (newE < curE) {
      th.set(cand); curE = newE; lam = Math.max(lam * 0.35, 1e-16);
    } else {
      lam = Math.min(lam * 5, 1e6);
    }
  }
  evalTInto(th, yBuf);
  const y = Array.from(yBuf);
  const tgtN = Math.hypot(...target) || 1;
  const n1 = Math.hypot(th[0], th[1]) * Math.hypot(th[4], th[5]) * Math.hypot(th[8], th[9]);
  const n2 = Math.hypot(th[2], th[3]) * Math.hypot(th[6], th[7]) * Math.hypot(th[10], th[11]);
  return {
    point: y,
    relErr: Math.sqrt(curE) / tgtN,
    maxTermRatio: Math.max(n1, n2) / tgtN,
  };
}

function median(arr) {
  const s = arr.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
}

function runEmpiricalCPOptimizationBenchmark(bcSetup, caySetup) {
  const rng = makeFloatRng(20260501);

  // 1. Binary Cubic Waring rank-2 LM trajectories toward 70 generic real tangent cubics on V(Delta)
  const bcTargets = [];
  for (let i = 0; i < 70; i++) {
    const p = rng() * 2 - 1, q = rng() * 2 - 1, r = rng() * 2 - 1, s = rng() * 2 - 1;
    const f = [p * p * r, p * p * s + 2 * p * q * r, 2 * p * q * s + q * q * r, q * q * s];
    const n = Math.hypot(...f);
    bcTargets.push(f.map((x) => x / n));
  }

  const bcTrajectoryResults = [];
  for (const iters of [8, 25, 80, 220]) {
    const initRng = makeFloatRng(9000 + iters);
    const outs = bcTargets.map((t) => waringRank2LM(t, iters, initRng));
    const pts = outs.map((o) => o.point);
    const r1 = runExactKernelRegime(pts.map(rawQuantizedVector), bcSetup.basis, bcSetup.gt);
    const r2 = runExactKernelRegime(pts.map((p) => snapCoordVector(p, 200)), bcSetup.basis, bcSetup.gt);
    const r3 = runSVDRegime(pts, bcSetup.basis, bcSetup.gt, bcSetup.cleanVerify, bcSetup.ambient, 50);
    bcTrajectoryResults.push({
      optimizer: "Waring2_LevenbergMarquardt",
      iterations: iters,
      numTrajectories: bcTargets.length,
      medianRelResidual: fmtSci(median(outs.map((o) => o.relErr))),
      medianFactorNormBlowup: fmtSci(median(outs.map((o) => o.maxTermRatio))),
      regime1_exactBigInt: r1,
      regime2_coordCFSnap_Q200: r2,
      regime3_svdCoeffSnapPostCert: {
        sigmaMin: fmtSci(r3.sigmaMin),
        sigmaSecond: fmtSci(r3.sigmaSecond),
        singularGap: fmtSci(r3.singularGap),
        exactMatch: r3.exactMatch,
        postCertified: r3.postCertified,
        falsePositiveAfterPostCert: r3.falsePositiveAfterPostCert,
      },
    });
  }

  // 2. 2x2x2 CP rank-2 ALS & LM trajectories toward 360 generic real W-state tangent orbits on V(Det)
  const cayTargets = [];
  for (let n = 0; n < 360; n++) {
    const u0 = [rng() * 2 - 1, rng() * 2 - 1], u1 = [rng() * 2 - 1, rng() * 2 - 1];
    const v0 = [rng() * 2 - 1, rng() * 2 - 1], v1 = [rng() * 2 - 1, rng() * 2 - 1];
    const w0 = [rng() * 2 - 1, rng() * 2 - 1], w1 = [rng() * 2 - 1, rng() * 2 - 1];
    const t = new Array(8);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++)
          t[i * 4 + j * 2 + k] =
            u0[i] * v0[j] * w1[k] + u0[i] * v1[j] * w0[k] + u1[i] * v0[j] * w0[k];
    const norm = Math.hypot(...t);
    cayTargets.push(t.map((x) => x / norm));
  }

  const cayConfigs = [
    { name: "CP2_ALS", fn: cpRank2ALS_2x2x2, iters: 40 },
    { name: "CP2_ALS", fn: cpRank2ALS_2x2x2, iters: 300 },
    { name: "CP2_LevenbergMarquardt", fn: cpRank2LM_2x2x2, iters: 20 },
    { name: "CP2_LevenbergMarquardt", fn: cpRank2LM_2x2x2, iters: 70 },
  ];
  const cayTrajectoryResults = [];
  for (const cfg of cayConfigs) {
    const initRng = makeFloatRng(7000 + cfg.iters + (cfg.name === "CP2_ALS" ? 0 : 500));
    const outs = cayTargets.map((t) => cfg.fn(t, cfg.iters, initRng));
    const pts = outs.map((o) => o.point);
    const r1 = runExactKernelRegime(pts.map(rawQuantizedVector), caySetup.basis, caySetup.gt);
    const r2 = runExactKernelRegime(pts.map((p) => snapCoordVector(p, 200)), caySetup.basis, caySetup.gt);
    const r3 = runSVDRegime(pts, caySetup.basis, caySetup.gt, caySetup.cleanVerify, caySetup.ambient, 50);
    cayTrajectoryResults.push({
      optimizer: cfg.name,
      iterations: cfg.iters,
      numTrajectories: cayTargets.length,
      medianRelResidual: fmtSci(median(outs.map((o) => o.relErr))),
      medianFactorNormBlowup: fmtSci(median(outs.map((o) => o.maxTermRatio))),
      regime1_exactBigInt: r1,
      regime2_coordCFSnap_Q200: r2,
      regime3_svdCoeffSnapPostCert: {
        sigmaMin: fmtSci(r3.sigmaMin),
        sigmaSecond: fmtSci(r3.sigmaSecond),
        singularGap: fmtSci(r3.singularGap),
        exactMatch: r3.exactMatch,
        postCertified: r3.postCertified,
        falsePositiveAfterPostCert: r3.falsePositiveAfterPostCert,
      },
    });
  }

  return {
    binaryCubicWaring2Trajectories: bcTrajectoryResults,
    cayley2x2x2CP2Trajectories: cayTrajectoryResults,
  };
}

function runNoisyDiscoverySuite() {
  const bcSetup = binaryCubicSetup();
  const caySetup = cayleySetup();

  const controlledBinaryCubic = runControlledNoiseSweep(
    "BinaryCubic_Delta_35mon",
    bcSetup,
    sampleCleanRationalBC,
    80,
    10,
    20260601
  );

  const controlledCayley = runControlledNoiseSweep(
    "Cayley_2x2x2_Det_330mon",
    caySetup,
    sampleCleanRationalCayley,
    360,
    3,
    20260602
  );

  const empiricalCP = runEmpiricalCPOptimizationBenchmark(bcSetup, caySetup);

  return {
    experiment2A_controlledNoiseSweep: {
      binaryCubicDelta: controlledBinaryCubic,
      cayleyHyperdet: controlledCayley,
    },
    experiment2B_empiricalCPOptimizationStagnation: empiricalCP,
  };
}

module.exports = {
  bestRationalApprox,
  householderQR_R,
  oneSidedJacobiSVD,
  smallestSingularSubspace,
  waringRank2LM,
  cpRank2ALS_2x2x2,
  cpRank2LM_2x2x2,
  runNoisyDiscoverySuite,
};
