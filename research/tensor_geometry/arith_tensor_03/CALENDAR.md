# Pricing a supplied channel with TGB

The deliverable is the identity channel from Alice's three supplied
qubits to Bob, including preservation of every external reference.
There is no final measurement on the delivery path. Every correction
is applied before release. The reference test below is a separate
destructive run. No postselection or retry is used.

## Compiler interface

[channel.py](channel.py) unpacks the seven pinned files of the
[AT-02 compiler fixture](https://github.com/patrickdugan/hybrid-notebook/blob/edd6df9a5232a8b2b6c596ce891ef6bf93b99fc1/research/tensor_geometry/arith_tensor_02/compiler_inputs.zip)
in a temporary directory after checking its digest. It executes
[the TGB-18 solver](https://github.com/patrickdugan/hybrid-notebook/blob/856b4ac025d2f9e7bf0f3c12f62e448435dad495/research/tensor_geometry/tg18_physical_cost_geometry/pareto.py)
on the short instance. Its output must equal the pinned labels.
The Gaussian-integer evaluator of TGB-17 checks the complete first
column at $|00\rangle$. It is exactly $(|00\rangle+|11\rangle)/\sqrt2$.
Thus this fixture can supply a Bell state. Its input is fresh zeros,
never the user's arbitrary data.

Keep the TGB coordinates gates, CX, live qubit-ticks, latency and
distance. Append entry energy, integrated flight energy, classical
bits, measurements, Bell pairs and external hub orders. Counts are
reserved gate slots, including two one-tick conditional corrections
even when a Pauli is identity. Measurements are counted separately.
The additive comparison uses the original Pareto insertion,
dominance and scalar-product routines on the expanded vectors.
The finite controller has one stage per digit. Every option delivers
that digit, ends at the same barrier and leaves no unused resource.
Positive prices make stagewise dominance safe. The independent
event sweep enumerates every sequence and explicitly sums occupancy
at each tick. It checks each expanded vector, all final Pareto
labels and all scalar minima, including the separate test path.

## Delivery model

There are three disjoint logical data slots. Their serial service
order is fixed. Input weights for pricing are the product of
$(4,1)/5$, $(2,1)/3$ and $(1,1)/2$. The channel identities hold
for general quantum inputs. A different input can change forward
energy. Slot-to-port assignments are fixed. Each digit chooses one
service and one route, either distance 3 and delay 3 or distance 4
and delay 2. With a fixed gap, a flying register retains its
entry excitation throughout the flight. No shortcut, extra shared
state, coherent timing channel, overlapping services or hidden
gate between sites is available.

| Service | Quantum traffic | Charge |
|---|---|---|
| F, direct | One forward digit | Its excited population times gap 4, 2 or 10 by digit |
| R, teleport | Bob prepares a Bell pair and sends one half to Alice | Half the reverse gap 16, 16 or 1 |
| H, external Bell service | A hub prepares a pair and sends one half to each site on disjoint links | Two simultaneous unit-gap flights at mean $1/2$ each, plus a hub order |

Each flight pays its own distance, entry and integrated energy.
Every R or H service consumes its pair, performs a complete Bell
measurement and sends two classical correction bits to Bob. These
are the only communication resources on a teleported digit.
The service multiplier is an incremental operation fee, in addition
to the priced internals. Set it to zero for a pure construction ledger.

Direct delivery takes the flight delay $d$ and charges three live
slots throughout. The Bell fixture uses a setup tick, two initialization
ticks, H and two CX layers of durations 1, 3 and 3. The first wire
can enter one tick later. Drop the original two-tick readout and
one-tick reset to preserve both outputs. This subtracts three
ticks and four live qubit-ticks from the TGB row. The resulting
Bell supply takes $10+d$ ticks with extra occupancy $13+2d$.
For H the two equal-duration flights run in parallel immediately
after the gates. Duration is the same as R and distance doubles.

Next reserve CX for three ticks, H for one, readout for two,
reset for one, classical delivery for three, and two correction
slots. At the start of this phase the output takes the data slot
and the input and Alice's Bell half occupy two extra wires for
six ticks up to the end of readout. Reset time is charged but the
reset wire is no longer coherent. Thus this stage takes 12 ticks
and 12 extra qubit-ticks above the common three live slots.
The data-slot ledger includes the moving wire once. Integrated
energy is priced separately. These are synthetic calendar units.

## Trusted test and results

For a separate test, prepare three reference pairs with the stated
weights. Initialization takes three ticks including setup, then
parallel ideal single-qubit rotations and parallel CX take four.
Keep the references inaccessible throughout delivery. After handoff
return all three outputs in parallel on dedicated unit-gap links
of distance and delay 3. Invert the four-tick preparation, measure
six wires for two ticks, reset for one tick and send a one-bit result
in three ticks. Acceptance requires all six zeros. Inverting the
actual preparation projects onto the desired purification, so the
test probability is the all-run entanglement fidelity. This extra
network is outside the sender's control. It consumes the output.
No joint nonlocal projector is priced as a local gate.

If delivery latency is $T$, the extra test charges are 20 ticks,
$24+3T+54$ live qubit-ticks, 12 gates including six CX, six
measurements, nine distance units, one classical bit, entry $31/30$
and flight energy-time $31/10$ for the identity output.
These external returns cannot supply free entanglement to the
delivery protocol.

At distance 3 on every route, the delivery ledger is

| Path | Gates / CX | Live | Ticks | Distance | Entry | Flight energy-time | Bits | Pairs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| FFF | 0 / 0 | 27 | 9 | 9 | 97/15 | 97/5 | 0 | 0 |
| FFR | 7 / 3 | 124 | 31 | 9 | 59/30 | 59/10 | 2 | 1 |
| RRR | 21 / 9 | 318 | 75 | 9 | 33/2 | 99/2 | 6 | 3 |
| HHH | 21 / 9 | 318 | 75 | 18 | 3 | 9 | 6 | 3 |

FFR attains the independent [three-port spectral converse](NETWORK.md)
on its selected portfolio. FFF is faster. The matched direct
entry price here is for the fixed digit mapping. Reassigning input
labels jointly could change it. RRR and HHH are dominated in this
example. Both flights of each hub pair are explicitly
counted even if hub ordering is cheap.

Of 216 schedules, ten distinct delivery vectors survive. The
calendar rates select FFF with route distances $(3,3,4)$ at
score $1963/15$. Adding the trusted test changes its preferred
distances to $(4,4,4)$. The spectral rates select FFR on three
fast links at $7016/15$. Raising the distance price selects FFR
on the three shorter links under the distance tariff.
[CHANNEL.json](CHANNEL.json) records exact rates and winners.
The minima apply only to this finite channel contract.
