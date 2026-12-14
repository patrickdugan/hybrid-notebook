import MemoryFidelity
import Mathlib.Data.ZMod.Basic
import Mathlib.Data.Fintype.EquivFin

/-! Exact cyclic-window instrument. All maps act on generic finite Hilbert
spaces. No curve operation or physical circuit is instantiated. -/
open scoped BigOperators InnerProductSpace
namespace CyclicInstrument
noncomputable section

abbrev V (G : Type*) [Fintype G] := EuclideanSpace ℂ G

variable {G : Type*} [Fintype G] [DecidableEq G] [AddCommGroup G]

def subShift (h : G) : G ≃ G where
  toFun x := x-h
  invFun x := x+h
  left_inv x := sub_add_cancel x h
  right_inv x := add_sub_cancel_right x h

def reflectShift (x : G) : G ≃ G where
  toFun h := x-h
  invFun h := x-h
  left_inv h := sub_sub_cancel x h
  right_inv h := sub_sub_cancel x h

omit [AddCommGroup G] in
theorem sum_window {R : Type*} [Semiring R] (S : Finset G) (a : R) :
    (∑ x : G, if x ∈ S then a else 0) = (S.card : R)*a := by
  rw [Finset.sum_ite_mem_eq, Finset.sum_const, nsmul_eq_mul]

theorem sum_shift_window {R : Type*} [Semiring R] (S : Finset G) (h : G) (a : R) :
    (∑ x : G, if x-h ∈ S then a else 0) = (S.card : R)*a := by
  calc
    (∑ x : G, if x-h ∈ S then a else 0) =
        ∑ x : G, if x ∈ S then a else 0 :=
      (subShift h).sum_comp (fun x => if x ∈ S then a else 0)
    _ = _ := sum_window S a

theorem sum_reflect_window {R : Type*} [Semiring R] (S : Finset G) (x : G) (a : R) :
    (∑ h : G, if x-h ∈ S then a else 0) = (S.card : R)*a := by
  calc
    (∑ h : G, if x-h ∈ S then a else 0) =
        ∑ h : G, if h ∈ S then a else 0 :=
      (reflectShift x).sum_comp (fun h => if h ∈ S then a else 0)
    _ = _ := sum_window S a

def scale (d : ℕ) : ℂ := ((Real.sqrt (d : ℝ))⁻¹ : ℝ)

theorem scale_norm_sq (d : ℕ) : ‖scale d‖^2 = 1/(d:ℝ) := by
  rw [scale, Complex.norm_real, Real.norm_eq_abs,
    abs_of_nonneg (inv_nonneg.mpr (Real.sqrt_nonneg _)), inv_pow,
    Real.sq_sqrt (by positivity : 0 ≤ (d:ℝ)), one_div]

def kraus (S : Finset G) (h : G) : V G →ₗ[ℂ] V G where
  toFun v := WithLp.toLp 2 (fun x => if x-h ∈ S then scale S.card * v x else 0)
  map_add' v w := by
    ext x
    change (if x-h ∈ S then scale S.card*(v x+w x) else 0) =
      (if x-h ∈ S then scale S.card*v x else 0) +
      (if x-h ∈ S then scale S.card*w x else 0)
    split_ifs <;> ring
  map_smul' c v := by
    ext x
    change (if x-h ∈ S then scale S.card*(c*v x) else 0) =
      c*(if x-h ∈ S then scale S.card*v x else 0)
    split_ifs <;> ring

@[simp] theorem kraus_apply (S : Finset G) (h : G) (v : V G) (x : G) :
    kraus S h v x = if x-h ∈ S then scale S.card*v x else 0 := rfl

/-- Full vector trace preservation, not merely the diagonal condition. -/
theorem trace_preserving (S : Finset G) (hd : 0 < S.card) (v : V G) :
    ∑ h : G, ‖kraus S h v‖^2 = ‖v‖^2 := by
  have hd' : (0:ℝ) < S.card := by exact_mod_cast hd
  simp only [EuclideanSpace.norm_sq_eq, kraus_apply]
  rw [Finset.sum_comm]
  apply Finset.sum_congr rfl
  intro x _
  calc
    (∑ h : G, ‖(if x-h ∈ S then scale S.card*v x else 0 : ℂ)‖^2) =
        ∑ h : G, if x-h ∈ S then ‖scale S.card*v x‖^2 else 0 := by
      apply Finset.sum_congr rfl
      intro h _
      split_ifs <;> simp
    _ = (S.card : ℝ)*‖scale S.card*v x‖^2 := sum_reflect_window S x _
    _ = ‖v x‖^2 := by
      rw [norm_mul, mul_pow, scale_norm_sq]
      field_simp

