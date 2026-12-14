import ECDSAAdd.Challenge.Contract
import ECDSAAdd.Arithmetic.Registers
import ECDSAAdd.Framework.EncodedBudget
import Mathlib.LinearAlgebra.Dimension.Constructions
import Mathlib.LinearAlgebra.Dimension.StrongRankCondition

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

-- Concrete register offsets require conversion of 256-element lists.
set_option maxRecDepth 4096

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
    have hone : 1 ≤ w := Nat.succ_le_of_lt (Nat.pos_of_ne_zero h0)
    have hwlo : 2 ≤ w := Nat.succ_le_of_lt (lt_of_le_of_ne hone (fun h => h1 h.symm))
    have hidx : w - 2 < 256 := Nat.sub_lt_sub_right hwlo hx
    have heq : w - 2 + 2 = w := Nat.sub_add_cancel hwlo
    exact List.mem_map.mpr ⟨w-2, List.mem_range.mpr hidx, heq⟩
  · apply (regValue_eq_iff point.y s t).mp hvals.2.2 w
    change w ∈ (List.range 256).map (· + 258)
    have hwlo : 258 ≤ w := Nat.le_of_not_gt hx
    have hwup : w < 514 := Nat.lt_of_not_ge hwork
    have hidx : w - 258 < 256 := Nat.sub_lt_sub_right hwlo hwup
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


/-! ECDSAFAIL-03: construct the actual protected encoding and establish an
arbitrary complex-linear memory factorization bound. -/

