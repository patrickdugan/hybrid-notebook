"""HYBRID-SCALING-01: exact resource recurrences for the existing compiler.

Native gates and basis replay validate the formulas on small instances.  Large
rows compose exact field counts through the existing allocator and polynomial
Bennett schedule; they do not instantiate a large quantum state or a complete
fault-tolerant Shor circuit.  All execution is on CPU.
"""
from __future__ import annotations

import argparse
from collections import Counter
from functools import lru_cache
import json
from pathlib import Path
import random
import sys
import time
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "tensor_geometry" / "tg04_qpeak"
sys.path.insert(0, str(SOURCE))
from arithmetic import compile_oracle, apply_gates_batch, read_register
from circuit import Circuit
from scheduler import PathProblem, polynomial_schedule, bennett_path
from readout_checkpoint import (checkpoint_phase, checkpoint_readout_statistics,
                                bridge_call_count, exponent_chain,
                                bridge_operation_counts)
from rcb_reversible import rcb_step
from projective_phase import CURVES, Curve

SOURCE_COMMIT = "ec2013c1d8e8026cc686412d3e676856b0e8e820"
SECP256K1 = Curve(
    0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2F,
    0, 7,
    (0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798,
     0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8),
    0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141,
)


@lru_cache(maxsize=4096)
def field_profile(operation: str, p: int, constant: int | None = None) -> dict:
    """Exact counts derived from compile_oracle's source loops.

    A width-w ripple has (CCX,CX)=(2w,4w), plus one CX for
    carry-out. A controlled ripple has 10w CCX. Each restoring
    division iteration therefore has 14w CCX and (8w+1) CX.
    Compute/copy/uncompute doubles every compute-stage gate.
    """
    if p < 3 or p % 2 == 0:
        raise ValueError("Odd modulus at least three required")
    if operation not in {"add", "sub", "mul", "square", "scale", "offset", "neg", "copy"}:
        raise ValueError(operation)
    n = p.bit_length()
    arity = 2 if operation in {"add", "sub", "mul"} else 1
    kernel = operation
    if operation in {"scale", "offset"}:
        if constant is None:
            raise ValueError("Public constant required")
        constant %= p
    if operation == "scale":
        kernel = {0: "zero", 1: "copy", p - 1: "neg"}.get(constant, "scale")
    elif operation == "offset" and constant == 0:
        kernel = "copy"
    if kernel in {"zero", "copy"}:
        gates = {"X": 0, "CX": n if kernel == "copy" else 0, "CCX": 0}
        return {"operation": operation, "modulus": p, "field_bits": n,
                "constant": constant, "input_qubits": arity*n,
                "target_qubits": n, "scratch_qubits": 0,
                "total_qubits": (arity+1)*n, "gates": gates,
                "gate_count": sum(gates.values())}
    width = 2*n if kernel in {"mul", "square"} else n+1
    if kernel == "scale":
        width = max(n, ((p-1)*constant).bit_length())
    quotient = width - n + 1
    scratch = 3*width-n+3 + (n if operation == "square" else 0)
    forward = Counter({"X": 0, "CX": n if operation == "square" else 0, "CCX": 0})
    if kernel in {"mul", "square"}:
        forward["CCX"] += 10*width*n
    elif kernel == "scale":
        forward["CCX"] += 2*width*constant.bit_count()
        forward["CX"] += 4*width*constant.bit_count()
    elif kernel == "add":
        forward.update({"CCX": 2*width, "CX": n+4*width})
    elif kernel == "sub":
        forward.update({"CCX": 4*width, "CX": n+8*width, "X": 2*p.bit_count()})
    elif kernel == "neg":
        forward.update({"CCX": 2*width, "CX": 4*width, "X": p.bit_count()})
    elif kernel == "offset":
        forward.update({"CCX": 2*width, "CX": n+4*width, "X": 2*constant.bit_count()})
    mask = (1 << width) - 1
    forward["X"] += 2*sum(((-(p << k)) & mask).bit_count() for k in range(quotient))
    forward["CCX"] += 14*width*quotient
    forward["CX"] += (8*width+1)*quotient
    gates = {name: 2*forward[name] + (n if name == "CX" else 0)
             for name in ("X", "CX", "CCX")}
    return {"operation": operation, "modulus": p, "field_bits": n,
            "constant": constant, "input_qubits": arity*n,
            "target_qubits": n, "scratch_qubits": scratch,
            "total_qubits": (arity+1)*n+scratch, "gates": gates,
            "gate_count": sum(gates.values())}