theorem kraus_basis (S : Finset G) (h i : G) :
    kraus S h (EuclideanSpace.basisFun G ℂ i) =
      if i-h ∈ S then scale S.card • EuclideanSpace.basisFun G ℂ i else 0 := by
  ext x
  by_cases hx : x = i
  · subst x
    by_cases hi : i-h ∈ S <;>
      simp [hi, EuclideanSpace.single_apply]
  · by_cases hi : i-h ∈ S <;>
      simp [hx, hi, EuclideanSpace.single_apply]

variable {Y : Type*} [NormedAddCommGroup Y] [InnerProductSpace ℂ Y]

def targetK (S : Finset G) (U : V G →ₗᵢ[ℂ] Y) (h : G) : V G →ₗ[ℂ] Y :=
  U.toLinearMap.comp (kraus S h)

theorem target_trace_preserving (S : Finset G) (hd : 0 < S.card)
    (U : V G →ₗᵢ[ℂ] Y) (v : V G) :
    ∑ h : G, ‖targetK S U h v‖^2 = ‖v‖^2 := by
  change (∑ h : G, ‖U (kraus S h v)‖^2) = _
  simp only [U.norm_map]
  exact trace_preserving S hd v

theorem target_energy (S : Finset G) (hd : 0 < S.card)
    (U : V G →ₗᵢ[ℂ] Y) (h : G) :
    MemoryFidelity.energy (EuclideanSpace.basisFun G ℂ) (targetK S U h) = 1 := by
  have hd' : (0:ℝ) < S.card := by exact_mod_cast hd
  unfold MemoryFidelity.energy
  change (∑ i : G, ‖U (kraus S h (EuclideanSpace.basisFun G ℂ i))‖^2) = 1
  simp only [U.norm_map, kraus_basis]
  calc
    (∑ i : G, ‖(if i-h ∈ S then scale S.card • EuclideanSpace.basisFun G ℂ i else 0 : V G)‖^2) =
        ∑ i : G, if i-h ∈ S then ‖scale S.card‖^2 else 0 := by
      apply Finset.sum_congr rfl
      intro i _
      split_ifs <;> simp [norm_smul, OrthonormalBasis.norm_eq_one]
    _ = (S.card : ℝ)*‖scale S.card‖^2 := sum_shift_window S h _
    _ = 1 := by rw [scale_norm_sq]; field_simp

theorem target_amplitude (S : Finset G) (U : V G →ₗᵢ[ℂ] Y) (h : G) :
    MemoryFidelity.amplitude (EuclideanSpace.basisFun G ℂ) U (targetK S U h) =
      (S.card : ℂ)*scale S.card := by
  unfold MemoryFidelity.amplitude
  change (∑ i : G, ⟪U (EuclideanSpace.basisFun G ℂ i),
    U (kraus S h (EuclideanSpace.basisFun G ℂ i))⟫_ℂ) = _
  simp only [U.inner_map_map, kraus_basis]
  calc
    (∑ i : G, ⟪EuclideanSpace.basisFun G ℂ i,
      (if i-h ∈ S then scale S.card • EuclideanSpace.basisFun G ℂ i else 0 : V G)⟫_ℂ) =
        ∑ i : G, if i-h ∈ S then scale S.card else 0 := by
      apply Finset.sum_congr rfl
      intro i _
      split_ifs <;> simp [inner_smul_right, OrthonormalBasis.inner_eq_one]
    _ = _ := sum_shift_window S h _

theorem target_amplitude_sq (S : Finset G) (hd : 0 < S.card)
    (U : V G →ₗᵢ[ℂ] Y) (h : G) :
    ‖MemoryFidelity.amplitude (EuclideanSpace.basisFun G ℂ) U (targetK S U h)‖^2 =
      S.card := by
  have hd' : (0:ℝ) < S.card := by exact_mod_cast hd
  rw [target_amplitude, norm_mul, mul_pow, Complex.norm_natCast, scale_norm_sq]
  field_simp

