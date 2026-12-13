# From tensor price to coherent qubit-time

**A positive bound needs a quantum task and a clock.** If a device may report samples from a known finite distribution, its coherent storage cost can be zero. If it must return a register through a specified interface to a trusted measurement, the distribution can force quantum memory even with unrestricted intermediate measurements and classical records.

This note uses the normalized Strassen spectral point on a two-time tensor. Its value is matrix rank. Apply it to each pure Kraus branch, round its logarithm up to binary wires, then optimize over all mixtures consistent with one terminal total variation (TV) budget. This order is essential.

$$
\mathbb{E}\,V=\mathbb{E}\int_0^\tau Q_{\mathrm{live}}(t)\,dt\ \geq\ L\,R(T,\varepsilon)
$$

Here $L$ is a minimum residence time on every run. The task $T$ specifies the input, admissible channel, trusted measurement and target law. For a predetermined allocation, the expectation can be dropped and the maximum branch rank determines the storage requirement.

### Order-17 result

The test uses both Fourier labels of the public Legendre phase example. The arithmetic interface must preserve every computational-basis label. Intermediate measurements, classical feed-forward and arbitrary channel implementations are allowed inside that interface.

| Quantity | Certified result |
|---|---|
| Least fixed memory at TV 0.001 | 68 dimensions, or 7 binary qubits |
| Best TV with 6 qubits | 0.011437007 to 0.011437013 |
| Least mean qubits at TV 0.001 | 6.206726591 to 6.206726601 |
| Least mean qubits at zero TV | 6.309092172 to 6.309092179 |

These are storage optima with ideal endpoints. They lower-bound more expensive implementations with the same interface. At the 128-wire checkpoint cap, serial arithmetic takes at least 3,657,905 logical ticks. The fixed-memory witness gives **25,605,335 qubit-ticks**. The exact minimum in the specified checkpoint graph is **406,475,474 qubit-ticks**.

### What the gap means

The tensor witness identifies information that must survive. The compiler also pays for point registers, reversible field arithmetic and cleanup. The experiment neither certifies a 128-qubit requirement from the Fourier law nor predicts physical execution time. A separate hidden input check can replace the exact preservation promise.

## The spectral conversion

### Circuit model

Use a finite adaptive circuit with a quantum input supplied once and a quantum output delivered once. Every branch terminates. Include all outcomes, even failures. Between these endpoints, all quantum communication from past to future must cross the counted memory at almost every time. Count idle wires, ancillas, in-flight systems and quantum environments that are reused. Fresh independent ancillas and arbitrary classical records are allowed. There is no free entangled link across time.

Assume finitely many instruments with finite outcomes and a piecewise constant wire allocation. Delivery occurs after at least $L>0$ on each run. The input is unavailable again. A trusted verifier measures the output, possibly with a reference it has retained. Its measurement and private systems lie outside the clock.

### Why this is a Strassen price

A normalized spectral point $F$ is monotone under local linear maps, additive on direct sums and multiplicative on tensor products. On two complex tensor legs every nonzero matrix of rank $r$ is locally equivalent to the $r$-term diagonal tensor. Normalization and additivity give $F(K)=r$. With legs at times zero and $L$, the price is $L\log_2 F(K)$. This special case needs no multipartite existence theorem.

Refine all outcomes, mixed initializations and discarded environments into pure Kraus histories $h$. A nonzero history gives a linear map $K_h$ from input to output. This refinement is mathematical. A controller need not observe the hidden indices. Fixing them removes every classical branch choice. At each cut the map factors as $K_h=B_{h,t}A_{h,t}$ through dimension at most $2^{Q_h(t)}$. Thus

$$
b_h=\lceil\log_2 F(K_h)\rceil\ \leq\ Q_h(t),\qquad V_h\ \geq\ L b_h .
$$

Average with the actual branch probabilities and minimize over valid channels and Kraus decompositions meeting the terminal law. This gives $R(T,\varepsilon)$. Deterministic allocation requires the maximum over branches of positive probability. For adaptive runs a mean bound also bounds the worst case. Individual runs may cost less. A proven branch duration $L_h$ allows charging $L_h b_h$ before averaging.

