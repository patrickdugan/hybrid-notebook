# IX-37: Spending-capped online adjoint admission

Parent IX-36 40f0e0a38dfc0c54812d6a109ba317914d0b7aee (both hosted checks passed). General synthetic signed-shift cost replay only. No quantum execution, measured runtime, cryptographic inputs or changes to the manuscript.

## Prefix expenditure theorem

Let A be cumulative paid service and purchase work, L a lower bound on the cumulative cost of always-forward execution. Initially A=L=0. Choose a nonnegative rational slack rho=p/q with q>0. For the next query, before service, obtain lower bound F_lo and upper bound F_hi on forward cost, and upper bound G_hi on cached service. A candidate purchase P >= 0 plus cached service can be admitted only if q(A+P+G_hi) <= (q+p)(L+F_lo). Charge actual purchase plus observed service and increment L by F_lo. If the candidate is rejected, execute forward and update both A and L by the observed forward cost. Assuming each quoted bound holds, induction gives A <= (1+rho)L <= (1+rho) times true cumulative always-forward cost, at every prefix. The forward update preserves the invariant because rho>=0. The algorithm never observes the actual counterfactual forward cost of a cached request. Bounds are on the modeled service and purchase work; incremental controller overhead H_t yields the honest additive bound total<= (1+rho) forward + H_t (and shared nonnegative input work does not worsen the core ratio). No claim of a bound on unmodeled wall time. No cache capacity limit or eviction; prices fixed within epoch. A changed operator resets the epoch, and any paid work from previous epochs must still be included.

For rho=0, an initial workload with no affordable first cache purchase can be impossible to improve under a strict prefix guarantee. Take repeated identical requests with F=10, G=2, and both purchase options costing 9. The first cached request costs 11, exceeding its forward budget; a forward request creates no slack. Induction forces forward indefinitely for any policy restricted to these purchases and exact per-prefix no-overspend. Offline cache purchase becomes profitable after two queries. Positive slack permits a controlled exploration expenditure. This is an obstruction in this access model, not a universal impossibility of learning safe caches.

## Implemented policies

Both policies require G_hi<=F_lo before considering a cache action; cached service otherwise abstains. Opportunistic chooses the cheaper safe immediate purchase (all missing coordinates or full cache), using no future information. Patient accumulates nonnegative certified excess rent F_lo-G_hi as evidence, with per-coordinate credit capped at its cost and whole-cache credit capped at full build cost. It requires sufficient evidence for a candidate, then applies the same spend guard; when both ready and safe it prioritizes the full cache. Credits do not themselves pay for a purchase and are not asserted to certify a competitive ratio. Unlike IX-36, partial purchases only occur when the whole current request can be served from the cache. Prior partial purchases are sunk when a full cache is bought; they remain charged. Four fixed slack choices (0,10%,25%,50%) and both policies are reported, with no tuning against observed outcomes.

## Trace replay and accounting

Reconstruct all 816 original IX-35 query supports using the pinned deterministic RNG, then map the IX-36 frozen and derived shift traces to their sources. IX-36 previously checked the scalar centers and exact lazy build charges. This follow-up checks each forward lower/upper and cached upper bound against the recorded realized cost. F_lo is the exact sparse/Karatsuba contraction score plus mandatory forward output visits, dropping the nonnegative directed dot-product work. F_hi and G_hi are the original conservative quotes. For cached requests, only chosen service work is passed to settlement; the auditor uses the counterfactual forward cost to check the invariant. Explicit controller score counts checks, probes, updates, purchase bookkeeping; setup/quote recurrences are epoch metadata as in IX-36. It is not CPU cycles or a complete memory-cost model. Root construction is shared and excluded as in parent. Common support construction is included when comparing total costs. Reorderings are not independent data. No new numerical approximation or quantum flag: all original certificates meet the normalized 0.005 target.

Replay all 270 IX-36 traces (90 support streams at three weights) with eight policies and independently rerun recorded early-stop prefixes. The abstract stress includes 1000 seeded sequences of variable supports, prices and conservative service quotes, including zero-price purchases and cases where cached service is expensive. The separate zero-slack obstruction is checked for every policy. The finite replay corroborates the written induction, not a substitute for it.

## Primary comparison

Predeclare the 25% slack patient and opportunistic arms as illustrative comparisons, retaining all other arms and losing prefixes. The fixed benchmark includes eager, tight and lazy hindsight strategies; the previous IX-36 costs are also kept. Results are in results.json, with compact event and prefix tables in traces/. The full cost bound excludes controller operations; total measured operation-score ratios include them. A cap reduces downside, but conservative lower bounds and evidence thresholds can lose useful reuse. A measured runtime admission policy, tighter prospective service bounds and independent new streams remain open.

{
  "reconstructedQueries": 816,
  "streams": 270,
  "policies": 8,
  "policyRuns": 2160,
  "checks": 91008,
  "abstractChecks": 125088,
  "worstAbstractCoreRatio": 1.425
}

Replay:

    node paper/strategy9/ix37_capped_adjoint/audit.js --check

No QPU use. No new Lean proof; this is a written mathematical theorem and finite exact-integer accounting replay.
