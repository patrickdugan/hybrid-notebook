/-!
# ARITH-RAM-DIAGONAL-01 — Gate G6 Lean 4 Formal Companion

Self-contained Lean 4.35.0 formalization (standard core only; zero external
dependencies, complete kernel-checked proofs with standard foundations only).

Formally verifies:
  1. Finite memory consistency: exact equivalence between chronological RAM
     memory semantics and per-address sorted-trace consistency, read-only
     region invariance, and first-access tamper rejection.
  2. Witness bijection & exact signed sum preservation, plus exact 2x
     doubling under an unconstrained auxiliary bit, restoration by pinning,
     and asymmetric cancellation destruction.
  3. Read-only self-initializer row-copy soundness and single-byte
     substitution rejection.
  4. Selector identity `Z = I + F` preserving repeated descriptor multiplicity
     and unique two-copy message padding.
  5. Two-error combination algebra, low-before-high divisibility/bound
     invariance, explicit-bound elementary diagonal contradiction, and a
     formal proof that 2x multiplicity escapes identity isolation.

Scope: this companion proves the finite combinatorial, witness-counting,
self-application, and algebraic-contradiction pieces. The external CAT(0)/
ultralimit geometric theorems of the manuscript remain separate.
-/

namespace ArithRamDiagonal

/-! ## 1. Finite Memory Consistency (Chronological vs Sorted Address Chains) -/

inductive AccessKind where
  | read
  | write
  deriving DecidableEq, Repr

structure MemRec where
  addr   : Nat
  time   : Nat
  kind   : AccessKind
  before : Nat
  after  : Nat
  deriving DecidableEq, Repr

def memStep (m : Nat → Nat) (r : MemRec) : Nat → Nat :=
  fun a => if a = r.addr then r.after else m a

def finalMem (m : Nat → Nat) : List MemRec → (Nat → Nat)
  | [] => m
  | r :: rs => finalMem (memStep m r) rs

def chronConsistent (m : Nat → Nat) : List MemRec → Prop
  | [] => True
  | r :: rs =>
      r.before = m r.addr ∧
      (r.kind = .read → r.before = r.after) ∧
      chronConsistent (memStep m r) rs

def addrChainConsistent (initVal : Nat) : List MemRec → Prop
  | [] => True
  | r :: rs =>
      r.before = initVal ∧
      (r.kind = .read → r.before = r.after) ∧
      addrChainConsistent r.after rs

def filterAddr (a : Nat) (tr : List MemRec) : List MemRec :=
  tr.filter (fun r => decide (r.addr = a))

theorem chron_implies_addrChain (m : Nat → Nat) (tr : List MemRec) (a : Nat) :
    chronConsistent m tr → addrChainConsistent (m a) (filterAddr a tr) := by
  induction tr generalizing m with
  | nil =>
      intro _
      simp [filterAddr, addrChainConsistent]
  | cons r rs ih =>
      intro h
      rcases h with ⟨hb, hr, hrest⟩
      by_cases ha : r.addr = a
      · have hfilt : filterAddr a (r :: rs) = r :: filterAddr a rs := by
          simp [filterAddr, ha]
        rw [hfilt]
        refine ⟨?_, hr, ?_⟩
        · simpa [ha] using hb
        · have hsub := ih (memStep m r) hrest
          simpa [memStep, ha] using hsub
      · have hfilt : filterAddr a (r :: rs) = filterAddr a rs := by
          simp [filterAddr, ha]
        rw [hfilt]
        have hsub := ih (memStep m r) hrest
        have hneq : a ≠ r.addr := Ne.symm ha
        simpa [memStep, hneq] using hsub

theorem addrChains_imply_chron (m : Nat → Nat) (tr : List MemRec) :
    (∀ a, addrChainConsistent (m a) (filterAddr a tr)) → chronConsistent m tr := by
  induction tr generalizing m with
  | nil =>
      intro _
      simp [chronConsistent]
  | cons r rs ih =>
      intro hall
      have hr0 := hall r.addr
      have hfilt0 : filterAddr r.addr (r :: rs) = r :: filterAddr r.addr rs := by
        simp [filterAddr]
      rw [hfilt0] at hr0
      rcases hr0 with ⟨hb, hkind, htail0⟩
      refine ⟨hb, hkind, ih (memStep m r) ?_⟩
      intro a
      by_cases ha : a = r.addr
      · subst ha
        simpa [memStep] using htail0
      · have hha := hall a
        have hneq : r.addr ≠ a := Ne.symm ha
        have hfilt1 : filterAddr a (r :: rs) = filterAddr a rs := by
          simp [filterAddr, hneq]
        rw [hfilt1] at hha
        simpa [memStep, ha] using hha