theorem target_mass (S : Finset G) (hd : 0 < S.card)
    (U : V G →ₗᵢ[ℂ] Y) (h : G) :
    MemoryFidelity.mass (EuclideanSpace.basisFun G ℂ) (targetK S U) h =
      1 / (Fintype.card G : ℝ) := by
  rw [MemoryFidelity.mass, target_energy S hd]

theorem target_fidelity (S : Finset G) (hd : 0 < S.card) (hD : 0 < Fintype.card G)
    (U : V G →ₗᵢ[ℂ] Y) :
    MemoryFidelity.fidelity (EuclideanSpace.basisFun G ℂ) U (targetK S U) =
      (S.card : ℝ)/Fintype.card G := by
  have hD' : (0:ℝ) < Fintype.card G := by exact_mod_cast hD
  unfold MemoryFidelity.fidelity
  simp only [target_amplitude_sq S hd, Finset.sum_const, Finset.card_univ, nsmul_eq_mul]
  field_simp

/-- Coordinate extraction into an arbitrary padded memory register. -/
def pack {N : ℕ} {S : Finset G} (j : S ↪ Fin N) (h : G) : V G →ₗ[ℂ] V (Fin N) where
  toFun v := WithLp.toLp 2 (fun i => ∑ x : S, if i = j x then v (h+x.val) else 0)
  map_add' v w := by
    ext i
    change (∑ x : S, if i=j x then v (h+x.val)+w (h+x.val) else 0) =
      (∑ x : S, if i=j x then v (h+x.val) else 0) +
      ∑ x : S, if i=j x then w (h+x.val) else 0
    rw [← Finset.sum_add_distrib]
    apply Finset.sum_congr rfl
    intro x _
    split_ifs <;> simp
  map_smul' c v := by
    ext i
    change (∑ x : S, if i=j x then c*v (h+x.val) else 0) =
      c*(∑ x : S, if i=j x then v (h+x.val) else 0)
    rw [Finset.mul_sum]
    apply Finset.sum_congr rfl
    intro x _
    split_ifs <;> simp

@[simp] theorem pack_at {N : ℕ} {S : Finset G} (j : S ↪ Fin N)
    (h : G) (v : V G) (x : S) :
    pack j h v (j x) = v (h+x.val) := by
  change (∑ y : S, if j x=j y then v (h+y.val) else 0) = _
  rw [Finset.sum_eq_single x]
  · simp
  · intro y _ hy
    have hn : j x ≠ j y := fun he => hy (j.injective he).symm
    simp [hn]
  · simp

/-- Coordinate insertion and the Kraus normalization. -/
def unpack {N : ℕ} {S : Finset G} (j : S ↪ Fin N) (h : G) : V (Fin N) →ₗ[ℂ] V G where
  toFun w := WithLp.toLp 2 (fun x =>
    if hx : x-h ∈ S then scale S.card * w (j ⟨x-h,hx⟩) else 0)
  map_add' v w := by
    ext x
    change (if hx : x-h ∈ S then scale S.card*(v (j ⟨x-h,hx⟩)+w (j ⟨x-h,hx⟩)) else 0) =
      (if hx : x-h ∈ S then scale S.card*v (j ⟨x-h,hx⟩) else 0) +
      (if hx : x-h ∈ S then scale S.card*w (j ⟨x-h,hx⟩) else 0)
    split_ifs <;> ring
  map_smul' c v := by
    ext x
    change (if hx : x-h ∈ S then scale S.card*(c*v (j ⟨x-h,hx⟩)) else 0) =
      c*(if hx : x-h ∈ S then scale S.card*v (j ⟨x-h,hx⟩) else 0)
    split_ifs <;> ring

theorem pack_unpack {N : ℕ} {S : Finset G} (j : S ↪ Fin N) (h : G) :
    (unpack j h).comp (pack j h) = kraus S h := by
  apply LinearMap.ext
  intro v
  ext x
  change (if hx : x-h ∈ S then scale S.card*pack j h v (j ⟨x-h,hx⟩) else 0) =
    (if x-h ∈ S then scale S.card*v x else 0)
  by_cases hx : x-h ∈ S
  · have he : h+(x-h) = x := by abel
    simp [hx, he]
  · simp [hx]

def padEmbedding (S : Finset G) (N : ℕ) (hN : S.card ≤ N) : S ↪ Fin N where
  toFun x := Fin.castLE hN (S.equivFin x)
  inj' := by
    intro x y h
    apply S.equivFin.injective
    apply Fin.ext
    exact congrArg Fin.val h

