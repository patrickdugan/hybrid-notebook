# TGB-MT18: Clean polynomial canonical point translation and a lower-peak native phase oracle

**Result.** Maintain canonical elliptic points through controlled public translations, without persistent path-dependent projective gauges. The compiler uses polynomial arithmetic and no subgroup enumeration or secret scalar relation. On the pinned order-17 phase-oracle fixture, the guarded affine variant reaches **77 peak logical wires and 1,861,448 CCX gates**, versus 128 wires and 2,242,840 CCX in the pinned TGB-04 optimized projective checkpoint compiler. All 1,024 padded scalar pairs are replayed through the full native arithmetic, with inputs preserved and every work bit cleared. The compressed-point variant retains five rather than eight point wires, but has higher finite-time peak and gate count. A resource-only 256-bit count demonstrates the high cost of the conservative exponentiation construction.

## 1. Interface and canonical encoding

Parent MT17 established an exact residual-state quotient theorem for finite coherent classical injections and a rank-optimal finite-table checksum accumulator. That accumulator returns its input bits early and enumerates reachable points. The main MT18 benchmark instead restores the original phase contract: both scalar registers remain available through the phase and all arithmetic cleanup. The target is the Legendre sign of the affine y-coordinate of aP+bQ, with +1 at infinity. All padded binary scalar integers are interpreted by group addition. The compiler consumes only public curve parameters and P,Q.

Let E be a nonsingular short Weierstrass curve over an odd prime field F_p, p>3, and use an odd-order subgroup. Write n=ceil(log2 p). A canonical affine-pair code occupies 2n binary wires, with (0,0) reserved for infinity. If (0,0) is on the curve it has order two, so cannot be a finite member of this subgroup.

For p=3 mod 4, a second code occupies n+1 wires: affine x and the bit [chi(y)=-1], with infinity encoded by x=p and sign zero. At a finite subgroup point, r=x^3+ax+b is a nonzero square. Its root r^((p+1)/4) is itself a quadratic residue, since it is an integer power of r. Its square equals r, and -1 is a nonresidue. Therefore the sign bit selects this root or its negative. Decoding uses one square-root exponentiation without a further Legendre test of the candidate root. This compressed convention and the phase readout assume p=3 mod 4.

A controlled translation is a permutation of the valid canonical codes,

    f_b(E)=enc(dec(E)+bQ),   b in {0,1}.

Its inverse replaces Q by -Q. Binary padding is charged. The native gate sequence is a permutation of the entire padded binary register and scratch space; clean arithmetic is promised on valid codes with initially zero scratch. Arbitrary invalid point codes are outside that promise.

## 2. Clean in-place controlled translation

Construct a clean XOR oracle for either encoding,

    |E,b,T,0> -> |E,b,T xor f_b(E),0>,

where the target T may initially contain any binary value. Allocate a second encoded register initialized to zero, compute f_b(E) into it, swap the registers, then XOR f_b^{-1} of the new register into the old register. The old register is zero and can be released. This implements the correct coherent action without a chain of retained old points or an assumption that the raw projective update is a reversible in-place permutation.

Two XOR implementations are tested.

### Complete projective comparator

Decode the canonical input to a homogeneous point (with (0,1,0) at infinity), and coherently select the identity or the public addend. Compute a fresh RCB addition target using the pinned CFS-style eight-temporary schedule. Encode the canonical affine result into the XOR target, reverse the projective update, and erase the selected addend and decoded source. For compressed output use chi(YZ)=chi(y) on finite points, with negative-character bit zero at infinity. All decoding, canonicalization and reverse cleanup count.

### Guarded affine specialization

