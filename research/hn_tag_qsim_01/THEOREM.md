# When tensor compactness constrains physical resources

[Study and results](README.md) · [Error verifier](CERTIFICATES.md) · [Experiment](PILOT.md)

Consider pure, normalized states of $n$ labelled qubits. Keep the output assignment fixed. Preparation starts from a product on a line with arbitrary one-qubit gates and nearest-neighbor CZ gates, no ancillary wires, measurements, pre-shared entanglement or feed-forward. Count layers of disjoint CZs, with single-site gates free. The approximation target is global pure-state trace distance $\epsilon=1/20$. The arguments below specify where this model matters.

## Three different optimization problems

1. **Classical contraction.** Fix a sum of products of binary factors, its requested scalar and an elimination order $\pi$. At each step form the product of all factors containing the next variable, then sum that variable out. Write $b_\pi$ for the largest union of scopes at such a step, counting the variable being eliminated. A dense product then has $2^{b_\pi}$ entries. The optimal bag size $b_*=\min_\pi b_\pi$ equals primal treewidth plus one for this convention. Some conventions subtract one, count surviving indices or use the line graph of a different tensor network. Here the cost of one scalar is separate from writing $2^n$ output amplitudes. For $F$ initial factors and $N$ variables a straightforward implementation costs $O((F+N)2^{b_\pi})$ arithmetic operations, with storage for live factors in addition to the largest product.
2. **State entanglement.** Let $p_{i,j}$ be decreasing squared Schmidt coefficients across the first $i$ sites versus the rest. Put $\tau_i(r)=\sum_{j>r}p_{i,j}$ and $r_i(u)=\min\{r\ge1:\tau_i(r)\le u\}$. The ordered log-rank width is $\max_i\log_2 r_i(0)$. A different invariant, Schmidt-rank width, minimizes the maximum log rank over edge cuts of subcubic trees with the qubits as leaves. Entropy $-\sum_j p_{i,j}\log_2 p_{i,j}$ is a third statistic. A small entropy can coexist with a long tail of tiny nonzero coefficients. The tables use fixed-order cuts. They never infer a tree optimum from an order heuristic.
3. **Execution.** For a specified compiler, topology, precision and readout, record occupied qubits, native two-qubit gates $G$, two-qubit layers $L$, full instruction depth, scheduled or modeled time, basis settings, shots, usage and error. Different coordinates have different optima. A scheduled duration, a measured CPU time, a service usage report and a lower bound have different units or meanings. Throughout, $G_*,L_*$ are minima over the preparation model above. Routing outside the line or changing the output permutation changes that model.

## Theorem 1 · Cut bounds and their limits

Let $\chi_\epsilon$ be the least possible maximum bond of an open-boundary MPS within trace distance $\epsilon<1$ of a target. For any $u_i\ge0$ with $\sum_i u_i\le\epsilon^2$,

$$
\max_i r_i(\epsilon^2)\ \le\ \chi_\epsilon\ \le\
\max_i r_i(u_i).
$$

Define $q_i=\lceil\log_2 r_i(\epsilon^2)\rceil$, $q_0=q_n=0$. Then

$$
G_* \ge \sum_{i=1}^{n-1}q_i,\qquad
L_* \ge \max_{1\le i\le n}(q_{i-1}+q_i).
$$

For disjoint backward light cones there is another necessary condition. If sites $a,b$ admit single-site observables of norm at most one, both centered in the target, with absolute correlation $c>2\epsilon+4\epsilon^2$, then $L_* \ge \lceil |a-b|/2\rceil$.

**Proof.** For each cut, any rank-$r$ approximant lives on a left subspace of dimension at most $r$. Cauchy–Schwarz bounds squared overlap by the probability of that projector, at most the sum of the top $r$ eigenvalues of the reduced state. Equality is attained at that cut by normalized Schmidt truncation. Pure-state trace distance is the square root of one minus squared overlap. An MPS has rank at most its bond across every prefix. This proves necessity.

