import Mathlib.Data.Finset.Lattice.Fold
import Mathlib.Data.Finset.Card
import Mathlib.Data.Nat.Find
import Mathlib.Tactic

/-! Finite-class compactness and exact observational horizons.
All statements concern arbitrary predicates on natural-number tests.
The existence of a classical witness selection is kept separate from
an effective uniform runtime bound. No application-specific search. -/
namespace FiniteCertificates
noncomputable section

variable {C : Type*}

def allGood (P : C → ℕ → Prop) (c : C) : Prop := ∀ n, P c n

def prefixGood (P : C → ℕ → Prop) (c : C) (H : ℕ) : Prop :=
  ∀ n < H, P c n

def testGood (P : C → ℕ → Prop) (c : C) (T : Finset ℕ) : Prop :=
  ∀ n ∈ T, P c n

theorem all_implies_prefix (P : C → ℕ → Prop) (c : C) (H : ℕ)
    (h : allGood P c) : prefixGood P c H :=
  fun n _ => h n

theorem prefix_antitone (P : C → ℕ → Prop) (c : C) (H K : ℕ)
    (hHK : H ≤ K) (h : prefixGood P c K) : prefixGood P c H :=
  fun n hn => h n (hn.trans_le hHK)

def badSet (P : C → ℕ → Prop) (S : Finset C) : Finset C := by
  classical
  exact S.filter (fun c => ¬ allGood P c)

theorem mem_badSet (P : C → ℕ → Prop) (S : Finset C) (c : C) :
    c ∈ badSet P S ↔ c ∈ S ∧ ¬ allGood P c := by
  classical
  simp [badSet]

/-- First failure is zero on universally valid candidates, which are
excluded from the bad set. Classical selection need not be computable
from the description of the predicate. -/
def firstFailure (P : C → ℕ → Prop) (c : C) : ℕ := by
  classical
  exact if h : ∃ n, ¬ P c n then Nat.find h else 0

theorem first_failure_spec (P : C → ℕ → Prop) (c : C)
    (hb : ¬ allGood P c) :
    (¬ P c (firstFailure P c)) ∧ ∀ n < firstFailure P c, P c n := by
  classical
  have he : ∃ n, ¬ P c n := by
    by_contra! h
    exact hb h
  rw [firstFailure,dif_pos he]
  refine ⟨Nat.find_spec he,?_⟩
  intro n hn
  by_contra h
  exact (Nat.find_min he hn) h

def exactHorizon (P : C → ℕ → Prop) (S : Finset C) : ℕ :=
  (badSet P S).sup (fun c => firstFailure P c+1)

/-- The exact least exhaustive-prefix length for a finite class. This
characterizes the number of tests, not the running time of a solver. -/
theorem horizon_iff (P : C → ℕ → Prop) (S : Finset C) (H : ℕ) :
    exactHorizon P S ≤ H ↔
      ∀ c ∈ S, (prefixGood P c H ↔ allGood P c) := by
  classical
  constructor
  · intro hh c hc
    constructor
    · intro hp
      by_contra hb
      have hm := (mem_badSet P S c).2 ⟨hc,hb⟩
      have hl : firstFailure P c+1 ≤ exactHorizon P S :=
        Finset.le_sup (f := fun k => firstFailure P k+1) hm
      exact (first_failure_spec P c hb).1
        (hp (firstFailure P c) (by omega))
    · exact all_implies_prefix P c H
  · intro h
    unfold exactHorizon
    apply Finset.sup_le
    intro c hc
    obtain ⟨hm,hb⟩ := (mem_badSet P S c).1 hc
    by_contra! hn
    have hp : prefixGood P c H := by
      intro n hn'
      exact (first_failure_spec P c hb).2 n (by omega)
    exact hb ((h c hm).1 hp)

theorem finite_horizon_exists (P : C → ℕ → Prop) (S : Finset C) :
    ∃ H, ∀ c ∈ S, (prefixGood P c H ↔ allGood P c) :=
  ⟨exactHorizon P S,(horizon_iff P S _).1 le_rfl⟩

/-- The witness set may be far smaller than the exhaustive prefix. -/
def sparseTests (P : C → ℕ → Prop) (S : Finset C) : Finset ℕ :=
  (badSet P S).image (firstFailure P)

theorem sparse_card (P : C → ℕ → Prop) (S : Finset C) :
    (sparseTests P S).card ≤ (badSet P S).card :=
  Finset.card_image_le

theorem sparse_correct (P : C → ℕ → Prop) (S : Finset C)
    (c : C) (hc : c∈S) :
    testGood P c (sparseTests P S) ↔ allGood P c := by
  classical
  constructor
  · intro ht
    by_contra hb
    have hm : c∈badSet P S := (mem_badSet P S c).2 ⟨hc,hb⟩
    have hn : firstFailure P c∈sparseTests P S := Finset.mem_image.mpr ⟨c,hm,rfl⟩
    exact (first_failure_spec P c hb).1 (ht _ hn)
  · intro h n _
    exact h n

