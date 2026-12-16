"use strict";
// Operational proof replay measurements. The all-state audit reference stream
// and the alternative arm are omitted from each independently delivered payload.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const child = require("node:child_process"), zlib = require("node:zlib");
const {load, cases} = require("./deps.js");
const {checkRows} = require("./benchmark.js");
const {compareRows, checkLegacy} = require("./qualify.js");
const {unpackStages} = require("./compose.js");
const sessionModule = require("./session.js");
const variants = ["coupled", "mutual_prune", "prune_mutual"];
const caps = {maxValues: 512, maxNodes: 2048, maxObjects: 8192};
const stamp = () => ({wall: process.hrtime.bigint(), cpu: process.cpuUsage()});
function elapsed(s) {
  const cpu = process.cpuUsage(s.cpu);
  return {wallMs: Number(process.hrtime.bigint() - s.wall) / 1e6,
    cpuMs: (cpu.user + cpu.system) / 1000};
}
const median = xs => {const a = xs.slice().sort((x, y) => x - y), n = a.length;
  return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;};

function sample(name, variant, filename) {
  const d = load(), {core, dag, bounded} = d, beginGraph = stamp();
  const src = d.source(name), graph = elapsed(beginGraph);
  const beginRead = stamp(), wire = fs.readFileSync(filename, "utf8"), fileRead = elapsed(beginRead);
  const phases = {}, memory = [], messages = [];
  function measure(key, f) {
    const begin = stamp(), r = f(), delta = elapsed(begin);
    const total = phases[key] || (phases[key] = {wallMs: 0, cpuMs: 0});
    total.wallMs += delta.wallMs; total.cpuMs += delta.cpuMs;
    const m = process.memoryUsage(); memory.push({phase: key, rssBytes: m.rss,
      heapUsedBytes: m.heapUsed, heapTotalBytes: m.heapTotal});
    return r;
  }
  const beginTotal = stamp();
  const payload = measure("parse", () => JSON.parse(wire));
  core.ok(payload.version === 1 && payload.name === name && payload.variant === variant,
    "composition benchmark payload identity");
  const decoded = measure("decode", () => ({
    data: variant === "coupled" ? {...payload.context,
      coupling: dag.unpackCoupling(payload.context.coupling)} : {...payload.context,
      stages: unpackStages(payload.context.stages)},
    bundle: {stream: dag.unpack(payload.stream), rows: payload.rows}
  }));
  const factory = (c, g) => bounded.makeBoundedExpectation(c, g, caps);
  const api = variant === "coupled" ? d.pc.main(core, d.risk, d.stat, d.cp, factory) :
    sessionModule.main(core, d.risk, d.stat, d.cp, factory);
  const C = measure("setup", () => api.verifier(src.g, decoded.data));
  measure("bellman", () => {
    for (const msg of decoded.bundle.stream) {
      const actions = C.stats().actions, begin = stamp(); C.append(msg);
      messages.push({kind: msg.kind, price: msg.price, start: msg.start,
        layers: msg.rows.length, actions: C.stats().actions - actions, ...elapsed(begin)});
    }
  });
  const rows = checkRows(d, C, decoded.bundle, src.frozen.deadlines, {}, {measure});
  const result = {rows, verification: C.stats(), setup: C.setup(), expectations: C.expectationStats()};
  const total = elapsed(beginTotal), peakProcessRSSKiB = process.resourceUsage().maxRSS;
  // Repeating an unchanged query schedule reuses all accepted table prefixes.
  // This diagnostic excludes policy materialization and does not re-append proofs.
  const beginQueries = stamp();
  for (let i = 0; i < 5; i++) checkRows(d, C, decoded.bundle, src.frozen.deadlines,
    {materialize: false});
  const repeatedClaims = {batches: 5, ...elapsed(beginQueries)};
  compareRows(core, result, src.frozen.coupled);
  if (variant === "coupled") checkLegacy(d, src, result, "coupled");
  const e = result.expectations;
  core.ok(e.values <= caps.maxValues && e.nodes <= caps.maxNodes &&
    e.objectInsertions <= caps.maxObjects, "composition benchmark capacities");
  const expected = JSON.parse(fs.readFileSync(path.join(__dirname,
    "composed-" + name + ".json"), "utf8"));
  if (variant !== "coupled") core.ok(JSON.stringify(rows) ===
    JSON.stringify(expected.arms[variant].rows), "composition timing full witness parity");
  return {status: "CBS20_COMPOSED_TIMING_SAMPLE_PASS", name, variant, graph, fileRead,
    total, phases, messages, repeatedClaims, verification: result.verification,
    expectations: result.expectations,
    memory: {peakProcessRSSKiB,
      maxObservedHeapUsedBytes: Math.max(...memory.map(x => x.heapUsedBytes)), boundaries: memory}};
}