theorem chron_iff_all_addr_chains (m : Nat → Nat) (tr : List MemRec) :
    chronConsistent m tr ↔ ∀ a, addrChainConsistent (m a) (filterAddr a tr) :=
  ⟨fun h a => chron_implies_addrChain m tr a h, addrChains_imply_chron m tr⟩

def addrTimeLt (x y : MemRec) : Prop :=
  x.addr < y.addr ∨ (x.addr = y.addr ∧ x.time < y.time)

private theorem pairwise_time_eq_of_perm {l₁ l₂ : List MemRec}
    (hp : List.Perm l₁ l₂)
    (h1 : List.Pairwise (fun x y => x.time < y.time) l₁)
    (h2 : List.Pairwise (fun x y => x.time < y.time) l₂) : l₁ = l₂ := by
  induction l₁ generalizing l₂ with
  | nil =>
      exact (List.perm_nil.mp hp.symm).symm
  | cons x xs ih =>
      cases l₂ with
      | nil =>
          exact False.elim (List.cons_ne_nil x xs (List.perm_nil.mp hp))
      | cons y ys =>
          have hx_in : x ∈ y :: ys := hp.subset List.mem_cons_self
          have hy_in : y ∈ x :: xs := hp.symm.subset List.mem_cons_self
          have hxy : x = y := by
            rcases List.mem_cons.mp hx_in with h1eq | hx_ys
            · exact h1eq
            · rcases List.mem_cons.mp hy_in with h2eq | hy_xs
              · exact h2eq.symm
              · have hlt1 : x.time < y.time := (List.pairwise_cons.mp h1).1 y hy_xs
                have hlt2 : y.time < x.time := (List.pairwise_cons.mp h2).1 x hx_ys
                omega
          subst hxy
          congr 1
          exact ih hp.cons_inv (List.pairwise_cons.mp h1).2 (List.pairwise_cons.mp h2).2

private theorem pairwise_addrTime_to_time {l : List MemRec} {a : Nat}
    (hs : List.Pairwise addrTimeLt l)
    (hall : ∀ x ∈ l, x.addr = a) :
    List.Pairwise (fun x y => x.time < y.time) l := by
  induction hs with
  | nil => exact List.Pairwise.nil
  | @cons x xs hrel _ ih =>
      refine List.Pairwise.cons ?_ (ih (fun z hz => hall z (List.mem_cons_of_mem x hz)))
      intro y hy
      have hx_a : x.addr = a := hall x List.mem_cons_self
      have hy_a : y.addr = a := hall y (List.mem_cons_of_mem x hy)
      rcases hrel y hy with hlt | ⟨_, ht⟩
      · omega
      · exact ht

theorem sorted_filter_eq_of_strict_time {tr s : List MemRec} (a : Nat)
    (hperm : List.Perm tr s)
    (htr : List.Pairwise (fun x y => x.time < y.time) tr)
    (hs : List.Pairwise addrTimeLt s) :
    filterAddr a s = filterAddr a tr := by
  have hpf : List.Perm (filterAddr a tr) (filterAddr a s) :=
    List.Perm.filter (fun r : MemRec => decide (r.addr = a)) hperm
  have htr_f : List.Pairwise (fun x y => x.time < y.time) (filterAddr a tr) :=
    List.Pairwise.filter _ htr
  have hs_f : List.Pairwise (fun x y => x.time < y.time) (filterAddr a s) := by
    refine pairwise_addrTime_to_time (a := a) (List.Pairwise.filter _ hs) ?_
    intro x hx
    exact of_decide_eq_true (List.mem_filter.mp hx).2
  exact (pairwise_time_eq_of_perm hpf htr_f hs_f).symm

