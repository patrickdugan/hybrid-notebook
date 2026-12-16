"use strict";
// CBS-20: independently checked, ordered composition of simulation reductions.
// Untrusted certificates never supply the final concrete map or action lift.
const dag = require("../compactness_bound_synthesis_19/dag.js");

function main(core, base, cp) {
  const {ok, cmp} = core;
  const copy = x => JSON.parse(JSON.stringify(x));
  const actions = g => g.actions.reduce((s, row) => s + row.length, 0);
  const relationCounts = cert => ({
    relationPairs: cert.pairs.length,
    relationCovers: cert.pairs.reduce((s, p) => s + p.matches.length, 0),
    relationEdges: cert.pairs.reduce((s, p) =>
      s + p.matches.reduce((a, m) => a + m.flow.out.length, 0), 0)
  });

  function apply(g, V, stage) {
    ok(stage && typeof stage === "object", "composition stage");
    const before = {states: g.n, actions: actions(g)};
    if (stage.kind === "mutual") {
      // checkedMerge checks the entire supplied relation on this exact graph,
      // every explicit two-way representative pair, and the continuation values.
      const q = dag.checkedMerge(core, cp, g, V, stage.relation, stage.partition);
      return {...q, checked: {
        kind: stage.kind, before, after: {states: q.g.n, actions: actions(q.g)},
        ...relationCounts(stage.relation),
        deletionEdges: 0
      }};
    }
    ok(stage.kind === "prune", "known composition stage");
    const cert = stage.certificate, checked = cp.verifyPrune(g, V, cert);
    ok(checked.pass, "composition pruning proof");
    const q = {...g, actions: g.actions.map((row, u) => cert.kept[u].map(j => row[j]))};
    return {
      g: q, V, map: Array.from({length: g.n}, (_, i) => i),
      lift: cert.kept.map(row => row.slice()),
      checked: {
        kind: stage.kind, before, after: {states: q.n, actions: actions(q)},
        ...relationCounts(cert.relation),
        removed: checked.removed, nonterminalTransfers: checked.nonterminalTransfers,
        deletionEdges: checked.edges
      }
    };
  }

  function open(raw, data) {
    // The old context checker snapshots and validates the original graph,
    // original proper continuation, and optional stationary quotient.
    ok(data && Array.isArray(data.stages) && !data.coupling, "ordered composition format");
    const stages = copy(data.stages);
    const initial = base.open(raw, {
      continuation: data.continuation,
      ...(data.stationary ? {stationary: data.stationary} : {})
    });
    let {g, V, map, lift} = initial;
    const checked = [];
    for (const stage of stages) {
      const next = apply(g, V, stage);
      const nextMap = map.map(i => next.map[i]);
      const nextLift = map.map((i, u) => next.lift[i].map(j => {
        const a = lift[u][j];
        ok(Number.isSafeInteger(a) && a >= 0 && a < initial.original.actions[u].length,
          "composed original action index");
        return a;
      }));
      g = next.g; V = next.V; map = nextMap; lift = nextLift;
      checked.push(next.checked);
    }
    ok(map.every((i, u) => cmp(V[i], initial.originalV[u]) === 0),
      "composed boundary continuation");
    // At horizon zero the original proper policy is resumed, with the original
    // certified value. Its action need not occur in any finite-horizon reduction.
    return {
      ...initial, g, V, map, lift,
      setup: {...initial.setup, composition: checked,
        boundary: "original independently verified proper continuation"}
    };
  }

  function discover(raw, baseData, order, {candidateLimit = 12} = {}) {
    ok(Array.isArray(order) && order.every(k => k === "mutual" || k === "prune"),
      "composition discovery order");
    const initial = base.open(raw, baseData), stages = [], discovery = [];
    let {g, V} = initial;
    for (const kind of order) {
      // Every stage discovers anew on the graph produced by its predecessors.
      const relation = cp.discover(g, V, {candidateLimit});
      let stage, pruning = null;
      if (kind === "mutual") {
        stage = {kind, relation: relation.cert,
          partition: dag.mutualPartition(g, relation.cert)};
      } else {
        const p = cp.prune(g, V, relation);
        stage = {kind, certificate: p.cert}; pruning = p.work;
      }
      const next = apply(g, V, stage);
      discovery.push({kind, status: relation.status, initial: relation.initial,
        final: relation.final, trace: relation.trace, work: relation.work,
        pruning, checked: next.checked});
      stages.push(stage); g = next.g; V = next.V;
    }
    const context = {...copy(baseData), stages};
    const checked = open(raw, context);
    return {context, discovery, graph: {states: checked.g.n, actions: actions(checked.g)}};
  }

  return {apply, open, discover};
}

function packStages(stages) {
  return stages.map(s => s.kind === "mutual" ? {
    kind: s.kind, partition: s.partition,
    proof: dag.packCoupling({relation: s.relation, kept: [], deletions: []})
  } : {kind: s.kind, proof: dag.packCoupling(s.certificate)});
}

function unpackStages(stages) {
  if (!Array.isArray(stages)) throw Error("CBS20 stage array");
  return stages.map(s => {
    if (s.kind !== "mutual" && s.kind !== "prune") throw Error("CBS20 stage kind");
    const cert = dag.unpackCoupling(s.proof);
    if (s.kind === "prune") return {kind: s.kind, certificate: cert};
    if (cert.kept.length || cert.deletions.length) throw Error("CBS20 mutual extras");
    return {kind: s.kind, relation: cert.relation, partition: s.partition};
  });
}

module.exports = {main, packStages, unpackStages};
