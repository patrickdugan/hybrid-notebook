# CL-TENSOR-18: dual defect cubics and multi-defect counting

Status: **DUAL_HESSIAN_EXACT / TWO_DEFECT_DIVISOR_REDUCTION / THREE_DEFECT_FIBERS_BOUNDED / GENERIC_MATCH_OPEN**.
Parent: CL-TENSOR-17, `deb241609e0a76f488cd718273347cd7cc1f0539`. This continues the balanced unit-cofactor square-leading 7-torsion sector on the same well-rounded charts, using the lower sixth-power congruence. The new results are written proofs with exact computational checks, not Lean certification or independent peer review. No generic balanced-sector bound or full class-group average is claimed.

## 1. Exact dual defect cubic and Hessian identity

Retain D=t^3, x=r/s mod D, the prime lattice basis P=((u,v),(w,z)) and coefficient lattice basis C, with determinants epsilon_P D and epsilon_C D (signs epsilon_P,epsilon_C in {+1,-1}). Write h=gcd(a,b), A=a/h, B=b/h, K=k/h. The unit-cofactor hypothesis gives gcd(h,D)=1, so K is an integer and

    A r^2+B s^2=K D^2, gcd(A,B)=gcd(r,s)=1, gcd(ABrs,D)=1.

Write p=P^(-1)(r,s), c=C^(-1)(A,B). For a normalized cubic G in the CL-16 root lattice Lambda, the physical cubic F=(epsilon_P/D) G(adj(P)(U,V)) determines the physical matrix (the four coefficients of F in row order). The coordinate matrix R(G) is obtained by conjugating from P to C. The CL-17 defect is ell(G)=det(c,R(G)p)/D. It is integer-valued on Lambda. Because D Z^4 is contained in Lambda, the four coefficients E_i of D ell are integers in the ambient normalized-cubic coefficient coordinates. Define the binomially weighted dual cubic

    H(U,V)=E_0 U^3+3E_1 U^2 V+3E_2 U V^2+E_3 V^3.

**Theorem A.** Set H0=(-Br)U^3-3Bs U^2V+3Ar UV^2+As V^3. Then

    H=(epsilon_P epsilon_C/D^2) H0(adj(P)^T(U,V)).       (1)

The inverse is H0=(epsilon_C/D) H(P^T(U,V)). In particular H recovers the positive primitive tuple (r,s,A,B) exactly. Indeed the unweighted four coefficients of H0 are (-Br,-Bs,Ar,As); their column gcds recover r and s, and division recovers A and B.

Proof: write F with coefficients f0,f1,f2,f3. Its physical action on (r,s) is (f0 r+f1 s,f2 r+f3 s). Changing from the physical coordinates to C divides a determinant by epsilon_C D. Thus ell(G)=epsilon_C(-Br f0-Bs f1+Ar f2+As f3)/D^2. Substitute F from the cubic jet correspondence. The binomially weighted coefficient dual of substitution by adj(P) is substitution by its transpose, by the binomial theorem. Multiplying ell by D yields (1). The inverse follows from adj(P)^T P^T=epsilon_P D I and homogeneity of degree three. No denominators are being rounded; integrality follows from D Z^4 contained in Lambda, and the explicit formula is checked by exact division in the code.

Use the quadratic Hessian convention

    Hess(F)=(f1^2-3f0 f2) U^2+(f1 f2-9f0 f3)UV+(f2^2-3f1 f3)V^2.

Define the integral positive definite quadratic

    Q(U,V)=[B(zU-vV)^2+A(-wU+uV)^2]/D.

Then the following are exact:

    Hess(H)=9 K D Q,
    Disc(Q)=-4 AB,
    gcd(coefficients(Q))=gcd(2,D),
    Disc(H)=108 AB K^2 D^2.                             (2)

