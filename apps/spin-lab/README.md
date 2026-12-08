# Spin Materials Lab

CPU-only finite variational laboratory for the ferromagnetic transverse-field Ising model

`H = -sum_(i,j in bonds) Z_i Z_j - h sum_i X_i`, with J=1.

An open chain or periodic ring of 3–12 spins is supported. The application searches 49 one-layer rational-angle circuits and one Z-polarized trial state, evaluates exact Pauli expectations through the existing Hybrid Notebook engine, and reuses those observables across arbitrary registered field strengths. No circuit or cache is shared across different angle choices. The field is a Hamiltonian coefficient, not a change in state preparation.

## Quick start

Node 22, from the repository root:

```sh
node apps/spin-lab/cli.js sweep --out-dir spin-demo
```

Open spin-demo/report.html. The report includes the energy per spin, chosen trial state, transverse magnetization, longitudinal order `<(sum Z_i/n)^2>`, nearest-neighbor correlations, and full ZZ and connected-correlation maps. Exact fractions and circuit definitions live in sweep.json; energies.csv is suitable for plotting or analysis in other tools.

Fields are integer thousandths of h/J. Example:

```sh
node apps/spin-lab/cli.js sweep --qubits 8 --boundary ring --fields 0,500,1000,1500,2000 --out-dir ring
node apps/spin-lab/cli.js reweight --sweep spin-demo/sweep.json --fields 375,875,1375 --out-dir reweighted
```

Reweight uses the stored exact observable numerators and denominators and performs no new contractions. It expects an application-generated sweep file; it does not authenticate arbitrary imported data.

## Independent ground reference

```sh
python -m pip install qiskit==2.2.3 scipy==1.16.3
python apps/spin-lab/independent.py --sweep spin-demo/sweep.json --out spin-demo/ground.json
node apps/spin-lab/cli.js report --sweep spin-demo/sweep.json --ground spin-demo/ground.json --out spin-demo/report.html
```

Qiskit checks every exact Pauli expectation against a floating statevector. SciPy constructs the small sparse Ising Hamiltonian independently and estimates its lowest eigenvalue at each field, checks the eigenpair residual, and compares all candidate energies with it. At h=0 the all-zero ground state is chosen explicitly from the degenerate ground space. Numerical eigensolutions are not certified spectral lower bounds. The optional reference also records numerical ground-state transverse magnetization and longitudinal squared order.

## Export a candidate for hardware comparison

```sh
node apps/spin-lab/cli.js export --sweep spin-demo/sweep.json --field 1000 --out-dir selected
```

This exports the selected rational circuit, Hamiltonian-weighted observable roster, and the existing debugger's qubitwise measurement plan. The debugger's Qiskit bridge can export OpenQASM or simulate measurements. Real hardware submission is a separate authorized workflow.

## Benchmark and limitations

```sh
node apps/spin-lab/test.js
node --expose-gc apps/spin-lab/cli.js benchmark --out benchmark.json --repetitions 3
```

The exact comparison matches the full statevector, budgeted fresh demand and orbit-cache engines on the same complete grid, including compilation, acquisition and all observable reads. Each engine is warmed up once; timings rotate arm order. The statevector and journal use exact integer arithmetic; independent Qiskit uses floating point, so its timings are a different numerical contract. Logical work is not wall time. Memory includes unmeasured scratch/runtime overhead. No GPU, TPU or QPU use.

The angular grid uses cos/sin pairs (1,0), (4,±3)/5, (3,±4)/5 and (0,±1). The displayed angles are rounded labels for these exact rational pairs. The plus initial state is prepared by Ry(pi/2) on each site. A single commuting ZZ layer and a single X layer follow. The all-zero product state is also included. The report compares against the two polarized endpoints and the analytic optimum over uniform tilted pure-product states, E=-b(1-x²)-hnx with x=min(hn/(2b),1) for b bonds. This uniform product is a separate trial reference and not an optimization over all site-dependent product states. At h/J=1 it gives -65/7, below the coarse entangling grid; the lab exposes this shortfall. Integer fraction comparisons rank energies exactly, with deterministic first-candidate tie breaking. The ansatz grid is coarse and generally lies above the true ground energy; its selected state can change discontinuously and is not evidence of a thermodynamic phase transition. No asymptotic quantum advantage claim.

Default eight-spin example: 50 states, 58 observables per state, 2,900 exact expectations, 450 candidate/field energies across nine fields. 116 local assertions pass, including exact statevector parity for every candidate. Source engine history is unchanged.
