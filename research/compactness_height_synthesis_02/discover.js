"use strict";
/*
 * CHS-02: Exact Rational Vandermonde / Macaulay Nullspace Vanishing-Ideal
 * Discovery Engine.
 *
 * Zero external dependencies; pure arbitrary-precision BigInt arithmetic over
 * Q and Z (no floating-point arithmetic anywhere). Supports:
 *   1. Direct pure-BigInt exact rational RREF over Q.
 *   2. Certified pure-BigInt multi-prime CRT RREF + Wang rational
 *      reconstruction + exact BigInt nullspace certification (M * v === 0 over Z
 *      plus mod-p rank upper bound proving exact Q-kernel dimension).
 *   3. Automatic degree-escalating homogeneous/affine vanishing-ideal discovery.
 *   4. Active CEGIS witness refinement for undersampling false-locus rejection.
 */

// ==================== Exact BigInt / Rational Arithmetic ====================

function absBig(a) {
  return a < 0n ? -a : a;
}

function gcdBig(a, b) {
  a = absBig(a);
  b = absBig(b);
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

function lcmBig(a, b) {
  a = absBig(a);
  b = absBig(b);
  if (a === 0n || b === 0n) return 0n;
  return (a / gcdBig(a, b)) * b;
}

function isqrtBig(n) {
  if (n < 0n) throw new Error("Negative square root");
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  while (true) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

function Q(n, d = 1n) {
  n = BigInt(n);
  d = BigInt(d);
  if (d === 0n) throw new Error("Rational division by zero");
  if (n === 0n) return { n: 0n, d: 1n };
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBig(n, d);
  return { n: n / g, d: d / g };
}

const Q0 = Q(0n, 1n);
const Q1 = Q(1n, 1n);
const qAdd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
const qSub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
const qMul = (a, b) => Q(a.n * b.n, a.d * b.d);
const qDiv = (a, b) => {
  if (b.n === 0n) throw new Error("Rational division by zero");
  return Q(a.n * b.d, a.d * b.n);
};
const qNeg = (a) => ({ n: -a.n, d: a.d });
const qIsZero = (a) => a.n === 0n;
const qEq = (a, b) => a.n === b.n && a.d === b.d;
const qStr = (a) => (a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`);

function toQ(v) {
  if (typeof v === "bigint") return { n: v, d: 1n };
  if (typeof v === "number") return Q(BigInt(v), 1n);
  if (v && typeof v === "object" && "n" in v && "d" in v) return Q(v.n, v.d);
  throw new Error("Unsupported rational input");
}

function modPos(a, p) {
  const r = a % p;
  return r < 0n ? r + p : r;
}

function modInv(a, p) {
  let t = 0n;
  let nt = 1n;
  let r = p;
  let nr = modPos(a, p);
  while (nr !== 0n) {
    const q = r / nr;
    const tmpT = t - q * nt;
    t = nt;
    nt = tmpT;
    const tmpR = r - q * nr;
    r = nr;
    nr = tmpR;
  }
  if (r !== 1n) throw new Error("Element not invertible mod p");
  return t < 0n ? t + p : t;
}

function normalizePrimitiveIntVec(vec) {
  let g = 0n;
  for (let i = 0; i < vec.length; i++) {
    if (vec[i] !== 0n) {
      g = g === 0n ? absBig(vec[i]) : gcdBig(g, vec[i]);
      if (g === 1n) break;
    }
  }
  if (g === 0n) return vec.slice();
  let sign = 1n;
  for (let i = 0; i < vec.length; i++) {
    if (vec[i] !== 0n) {
      if (vec[i] < 0n) sign = -1n;
      break;
    }
  }
  const out = new Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = (vec[i] / g) * sign;
  return out;
}

function clearQVecToPrimitiveInt(vecQ) {
  let L = 1n;
  for (let i = 0; i < vecQ.length; i++) {
    if (vecQ[i].d !== 1n) L = lcmBig(L, vecQ[i].d);
  }
  const ints = new Array(vecQ.length);
  for (let i = 0; i < vecQ.length; i++) {
    ints[i] = vecQ[i].n * (L / vecQ[i].d);
  }
  return normalizePrimitiveIntVec(ints);
}

// ==================== Monomial Basis & Exact Evaluation ====================

function binomial(n, k) {
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let res = 1n;
  for (let i = 1; i <= k; i++) {
    res = (res * BigInt(n - k + i)) / BigInt(i);
  }
  return Number(res);
}

function monomialToString(exps, varNames) {
  const parts = [];
  for (let i = 0; i < exps.length; i++) {
    const e = exps[i];
    if (e === 0) continue;
    const name = varNames ? varNames[i] : `x${i}`;
    parts.push(e === 1 ? name : `${name}^${e}`);
  }
  return parts.length === 0 ? "1" : parts.join("*");
}

/**
 * Deterministic monomial basis for N variables.
 * If homogeneous=true: exact degree d (size C(N+d-1, d)).
 * If homogeneous=false: all degrees 0..d (size C(N+d, d)).
 */
function monomialBasis(numVars, degree, opts = {}) {
  const homogeneous = opts.homogeneous !== undefined ? opts.homogeneous : true;
  const varNames = opts.varNames || null;
  const mons = [];
  const exps = new Array(numVars).fill(0);

  function genDeg(idx, rem) {
    if (idx === numVars - 1) {
      exps[idx] = rem;
      const sparse = [];
      for (let i = 0; i < numVars; i++) {
        if (exps[i] > 0) sparse.push({ idx: i, exp: exps[i] });
      }
      const copy = exps.slice();
      mons.push({
        exps: copy,
        sparse,
        key: copy.join(","),
        label: monomialToString(copy, varNames),
      });
      return;
    }
    for (let e = rem; e >= 0; e--) {
      exps[idx] = e;
      genDeg(idx + 1, rem - e);
    }
  }

  if (homogeneous) {
    genDeg(0, degree);
  } else {
    for (let d = 0; d <= degree; d++) genDeg(0, d);
  }

  const keyToIndex = new Map();
  for (let i = 0; i < mons.length; i++) keyToIndex.set(mons[i].key, i);

  return {
    numVars,
    degree,
    homogeneous,
    varNames: varNames ? varNames.slice() : Array.from({ length: numVars }, (_, i) => `x${i}`),
    monomials: mons,
    size: mons.length,
    keyToIndex,
  };
}

function powBig(base, exp) {
  if (exp === 0) return 1n;
  if (exp === 1) return base;
  if (exp === 2) return base * base;
  if (exp === 3) return base * base * base;
  if (exp === 4) {
    const s = base * base;
    return s * s;
  }
  let res = 1n;
  let b = base;
  let e = exp;
  while (e > 0) {
    if (e & 1) res *= b;
    e >>= 1;
    if (e > 0) b *= b;
  }
  return res;
}

/**
 * Normalize a witness point (BigInt[], number[], or Q[]) to exact integers
 * by clearing denominators when homogeneous, or returning Q[] when affine.
 */
function witnessToIntsHomog(w) {
  let hasQ = false;
  for (let i = 0; i < w.length; i++) {
    if (w[i] && typeof w[i] === "object" && "d" in w[i]) {
      hasQ = true;
      break;
    }
  }
  if (!hasQ) return w.map((v) => BigInt(v));
  const qs = w.map(toQ);
  let L = 1n;
  for (let i = 0; i < qs.length; i++) if (qs[i].d !== 1n) L = lcmBig(L, qs[i].d);
  return qs.map((q) => q.n * (L / q.d));
}

function evalMonomialRowInt(basis, pointInts) {
  const row = new Array(basis.size);
  const mons = basis.monomials;
  for (let j = 0; j < mons.length; j++) {
    const sp = mons[j].sparse;
    let val = 1n;
    for (let k = 0; k < sp.length; k++) {
      const x = pointInts[sp[k].idx];
      if (x === 0n) {
        val = 0n;
        break;
      }
      val *= powBig(x, sp[k].exp);
    }
    row[j] = val;
  }
  return row;
}

/**
 * Build the exact integer Macaulay / Vandermonde evaluation matrix M_d(W).
 * For homogeneous polynomials, each rational witness has its common denominator
 * cleared beforehand (invariant on projective points). For inhomogeneous
 * polynomials, if any witness has rational denominators, clears row denominators
 * by L^d so M_d(W) * v = 0 iff every g_v(w) = 0 over Q.
 */
function buildEvaluationMatrix(witnesses, basis) {
  const rows = new Array(witnesses.length);
  for (let r = 0; r < witnesses.length; r++) {
    const w = witnesses[r];
    if (basis.homogeneous) {
      const ints = witnessToIntsHomog(w);
      rows[r] = evalMonomialRowInt(basis, ints);
    } else {
      let hasDen = false;
      const qs = w.map(toQ);
      let L = 1n;
      for (let i = 0; i < qs.length; i++) {
        if (qs[i].d !== 1n) {
          hasDen = true;
          L = lcmBig(L, qs[i].d);
        }
      }
      if (!hasDen) {
        rows[r] = evalMonomialRowInt(basis, qs.map((q) => q.n));
      } else {
        const scaled = qs.map((q) => q.n * (L / q.d));
        const mons = basis.monomials;
        const row = new Array(basis.size);
        for (let j = 0; j < mons.length; j++) {
          const sp = mons[j].sparse;
          let deg = 0;
          let val = 1n;
          for (let k = 0; k < sp.length; k++) {
            deg += sp[k].exp;
            const x = scaled[sp[k].idx];
            if (x === 0n) {
              val = 0n;
              break;
            }
            val *= powBig(x, sp[k].exp);
          }
          if (val !== 0n && deg < basis.degree) {
            val *= powBig(L, basis.degree - deg);
          }
          row[j] = val;
        }
        rows[r] = row;
      }
    }
  }
  return rows;
}

function evalPolyInt(coeffs, basis, point) {
  const ints = basis.homogeneous ? witnessToIntsHomog(point) : point.map((v) => BigInt(v));
  const mons = basis.monomials;
  let acc = 0n;
  for (let j = 0; j < coeffs.length; j++) {
    const c = coeffs[j];
    if (c === 0n) continue;
    const sp = mons[j].sparse;
    let val = 1n;
    for (let k = 0; k < sp.length; k++) {
      const x = ints[sp[k].idx];
      if (x === 0n) {
        val = 0n;
        break;
      }
      val *= powBig(x, sp[k].exp);
    }
    if (val !== 0n) acc += c * val;
  }
  return acc;
}

function evalPolyQ(coeffs, basis, point) {
  const qs = point.map(toQ);
  const mons = basis.monomials;
  let acc = Q0;
  for (let j = 0; j < coeffs.length; j++) {
    const c = coeffs[j];
    if (c === 0n) continue;
    const sp = mons[j].sparse;
    let num = c;
    let den = 1n;
    for (let k = 0; k < sp.length; k++) {
      const x = qs[sp[k].idx];
      if (x.n === 0n) {
        num = 0n;
        break;
      }
      num *= powBig(x.n, sp[k].exp);
      den *= powBig(x.d, sp[k].exp);
    }
    if (num !== 0n) acc = qAdd(acc, Q(num, den));
  }
  return acc;
}

function formatPolynomial(coeffs, basis, maxTerms = 40) {
  const terms = [];
  for (let j = 0; j < coeffs.length; j++) {
    const c = coeffs[j];
    if (c === 0n) continue;
    const label = basis.monomials[j].label;
    const absC = absBig(c);
    const sign = c < 0n ? "-" : "+";
    let body;
    if (label === "1") body = absC.toString();
    else if (absC === 1n) body = label;
    else body = `${absC}*${label}`;
    terms.push({ sign, body });
  }
  if (terms.length === 0) return "0";
  const shown = terms.slice(0, maxTerms);
  let s = shown[0].sign === "-" ? `-${shown[0].body}` : shown[0].body;
  for (let i = 1; i < shown.length; i++) {
    s += ` ${shown[i].sign} ${shown[i].body}`;
  }
  if (terms.length > maxTerms) s += ` ... (${terms.length} terms total)`;
  return s;
}

function nonzeroTerms(coeffs, basis) {
  const out = [];
  for (let j = 0; j < coeffs.length; j++) {
    if (coeffs[j] !== 0n) {
      out.push({
        index: j,
        monomial: basis.monomials[j].label,
        exps: basis.monomials[j].exps,
        coeff: coeffs[j].toString(),
      });
    }
  }
  return out;
}

function polynomialsIdenticalUpToScalar(coeffsA, coeffsB) {
  if (coeffsA.length !== coeffsB.length) return false;
  const a = normalizePrimitiveIntVec(coeffsA);
  const b = normalizePrimitiveIntVec(coeffsB);
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return a.some((x) => x !== 0n);
}

// ==================== Direct Pure-BigInt Exact Rational RREF ====================

function exactRationalRREF(matrix) {
  const rows = matrix.length;
  const cols = rows > 0 ? matrix[0].length : 0;
  const M = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => toQ(matrix[r][c]))
  );

  const pivotCols = [];
  let pr = 0;
  for (let c = 0; c < cols && pr < rows; c++) {
    let piv = -1;
    for (let r = pr; r < rows; r++) {
      if (!qIsZero(M[r][c])) {
        piv = r;
        break;
      }
    }
    if (piv === -1) continue;
    if (piv !== pr) {
      const tmp = M[pr];
      M[pr] = M[piv];
      M[piv] = tmp;
    }
    const pv = M[pr][c];
    for (let j = c; j < cols; j++) {
      if (!qIsZero(M[pr][j])) M[pr][j] = qDiv(M[pr][j], pv);
    }
    for (let r = 0; r < rows; r++) {
      if (r === pr) continue;
      const f = M[r][c];
      if (qIsZero(f)) continue;
      for (let j = c; j < cols; j++) {
        if (!qIsZero(M[pr][j])) M[r][j] = qSub(M[r][j], qMul(f, M[pr][j]));
      }
    }
    pivotCols.push(c);
    pr++;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols = [];
  for (let c = 0; c < cols; c++) if (!pivotSet.has(c)) freeCols.push(c);

  const kernelBasisQ = [];
  const kernelBasisInt = [];
  for (const fc of freeCols) {
    const vQ = new Array(cols).fill(Q0);
    vQ[fc] = Q1;
    for (let i = 0; i < pivotCols.length; i++) {
      const pc = pivotCols[i];
      if (!qIsZero(M[i][fc])) vQ[pc] = qNeg(M[i][fc]);
    }
    kernelBasisQ.push(vQ);
    kernelBasisInt.push(clearQVecToPrimitiveInt(vQ));
  }

  return {
    rows,
    cols,
    rank: pivotCols.length,
    kernelDim: freeCols.length,
    pivotCols,
    freeCols,
    rrefQ: M,
    kernelBasisQ,
    kernelBasisInt,
    method: "direct_exact_rational_rref",
    certifiedExact: true,
  };
}

// ==================== Certified Pure-BigInt Multi-Prime CRT Kernel ====================

// Verified largest 31-bit primes (< 2^31): products fit comfortably in BigInt64Array (< 2^62)
const CRT_PRIMES = [
  2147483647n,
  2147483629n,
  2147483587n,
  2147483579n,
  2147483563n,
  2147483549n,
  2147483543n,
  2147483497n,
];

function modPRefAndKernel(matrixInt, p) {
  const rows = matrixInt.length;
  const cols = rows > 0 ? matrixInt[0].length : 0;
  const M = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const row = new BigInt64Array(cols);
    const src = matrixInt[r];
    for (let c = 0; c < cols; c++) {
      let v = src[c] % p;
      if (v < 0n) v += p;
      row[c] = v;
    }
    M[r] = row;
  }

  const pivotCols = [];
  let pr = 0;
  // Forward elimination to Row Echelon Form (REF)
  for (let c = 0; c < cols && pr < rows; c++) {
    let piv = -1;
    for (let r = pr; r < rows; r++) {
      if (M[r][c] !== 0n) {
        piv = r;
        break;
      }
    }
    if (piv === -1) continue;
    if (piv !== pr) {
      const tmp = M[pr];
      M[pr] = M[piv];
      M[piv] = tmp;
    }
    const prow = M[pr];
    const inv = modInv(prow[c], p);
    if (inv !== 1n) {
      for (let j = c; j < cols; j++) {
        if (prow[j] !== 0n) prow[j] = (prow[j] * inv) % p;
      }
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

  const rank = pivotCols.length;
  const pivotSet = new Set(pivotCols);
  const freeCols = [];
  for (let c = 0; c < cols; c++) if (!pivotSet.has(c)) freeCols.push(c);

  if (freeCols.length === 0) {
    return { rank, pivotCols, freeCols, kernelMod: [] };
  }

  // Back-substitute ONLY pivot rows against free columns to get exact RREF kernel mod p
  const kernelMod = new Array(freeCols.length);
  for (let k = 0; k < freeCols.length; k++) {
    const fc = freeCols[k];
    const vec = new Array(cols).fill(0n);
    vec[fc] = 1n;
    for (let i = rank - 1; i >= 0; i--) {
      const pc = pivotCols[i];
      const row = M[i];
      let sum = row[fc];
      for (let t = i + 1; t < rank; t++) {
        const tc = pivotCols[t];
        const coeff = row[tc];
        if (coeff !== 0n && vec[tc] !== 0n) {
          sum = (sum + coeff * vec[tc]) % p;
        }
      }
      vec[pc] = sum === 0n ? 0n : p - sum;
    }
    kernelMod[k] = vec;
  }

  return { rank, pivotCols, freeCols, kernelMod };
}

/**
 * Exact Wang rational reconstruction: given a mod M, find n/d with
 * |n|, d <= bound = isqrt(M / 2), gcd(n, d) = 1, n ≡ a*d (mod M).
 */
function wangRationalReconstruct(a, M) {
  a = modPos(a, M);
  if (a === 0n) return Q0;
  const bound = isqrtBig(M >> 1n);
  let r0 = M;
  let r1 = a;
  let t0 = 0n;
  let t1 = 1n;
  while (r1 > bound) {
    const q = r0 / r1;
    const nr = r0 - q * r1;
    r0 = r1;
    r1 = nr;
    const nt = t0 - q * t1;
    t0 = t1;
    t1 = nt;
  }
  let num = r1;
  let den = t1;
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  if (den === 0n || den > bound || gcdBig(num, den) !== 1n) return null;
  if (modPos(num - a * den, M) !== 0n) return null;
  return { n: num, d: den };
}

function crtPair(a1, m1, a2, m2) {
  const inv = modInv(m1 % m2, m2);
  const k = modPos((a2 - a1) * inv, m2);
  return a1 + m1 * k;
}

/**
 * Exact BigInt verification over Z:
 * 1. M * v_j === 0 for every basis vector v_j and every row of M.
 * 2. The k x k submatrix on freeCols is nonzero diagonal (proves exact Q-independence).
 */
function verifyKernelExact(matrixInt, kernelBasisInt, freeCols) {
  if (kernelBasisInt.length !== freeCols.length) return false;
  for (let k = 0; k < kernelBasisInt.length; k++) {
    const v = kernelBasisInt[k];
    if (v[freeCols[k]] === 0n) return false;
    for (let j = 0; j < freeCols.length; j++) {
      if (j !== k && v[freeCols[j]] !== 0n) return false;
    }
  }
  for (let k = 0; k < kernelBasisInt.length; k++) {
    const v = kernelBasisInt[k];
    const nz = [];
    for (let c = 0; c < v.length; c++) {
      if (v[c] !== 0n) nz.push(c);
    }
    if (nz.length === 0) return false;
    for (let r = 0; r < matrixInt.length; r++) {
      const row = matrixInt[r];
      let sum = 0n;
      for (let i = 0; i < nz.length; i++) {
        const c = nz[i];
        sum += row[c] * v[c];
      }
      if (sum !== 0n) return false;
    }
  }
  return true;
}

function certifiedModularKernel(matrixInt, opts = {}) {
  const primes = opts.primes || CRT_PRIMES;
  const rows = matrixInt.length;
  const cols = rows > 0 ? matrixInt[0].length : 0;

  let bestRank = -1;
  let crtMod = 1n;
  let crtKernel = null;
  let crtPivotKey = null;
  let pivotCols = [];
  let freeCols = [];
  const primesUsed = [];

  for (const p of primes) {
    const res = modPRefAndKernel(matrixInt, p);
    primesUsed.push(p.toString());

    // Certified full column rank mod p => rank_Q(M) = cols => ker_Q(M) = {0}!
    if (res.freeCols.length === 0) {
      return {
        rows,
        cols,
        rank: cols,
        kernelDim: 0,
        pivotCols: res.pivotCols,
        freeCols: [],
        kernelBasisInt: [],
        primesUsed,
        method: "certified_bigint_modp_full_rank",
        certifiedExact: true,
      };
    }

    const pKey = res.pivotCols.join(",");
    if (res.rank > bestRank) {
      bestRank = res.rank;
      crtMod = p;
      crtKernel = res.kernelMod.map((v) => v.slice());
      crtPivotKey = pKey;
      pivotCols = res.pivotCols;
      freeCols = res.freeCols;
    } else if (res.rank === bestRank && pKey === crtPivotKey) {
      for (let k = 0; k < crtKernel.length; k++) {
        for (let c = 0; c < cols; c++) {
          crtKernel[k][c] = crtPair(crtKernel[k][c], crtMod, res.kernelMod[k][c], p);
        }
      }
      crtMod *= p;
    } else {
      // Lower rank or mismatched pivot profile => unlucky prime, skip
      continue;
    }

    // Attempt Wang rational reconstruction + exact BigInt Z-verification
    let allReconstructed = true;
    const candInt = [];
    for (let k = 0; k < crtKernel.length; k++) {
      const vecQ = new Array(cols);
      for (let c = 0; c < cols; c++) {
        const rec = wangRationalReconstruct(crtKernel[k][c], crtMod);
        if (!rec) {
          allReconstructed = false;
          break;
        }
        vecQ[c] = rec;
      }
      if (!allReconstructed) break;
      candInt.push(clearQVecToPrimitiveInt(vecQ));
    }

    if (allReconstructed && verifyKernelExact(matrixInt, candInt, freeCols)) {
      return {
        rows,
        cols,
        rank: bestRank,
        kernelDim: freeCols.length,
        pivotCols,
        freeCols,
        kernelBasisInt: candInt,
        primesUsed,
        method: "certified_bigint_crt_nullspace",
        certifiedExact: true,
      };
    }
  }

  // Exact fallback only for small systems; large systems should not trigger dense RREF swell
  if (cols <= 40) return exactRationalRREF(matrixInt);
  throw new Error(`CRT rational reconstruction exceeded ${primes.length} primes on ${rows}x${cols} matrix`);
}

function evalPolyModP(coeffsMod, basis, point, p) {
  const ints = basis.homogeneous ? witnessToIntsHomog(point) : point.map((v) => BigInt(v));
  const mons = basis.monomials;
  let acc = 0n;
  for (let j = 0; j < coeffsMod.length; j++) {
    const c = coeffsMod[j];
    if (c === 0n) continue;
    const sp = mons[j].sparse;
    let val = 1n;
    for (let k = 0; k < sp.length; k++) {
      let x = ints[sp[k].idx] % p;
      if (x < 0n) x += p;
      if (x === 0n) {
        val = 0n;
        break;
      }
      let pe = 1n;
      for (let e = 0; e < sp[k].exp; e++) pe = (pe * x) % p;
      val = (val * pe) % p;
    }
    if (val !== 0n) acc = (acc + c * val) % p;
  }
  return acc;
}

function solveExactKernel(matrixInt, solver = "auto") {
  const rows = matrixInt.length;
  const cols = rows > 0 ? matrixInt[0].length : 0;
  if (solver === "direct" || (solver === "auto" && rows <= 64 && cols <= 40)) {
    const res = exactRationalRREF(matrixInt);
    if (res.kernelDim > 0 && !verifyKernelExact(matrixInt, res.kernelBasisInt, res.freeCols)) {
      throw new Error("Internal error: direct RREF kernel failed exact BigInt verification");
    }
    return res;
  }
  return certifiedModularKernel(matrixInt);
}

/**
 * Build an exact BigInt coefficient vector on `basis` from a map of
 * monomial label -> BigInt/number coefficient, ensuring every key exists.
 */
function polyFromLabelMap(basis, labelMap) {
  const labelToIdx = new Map();
  for (let i = 0; i < basis.monomials.length; i++) {
    labelToIdx.set(basis.monomials[i].label, i);
  }
  const vec = new Array(basis.size).fill(0n);
  for (const [label, coeff] of Object.entries(labelMap)) {
    if (!labelToIdx.has(label)) {
      throw new Error(`Unknown monomial label in basis: ${label}`);
    }
    vec[labelToIdx.get(label)] += BigInt(coeff);
  }
  return vec;
}

/**
 * Exact linear-span equality check between two sets of integer vectors over Q:
 * span_Q(A) === span_Q(B) iff rank(A) === rank(B) === rank(A union B).
 */
function exactSubspaceEqual(vecsA, vecsB) {
  if (vecsA.length === 0 && vecsB.length === 0) return true;
  if (vecsA.length === 0 || vecsB.length === 0) return false;
  const rankOf = (rows) => {
    const res = solveExactKernel(rows, rows[0].length <= 64 ? "direct" : "crt");
    return res.rank;
  };
  const rA = rankOf(vecsA);
  const rB = rankOf(vecsB);
  if (rA !== rB) return false;
  const rAB = rankOf(vecsA.concat(vecsB));
  return rAB === rA;
}

// ==================== Automatic Vanishing-Ideal Discovery ====================

/**
 * Degree-escalating Macaulay nullspace vanishing-ideal discovery.
 * Escalates d = minDegree..maxDegree until a non-trivial vanishing ideal slice
 * is discovered, checking properness on ambientPoints.
 */
function discoverVanishingIdeal(witnesses, numVars, opts = {}) {
  const minDegree = opts.minDegree !== undefined ? opts.minDegree : 1;
  const maxDegree = opts.maxDegree !== undefined ? opts.maxDegree : 4;
  const homogeneous = opts.homogeneous !== undefined ? opts.homogeneous : true;
  const varNames = opts.varNames || null;
  const ambientPoints = opts.ambientPoints || [];
  const solver = opts.solver || "auto";
  const stopOnFirst = opts.stopOnFirst !== undefined ? opts.stopOnFirst : true;

  const trace = [];
  let discovered = null;

  for (let d = minDegree; d <= maxDegree; d++) {
    const basis = monomialBasis(numVars, d, { homogeneous, varNames });
    const M = buildEvaluationMatrix(witnesses, basis);
    const ker = solveExactKernel(M, solver);

    const step = {
      degree: d,
      numMonomials: basis.size,
      numWitnesses: witnesses.length,
      rank: ker.rank,
      kernelDim: ker.kernelDim,
      method: ker.method,
      certifiedExact: ker.certifiedExact,
    };

    if (ker.kernelDim > 0) {
      const properChecks = ker.kernelBasisInt.map((coeffs) => {
        const nonZeroWitnesses = [];
        for (let i = 0; i < ambientPoints.length; i++) {
          const val = evalPolyInt(coeffs, basis, ambientPoints[i]);
          if (val !== 0n) nonZeroWitnesses.push({ index: i, value: val.toString() });
        }
        return {
          proper: nonZeroWitnesses.length > 0,
          nonzeroCount: nonZeroWitnesses.length,
          firstAmbientValue: nonZeroWitnesses.length > 0 ? nonZeroWitnesses[0].value : "0",
        };
      });
      step.allGeneratorsProper = properChecks.every((c) => c.proper);
      step.properChecks = properChecks;
      trace.push(step);

      discovered = {
        found: true,
        degree: d,
        basis,
        kernel: ker,
        properChecks,
        allGeneratorsProper: step.allGeneratorsProper,
        trace,
      };
      if (stopOnFirst) return discovered;
    } else {
      trace.push(step);
    }
  }

  return discovered || {
    found: false,
    degree: null,
    basis: null,
    kernel: null,
    trace,
  };
}

/**
 * Active CEGIS undersampling -> falsification -> witness refinement loop:
 * starts from an intentionally undersampled witness set, identifies spurious
 * vanishing polynomials in ker(M_d(W)), falsifies them with fresh escaping
 * witnesses, adds falsifying witnesses to W, and repeats until the true
 * vanishing ideal stabilizes with zero held-out falsifications.
 */
function activeDiscoverIdeal(cfg) {
  const {
    witnessPool,
    heldOutWitnesses,
    initialCount,
    batchSize = 20,
    numVars,
    degree,
    homogeneous = true,
    varNames = null,
    ambientPoints = [],
    solver = "auto",
  } = cfg;

  const basis = monomialBasis(numVars, degree, { homogeneous, varNames });
  const active = witnessPool.slice(0, initialCount);
  let poolCursor = initialCount;
  const rounds = [];
  const pScreen = CRT_PRIMES[0];

  while (true) {
    const M = buildEvaluationMatrix(active, basis);
    const useExactRound = solver === "direct" || basis.size <= 40;
    let ker = null;
    let modKer = null;
    let rank, kernelDim;

    if (useExactRound) {
      ker = solveExactKernel(M, solver);
      rank = ker.rank;
      kernelDim = ker.kernelDim;
    } else {
      // Fast exact BigInt mod-p screening during high-codimension undersampled rounds
      modKer = modPRefAndKernel(M, pScreen);
      rank = modKer.rank;
      kernelDim = modKer.freeCols.length;
    }

    let falsifiedGeneratorCount = 0;
    const generatorFalsified = new Array(kernelDim).fill(false);

    const scanWitness = (w) => {
      let falsifiesAny = false;
      if (useExactRound) {
        for (let g = 0; g < ker.kernelBasisInt.length; g++) {
          if (evalPolyInt(ker.kernelBasisInt[g], basis, w) !== 0n) {
            falsifiesAny = true;
            if (!generatorFalsified[g]) {
              generatorFalsified[g] = true;
              falsifiedGeneratorCount++;
            }
          }
        }
      } else {
        for (let g = 0; g < modKer.kernelMod.length; g++) {
          if (evalPolyModP(modKer.kernelMod[g], basis, w, pScreen) !== 0n) {
            falsifiesAny = true;
            if (!generatorFalsified[g]) {
              generatorFalsified[g] = true;
              falsifiedGeneratorCount++;
            }
          }
        }
      }
      return falsifiesAny;
    };

    const nextBatch = [];
    while (poolCursor < witnessPool.length && nextBatch.length < batchSize) {
      const w = witnessPool[poolCursor++];
      if (scanWitness(w)) nextBatch.push(w);
    }

    // When screening stabilizes (no more falsifiers in pool), run FULL exact Z/Q certification!
    if (nextBatch.length === 0 && !useExactRound) {
      ker = solveExactKernel(M, solver);
      rank = ker.rank;
      kernelDim = ker.kernelDim;
    }

    let heldOutViolations = 0;
    if (nextBatch.length === 0) {
      for (const hw of heldOutWitnesses) {
        for (let g = 0; g < ker.kernelBasisInt.length; g++) {
          if (evalPolyInt(ker.kernelBasisInt[g], basis, hw) !== 0n) {
            heldOutViolations++;
            break;
          }
        }
      }
    }

    const properCount = ker
      ? ker.kernelBasisInt.filter((coeffs) =>
          ambientPoints.some((p) => evalPolyInt(coeffs, basis, p) !== 0n)
        ).length
      : modKer.kernelMod.filter((coeffs) =>
          ambientPoints.some((p) => evalPolyModP(coeffs, basis, p, pScreen) !== 0n)
        ).length;

    rounds.push({
      round: rounds.length + 1,
      activeWitnesses: active.length,
      rank,
      kernelDim,
      falsifiedGenerators: falsifiedGeneratorCount,
      addedFalsifiers: nextBatch.length,
      properGenerators: properCount,
      heldOutViolations,
      exactCertifiedRound: Boolean(ker),
      stabilized: nextBatch.length === 0 && heldOutViolations === 0,
    });

    if (nextBatch.length === 0) {
      return {
        basis,
        kernel: ker,
        finalActiveWitnesses: active.length,
        stabilized: heldOutViolations === 0,
        heldOutViolations,
        rounds,
      };
    }

    for (const w of nextBatch) active.push(w);
  }
}

module.exports = {
  absBig,
  gcdBig,
  lcmBig,
  isqrtBig,
  Q,
  Q0,
  Q1,
  qAdd,
  qSub,
  qMul,
  qDiv,
  qNeg,
  qIsZero,
  qEq,
  qStr,
  toQ,
  modPos,
  modInv,
  normalizePrimitiveIntVec,
  clearQVecToPrimitiveInt,
  binomial,
  monomialBasis,
  powBig,
  witnessToIntsHomog,
  buildEvaluationMatrix,
  evalPolyInt,
  evalPolyQ,
  formatPolynomial,
  nonzeroTerms,
  polynomialsIdenticalUpToScalar,
  exactRationalRREF,
  certifiedModularKernel,
  verifyKernelExact,
  solveExactKernel,
  polyFromLabelMap,
  exactSubspaceEqual,
  discoverVanishingIdeal,
  activeDiscoverIdeal,
  CRT_PRIMES,
};
