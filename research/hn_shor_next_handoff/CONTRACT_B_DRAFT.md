
# Contract-B narrow architecture (draft, session 01a2ba9f) — target Q<=854 (Streaming legacy) from Q=1322

Engines re-verified today by me (CPU):
- 11-step spooky-ghost 3n affine point add: 12144/12144 exact (p=223 toy curve) verify_spooky_3n.py
- MSB-first binary-shifted zero-tape Euclid: bijective 250/250 (p=251), 4092/4092 (p=4093), secp256k1 2000/2000, steps max 254=0.99n, max_wtot=2n+1=513 test_binshift_eea.py
- Dual-slab co-aligned inverter (sibling compile_dual_slab_v2): n=256 chunk12 Q_inv=675(570+105), point add 931; chunk16 Q_inv=690, point add 946; 1-tick T=35,169..39,373, ticks 1667 -> T_inv ~58.6-65.6M; constant 894n^2 vs 2.5n^2 needed (Astra brief ASTRA-INV-01 open)

StraightEntry constraints: gates X,H,CX,CCX,P(dir,k), X-basis measure-and-reset; optional only via whenBit(constant field bit) or recordGate(earlier measurement bit); decoder menu protected nearestPair/wrappedShift; coefficient rows <=983040; candidateChecks budget55; measurements <=47.47e9; gateSlots <=4e15; success >=99/100 bornMass via verifiedCandidate from ket zeroBasisState for every nonzero Q=d*G; axioms only propext/Classical.choice/Quot.sound; edits only ShorECDLP/Submission/Entrant/.

PushCondition/PopCondition NOT available -> classical feedforward via measurement bits + recordGate Z/CZ corrections (ghost cancellation classically controlled).

Q ledger target: pool = xReg 256 + s_y 1 + work ~520 (spooky adder peak 3n+s with recycling) + banks ~15 => ~800-850 static distinct wires (reuse labels across windows).