theorem chron_iff_sorted_addr_chains (m : Nat → Nat) {tr s : List MemRec}
    (hperm : List.Perm tr s)
    (htr : List.Pairwise (fun x y => x.time < y.time) tr)
    (hs : List.Pairwise addrTimeLt s) :
    chronConsistent m tr ↔ ∀ a, addrChainConsistent (m a) (filterAddr a s) := by
  rw [chron_iff_all_addr_chains]
  constructor
  · intro h a
    rw [sorted_filter_eq_of_strict_time a hperm htr hs]
    exact h a
  · intro h a
    rw [← sorted_filter_eq_of_strict_time a hperm htr hs]
    exact h a

theorem readonly_preserved (m : Nat → Nat) (tr : List MemRec) (roEnd : Nat)
    (hcons : chronConsistent m tr)
    (hro : ∀ r ∈ tr, r.kind = .write → roEnd ≤ r.addr) :
    ∀ a, a < roEnd → finalMem m tr a = m a := by
  induction tr generalizing m with
  | nil =>
      intro a _
      rfl
  | cons r rs ih =>
      rcases hcons with ⟨hb, hread, hrest⟩
      intro a ha
      have hro_tail : ∀ r' ∈ rs, r'.kind = .write → roEnd ≤ r'.addr :=
        fun r' hr' => hro r' (List.mem_cons_of_mem r hr')
      have hstep := ih (memStep m r) hrest hro_tail a ha
      rw [finalMem, hstep]
      unfold memStep
      split
      · rename_i heq
        cases hkind : r.kind with
        | read =>
            have hba : r.before = r.after := hread hkind
            rw [← hba, hb, heq]
        | write =>
            have hge : roEnd ≤ r.addr := hro r List.mem_cons_self hkind
            omega
      · rfl

theorem first_access_tamper_rejected (m : Nat → Nat) (r : MemRec) (rs : List MemRec)
    (htamp : r.before ≠ m r.addr) :
    ¬ chronConsistent m (r :: rs) := by
  intro h
  exact htamp h.1

/-! ## 2. Witness Bijection, Exact Signed Sum, and Auxiliary-Bit Counterexamples -/

def signedSum {α : Type} (f : α → Int) : List α → Int
  | [] => 0
  | x :: xs => f x + signedSum f xs

theorem signedSum_append {α : Type} (f : α → Int) (l₁ l₂ : List α) :
    signedSum f (l₁ ++ l₂) = signedSum f l₁ + signedSum f l₂ := by
  induction l₁ with
  | nil => simp [signedSum]
  | cons x xs ih =>
      simp [signedSum, ih, Int.add_assoc]

theorem signedSum_perm {α : Type} (f : α → Int) {l₁ l₂ : List α} (h : List.Perm l₁ l₂) :
    signedSum f l₁ = signedSum f l₂ := by
  induction h with
  | nil => rfl
  | cons x _ ih => simp [signedSum, ih]
  | swap x y l =>
      simp [signedSum]
      omega
  | trans _ _ ih1 ih2 => exact ih1.trans ih2

theorem signedSum_map {α β : Type} (f : β → Int) (g : α → β) (l : List α) :
    signedSum f (l.map g) = signedSum (fun x => f (g x)) l := by
  induction l with
  | nil => rfl
  | cons x xs ih => simp [signedSum, ih]

theorem signedSum_bijection {W R : Type}
    (ws : List W) (rs : List R) (proj : W → R) (ext : R → W) (sgn : R → Int)
    (hinv : ∀ r, proj (ext r) = r)
    (hperm : List.Perm ws (rs.map ext)) :
    signedSum (fun w => sgn (proj w)) ws = signedSum sgn rs := by
  rw [signedSum_perm (fun w => sgn (proj w)) hperm, signedSum_map]
  have hcongr : ∀ l : List R, signedSum (fun r => sgn (proj (ext r))) l = signedSum sgn l := by
    intro l
    induction l with
    | nil => rfl
    | cons r t ih =>
        simp [signedSum, hinv]
  exact hcongr rs

def withUnconstrainedAux {α : Type} (ws : List α) : List (α × Bool) :=
  ws.flatMap (fun w => [(w, false), (w, true)])