function summarize(samples) {
  const stat = getter => ({wallMs: median(samples.map(x => getter(x).wallMs)),
    cpuMs: median(samples.map(x => getter(x).cpuMs))});
  const messages = samples[0].messages.map((m, i) => ({kind: m.kind, price: m.price,
    start: m.start, layers: m.layers, actions: m.actions, ...stat(x => x.messages[i])}));
  return {total: stat(x => x.total), phases: Object.fromEntries(
    Object.keys(samples[0].phases).map(k => [k, stat(x => x.phases[k])])), messages,
    repeatedClaims: {batches: 5, ...stat(x => x.repeatedClaims)},
    peakProcessRSSKiB: Math.max(...samples.map(x => x.memory.peakProcessRSSKiB)),
    maxObservedHeapUsedBytes: Math.max(...samples.map(x => x.memory.maxObservedHeapUsedBytes))};
}

const prefixScope = "Within each raw sample, sum that sample's measured parse, decode, setup and successive message durations; then take medians and matched-round differences. This excludes timer bookkeeping between phases and final claim/policy evaluation. Pairs use the same repetition index from the alternating sample schedule. Unchanged threshold queries reuse accepted prefixes. Complete replay differences are reported separately.";

function prefixCurvesFromSamples(samples) {
  function prefixes(sample) {
    const phases = sample.phases;
    let wallMs = phases.parse.wallMs + phases.decode.wallMs + phases.setup.wallMs;
    let cpuMs = phases.parse.cpuMs + phases.decode.cpuMs + phases.setup.cpuMs;
    const values = [{wallMs, cpuMs}];
    for (const m of sample.messages) {
      wallMs += m.wallMs; cpuMs += m.cpuMs; values.push({wallMs, cpuMs});
    }
    return values;
  }
  const result = {}, base = samples.coupled, basePrefixes = base.map(prefixes);
  for (const variant of variants.slice(1)) {
    const reduced = samples[variant];
    if (base.length !== reduced.length) throw Error("timed matched repetition count");
    const reducedPrefixes = reduced.map(prefixes);
    for (let k = 0; k < base.length; k++) {
      const x = base[k].messages, y = reduced[k].messages;
      if (x.length !== y.length) throw Error("timed prefix family width");
      for (let i = 0; i < x.length; i++) if (
        JSON.stringify([x[i].kind, x[i].price, x[i].start, x[i].layers]) !==
        JSON.stringify([y[i].kind, y[i].price, y[i].start, y[i].layers]))
        throw Error("timed prefix alignment");
    }
    const curve = basePrefixes[0].map((_, i) => {
      const pairs = base.map((_, k) => {
        const a = basePrefixes[k][i], b = reducedPrefixes[k][i];
        return {sampleIndex: k, coupledMs: a.wallMs, composedMs: b.wallMs,
          wallDifferenceMs: b.wallMs - a.wallMs,
          coupledCpuMs: a.cpuMs, composedCpuMs: b.cpuMs,
          cpuDifferenceMs: b.cpuMs - a.cpuMs};
      });
      const m = i ? base[0].messages[i - 1] : null;
      return {throughMessage: i - 1, ...(m ? {kind: m.kind, price: m.price} : {}),
        coupledMs: median(pairs.map(x => x.coupledMs)),
        composedMs: median(pairs.map(x => x.composedMs)),
        medianPairedWallDifferenceMs: median(pairs.map(x => x.wallDifferenceMs)),
        medianPairedCpuDifferenceMs: median(pairs.map(x => x.cpuDifferenceMs)), pairs};
    });
    const first = curve.findIndex((_, i) => curve.slice(i).every(
      x => x.medianPairedWallDifferenceMs < 0));
    const everyPair = curve.findIndex((_, i) => curve.slice(i).every(
      x => x.pairs.every(p => p.wallDifferenceMs < 0)));
    const completePairs = base.map((a, k) => ({sampleIndex: k,
      wallDifferenceMs: reduced[k].total.wallMs - a.total.wallMs,
      cpuDifferenceMs: reduced[k].total.cpuMs - a.total.cpuMs}));
    result[variant] = {
      firstSustainedFasterMessage: first < 0 ? null : curve[first].throughMessage,
      criterion: "negative median matched-round wall difference at this and every later prefix; final claim/policy evaluation excluded",
      firstSustainedFasterMessageInEveryPair: everyPair < 0 ? null : curve[everyPair].throughMessage,
      completeReplay: {medianPairedWallDifferenceMs: median(completePairs.map(x => x.wallDifferenceMs)),
        medianPairedCpuDifferenceMs: median(completePairs.map(x => x.cpuDifferenceMs)), pairs: completePairs}, curve
    };
  }
  return result;
}

