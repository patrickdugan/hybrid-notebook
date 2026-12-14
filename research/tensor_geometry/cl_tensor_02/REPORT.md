# CL-TENSOR-02: arithmetic norm fibers and exact 7-rank census

Status: **ARITHMETIC_FIBER_IDENTIFIED / FINITE_CENSUS_PASS / ASYMPTOTIC_TRANSFER_OPEN**.

Parent: CL-TENSOR-01, commit `96272ae88551255c20dc1d11614f3672ae5183bf`.
The pinned DeepMind [release](https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md) reports exact imaginary quadratic mean 5-torsion and bounded second moment of 3-torsion. The manuscript and binary Lean archives still could not be fetched (local DNS failure for raw.githubusercontent.com; public web returned inaccessible PDFs). This study develops an independent elementary parametrization and does not identify it with Pagano's sublattice machinery or claim to reproduce his proof. No Lean toolchain here. No claims of novelty or stronger-than-literature bounds.

## 1. Exact primitive norm-fiber theorem

Let D<-4 be a negative fundamental discriminant, d=-D, s=D mod 2, w=(s+sqrt(D))/2, q=(s^2-D)/4, O=Z[w]. Write the canonical reduced primitive form of a class as f=(a,b,c), -a<b<=a<=c and b>=0 if a=c. Set r=(s+b)/2 and I=(a,w-r), a primitive integral ideal of norm a. Let p be an odd prime, g=gcd(a,d), m=a/g. For a>1, the class of I is killed by p if and only if there are integers x,y with y>0 satisfying

$$ (2x+sy)^2+d y^2=4g m^p,\qquad \gcd(y,a)=1,\qquad x+r y\equiv0\pmod a. $$

Such (x,y) is unique for a fixed canonical form. The identity a=1 is handled separately. The two exceptional fields D=-3,-4 have class number one.

**Proof.** Unique factorization of nonzero ideals in O implies a primitive ideal uses at most one prime above each split prime and no inert primes. At a ramified rational prime ell, P^2=(ell), so its exponent is at most one. Consequently g is squarefree, gcd(m,D)=1 and I=J times the product of the ramified P dividing g, with N(J)=m. Since p is odd, I^p=C K where C=g^((p-1)/2) is an integer and K=J^p times those same ramified primes is primitive of norm N=g m^p. In particular I^p is principal iff K is principal.

A primitive ideal of norm N has lattice basis (N,0),(-R,1) in coordinates (1,w) and is the kernel of evaluation w->R mod N. Here R reduces to r modulo a. The root of T^2-sT+q is uniquely lifted from modulo m to modulo m^p since its derivative is a unit at all primes of m. Modulo g the ramified root is already fixed; CRT supplies R. If K=(x+yw), the norm equation holds and x+Ry vanishes modulo N. A prime dividing both y and a would divide x as well, contradicting primitivity. For a>1 this excludes y=0; the unit group is {+1,-1}, so choose the unique positive y. Conversely suppose the displayed equations hold. Because y is invertible mod N, -x/y modulo N is a root of T^2-sT+q by the norm equation. It agrees with r modulo a. The unique lift just described therefore equals R. Thus x+yw belongs to K and its principal ideal has the same norm N, forcing equality. This proves the criterion and uniqueness.

**Eliminate b.** For each fixed d,a with g squarefree and gcd(m,d)=1, enumerate positive y and signed z with z^2+d y^2=4g m^p and z congruent to sy mod 2. Require gcd(y,a)=1 and set x=(z-sy)/2. Recover r=-x/y mod a and b=2r-s mod 2a, uniquely in (-a,a]. The norm identity implies b^2=D mod 4a, so c=(b^2+d)/(4a) is integral. Keep exactly the reduced forms with a<=c and b>=0 if a=c. This is a bijection to nonidentity p-torsion classes, by the theorem; fundamental D ensures primitivity. Therefore if F_p(D) counts these fibers,

$$ |Cl(D)[p]|=1+F_p(D). $$

The second moment is an exact count of ordered pairs of fibers sharing D, plus the two first-moment terms and the identity. This supplies a concrete arithmetic input to a tensor model, including the shared-discriminant correlation. It does not imply Haar independence.

## 2. Elementary dyadic upper bound and the residue-occupancy bottleneck

