import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const pin = '14e902728a77fe5fdb6a8292664e415a1d042151';
const root = resolve(process.argv[2] || '.');
const git = (...args) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8'}).trim();
if (git('rev-parse', 'HEAD') !== pin || git('status', '--porcelain', '--untracked-files=no')) {
  throw Error('Expected an unchanged pinned tensor-lab checkout');
}
const load = file => import(pathToFileURL(resolve(root, 'experiments/hadamard_qft', file)).href);
const w = await load('qft07/weyl_cells.mjs');
const run = await load('qft18/runner.mjs');
const {roots15, schedule15, baselineStep15} = await load('qft15/ledger.mjs');
const {stableSplit} = await load('qft15/candidate.mjs');
const {extraRoots} = await load('qft17/compiled.mjs');
const atoms = entries => [...entries].map(({l, a, b, re, im}) => [l, String(a), String(b), re, im]);
const masks = list => list.map(([l, a, t]) => [l, String(a), t]);

function sweepStep(C, M, config, layer) {
  const R = run.sweepRadial(C, M, layer.hop, config.tailBudget / config.T);
  let V = R.out;
  for (const mask of layer.freq) V = w.phaseMask(C, V, ...mask);
  for (const mask of layer.pos) V = w.fft(C, w.phaseMask(C, w.fft(C, V, -1), ...mask), 1);
  return {M: w.prune(V, config.K, config.pruningBudget / config.T).out, cutoff: R.cutoff};
}

const cases = run.cases18().map(config => {
  const C = w.ctx(config.p, config.n);
  const input = config.kind === 'prior' ? roots15(C, config) : extraRoots(C, config);
  const layers = Array.from({length: config.T}, (_, t) => schedule15(C, config, t));
  const modes = Object.fromEntries(['sweep', 'hybrid'].map(mode => {
    const result = run.solve18(config, mode);
    const endpoint = atoms(result.M.values());
    const split = mode === 'hybrid' ? stableSplit(C, input, config.switchCap) : null;
    const cost = split && {
      admission_shadow_work: result.ledgerWork,
      split_projections: split.projections,
      candidate_forecast_including_split: result.candidateWork,
      candidate_execution_excluding_split: result.candidateAttempted ? result.candidateWork-split.projections : 0,
      candidate_attempted: result.candidateAttempted,
      fallback_generated: result.admitted ? 0 : result.generated,
      fallback_emitted: result.admitted ? 0 : result.emitted,
      fallback_visits: result.admitted ? 0 : result.visits
    };
    if (result.admitted) {
      return [mode, {receipt: run.scalarReceipt18(result), cost, endpoint, split: atoms(split.terms)}];
    }
    let point = input;
    const checkpoints = layers.map(layer => {
      const step = mode === 'sweep' ? sweepStep(C, point, config, layer)
        : baselineStep15(C, point, config, layer);
      point = step.M;
      return {cutoff: step.cutoff, point: atoms(point.values())};
    });
    if (JSON.stringify(atoms(point.values())) !== JSON.stringify(endpoint)) {
      throw Error(`Checkpoint trace diverges from upstream endpoint for ${config.id}/${mode}`);
    }
    return [mode, {receipt: run.scalarReceipt18(result), cost, endpoint, checkpoints}];
  }));
  return {
    config, input: atoms(input.values()), modes,
    layers: layers.map(({hop, freq, pos}) => ({hop, freq: masks(freq), pos: masks(pos)}))
  };
});
console.log(JSON.stringify({pin, cases}));