For sufficiency, sweep from left to right by exact tensor train SVD. At cut $i$ the previously retained left subspace, tensored with the new site, restricts the rows of the original unfolding by a coisometry. Applying the same restriction to its best rank-$r_i(u_i)$ approximation gives a candidate with squared residual at most $u_i$. The best truncation of the restricted unfolding is at least this good. Successive retained spaces, lifted to the full Hilbert space, are nested. Their discarded vectors are mutually orthogonal. Thus the final unnormalized vector is an orthogonal projection with squared norm at least $1-\sum_i u_i$. Normalizing gives the stated trace-distance guarantee. At zero error the two bounds agree.

Across edge $i$ a CZ has operator Schmidt rank two, since it is a sum of two controlled product terms. It can at most double state rank. Gates confined to one side preserve rank. At least $q_i$ gates must cross that edge, and edges incident at a common site cannot be used in the same layer. This gives both cost bounds. With general two-qubit gates rank can increase by a factor of four, so replace the logarithm base by four. With nonlocal connectivity a gate can cross many prefix cuts, invalidating the sum on the line.

If $2L<|a-b|$, the backwards supports are disjoint. The input is a product, so the prepared two-site expectation factors. Each one-site mean differs from zero by at most $2\epsilon$, and the joint expectation differs from the target by at most $2\epsilon$. The triangle inequality would force $c\le 2\epsilon+4\epsilon^2$, a contradiction. ∎

**Where compactness predicts a physical resource exactly.** In a different device model, one memory interacts with fresh qubits, emitting them in order without revisits and decoupling at the end. With arbitrary isometries and no other memory, the least memory dimension is precisely $\chi_\epsilon$. At each emission the sole connection to all future outputs is the memory, so its dimension bounds every prefix rank. Conversely the right-orthonormal MPS tensors define isometries from each incoming bond into the output qubit and next bond. Pad smaller bonds, extend each isometry to a unitary on the memory and a fresh qubit and finish with a one-dimensional last bond. This gives $\lceil\log_2\chi_\epsilon\rceil$ memory qubits. It does not price synthesizing those isometries in a native gate set.

## Corollary 2 · Sharp separation for identical prefix spectra

For every even $n\ge4$, the path in natural order, the star centered at 0 and the complete graph have identical prefix spectra $(1/2,1/2)$ at every nonempty proper prefix. At $\epsilon=0.05$ all three have $G_*=n-1$. Yet their optimal CZ depths are $2,n/2,n/2$, respectively. The same holds at zero error.

**Proof.** For a graph state $|G\rangle=\prod_{ij\in E}CZ_{ij}|+\rangle^{\otimes n}$, strip phases internal to either side of any bipartition. Remaining matrix entries are proportional to $(-1)^{x^\top B y}$, where $B$ is the crossing adjacency over the binary field. Two rows coincide if they induce the same character of $y$ and are orthogonal otherwise. The $2^k$ distinct characters each occur equally often for $k=\operatorname{rank}_{\mathbb F_2}B$. The nonzero probabilities are all $2^{-k}$ and $r_i(u)=\lceil(1-u)2^k\rceil$ for $0\le u<1$. For our three graphs every prefix has $k=1$. Theorem 1 gives $n-1$ gates and depth at least two. Parallel even and odd edges attain both for the path.

A star becomes GHZ after Hadamards on its leaves. A clique is obtained from a star by $R_X(\pi/2)$ on the center and $R_Z(-\pi/2)$ on every leaf, up to global phase. To check this identity, for a string of leaf weight $w$ and center bit $b$ the initial sign is $(-1)^{bw}$. The rotations multiply it, up to a common phase, by $(-i)^w(1-i(-1)^w)/(1-i)=(-1)^{w(w-1)/2}$, exactly the missing leaf phases. Both states inherit centered endpoint observables of correlation one from GHZ via local basis changes. The light-cone bound yields depth at least $n/2$. Start a Bell pair on the middle edge and spread the coherent bit simultaneously to both outer neighbors each layer. Each CNOT costs one CZ and local Hadamards. The $n-1$ gates finish in $n/2$ layers, followed by the indicated local basis changes. ∎

