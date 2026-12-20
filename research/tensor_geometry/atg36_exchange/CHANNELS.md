# What quantum exchange costs

## Model and prior work

Alice and Bob each hold $m$ qubits. They may use arbitrary local operations, free two-way classical communication, shared randomness and $e$ perfect Bell pairs at the start. Quantum messages travel noiselessly, in either direction. Count transmitted qubits on each classical history, including entanglement distribution. The protocol implements a trace-preserving channel with all outcomes accounted for. Assume finite classical branching and publicly known link events. Write $\epsilon$ for **half** the diamond norm distance to perfect SWAP. The cost here is expected communication on the maximally mixed joint input. A worst-input expected budget gives the same optimum, since the constructions choose all communication independently of the input.

For fixed resources the starting point is [Siddiqui and Wilde, Proposition 10, equations 151–152](https://arxiv.org/pdf/2010.07905), specialized to a maximally entangled resource of dimension at most $2^{2m}$. The variable-budget calculation below uses a branchwise argument. No priority claim is made. The result is independent of arithmetic geometry and of the conditional price argument.

## The cut

Feed each input half of a local maximally entangled state and keep its reference at the original laboratory. The target is maximally entangled of Schmidt rank $D=4^m$ across the laboratories. Refine each classical history to individual Kraus operators, including a local basis expansion of the discarded systems. Local operations do not increase Schmidt rank on a pure branch. Sending a system of dimension $d$ multiplies it by at most $d$ by expanding the transferred index. Thus a normalized branch with $c$ qubits sent has squared overlap at most

$$ f(c)=\min(1,2^{e+c}/D) $$

by Cauchy–Schwarz on its Schmidt support. With branch probabilities evaluated on these test inputs, the target projector accepts with probability at most $\mathbb E f(c)$. The projector is a legal two-outcome test, so $\epsilon\ge1-\mathbb E f(c)$. This also handles adaptive measurements with input-dependent probabilities. A coherent superposition of link widths needs a specified accounting model before applying the result.

## Matching construction

First use each transmitted qubit to distribute one more Bell pair. For $e+c$ of the $2m$ qubits use ordinary teleportation, capped at $2m$. For the remainder measure in the computational basis and have the receiver prepare the observed bit. Each such dephasing channel is the equal mixture of identity and $Z$. After the desired SWAP the resulting channel is a Pauli mixture with identity weight $f(c)$, giving error exactly $1-f(c)$ by the target test and convexity. Mixing public schedules gives equality for their mean score.

An alternative zero-link implementation uses a shared uniform real Pauli $U=X^a Z^b$ on $m$ qubits. Apply $U\otimes U^\dagger$ locally. Their vectorizations are mutually orthogonal and the sum of the operators is $2^m S$ by character orthogonality. The normalized Choi matrix is a uniform projector on their span and contains the normalized SWAP vector with weight $1/D$. Subtract that multiple of the SWAP channel and renormalize the positive remainder to obtain a channel. The test is tight. `channels.py` checks every coefficient and all inner products through four qubits per side.

## Hard cap and expected budget

Put $k=\max(0,2m-e)$ and $C=\min(k,\text{cap})$. A target score $s=1-\epsilon$ up to $2^{-k}$ costs zero. A score above $2^{C-k}$ is infeasible. In between, the optimum is

$$ \mathbb E c_{\min}=C\frac{s-2^{-k}}{2^{C-k}-2^{-k}}. $$

On $[0,C]$, the exponential lies below the chord of its endpoints. Beyond $k$ the score is already one. Choose the full-cap action with the fraction indicated and use the zero-link action otherwise. For $C=0$ the two endpoint decisions cover every case. Substituting the mean into the exponential gives a false converse. A fair coin selecting zero or eight qubits when $m=4,e=0$ attains $257/512$ fidelity, exceeding $2^4/256$.

For a fixed guaranteed number of forward and reverse uses with free classical feedback, their total is the relevant capacity. Entanglement can be distributed in either direction. This stops applying when the reverse classical path has a price or misses its deadline. No energy or latency ratio follows from counting qubits.

## A public stochastic calendar

At time $i$ a single-qubit link is offered independently with probability $p_i$ at price $w_i\ge0$. A present offer may be accepted or declined. Classical communication finishes before the deadline and storage is perfect. With $r$ Bell pairs missing, let $V_i(r)$ be the best expected fidelity minus $\lambda$ times cost. The terminal value is $2^{-r}$. For $r>0$,

$$V_i(r)=(1-p_i)V_{i+1}(r)+p_i\max\{V_{i+1}(r),V_{i+1}(r-1)-\lambda w_i\}.$$

Set $V_i(0)=1$. An arbitrary protocol induces a distribution on its public actions on the test state. Independence of future offers lets a classical policy reproduce these action probabilities given each history. The cut upper-bounds that protocol by the recursion. Distributing pairs whenever the maximizing policy accepts and implementing the terminal construction realizes the bound. The pairs already on hand can only help, so sending after saturation is unnecessary. Backward convex hulls combine the two offer branches by a weighted Minkowski sum. A public mixture interpolates along their upper edges. Because each side of a mixture can independently choose the entire remaining policy, this also accounts for history dependence.

For the three slots $(1/2,1),(2/3,3),(1/2,2)$ and two missing pairs, the cheapest public rule at score $1/2$ accepts slot one whenever present, declines slot two and buys slot three only if slot one was bought and slot three is available. Expected cost is $1/2+2/4=1$. Its expected score is $1/8+1/8+1/4=1/2$. The best randomized precommitment at that cost mixes its points $(1/2,3/8)$ and $(3/2,9/16)$ equally for $15/32$. Precommitment here specifies a subset of slots, stopping at saturation. Neither comparator pays a classical fee.

For each tiny calendar the replay enumerates all $2^7$ policies indexed by observed histories and all eight precommitments. It checks each hull edge against a separate backward price recursion. The twelve-slot example with six missing pairs has **34** vertices. Even buying every useful offer leaves maximal score $41413016/48828125$, so a 99% target is infeasible under those offers.

## Limits on reuse

This is a special case of a paid public controller. AT-09 private observations would require local policies and paid communication before selecting a common branch. With noisy or expiring pairs, the count of missing pairs is insufficient to claim attainability. A classical simulation of sampled trajectories has a different output contract from a trace-preserving channel. A single observable may admit exact local readout at zero quantum communication even when coherent SWAP costs $2m$.