theorem target_factor (S : Finset G) (U : V G →ₗᵢ[ℂ] Y)
    (m : ℕ) (hN : S.card ≤ 2^m) (h : G) :
    ∃ (A : V G →ₗ[ℂ] V (Fin (2^m))) (B : V (Fin (2^m)) →ₗ[ℂ] Y),
      targetK S U h = B.comp A := by
  let j := padEmbedding S (2^m) hN
  refine ⟨pack j h,U.toLinearMap.comp (unpack j h),?_⟩
  change U.toLinearMap.comp (kraus S h) = (U.toLinearMap.comp (unpack j h)).comp (pack j h)
  rw [LinearMap.comp_assoc, pack_unpack]

/-- The consecutive size-d window in the cyclic additive group. -/
def cyclicWindow (D d : ℕ) [NeZero D] (hd : d ≤ D) : Finset (ZMod D) :=
  (Finset.univ : Finset (Fin d)).map
    { toFun := fun i => ZMod.finEquiv D (Fin.castLE hd i)
      inj' := by
        intro i j he
        apply Fin.ext
        exact congrArg Fin.val ((ZMod.finEquiv D).injective he) }

theorem cyclicWindow_card (D d : ℕ) [NeZero D] (hd : d ≤ D) :
    (cyclicWindow D d hd).card = d := by
  simp [cyclicWindow]

/-- Every integer memory level has an explicit trace-preserving instrument
whose entanglement fidelity saturates the capped dimension bound. -/
theorem cap_attain (D m : ℕ) [NeZero D]
    (U : V (ZMod D) →ₗᵢ[ℂ] Y) :
    ∃ K : ZMod D → V (ZMod D) →ₗ[ℂ] Y,
      (∀ v, ∑ h, ‖K h v‖^2 = ‖v‖^2) ∧
      (∀ h, ∃ (A : V (ZMod D) →ₗ[ℂ] V (Fin (2^m)))
        (B : V (Fin (2^m)) →ₗ[ℂ] Y), K h = B.comp A) ∧
      MemoryFidelity.fidelity (EuclideanSpace.basisFun (ZMod D) ℂ) U K =
        ((min D (2^m) : ℕ) : ℝ)/D := by
  let d := min D (2^m)
  have hd : d ≤ D := min_le_left _ _
  have hm : d ≤ 2^m := min_le_right _ _
  have hd0 : 0 < d := lt_min (Nat.pos_of_ne_zero (NeZero.ne D)) (by positivity)
  let S := cyclicWindow D d hd
  have hc : S.card = d := cyclicWindow_card _ _ _
  have hs0 : 0 < S.card := by rw [hc]; exact hd0
  refine ⟨targetK S U, target_trace_preserving S hs0 U, ?_, ?_⟩
  · intro h
    exact target_factor S U m (by simpa only [hc] using hm) h
  · rw [target_fidelity S hs0 (by simp [Nat.pos_of_ne_zero (NeZero.ne D)]), hc, ZMod.card]

end
end CyclicInstrument

#print axioms CyclicInstrument.subShift
#print axioms CyclicInstrument.reflectShift
#print axioms CyclicInstrument.sum_window
#print axioms CyclicInstrument.sum_shift_window
#print axioms CyclicInstrument.sum_reflect_window
#print axioms CyclicInstrument.scale
#print axioms CyclicInstrument.scale_norm_sq
#print axioms CyclicInstrument.kraus
#print axioms CyclicInstrument.kraus_apply
#print axioms CyclicInstrument.trace_preserving
#print axioms CyclicInstrument.kraus_basis
#print axioms CyclicInstrument.targetK
#print axioms CyclicInstrument.target_trace_preserving
#print axioms CyclicInstrument.target_energy
#print axioms CyclicInstrument.target_amplitude
#print axioms CyclicInstrument.target_amplitude_sq
#print axioms CyclicInstrument.target_mass
#print axioms CyclicInstrument.target_fidelity
#print axioms CyclicInstrument.pack
#print axioms CyclicInstrument.pack_at
#print axioms CyclicInstrument.unpack
#print axioms CyclicInstrument.pack_unpack
#print axioms CyclicInstrument.padEmbedding
#print axioms CyclicInstrument.target_factor
#print axioms CyclicInstrument.cyclicWindow
#print axioms CyclicInstrument.cyclicWindow_card
#print axioms CyclicInstrument.cap_attain
