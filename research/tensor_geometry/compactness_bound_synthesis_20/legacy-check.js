"use strict";
const {spawnSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {resolve} = require("node:path");
const {createHash} = require("node:crypto");
const assert = require("node:assert/strict");
function run() {
  const cases = [
    [18, "controls.json", "audit.js", "controls"],
    [18, "serial-replay.json", "audit.js", "replay"],
    [19, "serial-receipt.json", "audit.js"],
    [19, "packed-serial.json", "stored.js", "build"],
    [19, "packed-replay.json", "stored.js", "replay"],
    [19, "bounded-receipt.json", "bounded-audit.js"],
  ];
  const checks = cases.map(([version, expected, ...args]) => {
    const cwd = resolve(__dirname, `../compactness_bound_synthesis_${version}`);
    const p = spawnSync(process.execPath, args, {cwd, encoding: "utf8", timeout: 120000,
      maxBuffer: 32 * 1024 * 1024});
    assert.equal(p.status, 0, `${args.join(" ")}: ${p.stderr || p.error || "exit"}`);
    const frozen = readFileSync(resolve(cwd, expected), "utf8");
    assert.equal(p.stdout, frozen, `${expected}: exact frozen bytes`);
    return {version, receipt: expected, sha256: createHash("sha256").update(p.stdout).digest("hex")};
  });
  return {status: "CBS20_LEGACY_REPLAY_PASS", checks};
}
module.exports = {run};
if (require.main === module) console.log(JSON.stringify(run()));