Consequently any single positive depth estimate using only $n$ and the complete ordered prefix spectra has worst-case multiplicative distortion at least $\sqrt{n/4}$ on this pair of depths. For a shared estimate $x$, the larger of $x/2$ and $(n/2)/x$ is at least their geometric mean. Even the complete prefix data miss a diverging physical resource.

## Two further separations

- **Dense contraction with low state width.** The direct binary phase factorization of a clique requires an $n$-variable first bag in every order. All nontrivial cuts have rank two. The star has the same spectra on all cuts, with optimal bag size two by eliminating leaves first. Eliminating its center first costs a bag of size $n$. These are properties of the given encodings and orders. Algebraic simplification or the GHZ representation changes the contraction problem.
- **Small contraction with large ordered rank.** For $n=2m$, the matching $(i,i+m)$ has only two-variable bags and can be paired into sibling leaves of a tree of log-rank width one. In the given order its middle cut has $m$ independent crossing edges, giving rank $2^m$. A rank-$r$ approximation there has distance at least $\sqrt{1-r/2^m}$ for $r\le2^m$. For exact preparation the crossing counts form $1,2,\ldots,m,\ldots,2,1$, so $G_*\ge m^2$ and $L_*\ge2m-1$. With adjacent partner placement the same unlabelled matching takes $m$ disjoint CZ gates in one layer. Even exact contraction width and optimized tree width together do not fix line cost.

## Spin-chain specialization and simulator cost

One kick applies identical $R_X(2\alpha)$ rotations, followed by commuting $R_{ZZ}(2\beta)$ gates on path edges. Each edge is crossed once per kick by an operator $\cos\beta\,I\otimes I-i\sin\beta\,Z\otimes Z$ of operator Schmidt rank at most two. For a product input, after $t$ kicks every prefix rank is bounded by $2^{\min(i,n-i,t)}$, including intermediate states with the corresponding number of crossings. Direct preparation uses $2t(n-1)$ CZ gates and at most $4t$ CZ layers, with no SWAPs. This bound uses the circuit structure, whereas the lower bounds depend on the spectra.

For the overlap with the all-plus state, insert a binary variable at every site after its rotation in each kick. Vertical edges carry rotation matrix elements, horizontal edges carry the diagonal two-site phases. Fix the bottom inputs to zero and sum the top with the plus normalization. Eliminating column by column keeps at most $t$ other variables in a bag, since the frontier is a suffix of one column and a prefix of its neighbor. The transposed sweep gives the corresponding $n$ bound. Hence $b_*\le 1+\min(n,t)$. For graph states there is one binary variable per vertex. The code tries both sweeps and reverse chronological order and checks the actual largest product.

An MPS with maximum transient bond $D$ has at most $2nD^2$ complex entries. A two-site update, SVD or single center move costs $O(D^3)$ for fixed local dimension. Count center moves and routed SWAPs in the simulation cost. This excludes exponential full-state readout. Truncating a normalized two-site Schmidt decomposition with dropped probability $w$ and renormalizing incurs trace distance $\sqrt w$. Unitary invariance and the triangle inequality give a running bound $\min(1,\sum_j\sqrt{w_j})$ in exact arithmetic. Final-state width alone cannot guarantee a low transient bond. The [certificates](CERTIFICATES.md) cover the actual saved outputs, including rounding.

## Context and attribution

The ingredients include [Markov and Shi on contraction and treewidth](https://arxiv.org/abs/quant-ph/0511069), [Vidal on entanglement-limited simulation](https://arxiv.org/abs/quant-ph/0301063), [Oseledets on tensor train SVD](https://epubs.siam.org/doi/10.1137/090752286), [Schön et al. on sequential preparation](https://arxiv.org/abs/quant-ph/0501096), [Hein, Eisert and Briegel on graph states](https://arxiv.org/abs/quant-ph/0307130) and [Van den Nest et al. on entanglement width](https://arxiv.org/abs/quant-ph/0608060). This study combines these tools into a fixed-resource comparison with explicit witnesses. It makes no priority claim for the ingredients or assertion of general quantum advantage.