For the proof, direct expansion gives Hess(H0)=9(Ar^2+Bs^2)(B U^2+A V^2) and Disc(H0)=108 AB (Ar^2+Bs^2)^2. The Hessian of a cubic is -1/4 the determinant of its second-derivative matrix. Under substitution by a matrix M and scaling the cubic by c it transforms by c^2 det(M)^2, while the discriminant transforms by c^4 det(M)^6. Equation (1) and the exact carry then give both identities. The discriminant of Q follows by the quadratic change-of-variable rule. To see its content, first use P0=((D,0),(x,1)), whose columns generate the prime lattice. In this basis Q has coefficients ((B+A x^2)/D,-2Ax,AD). The first is integral by the chart equation. At primes dividing D other than 2 the middle coefficient is a unit; at 2 dividing D it has valuation exactly one. Write r=xs+DJ and L=(B+A x^2)/D. Reduction of the carry modulo D^2 gives Ls+2AxJ=0 mod D, since s is a unit. In particular L is even when D is even. At primes not dividing D the primitive diagonal form remains primitive after the invertible change of variables and division by D. Replacing P0 by P uses a unimodular integer substitution and preserves integrality and content. Thus (2) holds for even and composite D as well.

Consequently the dual cubic records the primitive carry and cofactor product without separately recovering the tuple:

    K=gcd(coefficients(Hess(H)))/(9D gcd(2,D)),
    AB=Disc(H)/(108 K^2 D^2).

For a full witness k=4t, this also specifies the only possible h=4t/K. For a lower witness the scaling interval must still be imposed.

**Good carry primes.** If l>=5 is prime, l does not divide D and l^e exactly divides K, H is primitive locally at l: H0 is locally primitive by gcd(A,B)=gcd(r,s)=1 and l not dividing 3, and the change in (1) is locally invertible. The Hessian is zero modulo l^e and nonzero modulo l^(e+1). At least one of the first and last cubic coefficients must be a unit, since otherwise both middle coefficients vanish modulo l by the Hessian identities. After interchanging U,V if necessary, write the unit leading coefficient as d and let q=H_1/(3d) mod l^e. The first and middle Hessian identities force H_2=3d q^2 and H_3=d q^3 mod l^e. Hence H is exactly a unit times a linear cube mod l^e and cannot be such a cube mod l^(e+1). This is an additional exact congruence on defect covectors at the good prime-power factors of the primitive carry. It is particularly relevant to the stronger lower count; full witnesses have K=4t/h and no good carry primes outside t.

## 2. Two nonzero defects: cancellation and restricted multiplicity

Fix an eta-well-rounded chart and a deterministic finite list of pairs of linearly independent scalar lifts R_i=R(G_i) of polynomial height (the list must depend on the chart, not the witness; the experiment uses the six pairs of a reduced basis). Let lambda_i be the scalar residues mod D, d_i=ell(G_i). When (d_i,d_j) is nonzero put

    g=gcd(d_i,d_j), (m,n)=(d_j/g,-d_i/g),
    S=m R_i+n R_j, lambda_S=m lambda_i+n lambda_j mod D.

This gives det(c,Sp)=0 over the integers, even if both original defects are nonzero. Linear independence ensures S is nonzero. If lambda_S is a unit, CL-17 Theorem A applies after stripping the content of S. If both defects vanish we may instead use one of the two original lifts when its scalar is a unit. In the following bounds include this zero-zero case only under that unit condition.

**Theorem B.** With h<=H_cap, the number of witnesses in such a chart admitting a cancellation with max(|m|,|n|)<=L and a unit scalar is O_(eta,epsilon)(H_cap (1+L)^2 T^epsilon), for a bounded number of fixed polynomial-height pairs and L of polynomial height. Proof: there are O((1+L)^2) possible coprime integer pairs. Each fixes the matrix S before the witness is counted, so CL-17's divisor bound gives O_eta(tau(|det S_prim|)) primitive matches, uniformly O_(eta,epsilon)(T^epsilon). A primitive match has at most H_cap positive scalings; the zero-zero case contributes a bounded number of other matrices. This does not require the cancellation cubic to be separable.

By the CL-17 separable chart count, if the chart also admits any separable normalized cubic of height <=B0, the aggregate of this restricted family for t~T is

    O_(eta,epsilon)(H_cap (1+L)^2 B0^5 T^(1+epsilon));

