# IX-51: Decision-sensitive probes and the value of retained credit

Continues IX-50 at 0ce4a4f152622a86f59933fa917d3d2beb36f6c0. Generic synthetic buy-once cost model. No new wall-clock measurements, cryptographic workload, QPU use, or learned calibration.

## Policy

Keep IX-50's true nonnegative prices, fixed build interval, nested simultaneous valid service intervals, per-epoch resets, rho>eta>=0, gamma>=0, and measurement reserve. Write state before the current batch as Lminus,Rminus,H,S,bought. For a coarse service box [f_lo,f_hi] x [g_lo,g_hi], define l=max(0,f_lo-g_hi), u=max(0,f_hi-g_lo). The probe upper cost is m; eligibility is tested on the coarse box, H+m<=eta*(Lminus+f_lo) and H+m<=gamma*min(b_lo,Rminus+l). Only eligible probes can be called. Actual charged probe cost h is in [0,m]. The chosen action after any refinement is exactly IX-50's action. Skipping a probe means using the original coarse box. No hidden true prices, future batch counts or refinement results are consulted by the gate.

Let D(b) be the IX-50 action with the arriving box b at the current state. Let b* be the point box (F=f_hi,G=g_lo), maximizing certified forward spend and rent simultaneously. Four selective controls and the inherited policy:

- none: skip all probes, but retain the same eta reserve for a matched comparison.
- always: execute every budget-eligible probe (IX-50).
- service-gated: before purchase, probe as always whenever the coarse action is forward; skip the probe if coarse acquisition is already certified. After purchase, probe only if the coarse action is forward and optimistic action is cache.
- pivotal: probe only when D(b)=forward and D(b*) is buy or cache.
- net-now: pivotal plus u>m+b_hi before purchase, or u>m after purchase. This is a heuristic optimistic one-batch gross saving screen using the upper build and measurement charges. It need not realize a saving and may reject useful future information. An upper probe cost alone cannot justify treating m as a lower bound on actual cost.

The same controller code maintains all IX-50 ledgers in every arm. Integer fixture arithmetic is exact within safe Number limits. Runtime caller costs to form boxes and execute policy logic remain outside this model unless separately charged.

## Theorem 1: Exact single-decision possibility test

