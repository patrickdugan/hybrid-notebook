"use strict";
const FQ = require("./four_qubit.js");
const ND = require("./noisy_discovery.js");

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

function main() {
  const exp1 = FQ.runFourQubitSuite();
  const hDisc = exp1.experiment1A_luqueThibonH;
  const s3Disc = exp1.experiment1B_secant3AndQuarticRing;

  // Experiment 1A assertions: 4-qubit degree-2 Luque-Thibon invariant H(T)
  assert(hDisc.numVars === 16, "4-qubit ambient space has 16 variables");
  assert(hDisc.discoveredDegree === 2, "H(T) discovered at degree 2");
  assert(hDisc.numMonomialsAtDegree2 === 136, "Full 136 quadratic monomials scanned");
  assert(hDisc.kernelDim === 1, "Unique 1-dim degree-2 vanishing ideal");
  assert(hDisc.nonzeroMonomialCount === 8, "H(T) has exactly 8 nonzero monomials");
  assert(hDisc.l1CoeffWeight === "8", "H(T) has L1 coefficient weight 8");
  assert(hDisc.exactIdentityMatchAll136Monomials === true, "Exact symbolic match on all 136 monomials");
  assert(hDisc.allGeneratorsProper === true, "H(T) certified proper on ambient points");
  assert(hDisc.ambientEvaluations[0].discoveredH === "1", "H(GHZ_4) = 1");
  assert(hDisc.ambientEvaluations[1].discoveredH === "2", "H(Bell_12 x Bell_34) = 2");
  assert(hDisc.ambientEvaluations[2].discoveredH === "-1", "H(Rank4_T4) = -1");
  assert(hDisc.heldOutVerification.allZero === true, "H(T) vanishes on all held-out W4, biseparable, rank-1 orbits");
  assert(hDisc.rank2DetIdentityAllExact === true, "H(T1+T2) = prod det(u_m,v_m) verified on 50/50 rank-2 tensors");
  assert(hDisc.biseparableRepresentationCheck.singleSplit1vs234KernelDim === 28, "Single 1|234 split has 28-dim quadric kernel");
  assert(hDisc.biseparableRepresentationCheck.fourSplitUnionKernelDim === 1, "4-split biseparable union collapses to dim 1");
  assert(hDisc.biseparableRepresentationCheck.fourSplitUnionMatchesExactH === true, "4-split biseparable union recovers exact H(T)");
  assert(hDisc.activeUndersamplingDeg2.stabilized && hDisc.activeUndersamplingDeg2.matchesExactH, "Active CEGIS d=2 stabilized on exact H(T)");

  // Experiment 1B assertions: 4-qubit secant-3 {L, M} & quartic SL_2^4 invariant ring {H^2, L, M}
  assert(s3Disc.secant3DegreeEscalation[0].rank === 16 && s3Disc.secant3DegreeEscalation[0].kernelDim === 0, "Secant-3 full d=1 rank 16/16");
  assert(s3Disc.secant3DegreeEscalation[1].rank === 136 && s3Disc.secant3DegreeEscalation[1].kernelDim === 0, "Secant-3 full d=2 rank 136/136");
  assert(s3Disc.secant3DegreeEscalation[2].numMonomials === 0, "Weight-0 d=3 empty by parity");
  assert(s3Disc.secant3DegreeEscalation[3].rank === 816 && s3Disc.secant3DegreeEscalation[3].kernelDim === 0, "Secant-3 full d=3 certified rank 816/816");
  assert(s3Disc.secant3QuarticDiscovery.weight0Monomials === 60, "Exact 60 weight-0 degree-4 monomials");
  assert(s3Disc.secant3QuarticDiscovery.fullDeg4Monomials === 3876, "Full ambient degree-4 space has 3876 monomials");
  assert(s3Disc.secant3QuarticDiscovery.rank === 58 && s3Disc.secant3QuarticDiscovery.kernelDim === 2, "Secant-3 weight-0 d=4 rank 58/60 -> kerDim 2");
  assert(s3Disc.secant3QuarticDiscovery.exactSpanMatchWithLM === true, "Secant-3 kerDim=2 matches span{L, M} identically");
  assert(s3Disc.secant3QuarticDiscovery.lTermCount === 24 && s3Disc.secant3QuarticDiscovery.mTermCount === 24 && s3Disc.secant3QuarticDiscovery.nTermCount === 24, "L, M, N each have 24 monomials");
  assert(s3Disc.secant3QuarticDiscovery.symbolicSyzygyLMinusMPlusNZero === true, "Exact symbolic syzygy L - M + N = 0");
  assert(s3Disc.secant3QuarticDiscovery.empiricalSyzygy50Generic === "50/50", "50/50 generic 4-qubit tensors satisfy L - M + N = 0");
  assert(s3Disc.secant3QuarticDiscovery.heldOutRank3AllZero === true, "100/100 held-out rank-3 tensors vanish on {L, M, N}");
  assert(s3Disc.activeUndersamplingDeg4Weight0.stabilized && s3Disc.activeUndersamplingDeg4Weight0.matchesExactLMSpan, "Active CEGIS d=4 weight-0 stabilized on span{L, M}");
  assert(s3Disc.quarticSL2InvariantRingDiscovery.rank === 57 && s3Disc.quarticSL2InvariantRingDiscovery.kernelDim === 3, "Quartic SL_2^4 invariant ring has dim 3");
  assert(s3Disc.quarticSL2InvariantRingDiscovery.exactSpanMatchWithH2LM === true, "Quartic invariant ring matches span{H^2, L, M}");
  assert(s3Disc.quarticSL2InvariantRingDiscovery.ringIntersectVanishOnGHZ4Dim === 2 && s3Disc.quarticSL2InvariantRingDiscovery.ringIntersectVanishOnGHZ4MatchesLM === true, "Intersecting with GHZ_4 vanishing isolates span{L, M}");
  assert(s3Disc.explicitRank4WitnessT4.allThreeFlatteningsInvertible === true, "Rank-4 witness T4 has L, M, N all nonzero");
  assert(s3Disc.explicitRank4WitnessT4.H === "-1" && s3Disc.explicitRank4WitnessT4.L === "-1" && s3Disc.explicitRank4WitnessT4.M === "1" && s3Disc.explicitRank4WitnessT4.N === "2", "T4 invariants (H,L,M,N) = (-1,-1,1,2)");
  assert(s3Disc.secant2SeparationCheck.rank2FullDeg2KernelDim === 0, "Rank-2 has 0-dim quadratic ideal");
  assert(s3Disc.secant2SeparationCheck.rank2All3x3FlatteningMinorsZero === "50/50", "All 3x3 flattening minors vanish on 50/50 rank-2 tensors");
  assert(s3Disc.secant2SeparationCheck.rank3WitnessBreaks3x3MinorsWhileLMNZero === true, "Rank-3 witness separates secant-2 from secant-3");

  // Experiment 2 assertions: Noisy discovery & empirical CP optimization stress test
  const exp2 = ND.runNoisyDiscoverySuite();
  const bcSweep = exp2.experiment2A_controlledNoiseSweep.binaryCubicDelta;
  const caySweep = exp2.experiment2A_controlledNoiseSweep.cayleyHyperdet;
  const bcTraj = exp2.experiment2B_empiricalCPOptimizationStagnation.binaryCubicWaring2Trajectories;
  const cayTraj = exp2.experiment2B_empiricalCPOptimizationStagnation.cayley2x2x2CP2Trajectories;

  // Controlled noise sweep invariants (honest breakdown boundaries + 0 false positives)
  assert(bcSweep.noiseSweep[0].regime1_exactBigInt.exactRecoveries === 10, "BC Regime 1 succeeds at eps=0");
  assert(bcSweep.noiseSweep.slice(1).every((r) => r.regime1_exactBigInt.exactRecoveries === 0), "BC Regime 1 shatters at every eps>0");
  assert(bcSweep.noiseSweep.slice(0, 4).every((r) => r.regime2_coordCFSnap_Q200.exactRecoveries === 10), "BC Regime 2 succeeds for eps<=1e-5");
  assert(bcSweep.noiseSweep.slice(4).every((r) => r.regime2_coordCFSnap_Q200.exactRecoveries === 0), "BC Regime 2 fails above Farey gap (eps>=1e-3)");
  assert(bcSweep.noiseSweep.slice(0, 4).every((r) => r.regime3_svdCoeffSnapPostCert.certifiedRecoveries === 10), "BC Regime 3 certified 10/10 for eps<=1e-5");
  assert(bcSweep.noiseSweep.slice(4).every((r) => r.regime3_svdCoeffSnapPostCert.certifiedRecoveries === 0), "BC Regime 3 breaks down at eps>=1e-3");
  assert(bcSweep.noiseSweep.every((r) => r.regime3_svdCoeffSnapPostCert.falsePositivesAfterPostCert === 0), "BC Regime 3 has 0 false positives after post-cert");
  assert(!bcSweep.irrationalUnitSphereZeroNoiseControl.regime1_exactBigInt.exactMatch && !bcSweep.irrationalUnitSphereZeroNoiseControl.regime2_coordCFSnap_Q200.exactMatch && bcSweep.irrationalUnitSphereZeroNoiseControl.regime3_svdCoeffSnapPostCert.postCertified, "BC irrational unit-sphere control separates Regime 3 from Regimes 1 & 2");

  assert(caySweep.noiseSweep[0].regime1_exactBigInt.exactRecoveries === 3, "Cayley Regime 1 succeeds at eps=0");
  assert(caySweep.noiseSweep.slice(1).every((r) => r.regime1_exactBigInt.exactRecoveries === 0), "Cayley Regime 1 shatters at every eps>0");
  assert(caySweep.noiseSweep.slice(0, 4).every((r) => r.regime2_coordCFSnap_Q200.exactRecoveries === 3), "Cayley Regime 2 succeeds for eps<=1e-5");
  assert(caySweep.noiseSweep.slice(4).every((r) => r.regime2_coordCFSnap_Q200.exactRecoveries === 0), "Cayley Regime 2 fails for eps>=1e-3");
  assert(caySweep.noiseSweep.slice(0, 4).every((r) => r.regime3_svdCoeffSnapPostCert.certifiedRecoveries === 3), "Cayley Regime 3 certified 3/3 for eps<=1e-5");
  assert(caySweep.noiseSweep[4].regime3_svdCoeffSnapPostCert.certifiedRecoveries >= 1, "Cayley Regime 3 survives partially into eps=1e-3 (smaller 4:1 height ratio than BC 27:1)");
  assert(caySweep.noiseSweep[5].regime3_svdCoeffSnapPostCert.certifiedRecoveries === 0, "Cayley Regime 3 breaks down at eps=1e-2");
  assert(caySweep.noiseSweep.every((r) => r.regime3_svdCoeffSnapPostCert.falsePositivesAfterPostCert === 0), "Cayley Regime 3 has 0 false positives after post-cert");
  assert(!caySweep.irrationalUnitSphereZeroNoiseControl.regime1_exactBigInt.exactMatch && !caySweep.irrationalUnitSphereZeroNoiseControl.regime2_coordCFSnap_Q200.exactMatch && caySweep.irrationalUnitSphereZeroNoiseControl.regime3_svdCoeffSnapPostCert.postCertified, "Cayley irrational unit-sphere control separates Regime 3 from Regimes 1 & 2");

  // Empirical CP rank-2 optimization stagnation trajectories
  assert(bcTraj.every((r) => !r.regime1_exactBigInt.exactMatch && !r.regime2_coordCFSnap_Q200.exactMatch), "BC CP trajectories break Regimes 1 & 2");
  assert(!bcTraj[0].regime3_svdCoeffSnapPostCert.postCertified && !bcTraj[1].regime3_svdCoeffSnapPostCert.postCertified, "BC early CP iterates fail Regime 3");
  assert(bcTraj[2].regime3_svdCoeffSnapPostCert.postCertified && bcTraj[3].regime3_svdCoeffSnapPostCert.postCertified, "BC deeper Waring-2 LM iterates recover exact Delta via Regime 3");
  assert(bcTraj.every((r) => !r.regime3_svdCoeffSnapPostCert.falsePositiveAfterPostCert), "BC trajectories have 0 false positives");

  assert(cayTraj.every((r) => !r.regime1_exactBigInt.exactMatch && !r.regime2_coordCFSnap_Q200.exactMatch), "Cayley CP trajectories break Regimes 1 & 2");
  assert(!cayTraj[0].regime3_svdCoeffSnapPostCert.postCertified && !cayTraj[1].regime3_svdCoeffSnapPostCert.postCertified, "Cayley raw CP-ALS swamp stalls outside Regime 3 threshold");
  assert(!cayTraj[2].regime3_svdCoeffSnapPostCert.postCertified && cayTraj[3].regime3_svdCoeffSnapPostCert.postCertified, "Cayley CP2-LM crosses threshold at 70 iters to recover exact 330-monomial Det");
  assert(cayTraj.every((r) => !r.regime3_svdCoeffSnapPostCert.falsePositiveAfterPostCert), "Cayley trajectories have 0 false positives");

  const receipt = {
    status: "CHS03_AUDIT_PASS",
    version: 1,
    experiment1_fourQubitInvariants: exp1,
    experiment2_noisyAndEmpiricalCPDiscovery: exp2,
    summary: {
      fourQubitVars: 16,
      luqueThibonHMonomialsScanned: hDisc.numMonomialsAtDegree2,
      luqueThibonHNonzeroTerms: hDisc.nonzeroMonomialCount,
      fourQubitSecant3FullDeg3CertifiedRank: s3Disc.secant3DegreeEscalation[3].rank,
      fourQubitWeight0Deg4Monomials: s3Disc.secant3QuarticDiscovery.weight0Monomials,
      fourQubitAmbientDeg4Monomials: s3Disc.secant3QuarticDiscovery.fullDeg4Monomials,
      fourQubitSecant3KernelDim: s3Disc.secant3QuarticDiscovery.kernelDim,
      fourQubitQuarticSL2RingDim: s3Disc.quarticSL2InvariantRingDiscovery.kernelDim,
      fourQubitSyzygyExact: s3Disc.secant3QuarticDiscovery.symbolicSyzygyLMinusMPlusNZero,
      fourQubitRank4WitnessInvariants: {
        H: s3Disc.explicitRank4WitnessT4.H,
        L: s3Disc.explicitRank4WitnessT4.L,
        M: s3Disc.explicitRank4WitnessT4.M,
        N: s3Disc.explicitRank4WitnessT4.N,
      },
      noisyBinaryCubicMaxEpsRegime1: 0,
      noisyBinaryCubicMaxEpsRegime2: 1e-5,
      noisyBinaryCubicMaxEpsRegime3: 1e-5,
      noisyCayleyMaxEpsRegime1: 0,
      noisyCayleyMaxEpsRegime2: 1e-5,
      noisyCayleyMaxEpsRegime3Partial: 1e-3,
      empiricalCPTrajectoriesRecoveredViaRegime3: {
        binaryCubicDeltaAtLMIters: 80,
        cayleyDetAtLMIters: 70,
        rawCayleyALS300ItersRecovered: false,
      },
      totalFalsePositivesAfterPostCert: 0,
    },
  };

  process.stdout.write(JSON.stringify(receipt, null, 2) + "\n");
}

main();