on prime t and B0<=c0 T it is O_(eta,epsilon)(H_cap (1+L)^2 B0^4 T^(1+epsilon)). As usual polynomial-height bounds are fixed and logarithms are absorbed in epsilon. With bounded H_cap and L, the linear ranges B0<=T^(3/5-delta) and B0<=T^(3/4-delta), respectively, hold for every fixed positive delta. These are restricted families, not statements that a generic witness admits a small cancellation ratio.

### Joint surjectivity and the composite obstruction

For any integral basis G_i of Lambda, ell is onto Z and lambda is onto Z/D. More strongly (ell,lambda) is onto Z x Z/D: R=D M has zero scalar and ell(R)=det(c,Mp); as p and c are primitive, the integer coefficients of this latter functional have gcd one. Starting with any scalar lift, adding a D M therefore attains any desired defect. It follows that

    gcd(D, {d_i lambda_j-d_j lambda_i : i<j})=1.       (3)

Indeed reduction modulo every prime divisor of D gives a rank-two map. If t is prime there is a pair with unit minor, and its normalized cancellation has unit scalar, since g is coprime to t. This proves existence of some two-basis-vector unit cancellation at prime t, without a small ratio guarantee. At composite t one cannot conclude that any single minor is a unit. The abstract example D=6, defects=(3,0,4,0), scalars=(0,3,0,4) has jointly surjective reductions, but each minor is nonunit mod 6. This example is an obstruction to that inference from surjectivity alone, not a construction of an arithmetic chart with no unit cancellation.

## 3. Three defects bound a primitive fiber without a divisor loss

**Theorem C.** Fix any three linearly independent matrices in the scalar-lift lattice of one chart. For prescribed values of their three integer defects there are O_eta(1) primitive matched pairs in the balanced chart boxes, for all sufficiently large t. No scalar needs to be a unit. Consequently if a witness has a triple of defects in [-L,L]^3 for one of a bounded number of preselected independent triples, the number of actual witnesses with h<=H_cap in the chart is O_eta(H_cap(1+L)^3).

Proof: flatten matrices in column order and define the primitive rank-one tensor W=(-p_1 c_2,p_1 c_1,-p_2 c_2,p_2 c_1), whose contraction with R is det(c,Rp). Prescribing the three contractions restricts W over Q to an affine line. The equation W_0 W_3-W_1 W_2=0 has at most two points on that line unless it vanishes identically. Every primitive integral nonzero rank-one tensor has primitive factors unique up to simultaneous sign (recover the primitive row direction and its integer multipliers). Positivity fixes the sign.

If the entire affine line has rank at most one, all its nonzero tensors have a common row or a common column direction. To verify this, two rank-one matrices u v^T and u' v'^T with neither factor parallel have a sum of rank two; more generally the determinant along their affine line is proportional to det(u,u')det(v,v') times s(1-s). In the proportional case the line has both factors fixed, and primitive tensors admit only two signs. Otherwise the common direction fixes one primitive factor. For a fixed p the unit-digit chart equation w=-2xz mod D determines the projective coefficient residue; two bounded primitive coefficient vectors in that same residue have determinant divisible by D but magnitude O_eta(t), so must be equal up to sign. For a fixed c, that equation has at most gcd(2,D)<=2 solutions for the prime digit z, since x is a unit; each determines a projective prime residue. Two prime vectors in the same residue have determinant divisible by D but magnitude O_eta(t^2)<D for sufficiently large t. Thus there are at most two primitive pairs in this case as well, up to the sign and orientation conventions. The bound follows by counting possible defect triples and scalings. It uses the actual modular chart and the balanced height boxes; a rank-one line alone can have many integer points.

Summing over charts with a separable anchor of height <=B0 gives O_(eta,epsilon)(H_cap(1+L)^3 B0^(5+epsilon) T log^2(2T)). For prime t and B0<=c0 T the bound is O_eta(H_cap(1+L)^3 B0^4 T), by CL-17's prime-modulus root count. In particular, prime-t charts with B0=O(T^(3/4)) and bounded H_cap,L satisfy the desired linear O(T^4)=O(X) estimate on this restricted triple-defect family, without a divisor-bound epsilon loss. The independent triples may be chosen from any deterministic chart basis; they do not need to have separable cubics or unit scalars. No generic small-defect triple is proved to exist.

## 4. Exact finite audit

