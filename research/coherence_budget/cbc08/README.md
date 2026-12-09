# CBC08: compressed joint exact graph-state compiler, larger cases

CPU-only extension of CBC07. Frozen roster: all CBC06 matched non-suffix direct-edge and retained local-Clifford representations for n=12 or 16, at their matched physical subsets and free/fixed output modes. No search over other site subsets or new LC orbits. Same archived seven-site Fez calibration, integer cost scale 1e12 and hypothetical 1.684 us coherent emission. All CBC06 minimum-cost serial traces are replayed and used as feasible incumbents. Suffix-character arms are outside this experiment.

## State compression and symmetry

Each physical slot is empty or stores a 5-bit logical label plus correction-progress bits. The state stores the emitted set and a bit for each completed edge between currently live labels, indexed by physical slot pair (at most 21 bits on seven sites). Edges incident to emitted vertices have necessarily completed. Edges involving an unintroduced vertex cannot have completed. On a SWAP permute the two rows of the live-pair ledger; on emission clear incident bits. Hence omitted edges are reconstructible from the emitted and live sets. This represents the same direct-edge model as CBC07 without a global edge mask or unsafe numeric packing. State equality uses a compact character key.

For free output only, merge interchangeable vertices if every transposition preserves both the original and selected graph and the complete ordered local correction words. In each group canonicalize emitted labels to the first group members and live labels by physical slot order, retaining the actual labels in predecessor witnesses. These transpositions preserve every transition and its cost. Fixed output disables this quotient. The physical pair ledger is unchanged under label renaming.

## Lower bounds and capped search

Mandatory remaining H/RX and CZ contributions use the cheapest participant-only calibrated costs. Remaining CZs equal the number of edges induced on un-emitted vertices minus completed live edges. The output subset DP charges at least 1 plus the number of un-emitted graph neighbors of the next emitted prefix, using the smallest inverse-T2 rates on the selected sites. Before the first remaining release all currently live labels must still be live, and the next released vertex and all its un-emitted neighbors must be present. Max this occupancy with the output-bound occupancy, minimize over possible next releases, and add the suffix DP. An introduction subset DP prunes states that cannot finish even with all-to-all gates and earliest release. The selected-graph boundary count subsumes the cut-rank lower bound for this direct-edge class.

For pending currently live pairs whose sites are nonadjacent, each pair must become adjacent before its required CZ. A SWAP decreases their distance by at most one for that pair (swapping the two endpoints preserves their mutual distance); take the maximum distance deficit. A physical adjacent SWAP can create at most degree(a)+degree(b)-2 new adjacency pairs, so also take the ceiling of the number of pending nonadjacent pairs divided by the largest such quantity (at least one). Multiply the maximum of these lower bounds by the cheapest possible nonempty SWAP macro cost. Mandatory gate, release and SWAP lower bounds charge disjoint operations. Relaxations reopen improved states; incumbent pruning uses g+h and SWAP tie-break, even during weighted search.

For m>=4 first run weighted A* (weight 5, cap 14k for m=4/5, 22k for m=6/7). This is only an incumbent finder; no optimality claim from its priority. Run exact A* next, with cap 90k (m<=3), 50k (m=4), 35k (m=5), 24k (m>=6). If it closes the frontier or finds the minimum-bound goal, the incumbent is optimal in the defined integer serial model. At the cap, report the minimum remaining frontier cost lower bound and the replayed feasible incumbent upper bound. Relative gap = (upper-lower)/upper, not percent over optimum. No claim of optimality for capped cases. All caps deterministic.

## Verification

Independent trace replay checks labeled allocation, each edge once, H and correction order, release order, adjacency, native ledger and the exact integer cost. Signed Pauli pullback through RZ/SX/CZ checks every original graph-state stabilizer and final processor-zero stabilizer. Compare every matched n<=8 direct/LC CBC07 result against the new exact implementation; four controls disable both symmetry and the stronger first-release/routing bounds. Missing-edge and phase mutations rejected. No receiver access except ideal coherent output transfer into fresh zero receiver wires; no live provider calls. Parallel schedules, crosstalk, drift, receiver errors and actual transfer remain outside the model.

## Results

{"cases":32,"optimal":18,"bounded":14,"improved":23,"improvedOptimal":12,"swapsReduced":5,"gateTimeReduced":5,"weightedImproved":13,"exactImprovedAfterWeighted":2,"expanded":440707,"weightedExpanded":117937,"generated":8393002,"symmetryMerges":724,"routingBoundStates":219987,"signedChecks":672,"baselineChecks":672,"maxReduction":13.9112262608,"meanReduction":1.57108791241,"maxGap":34.7771486477,"meanGap":11.3136484245}.

Small-case controls: 23 CBC07 optima reproduced; 4 weaker/unquotiented searches reproduce the same objectives. Each row records the matched CBC06 cost, optional weighted witness, exact search stats, final trace and lower/upper bound. Cost is a ranking proxy with overlapping error terms, not a fidelity prediction. Strict improvements include tiny model differences; 6 of the 32 cases improve cost by at least 1%.

## Replay

`node --max-old-space-size=6144 study.mjs > /tmp/cbc08.json && diff -q receipt.json /tmp/cbc08.json`. Source inputs are pinned by Git blob identity. Study executed on CPU in an ECMAScript isolate; hosted replay is tracked separately. Zero QPU expenditure.
