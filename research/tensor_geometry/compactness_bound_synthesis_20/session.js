"use strict";
// The optional contextFactory is trusted program code. The compose factory
// independently checks every untrusted certificate before returning a context.
const prefix = require("../compactness_bound_synthesis_18/prefix_cert.js");
const compose = require("./compose.js");

function main(core, risk, stat, cp, expectationFactory = null) {
  const base = prefix.main(core, risk, stat, cp, expectationFactory);
  const composition = compose.main(core, base, cp);
  const checked = prefix.main(core, risk, stat, cp, expectationFactory, composition.open);
  return {...checked, open: composition.open, discover: composition.discover};
}

module.exports = {main};