class AnalyticCircuit(Circuit):
    """Same allocator/macros, replacing field gate materialization by counts.

    This is resource composition only. Value semantics are checked separately
    against emitted native gates on the declared finite fixture inputs.
    """
    def oracle(self, operation, p, inputs, target, constant=None):
        profile = field_profile(operation, p, constant)
        n = p.bit_length()
        arity = 2 if operation in {"add", "sub", "mul"} else 1
        if len(inputs) != arity or len(target) != n or any(len(reg) != n for reg in inputs):
            raise ValueError("Register widths differ")
        wires = [w for reg in inputs for w in reg] + list(target)
        if len(wires) != len(set(wires)) or any(w not in self.live for w in wires):
            raise ValueError("Inputs and target must be disjoint and allocated")
        scratch = self.allocate(profile["scratch_qubits"], "field arithmetic scratch")
        self.gates.update({k: v for k, v in profile["gates"].items() if v})
        self.free(scratch)


def point_profile(curve, public_point, coordinates=("X", "Y", "Z"), native=False):
    circuit = Circuit() if native else AnalyticCircuit()
    n = curve.p.bit_length()
    source = tuple(circuit.allocate(n, "source point") for _ in range(3))
    control = circuit.allocate(1, "scalar control")
    target = tuple(circuit.allocate(n, "target point") for _ in coordinates)
    rcb_step(circuit, curve, public_point, source, control, target, coordinates=coordinates)
    fixed = (3+len(coordinates))*n+1
    if len(circuit.live) != fixed:
        raise AssertionError("Point profile retained scratch")
    return {"peak_qubits": circuit.peak, "extra_qubits": circuit.peak-fixed,
            "gates": dict(circuit.gates)}


