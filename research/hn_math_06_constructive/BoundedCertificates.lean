import Mathlib.Data.Finset.Max
import Mathlib.Data.Finset.Card
import Mathlib.Tactic

/-! Executable finite predicate certificates under an explicit coverage
premise. The definitions use bounded finite sets and Boolean tests only.
Coverage is a theorem supplied separately, not inferred by running tests. -/
namespace BoundedCertificates

variable {C : Type*}

def prefixGood (p : ℕ → Bool) (H : ℕ) : Prop :=
  ∀ n < H, p n = true

def universal (p : ℕ → Bool) : Prop := ∀ n, p n = true

def failures (p : ℕ → Bool) (B : ℕ) : Finset ℕ :=
  (Finset.range B).filter (fun n => p n = false)

theorem mem_failures (p : ℕ → Bool) (B n : ℕ) :
    n ∈ failures p B ↔ n < B ∧ p n = false := by
  simp [failures]

/-- Zero means the bounded prefixGood passes. Otherwise return the first
failing index plus one. This is an executable finite computation. -/
def firstLen (p : ℕ → Bool) (B : ℕ) : ℕ :=
  if h : (failures p B).Nonempty then (failures p B).min' h + 1 else 0

theorem first_zero_iff (p : ℕ → Bool) (B : ℕ) :
    firstLen p B = 0 ↔ prefixGood p B := by
  by_cases he : (failures p B).Nonempty
  · obtain ⟨n,hm⟩ := he
    have hn := (mem_failures p B n).1 hm
    rw [firstLen,dif_pos ⟨n,hm⟩]
    constructor
    · intro h
      omega
    · intro h
      have hh := h n hn.1
      rw [hn.2] at hh
      contradiction
  · rw [firstLen,dif_neg he]
    constructor
    · intro _ n hn
      cases hp : p n with
      | false =>
        exact (he ⟨n,(mem_failures p B n).2 ⟨hn,hp⟩⟩).elim
      | true => rfl
    · intro _
      rfl

