"use strict";
// One fixed finite-cache probe. Frozen inputs and all ordinary checks apply.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const q = require("./qualify.js");

const name = "cap4-full";
const config = Object.freeze({
  name: "packed-bounded-wide",
  packed: true,
  engine: "bounded",
  caps: Object.freeze({maxValues: 16384, maxNodes: 65536, maxObjects: 131072})
});
const stamp = () => ({wall: process.hrtime.bigint(), cpu: process.cpuUsage()});
function elapsed(s) {
  const cpu = process.cpuUsage(s.cpu);
  return {wallMs: Number(process.hrtime.bigint() - s.wall) / 1e6,
    cpuMs: (cpu.user + cpu.system) / 1000};
}

const plainReference = "qualification-cap4-full.json: results[config.name=plain].arms";
function pendingComparison(reason) {
  return {status: "PENDING_PLAIN_MATRIX_DIGEST_COMPARISON", reference: plainReference,
    coupledEqual: null, directEqual: null, reason};
}

function checkedPlainReference(reference) {
  assert.equal(reference?.status, "CBS20_EXACT_REPLAY_PASS", "completed exact matrix required");
  assert.equal(reference.name, name, "wide-cache reference case");
  assert(Array.isArray(reference.results), "matrix configuration array");
  const rows = reference.results.filter(r => r?.config?.name === "plain");
  assert.equal(rows.length, 1, "one plain reference configuration");
  const plain = rows[0];
  assert.equal(plain.config.engine, "plain", "plain reference engine");
  assert.equal(plain.config.packed, false, "plain reference encoding");
  for (const arm of ["coupled", "direct"]) {
    const r = plain.arms?.[arm];
    assert(r && typeof r === "object", arm + " reference result");
    assert.match(r.replaySha256, /^[0-9a-f]{64}$/, arm + " reference digest");
    assert(r.verification && typeof r.verification === "object" &&
      !Array.isArray(r.verification), arm + " reference verification counters");
    for (const key of ["actions", "terms", "rows", "extensions", "cacheReads", "queries", "materializedNodes"])
      assert(Number.isSafeInteger(r.verification[key]) && r.verification[key] >= 0,
        arm + " reference counter " + key);
    assert(r.setup && typeof r.setup === "object" && !Array.isArray(r.setup),
      arm + " reference setup");
  }
  return plain;
}

// reference is the complete qualification-cap4-full.json matrix receipt.
// The returned metadata can be attached to an already saved wide receipt.
function compareWithPlainMatrix(arms, reference) {
  const plain = checkedPlainReference(reference);
  for (const arm of ["coupled", "direct"]) {
    const actual = arms?.[arm], expected = plain.arms[arm];
    assert(actual && typeof actual === "object", arm + " wide result");
    assert.equal(actual.replaySha256, expected.replaySha256, arm + " exact replay digest");
    assert.deepStrictEqual(actual.verification, expected.verification,
      arm + " exact verification counters");
    assert.deepStrictEqual(actual.setup, expected.setup, arm + " exact checked setup");
  }
  return {status: "CBS20_WIDE_PLAIN_COMPARISON_PASS", reference: plainReference,
    coupledEqual: true, directEqual: true,
    checks: {replaySha256: true, verification: true, setup: true}};
}

function availablePlainComparison(arms) {
  let reference;
  try {
    reference = JSON.parse(fs.readFileSync(path.join(__dirname, "qualification-cap4-full.json"), "utf8"));
  } catch (error) {
    return pendingComparison("reference unavailable or incomplete: " + (error.code || error.name));
  }
  try {
    checkedPlainReference(reference);
  } catch (error) {
    return pendingComparison("reference is not a valid completed plain configuration: " + error.message);
  }
  // A mismatch against a validated matrix aborts the replay.
  return compareWithPlainMatrix(arms, reference);
}