### More than two times

For an explicit branch tensor network, place event legs at their times. A compatible spectral price charging a dimension-$d$ wire from $u$ to $v$ at $|v-u|\log_2 d$ is bounded by the sum of those charges. The network tensor is obtained by local restrictions of the product of wire tensors. This argument requires a valid network for the task, a ledger containing every such wire, and smoothing over compatible branch ensembles. A general spectral point need not have this calibration.

## A tight formula for storage

### The task

Let $G$ be a finite abelian group of size $N$. Supply the uniform pure superposition over its labels. Require that the same channel maps each basis projector $|x\rangle\langle x|$ to itself. This is an input-output promise only. Internally the registers may change, move or disappear. A trusted device applies the unitary Fourier transform $U$ and reports the full measurement result. For a unit vector $v$, write $m(v)=|Uv|^2$ entrywise and $s(v)=|\mathrm{supp}(v)|$.

For target $p_*$, let $\mathcal{A}$ contain all finite ensembles $(w_i,v_i)$ of unit vectors with nonnegative weights summing to one and

$$
d_{\mathrm{TV}}\left(\sum_i w_i m(v_i),p_*\right)\leq\varepsilon,\qquad
d_{\mathrm{TV}}(p,q)=\frac{1}{2}\sum_y|p_y-q_y|.
$$

**Theorem.** Minimum mean binary storage per unit time and minimum fixed dimension, respectively, are

$$
R=\inf_{\mathcal{A}}\sum_i w_i\lceil\log_2 s(v_i)\rceil,\qquad
D=\min_{\mathcal{A}}\max_{i:w_i>0}s(v_i).
$$

Consequently $\mathbb{E}V\geq LR$ and a common allocation has $V\geq L\lceil\log_2 D\rceil$. Both bounds are tight for a delay of length $L$ with ideal instantaneous encoding and decoding. Empty feasible sets mean impossibility.

### Proof

For each $x$, the positive sum of the outer products of $K_h|x\rangle$ equals the rank-one projector onto $x$. Every term has range in that line. Thus each $K_h$ is diagonal. If $d_h$ is its diagonal, the normalized output on that branch is $v_h=d_h/\|d_h\|_2$, with probability $\|d_h\|_2^2/N$. The two-time tensor has rank $s(v_h)$. The cut inequality proves necessity.

Conversely, for each atom and translation $z\in G$ use the diagonal Kraus map

$$
K_{i,z}|x\rangle=\sqrt{w_i}\,v_i(x-z)|x\rangle .
$$

Summing the squared entries over all $i,z$ gives one at every $x$. Thus the maps preserve the basis, and each branch occurs with probability $w_i/N$ on the uniform input. Translation changes only Fourier phases. Encode the nonzero output coordinates into $s(v_i)$ slots as part of the instrument, record $(i,z)$ classically, hold the code and decode by an isometry. This proves sufficiency, including trace preservation. Compactness follows by taking the convex hull of the finite union of normalized support-bounded sets with each allowed binary cost attached.

## The order-17 Fourier witness

### The complete target law

Take $G=\mathbb{Z}_{17}^2$. On $y^2=x^3+2x+4$ over $\mathbb{F}_{11}$ use $P=(0,2)$ and $Q=(8,9)=3P$. Let $g(j)$ be the Legendre character of the affine $y$ coordinate of $jP$, with value $+1$ at infinity. After ideal phase arithmetic the amplitude on $(a,b)$ is $g(a+3b)/17$. The test is on valid scalar labels. Arithmetic replay additionally checks the padded basis.

Set $q=17$. Substituting $x=a+3b$ into the Fourier sum makes the sum over $b$ vanish unless $t=3s$ modulo $q$. With the negative exponential convention,

$$
p_*(s,3s)=q^{-2}\left|\sum_x g(x)e^{-2\pi\mathrm{i}sx/q}\right|^2,\qquad p_*(s,t)=0\ \ (t\ne 3s).
$$

The cyclic autocorrelation $c_d=q^{-1}\sum_x g(x)g(x+d)$ has first nine entries $(17,5,1,-3,-3,-3,1,-3,-3)/17$ and $c_{q-d}=c_d$. Its discrete Fourier transform divided by $q$ gives these line probabilities. The mass at the origin is $1/289$. Matching a success statistic alone does not match this target.

