# IX-44b local-agent execution handoff

## Frozen status

IX-44's original hybrid cumulative-cost gate failed because of quote calibration cost. Hosted run [47786591097](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47786591097) passed 108,288 interval checks, 81,758 exact integer centers and 72 quote checks. See hosted_summary.json. Repeat2 was an existing comparison arm: 1.01949x eager aggregate wall cost and 4.32134x cold-miss acceleration over hit-first without incremental calibration. These values are descriptive evidence only.

## Objective

Register Repeat2 as the primary candidate on an independent local fresh-seed replay, with no changes to its admission rule, native kernels, roster, or timing boundary. Run a cross-machine historical-seed replay separately to assess portability. CPU only; no paid inference or QPU submission. WSL2/Linux, one available CPU pinned, at most 6 GiB address-space cap, GNU time/coreutils, Boost, C++17 and Python 3.13 recommended. Do not occupy the RTX 5080 for this study.

## Fixed execution

From the repository root, verify the branch/commit and worktree first. Read any applicable AGENTS.md. The driver refuses to store raw output under the checkout and retains external watchdogs with blocking Python waits.

```sh
p=research/dyadic_observables/ix44_cumulative_admission
python "$p/local_agent.py" --self-check
python "$p/local_agent.py" --mode historical --out /tmp/ix44b-historical
python "$p/local_agent.py" --mode fresh --out /tmp/ix44b-fresh
```

Use unique output paths on repeated invocations; never overwrite a failed receipt. Historical seeds: 440117/440923. Fresh seeds: 441117/441923. Identical ten workload strata, four seeds per stratum, six actual arms, fresh reference workers and independent construction quotes for the quote-dependent arms. Freeze and hash the quotes before generating confirmation plans. Run each mode once before inspecting comparative performance; preserve all unfavorable outcomes. Keep the historical and fresh reports separate.

## Primary fresh gate

Repeat2 must have aggregate worker cost <=1.05x eager, cold-miss speedup >=1.15x over hit-first, full-sparse-refresh median cost <=1.05x batch, and zero persistent builds on that single-epoch sparse-refresh stratum. It incurs zero new calibration expenditure because it uses no quote. Charge the full new quote bill separately to rent and rent_only as in the parent. Historical policies are treated as available sunk costs. Report the original rent gate without changing it. No threshold tuning or arm replacement after observing fresh outcomes.

## Receipts and handoff

Preserve environment.json, source_hashes.json, controls.txt, policy.json and SHA-256, both summary.json files, local_verdict.json, per-case paired receipts and full raw worker logs. Record OS/compiler/CPU, exact git commit, runtime, RSS, cache lifecycle, every correctness gate and all negative strata. Note that the reference shares parent kernels. Cross-machine agreement is descriptive, not a universal competitive bound.

Commit a concise local results report and compact verification receipts under results/local/ on the IX-44 research branch, including failures or partial progress. Keep secrets and unrelated files out of Git; use compressed raw artifacts only if reasonably sized, otherwise provide hashes and a durable artifact location. Push to hybrid-notebook and verify the remote commit and relevant files; update draft PR #3 or open a separate draft if branching is necessary. Return a commit-pinned URL and actual test status. If blocked, record the exact error rather than improvising a performance result.