theorem first_spec (p : ℕ → Bool) (B : ℕ) (h : firstLen p B ≠ 0) :
    firstLen p B ≤ B ∧ p (firstLen p B - 1) = false ∧
      ∀ n < firstLen p B - 1, p n = true := by
  by_cases he : (failures p B).Nonempty
  · have hm := (mem_failures p B _).1 (Finset.min'_mem (failures p B) he)
    rw [firstLen,dif_pos he]
    have hsub : (failures p B).min' he + 1 - 1 = (failures p B).min' he := by omega
    rw [hsub]
    refine ⟨by omega,hm.2,?_⟩
    intro n hn
    cases hp : p n with
    | false =>
      have hmem : n ∈ failures p B :=
        (mem_failures p B n).2 ⟨hn.trans hm.1,hp⟩
      have hh : (failures p B).min' he ≤ n := Finset.min'_le _ _ hmem
      omega
    | true => rfl
  · exact (h (by simp [firstLen,he])).elim

theorem first_le (p : ℕ → Bool) (B : ℕ) : firstLen p B ≤ B := by
  by_cases h : firstLen p B = 0
  · simp [h]
  · exact (first_spec p B h).1

/-- Every failed test has some bounded failed test for that candidate.
This premise is distinct from decidability of the tests themselves. -/
def coverage (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) : Prop :=
  ∀ c ∈ S, ∀ n, P c n = false → ∃ k < B, P c k = false

theorem bounded_complete (P : C → ℕ → Bool) (S : Finset C) (B : ℕ)
    (hcov : coverage P S B) (c : C) (hc : c ∈ S) :
    prefixGood (P c) B ↔ universal (P c) := by
  constructor
  · intro hp n
    cases h : P c n with
    | true => rfl
    | false =>
      obtain ⟨k,hk,hbad⟩ := hcov c hc n h
      have hh := hp k hk
      rw [hbad] at hh
      contradiction
  · intro h n _
    exact h n

def accepted (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) : Finset C :=
  S.filter (fun c => firstLen (P c) B = 0)

def rejected (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) : Finset C :=
  S.filter (fun c => firstLen (P c) B ≠ 0)

theorem accepted_correct (P : C → ℕ → Bool) (S : Finset C) (B : ℕ)
    (hcov : coverage P S B) (c : C) :
    c ∈ accepted P S B ↔ c ∈ S ∧ universal (P c) := by
  rw [accepted,Finset.mem_filter,first_zero_iff]
  constructor
  · rintro ⟨hc,h⟩
    exact ⟨hc,(bounded_complete P S B hcov c hc).1 h⟩
  · rintro ⟨hc,h⟩
    exact ⟨hc,(bounded_complete P S B hcov c hc).2 h⟩

theorem rejected_witness (P : C → ℕ → Bool) (S : Finset C) (B : ℕ)
    (c : C) (hc : c ∈ rejected P S B) :
    c ∈ S ∧ ∃ n < B, P c n = false := by
  obtain ⟨hm,hn⟩ := Finset.mem_filter.1 hc
  have hs := first_spec (P c) B hn
  refine ⟨hm,firstLen (P c) B - 1,by omega,hs.2.1⟩

/-- Computed least complete prefixGood length, conditional on coverage. -/
def horizon (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) : ℕ :=
  S.sup (fun c => firstLen (P c) B)

theorem horizon_le (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) :
    horizon P S B ≤ B :=
  Finset.sup_le (fun c _ => first_le (P c) B)

theorem horizon_exact (P : C → ℕ → Bool) (S : Finset C) (B H : ℕ)
    (hcov : coverage P S B) :
    horizon P S B ≤ H ↔ ∀ c ∈ S, (prefixGood (P c) H ↔ universal (P c)) := by
  constructor
  · intro hh c hc
    constructor
    · intro hp
      apply (bounded_complete P S B hcov c hc).1
      apply (first_zero_iff (P c) B).1
      by_contra hb
      have hs := first_spec (P c) B hb
      have hl : firstLen (P c) B ≤ horizon P S B :=
        Finset.le_sup (f := fun k => firstLen (P k) B) hc
      have ht := hp (firstLen (P c) B - 1) (by omega)
      rw [hs.2.1] at ht
      contradiction
    · intro h n _
      exact h n
  · intro h
    unfold horizon
    apply Finset.sup_le
    intro c hc
    by_contra! hn
    have hne : firstLen (P c) B ≠ 0 := by omega
    have hs := first_spec (P c) B hne
    have hp : prefixGood (P c) H := by
      intro n ht
      exact hs.2.2 n (by omega)
    have hu := (h c hc).1 hp (firstLen (P c) B - 1)
    rw [hs.2.1] at hu
    contradiction

def sparse (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) : Finset ℕ :=
  (rejected P S B).image (fun c => firstLen (P c) B - 1)

theorem sparse_card (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) :
    (sparse P S B).card ≤ (rejected P S B).card :=
  Finset.card_image_le

theorem sparse_in_range (P : C → ℕ → Bool) (S : Finset C) (B : ℕ) :
    sparse P S B ⊆ Finset.range (horizon P S B) := by
  intro n hn
  obtain ⟨c,hc,rfl⟩ := Finset.mem_image.mp hn
  obtain ⟨hm,hne⟩ := Finset.mem_filter.1 hc
  have hl : firstLen (P c) B ≤ horizon P S B :=
    Finset.le_sup (f := fun k => firstLen (P k) B) hm
  exact Finset.mem_range.mpr (by omega)

theorem sparse_complete (P : C → ℕ → Bool) (S : Finset C) (B : ℕ)
    (hcov : coverage P S B) (c : C) (hc : c ∈ S) :
    (∀ n ∈ sparse P S B, P c n = true) ↔ universal (P c) := by
  constructor
  · intro hp
    apply (bounded_complete P S B hcov c hc).1
    apply (first_zero_iff (P c) B).1
    by_contra hn
    have hm : c ∈ rejected P S B := Finset.mem_filter.2 ⟨hc,hn⟩
    have hmem : firstLen (P c) B - 1 ∈ sparse P S B :=
      Finset.mem_image.2 ⟨c,hm,rfl⟩
    have ht := hp _ hmem
    rw [(first_spec (P c) B hn).2.1] at ht
    contradiction
  · intro h n _
    exact h n

/-- Concrete executable fixture: two finite failures and one valid row. -/
def fixture (c n : ℕ) : Bool :=
  if c = 0 then decide (n ≠ 2) else if c = 2 then decide (n ≠ 5) else true

#eval s!"HN_MATH_06B_EXEC horizon={horizon fixture (Finset.range 3) 8} accepted={(accepted fixture (Finset.range 3) 8).card} sparse={(sparse fixture (Finset.range 3) 8).card}"

end BoundedCertificates

#print axioms BoundedCertificates.prefixGood
#print axioms BoundedCertificates.universal
#print axioms BoundedCertificates.failures
#print axioms BoundedCertificates.mem_failures
#print axioms BoundedCertificates.firstLen
#print axioms BoundedCertificates.first_zero_iff
#print axioms BoundedCertificates.first_spec
#print axioms BoundedCertificates.first_le
#print axioms BoundedCertificates.coverage
#print axioms BoundedCertificates.bounded_complete
#print axioms BoundedCertificates.accepted
#print axioms BoundedCertificates.rejected
#print axioms BoundedCertificates.accepted_correct
#print axioms BoundedCertificates.rejected_witness
#print axioms BoundedCertificates.horizon
#print axioms BoundedCertificates.horizon_le
#print axioms BoundedCertificates.horizon_exact
#print axioms BoundedCertificates.sparse
#print axioms BoundedCertificates.sparse_card
#print axioms BoundedCertificates.sparse_in_range
#print axioms BoundedCertificates.sparse_complete
#print axioms BoundedCertificates.fixture