### Reducing a 289-coordinate search to small matrices

Let $J$ isometrically lift a quotient vector to a constant on each coset $a+3b=x$, dividing by $\sqrt{q}$. For $z=J^*v$ the line probabilities are $|U_q z|^2$ and off-line mass is $1-\|z\|^2$. Choose a positive real symmetric circulant $H$ with first row $h$. Give each line outcome its corresponding Fourier eigenvalue and all other outcomes score zero. The branch score is $z^*Hz$, and the ideal score is $h\cdot c$.

A support occupies $n_x$ positions in coset $x$. Restricting $J^*$ to those positions gives a map $B$ with $BB^*=D_n=\mathrm{diag}(n_x/q)$. Its maximum score is therefore

$$
\lambda_{\max}(H^{1/2}D_nH^{1/2})=\lambda_{\max}(D_n^{1/2}H D_n^{1/2}).
$$

The first expression is convex in $n$ and nondecreasing in each coordinate. For support at most $k$ we can fill to $k$. At a vertex of the box $0\leq n_x\leq q$ cut by $\sum n_x=k$, at most one coordinate is partial. Two partial coordinates could be perturbed in opposite directions. Translation fixes the partial coset at zero, or any full one if there is no remainder. Enumerating the other full cosets is sufficient even for complex amplitudes.

For example, a 64-dimensional message has worst score on three whole cosets and 13 positions of one more. After fixing the partial coset this takes just 560 matrices of order four. Within-coset permutations leave the score unchanged.

## Exact certificates for the error frontier

### Lower bounds

For a dimension budget $k$, the certificate supplies $0<H<I$ and an upper bound $m$ on every extreme support score. Since the score range is at most one, any mixture with this cap has $\mathrm{TV}\geq h\cdot c-m$. The check at a given occupied set $S$ is positive definiteness of $mD_{n,S}^{-1}-H_{S,S}$. Integer scaling and fraction-free elimination verify all leading minors.

For mean cost, a single score $0<H<MI$ and offset $a$ work simultaneously. For every binary width $b=0,\ldots,9$, check the support bound with $k=\min(2^b,289)$ and $m=b+a$. Averaging once gives the following bound for the order-17 task at any TV budget.

$$
R\ \geq\ \max\left(0,\frac{106367369500559}{17000000000000}
-\frac{25088748227837}{500000000000}\varepsilon\right).
$$

At zero error each branch has zero mass off the line by positivity. It lies in the range of $J$, so only whole cosets occur. A second score uses $k$ rounded down to a multiple of 17 and starts at five bits. It gives the sharper exact-law interval on the first page.

### Matching upper bounds

Each atom in the data specifies a support size, coset IDs and integer amplitudes constant on the occupied positions of each coset. The first coset takes the remainder, or 17 positions if full. In each coset use the lowest values of its second coordinate. Let $u_x$ be their amplitude sum and $A$ the squared norm before normalization. The line law is the Fourier transform of the row $r_d=\sum_x u_x u_{x+d}/(qA)$ divided by $q$.

For the exact law, solve the nine lag equations for nine mixing weights over the rationals. Check positivity, normalization and all 17 lags. In particular nine four-coset atoms suffice with dimension 68. For approximations, average the rows with the supplied weights. Set $R_d=c_d-\bar r_d$ and certify a circulant with row $e$ such that both $C(e)$ and $C(e-R)$ are positive definite. Fourier diagonalization bounds the sum of positive line deficits by $\mathrm{tr}(C(e))/q=e_0$. This bounds TV because no positive target deficit occurs off the line.

The approximate mean witness has TV at most 0.001000000021. Use it with probability $10^9/(10^9+21)$ and the exact mean witness otherwise. The resulting TV is at most 0.001. No numerical optimization output is trusted. The rational checks cover 22,549 support matrices.

### Finding a certificate

Search over the nine circulant entries by linear programming. A violating top eigenvector on any extreme support gives a new linear inequality in these entries. Iterate and retain the active vectors as candidate atoms. Round the proposed witnesses to integers with slack, then verify the inequalities and mixtures independently. Convergence of this search is unnecessary for either bound.