theorem signedSum_unconstrained_aux_doubles {α : Type} (sgn : α → Int) (ws : List α) :
    signedSum (fun p : α × Bool => sgn p.1) (withUnconstrainedAux ws) = 2 * signedSum sgn ws := by
  induction ws with
  | nil => simp [withUnconstrainedAux, signedSum]
  | cons w t ih =>
      simp only [withUnconstrainedAux, List.flatMap_cons, List.cons_append, List.nil_append]
      change sgn w + (sgn w + signedSum (fun p : α × Bool => sgn p.1) (withUnconstrainedAux t)) =
             2 * (sgn w + signedSum sgn t)
      rw [ih]
      omega

theorem signedSum_pinned_aux_restores {α : Type} (sgn : α → Int) (ws : List α) :
    signedSum (fun p : α × Bool => sgn p.1)
      ((withUnconstrainedAux ws).filter (fun p => !p.2)) = signedSum sgn ws := by
  induction ws with
  | nil => simp [withUnconstrainedAux, signedSum]
  | cons w t ih =>
      simp only [withUnconstrainedAux, List.flatMap_cons, List.cons_append, List.nil_append,
        List.filter_cons, Bool.not_false, Bool.not_true]
      change sgn w + signedSum (fun p : α × Bool => sgn p.1)
          ((withUnconstrainedAux t).filter (fun p => !p.2)) = sgn w + signedSum sgn t
      rw [ih]

theorem signedSum_asymmetric_aux_breaks_cancel :
    signedSum id [(1 : Int), -1] = 0 ∧
    signedSum id [(1 : Int), 1, -1] = 1 := by
  decide

/-! ## 3. Read-Only Self-Initializer Copy Soundness & Substitution Rejection -/

def buildInitRows (code : List Nat) (offset : Nat := 0) : List (Nat × Nat) :=
  match code with
  | [] => []
  | v :: rest => (offset, v) :: buildInitRows rest (offset + 1)

def initRowsMatch (code : List Nat) (rows : List (Nat × Nat)) (offset : Nat := 0) : Bool :=
  match code, rows with
  | [], [] => true
  | v :: rest, (a, rv) :: rrest =>
      decide (a = offset) && decide (rv = v) && initRowsMatch rest rrest (offset + 1)
  | _, _ => false

theorem initRowsMatch_iff_eq (code : List Nat) (rows : List (Nat × Nat)) (offset : Nat) :
    initRowsMatch code rows offset = true ↔ rows = buildInitRows code offset := by
  induction code generalizing rows offset with
  | nil =>
      cases rows with
      | nil => simp [initRowsMatch, buildInitRows]
      | cons _ _ => simp [initRowsMatch, buildInitRows]
  | cons v rest ih =>
      cases rows with
      | nil => simp [initRowsMatch, buildInitRows]
      | cons p rrest =>
          rcases p with ⟨a, rv⟩
          simp only [initRowsMatch, buildInitRows, Bool.and_eq_true, decide_eq_true_eq,
            List.cons.injEq, Prod.mk.injEq]
          rw [ih rrest (offset + 1)]

theorem initRowsMatch_self_accepts (code : List Nat) :
    initRowsMatch code (buildInitRows code 0) 0 = true :=
  (initRowsMatch_iff_eq code (buildInitRows code 0) 0).mpr rfl

