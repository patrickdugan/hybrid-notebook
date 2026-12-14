# A common kernel for the fixed Hadamard carry tensor

This resolves the [exact-length span question in Section 6](https://github.com/patrickdugan/hybrid-notebook/blob/28d9df22dc2bf3d3ef2a2f1bd7ac8ddf2b3b26c6/paper/coherent_width/CARRY_ROBUST.md#6-the-remaining-fixed-h-theorem)
for the all-addition chain with the same pair of Hadamards between
every two layers.

**Theorem.** For every $L\ge 11$ the sixteen carry matrices have a
nonzero common right kernel. In particular, for every $h\ge 1$,

```math
\operatorname{span}_{\mathbb C}
\{T_{a_1}\cdots T_{a_h}:0\le a_j<16\}
\subsetneq \operatorname{Mat}_{2^L}(\mathbb C).
```

The obstruction also rules out exact operator Schmidt rank $2^L$
across every nonempty paired prefix/suffix cut at these depths.

## 1. Summing alternate output carries

Use the convention of [Carry Tensors, Section 2](CARRY_TENSOR.md#2-exact-carry-construction).
Write $T_{o,i}=T_{4o+i}$ for physical symbols $i,o$. Its row index
is the incoming carry history $c$ and its column index is the outgoing
history $d$. Both histories are listed in temporal order. For a single
adder at one bit site let

```math
A_{d,c}|x,y\rangle
=\mathbf 1_{\lfloor (x+y+c)/2\rfloor=d}\,|x,p\rangle,
\qquad p=x\oplus y\oplus c.
```

Writing $F=H\otimes H$ with normalized Hadamards, the integral tensor is

```math
T_{o,i}[c,d]=2^{L-1}\langle o|
A_{d_L,c_L} F \cdots F A_{d_1,c_1}|i\rangle.
```

Summing over one outgoing carry gives
$U_c=A_{0,c}+A_{1,c}=(I\otimes X^c)\,\mathrm{CNOT}_{x\to y}$.
Hadamards on both sides reverse the control and target and take
$X$ to $Z$. Hence

```math
F U_c F |x,y\rangle=(-1)^{cy}|x\oplus y,y\rangle.
```

In an eleven-layer interval, sum the outgoing carries at layers
2, 4, 6, 8 and 10 independently, keeping all incoming carries fixed.
Each of the five internal segments becomes the signed permutation
above. After each of the first five odd layers and its following
segment, the surviving basis pair therefore changes by

```math
(x,y)\longmapsto (x\oplus p,p).
```

Here $p$ is computed at the odd layer. The even incoming carry
affects only the sign. The sum is a coherent linear combination
of tensor columns, so it must be taken before following basis paths.

## 2. A forbidden sequence

Require the six odd outgoing carries, in order, to be

```math
(0,0,1,0,0,0).
```

The following implications hold for every choice of incoming bits.
In steps 1 through 5, the new pair $(x\oplus p,p)$ includes the
action of the signed permutation.

1. With a zero carry the new pair cannot be $10$. If $x=0$ the
   new bits agree. If $x=1$ then $y=c=0$ and $p=1$, giving $01$.
2. The next zero carry excludes input $11$. With $10$ already
   excluded, $x=0$, so the new pair is $(p,p)$.
3. A one carry on equal bits requires $11$. The new pair is
   $(1\oplus p,p)$, whose bits differ.
4. A zero carry on unequal bits forces $c=0$ and $p=1$.
   The new second bit is one.
5. A zero carry with $y=1$ forces $x=c=0$. The new pair is $11$.
6. On $11$ the outgoing carry is one regardless of $c$, contradicting
   the final zero requirement.

Thus the contracted eleven-layer physical operator vanishes for every
incoming history. In temporal tensor order, put $e_0=(1,0)^T$,
$e_1=(0,1)^T$ and $s=e_0+e_1$. The vector

```math
v=e_0\otimes s\otimes e_0\otimes s\otimes e_1\otimes s
  \otimes e_0\otimes s\otimes e_0\otimes s\otimes e_0
```

is nonzero and $T_{o,i}v=0$ for every physical input and output at
$L=11$. In the integer indexing convention, factor $j$ corresponds
to bit $j-1$ of the outgoing history, with layer 1 least significant.

At greater depth, insert this vector on **any eleven consecutive
layers** and fix the remaining outgoing bits arbitrarily. The same
zero operator occurs inside the longer product. By linearity the
other factors can be arbitrary. Every positive-length word kills
this common kernel through its rightmost factor, proving the theorem.
The normalization $M_{o,i}=2^{-L}T_{o,i}$ has no effect on the kernel.

## 3. Consequence for paired cuts

Write $L=11k+r$ with $0\le r<11$. On each of $k$ disjoint temporal
intervals use the orthogonal projector $P=I-vv^*/32$, since
$\|v\|^2=2^5$. For $Q=P^{\otimes k}\otimes I_{2^r}$ the interval
argument gives $T_{o,i}=T_{o,i}Q$ for every symbol. In particular

```math
\operatorname{rank} Q=2047^k 2^r
=2^L(1-2^{-11})^k.
```

Every nonempty prefix row $e_{\mathbf 0}^T T_{a_1}\cdots T_{a_t}$ is unchanged
by right multiplication by $Q$. The paired-cut flattening factors
through these rows, so its rank is at most $2047^k 2^r$ for any
register width. Equivalently, insert $Q$ on each internal MPO bond
and factor it through its range to obtain this smaller bond dimension.
The exact-length transfer Choi matrix is singular for every positive
length because the vectorized words lie in a proper subspace.

This upper bound need not be optimal. The proof gives no minimal
obstruction depth, and a loss of exact rank alone does not determine
the optimal number of binary crossings or the approximate spectrum.