For any nested refinement b' of b, its new lower forward price and lower rent satisfy f_lo<=f'_lo<=f_hi and l<=l'<=u. The acquisition predicate l'>0, Rminus+l'>=b_hi, b_hi<=l'+(rho-eta)*(Lminus+f'_lo) is monotone in both quantities. The postpurchase cached-service predicate l'>0 is monotone too. Thus if D(b) is buy/cache, no nested refinement can change it. If D(b*) is forward, no nested refinement can change forward either. Conversely, if D(b)=forward and D(b*) is nonforward, b* is itself a permissible nested point box, so there exists a refinement that changes the action. This is a necessary and sufficient test for possible immediate action change over the entire abstract box; it does not predict the actual oracle result or say anything about later batches. The optimistic endpoint computation never executes the probe.

## Theorem 2: Safety and inherited excess bounds for any causal gate

Any gate that only removes budget-eligible probes (including all the above) preserves IX-50's proof. The refined or retained box still bounds true prices; the two probe budgets and build/service reserve hold inductively. Hence true paid cost A<=(1+rho)L at every completed prefix. With E=A-C, O=min(B,sum r), P=actual charged probe cost, W=sum(u-l) for the final retained boxes and alpha=max(1,1/(rho-eta)),

    E <= (1+alpha)*O + alpha*(b_hi-B) + W + P,
    P <= gamma*O.

Under relative interval assumptions b_hi<=k_B*b_lo and u_i<=k_R*l_i for all retained boxes, IX-50's factor 1+k_R*k_B*alpha+gamma also holds. A selective gate may enlarge W or fail the relative assumption. There is no inherited global dominance claim between policies with different information.

## Theorem 3: Equal acquisition time and conditional prefix dominance

Couple always and service-gated to the same causal input stream, with the same offered bounds, costs and realized refinements for any common probe. Before their first purchase, every coarse-forward batch gets the same probe decision and ledger update; if coarse-buy is reached, refinement cannot undo acquisition (Theorem 1), so skipping that probe leaves the acquisition index unchanged. If the first acquisition is instead caused by refinement, both policies call the same probe. Both therefore buy at the same index or never buy. For every subsequent batch with a sign-certified coarse box (l>0 or u=0), service-gated skips the probe, and every possible refinement has the same service action as coarse. If all subsequent boxes are sign-certified, both serve identical actions at all prefixes and service-gated pays weakly less, saving all skipped actual charges. If postpurchase boxes can be ambiguous, probe budget paths can diverge; this conditional dominance cannot be generalized to arbitrary streams. The coupling assumes the same offered boxes and outcomes even across different histories; an adaptive external oracle can invalidate the comparison.

## Credit-only information: a counterexample to myopic probing

For B=10, repeated true F=8,G=0, coarse [0,8] x [0,0], free exact probes, rho=1/4, eta=1/16, gamma=1/4: the optimistic acquisition test fails at the first batch (Rminus+u=8<10). Pivotal skips, so Rminus and Lminus remain zero; the same test fails forever. Always probes, buys on batch two, and pays 18 for every prefix of length >=2. Pivotal pays 8n, unbounded relative to always and the offline optimum. Safety remains intact. This is a failure of accumulating evidence, not a failure of the prefix cap.

A separate charged witness starts at F=16,G=0 with exact free initial quote and B=100, then repeats F=30,G=0 with box [16,30] x [0,16] and m=h=1. The initial certified rent 16 can fund probes under gamma; each subsequent coarse lower rent is zero. Pivotal keeps Rminus=16 and cannot reach the build threshold even optimistically at the next batch. In the 17-batch witness, always pays 462, buys at batch 13, and pivotal pays 496. We do not claim the always arm remains bounded at infinite horizon in this charged case (budget exhaustion can cause later forward service). A separate two-batch stopping witness shows that the net-now gate can improve immediate paid cost by abstaining from a potentially pivotal probe. These witness streams were constructed to distinguish the mechanisms; they are not benchmark workloads.

## Exact audit

57,210 policy streams, 292,590 prefixes, 2,629,563 counted policy assertions (including 53,755 relative-bound checks), 39,200 pivotal states over all small coarse boxes, 156,800 point-refinement checks and 480,200 nested-box checks. 585,180 field-level comparisons with IX-50 always, 11,442 equal-acquisition checks, 29,448 conditional dominance prefixes, 5,760 truncated-stream comparisons. Three explicit counterexample assertions. 3,937,596 aggregate counted checks (a pivotal-state check, a point/nested-box check, and a policy assertion are each counted once; internal guard assertions are not separately counted). Seeded varying true prices and nested exact/partial/failed reveals; three cap configurations; zero rents, zero builds, zero charges and positive charges. Independent truth scoring includes actual prefix cap, actual offline bound, probe costs and callback invocations. No formal Lean proof.

## Matched structural replay

Same IX-48 generator (21 cases, 182 stable epochs, 600 batches) as IX-50. Hidden truth is the inherited structural cost, not measured runtime. All arms reserve rho=1/4, eta=1/16, gamma=1/4. Quotes are manufactured around the truth with outward rounding. Exact/half/failed oracle outcomes are idealized nested intervals. Probe upper cost and true paid cost both equal ceil(cost_percent*F/100). Primary 20 arms use 1% cost and exact reveal, four uncertainty widths. Forty stress arms vary 5%/10% cost or half/failed reveal at 25%/50% uncertainty. 32 aggregate comparisons exactly match IX-50's always arms. No fitting or selection against a held-out runtime set.

| Width | Gate | Paid incl. probes | Builds | One-batch builds | Probes | Probe cost | Probe changes action |
|---:|---|---:|---:|---:|---:|---:|---:|
| 10% | none | 191126544 | 123 | 78 | 0 | 0 | 0 |
| 10% | always | 196032818 | 123 | 78 | 518 | 5369410 | 1 |
| 10% | service-gated | 191233698 | 123 | 78 | 149 | 570290 | 1 |
| 10% | pivotal | 191002271 | 123 | 78 | 4 | 1839 | 2 |
| 10% | net-now | 191126544 | 123 | 78 | 0 | 0 | 0 |
| 25% | none | 298515280 | 45 | 0 | 0 | 0 | 0 |
| 25% | always | 196493308 | 123 | 78 | 504 | 5198252 | 123 |
| 25% | service-gated | 193763654 | 123 | 78 | 279 | 2468598 | 123 |
| 25% | pivotal | 194352698 | 123 | 78 | 128 | 1895850 | 123 |
| 25% | net-now | 194869657 | 123 | 78 | 120 | 1890569 | 120 |
| 50% | none | 436096240 | 17 | 0 | 0 | 0 | 0 |
| 50% | always | 302612531 | 45 | 0 | 475 | 4855011 | 45 |
| 50% | service-gated | 300902213 | 45 | 0 | 333 | 3144693 | 45 |
| 50% | pivotal | 301311035 | 44 | 0 | 171 | 2559467 | 44 |
| 50% | net-now | 301501156 | 43 | 0 | 162 | 2557204 | 42 |
| 100% | none | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | always | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | service-gated | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | pivotal | 672429568 | 0 | 0 | 0 | 0 | 0 |
| 100% | net-now | 672429568 | 0 | 0 | 0 | 0 | 0 |

Forward 672429568; offline 171272800. The primary none arm retains unused measurement reserve, so its decisions can differ from IX-50's no-probe arm with eta=0. "Probe changes action" is the difference from the coarse action at the same state, not a counterfactual comparison with the trajectory of another policy.

### Stress controls

| Width | Probe charge | Reveal | Gate | Paid | Probes |
|---:|---:|---|---|---:|---:|
| 25% | 5% | exact | none | 298515280 | 0 |
| 25% | 5% | exact | always | 304316151 | 153 |
| 25% | 5% | exact | service-gated | 299057061 | 84 |
| 25% | 5% | exact | pivotal | 298019436 | 8 |
| 25% | 5% | exact | net-now | 298515280 | 0 |
| 25% | 10% | exact | none | 298515280 | 0 |
| 25% | 10% | exact | always | 303253303 | 68 |
| 25% | 10% | exact | service-gated | 299401453 | 41 |
| 25% | 10% | exact | pivotal | 298045830 | 8 |
| 25% | 10% | exact | net-now | 298515280 | 0 |
| 50% | 5% | exact | none | 436096240 | 0 |
| 50% | 5% | exact | always | 303693943 | 114 |
| 50% | 5% | exact | service-gated | 303693943 | 114 |
| 50% | 5% | exact | pivotal | 302129148 | 50 |
| 50% | 5% | exact | net-now | 302277112 | 42 |
| 50% | 10% | exact | none | 436096240 | 0 |
| 50% | 10% | exact | always | 436676571 | 20 |
| 50% | 10% | exact | service-gated | 436676571 | 20 |
| 50% | 10% | exact | pivotal | 436101030 | 5 |
| 50% | 10% | exact | net-now | 436096240 | 0 |
| 25% | 1% | half | none | 298515280 | 0 |
| 25% | 1% | half | always | 197130524 | 504 |
| 25% | 1% | half | service-gated | 194407380 | 288 |
| 25% | 1% | half | pivotal | 194534126 | 131 |
| 25% | 1% | half | net-now | 194869657 | 120 |
| 25% | 1% | none | none | 298515280 | 0 |
| 25% | 1% | none | always | 303713532 | 504 |
| 25% | 1% | none | service-gated | 300999297 | 298 |
| 25% | 1% | none | pivotal | 300414690 | 134 |
| 25% | 1% | none | net-now | 300405849 | 120 |
| 50% | 1% | half | none | 436096240 | 0 |
| 50% | 1% | half | always | 303270803 | 475 |
| 50% | 1% | half | service-gated | 301572090 | 352 |
| 50% | 1% | half | pivotal | 301521756 | 178 |
| 50% | 1% | half | net-now | 301501156 | 162 |
| 50% | 1% | none | none | 436096240 | 0 |
| 50% | 1% | none | always | 440951251 | 475 |
| 50% | 1% | none | service-gated | 440237729 | 434 |
| 50% | 1% | none | pivotal | 439638556 | 250 |
| 50% | 1% | none | net-now | 439633302 | 227 |

The archived JSON includes all aggregate arms and per-case primary results. These are structural sensitivity data; the exact oracle is unrealistically informative, and the failed reveal deliberately returns the original box while charging cost. This does not establish a CPU benefit or real interval coverage. No host timing, actual runtime probe design, confidence intervals, or independent runtime calibration was performed.

## Next pilot

Use service-gated as the information-preserving candidate: retain prebuy credit and avoid postbuy sign-certified probes. Freeze the paired held-out runtime calibration plan from IX-50, with a concrete measurement mechanism, independent roots, and end-to-end cost accounting. Include pivotal as a myopic negative control and failed/partial refinement controls. Test whether observed interval widths and the count of ambiguous postbuy boxes are small enough to make the model meaningful. Forward remains default until actual cost and containment measurements justify a change.

## Reproduce

    node paper/strategy9/ix51_decision_probes/decision.js > /tmp/ix51-audit.json
    cmp /tmp/ix51-audit.json paper/strategy9/ix51_decision_probes/audit.json
    node paper/strategy9/ix51_decision_probes/decision.js replay > /tmp/ix51-replay.json
    cmp /tmp/ix51-replay.json paper/strategy9/ix51_decision_probes/replay.json

Executed in the JS tool runtime before publication; hosted Node workflow requested separately.