function run() {
  const totalStamp = stamp();
  const preparationStamp = stamp(), env = q.load(), src = env.source(name);
  const preparation = elapsed(preparationStamp), {ok} = env.core;
  const readStamp = stamp(), artifact = JSON.parse(fs.readFileSync(q.artifactPath(name), "utf8"));
  const fileReadAndParse = elapsed(readStamp);
  const decodeStamp = stamp(), decoded = q.decode(env, artifact, name);
  const decode = elapsed(decodeStamp);
  ok(decoded.data.continuation.lower.length === src.frozen.certificate.lower.length &&
    decoded.data.continuation.lower.every((v, i) => v === src.frozen.certificate.lower[i]),
    "wide cache frozen original continuation");

  const pc = q.makePC(env, config), arms = {};
  for (const arm of ["coupled", "direct"]) {
    console.error(name + " wide cache " + arm);
    const data = arm === "coupled" ? decoded.data : {continuation: decoded.data.continuation};
    const replayStamp = stamp();
    const result = pc.replay(src.g, data, decoded.bundles[arm], src.frozen.deadlines,
      {materialize: true});
    const replayTiming = elapsed(replayStamp);

    // These external parity, capacity and digest checks follow the timed replay.
    q.checkLegacy(env, src, result, arm);
    const e = result.expectations, c = config.caps;
    ok(e.nodes <= c.maxNodes && e.values <= c.maxValues && e.objectInsertions <= c.maxObjects,
      "wide finite cache capacities");
    ok(e.calls === e.hits + e.trivial + e.misses + e.valueFallbacks,
      "wide cache call accounting");
    ok(e.uncached <= e.misses, "wide uncached miss accounting");
    arms[arm] = {
      replaySha256: q.digest(q.withoutDiagnostics(result)),
      verification: result.verification,
      setup: result.setup,
      expectations: e,
      replayTiming,
      cumulativePeakProcessRSSKiB: process.resourceUsage().maxRSS,
      observedHeapUsedBytes: process.memoryUsage().heapUsed,
      frozenComparison: src.legacy[arm] ? "full frozen CBS18 replay" :
        "frozen CBS17 endpoints and all Bellman visits; new exact concrete policy evaluation",
      allCapacityChecks: true,
      callAccountingChecked: true
    };
  }
  const artifactSha256 = q.digest(artifact), comparisonWithPlainMatrix = availablePlainComparison(arms);
  const total = elapsed(totalStamp);
  return {
    status: "CBS20_WIDE_CACHE_REPLAY_PASS",
    name,
    config,
    artifactSha256,
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: os.cpus()[0]?.model,
    schedule: src.frozen.deadlines,
    samples: 1,
    concurrentQualificationActive: true,
    comparisonWithPlainMatrix,
    scope: "one fresh verification session per arm in one Node process; packed artifact decoded once; every Bellman action, externally frozen claim and requested concrete policy is checked; per-arm replay timing includes checked setup, Bellman tables, claims and concrete policies; external frozen-result comparison, capacity checks and digest computation follow each timed replay; total includes dependency/model preparation, file read, JSON parsing, decoding and all validation; process startup excluded; one concurrent sample, no median or isolated speedup claim",
    memoryScope: "process peak RSS includes both arms and preparation; per-arm RSS is the cumulative process peak, not an isolated arm peak; heap values are observations after each arm; finite entry caps do not bound total memory",
    preparation,
    fileReadAndParse,
    decode,
    total,
    peakProcessRSSKiB: process.resourceUsage().maxRSS,
    arms
  };
}

function comparisonControls() {
  const clone = x => JSON.parse(JSON.stringify(x));
  const result = digit => ({replaySha256: digit.repeat(64),
    verification: {actions: 2, terms: 4, rows: 6, extensions: 1, cacheReads: 2,
      queries: 1, materializedNodes: 3},
    setup: {originalActions: 2, continuationVisits: 4, stationary: null,
      coupling: null, relationCovers: 0, relationEdges: 0}});
  const arms = {coupled: result("a"), direct: result("b")};
  const reference = {status: "CBS20_EXACT_REPLAY_PASS", name, results: [{
    config: {name: "plain", packed: false, engine: "plain"}, arms: clone(arms)}]};
  assert.equal(compareWithPlainMatrix(arms, reference).status, "CBS20_WIDE_PLAIN_COMPARISON_PASS");
  const rejected = [];
  for (const arm of ["coupled", "direct"]) for (const field of ["digest", "counter", "setup"]) {
    const bad = clone(arms);
    if (field === "digest") bad[arm].replaySha256 = "c".repeat(64);
    else if (field === "counter") bad[arm].verification.actions++;
    else bad[arm].setup.originalActions++;
    assert.throws(() => compareWithPlainMatrix(bad, reference));
    rejected.push(arm + " " + field);
  }
  const badReference = clone(reference); badReference.name = "cap3-serial";
  assert.throws(() => compareWithPlainMatrix(arms, badReference));
  rejected.push("wrong reference case");
  return {status: "CBS20_WIDE_COMPARISON_CONTROLS_PASS", matchedStub: true, rejected};
}

module.exports = {run, config, compareWithPlainMatrix, comparisonControls};
if (require.main === module) {
  if (process.argv[2] === "compare-controls") console.log(JSON.stringify(comparisonControls()));
  else if (process.argv.length === 2) console.log(JSON.stringify(run()));
  else throw Error("use wide-cache.js [compare-controls]");
}
