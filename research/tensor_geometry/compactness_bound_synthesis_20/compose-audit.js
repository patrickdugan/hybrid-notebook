"use strict";
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const {load, cases} = require("./deps.js");
const composition = require("./compose.js");
const sessionModule = require("./session.js");

const orders = Object.freeze({mutual_prune: ["mutual", "prune"],
  prune_mutual: ["prune", "mutual"]});
const copy = x => JSON.parse(JSON.stringify(x));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const count = g => g.actions.reduce((s, a) => s + a.length, 0);
const graphKey = g => JSON.stringify({n: g.n, start: g.start, actions: g.actions},
  (_, v) => typeof v === "bigint" ? v.toString() : v);
const bytes = x => Buffer.byteLength(JSON.stringify(x));
const gzipBytes = x => zlib.gzipSync(JSON.stringify(x), {level: 9}).length;

function app(d = load()) {
  const {core, risk, stat, cp, pc, plain, dag, bounded, source} = d;
  const {ok, R, add, mul, parse, cmp} = core;
  const factory = (c, g) => bounded.makeBoundedExpectation(c, g);
  const session = sessionModule.main(core, risk, stat, cp, factory);
  const fail = () => {throw Error("proof replay called discovery/production");};
  const replayCP = {...cp, discover: fail, prune: fail, liftedSSP: fail};
  const replayStat = {...stat, compile: fail, solve: fail};
  const replayRisk = {...risk, ssp: fail};
  const readonly = sessionModule.main(core, replayRisk, replayStat, replayCP, factory);
  const readonlyPlain = pc.main(core, replayRisk, replayStat, replayCP, factory);
  for (const checked of [readonly, readonlyPlain]) {
    checked.produce = fail; checked.tableProducer = fail;
    if (checked.discover) checked.discover = fail;
  }

  function checkClaims(bundle, frozen) {
    ok(bundle.rows.length === frozen.coupled.rows.length, "composed row count");
    let faces = 0, targets = 0;
    for (let i = 0; i < bundle.rows.length; i++) {
      const a = bundle.rows[i], b = frozen.coupled.rows[i];
      ok(a.H === b.H && same(a.max, b.max) && same(a.faces, b.faces),
        "frozen composed maxima and face extrema");
      ok(a.targets.length === b.targets.length, "composed target count");
      for (let j = 0; j < a.targets.length; j++) {
        const x = a.targets[j], y = b.targets[j];
        ok(x.status === y.status && same(x.trail, y.trail), "composed search path");
        if (x.status === "CERTIFIED") {
          ok(x.cost === y.cost && x.p === y.p && x.lambda === y.lambda,
            "frozen composed sharp result");
        } else ok(x.max_probability === y.max_probability, "composed infeasibility");
        targets++;
      }
      faces += a.faces.length;
    }
    return {maxima: bundle.rows.length, faces, targets};
  }

  function tables(stream) {
    const T = new Map();
    for (const m of stream) {
      const key = m.kind === "max" ? "max" : m.price;
      const old = T.get(key) || [];
      ok(old.length === m.start, "checked stream extension in cross-comparison");
      T.set(key, [...old, ...m.rows]);
    }
    return T;
  }

  // Both streams have already passed the Bellman verifier. Cross-comparison
  // expands each class label to every original state. The local witness check
  // evaluates the derived concrete action on independently checked reference
  // labels, including all scalar ties represented in the frozen query stream.
  function checkAllStates(original, base, ctx, refStream, stream) {
    const T = tables(refStream), U = tables(stream);
    ok(T.size === U.size, "composed table families");
    let labels = 0, selectedActions = 0, weightedTerms = 0;
    for (const [key, rows] of U) {
      const reference = T.get(key), face = key !== "max", width = face ? 3 : 2;
      ok(reference && reference.length === rows.length, "composed table horizons");
      for (let h = 0; h < rows.length; h++) for (let u = 0; u < original.n; u++) {
        const expected = reference[h][base.map[u]], actual = rows[h][ctx.map[u]];
        ok(same(expected.slice(0, width), actual.slice(0, width)),
          "all-original-state label equality");
        labels++;
        if (!h || u === original.n - 1) continue;
        const prev = reference[h - 1];
        const expectation = (a, k) => {
          let s = R(0);
          for (const [v, w] of a.out) {
            s = add(s, mul(R(w, a.d), parse(prev[base.map[v]][k])));
            weightedTerms++;
          }
          return s;
        };
        for (let k = 0; k < actual.length - width; k++) {
          const a = original.actions[u][ctx.lift[u][actual[width + k]]];
          ok(a, "derived concrete action");
          if (face) {
            ok(cmp(add(R(a.c), expectation(a, 0)), parse(expected[0])) === 0 &&
              cmp(expectation(a, k + 1), parse(expected[k + 1])) === 0,
              "concrete composed face action");
          } else {
            ok(cmp(expectation(a, 0), parse(expected[0])) === 0 &&
              cmp(add(R(a.c), expectation(a, 1)), parse(expected[1])) === 0,
              "concrete composed maximum action");
          }
          selectedActions++;
        }
      }
    }
    return {allOriginalStateLabels: labels, concreteSelectedActions: selectedActions,
      concreteWeightedTerms: weightedTerms};
  }

  function build(name, {repeatProbe = name === "cap3-serial", progress = () => {}} = {}) {
    const {g, frozen} = source(name), Q = stat.compile(g);
    const base = {continuation: frozen.certificate, stationary: Q.proof};
    // The frozen all-state proper continuation is independently verified.
    // No SSP solve is needed for this composition experiment.
    progress("stationary reference production");
    const reference = plain.produce(g, base, frozen.deadlines);
    checkClaims(reference, frozen);
    const artifact = {version: 1, name, base, claims: reference.rows,
      reference: dag.pack(reference.stream), arms: {}, probes: {}};
    const discovery = {};
    for (const [key, order] of Object.entries(orders)) {
      progress(key + " discovery");
      const p = session.discover(g, base, order);
      progress(key + " production");
      const bundle = session.produce(g, p.context, frozen.deadlines);
      checkClaims(bundle, frozen);
      ok(same(bundle.rows, artifact.claims), "shared exact query claims");
      artifact.arms[key] = {stages: composition.packStages(p.context.stages),
        stream: dag.pack(bundle.stream)};
      discovery[key] = p.discovery;
      if (repeatProbe) {
        const extended = session.discover(g, base, [...order, ...order]);
        ok(same(extended.context.stages.slice(0, 2), p.context.stages),
          "deterministic repeated prefix");
        artifact.probes[key] = {stages: composition.packStages(extended.context.stages.slice(2))};
        discovery[key + "_repeat"] = extended.discovery.slice(2);
      }
    }
    progress("independent proof-only all-state replay");
    return {artifact, discovery, receipt: replay(name, artifact)};
  }

  function replay(name, artifact) {
    ok(artifact && artifact.version === 1 && artifact.name === name &&
      same(Object.keys(artifact.arms), Object.keys(orders)), "composition artifact identity");
    const {g, frozen} = source(name), base = copy(artifact.base);
    ok(base.continuation.lower.every((x, i) => x === frozen.certificate.lower[i]),
      "frozen composed all-state boundary");
    const claims = copy(artifact.claims), refStream = dag.unpack(artifact.reference);
    const reference = readonlyPlain.replay(g, base,
      {stream: refStream, rows: claims}, frozen.deadlines, {materialize: true});
    checkClaims(reference, frozen);
    const baseCtx = readonlyPlain.open(g, base), arms = {}, contexts = {}, decoded = {};
    for (const [key, order] of Object.entries(orders)) {
      const a = artifact.arms[key], stages = composition.unpackStages(a.stages);
      ok(same(stages.map(x => x.kind), order), "declared composition order");
      const context = {...base, stages}, stream = dag.unpack(a.stream);
      const result = readonly.replay(g, context, {stream, rows: claims},
        frozen.deadlines, {materialize: true});
      const parity = checkClaims(result, frozen), ctx = readonly.open(g, context);
      const allStates = checkAllStates(g, baseCtx, ctx, refStream, stream);
      contexts[key] = context; decoded[key] = {ctx, stream};
      arms[key] = {
        states: ctx.g.n, actions: count(ctx.g), parity, ...allStates,
        verification: result.verification, expectations: result.expectations,
        setup: result.setup, rows: result.rows,
        bytes: {stagesRaw: bytes(stages), stagesPacked: bytes(a.stages),
          stagesPackedGzip: gzipBytes(a.stages), tableRaw: bytes(stream),
          tablePacked: bytes(a.stream), tablePackedGzip: gzipBytes(a.stream),
          contextPlusTable: bytes({...base, stages: a.stages}) + bytes(a.stream),
          contextPlusTableGzip: gzipBytes({...base, stages: a.stages}) + gzipBytes(a.stream)}
      };
    }
    const probes = {};
    for (const [key, p] of Object.entries(artifact.probes || {})) {
      ok(Object.hasOwn(orders, key), "known repeated composition arm");
      const extra = composition.unpackStages(p.stages);
      ok(same(extra.map(x => x.kind), orders[key]), "repeated composition order");
      const context = {...contexts[key], stages: [...contexts[key].stages, ...extra]};
      const ctx = readonly.open(g, context), ref = decoded.mutual_prune;
      const identicalToMutualPrune = graphKey(ctx.g) === graphKey(ref.ctx.g);
      let concrete = null;
      if (identicalToMutualPrune) {
        const r = readonly.replay(g, context, {stream: ref.stream, rows: claims},
          frozen.deadlines, {materialize: true});
        checkClaims(r, frozen);
        concrete = {...checkAllStates(g, baseCtx, ctx, refStream, ref.stream),
          verification: r.verification};
      }
      probes[key] = {stages: ctx.setup.composition.slice(2),
        states: ctx.g.n, actions: count(ctx.g), identicalToMutualPrune, concrete};
    }
    return {status: "CBS20_COMPOSED_REPLAY_PASS", name,
      proofOnly: true, discoveryAndProductionDisabled: true,
      original: {states: g.n, actions: count(g)},
      reference: {states: baseCtx.g.n, actions: count(baseCtx.g),
        verification: reference.verification}, arms, probes,
      artifactBytes: bytes(artifact), artifactGzipBytes: gzipBytes(artifact)};
  }

  function controls() {
    const rejected = [];
    function reject(name, f) {
      let threw = false; try {f();} catch {threw = true;}
      ok(threw, "invalid composition accepted: " + name); rejected.push(name);
    }
    // Distinct action sets merge. Pruning deletes an action, making the old
    // action-indexed relation stale on the new graph.
    const g = {n: 4, start: 0, actions: [
      [{c: 2, d: 1, out: [[3, 1]]}, {c: 3, d: 1, out: [[2, 1]]}],
      [{c: 2, d: 1, out: [[3, 1]]}], [{c: 1, d: 1, out: [[3, 1]]}], []]};
    const cert = d.sparse.solve(g).cert, base = {continuation: cert};
    const flow = v => ({den: "1", out: [[3, v, "1"]]});
    const relation = {pairs: [
      {better: 0, worse: 1, matches: [{action: 0, flow: flow(3)}]},
      {better: 1, worse: 0, matches: [{action: 0, flow: flow(3)}, {action: 0, flow: flow(2)}]}]};
    const merge = {kind: "mutual", relation, partition: dag.mutualPartition(g, relation)};
    const context = {...base, stages: [merge]}, ctx = readonly.open(g, context);
    ok(ctx.g.n === 3 && count(ctx.g) === 3, "nonidentical mutual action sets");
    let bad = copy(context); bad.stages[0].partition.map[2] = 0;
    reject("forged mutual class", () => readonly.open(g, bad));
    bad = copy(context); bad.stages[0].relation.pairs[0].matches[0].action = 1;
    reject("wrong concrete matching action", () => readonly.open(g, bad));
    bad = copy(context); bad.stages[0].relation.pairs.pop();
    reject("missing reverse relation", () => readonly.open(g, bad));
    bad = copy(context); bad.stages[0].relation.pairs[0].matches[0].flow.out[0][2] = "2";
    reject("forged stage transport", () => readonly.open(g, bad));
    bad = copy(context); bad.stages[0].kind = "unchecked";
    reject("unknown composition stage", () => readonly.open(g, bad));
    const generated = session.discover(g, base, ["prune"]);
    const stale = {...base, stages: [...generated.context.stages, merge]};
    reject("stale relation after pruning", () => readonly.open(g, stale));
    bad = copy(base); bad.continuation.lower[0] = "1";
    reject("false original boundary value", () => readonly.open(g, {...bad, stages: []}));
    bad = copy(base); bad.continuation.steps[0] = "0";
    reject("improper original continuation", () => readonly.open(g, {...bad, stages: []}));

    // The original proper continuation selects duplicate action 1; a finite
    // horizon prune retains action 0. The H=0 leaf must still use its old value.
    const boundaryGraph = {n: 2, start: 0, actions: [
      [{c: 2, d: 1, out: [[1, 1]]}, {c: 2, d: 1, out: [[1, 1]]}], []]};
    const boundaryCert = d.sparse.solve(boundaryGraph).cert;
    boundaryCert.policy[0] = 1;
    ok(risk.verifySSP(boundaryGraph, boundaryCert), "alternate proper boundary policy");
    const bd = session.discover(boundaryGraph, {continuation: boundaryCert}, ["prune"]);
    const bc = readonly.open(boundaryGraph, bd.context);
    ok(!bc.lift[0].includes(boundaryCert.policy[0]), "boundary policy excluded from finite horizon");
    const deadlines = [{H: 0, targets: ["0", "1/2"]}, {H: 1, targets: ["1"]}];
    const bundle = session.produce(boundaryGraph, bd.context, deadlines);
    const boundary = readonly.replay(boundaryGraph, bd.context, bundle, deadlines, {materialize: true});
    ok(boundary.rows[0].max.cost === "2" && boundary.rows[0].max.p === "0" &&
      boundary.rows[1].max.cost === "2" && boundary.rows[1].max.p === "1", "original boundary semantics");

    const mutableGraph = copy(boundaryGraph), mutableData = copy(bd.context);
    const C = readonly.verifier(mutableGraph, mutableData);
    mutableGraph.actions[0][0].c = 99; mutableData.stages[0].certificate.kept[0][0] = 1;
    for (const msg of bundle.stream) C.append(msg);
    ok(C.checkMaterialized(1, "max", null, "max").c === "2", "composition context snapshot");
    const encoded = composition.packStages(context.stages);
    ok(same(composition.unpackStages(encoded), context.stages), "packed composition round trip");
    const extra = copy(encoded); extra[0].proof.kept.push([]);
    reject("mutual proof carries pruning claims", () => composition.unpackStages(extra));

    // Nonzero supporting price, distinct face endpoints, and a sharp mixture.
    // The two nonterminal states have equivalent opportunities but distinct
    // concrete successor labels and different redundant action sets.
    const tieGraph = {n: 3, start: 0, actions: [
      [{c: 1, d: 2, out: [[0, 1], [2, 1]]}, {c: 3, d: 1, out: [[2, 1]]},
        {c: 4, d: 1, out: [[2, 1]]}],
      [{c: 1, d: 2, out: [[1, 1], [2, 1]]}, {c: 3, d: 1, out: [[2, 1]]}], []]};
    const tieBase = {continuation: d.sparse.solve(tieGraph).cert};
    const tieDeadlines = [{H: 1, targets: ["3/4"]}, {H: 0, targets: ["1/2"]},
      {H: 2, targets: ["7/8"]}];
    const tieReference = plain.produce(tieGraph, tieBase, tieDeadlines);
    readonlyPlain.replay(tieGraph, tieBase, tieReference, tieDeadlines, {materialize: true});
    const tieRows = {};
    for (const [key, order] of Object.entries(orders)) {
      const p = session.discover(tieGraph, tieBase, order);
      const b = session.produce(tieGraph, p.context, tieDeadlines);
      ok(same(b.rows, tieReference.rows), "composed nonzero-price exposed face");
      const r = readonly.replay(tieGraph, p.context, b, tieDeadlines, {materialize: true});
      const target = r.rows[0].targets[0];
      ok(target.lambda === "2" && target.beta === "1/2" && target.cost === "5/2",
        "composed sharp mixed endpoint");
      const c = readonly.open(tieGraph, p.context);
      tieRows[key] = {states: c.g.n, actions: count(c.g),
        ...checkAllStates(tieGraph, plain.open(tieGraph, tieBase), c,
          tieReference.stream, b.stream), rows: r.rows};
      const face = b.stream.find(m => m.kind === "face" && m.price === "2");
      const corrupted = copy(face); corrupted.rows[1][c.g.start][1] = "1";
      const C = readonly.verifier(tieGraph, p.context);
      reject("forged composed face endpoint " + key, () => C.append(corrupted));
      ok(C.stats().rows === 0, "atomic composed suffix rejection");
      C.append(face);
      ok(C.checkMaterialized(1, "face", "2", "lo").p === "1/2" &&
        C.checkMaterialized(1, "face", "2", "hi").p === "1", "composed face recovery");
    }
    return {status: "CBS20_COMPOSITION_CONTROLS_PASS", rejected,
      nonidenticalActionSets: true, snapshot: true,
      originalBoundaryPolicyExcludedFromFiniteHorizon: true,
      boundary: boundary.rows, tiedFaces: tieRows};
  }

  return {build, replay, controls, session, readonly, checkAllStates, checkClaims};
}

if (require.main === module) {
  const a = app(), command = process.argv[2], name = process.argv[3];
  if (command === "controls") console.log(JSON.stringify(a.controls()));
  else if (command === "build") {
    const names = name === "all" ? cases : [name];
    for (const n of names) {
      const r = a.build(n, {progress: x => console.error(n + " " + x)});
      const prefix = path.join(__dirname, "composed-" + n);
      fs.writeFileSync(prefix + "-proof.json", JSON.stringify(r.artifact) + "\n");
      fs.writeFileSync(prefix + "-discovery.json", JSON.stringify(r.discovery) + "\n");
      fs.writeFileSync(prefix + ".json", JSON.stringify(r.receipt) + "\n");
      console.log(JSON.stringify({name: n, status: r.receipt.status,
        artifactBytes: r.receipt.artifactBytes,
        arms: Object.fromEntries(Object.entries(r.receipt.arms).map(([k, v]) =>
          [k, {states: v.states, actions: v.actions, visits: v.verification.actions}]))}));
    }
  } else if (command === "replay") {
    console.log(JSON.stringify(a.replay(name, require("./composed-" + name + "-proof.json"))));
  } else throw Error("usage: controls | build NAME|all | replay NAME");
}

module.exports = {app, orders};