Fix a nonidentity public addend Q=(u,v). At a generic finite point with x!=u,

    m=(y-v)(x-u)^(p-2) mod p,
    x'=m^2-x-u,   y'=m(x-x')-y.

When b=0, copy the original code. When b=1, infinity maps to Q, Q maps to the public constant 2Q, and -Q maps to infinity. These cases and the generic branch are disjoint and exhaustive on the valid odd-order subgroup. In particular, the only finite subgroup points at x=u are Q and -Q. All predicates are computed and uncomputed reversibly from the unchanged input. Generic arithmetic can execute unconditionally on valid field residues, with 0^(p-2)=0 on a zero denominator; its output is selected only under the generic guard. There is no secret-dependent host-side branch or division by zero.

With affine encoding the two field residues are directly available. For compressed encoding decode the signed square root into temporary residues, mapping the infinity sentinel to a safe x=0 and suppressing its generic output. Then copy the guarded coordinate or compressed result into the XOR target and reverse the arithmetic and decoding. Exceptional outputs use public constants derived from Q, with no enumeration of secret points.

The reversible compiler pays for the arbitrary XOR target, its clean erasure, swaps, multi-control AND chains, field products and temporary registers. Its field kernels port the pinned TGB-04 ripple addition, schoolbook multiplication, restoring reduction and inverse cleanup. Exact bit-sliced X/CX/CCX execution verifies the resulting computational-basis actions.

## 3. Polynomial arithmetic and resource counting

Public preparation is the doubling chains and the public exceptional constant 2Q for each translation. The secret-dependent bit pattern never selects a host-side circuit path. An O(n)-bit exponent is an O(n)-length square/multiply chain, with its base retained. History evaluation stores all intermediate fields. The balanced clean bridge evaluates a midpoint into a fresh field register, computes the remaining chain into the XOR target, and recomputes the midpoint to erase it.

For chain length l the bridge costs at most 3^ceil(log2 l) leaf field calls and O(log l) retained intermediate fields. Each pinned kernel costs O(n^2) primitive gates and O(n) temporary wires. The resulting conservative bound is O(n log n) peak arithmetic scratch and O(n^(2+log2 3)) primitive gates per translation. For two n_s-bit scalar inputs, the full arithmetic phase sequence uses O(n_s n^(2+log2 3)) gates and O(n_s) public point operations; for n_s=O(n) the total arithmetic peak is O(n log n). These are bounds for this construction, not optimal elliptic arithmetic asymptotics.

The clock is one tick per native X, CX, CCX or Z, matching MT16/17. Charge the live wires during every gate, including field scratch. Zero allocation and release take no ticks. Releasing a nonzero wire fails replay. Both scalar inputs remain live through the entire phase oracle.

The resource-only kernel count uses exactly the same layouts and gate construction. A w-bit ripple contributes 4w CX and 2w CCX, plus one CX for a carry output when requested. Adding an external control gives 10w CCX with the declared clean three-control decomposition. At every quotient position, restoring reduction charges both constant loads, 8w+1 CX and 14w CCX. The inverse doubles the computation count, with n CX for the result copy. Product, constant, quotient, carry, control and square-copy registers are all included. There are 162 comparisons with expanded native gate counts, and 20 comparisons of the compositional bridge ledger against ordinary allocator evaluation, including peak, volume and field-call counts. Large volume is accumulated as BigInt.

The wider exponent-chain shapes use p=2^n-1 as a syntactic resource fixture, not an assertion of primality for all n. At n=64, history evaluation costs 8,451 peak wires and 134,689,692 ticks; the balanced bridge costs 963 peak wires and 1,040,324,098 ticks. That is an explicit time-space tradeoff, not large-field native execution.

## 4. Full native order-17 phase oracle

The source fixture is y^2=x^3+2x+4 over F_11, P=(0,2), Q=(8,9), subgroup order 17. A direct first-bit initializer writes infinity or P. The next nine public controlled translations form the point. Apply the Legendre sign, reverse the nine translations by negative public addends, and erase the initializer. The affine variant computes Euler's character of y and uncomputes it; the compressed variant has the sign bit ready. The phase at infinity is +1.

All forward boundary values are checked against independent affine addition. After cleanup, both original scalar registers and the exact phase on every one of the 1,024 padded binary pairs agree with independent scalar multiplication. Every work bit is zero and released. This verifies the arithmetic unitary on the coherent span of these basis states. Initial state preparation and final Fourier transforms are not newly synthesized.

| Complete arithmetic phase implementation | Persistent canonical point bits | Peak wires | CCX | Native ticks | Qubit-ticks |
|---|---:|---:|---:|---:|---:|
| Pinned TGB-04 optimized projective checkpoint | projective checkpoints | 128 | 2,242,840 | see source | see source |
| MT18 complete RCB canonical compressed | 5 | 120 | 9,231,048 | 14,391,009 | 1,502,983,941 |
| MT18 guarded canonical compressed | 5 | 95 | 4,280,832 | 6,270,693 | 482,230,253 |
| MT18 guarded canonical affine | 8 | **77** | **1,861,448** | **2,729,571** | **198,038,718** |

The pinned comparison is the order-17 row in TGB-04 RESULTS.md at 7f40c52d9a1e7a757e645dd31d0a3a5efdc50786, blob 8e70cddf89f3e398e3324bce01d62702fd6c46f2. It uses the same public fixture and full native arithmetic phase contract. The best new row reduces peak by 51 wires (39.84%) and CCX by 381,392 (17.00%). These are different point representations and macro graphs. This is a constructive improvement across compilers, not an improved exact restricted optimum within the old projective checkpoint graph. No source tick or volume total is inferred from its CCX count.

The minimal persistent compressed representation does not minimize this compiler's finite-time peak. The affine representation retains 18 boundary wires (ten scalar bits and eight point bits), whereas the compressed representation retains 15. Avoiding repeated square-root and character computations makes the affine variant substantially cheaper. The comparison concerns the supplied implementations and does not establish a global optimum for either encoding.

## 5. Explicit 256-bit resource limitation

The resource-only fixture uses secp256k1 parameters, checks the curve equation and that the declared order annihilates the generator, and constructs public points G,2G,3G. It prices one guarded translation by 2G with 512 scalar wires live. It does not execute a large native gate list or price a full 512-step oracle.

| One controlled translation, 256-bit field | Point bits | Peak logical wires | CCX | Total ticks |
|---|---:|---:|---:|---:|
| Affine | 512 | 6,151 | 446,526,326,964 | 605,510,522,470 |
| Compressed | 257 | 7,177 | 1,760,124,254,512 | 2,386,807,740,189 |

The conservative schoolbook kernels and recursively recomputed Fermat inversions are prohibitively expensive at this scale. This is a negative resource result for this implementation, not a lower bound on possible elliptic arithmetic, a practical cryptographic circuit, or a resource record. The initial large resource run timed out while explicitly traversing repeated bridge calls. Memoized structural counting resolved that blocker; exact BigInt volume accounting resolved a rejected safe-integer overflow. The final large receipt prices one translation only.

## 6. Verification and reproduction

Use Node.js >=18, no dependencies. Run each mode separately to bound runtime and memory:

    for mode in field translations phase guarded guarded_phase guarded_affine_phase power large; do
      node verify.js "$mode" > "$mode.replay.json"
      cmp "$mode.json" "$mode.replay.json" || exit 1
    done

The replay.sh script performs the same procedure. The eight completed receipts were produced separately on the final source in the V8 runtime; the combined mode is supplied but is not needed for the acceptance evidence.

- 1,926 field XOR cases; 162 expanded-versus-structural count comparisons; 20 bridge resource comparisons.
- RCB comparator: 328 forward controlled translations, 328 inverse round trips, 82 arbitrary-target XOR cases.
- Guarded compiler: all 38 nonidentity addends on the three pinned toy curves, both encodings and both controls at every group point; 2,152 forward cases, 2,152 round trips, 1,076 arbitrary-target compressed XOR cases and 38 positive-root checks. Verification enumerates the toy points; compilation does not.
- Three complete 1,024-column padded phase replays, with every forward boundary checked, both scalar registers restored, and scratch cleared.
- Wider exponent resource shapes and the one-translation 256-bit count. No large native gate execution.

Parent MT17: 41852154c72514cd59c93e781bbfbeabcd56c9e3. Pinned TGB-04 arithmetic, RCB schedule and comparison report: 7f40c52d9a1e7a757e645dd31d0a3a5efdc50786. Exact blob pins appear in SOURCE_PINS.json. The proof uses standard affine group operations, Fermat inversion, square-root decoding, clean reversible compute-copy-uncompute and midpoint recursion. No external priority claim is made. No GPU/QPU, Lean, routing/noise model, fault-tolerant decomposition or cryptographic-size native gate replay was used. Efficient in-place field arithmetic and modular inversion, lower-cost large-field translation, general approximate multicut nonlinear optimization and finite-time absolute-deadline arithmetic remain open.