The standard-library audit authenticates the parent lower tuples, rather than rerunning the parent 178,926,732 prime-pair/t instances. It verifies the dual formula and inverse, the Hessian content, both discriminants, and every good carry prime-power cube certificate on all 7,607 lower tuples (59 full). For 4,372 well-rounded tuples (33 full), it constructs the deterministic exact LLL basis of Lambda, independently verifies four defect contractions and Cramer's rule reconstruction of E, checks joint minors and the six cancellations, and intersects the four possible three-defect lines with the rank-one cone. No numerical root approximations or randomness are used.

| X | lower | well-rounded | any unit basis pair | min unit ratio <=4 | min unit ratio <=8 | some triple max defect <=8 |
|---:|---:|---:|---:|---:|---:|---:|
| 2^24 | 37 | 22 | 21 | 5 | 6 | 0 |
| 2^26 | 150 | 70 | 70 | 7 | 12 | 0 |
| 2^28 | 485 | 298 | 297 | 31 | 47 | 2 |
| 2^30 | 1710 | 1007 | 990 | 95 | 170 | 27 |
| 2^32 | 5225 | 2975 | 2937 | 206 | 348 | 28 |
| total | 7607 | 4372 | 4315 | 344 | 583 | 57 |

The first two empty windows are in the receipt. All 1,143 well-rounded prime-t witnesses have a unit pair as predicted by (3). In total 4,314 witnesses have a unit cancellation using two nonzero defects; all 33 well-rounded full witnesses do. There are 18,421 unit cancellation certificates, counting pairs. The ratio <=8 family contains four full witnesses; the triple <=8 family contains none. These ratios and defects are diagnostics, not counts satisfying the additional asymptotic anchor-height hypotheses. The smallest normalized heights among the tested pair cancellations are <=ceil(t^(3/4)) for 89 witnesses and <=t for 358; these are only the selected pair cancellations, not exhaustive alignment-lattice enumeration or new coverage beyond CL-17.

There are 9,263 good carry prime-power certificates, 17,488 basis defect certificates, and 4,372 joint-surjectivity certificates. Across the 17,488 selected triple lines, 375 have only the known rational rank-one solution and 17,113 have a second distinct rational solution; none is a degenerate rank-one line. Of the second solutions, 231 are integral, 154 primitive integral, and just two pass the additional positivity, distinct-prime, unit and lower-modular checks. The latter diagnostic does not enforce the original balanced boxes or scaling interval and is not a count of additional actual witnesses. The finite sparsity does not imply a generic aggregate bound.

## 5. Reproduction and limitations

The four unittest groups check exact dual/Hessian identities against direct small chart enumeration, local scalar cubes, rank-one intersections against exhaustive small primitive pairs, and the unit-minor lemma including its composite obstruction. Run `sha256sum -c SHA256SUMS` and `python study.py -v` in this directory. The parent source and cache files are copied byte-for-byte from CL-17 (its study.py is renamed alignment_parent.py). The complete receipt consists of the four successful constituent commands:

    python study.py --receipt 16 20 > empty.json
    python study.py --receipt 24 26 28 > small.json
    python study.py --receipt 30 > cut30.json
    python study.py --receipt 32 > cut32.json

Each command loads and authenticates the complete parent cache. Combine the four `windows` lists in order, preserving the scope string and using `json.dumps(...,sort_keys=True,indent=2)+'\n'`, to reproduce receipt.json. The monolithic command `python study.py --receipt` timed out twice in the tool runtime even though the separate constituents completed. No full monolithic replay is claimed. The inherited independent largest lower-carry reference remains incomplete; Lean certification and upstream DeepMind manuscript verification remain outstanding.

The generic count sum_(t~T) N6(t)=O(T^4) remains open. The new dual Hessian identity imposes exact carry-prime cube constraints on a primitive rank-one defect covector; the two- and three-defect theorems prove restricted multiplicity bounds. They do not bound the number of generic defect values or force enough of them to be small. A useful next gate is to count the admissible primitive defect covectors inside the dual root lattice by their Hessian content and prescribed discriminant, retaining the rank-one constraint, rather than infer equidistribution from the finite cancellation rates. Full bounded 7-torsion average remains unproved.
