# Research evidence audit — 2026-12-08

Scope: public repository branch and PR inventory, selected primary study reports, proof arguments and recorded CI job steps. This is a scientific claim review, not a comprehensive source review, secret scan, literature novelty determination, or independent reproduction of all experiments. No hardware submissions or changes to experiment code. Public, generic research only.

## Snapshot

32 branches and 32 PRs (25 open, seven merged) at the time of inspection. Main is b9b49778be334b817085ff445ef5102b12f4e96e. Root and research/AGENTS.md returned 404 at this pin. The open research stacks contain work absent from main. PR #9 currently reaches IX-71 although its title ends at IX-69.

Pinned sources:
- [Main research guide](https://github.com/patrickdugan/hybrid-notebook/blob/b9b49778be334b817085ff445ef5102b12f4e96e/research/dyadic_observables/README.md)
- [IX notebook, PR 9](https://github.com/patrickdugan/hybrid-notebook/tree/32a4e5926aa29034672e44fdaf1296810e267399/paper/strategy9)
- [Tensor geometry through TG-15, PR 32](https://github.com/patrickdugan/hybrid-notebook/tree/b07d3c4ebba1ddd0acd4a7c585849e5ce39fc8d7/paper/strategy9/tensor_geometry_interface)
- [Topology pilot, PR 27](https://github.com/patrickdugan/hybrid-notebook/tree/6c7ea4d08d24f7c633e15520a42342de3e419674/research/ix_tqft_01)
- [Finite toy hardware study, PR 14](https://github.com/patrickdugan/hybrid-notebook/tree/04ab485b0cea219772b739f587f0f787132c78ae/research/shor_toy_efficiency/shor01)
- [Spectator calibration, PR 26](https://github.com/patrickdugan/hybrid-notebook/tree/7a8679113c910e5b8ac9a4bd7ad148d775d43cf0/research/shor_toy_efficiency/tensor_stage07)
- [Matched-duration CPU candidate, PR 30](https://github.com/patrickdugan/hybrid-notebook/tree/f35777e37cce85681d5874427849fa5461625fcc/research/shor_toy_efficiency/tensor_stage08)

## Claim ledger

| Study | Evidence | Scope/limit |
|---|---|---|
| IX-49 | Sharp deterministic excess-cost competitive factor max(2,1+1/rho), matching lower bound; 3,793,352 recorded checks. Reviewed proof structure, including cap feasibility and unit-rent adversarial stopping. | Fixed quoted-cost buy-once epoch, rho>0. No finite general factor at rho=0. Not a general partial acquisition or runtime bound. Novelty review outstanding. |
| TG-09 | Aligned interface rank 4m-3 for odd m>=3, 4m-4 for even m>=2; m=1 rank 1. Fourier-line proof and exact progressive reconstruction. | Rank-optimal linear coordinates for specified incidence family; not arbitrary coding, memory, or circuit complexity. All translations change rank substantially. |
| IX-64 | 30/30 complete 6–15-qubit synthetic fixtures; 32,463,770 vs 83,656,794 charged work; conditional fallback bound. | Known supported circuit family, exact structural cost model and adequate memory; no physical runtime or general asymptotic result. |
| IX-56 | 153,088 vs 1,966,592 simulated shots at matched 324/324 certification. | Six-qubit exact classical control certifies all with zero shots; simulated measurement reuse. |
| IX-63 | Demand contraction exceeds cap on one 15-qubit root. | Structural dependence matters; failures must stay in aggregate. |
| IX-70/71 | Both IX-70 candidates fail; IX-71 native wins 2/12 matched CPU cases against orbit cache. | Keep existing scoped claims; overhead and low-overlap controls matter. |
| TG-09/10 | Exact progressive coordinate result and paced loopback timing gain. | Single host; unpaced ratio 1.040031; no WAN or bit-complexity conclusion. |
| TG-13/14/15 | Exact certificate tests and conditional elapsed time gains. TG-15 targeted ratio 0.669505; aggregate vs fixed3 1.093367 fails. TG-14 wide-radius enclosing adjoints remain faster overall. | Fixed synthetic query families; logical retained vector count excludes other memory. |
| IX-TQFT-01 | 882/896 topology-cache hits and 896 checked perturbation bounds. | Small connected closed oriented 2D Frobenius grammar; known closed-form baseline strongest; cache-key, bit, wall-time costs excluded. |
| Fez studies | Finite toy control improvements and resolved spectator exposure contrasts. R3 two-axis nonconformality unresolved. | No general algorithmic advantage or identified microscopic mechanism. Stage08 is CPU-only, actual matched schedules unverified. |

Historical timing hygiene: IX-42/43 original timeout-based child waiting distorted timing. Corrected IX-42b crossover 234 epochs; IX-43b eager comparator still faster overall. Use corrected results and explicit calibration accounting.

## Independent check during this audit

Constructed aligned tile incidence matrices directly over F_1009 for m in {1,2,3,4,5,6,7,8,9,10,12}, k in {1,2,3}, N=mk. Gaussian elimination matched the TG-09 predicted rank in all 33 cases. This provides finite independent lower-bound witnesses over a prime field; the published Fourier-line upper bound is a separate proof. Reproduction using Node (no repository imports):

```js
const p=1009;
function rank(A){
  let a=A.map(r=>r.slice()),r=0;
  const inv=x=>{let a=x,b=p-2,y=1;
    while(b){if(b%2)y=y*a%p;a=a*a%p;b=Math.floor(b/2)}return y};
  for(let c=0;c<a[0].length&&r<a.length;c++){
    let q=r;while(q<a.length&&!a[q][c])q++;
    if(q===a.length)continue;
    [a[q],a[r]]=[a[r],a[q]];
    let f=inv(a[r][c]);
    for(let j=c;j<a[0].length;j++)a[r][j]=a[r][j]*f%p;
    for(let i=r+1;i<a.length;i++){let z=a[i][c];
      if(z)for(let j=c;j<a[0].length;j++)
        a[i][j]=(a[i][j]-z*a[r][j]%p+p)%p;
    }r++;
  }return r;
}
let passed=0;
for(const m of [1,2,3,4,5,6,7,8,9,10,12])
for(const k of [1,2,3]){
  const N=m*k,A=[];
  for(let a=0;a<m;a++)for(let b=0;b<m;b++){
    let row=Array(4*N).fill(0);
    for(let x=a*k;x<(a+1)*k;x++)for(let y=b*k;y<(b+1)*k;y++)
      for(const t of [x,N+y,2*N+(x+y)%N,3*N+(x-y+N)%N])
        row[t]=(row[t]+1)%p;
    A.push(row);
  }
  let expected=m===1?1:4*m-(m%2?3:4);
  if(rank(A)!==expected)throw Error('rank mismatch');
  passed++;
}
console.log(passed+'/33');
```

## Verification coverage

- [Main offline replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47952684947): both integrity and CPU quantum-offline jobs successful.
- [IX branch stopping-risk replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47966268825): eight jobs successful, including dedicated IX-70/71 deterministic replay and matched CPU timing; IX-64–69 replay jobs and core exact audits.
- [TG-15 head inherited CI](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47973048002): success, but job steps cover import provenance and IX-49; they do not run TG-15 itself. TG-15's documented local audits/timings are distinct.
- [Topology replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47953384419): success reported.
- [Finite toy result replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47819119445) and [spectator result replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47963624408): successful verifier jobs.

## Assessment

The strongest standalone scientific claims concern explicit restricted mathematical models: the IX-49 online acquisition theorem and TG-09 exact rank hierarchy. IX-64 is a useful conditional selector result. A serious publication review should separate theorem proofs, deterministic receipt checks, descriptive host timing, modeled shot/work budgets, and physical device measurements. Green CI indicates the named checks passed; it cannot establish novelty or a complexity separation. The preserved negative controls and corrected timings materially strengthen the evidentiary record.

The reviewed evidence does not establish a general efficient classical simulation theorem, asymptotic quantum-computational advantage, a complexity-class collapse, or a cryptanalytic breakthrough. No extrapolation from finite synthetic workloads is warranted. Independent literature review, complete end-to-end cost accounting and external replication are outstanding. The audit itself is documentary with the independent rank check above; no full suite rerun, new hardware work or modifications to existing study branches.