theorem regValue_of_bits (r : List Wire) (s : BasisState) (v : Nat)
    (hv : v < 2^r.length)
    (hb : ∀ i < r.length, s (r.getD i 0) = v.testBit i) :
    regValue r s = v := by
  apply Nat.eq_of_testBit_eq
  intro i
  by_cases hi : i < r.length
  · calc
      (regValue r s).testBit i =
          decide (regValue r s / 2^i % 2 = 1) :=
        Nat.testBit_eq_decide_div_mod_eq
      _ = v.testBit i := by
        rw [← regValue_bit r i 0 s hi, hb i hi]
        cases v.testBit i <;> rfl
  · have ha := Nat.testBit_mod_two_pow (regValue r s) r.length i
    have h' := Nat.testBit_mod_two_pow v r.length i
    rw [Nat.mod_eq_of_lt (regValue_lt r s)] at ha
    rw [Nat.mod_eq_of_lt hv] at h'
    rw [ha,h']
    simp [hi]

theorem shifted_getD (o k i : Nat) (hi : i < k) :
    ((List.range k).map (· + o)).getD i 0 = i+o := by
  rw [List.getD_eq_getElem?_getD, List.getElem?_map, List.getElem?_range hi]
  rfl

def layoutBits (b finite : Bool) (x y : Nat) : BasisState :=
  fun w => if w = 0 then b else if w = 1 then finite else
    if w < 258 then x.testBit (w-2) else
    if w < 514 then y.testBit (w-258) else false

theorem layout_x_read (b finite : Bool) (x y : Nat) (hx : x < 2^256) :
    regValue point.x (layoutBits b finite x y) = x := by
  apply regValue_of_bits
  · change x < 2^((List.range 256).map (·+2)).length
    simpa only [List.length_map,List.length_range] using hx
  · intro i hi
    change i < ((List.range 256).map (·+2)).length at hi
    simp only [List.length_map,List.length_range] at hi
    change layoutBits b finite x y (((List.range 256).map (·+2)).getD i 0) = x.testBit i
    rw [shifted_getD 2 256 i hi]
    have h0 : i+2 ≠ 0 := by omega
    have h1 : i+2 ≠ 1 := by omega
    have hlt : i+2 < 258 := by omega
    have hs : i+2-2 = i := by omega
    simp only [layoutBits, if_neg h0, if_neg h1, if_pos hlt, hs]

theorem layout_y_read (b finite : Bool) (x y : Nat) (hy : y < 2^256) :
    regValue point.y (layoutBits b finite x y) = y := by
  apply regValue_of_bits
  · change y < 2^((List.range 256).map (·+258)).length
    simpa only [List.length_map,List.length_range] using hy
  · intro i hi
    change i < ((List.range 256).map (·+258)).length at hi
    simp only [List.length_map,List.length_range] at hi
    change layoutBits b finite x y (((List.range 256).map (·+258)).getD i 0) = y.testBit i
    rw [shifted_getD 258 256 i hi]
    have h0 : i+258 ≠ 0 := by omega
    have h1 : i+258 ≠ 1 := by omega
    have hlo : ¬ i+258 < 258 := by omega
    have hlt : i+258 < 514 := by omega
    have hs : i+258-258 = i := by omega
    simp only [layoutBits, if_neg h0, if_neg h1, if_neg hlo, if_pos hlt, hs]

theorem layout_clean (b finite : Bool) (x y : Nat) :
    clean (layoutBits b finite x y) := by
  intro w hw
  have h0 : w ≠ 0 := by intro e; subst w; exact (by decide : ¬ 514 ≤ 0) hw
  have h1 : w ≠ 1 := by intro e; subst w; exact (by decide : ¬ 514 ≤ 1) hw
  have hlo : ¬ w < 258 := fun h => (Nat.not_lt_of_ge hw) (h.trans (by decide))
  have hhi : ¬ w < 514 := Nat.not_lt.mpr hw
  simp only [layoutBits, if_neg h0, if_neg h1, if_neg hlo, if_neg hhi]

def pointDatum (R : Point) : Bool × Nat × Nat :=
  match coordinates R with
  | none => (false,0,0)
  | some (x,y) => (true,x.val,y.val)

local instance : NeZero ECDSAAdd.p := ⟨Nat.Prime.ne_zero p_prime⟩

theorem pointDatum_bounds (R : Point) :
    (pointDatum R).2.1 < 2^256 ∧ (pointDatum R).2.2 < 2^256 := by
  cases h : coordinates R with
  | none => simp [pointDatum,h]
  | some xy =>
    rcases xy with ⟨x,y⟩
    have hp : ECDSAAdd.p < 2^256 := by norm_num [ECDSAAdd.p]
    have hxy : x.val < 2^256 ∧ y.val < 2^256 :=
      ⟨(ZMod.val_lt x).trans hp,(ZMod.val_lt y).trans hp⟩
    simpa only [pointDatum,h] using hxy

theorem coordinates_injective : Function.Injective coordinates := by
  intro R S h
  cases R <;> cases S <;> simp_all [coordinates]

theorem pointDatum_injective : Function.Injective pointDatum := by
  intro R S h
  apply coordinates_injective
  cases hr : coordinates R with
  | none =>
    cases hs : coordinates S with
    | none => rfl
    | some uv =>
      rcases uv with ⟨u,v⟩
      simp [pointDatum,hr,hs] at h
  | some xy =>
    rcases xy with ⟨x,y⟩
    cases hs : coordinates S with
    | none => simp [pointDatum,hr,hs] at h
    | some uv =>
      rcases uv with ⟨u,v⟩
      have hxy : x.val = u.val ∧ y.val = v.val := by
        simpa [pointDatum,hr,hs] using h
      exact congrArg some (Prod.ext (ZMod.val_injective ECDSAAdd.p hxy.1)
        (ZMod.val_injective ECDSAAdd.p hxy.2))

theorem holds_datum (s : BasisState) (R : Point) :
    Holds.holds s point R ↔
      (s point.finite,regValue point.x s,regValue point.y s) = pointDatum R := by
  change (match coordinates R with
    | none => s point.finite = false ∧ regValue point.x s = 0 ∧ regValue point.y s = 0
    | some (x,y) => s point.finite = true ∧ regValue point.x s = x.val ∧
        regValue point.y s = y.val) ↔ _
  cases h : coordinates R with
  | none => simp [pointDatum,h]
  | some xy => rcases xy with ⟨x,y⟩; simp [pointDatum,h]

def canonicalBasis (b : Bool) (R : Point) : BasisState :=
  layoutBits b (pointDatum R).1 (pointDatum R).2.1 (pointDatum R).2.2

theorem canonical_encodes (b : Bool) (R : Point) : encodes b R (canonicalBasis b R) := by
  refine ⟨rfl, ?_, layout_clean _ _ _ _⟩
  apply (holds_datum _ _).mpr
  have h := pointDatum_bounds R
  have hx := layout_x_read b (pointDatum R).1 (pointDatum R).2.1 (pointDatum R).2.2 h.1
  have hy := layout_y_read b (pointDatum R).1 (pointDatum R).2.1 (pointDatum R).2.2 h.2
  change (layoutBits b (pointDatum R).1 (pointDatum R).2.1 (pointDatum R).2.2 point.finite,
    regValue point.x (layoutBits b (pointDatum R).1 (pointDatum R).2.1 (pointDatum R).2.2),
    regValue point.y (layoutBits b (pointDatum R).1 (pointDatum R).2.1 (pointDatum R).2.2)) = pointDatum R
  rw [hx,hy]; rfl

theorem canonicalBasis_injective : Function.Injective
    (fun u : Bool × Point => canonicalBasis u.1 u.2) := by
  intro u v huv
  change canonicalBasis u.1 u.2 = canonicalBasis v.1 v.2 at huv
  have hu := canonical_encodes u.1 u.2
  have hv := canonical_encodes v.1 v.2
  rw [← huv] at hv
  apply Prod.ext
  · exact hu.1.symm.trans hv.1
  · apply pointDatum_injective
    exact ((holds_datum _ _).mp hu.2.1).symm.trans ((holds_datum _ _).mp hv.2.1)

theorem canonical_extend {n : Nat} (hn : 514 ≤ n) (b : Bool) (R : Point) :
    extend (restrict n (canonicalBasis b R)) = canonicalBasis b R := by
  funext w
  by_cases hw : w < n
  · simp [extend,restrict,hw]
  · have hw' : 514 ≤ w := hn.trans (Nat.le_of_not_gt hw)
    have hzero := (canonical_encodes b R).2.2 w hw'
    simp only [extend, dif_neg hw, hzero]

def canonicalEncoding (n : Nat) (hn : 514 ≤ n) : (Bool × Point) ↪ Bits n where
  toFun u := restrict n (canonicalBasis u.1 u.2)
  inj' := by
    intro u v he
    apply canonicalBasis_injective
    have h := congrArg (fun x : Bits n => extend x) he
    simpa only [canonical_extend hn] using h

theorem canonicalEncoding_encodes {n : Nat} (hn : 514 ≤ n) (u : Bool × Point) :
    encodes u.1 u.2 (extend (canonicalEncoding n hn u)) := by
  change encodes u.1 u.2 (extend (restrict n (canonicalBasis u.1 u.2)))
  rw [canonical_extend hn]
  exact canonical_encodes u.1 u.2

noncomputable def protectedPointFintype : Fintype Point :=
  Fintype.ofInjective (fun R : Point => canonicalEncoding 514 le_rfl (false,R))
    (fun _ _ h => congrArg Prod.snd ((canonicalEncoding 514 le_rfl).injective h))

local instance : Fintype Point := protectedPointFintype
local instance : DecidableEq (Bool × Point) := Classical.decEq _

/-- This version discharges the earlier supplied-encoding obligation. -/
theorem canonical_certificate_code_vector {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l : Nat}
    (hn : 514 ≤ n) (c : Circuit n 0 l) (hc : c.program = embedRecorded (entry C))
    (v : Bool × Point → ℂ) :
    actual c (codeVector (canonicalEncoding n hn) v) =
      ideal l (encodedPerm (canonicalEncoding n hn) (translation C))
        (codeVector (canonicalEncoding n hn) v) :=
  certificate_code_vector cert C c hc (canonicalEncoding n hn)
    (canonicalEncoding_encodes hn) v

/-- Linear map of a matrix of branch amplitudes. No restriction on phases,
basis permutation, or form of an intermediate quantum encoding. -/
def branchLinear {X Y : Type*} [Fintype X] (A : Y → X → ℂ) :
    (X → ℂ) →ₗ[ℂ] (Y → ℂ) where
  toFun v y := ∑ i, A y i * v i
  map_add' v w := by
    funext y
    change (∑ i, A y i * (v i + w i)) = _
    simp only [mul_add, Finset.sum_add_distrib, Pi.add_apply]
  map_smul' a v := by
    funext y
    change (∑ i, A y i * (a * v i)) = a * ∑ i, A y i * v i
    rw [Finset.mul_sum]
    apply Finset.sum_congr rfl
    intro i _
    ring

theorem gram_decode_apply {X Y : Type*} [Fintype X] [Fintype Y] [DecidableEq X]
    (A : Y → X → ℂ) (a : ℂ)
    (gram : ∀ j i, (∑ y, star (A y j) * A y i) = if j = i then a else 0)
    (v : X → ℂ) (j : X) :
    (∑ y, star (A y j) * branchLinear A v y) = a * v j := by
  calc
    (∑ y, star (A y j) * branchLinear A v y) =
        ∑ y, ∑ i, (star (A y j) * A y i) * v i := by
      apply Finset.sum_congr rfl
      intro y _
      change star (A y j) * (∑ i, A y i * v i) = _
      rw [Finset.mul_sum]
      apply Finset.sum_congr rfl
      intro i _
      exact (mul_assoc _ _ _).symm
    _ = ∑ i, ∑ y, (star (A y j) * A y i) * v i := Finset.sum_comm
    _ = ∑ i, (if j = i then a else 0) * v i := by
      apply Finset.sum_congr rfl
      intro i _
      rw [← Finset.sum_mul,gram j i]
    _ = a * v j := by simp [ite_mul]

theorem gram_injective {X Y : Type*} [Fintype X] [Fintype Y] [DecidableEq X]
    (A : Y → X → ℂ) (a : ℂ) (ha : a ≠ 0)
    (gram : ∀ j i, (∑ y, star (A y j) * A y i) = if j = i then a else 0) :
    Function.Injective (branchLinear A) := by
  intro v w he
  funext j
  apply mul_left_cancel₀ ha
  calc
    a * v j = (∑ y, star (A y j) * branchLinear A v y) :=
      (gram_decode_apply A a gram v j).symm
    _ = ∑ y, star (A y j) * branchLinear A w y := by rw [he]
    _ = a * w j := gram_decode_apply A a gram w j

/-- Exact no-bypass factorization through an arbitrary complex vector space
with memory basis M. The two maps need not be unitary or isometric. -/
theorem linear_factor_card {X Y M : Type*} [Fintype X] [Fintype M]
    (A : (X → ℂ) →ₗ[ℂ] (Y → ℂ))
    (E : (X → ℂ) →ₗ[ℂ] (M → ℂ)) (D : (M → ℂ) →ₗ[ℂ] (Y → ℂ))
    (hf : A = D.comp E) (hi : Function.Injective A) :
    Fintype.card X ≤ Fintype.card M := by
  have hE : Function.Injective E := by
    intro v w h
    apply hi
    rw [hf]
    exact congrArg D h
  simpa only [Module.finrank_pi] using LinearMap.finrank_le_finrank_of_injective hE

theorem scale_ne_zero {n k l : Nat} (c : Circuit n k l) : c.scale ≠ 0 := by
  rw [c.scale_count]
  apply pow_ne_zero
  apply div_ne_zero one_ne_zero
  exact_mod_cast (ne_of_gt (Real.sqrt_pos.2 (by norm_num : (0 : ℝ) < 2)))

/-- Unlike the preceding label-count theorem, this applies to arbitrary
complex-linear encoding and decoding through an m-qubit memory. A refined
history is fixed; classical side information can select E and D but cannot
change this rank bound. -/
theorem prefix_linear_memory_card {X : Type*} [Fintype X] [DecidableEq X]
    {n l m : Nat} (c : Circuit n 0 l) (input : X → Bits n) (r : Fin l → Bool)
    (hinj : Function.Injective (fun x => c.resultBits r (input x)))
    (E : (X → ℂ) →ₗ[ℂ] (Bits m → ℂ))
    (D : (Bits m → ℂ) →ₗ[ℂ] (Bits n → ℂ))
    (hf : branchLinear (fun y i => actual c (EuclideanSpace.single (input i) 1) (y,r)) =
      D.comp E) : Fintype.card X ≤ 2^m := by
  have hsc := scale_ne_zero c
  have hs : star c.scale ≠ 0 := by
    intro h
    apply hsc
    have h' := congrArg (star : ℂ → ℂ) h
    simpa using h'
  have hg := gram_injective
    (fun y i => actual c (EuclideanSpace.single (input i) 1) (y,r))
    (star c.scale * c.scale) (mul_ne_zero hs hsc) (prefix_branch_gram c input r hinj)
  have h := linear_factor_card _ E D hf hg
  simpa only [Fintype.card_fun,Fintype.card_fin,Fintype.card_bool] using h

/-- Point-code dimension bound for every instruction cut of a certified entry. -/
theorem canonical_certificate_prefix_linear_memory {entry : Entry} {bounds : Bounds}
    (cert : Certificate entry bounds) (C : Point) {n l m : Nat}
    (hn : 514 ≤ n) (p q : Program) (hsplit : entry C = p++q)
    (c : Circuit n 0 l) (hc : c.program = embedRecorded p) (r : Fin l → Bool)
    (E : ((Bool × Point) → ℂ) →ₗ[ℂ] (Bits m → ℂ))
    (D : (Bits m → ℂ) →ₗ[ℂ] (Bits n → ℂ))
    (hf : branchLinear (fun y i =>
      actual c (EuclideanSpace.single (canonicalEncoding n hn i) 1) (y,r)) = D.comp E) :
    2 * Fintype.card Point ≤ 2^m := by
  have hi := certificate_prefix_injective cert C p q hsplit c hc (canonicalEncoding n hn)
    (canonicalEncoding_encodes hn) r
  have h := prefix_linear_memory_card c (canonicalEncoding n hn) r hi E D hf
  simpa only [Fintype.card_prod,Fintype.card_bool] using h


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
#print axioms ECDSAFail02.regValue_of_bits
#print axioms ECDSAFail02.shifted_getD
#print axioms ECDSAFail02.layoutBits
#print axioms ECDSAFail02.layout_x_read
#print axioms ECDSAFail02.layout_y_read
#print axioms ECDSAFail02.layout_clean
#print axioms ECDSAFail02.pointDatum
#print axioms ECDSAFail02.pointDatum_bounds
#print axioms ECDSAFail02.coordinates_injective
#print axioms ECDSAFail02.pointDatum_injective
#print axioms ECDSAFail02.holds_datum
#print axioms ECDSAFail02.canonicalBasis
#print axioms ECDSAFail02.canonical_encodes
#print axioms ECDSAFail02.canonicalBasis_injective
#print axioms ECDSAFail02.canonical_extend
#print axioms ECDSAFail02.canonicalEncoding
#print axioms ECDSAFail02.canonicalEncoding_encodes
#print axioms ECDSAFail02.protectedPointFintype
#print axioms ECDSAFail02.canonical_certificate_code_vector
#print axioms ECDSAFail02.branchLinear
#print axioms ECDSAFail02.gram_decode_apply
#print axioms ECDSAFail02.gram_injective
#print axioms ECDSAFail02.linear_factor_card
#print axioms ECDSAFail02.scale_ne_zero
#print axioms ECDSAFail02.prefix_linear_memory_card
#print axioms ECDSAFail02.canonical_certificate_prefix_linear_memory
