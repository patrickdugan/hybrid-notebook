"""Offline IBM basis, connectivity, duration and logical equivalence checks."""
from functools import lru_cache
from qiskit import QuantumCircuit, transpile
from qiskit_ibm_runtime.fake_provider import FakeFez
from models import aer_vector, aligned_error
from geometry import line_cost

SEED = 731


@lru_cache(maxsize=1)
def target():
    return FakeFez()


def native(c, basis=None):
    qc = c.circuit(route=True, basis=basis)
    isa = transpile(qc, backend=target(), initial_layout=list(range(c.n)),
                    routing_method="none", optimization_level=0, seed_transpiler=SEED)
    return isa


def compact(isa, n):
    # Remove idle wires without permitting a hidden permutation.
    small = QuantumCircuit(n)
    reads = []
    for instr in isa.data:
        indices = [isa.find_bit(x).index for x in instr.qubits]
        gate = instr.operation.name
        if gate == "barrier":
            continue
        if max(indices) >= n or (len(indices) == 2 and abs(indices[0]-indices[1]) != 1):
            raise ValueError("Layout mismatch")
        if not target().target.instruction_supported(gate, tuple(indices)):
            raise ValueError("Non-ISA gate")
        if gate == "measure":
            reads.append((indices[0], isa.find_bit(instr.clbits[0]).index))
        else:
            if reads:
                raise ValueError("Gate after measurement")
            small.append(instr.operation, indices)
    if reads:
        if sorted(reads) != [(i, i) for i in range(n)]:
            raise ValueError("Invalid readout wiring")
        small.measure_all()
    return small


def metrics(isa):
    return {"cz": int(isa.count_ops().get("cz", 0)),
            "cz_depth": isa.depth(lambda item: item.operation.name == "cz"),
            "isa_depth": isa.depth(),
            "target_us": round(isa.estimate_duration(target().target, unit="s")*1e6, 6)}


def benchmark(c, reference, simulator):
    isa = native(c)
    result = metrics(isa)
    pred, layers = line_cost(c)
    if (pred, layers) != (result["cz"], result["cz_depth"]):
        raise ArithmeticError("Unexpected native decomposition")
    err = aligned_error(reference, aer_vector(compact(isa, c.n), simulator))
    if not err <= 1e-10:
        raise ArithmeticError("Incorrect compiled unitary action on |0>")
    return {"pred_cz": pred, "pred_cz_depth": layers, "isa_l2": err, **result}