function benchmark(name, repetitions = 3) {
  if (!cases.includes(name) || !Number.isSafeInteger(repetitions) || repetitions < 1 || repetitions > 9)
    throw Error("composition benchmark case/repetitions");
  const composed = JSON.parse(fs.readFileSync(path.join(__dirname, "composed-" + name + "-proof.json")));
  const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, "packed-" + name + ".json")));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "cbs20-compose-bench-"));
  const payloads = {}, samples = Object.fromEntries(variants.map(v => [v, []])), order = [];
  try {
    for (const variant of variants) {
      const payload = variant === "coupled" ? {
        version: 1, name, variant, context: baseline.context, ...baseline.arms.coupled
      } : {version: 1, name, variant,
        context: {...composed.base, stages: composed.arms[variant].stages},
        stream: composed.arms[variant].stream, rows: composed.claims};
      const wire = JSON.stringify(payload), filename = path.join(temp, variant + ".json");
      fs.writeFileSync(filename, wire);
      payloads[variant] = {rawBytes: Buffer.byteLength(wire),
        gzipBytes: zlib.gzipSync(wire, {level: 9}).length, filename};
    }
    for (let i = 0; i < repetitions; i++) {
      const schedule = i % 2 ? variants.slice().reverse() : variants.slice(); order.push(schedule);
      for (const variant of schedule) {
        const r = child.spawnSync(process.execPath, ["--max-old-space-size=1024", __filename,
          "sample", name, variant, payloads[variant].filename], {
          encoding: "utf8", maxBuffer: 16 * 1024 * 1024, timeout: 300000});
        if (r.error || r.status !== 0) throw Error("composed benchmark child " + variant + ": " +
          (r.error?.message || r.stderr));
        samples[variant].push(JSON.parse(r.stdout));
      }
    }
  } finally {fs.rmSync(temp, {recursive: true, force: true});}
  const medians = Object.fromEntries(variants.map(v => [v, summarize(samples[v])]));
  const prefixCurves = prefixCurvesFromSamples(samples);
  return {status: "CBS20_COMPOSITION_BENCHMARK_PASS", name, node: process.version,
    platform: process.platform, arch: process.arch, cpu: os.cpus()[0]?.model,
    availableLogicalCPUs: os.availableParallelism(),
    environmentNote: process.env.CBS20_COMPOSE_BENCH_NOTE || "External shared-host load is uncontrolled.",
    repetitions, order, caps,
    scope: "fresh process and verifier per sample; each payload contains one operational context, stream, and claim set; JSON parse, packed decode, original/stage proof checks, all Bellman suffixes, claims, and original concrete policies included; graph construction and file reads measured separately; no production, discovery, audit reference stream, all-state cross-comparison, process startup, or post-measurement parity checks in totals; no warm-up",
    memoryScope: "peak process RSS includes dependency loading, graph construction and source fixtures; observed heap maximum is sampled at phase boundaries and is a lower bound on live peak; cache caps are entry counts",
    prefixScope,
    payloads: Object.fromEntries(variants.map(v => [v, {rawBytes: payloads[v].rawBytes,
      gzipBytes: payloads[v].gzipBytes}])), medians, prefixCurves, samples};
}

module.exports = {sample, benchmark, prefixCurvesFromSamples, prefixScope};
if (require.main === module) {
  const [cmd, name, arg, filename] = process.argv.slice(2);
  if (cmd === "sample") console.log(JSON.stringify(sample(name, arg, filename)));
  else if (cmd === "case") console.log(JSON.stringify(benchmark(name, arg === undefined ? 3 : Number(arg))));
  else throw Error("use case NAME [REPETITIONS] or internal sample");
}