For X<=d<=2X, a<=sqrt(2X/3), and each g|a, put N=g(a/g)^p. The norm equation forces 1<=y<=2sqrt(N/X) and z^2=4N mod y^2, with gcd(y,a)=1. Dropping discriminant, parity, and reduction restrictions can only increase the count. Since gcd(y,N)=1, the root count modulo y^2 is at most 8*2^omega(y): each odd prime power has at most two unit square roots, and at the prime two divide the congruence by four when necessary (at most eight lifts). The signed z range is two intervals, each of length O(X*y^2/sqrt(N)). To see this, for X*y^2<=N use the difference of square roots; otherwise the trivial length 2sqrt(N) suffices. Counting representatives in each residue class bounds the number by O(2^omega(y)*(X/sqrt(N)+1)). If the y range is empty the contribution is zero. Summing y using 2^omega(y)<<_epsilon y^epsilon gives O_{p,epsilon}(X^epsilon*(sqrt(X)+sqrt(N/X))) per (a,g), since N<=a^p and p is fixed. Summing a<=sqrt(2X/3), g|a using the divisor bound, then dyadically summing d gives

$$\sum_{-X\le D<0\ \mathrm{fundamental}} |Cl(D)[p]|\ll_{p,\epsilon} X^{1+\epsilon}+X^{p/4+\epsilon}.$$

This is an elementary bound, weaker than established results for larger p (see Ellenberg–Pierce–Wood, *On ell-torsion in class groups of number fields*, ANT 11 (2017), Eq. 1-10, https://msp.org/ant/2017/11-8/ant-v11-n8-p01-s.pdf). It is useful because the exact term that defeats this norm-fiber route is the +1 per root: when z intervals are shorter than y^2, the congruence counting error can dominate. For p=7 the displayed bound is O(X^(7/4+epsilon)). A linear bound needs control of the actual occupied roots and the main-term average, rather than simply local root counts. An exact mean further requires evaluating the admissible (fundamental, reduced) weighted main term and its error. No such estimate is proved here. The target is distinct from the paper's uninspected method.

## 3. Exact census (no sampling)

The Python stdlib implementation enumerates canonical reduced forms once for all negative fundamental D through |D|=200000. For class number h not divisible by p^2, the p-torsion size is immediately 1 or p. Otherwise exact ideal multiplication in the integral basis and HNF followed by form reduction computes p-th powers. It pairs inverse classes for odd p; self-inverse nonidentity forms cannot have order p. Independent checks enumerate norm witnesses directly without composing forms. All p=7 rank-two fields are certified by two norm witnesses, 49 distinct reduced products, and class-number valuation exactly 2. The archive contains exact rational moments and the high-rank discriminants. At the final cutoff there are 60800 fields:

| p | first moment | second moment | rank >=2 count | rank >=2 share of second sum |
|---|---:|---:|---:|---:|
| 3 | 1.822664474 | 4.683815789 | 498 | 14.1648% |
| 5 | 1.930065789 | 7.243552632 | 84 | 11.9208% |
| 7 | 1.913026316 | 8.569473684 | 8 | 3.6866% |

For p=7, the first rank-two field in this census is D=-63499, h=49. Two forms (5,1,3175), (11,9,1445) have witnesses (249,1), (-219,35) and generate all 49 classes. Thus Cl(-63499) is isomorphic to (Z/7)^2. The eight discriminants are -63499, -118843, -124043, -149519, -159592, -170679, -183619, -185723. These are finite controls, no priority claim and no extrapolation to an asymptotic. The raw second moment is highly sensitive to rare rank-two fields: the rank-two contribution at p=7 is 8*2401/60800=0.3159210526, providing a directly measured tail contribution. The first and second surjection moments are exactly E(T-1) and E((T-1)(T-p)); for T=|Cl(D)[p]| the identity E(T^2)=1+(p+1)E(T-1)+E((T-1)(T-p)) distinguishes singleton from independent-pair fibers. At p=7 the independent-pair mean is 126/475=0.2652631579, versus the Cohen–Lenstra prediction 1. Finite bias is expected and does not falsify the conjecture.

## 4. Reproduction and next gate

From the extracted archive run `sha256sum -c SHA256SUMS`, `python arithmetic.py --test`, and `python arithmetic.py --cuts 1000 5000 10000 50000 100000 200000 > replay.json; cmp receipt.json replay.json`. The eight test groups cover known class numbers, group laws, raw HNF and norm controls, ramified content, direct b-eliminated fiber enumeration, fast count versus exhaustive powering, and moment algebra. No randomness/GPU/third-party libraries. Full census runtime about 18s and peak RSS about 0.9 GB on this host; both are machine-specific. Independent Lean and manuscript audits remain blocked. Next: use the actual manuscript to compare its sublattice conditions to the exact fiber identity, then measure dyadic residue occupancy in the region y^2 exceeds interval length and investigate averaged equidistribution at p=7. For second moments, count pairs of distinct fibers sharing D, using the independent-pair moment to remove rank-one contributions.