theorem sparse_within_horizon (P : C → ℕ → Prop) (S : Finset C) :
    sparseTests P S ⊆ Finset.range (exactHorizon P S) := by
  intro n hn
  obtain ⟨c,hc,rfl⟩ := Finset.mem_image.mp hn
  have hl : firstFailure P c+1 ≤ exactHorizon P S :=
    Finset.le_sup (f := fun k => firstFailure P k+1) hc
  exact Finset.mem_range.mpr (by omega)

theorem bad_card_le (P : C → ℕ → Prop) (S : Finset C) :
    (badSet P S).card ≤ S.card := by
  classical
  exact Finset.card_filter_le _ _

theorem sparse_exists (P : C → ℕ → Prop) (S : Finset C) :
    ∃ T : Finset ℕ, T.card ≤ S.card ∧
      ∀ c ∈ S, (testGood P c T ↔ allGood P c) :=
  ⟨sparseTests P S,(sparse_card P S).trans (bad_card_le P S),
    fun c hc => sparse_correct P S c hc⟩

/-- A finite class of size one admits arbitrarily late first failures.
This refutes any bound on the horizon based on class cardinality alone. -/
theorem delayed_prefix (L H : ℕ) :
    prefixGood (fun (_ : Unit) n => n≠L) () H ↔ H≤L := by
  constructor
  · intro h
    by_contra! hn
    exact h L hn rfl
  · intro h n hn he
    omega

theorem singleton_unbounded (H : ℕ) :
    ∃ P : Unit → ℕ → Prop, H < exactHorizon P {()} := by
  let P : Unit → ℕ → Prop := fun _ n => n≠H
  refine ⟨P,?_⟩
  by_contra! hn
  have h := (horizon_iff P {()} H).1 hn () (by simp)
  have hp : prefixGood P () H := (delayed_prefix H H).2 le_rfl
  exact h.1 hp H rfl

/-- In the family with disjoint singleton failures every test is
indispensable. The sparse cardinal bound is sharp. -/
theorem sparse_sharp (k : ℕ) (T : Finset ℕ)
    (h : ∀ c : Fin k,
      testGood (fun (c : Fin k) n => n≠c.val) c T ↔
      allGood (fun (c : Fin k) n => n≠c.val) c) :
    k ≤ T.card := by
  classical
  have hs : Finset.range k ⊆ T := by
    intro n hn
    let c : Fin k := ⟨n,Finset.mem_range.mp hn⟩
    by_contra hm
    have hp : testGood (fun (c : Fin k) n => n≠c.val) c T := by
      intro j hj he
      change j=n at he
      exact hm (he ▸ hj)
    exact (h c).1 hp n rfl
  simpa only [Finset.card_range] using Finset.card_le_card hs

/-- A countably infinite class has no finite uniform horizon even
though every individual invalid candidate has a finite witness. -/
theorem infinite_no_horizon (H : ℕ) :
    ∃ c : ℕ, prefixGood (fun c n => n≠c) c H ∧
      ¬ allGood (fun c n => n≠c) c := by
  refine ⟨H,?_,?_⟩
  · intro n hn he
    omega
  · intro h
    exact h H rfl

/-- A bound on consecutive strict drops in an arbitrary finite-set
chain. Long plateaus are not ruled out by the cardinality bound. -/
theorem strict_drops_bound (S : ℕ → Finset C) (n : ℕ)
    (h : ∀ k<n, S (k+1) ⊂ S k) :
    (S n).card+n ≤ (S 0).card := by
  induction n with
  | zero => simp
  | succ n ih =>
    have h₁ := ih (fun k hk => h k (by omega))
    have h₂ := Finset.card_lt_card (h n (by omega))
    omega

end
end FiniteCertificates

#print axioms FiniteCertificates.allGood
#print axioms FiniteCertificates.prefixGood
#print axioms FiniteCertificates.testGood
#print axioms FiniteCertificates.all_implies_prefix
#print axioms FiniteCertificates.prefix_antitone
#print axioms FiniteCertificates.badSet
#print axioms FiniteCertificates.mem_badSet
#print axioms FiniteCertificates.firstFailure
#print axioms FiniteCertificates.first_failure_spec
#print axioms FiniteCertificates.exactHorizon
#print axioms FiniteCertificates.horizon_iff
#print axioms FiniteCertificates.finite_horizon_exists
#print axioms FiniteCertificates.sparseTests
#print axioms FiniteCertificates.sparse_card
#print axioms FiniteCertificates.sparse_correct
#print axioms FiniteCertificates.sparse_within_horizon
#print axioms FiniteCertificates.bad_card_le
#print axioms FiniteCertificates.sparse_exists
#print axioms FiniteCertificates.delayed_prefix
#print axioms FiniteCertificates.singleton_unbounded
#print axioms FiniteCertificates.sparse_sharp
#print axioms FiniteCertificates.infinite_no_horizon
#print axioms FiniteCertificates.strict_drops_bound
