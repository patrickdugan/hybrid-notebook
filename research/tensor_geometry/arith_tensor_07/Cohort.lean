import Clock
import Crossing
import Histories

set_option autoImplicit false
noncomputable section
open Finset
namespace AT07

structure Survivor where
  n : ℕ
  reads : Reads n
  window : Window reads
  separate : Bool
  many : separate = false →
    2 ≤ window.rounds ∧ 2 ≤ window.messages ∧ ∃ L : Late reads, L.i = window.last

def Survivor.slot (x : Survivor) := buildSlot x.window x.separate
def Survivor.early (x : Survivor) : ℝ :=
  if x.reads.atTick x.window.last < 6 then 1 else 0
def Survivor.untouched (x : Survivor) : ℝ :=
  if x.window.operation then 0 else 1

/-- Stop the early waiting debit at tick 8 even if the last report is later.
    Hence no elapsed tick is reused to pay for a private Bob decision. -/
def Survivor.bill (x : Survivor) : ℝ :=
  if x.reads.atTick x.window.last < 6 then
    55 + 4*(x.n:ℝ) + 3*(x.window.bits:ℝ) + 13*(1-x.untouched)
  else localBill x.slot

theorem feedback (observe launch finish : ℕ) (after : 8 ≤ observe)
    (result : observe+2 ≤ launch) (delivered : launch+3 ≤ finish) :
    13+11 ≤ 5+2+4+3+2*(finish-8) := by omega

theorem survivalBill (x : Survivor) :
    107 - 32/2^x.n - 24/2^x.window.bits - 13*x.untouched ≤
      x.bill + 11*x.early := by
  have h := windowDebit x.window x.separate x.many
  change debit x.slot ≤ localBill x.slot + _ at h
  have want : x.slot.wanted = 13 - 13*x.untouched := by
    simp only [Survivor.untouched, Survivor.slot,buildSlot]
    split <;> norm_num
  rw [debit, want] at h
  change 94 - 32/2^x.n - 24/2^x.window.bits + _ ≤ _ at h
  unfold Survivor.early Survivor.bill
  split
  · have t := discount x.slot
    rw [debit, want] at t
    change 94 - 32/2^x.n - 24/2^x.window.bits + _ ≤
      66+4*(x.n:ℝ)+3*(x.window.bits:ℝ)+_ at t
    linarith only [t]
  · rename_i he
    rw [ite_eq_right he] at h
    linarith only [h]

variable {ι : Type} [Fintype ι]

def wt (p f : ι → ℝ) := ∑ i, p i * f i

theorem sumBills (x : ι → Survivor) (p : ι → ℝ) (pos : ∀ i, 0 ≤ p i) :
    107*(∑ i,p i) - 32*(∑ i,p i/2^(x i).n) - 24*(∑ i,p i/2^(x i).window.bits)
      - 13*wt p (fun i => (x i).untouched) ≤
    wt p (fun i => (x i).bill) + 11*wt p (fun i => (x i).early) := by
  unfold wt
  simp only [Finset.mul_sum, ← Finset.sum_sub_distrib, ← Finset.sum_add_distrib]
  apply sum_le_sum
  intro i _
  have h := mul_le_mul_of_nonneg_left (survivalBill (x i)) (pos i)
  simp only [div_eq_mul_inv] at h ⊢
  linarith only [h]

/-- The strong-region debit. Cost is net of prepayment and one flight.
    Missing histories may cost the entire 88+24 allowance. -/
theorem survivorDebit (x : ι → Survivor) (p : ι → ℝ) (pos : ∀ i, 0 ≤ p i)
    (mass D cost missed poor early funded z : ℝ) (tree : Refinement z)
    (hm : 0 ≤ mass) (hd : 0 ≤ D)
    (all : (∑ i, p i)+missed = mass)
    (hr : (∑ i,p i/2^(x i).n) ≤ 17/100*mass+1000/7*D)
    (hb : (∑ i,p i/2^(x i).window.bits) ≤ 17/100*mass+1000/7*D)
    (hj : wt p (fun i => (x i).untouched) ≤ 17/100*mass+1000/7*D)
    (hf : 6/100*missed ≤ D)
    (hp : 5/100*poor ≥ 64/1000*(poor-D/(6/100))-8*D)
    (hz : 6/100*z ≤ D) (ht : 64/1000*early-8*D ≤ tree.weight)
    (short : wt p (fun i => (x i).early) ≤ poor+early+funded)
    (fund : wt p (fun i => (x i).bill) + 11*funded - 112*missed ≤ 100000*cost) :
    95*mass ≤ 100000*(cost+D) := by
  refine AT06.privateDebit mass D cost _ _ _ missed poor early z hm hd hr hb hj hf hp hz ?_ ?_
  · linarith only [ht, firstHitBound _ _ (crossedTree tree)]
  · linarith only [sumBills x p pos, all, short, fund]

/-- A per-tape allowance can be obtained from grouped terminal columns
    without a separate full defect allowance for each history. -/
theorem groupedAllowance {j : Type} [Fintype j]
    (q m d : j → ℝ) (M D : ℝ)
    (hm : ∀ i, 0 ≤ m i) (hq : ∀ i, 0 ≤ q i) (hd : ∀ i, 0 ≤ d i)
    (near : ∀ i, d i < 7/1000*q i → (156/100:ℝ)^4*(q i)^2 ≤ m i*q i)
    (budget : ∑ i, m i ≤ M) (loss : ∑ i, d i ≤ D) :
    ∑ i, q i ≤ 17/100*M+1000/7*D :=
  AT06.tapeBound q m d M D
    (fun i => AT06.pureCap _ _ _ (hm i) (hq i) (hd i) (near i)) budget loss

end AT07

#print axioms AT07.feedback
#print axioms AT07.survivalBill
#print axioms AT07.sumBills
#print axioms AT07.survivorDebit
#print axioms AT07.groupedAllowance