## How much memory does the law require?

The table brackets the **smallest attainable TV error** at each dimension with unrestricted classical records. The lower endpoint is a separating score. The upper endpoint comes from a concrete instrument. Decimal bounds are rounded outwards.

| Dimension | Binary wires | TV lower bound | TV upper bound |
|---|---|---|---|
| 1 | 0 | 0.941176465 | 0.941176471 |
| 2 | 1 | 0.885813143 | 0.885813149 |
| 4 | 2 | 0.788244646 | 0.788244652 |
| 8 | 3 | 0.602702972 | 0.602702978 |
| 16 | 4 | 0.333246016 | 0.333246021 |
| 32 | 5 | 0.194383029 | 0.194383035 |
| 64 | 6 | 0.011437007 | 0.011437013 |
| 65 | 7 | 0.008254770 | 0.008254775 |
| 66 | 7 | 0.005307252 | 0.005307258 |
| 67 | 7 | 0.002564007 | 0.002564013 |
| 68 | 7 | 0 | 0 |

### Three checks on the interpretation

**Zero memory.** Each branch with no transmitted qubit has support one. Its Fourier law is uniform on all 289 pairs. Because $g(0)=1$ and $g(-x)=-g(x)$ away from zero, each Fourier sum has real part one. Every target line probability is at least $1/289$, so the exact TV is $1-17/289=16/17$.

**The binary step.** At TV 0.001 even 67 dimensions are insufficient. At TV 0.012, 64 dimensions suffice and 32 fail. Hence the least fixed binary allocation drops from seven to six qubits between these examples. A cap of seven is compatible with adaptive protocols that spend many runs at six.

**The price of a particular implementation.** The original phase oracle is a diagonal unitary of rank 289 on the valid subspace, requiring nine binary wires to transport its full action. The implementation allocates ten scalar wires. The smaller number seven comes from requiring only basis preservation and the Fourier distribution. The instruments attaining it are allowed to change the phase channel on other superpositions. Their endpoint operations are free in this model. Efficient synthesis is a separate question.

## A terminal test for basis preservation

The original Fourier experiment cannot verify the input-output promise by itself. Here is a different, stronger experiment that uses only a terminal distribution and a trusted source. The device receives no flag identifying the input. Its physical channel, timing rules and output interface are common to both choices.

### Private choice of input

With probability one half send the uniform state and perform the Fourier experiment. Otherwise send a uniformly random basis state $|x\rangle$ and check that the returned label equals $x$. The verifier reports the flag and either both Fourier labels or the equality result. Ideally the check always passes. If the joint TV is at most $\eta$, the Fourier TV and the mean basis failure $\delta$ are each at most $2\eta$. This follows by expanding TV on disjoint flags with equal fixed priors.

### Robust reduction

For each refined Kraus map let $D_h$ be its diagonal, $z_h=K_h|+\rangle$ on the uniform input, and $r_h=\mathrm{rank}(K_h)$. Discard null operators. Write $\delta_h=\|K_h-D_h\|_F^2/N$, so $\sum_h\delta_h=\delta$. Cauchy-Schwarz in each off-diagonal row gives

$$
\|z_h-D_h|+\rangle\|_2^2\leq (N-1)\delta_h .
$$

Keep the largest $r_h$ diagonal entries of $D_h$. The discarded Frobenius norm is at most $\|K_h-D_h\|_F$ by best rank approximation, since $K_h$ itself has rank $r_h$. Consequently the norm of $z_h$ outside these positions is at most $(\sqrt{N-1}+1)\sqrt{\delta_h}$. Project and normalize, choosing any vector on those positions if the projection vanishes.

At branch probability $p_h=\|z_h\|^2$, the pure-state trace distance to the projected vector is the discarded norm divided by $\sqrt{p_h}$. Ignore zero-probability histories. Averaging, applying Cauchy-Schwarz and measuring gives a sparse ensemble at TV at most

$$
\varepsilon_{\mathrm{eff}}=2\eta+(\sqrt{N-1}+1)\sqrt{2\eta}.
$$

