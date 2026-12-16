"use strict";
const E = require("./engine.js");

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

function main() {
  const cayley = E.runCayleyBlindDiscovery();
  assert(cayley.discoveredDegree === 4, "Cayley discovered at degree 4");
  assert(cayley.numMonomialsAtDegree4 === 330, "Cayley full 330 monomials");
  assert(cayley.kernelDim === 1, "Cayley unique 1-dim kernel");
  assert(cayley.nonzeroMonomialCount === 12, "Cayley 12 nonzero monomials");
  assert(cayley.l1CoeffWeight === "24", "Cayley L1 weight 24");
  assert(cayley.exactIdentityMatchAll330Monomials === true, "Cayley exact symbolic identity across all 330 monomials");
  assert(cayley.allGeneratorsProper === true, "Cayley proper on ambient points");
  assert(cayley.heldOutAllZero === true, "Cayley zero on all 100 held-out orbits");
  assert(cayley.activeUndersamplingDeg4.stabilized && cayley.activeUndersamplingDeg4.matchesCayleyExactly, "Cayley d=4 active refinement stabilized on Det");
  assert(cayley.activeUndersamplingDeg2FalseLocus.allSpuriousQuadraticsFalsified, "Cayley d=2 spurious quadratics falsified");

  const binCubic = E.runBinaryCubicDiscovery();
  assert(binCubic.discoveredDegree === 4, "Binary cubic discovered at degree 4");
  assert(binCubic.numMonomialsAtDegree4 === 35, "Binary cubic 35 monomials");
  assert(binCubic.kernelDim === 1, "Binary cubic unique 1-dim kernel");
  assert(binCubic.solverMethod === "direct_exact_rational_rref", "Binary cubic solved by direct exact rational RREF");
  assert(binCubic.nonzeroMonomialCount === 5, "Binary cubic 5 nonzero monomials");
  assert(binCubic.exactIdentityMatchAll35Monomials === true, "Binary cubic exact symbolic match with Delta");
  assert(binCubic.allGeneratorsProper === true, "Binary cubic proper on ambient points");
  assert(binCubic.heldOutAllZero === true, "Binary cubic zero on all 60 held-out tangent forms");
  assert(binCubic.symmetricHyperdetBridgeAllExact === true, "Symmetric 2x2x2 Cayley hyperdet bridge exact");
  assert(binCubic.borderWaringRank2Divergence.every((x) => x.exactMatch), "Border Waring-rank-2 Delta=-27M^6 exact");
  assert(binCubic.activeUndersampling.stabilized && binCubic.activeUndersampling.matchesDeltaExactly, "Binary cubic active refinement converged");

  const strassen = E.runStrassen333Discovery();
  assert(strassen.discoveredDegree === 2, "Strassen chart ideal discovered at degree 2");
  assert(strassen.numMonomialsAtDegree2 === 171, "Strassen chart 171 quadratic monomials");
  assert(strassen.discoveredIdealDim === 8, "Strassen commutator ideal exact dim 8");
  assert(strassen.exactSubspaceMatchWithCommutatorIdeal === true, "Strassen ideal span matches [B1, B2] identically");
  assert(strassen.homogeneousDegree4Lift.all50Rank3Zero === true, "Homogeneous C(T)=0 on 50/50 rank-3 tensors (incl. singular A0)");
  assert(strassen.homogeneousDegree4Lift.rank4WitnessT4.commutatorNonzero === true, "Rank-4 witness T4 has C(T4) != 0");
  assert(strassen.homogeneousDegree4Lift.rank4WitnessT4.allFlatteningsRank3 === true, "Rank-4 witness T4 has all 3 flattenings rank 3");
  assert(strassen.homogeneousDegree4Lift.strassenDegree9F9.rank4VanishingCount === "25/25", "Strassen F9=0 on 25/25 rank-4 tensors");
  assert(strassen.homogeneousDegree4Lift.strassenDegree9F9.rank5NonzeroCount === "10/10", "Strassen F9!=0 on 10/10 rank-5 tensors");
  assert(strassen.homogeneousDegree4Lift.strassenDegree9F9.rank5ExactDivisibilityByDetA0 === "10/10", "det(A0) | det(C(T)) on 10/10 rank-5 tensors");

  const aronhold = E.runAronholdDiscovery();
  assert(aronhold.discoveredDegree === 4, "Aronhold S discovered at degree 4");
  assert(aronhold.numMonomialsAtDegree4 === 715, "Aronhold S full 715 monomials in 10 vars");
  assert(aronhold.kernelDim === 1, "Aronhold S unique 1-dim kernel");
  assert(aronhold.nonzeroMonomialCount === 25, "Aronhold S 25 nonzero monomials");
  assert(aronhold.exactIdentityMatchAll715Monomials === true, "Aronhold S exact symbolic match across all 715 monomials");
  assert(aronhold.allGeneratorsProper === true, "Aronhold S proper on Hesse cubics");
  assert(aronhold.heldOutAllZero === true, "Aronhold S zero on all 50 held-out 3-cube sums");
  assert(aronhold.hessePencilChecks.every((x) => x.exactMatch), "Hesse pencil S = 1296*(m^4 - m) exact");

  const vojta = E.runVojtaBlindSubsumDiscovery();
  assert(vojta.length === 2, "Vojta r=3 and r=4 blind discovery ran");
  for (const v of vojta) {
    assert(v.ambientWitnessVerified === true, `Vojta r=${v.r} ambient witness verified`);
    assert(v.allEscapingWitnessesHaveWronskianZero === true, `Vojta r=${v.r} all escaping witnesses have W=0`);
    assert(v.convergedToExactBound === true, `Vojta r=${v.r} converged to exact Brownawell-Masser bound`);
    assert(v.steps.every((s) => s.violatesBound && s.newlyDiscoveredRelations.length >= 1), `Vojta r=${v.r} discovered new relation at each step`);
  }

  const controls = E.runNegativeControls(cayley, binCubic, strassen, aronhold);
  assert(controls.status === "CHS02_NEGATIVE_CONTROLS_PASS", "Negative controls passed");
  assert(controls.rejectedCount === 10, `Expected 10 negative controls rejected, got ${controls.rejectedCount}`);

  const receipt = {
    status: "CHS02_AUDIT_PASS",
    version: 1,
    test1_cayleyHyperdetBlindDiscovery: cayley,
    test2A_binaryCubicDiscriminantDiscovery: binCubic,
    test2B_strassen333CommutatorDiscovery: strassen,
    test2C_aronholdTernaryCubicDiscovery: aronhold,
    test3_vojtaBlindSubsumDiscovery: vojta,
    negativeControls: controls,
    summary: {
      cayleyMonomialsScanned: cayley.numMonomialsAtDegree4,
      cayleyNonzeroTermsExact: cayley.nonzeroMonomialCount,
      cayleyL1Weight: Number(cayley.l1CoeffWeight),
      binaryCubicMonomialsScanned: binCubic.numMonomialsAtDegree4,
      binaryCubicNonzeroTermsExact: binCubic.nonzeroMonomialCount,
      strassenChartMonomialsScanned: strassen.numMonomialsAtDegree2,
      strassenCommutatorIdealDim: strassen.discoveredIdealDim,
      strassenRank3Verified: 50,
      strassenRank4F9Vanishing: 25,
      strassenRank5F9Nonzero: 10,
      aronholdMonomialsScanned: aronhold.numMonomialsAtDegree4,
      aronholdNonzeroTermsExact: aronhold.nonzeroMonomialCount,
      vojtaRanksBlindDiscovered: [3, 4],
      vojtaDiscoveredRelationsTotal: vojta.reduce((acc, v) => acc + v.joinedLocusLabels.length, 0),
      negativeControlsRejected: controls.rejectedCount,
    },
  };

  process.stdout.write(JSON.stringify(receipt, null, 2) + "\n");
}

main();
