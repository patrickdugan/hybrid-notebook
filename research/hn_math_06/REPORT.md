# HN-MATH-06: finite certificate horizons and sparse witness sets

Status: HN_MATH_06_LEAN_VERIFIED / EXACT_REGRESSION_PASS.
Parent: 4b2537c8b762396378e3cac602b95baf0ed5666a.
This is generic mathematical logic concerning abstract predicates.
The work formalizes the distinction between existence of a finite
certificate, its size, and the time needed to discover one. It does
not prescribe a search procedure for an application.

## 1. Exact least observational horizon

Let S be a finite candidate set and P(c,n) an arbitrary proposition
for each candidate and natural-number test. Write

    G(c)       := forall n, P(c,n)
    G_H(c)     := forall n < H, P(c,n)
    B          := {c in S : not G(c)}
    f(c)       := min {n : not P(c,n)}  for c in B.

Classical excluded middle and well-ordering give f(c) for each bad
candidate. Define H_* = max_{c in B}(f(c)+1), taking the maximum
over the empty set to be zero. Then

    (forall c in S, G_H(c) iff G(c)) iff H >= H_*.

For the forward implication from the numerical bound, a bad candidate
fails a test in the prefix. For the converse, if H is too small,
choose a bad candidate with f(c)>=H. By minimality of its first
failure, that candidate passes every test in the prefix.

This proves the existence and exact value of the least finite
exhaustive-prefix horizon. It is a finite-class compactness statement
for predicates, not a result about computational complexity of proof
search. Each candidate can require an unbounded amount of computation
to establish its universal validity.

## 2. Sparse finite certificates

Let T = {f(c): c in B}. Then

    |T| <= |B| <= |S|,
    T subset {0,...,H_*-1},
    forall c in S, (forall n in T, P(c,n)) iff G(c).

Every invalid candidate has its chosen first failure included;
every valid candidate passes any test. The finite witness set can
therefore have far fewer elements than the full prefix.

The upper bound |B| is sharp: take S=Fin(k), with P(c,n) true exactly
when n differs from the natural value of c. Each test eliminates one
candidate and every candidate is invalid. Any separating test set
must contain the entire range 0,...,k-1.

First-failure selection need not minimize the number of distinct tests:
different invalid candidates can share a later failure. The minimum
cardinality question for a given finite incidence relation is a set
cover problem. No efficient minimum-cover algorithm is asserted.

## 3. Limits of effective search

Even one candidate has arbitrarily late first failure. For
P(unit,n) := (n != L), the exact horizon is L+1. Hence class size
alone cannot bound the horizon. In an infinite class of candidates
c in N with P(c,n) := (n != c), every candidate has a finite
counterexample, yet no uniform finite prefix separates all invalid
candidates. This distinguishes pointwise and uniform quantifiers.

The classical definitions badSet and firstFailure deliberately use
classical selection. They are not claimed computable from arbitrary
program descriptions. For a computable sequence of decidable tests,
a uniform computable horizon covering every program description
would decide whether a program ever halts: take a singleton
candidate and P(unit,n) asserting that a fixed program has not halted
within n steps. A finite prefix bounded by that uniform horizon
would decide the universal nonhalting predicate. The halting
undecidability theorem therefore rules out that general effective
claim. This is a standard analytic consequence of undecidability;
the Lean companion does not formalize machine semantics.

Similarly, sound complete proof enumeration for a recursively
axiomatized theory semidecides derivability. Completeness alone
supplies no computable uniform bound on the length of proofs of
valid inputs. A sound, complete decision procedure needs further
hypotheses (for instance a decidable restricted fragment or both
affirmative and negative finite witnesses). No claim is made
about the truth of any unproved mathematical conjecture.

A separate Lean lemma bounds consecutive strict drops in a chain
of finite sets: |S_n|+n <= |S_0| if S_(k+1) is a strict subset
of S_k for every k<n. Cardinality controls strict decreases,
whereas arbitrarily long plateaus can separate those decreases.

## 4. Regression

The exact checks cover first-failure profiles for up to five
candidates and horizons up to six, including empty classes and
universally valid candidates. A second suite enumerates every
finite failure relation with at most four candidates and four
test coordinates, compares separating-set validity against
coverage of the nonempty failure sets, and checks the minimum
possible cardinality by exhaustive enumeration of the small
test sets. All calculations are exact integers.

| Check | Count |
| --- | ---: |
| First-failure profiles | 34,643 |
| Exact prefix-horizon comparisons | 254,099 |
| Sparse classification comparisons | 166,404 |
| Sparse set strictly smaller than prefix | 29,823 |
| Small finite failure relations | 74,963 |
| Finite test-subset comparisons | 1,157,359 |
| Minimum witness-cardinality controls | 74,963 |
| First-failure set not minimum | 35,070 |
| Disjoint failure-set sharpness cases | 1,279 |

The delayed-singleton and infinite-class controls also pass.
These finite checks are independent illustrations; the general
claims follow from the stated arguments.

## 5. Formal verification and reproduction

23 declaration targets in FiniteCertificates.lean. The strict
gate is standalone Lean 4.28.0, Mathlib
fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42 and the standard
propext, Classical.choice, Quot.sound axiom allowlist.
All 23 declaration targets passed strict verification.

    node research/hn_math_06/exact_regression.mjs > /tmp/finite-certificates.json
    cmp /tmp/finite-certificates.json research/hn_math_06/receipt.json
    bash research/hn_math_06/verify.sh /path/to/pinned/mathlib

The parent weighted serial-cut gate passed five new declarations
and 66 dependency targets (run 49397700500). The preceding accepted cumulative count was 278. With the new gate, the count is 301.

## Verified checkpoint

[Workflow 49400137764](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49400137764) passed all 23 targets and the exact regression at 3534e2ea0b61289e8c066c4967382d0b5695866c. [lean_receipt.json](lean_receipt.json) records the source and axiom reports. The computability limitation involving the halting problem remains analytic.
