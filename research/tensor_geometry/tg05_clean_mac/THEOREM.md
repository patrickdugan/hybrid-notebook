# Clean modular translation with a retained quotient

## Theorem

Let $p$ be an odd prime of bit length $n\ge3$. For three **disjoint**
little-endian $n$-wire registers and $s=5n+3$ clean bits, the list emitted by
[compile_mac(p)](clean_mac.py) implements

$$
|a,b,t,0^s\rangle \longmapsto |a,b,(t+ab)\bmod p,0^s\rangle
\qquad (0\le a,b,t<p).
$$

With a public integer $c$ reduced modulo $p$, compile_mac(p,c) uses two
disjoint $n$-wire registers, at most the same scratch, and translates $t$
by $ca$. Both circuits have $O(n^2)$ native X, CX and CCX gates. Reversing
the list (sequence with subtract=True) translates by the negative of the
same amount. Inputs need only be canonical, including a nonzero accumulator
or equal values on separate wires. Overlaps are rejected. There is no
aliased square-accumulate operation in this contract.

Every emitted gate toggles a distinct target conditional on zero, one or two
other wires. Each is an involution on *all* bit strings. Composition therefore
gives a global permutation even on dirty or noncanonical inputs. The stated
arithmetic and scratch guarantee applies only on the promised subspace and
extends there by linearity. No measurement, reset or postselection occurs.

## Ripple and clean modular adder