def readout_profile(curve, native=False):
    if not native:
        # Allocation and gate recurrences avoid expanding the same bridge
        # subcalls. The original profile below checks the recurrence on the
        # four small source fixtures.
        n = curve.p.bit_length()
        steps = exponent_chain((curve.p-1)//2)
        if curve.p <= 3 or curve.p % 4 != 3:
            raise ValueError("Phase requires p>3 and p=3 mod4")
        calls = bridge_operation_counts(steps)
        counts = Counter()
        for operation, count in calls.items():
            counts.update({gate:2*count*number for gate,number in field_profile(operation,curve.p)["gates"].items() if number})
        counts.update({gate:2*number for gate,number in field_profile("mul",curve.p)["gates"].items() if number})
        counts["Z"] += 1
        def peak(first, length, depth=0):
            if length == 1:
                return depth*n+field_profile(steps[first],curve.p)["scratch_qubits"]
            left=length//2
            return max(peak(first,left,depth+1),peak(first+left,length-left,depth+1))
        # Y,Z,product,endpoint remain live at each Euler leaf.
        total_peak = max(3*n+field_profile("mul",curve.p)["scratch_qubits"],
                         4*n+peak(0,len(steps)))
        return {"peak_qubits":total_peak,"extra_qubits":total_peak-2*n,
                "gates":dict(counts)}
    circuit = Circuit() if native else AnalyticCircuit()
    n = curve.p.bit_length()
    point = ((), circuit.allocate(n, "Y"), circuit.allocate(n, "Z"))
    checkpoint_phase(circuit, curve, point, "legendre_product")
    if len(circuit.live) != 2*n:
        raise AssertionError("Phase profile retained scratch")
    return {"peak_qubits": circuit.peak, "extra_qubits": circuit.peak-2*n,
            "gates": dict(circuit.gates)}


def phase_resource_row(curve, scalar_bits=None, fixture_kind="synthetic resource schedule"):
    """Compose every point toggle and both Euler halves at the real allocator.

    Point constants affect Clifford selections only. CCX costs and peak
    allocations depend on p,a,b and whether the last output is partial.
    """
    n = curve.p.bit_length()
    ns = scalar_bits if scalar_bits is not None else (curve.q-1).bit_length()
    steps = 2*ns
    full = point_profile(curve, curve.generator)
    final = point_profile(curve, curve.generator, ("Y", "Z"))
    readout = readout_profile(curve)
    problem = PathProblem(steps, 3*n, 2*ns,
                          (0,)+tuple([full["extra_qubits"]]*(steps-2))+(final["extra_qubits"],),
                          (0,)+tuple([full["gates"].get("CCX", 0)]*(steps-2))+(final["gates"].get("CCX", 0),),
                          readout["extra_qubits"], 0, readout["gates"].get("CCX", 0),
                          tuple([3*n]*(steps-1))+(2*n,))
    schedule = polynomial_schedule(problem)
    leaf_counts = Counter(abs(x) for x in schedule["forward"])
    initial_calls = 2*leaf_counts[1]
    full_calls = 2*sum(count for j,count in leaf_counts.items() if 1<j<steps)
    final_calls = 2*leaf_counts[steps]
    independently_counted = (full_calls*full["gates"].get("CCX", 0)
                             + final_calls*final["gates"].get("CCX", 0)
                             + readout["gates"].get("CCX", 0))
    if independently_counted != schedule["weighted_gate_cost"]:
        raise AssertionError("Independent leaf count disagrees with path audit")
    bound = 2*ns + 3*n*(1+(steps-1).bit_length())+17*n+2
    # Readout bound includes only the terminal point and scalar inputs.
    readout_bound = 2*ns+checkpoint_readout_statistics(curve.p, "legendre_product")["peak_qubits_upper_bound_including_point"]
    return {"field_bits": n, "scalar_bits": ns, "modulus": curve.p,
            "fixture_kind": fixture_kind,
            "resource_classification": "exact analytical composition of source macros; large native list unmaterialized",
            "persistent_scalar_inputs": 2*ns, "point_steps": steps,
            "forward_point_toggles": schedule["forward_toggles"],
            "cleanup_point_toggles": schedule["cleanup_toggles"],
            "initial_selection_calls": initial_calls, "full_point_calls": full_calls,
            "partial_endpoint_calls": final_calls,
            "full_point_ccx": full["gates"].get("CCX", 0),
            "partial_point_ccx": final["gates"].get("CCX", 0),
            "full_point_extra_qubits": full["extra_qubits"],
            "readout_ccx": readout["gates"].get("CCX", 0),
            "readout_extra_qubits": readout["extra_qubits"],
            "peak_qubits": schedule["peak_qubits"],
            "ccx": schedule["weighted_gate_cost"],
            "point_peak_upper_bound": bound,
            "whole_arithmetic_peak_upper_bound": max(bound, readout_bound),
            "classical_configuration_search_states": 0,
            "exact_optimizer_states_if_used": str(1 << steps),
            "depth": None,
            "depth_status": "whole-oracle dependency depth has not been compiled",
            "fourier_resources_included": False,
            "fault_tolerance_resources_included": False,
            "cleanup_included": True}


def native_replay(oracle, rng, exhaustive=False):
    p, n = oracle.modulus, oracle.n
    arity = len(oracle.inputs)
    if exhaustive:
        cases = [(a,b) for a in range(p) for b in range(p)] if arity == 2 else [(a,) for a in range(p)]
    else:
        cases = [tuple(rng.randrange(p) for _ in range(arity)) for _ in range(12)]
        cases += [tuple([v]*arity) for v in (0,1,p-1)]
    targets = [rng.randrange(1 << n) for _ in cases]
    states = [oracle.initial_state(values,target) for values,target in zip(cases,targets)]
    outputs = apply_gates_batch(states, oracle.gates, oracle.width)
    for values,target,state in zip(cases,targets,outputs):
        if read_register(state,oracle.target) != (target ^ oracle.expected(values)):
            raise AssertionError("Native arithmetic result mismatch")
        if any(read_register(state,register) != value for register,value in zip(oracle.inputs,values)):
            raise AssertionError("Native arithmetic changed an input")
        if any(state >> wire & 1 for wire in oracle.scratch):
            raise AssertionError("Native arithmetic retained scratch")
    return len(cases)


def ccx_dependency_depth(gates, width):
    """Longest emitted-wire dependency path with unit weight only for CCX.

    X/CX gates propagate dependencies across their supports with zero weight.
    This preserves the emitted ordering on shared wires; it does not commute
    gates, model Clifford latency, synthesize magic states, or route hardware.
    """
    last = [0]*width
    for gate in gates:
        support = (*gate.controls, gate.target)
        level = max(last[wire] for wire in support) + int(len(gate.controls) == 2)
        for wire in support:
            last[wire] = level
    return max(last, default=0)


def run_study(native_bits=(2,3,4,5,8,12,16,24,32,48,64)):
    rng = random.Random(20261211)
    native_rows=[]; checks=0; macro_checks=0
    for n in native_bits:
        p=(1 << n)-1
        for operation in ("add", "sub", "mul", "square"):
            oracle=compile_oracle(operation,p)
            actual=oracle.resources(); predicted=field_profile(operation,p)
            for key in ("gates","scratch_qubits","total_qubits","gate_count"):
                if actual[key] != predicted[key]:
                    raise AssertionError((n,operation,key,actual[key],predicted[key]))
            cases=native_replay(oracle,rng,exhaustive=n<=4)
            checks += cases
            ccx_depth=ccx_dependency_depth(oracle.gates,oracle.width)
            if not 0 < ccx_depth <= actual["gates"]["CCX"]:
                raise AssertionError("Invalid CCX dependency depth")
            native_rows.append({"field_bits":n,"modulus":p,"operation":operation,
                                "gates":actual["gates"],"all_gate_asap_depth":actual["asap_depth"],
                                "ccx_dependency_depth":ccx_depth,
                                "ccx_dependency_depth_definition":"Longest emitted-wire dependency path; CCX weight one, X/CX zero weight with dependency propagation",
                                "scratch_qubits":actual["scratch_qubits"],"total_qubits":actual["total_qubits"],
                                "native_basis_cases":cases,"formula_status":"PASS",
                                "fixture_kind":"odd-modulus arithmetic; primality unnecessary for this check"})
            compile_oracle.cache_clear()
        print(f"native source compile + exact basis replay n={n}: PASS",flush=True)
    toy_rows=[]
    curves=[*CURVES,Curve(31,1,23,(1,5),29)]
    for curve in curves:
        point=curve.multiply(3,curve.generator)
        for coords in (("X","Y","Z"),("Y","Z")):
            analytical=point_profile(curve,point,coords)
            emitted=point_profile(curve,point,coords,native=True)
            if analytical != emitted:
                raise AssertionError(("point composition",curve.p,analytical,emitted))
            macro_checks += 1
        if readout_profile(curve) != readout_profile(curve,native=True):
            raise AssertionError("Readout composition mismatch")
        macro_checks += 1
        row=phase_resource_row(curve,fixture_kind="existing full prime-order toy curve")
        row.update({"subgroup_order":curve.q,"curve_a":curve.a,"curve_b":curve.b})
        toy_rows.append(row)
        compile_oracle.cache_clear()
    symbolic_rows=[]
    for n in (3,4,5,8,16,32,64,128,256,512):
        # Fixed public coefficients expose the scaling of the implemented
        # arithmetic path. These synthetic rows make no curve recovery claim.
        curve=SimpleNamespace(p=(1 << n)-1,a=0,b=7,generator=(1,1))
        symbolic_rows.append(phase_resource_row(curve,n))
    secp=phase_resource_row(SECP256K1,fixture_kind="secp256k1 arithmetic-only resource ledger")
    secp["public_generator"] = [hex(x) for x in SECP256K1.generator]
    secp["subgroup_order"] = hex(SECP256K1.q)
    secp["key_dependence"] = "Public point coordinates change initial Clifford selections; CCX and allocation profiles are constant across nonidentity selections"
    secp["validated_large_key_recovery"] = False
    summary=json.loads((SOURCE/"results"/"summary.json").read_text())
    original=summary["representative_cases"]
    for row,old in zip(toy_rows,original):
        if row["peak_qubits"] != old["polynomial_schedule_peak"]:
            raise AssertionError(("Original polynomial peak mismatch",row,old))
    return {"study":"HYBRID-SCALING-01 source-recursion arithmetic audit",
            "source_commit":SOURCE_COMMIT,"qpu_seconds":0,"status":"PASS",
            "native_basis_checks":checks,"native_formula_comparisons":len(native_rows),
            "native_macro_profile_comparisons":macro_checks,
            "native_widths":list(native_bits),"native_rows":native_rows,
            "exact_multiplier_ccx_polynomial":"96*n^2+56*n",
            "mul_scratch_formula":"5*n+3","square_scratch_formula":"6*n+3",
            "bennett_recurrence":"T(1)=1; T(L)=2*T(floor(L/2))+T(ceil(L/2))",
            "arithmetic_gate_bound":"O(n^(2+log2(3))) for scalar_bits=O(n)",
            "arithmetic_space_bound":"O(n*log(n)) for scalar_bits=O(n)",
            "original_finite_rows":original,"toy_polynomial_rows":toy_rows,
            "synthetic_polynomial_rows":symbolic_rows,"secp256k1_arithmetic":secp,
            "scope":"Source-derived recurrence, actual small native circuits, analytical large arithmetic composition. Efficient Fourier synthesis and priming composition remain unimplemented."}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--out",type=Path,default=HERE/"results"/"arithmetic_scaling.json")
    parser.add_argument("--max-native-bits",type=int,default=64)
    args=parser.parse_args()
    start=time.monotonic()
    data=run_study(tuple(n for n in (2,3,4,5,8,12,16,24,32,48,64) if n<=args.max_native_bits))
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(data,indent=2,sort_keys=True)+"\n")
    print(json.dumps({"status":"PASS","out":str(args.out),"cpu_wall_seconds":time.monotonic()-start,
                      "native_basis_checks":data["native_basis_checks"],"secp256k1_arithmetic":data["secp256k1_arithmetic"]},sort_keys=True))


if __name__ == "__main__":
    main()