For the joint mean, the audit history law is $q_h=\|K_h\|_F^2/N$. Compare both laws to $\|D_h|+\rangle\|^2$. The sum of absolute differences from $p_h$ is at most $2\sqrt{(N-1)\delta}$ by Cauchy-Schwarz on the difference of squared norms. From $q_h$ it is exactly $\delta$. Since the rank cost lies in $[0,9]$, subtract at most $4.5(\sqrt{(N-1)\delta}+\delta/2)$ from the mean witness for Fourier trials.

At $\eta=10^{-9}$ the effective TV is below 0.001. Fixed dimension 68 is necessary and sufficient in the ideal delay model. The joint mean rate is at least **6.213091098 qubits**. This is a mathematical tolerance example. It makes no statistical claim about observed shots.

## The exact checkpoint comparison

### A clock tied to the order-17 circuit

Use TGB-04's clean point toggles, the product Legendre phase and all three readout policies. Each arithmetic X, CX, CCX or Z takes one serial tick. Charge every wire currently allocated, including idle checkpoints and temporary scratch. Allocation and release take no time. The interval starts after scalar preparation and ends after arithmetic cleanup, before either Fourier measurement.

| Cap | Min CCX | Min ticks | Fixed floor | Mean floor | Min volume |
|---|---|---|---|---|---|
| 128 | 2,242,840 | 3,657,905 | 25,605,335 | 22,703,616 | 406,475,474 |
| 136 | 2,082,800 | 3,396,813 | 23,777,691 | 21,083,089 | 377,822,862 |
| 148 | 1,922,760 | 3,135,725 | 21,950,075 | 19,462,587 | 352,304,134 |
| 160 | 1,762,720 | 2,874,645 | 20,122,515 | 17,842,135 | 336,184,706 |
| 172 | 1,602,680 | 2,613,565 | 18,294,955 | 16,221,683 | 323,197,818 |
| 184 | 1,442,640 | 2,352,489 | 16,467,423 | 14,601,256 | 316,476,042 |
| 196 | 1,442,640 | 2,352,481 | 16,467,367 | 14,601,206 | 316,476,042 |

The last three columns are qubit-ticks. At TV 0.001 multiply minimum ticks by seven for a common allocation or by the certified mean rate, rounded down for display. The minima are separate objectives. The 196-wire event saves eight ticks and leaves the six original CCX frontier points unchanged. A different gate model must supply its own time bound.

### Why the graph values are exact

The 10-bit mask records nine 12-wire point registers and a final eight-wire pair. A toggle requires its predecessor, except for the first. Two layers record whether phase readout has occurred. Readout requires the last register. Start empty in layer zero and finish empty in layer one. There are 2,048 vertices and 12,800 directed edges.

For each signed toggle measure duration $d$, peak $p$ and volume $v$ with all ten scalars and just its local checkpoints. If other live checkpoints occupy $w$ wires, the edge has peak $p+w$ and volume $v+wd$. Apply the same rule to readout. Delete edges above the cap. Each walk is one legal schedule and conversely. Shortest distances bound every walk by telescoping their edge inequalities. Reconstructed paths attain them. A closed reachable set excludes peak 127. Only the 55 distinct edge peaks can change feasibility or cost.

A second calculation uses the symmetry of toggle prices. Twice the cheapest one-layer cost to each apex plus readout, minimized over apexes and policies, gives the same optimum. The full replay checks 18 distinct schedules, 54,093,590 native gates and all 1,024 padded basis pairs per schedule.

## What the spectral bound misses

The table compares the allocator volume of the recorded CCX-optimal schedule at each original cap with the lowest allocator volume at that cap. All six volume optimizers also attain the original minimum CCX counts. Equal counts can hide different lifetimes of stored points.

| Cap | Recorded volume | Least volume | Saved qubit-ticks |
|---|---|---|---|
| 128 | 415,873,858 | 406,475,474 | 9,398,384 |
| 136 | 387,222,146 | 377,822,862 | 9,399,284 |
| 148 | 386,767,122 | 352,304,134 | 34,462,988 |
| 160 | 370,646,734 | 336,184,706 | 34,462,028 |
| 172 | 351,394,538 | 323,197,818 | 28,196,720 |
| 184 | 316,476,042 | 316,476,042 | 0 |