theorem initRowsMatch_substitution_rejects (pre suf : List Nat) (v v' : Nat) (hne : v' ≠ v) :
    initRowsMatch (pre ++ v :: suf)
      (buildInitRows pre 0 ++ (pre.length, v') :: buildInitRows suf (pre.length + 1)) 0 = false := by
  cases h : initRowsMatch (pre ++ v :: suf)
      (buildInitRows pre 0 ++ (pre.length, v') :: buildInitRows suf (pre.length + 1)) 0 with
  | false => rfl
  | true =>
      exfalso
      have heq := (initRowsMatch_iff_eq _ _ 0).mp h
      have hbuild : ∀ (l₁ l₂ : List Nat) (off : Nat),
          buildInitRows (l₁ ++ l₂) off = buildInitRows l₁ off ++ buildInitRows l₂ (off + l₁.length) := by
        intro l₁ l₂
        induction l₁ with
        | nil => intro off; simp [buildInitRows]
        | cons x xs ih =>
            intro off
            simp only [List.cons_append, buildInitRows, List.length_cons]
            rw [ih (off + 1)]
            have : off + 1 + xs.length = off + (xs.length + 1) := by omega
            rw [this]
      rw [hbuild pre (v :: suf) 0] at heq
      simp only [Nat.zero_add, buildInitRows, List.append_cancel_left_eq, List.cons.injEq,
        Prod.mk.injEq] at heq
      exact hne heq.1.2

/-! ## 4. Selector Identity Z = I + F with Preserved Descriptor Multiplicity & Two-Copy Messages -/

structure Descriptor where
  id     : Nat
  pinX   : Nat
  pinY   : Nat
  weight : Int
  deriving DecidableEq, Repr

def I_entry (x y : Nat) : Int :=
  if x = y then 1 else 0

def F_entry (ds : List Descriptor) (x y : Nat) : Int :=
  signedSum (fun d => if d.pinX = x ∧ d.pinY = y then d.weight else 0) ds

def Z_entry (ds : List Descriptor) (x y : Nat) : Int :=
  I_entry x y + F_entry ds x y

theorem selector_identity_exact (ds : List Descriptor) (x y : Nat) :
    Z_entry ds x y - F_entry ds x y = I_entry x y := by
  unfold Z_entry
  omega

theorem descriptor_multiplicity_additive (ds₁ ds₂ : List Descriptor) (x y : Nat) :
    F_entry (ds₁ ++ ds₂) x y = F_entry ds₁ x y + F_entry ds₂ x y := by
  unfold F_entry
  exact signedSum_append _ ds₁ ds₂

theorem repeated_descriptor_pair_preserved (id₁ id₂ x y : Nat) (w : Int) :
    F_entry [⟨id₁, x, y, w⟩, ⟨id₂, x, y, w⟩] x y = 2 * w := by
  simp [F_entry, signedSum]
  omega

def validTwoCopy (ell lam : Nat) (c₁ c₂ : List Bool) : Prop :=
  ell ≤ lam ∧ c₁.length = lam ∧ c₂.length = lam ∧
  (∀ i, i < ell → c₁[i]? = c₂[i]?) ∧
  (∀ i, ell ≤ i → i < lam → c₁[i]? = some false ∧ c₂[i]? = some false)

theorem two_copy_message_unique {ell lam : Nat} {c₁ c₂ : List Bool}
    (h : validTwoCopy ell lam c₁ c₂) : c₁ = c₂ := by
  rcases h with ⟨_, hlen1, hlen2, hpre, hpad⟩
  apply List.ext_getElem (hlen1.trans hlen2.symm)
  intro i hi1 hi2
  have hget : c₁[i]? = c₂[i]? := by
    by_cases hlt : i < ell
    · exact hpre i hlt
    · have hge : ell ≤ i := Nat.le_of_not_lt hlt
      have hlam : i < lam := hlen1 ▸ hi1
      rcases hpad i hge hlam with ⟨h1, h2⟩
      exact h1.trans h2.symm
  rw [List.getElem?_eq_getElem hi1, List.getElem?_eq_getElem hi2] at hget
  exact Option.some.inj hget

/-! ## 5. Two-Error Combination Algebra & Elementary Conditional Diagonal Contradiction -/

private theorem int_pow_dvd_pow (k : Int) {m n : Nat} (h : m ≤ n) : k ^ m ∣ k ^ n := by
  refine ⟨k ^ (n - m), ?_⟩
  rw [← Int.pow_add, Nat.add_sub_of_le h]

theorem two_error_combine_exact
    (Z Zhat F I C G₁ G₂ L₁ L₂ : Int) (q₁ q₂ e₁ e₂ : Nat)
    (hZ : Z = I + F)
    (hacc : Z - Zhat = C + G₁ + L₁)
    (hcmp : F - Zhat = G₂ + L₂)
    (hg₁ : ((2 : Int) ^ q₁) ∣ G₁)
    (hg₂ : ((2 : Int) ^ q₂) ∣ G₂)
    (hl₁ : L₁.natAbs ≤ e₁)
    (hl₂ : L₂.natAbs ≤ e₂) :
    I - C = (G₁ - G₂) + (L₁ - L₂) ∧
    ((2 : Int) ^ (Nat.min q₁ q₂)) ∣ (G₁ - G₂) ∧
    (L₁ - L₂).natAbs ≤ e₁ + e₂ := by
  refine ⟨?_, ?_, ?_⟩
  · omega
  · have hd₁ : ((2 : Int) ^ (Nat.min q₁ q₂)) ∣ ((2 : Int) ^ q₁) :=
      int_pow_dvd_pow 2 (Nat.min_le_left q₁ q₂)
    have hd₂ : ((2 : Int) ^ (Nat.min q₁ q₂)) ∣ ((2 : Int) ^ q₂) :=
      int_pow_dvd_pow 2 (Nat.min_le_right q₁ q₂)
    exact Int.dvd_sub (Int.dvd_trans hd₁ hg₁) (Int.dvd_trans hd₂ hg₂)
  · omega

theorem low_first_divisibility_survival (g : Int) (cH b z : Nat)
    (hdvd : ((2 : Int) ^ cH) ∣ g) (hge : z + b ≤ cH) :
    ((2 : Int) ^ (z + b)) ∣ g :=
  Int.dvd_trans (int_pow_dvd_pow 2 hge) hdvd

theorem elementary_diagonal_contradiction
    (E scale P_k_C loss gap : Int)
    (hlower : 2 * E * scale - loss ≤ P_k_C)
    (hupper : P_k_C ≤ 2 * E * scale - gap)
    (hmargin : loss < gap) : False := by
  omega

theorem explicit_section15_numeric_margin
    (P_k_C : Int)
    (hlower : 2 * (65536 : Int) * 200 - 4 * (1 + 4 * 16) * 200 ≤ P_k_C)
    (hupper : P_k_C ≤ 2 * (65536 : Int) * 200 - 65536) : False := by
  exact elementary_diagonal_contradiction 65536 200 P_k_C (4 * (1 + 4 * 16) * 200) 65536
    hlower hupper (by decide)

theorem multiplicity_two_escapes_isolation :
    ∃ (I F Zhat Z C : Int),
      I = 1 ∧
      Z = I + 2 * F ∧
      Z - Zhat = C ∧
      F = Zhat ∧
      C = 0 ∧
      C ≠ I := by
  refine ⟨1, -1, -1, -1, 0, rfl, by decide, by decide, rfl, rfl, by decide⟩

end ArithRamDiagonal

open ArithRamDiagonal
#print axioms ArithRamDiagonal.chron_implies_addrChain
#print axioms ArithRamDiagonal.addrChains_imply_chron
#print axioms ArithRamDiagonal.chron_iff_all_addr_chains
#print axioms ArithRamDiagonal.sorted_filter_eq_of_strict_time
#print axioms ArithRamDiagonal.chron_iff_sorted_addr_chains
#print axioms ArithRamDiagonal.readonly_preserved
#print axioms ArithRamDiagonal.first_access_tamper_rejected
#print axioms ArithRamDiagonal.signedSum_append
#print axioms ArithRamDiagonal.signedSum_perm
#print axioms ArithRamDiagonal.signedSum_map
#print axioms ArithRamDiagonal.signedSum_bijection
#print axioms ArithRamDiagonal.signedSum_unconstrained_aux_doubles
#print axioms ArithRamDiagonal.signedSum_pinned_aux_restores
#print axioms ArithRamDiagonal.signedSum_asymmetric_aux_breaks_cancel
#print axioms ArithRamDiagonal.initRowsMatch_iff_eq
#print axioms ArithRamDiagonal.initRowsMatch_self_accepts
#print axioms ArithRamDiagonal.initRowsMatch_substitution_rejects
#print axioms ArithRamDiagonal.selector_identity_exact
#print axioms ArithRamDiagonal.descriptor_multiplicity_additive
#print axioms ArithRamDiagonal.repeated_descriptor_pair_preserved
#print axioms ArithRamDiagonal.two_copy_message_unique
#print axioms ArithRamDiagonal.two_error_combine_exact
#print axioms ArithRamDiagonal.low_first_divisibility_survival
#print axioms ArithRamDiagonal.elementary_diagonal_contradiction
#print axioms ArithRamDiagonal.explicit_section15_numeric_margin
#print axioms ArithRamDiagonal.multiplicity_two_escapes_isolation
