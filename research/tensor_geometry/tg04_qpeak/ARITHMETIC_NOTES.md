# Explicit arithmetic substrate

`arithmetic.py` emits only X, CX and CCX gates. Its field-operation interface is

\[
|a,b,t,0^s\rangle\longmapsto
|a,b,t\mathbin{\oplus}f(a,b),0^s\rangle.
\]

The target accepts an arbitrary n-bit value. Operands are canonical field
residues. Every emitted circuit is a permutation on its entire binary space;
the arithmetic promise specifies its clean-workspace, canonical-input domain.
The operation list covers modular addition, subtraction, multiplication,
square, public-constant scaling, constant offset, negation and copy.

## Construction

The ripple adder uses the majority/unmajority construction of Cuccaro et al.,
[A new quantum ripple-carry addition circuit](https://arxiv.org/abs/quant-ph/0410184).
It preserves the addend, updates the accumulator modulo a power of two, and
returns its single carry wire to zero. An optional output receives the carry
by XOR. Adding an external control decomposes every three-control X with one
clean scratch bit and three CCX gates.

Multiplication forms a full 2n-bit schoolbook product through controlled
shifted additions. The controlled bits belong to a separate multiplicand
register. A square copies its input into a separate clean n-bit register,
which prevents a control from overlapping temporary addend updates.

A restoring reduction scans constants `p << k` from largest to smallest.
Each comparison uses the overflow of addition by `2**w - (p << k)`. The
comparison's quotient bit controls subtraction. Quotient decisions stay live
until the reduced value is copied by XOR into the output, after which the
complete reduction and multiplication run backwards. All temporary bits then
return to zero. This makes the whole XOR oracle involutive.

Public-constant scaling uses the set bits of the public constant to select
uncontrolled shifted additions. For reduced constant c, the product register
uses `w=max(n,bit_length((p-1)*c))` bits, which contains every valid product.
The cases c=0, c=1 and c=p-1 use the identity, copy and negation circuits,
respectively. Constant offset computes `a+c` in n+1 bits and reduces it.
Their preprocessing requires no curve table,
point enumeration, secret scalar or discrete-log solution.

## Complete workspace

Here n is the field modulus bit length. The figures count every allocated
clean arithmetic bit beyond the input registers and output register.

| Oracle | Inputs | Output | Clean scratch |
|---|---:|---:|---:|
| add, sub | 2n | n | 2n+6 |
| neg | n | n | 2n+6 |
| mul | 2n | n | 5n+3 |
| square | n | n | 6n+3 |
| scale, 2 <= c <= p-2 | n | n | 3w-n+3 |
| scale, c=0 or c=1 | n | n | 0 |
| scale, c=p-1 | n | n | 2n+6 |
| offset, c != 0 | n | n | 2n+6 |
| offset, c=0 | n | n | 0 |
| copy | n | n | 0 |

For the multiplier, scratch consists of the 2n-bit product, a 2n-bit constant
register, n+1 quotient decisions, one carry and one control-decomposition bit.
The zero constant register also supplies distinct padding wires while the
schoolbook product is formed. Square adds the copied input. Multiplication
and reduction use O(n²) native gates with polynomial public preprocessing.

These are conservative implemented circuits. Their full product and quotient
history remain live until cleanup. A more economical modular multiplier can
replace this substrate after its own gate-level verification. Resource reports
name this implementation so improvements in DAG scheduling can be compared
under a fixed arithmetic contract.

`resources()` counts every emitted gate and computes an ASAP dependency depth
for the given order. It assumes all-to-all logical gate support. Native
connectivity routing and fault-tolerant gate factories require separate costs.

## Scheduler interface

`compile_oracle(operation, p, constant=None)` returns the gate list and ordered
input, target and scratch wire indices. `remap_oracle` attaches it to allocated
external wires and rejects overlapping input/target/scratch registers. Use the
unary `square` operation for aliased multiplication. A scheduler can reserve
one shared scratch pool of the maximum required width, provided each macro
returns that pool clean before another macro starts.

The XOR contract allows the same macro to erase an intermediate value when
its operands are available. Its output can be nonzero at entry, so reversible
pebbling schedules can compute and uncompute nodes without a hidden clearing
operation.

## Verification contract

The test suite exhausts small ripple-adder inputs and controlled additions,
then compares native-gate execution with Python integer arithmetic on every
canonical operand for p=3,5,7,11. Wider primes through p=251 use fixed seeded
samples and boundary values. Each check verifies preserved inputs, the XOR
target, and every scratch bit. Tests also cover arbitrary initial targets,
square alias handling, public scaling constants and wire remapping with
spectator bits. This is classical simulation of exact reversible basis
permutations, sufficient to identify the resulting unitary on those basis
states and their linear span.

`apply_gates_batch` performs exact bit-sliced basis replay. Each Python integer
stores one wire's values over all supplied assignments. Gate application uses
integer Boolean operations, which permits a complete small oracle to be
checked over many input assignments while retaining every allocated scratch
wire in the comparison. Its results are checked against scalar replay.
