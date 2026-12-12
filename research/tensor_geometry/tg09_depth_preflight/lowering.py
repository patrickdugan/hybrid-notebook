"""An exact seven-T Toffoli with no ancillas and T-depth three.

The parity network was derived independently from the identity

  4abc = a+b+c-(a^b)-(a^c)-(b^c)+(a^b^c).

It has seven CX gates, compared with six in the frozen TGB-08 lowering.
Amy et al. established ancilla-free T-depth-three Toffoli circuits:
https://arxiv.org/abs/1206.0758 .  We use that resource target; the gate
sequence below is certified directly rather than identified with their
published diagram.
"""


def toffoli3(a, b, t):
    """Return a globally exact CCX on the three supplied physical wires."""
    if len({a, b, t}) != 3:
        raise ValueError("Toffoli ports must be distinct")
    return (
        ("H", t),
        ("CX", a, b),
        ("CX", b, t),
        ("T", t),
        ("Tdg", b),
        ("T", a),
        ("CX", b, t),
        ("CX", t, a),
        ("CX", a, b),
        ("Tdg", b),
        ("T", t),
        ("CX", t, b),
        ("T", b),
        ("Tdg", a),
        ("CX", t, a),
        ("H", t),
    )


def lower3(gates):
    """Replace each native CCX; retain every other instruction verbatim."""
    for gate in gates:
        if gate[0] == "CCX":
            yield from toffoli3(*gate[1:])
        else:
            yield gate


def phase_certificate():
    """Prove the intervening CCZ exactly with integer parity arithmetic.

    The mask bits denote the original a, b, t, in that order.  Phases
    are integers in units of pi/4, reduced modulo eight.  This certificate
    checks the whole computational basis, including its absolute phase.
    H on the target at both ends then yields CCX by an exact basis change.
    """
    rows = [1, 2, 4]
    terms = []
    sequence = toffoli3(0, 1, 2)
    if sequence[0] != ("H", 2) or sequence[-1] != ("H", 2):
        raise AssertionError("Missing target basis changes")
    for op, *wires in sequence[1:-1]:
        if op == "CX":
            source, target = wires
            rows[target] ^= rows[source]
        elif op in ("T", "Tdg"):
            terms.append((rows[wires[0]], 1 if op == "T" else -1))
        else:
            raise AssertionError("Unexpected parity-network instruction")
    if rows != [1, 2, 4]:
        raise AssertionError("Parity network does not restore its inputs")
    phases = [sum(coefficient * ((mask & value).bit_count() & 1)
                  for mask, coefficient in terms) % 8 for value in range(8)]
    target = [4 if value == 7 else 0 for value in range(8)]
    if phases != target:
        raise AssertionError("Phase polynomial differs from exact CCZ")
    return {"units": "pi/4 modulo 8", "initial_parities": [1, 2, 4],
            "final_parities": rows,
            "terms": [{"mask": mask, "coefficient": coefficient}
                      for mask, coefficient in terms],
            "basis_phases": phases, "target_phases": target,
            "clean_ancillas": 0, "exact": True}