### The 128-wire schedule

The recorded path keeps early checkpoints longer. The volume optimizer erases checkpoint one after computing checkpoint two and recreates it when it is needed for cleanup. That first step uses four X/CX gates and no Toffoli. Extra cheap toggles can free twelve wires throughout expensive operations. The optimal volume path uses 3,657,921 gates, sixteen more than the shortest duration.

The largest relative saving occurs at 160 wires. Changing the schedule saves 34,462,028 qubit-ticks, or 9.30%, at the same 1,762,720 Toffolis. This comparison is between actual schedules. The much lower tensor bound alone would not imply an achievable saving.

The fixed tensor floor is about 6.30% of this graph minimum. In fact this graph already reserves ten scalar wires throughout, which alone gives a stronger floor than seven. The tensor calculation applies even if the scalar storage is redesigned, provided the interface and residence-time hypotheses still hold. Its value is the information requirement it isolates.

### Two different resources

**Logical memory.** A fully coherent implementation of the exact oracle must transmit many distinguishable inputs across time. The distribution task allows a mixture of cheaper maps, and one shared classical history can coordinate every later operation.

**Reversible workspace.** The graph additionally requires projective coordinates, field temporaries and explicit inverses. The terminal interface does not specify these implementation choices. The graph optima are valid only for the named macros and clock. Multiplying peak by total duration gives an upper bound on the live integral, with equality only at constant peak occupancy almost everywhere.

## Counterexamples and limits

### What breaks when an assumption is removed

**Direct classical reports.** Draw from the known terminal law. Dyadic rounding suffices at any positive tolerance. With exact sampling as a primitive the same holds at zero error. Every qubit-time lower bound for this task is at most zero, even if the probability matrix has rank 17.

**Trusted measurement alone.** With no preservation promise, draw $(s,t)$ with the required law. Just before delivery prepare the inverse Fourier image of $|s,t\rangle$. The trusted measurement is exact, and earlier coherent storage vanishes. State preparation may still have a cost. A trusted endpoint by itself does not certify a long-lived quantum input.

**Pricing the averaged tensor.** Measure a $d$-level input in the standard basis, store the label classically and restore it later. Its dephasing channel has Choi operator proportional to $\sum_i E_{ii}\otimes E_{ii}$, where $E_{ii}=|i\rangle\langle i|$. This has operator Schmidt rank $d$ and positive two-site algebraic price. Each Kraus map has rank one. Coherent storage is zero.

**Charging a maximum on every path.** With an inaccessible reference and a Bell projector test, preserve the input qubit with probability $p$, otherwise dephase and restore. The TV from certain acceptance is $(1-p)/2$. Peak is one for $p>0$ but mean volume is $pL$. The same failure across successive cuts cannot be charged against several separate error budgets.

**Ignoring magnitudes.** A vector with squared Schmidt weights $1-\alpha$ and $\alpha/(d-1)$ repeated $d-1$ times has rank $d$ for every $\alpha>0$. A product vector passes its projector test with probability $1-\alpha$. Exact rank alone cannot certify an approximate task.

**Removing the clock or the cut.** Compress every operation into an arbitrarily short window, or hold the input in an uncounted quantum environment. In the first case price in qubits supplies no time. In the second the claimed rank factorization through the declared memory is false.

### Sources and reproducibility

The spectral axioms follow [Christandl, Vrana and Zuiddam](https://arxiv.org/abs/1709.07851). The wire calibration is discussed in [Euclidean geometry in the asymptotic spectrum of tensors](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/build/intro.tex). Related concepts include [quantum protocol memory](https://arxiv.org/abs/1112.3853), [Schmidt number](https://arxiv.org/abs/quant-ph/9911117) and [multilevel coherence](https://arxiv.org/abs/1707.05282).

The experiment extends the local Hybrid Notebook studies TGB-01, TGB-04, TGB-10 and TGB-11. The companion code includes the original TGB-04 fixture and its source pin, integer witnesses, tests, shortest paths and replay instructions. All results are logical CPU calculations. No quantum hardware was used.
