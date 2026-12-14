import ECDSAAdd.Challenge.Contract
import ECDSAAdd.Arithmetic.Registers
import ECDSAAdd.Framework.EncodedBudget

/-! ECDSAFAIL-02: companion, not a change to the protected judge.
Use the upstream finite complex semantics and its final-record kernel theorem.
All statements refer to ideal operations on finite support. The clean encoding
embedding is supplied explicitly; no group cardinality theorem is assumed. -/

namespace ECDSAFail02
open ECDSAAdd ECDSAAdd.Challenge ECDSAAdd.Secp256k1
open ECDSAAdd.FiniteUnitary ECDSAAdd.RecordedQuantum
open ECDSAAdd.RecordedMeasurement ECDSAAdd.FailureBudget
open ECDSAAdd.Arithmetic

noncomputable section

/-- The fixed interface's postcondition determines the entire basis state. -/
theorem encodes_unique {b : Bool} {R : Point} {s t : BasisState}
    (hs : encodes b R s) (ht : encodes b R t) : s = t := by
  obtain ⟨hb, hp, hw⟩ := hs
  obtain ⟨hb', hp', hw'⟩ := ht
  have hvals : s point.finite = t point.finite ∧
      regValue point.x s = regValue point.x t ∧
      regValue point.y s = regValue point.y t := by
    change (match coordinates R with
      | none => s point.finite = false ∧ regValue point.x s = 0 ∧ regValue point.y s = 0
      | some (x,y) => s point.finite = true ∧ regValue point.x s = x.val ∧
          regValue point.y s = y.val) at hp
    change (match coordinates R with
      | none => t point.finite = false ∧ regValue point.x t = 0 ∧ regValue point.y t = 0
      | some (x,y) => t point.finite = true ∧ regValue point.x t = x.val ∧
          regValue point.y t = y.val) at hp'
    cases h : coordinates R with
    | none =>
      simp only [h] at hp hp'
      exact ⟨hp.1.trans hp'.1.symm, hp.2.1.trans hp'.2.1.symm,
        hp.2.2.trans hp'.2.2.symm⟩
    | some xy =>
      rcases xy with ⟨x,y⟩
      simp only [h] at hp hp'
      exact ⟨hp.1.trans hp'.1.symm, hp.2.1.trans hp'.2.1.symm,
        hp.2.2.trans hp'.2.2.symm⟩
  funext w
  by_cases hwork : 514 ≤ w
  · exact (hw w hwork).trans (hw' w hwork).symm
  by_cases h0 : w = 0
  · subst w
    exact hb.trans hb'.symm
  by_cases h1 : w = 1
  · subst w
    exact hvals.1
  by_cases hx : w < 258
  · apply (regValue_eq_iff point.x s t).mp hvals.2.1 w
    change w ∈ (List.range 256).map (· + 2)
    have hwlo : 2 ≤ w := by omega
    have hidx : w - 2 < 256 := by omega
    have heq : w - 2 + 2 = w := Nat.sub_add_cancel hwlo
    exact List.mem_map.mpr ⟨w-2, List.mem_range.mpr hidx, heq⟩
  · apply (regValue_eq_iff point.y s t).mp hvals.2.2 w
    change w ∈ (List.range 256).map (· + 258)
    have hwlo : 258 ≤ w := Nat.le_of_not_gt hx
    have hwup : w < 514 := Nat.lt_of_not_ge hwork
    have hidx : w - 258 < 256 := by omega
    have heq : w - 258 + 258 = w := Nat.sub_add_cancel hwlo
    exact List.mem_map.mpr ⟨w-258, List.mem_range.mpr hidx, heq⟩

/-- Translation, including infinity, is a permutation independent of the program. -/
def translation (C : Point) : (Bool × Point) ≃ (Bool × Point) where
  toFun x := (x.1, if x.1 then x.2 + C else x.2)
  invFun x := (x.1, if x.1 then x.2 - C else x.2)
  left_inv x := by rcases x with ⟨b,R⟩; cases b <;> simp
  right_inv x := by rcases x with ⟨b,R⟩; cases b <;> simp

/-- The challenge's validity condition implies the upstream ideal physical syntax.
The support bound is deliberately explicit: n is an index bound, not peak-live Q. -/
theorem realize_certificate {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) (n : Nat)
    (hw : wires (entry C) ⊆ Finset.range n) :
    ∃ c : Circuit n 0 (measurementCount (entry C)), c.program = embedRecorded (entry C) := by
  have hp : ∀ i ∈ embedRecorded (entry C), PhysicalInstr i := by
    intro i hi
    change i ∈ (entry C).map RecordedInstr.gate at hi
    obtain ⟨j,hj,rfl⟩ := List.mem_map.mp hi
    have hv := cert.physical C j hj
    cases j <;> simp_all [PhysicalInstr, ProperGate, instructionValid]
  obtain ⟨l,c,hc⟩ := realize n 0 (embedRecorded (entry C)) hp
    (embedRecorded_wellFormed (entry C) 0) (by simpa only [embedRecorded_wires] using hw)
  have hl : l = measurementCount (entry C) := by
    simpa [hc, (embedRecorded_counts (entry C)).2] using c.count.symm
  subst l
  exact ⟨c,hc⟩

/-- All-tape, whole-state equality, including the sign and clean workspace.
Existence and correctness of the supplied canonical finite embedding remain
explicit obligations. Uniqueness follows from the protected encoding above. -/
theorem agreement_of_certificate {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n : Nat}
    (enc : (Bool × Point) ↪ Bits n)
    (henc : ∀ x, encodes x.1 x.2 (extend (enc x))) :
    RecordedAgreement (embedRecorded (entry C)) (fun x => extend (enc x))
      (fun x => extend (enc (translation C x))) ∅ := by
  apply (recordedAgreement_empty_iff _ _ _).mpr
  intro x phase tape
  rw [runWithTape_embedRecorded, List.drop_zero]
  obtain ⟨hphase,hpost⟩ := cert.correct C x.1 x.2
    ⟨phase,extend (enc x)⟩ tape (henc x)
  have ht : encodes x.1 (if x.1 then x.2+C else x.2)
      (extend (enc (translation C x))) := henc (translation C x)
  have hb := encodes_unique hpost ht
  cases he : run (entry C) tape ⟨phase,extend (enc x)⟩ with
  | mk ph bs =>
    simp only [he] at hphase hb
    cases hphase
    cases hb
    rfl

/-- Exact equality of actual and ideal coherent outputs, with all records kept. -/
theorem certificate_basis [Fintype (Bool × Point)] [DecidableEq (Bool × Point)]
    {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l : Nat}
    (c : Circuit n 0 l) (hc : c.program = embedRecorded (entry C))
    (enc : (Bool × Point) ↪ Bits n)
    (henc : ∀ x, encodes x.1 x.2 (extend (enc x))) (x : Bool × Point) :
    actual c (EuclideanSpace.single (enc x) 1) =
      ideal l (encodedPerm enc (translation C)) (EuclideanSpace.single (enc x) 1) := by
  classical
  have hr : RecordedAgreement c.program (fun x => extend (enc x))
      (fun x => extend (enc (translation C x))) ∅ := by
    rw [hc]
    exact agreement_of_certificate cert C enc henc
  exact basis_of_recorded c (encodedPerm enc (translation C)) (encodedBad enc ∅)
    (recordedAgreement_encoded c.program enc (translation C) ∅ hr) (enc x) (by simp)

noncomputable def codeVector [Fintype (Bool × Point)] {n : Nat}
    (enc : (Bool × Point) ↪ Bits n) (v : Bool × Point → ℂ) :
    EuclideanSpace ℂ (Bits n) :=
  ∑ x, v x • EuclideanSpace.single (enc x) 1

/-- Exact equality on arbitrary complex superpositions of clean encoded inputs. -/
theorem certificate_code_vector [Fintype (Bool × Point)] [DecidableEq (Bool × Point)]
    {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l : Nat}
    (c : Circuit n 0 l) (hc : c.program = embedRecorded (entry C))
    (enc : (Bool × Point) ↪ Bits n)
    (henc : ∀ x, encodes x.1 x.2 (extend (enc x))) (v : Bool × Point → ℂ) :
    actual c (codeVector enc v) = ideal l (encodedPerm enc (translation C)) (codeVector enc v) := by
  unfold codeVector
  simp only [map_sum, map_smul]
  apply Finset.sum_congr rfl
  intro x _
  rw [certificate_basis cert C c hc enc henc x]

/-- Equality with an arbitrary finite reference, for code-supported slices. -/
theorem certificate_reference [Fintype (Bool × Point)] [DecidableEq (Bool × Point)]
    {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l : Nat}
    (c : Circuit n 0 l) (hc : c.program = embedRecorded (entry C))
    (enc : (Bool × Point) ↪ Bits n)
    (henc : ∀ x, encodes x.1 x.2 (extend (enc x)))
    {R : Type*} [Fintype R] (ψ : EuclideanSpace ℂ (Bits n × R))
    (hψ : ∀ r : R, ∃ v, (WithLp.toLp 2 (fun x => ψ (x,r)) :
      EuclideanSpace ℂ (Bits n)) = codeVector enc v) :
    liftIsometry (actual c) ψ =
      liftIsometry (ideal l (encodedPerm enc (translation C))) ψ := by
  ext yr
  change actual c (WithLp.toLp 2 (fun x => ψ (x,yr.2))) yr.1 =
    ideal l (encodedPerm enc (translation C))
      (WithLp.toLp 2 (fun x => ψ (x,yr.2))) yr.1
  obtain ⟨v,hv⟩ := hψ yr.2
  rw [hv, certificate_code_vector cert C c hc enc henc v]

/-- Each record slice is the same coherent vector times the common scale. -/
theorem certificate_record_factor [Fintype (Bool × Point)] [DecidableEq (Bool × Point)]
    {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l : Nat}
    (c : Circuit n 0 l) (hc : c.program = embedRecorded (entry C))
    (enc : (Bool × Point) ↪ Bits n)
    (henc : ∀ x, encodes x.1 x.2 (extend (enc x)))
    (v : Bool × Point → ℂ) (y : Bits n) (r : Fin l → Bool) :
    actual c (codeVector enc v) (y,r) =
      (1 / (Real.sqrt 2 : ℂ))^l *
      (LinearIsometryEquiv.piLpCongrLeft 2 ℂ ℂ (encodedPerm enc (translation C))
        (codeVector enc v)) y := by
  rw [certificate_code_vector cert C c hc enc henc v]
  rfl

/-- Uniform Born mass of each full record, written without division. -/
theorem certificate_record_mass [Fintype (Bool × Point)] [DecidableEq (Bool × Point)]
    {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l : Nat}
    (c : Circuit n 0 l) (hc : c.program = embedRecorded (entry C))
    (enc : (Bool × Point) ↪ Bits n)
    (henc : ∀ x, encodes x.1 x.2 (extend (enc x)))
    (v : Bool × Point → ℂ) (r : Fin l → Bool) (hn : ‖codeVector enc v‖ = 1) :
    (2 : ℝ)^l * recordMass c (codeVector enc v) r = 1 := by
  let u := LinearIsometryEquiv.piLpCongrLeft 2 ℂ ℂ (encodedPerm enc (translation C))
    (codeVector enc v)
  have hu : ‖u‖ = 1 := ((LinearIsometryEquiv.piLpCongrLeft 2 ℂ ℂ
    (encodedPerm enc (translation C))).norm_map (codeVector enc v)).trans hn
  unfold recordMass
  simp_rw [certificate_record_factor cert C c hc enc henc v]
  change (2 : ℝ)^l * (∑ y : Bits n, ‖(1 / (Real.sqrt 2 : ℂ))^l * u y‖^2) = 1
  simp_rw [norm_mul, mul_pow]
  rw [← Finset.mul_sum, ← EuclideanSpace.norm_sq_eq, hu]
  simp only [one_pow, mul_one]
  exact uniform_scale_norm l

/-- The output basis label of a fixed ordinary tape is independent of phase. -/
theorem run_basis_congr (p : Program) (h : List Bool) (s t : State)
    (hb : s.basis = t.basis) : (run p h s).basis = (run p h t).basis := by
  induction p generalizing h s t with
  | nil => exact hb
  | cons i p ih =>
    cases i <;> simp only [run] <;> apply ih <;> simp [measureAndCorrect, hb]

/-- A collision in a prefix cannot be repaired by a fixed suffix. -/
theorem prefix_label_injective {X : Type*} (p q : Program)
    (input output : X → BasisState) (ho : Function.Injective output)
    (hfull : ∀ h x, (run (p++q) h ⟨false,input x⟩).basis = output x)
    (h : List Bool) :
    Function.Injective (fun x => (run p h ⟨false,input x⟩).basis) := by
  intro i j hij
  apply ho
  have hfinal : (run (p++q) h ⟨false,input i⟩).basis =
      (run (p++q) h ⟨false,input j⟩).basis := by
    simp only [run_append, run_take]
    apply run_basis_congr
    exact hij
  exact (hfull h i).symm.trans (hfinal.trans (hfull h j))

/-- Prefix labels in the *finite actual circuit* remain distinct for each record. -/
theorem prefix_result_injective {X : Type*} {n l : Nat} (p q : Program)
    (c : Circuit n 0 l) (hc : c.program = embedRecorded p)
    (input : X → Bits n) (output : X → BasisState) (ho : Function.Injective output)
    (hfull : ∀ h x, (run (p++q) h ⟨false,extend (input x)⟩).basis = output x)
    (r : Fin l → Bool) :
    Function.Injective (fun x => c.resultBits r (input x)) := by
  intro i j hij
  apply prefix_label_injective p q (fun x => extend (input x)) output ho hfull (List.ofFn r)
  have he := congrArg (fun x : Bits n => extend x) hij
  simpa only [Circuit.result_extend, Circuit.result, hc, runWithTape_embedRecorded,
    List.drop_zero] using he

/-- The branch Gram matrix is a scalar identity. This uses the actual upstream
complex amplitudes, not a newly defined endpoint operator. -/
theorem prefix_branch_gram {X : Type*} [DecidableEq X] {n l : Nat}
    (c : Circuit n 0 l) (input : X → Bits n) (r : Fin l → Bool)
    (hinj : Function.Injective (fun x => c.resultBits r (input x))) (i j : X) :
    (∑ y : Bits n, star (actual c (EuclideanSpace.single (input i) 1) (y,r)) *
      actual c (EuclideanSpace.single (input j) 1) (y,r)) =
      if i = j then star c.scale * c.scale else 0 := by
  classical
  simp only [actual_basis]
  by_cases hij : i = j
  · subst j
    rw [if_pos rfl, Finset.sum_eq_single (c.resultBits r (input i))]
    · cases (c.result r (input i)).phase <;> simp [sign]
    · intro y _ hy
      simp [hy]
    · simp
  · have hn : c.resultBits r (input i) ≠ c.resultBits r (input j) :=
      fun h => hij (hinj h)
    rw [if_neg hij]
    apply Finset.sum_eq_zero
    intro y _
    by_cases hy : y = c.resultBits r (input i)
    · subst y
      simp [hn]
    · simp [hy]

/-- Specialize the prefix theorem to the protected point-add certificate. -/
theorem certificate_prefix_injective {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l : Nat} (p q : Program)
    (hsplit : entry C = p++q)
    (c : Circuit n 0 l) (hc : c.program = embedRecorded p)
    (enc : (Bool × Point) ↪ Bits n)
    (henc : ∀ x, encodes x.1 x.2 (extend (enc x))) (r : Fin l → Bool) :
    Function.Injective (fun x => c.resultBits r (enc x)) := by
  apply prefix_result_injective p q c hc enc (fun x => extend (enc (translation C x))) _ _ r
  · intro i j hij
    apply (translation C).injective
    apply enc.injective
    simpa only [restrict_extend] using congrArg (restrict n) hij
  · intro h x
    have hp := (cert.correct C x.1 x.2 ⟨false,extend (enc x)⟩ h (henc x)).2
    have ht : encodes x.1 (if x.1 then x.2+C else x.2)
        (extend (enc (translation C x))) := henc (translation C x)
    rw [← hsplit]
    exact encodes_unique hp ht

/-- Dimension-count corollary for a faithful finite memory alphabet. The
faithfulness condition is the no-bypass cut premise, not an asserted device fact. -/
theorem prefix_memory_card {X : Type*} [Fintype X] {n l m : Nat}
    (c : Circuit n 0 l) (input : X → Bits n) (r : Fin l → Bool)
    (hinj : Function.Injective (fun x => c.resultBits r (input x)))
    (memory : Bits n → Bits m)
    (faithful : ∀ i j, memory (c.resultBits r (input i)) =
      memory (c.resultBits r (input j)) → c.resultBits r (input i) = c.resultBits r (input j)) :
    Fintype.card X ≤ 2^m := by
  have h : Function.Injective (fun x => memory (c.resultBits r (input x))) :=
    fun _ _ he => hinj (faithful _ _ he)
  simpa only [Fintype.card_fun, Fintype.card_fin, Fintype.card_bool] using
    Fintype.card_le_of_injective _ h

end
end ECDSAFail02

#print axioms ECDSAFail02.encodes_unique
#print axioms ECDSAFail02.translation
#print axioms ECDSAFail02.realize_certificate
#print axioms ECDSAFail02.agreement_of_certificate
#print axioms ECDSAFail02.certificate_basis
#print axioms ECDSAFail02.codeVector
#print axioms ECDSAFail02.certificate_code_vector
#print axioms ECDSAFail02.certificate_reference
#print axioms ECDSAFail02.certificate_record_factor
#print axioms ECDSAFail02.certificate_record_mass
#print axioms ECDSAFail02.run_basis_congr
#print axioms ECDSAFail02.prefix_label_injective
#print axioms ECDSAFail02.prefix_result_injective
#print axioms ECDSAFail02.prefix_branch_gram
#print axioms ECDSAFail02.certificate_prefix_injective
#print axioms ECDSAFail02.prefix_memory_card
