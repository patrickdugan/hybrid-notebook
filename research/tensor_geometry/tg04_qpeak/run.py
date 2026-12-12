#!/usr/bin/env python3
"""Reproduce the complete CPU study, including emitted native-gate replay."""
from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import asdict
import importlib.metadata
import json
import math
from pathlib import Path
import platform

from arithmetic import verification_suite,resource_suite
from projective_phase import CURVES,Curve,run_phase_study,fourier_width_certificate
from pipeline import (prepare,compile_choices,execute,fourier_from_replay,
                      retain_all,problem_for,compiled_resources,KINDS)
from scheduler import polynomial_schedule
from readout_checkpoint import run_checkpoint_readout_study

HERE=Path(__file__).resolve().parent
BASE="36109d082663b62e12a63efdafcb481ace6b8cde"
EXTRA_CURVE=Curve(31,1,23,(1,5),29)


def compact_replay(replay,trace=False):
    return {k:v for k,v in replay.items()
            if k not in {"labels","examples"} and (trace or k not in {"peak_events","allocation_trace"})}


def native_study(progress=print):
    curves=[*CURVES,EXTRA_CURVE];cases=[];examples=[]
    totals=Counter();worst=0.
    for curve in curves:
        if len(curve.points())!=curve.q or len(set(curve.subgroup()))!=curve.q:
            raise AssertionError("Fixture is not a full prime-order curve")
        ns=(curve.q-1).bit_length();n=curve.p.bit_length()
        certificate=fourier_width_certificate(curve.q)
        for secret in range(1,curve.q):
            public=curve.multiply(secret,curve.generator)
            prepared=prepare(curve,public,"cfs")
            results={}
            for kind in KINDS:
                solution=compile_choices(prepared,kind,frontier=(secret==3))
                row=solution["minimum_peak"]
                replay=execute(prepared,row)
                fourier=fourier_from_replay(replay,curve,public,kind)
                worst=max(worst,fourier["maximum_residual"])
                totals["native_oracles"]+=1
                totals["native_scalar_input_cases"]+=replay["binary_scalar_pairs"]
                totals["emitted_native_gate_applications"]+=replay["native_gates_per_basis_input"]
                totals["basis_weighted_native_gate_checks"]+=replay["native_gates_per_basis_input"]*replay["binary_scalar_pairs"]
                if max(2*ns+row["retained_output_qubits"],row["peak_qubits"])!=row["peak_qubits"]:
                    raise AssertionError("Fourier/input stage exceeds oracle peak")
                results[kind]={"schedule":row,"native_replay":compact_replay(replay,secret==3),
                               "fourier":fourier}
                if secret==3:results[kind]["frontier"]=solution["frontier"]
            totals["private_key_fixtures"]+=1
            cases.append({"curve":asdict(curve),"public_key":list(public),
                          "fixture_scalar_for_audit_only":secret,"results":results})
            if secret==3:
                historical=prepare(curve,public,"history")
                eager=prepare(curve,public,"eager")
                baselines={
                    "history_retain_all_compressed":retain_all(historical,"compressed"),
                    "eager_retain_all_compressed":retain_all(eager,"compressed"),
                    "eager_optimal_compressed":compile_choices(eager,"compressed",False)["minimum_peak"],
                    "cfs_retain_all_compressed":retain_all(prepared,"compressed"),
                    "cfs_optimal_compressed":results["compressed"]["schedule"],
                    "cfs_optimal_phase":results["legendre_product"]["schedule"],
                }
                problem,dag,profile=problem_for(prepared,"legendre_product","checkpoint")
                fallback=compiled_resources(prepared,"legendre_product",polynomial_schedule(problem),dag,profile,"checkpoint")
                fallback_replay=execute(prepared,fallback)
                fallback_fourier=fourier_from_replay(fallback_replay,curve,public,"legendre_product")
                examples.append({"curve":asdict(curve),"fixture_scalar_for_audit_only":3,
                                 "public_key":list(public),"field_bits":n,"scalar_bits":ns,
                                 "baselines":baselines,"optimized_readouts":results,
                                 "polynomial_fallback":{"schedule":fallback,
                                     "native_replay":compact_replay(fallback_replay),"fourier":fallback_fourier},
                                 "fourier_width_certificate":certificate})
                totals["polynomial_fallback_oracles"]+=1
                totals["polynomial_fallback_scalar_inputs"]+=fallback_replay["binary_scalar_pairs"]
            if secret%4==0 or secret==curve.q-1:
                progress(f"native p={curve.p} q={curve.q}: {secret}/{curve.q-1} public-key fixtures passed",flush=True)
    return {"study":"TGB-04 complete native arithmetic-oracle peak", "qpu_seconds":0,
            "counts":dict(totals),"maximum_native_fourier_residual":worst,
            "native_gate_set":["X","CX","CCX","Z","CZ"],
            "native_scope":"Exact logical all-to-all gates; every arithmetic and checkpoint scratch wire counted",
            "fourier_scope":"Finite ancilla-free U(2)+CX existence certificate; dense synthesis exponential; native rotation gate counts uncompiled",
            "compiler_inputs":"Public curve,P,Q,q only; secret scalar creates test fixtures and is excluded from compilation",
            "optimized_schedule_search":"Exact 2^(2*n_s) configuration search on these finite instances",
            "polynomial_fallback":"Emitted midpoint/Bennett scalar and Euler schedules; no orbit or truth-table enumeration",
            "cases":cases,"examples":examples}