In the frozen [ripple](../tg04_qpeak/arithmetic.py), let $x,y,d$ be the
addend, target and incoming carry at one position. Two CXs put $y\oplus x$
and $d\oplus x$ on the latter two wires. A CCX writes
$x\oplus((y\oplus x)(d\oplus x))=\operatorname{maj}(x,y,d)$ into the
addend wire. This is the next carry. The top carry may be XORed out by one
CX. Descending, the matching CCX recovers $x$, a CX recovers $d$, and a CX
from $d$ finishes $y\oplus x\oplus d$. Thus the addend and initial zero
carry return exactly. A length-$m$ ripple costs $2m$ CCX and $4m$ CX plus
the optional top CX. With an external control each ordinary CX becomes CCX
and each CCX becomes three CCXs (compute two controls' AND, use, undo).
The helper starts and ends zero, giving $10m$ CCX for a controlled ripple
without carry output.

For a target $u$ and fixed addend $v$, reversing addition with carry output
gives $(u-v)\bmod 2^m$ and XORs the carry of adding $v$ back, exactly
$[u<v]$. Ordinary addition restores $u$. This comparator works with any
initial flag. The [seed](adder_seed.py) uses $m=n+1$ and does the following.

1. Load $p$ by X gates. Add the zero-extended $r$ to the zero-extended
   target, obtaining $S=r+t<2p<2^m$.
2. Compare to $p$ by the borrow pair above, then complement the initially
   zero flag. It holds $f=[S\ge p]$.
3. Conditionally subtract $p$ by the reversed controlled ripple. The result
   $R=S-pf$ is canonical, so its high bit is zero.
4. Compare $R$ to $r$ into the same flag. With no reduction $R=r+t\ge r$.
   With reduction $R=r+(t-p)<r$. Hence $[R<r]=f$, which erases the flag.
   Unload the unchanged modulus.

The ordered scratch is target high, shared top padding, $n$ modulus bits,
carry, flag and control helper. The top padding extends $r$ and $p$ on
different calls and is restored by every ripple. Five ordinary ripples
(two carrying out) and one controlled ripple cost $20m$ CCX, $20m+2$ CX
and $2\,\mathrm{popcount}(p)+1$ X including load, complement and unload.

## Compute, translate, uncompute

Use $w=2n$ for two inputs. For $2\le c\le p-2$ take
$w=\mathrm{bitlength}((p-1)c)\le 2n$. Let $h=w-n+1$.
After the ports, allocate in this exact order.

| Register | Wires | At entry to the adder |
|---|---:|---|
| Product $D$ | $w$ | canonical residue in low $n$, upper zeros retained |
| Quotient $J$ | $h$ | all decisions retained |
| Constant $K$ | $w$ | zero |
| Ripple carry | 1 | zero |
| Controlled-gate helper | 1 | zero |
| Extension | $\max(0,n+5-w-2)$ | zero, untouched by compute |

For each shift $j=0,\ldots,n-1$, condition on the separate $b_j$ and add
$2^j a$ into $D$ using the first $w-n$ clean wires of $K$ as $j$ low and
$w-n-j$ high padding. For a public multiplier, emit ordinary additions
only at its set bits. All required shifts fit because
$(p-1)c\ge 2^{n-1+\lfloor\log_2 c\rfloor}$. Partial sums are nonnegative
and bounded by the final product $d<2^w$. The padding, source, carry and
helper return after each term.

For $k=h-1$ down through zero load $K=2^w-p2^k$ with X gates. Add $K$ to
$D$ with overflow into fresh $J_k$, then reverse an ordinary addition.
This restores $D$ and sets $J_k=[D\ge p2^k]$. Add $K$ controlled by $J_k$
and unload $K$. The update subtracts $p2^k$ exactly when possible. Before
the first step $D<2^w\le p2^h$. A step taking $D<p2^{k+1}$ leaves
$D<p2^k$. Thus $D=d\bmod p$ and $J=\lfloor d/p\rfloor$. No constant,
carry or helper retains data.

Call this entire prefix $U$. Map the seed's source to $D[0:n]$ and its
target to $t$. Remap its scratch in the stated order to the first $n+5$
wires of (constant, carry, helper, extension). This is a static reuse of
the same physical wires. No product or quotient wire is scratch for the
adder. The adder restores $D$, preserves $J$ and zeroes its pool. Unused
pool wires stayed zero. Consequently $U^{-1}$ sees the exact output of $U$
on every wire it touches, independently of the changed accumulator. It
restores the original operands and clears the entire workspace. In time
order the inverse is $U$, reversed adder, $U^{-1}$.

For $c=0$ emit the empty list. For $c=1,p-1$ use just the forward or
reversed seed, respectively. The separate $p=3$ two-input fallback extends
the pool by one bit and costs 14 scratch. It lies outside the theorem.

## Resources

The two live stages need $2w+h+2$ and $w+h+n+5$ wires beyond the ports.
Their maximum is $\max(3w-n+3,2w+6)\le 5n+3$ because $w\le2n$ and
$n\ge3$. For two inputs equality holds. No uncharged borrowed wires occur.

For the prefix, write $L=\sum_{k=0}^{h-1}\mathrm{popcount}(2^w-p2^k)$.
The exact gate ledger follows from the ripple counts.

| Prefix component | CCX | CX | X |
|---|---:|---:|---:|
| Two-input product | $10wn$ | 0 | 0 |
| Public product instead | $2w\,\mathrm{popcount}(c)$ | $4w\,\mathrm{popcount}(c)$ | 0 |
| Reduction | $14wh$ | $(8w+1)h$ | $2L$ |

Double the appropriate product and reduction rows and add one seed.
In particular the two-input CCX count is $96n^2+76n+20$.
All counts are quadratic at most since $L\le wh$. Compilation generates
$O(n)$ shifts and comparisons with $O(n)$-bit public constants, emitting
the listed gates and their reversals directly. This is polynomial public
work in $n$ for a coefficient supplied as a residue (plus input reduction
time for an unreduced integer). No enumeration is used in generation.

## CFS interface and lifetime proof

The [policy](candidate.py) keeps the original
[ordered updates](../tg04_qpeak/rcb_reversible.py), including the inverse
and the option to omit X at the terminal phase boundary. Its call ledger is

| Update | Target contract | Scratch after ports |
|---|---|---:|
| xor_mul | arbitrary binary XOR | $5n+3$ |
| xor_sub | arbitrary binary XOR | $2n+6$ |
| xor_scale | arbitrary binary XOR | $0$, $2n+6$ or $3w-n+3$ |
| add | canonical translation | $n+5$ |
| scale_add | canonical translation | $0$, $n+5$ or $\max(3w-n+3,2w+6)$ |
| mul_add | canonical translation on distinct ports | $5n+3$ |

Initially the selected point and source are canonical and all eight
temporaries and requested outputs are zero. Sums and differences preserve
canonical residues. The first products write fresh t0, t7, t1, then t2,
t3 and t4, restoring each temporarily translated operand pair. The first
scale writes fresh t6 and the subtraction writes fresh t5. Let $u$ denote
the pre-subtraction t6 and $v$ the original t7. After the Y3 and X3
initial products the schedule clears t5 by $(v-u)+(u+v)-2v=0$. It erases
t7 by repeating its original product. The next two XOR scales thus write
fresh t7 and t5. Remaining output translations use canonical accumulators,
and Z3 is initialized by a fresh XOR product. No output feeds a temporary.
Reverse non-output updates retrace those states, including matched XOR
erasures. Removing the two X3 writes changes no operand used elsewhere.
The full inverse takes exactly the computed target back to zero. This is
a fresh-point contract, distinct from a binary XOR point oracle.

For nonidentity public selections, XY uses $2n$ bits and Z uses $n-1$
high zeros and the live scalar control as low bit. Each macro restores that
control before returning. Charge it once in the scalar register. With $8n$
temporary bits and the maximum arithmetic pool the additional live count
is $(3n-1)+8n+(5n+3)=16n+2$. The identity-public-point branch with a
separate Z has one extra bit and is absent from these doubling chains.
Readout is unchanged and has its own ledger. The fixed peak and frontier
are finite results in [RESULTS.md](RESULTS.md), separate from the theorem.