def baseline_study():
    rows=[]
    for curve in [*CURVES,EXTRA_CURVE]:
        public=curve.multiply(3,curve.generator)
        prepared=prepare(curve,public,"history")
        row=retain_all(prepared,"compressed")
        replay=execute(prepared,row)
        rows.append({"p":curve.p,"q":curve.q,"native_status":replay["status"],
                     "Qpeak":replay["actual_peak_qubits"],"gates":replay["gates"],
                     "binary_scalar_pairs":replay["binary_scalar_pairs"],
                     "fourier":fourier_from_replay(replay,curve,public,"compressed")})
    return {"status":"PASS","rows":rows}


def summarize(native,phase,arithmetic,checkpoint):
    table=[]
    for ex in native["examples"]:
        b=ex["baselines"];r=ex["optimized_readouts"]
        table.append({"p":ex["curve"]["p"],"q":ex["curve"]["q"],
                      "field_bits":ex["field_bits"],"scalar_bits":ex["scalar_bits"],
                      "old_compressed_peak":b["history_retain_all_compressed"]["peak_qubits"],
                      "optimized_compressed_peak":r["compressed"]["schedule"]["peak_qubits"],
                      "optimized_affine_peak":r["affine"]["schedule"]["peak_qubits"],
                      "optimized_phase_peak":r["legendre_product"]["schedule"]["peak_qubits"],
                      "optimized_phase_toffolis":r["legendre_product"]["schedule"]["weighted_gate_cost"],
                      "optimized_phase_native_gates":r["legendre_product"]["schedule"]["native_gate_count"],
                      "phase_recovery":r["legendre_product"]["fourier"]["verified_recovery"],
                      "phase_recovery_exact":[ex["curve"]["q"]**2-1,ex["curve"]["q"]**2],
                      "full_point_recovery":r["compressed"]["fourier"]["verified_recovery"],
                      "polynomial_schedule_peak":ex["polynomial_fallback"]["schedule"]["peak_qubits"]})
    return {"study":"TGB-04 peak-qubit compilation","base_commit":BASE,"qpu_seconds":0,
            "native_counts":native["counts"],"phase_checks":phase["total_checks"],
            "native_maximum_fourier_residual":native["maximum_native_fourier_residual"],
            "native_arithmetic":arithmetic["verification"],
            "checkpoint_readout":{k:v for k,v in checkpoint.items() if k not in ("cases","profiles")},
            "representative_cases":table,
            "claimed_improvement":"Exact peak reduction within this implemented compiler and matched output contracts",
            "general_n_oracle_space":"Polynomial Bennett construction O(n log n) for n_s=O(n); modern O(n) circuit estimates remain a separate benchmark",
            "cryptographic_size_record_claim":False,
            "full_shor_scope":"Finite toy width certificate includes state preparation/QFT; efficient large-n Fourier circuit and rotation-gate accounting are outside this implementation"}


def compare(actual,expected,path="root"):
    if isinstance(actual,dict):
        if set(actual)!=set(expected):raise AssertionError(path+": key mismatch")
        for key in actual:compare(actual[key],expected[key],path+"."+key)
    elif isinstance(actual,list):
        if len(actual)!=len(expected):raise AssertionError(path+": length mismatch")
        for i,(a,e) in enumerate(zip(actual,expected)):compare(a,e,path+f"[{i}]")
    elif isinstance(actual,float):
        if not math.isclose(actual,expected,rel_tol=2e-8,abs_tol=2e-10):
            raise AssertionError(path+": float mismatch")
    elif actual!=expected:raise AssertionError(path+": value mismatch")


def main():
    parser=argparse.ArgumentParser()
    group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--out",type=Path);group.add_argument("--verify",type=Path)
    args=parser.parse_args();target=args.out or args.verify
    target.mkdir(parents=True,exist_ok=True)
    arithmetic={"verification":verification_suite(),"resource_suite":resource_suite()}
    print("Native arithmetic verified",flush=True)
    phase=run_phase_study();print("Projective phase and gauge checks passed",flush=True)
    checkpoint=run_checkpoint_readout_study();print("Checkpointed Euler readout passed",flush=True)
    native=native_study()
    data={"arithmetic":arithmetic,"phase":phase,"checkpoint_readout":checkpoint,"baseline_native":baseline_study(),
          "native":native,"summary":summarize(native,phase,arithmetic,checkpoint)}
    # Normalize tuples exactly as a JSON archive round trip does.
    data=json.loads(json.dumps(data))
    for name,value in data.items():
        path=target/(name+".json")
        if args.verify:compare(value,json.loads(path.read_text()),name)
        else:path.write_text(json.dumps(value,indent=2,sort_keys=True)+"\n")
    if args.out:
        environment={"python":platform.python_version(),"platform":platform.platform(),
                     "libraries":{name:importlib.metadata.version(name) for name in ("numpy","matplotlib")},
                     "threads":"OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 recommended",
                     "base_commit":BASE}
        (target/"environment.json").write_text(json.dumps(environment,indent=2,sort_keys=True)+"\n")
    print(json.dumps({"status":"PASS","mode":"verify" if args.verify else "write",
                      "native_counts":native["counts"],"qpu_seconds":0},sort_keys=True))


if __name__=="__main__":main()
