"""Compile, schedule, and replay complete public elliptic-curve oracles."""
from __future__ import annotations

from collections import Counter
from dataclasses import asdict
import hashlib
import json

import numpy as np

from circuit import Circuit,macro_profile,point_step,readout
from projective_phase import (CURVES,build_step_dag,build_readout_dag,
                              public_doubles,point_phase,fourier_width_certificate)
from scheduler import PathProblem,optimize,audit_schedule

KINDS=("affine","compressed","legendre_product","legendre_split")


def initial_point(circuit,control,target,point):
    # Public bit-controlled choice of O=(0,1,0) or (x,y,1), directly in
    # the first checkpoint. It requires no permanent infinity register.
    zero=(0,1,0);one=(*point,1)
    for reg,z,o in zip(target,zero,one):
        circuit.load_constant(reg,z)
        for i,w in enumerate(reg):
            if (z^o)>>i&1:circuit.native((control[0],),w)


def first_profile(curve,point):
    c=Circuit();n=curve.p.bit_length();control=c.allocate(1,"control")
    target=tuple(c.allocate(n,"point output") for _ in range(3))
    initial_point(c,control,target,point)
    return {"peak_qubits":c.peak,"extra_qubits":0,"output_qubits":3*n,
            "gates":dict(c.gates),"gate_count":sum(c.gates.values()),
            "policy":"direct public constant selection"}


def prepare(curve,public_key,point_policy="eager"):
    ns=(curve.q-1).bit_length();n=curve.p.bit_length()
    constants=public_doubles(curve,curve.generator,ns)+public_doubles(curve,public_key,ns)
    dags=[None]+[build_step_dag(curve,r) for r in constants[1:]]
    if point_policy=="cfs":
        from rcb_reversible import macro_profile as cfs_profile
        profiles=[first_profile(curve,constants[0])]+[cfs_profile(curve,r) for r in constants[1:]]
    else:
        profiles=[first_profile(curve,constants[0])]+[macro_profile(d,"step",point_policy) for d in dags[1:]]
    return {"curve":curve,"public_key":public_key,"ns":ns,"n":n,
            "constants":constants,"dags":dags,"profiles":profiles,"point_policy":point_policy}


def problem_for(prepared,kind,readout_policy):
    curve=prepared["curve"];rd=build_readout_dag(curve,kind)
    rp=macro_profile(rd,kind,readout_policy)
    profiles=profiles_for(prepared,kind)
    weights=[3*prepared["n"]]*(2*prepared["ns"])
    if prepared["point_policy"]=="cfs" and kind.startswith("legendre"):
        weights[-1]=2*prepared["n"]
    problem=PathProblem(steps=2*prepared["ns"],point_bits=3*prepared["n"],
                        fixed_bits=2*prepared["ns"],
                        scratch=tuple(p["extra_qubits"] for p in profiles),
                        gate_cost=tuple(p["gates"].get("CCX",0) for p in profiles),
                        readout_extra=rp["extra_qubits"],output_bits=rp["output_qubits"],
                        readout_gates=rp["gates"].get("CCX",0),node_bits=tuple(weights))
    return problem,rd,rp


def profiles_for(prepared,kind):
    profiles=list(prepared["profiles"])
    if prepared["point_policy"]=="cfs" and kind.startswith("legendre"):
        from rcb_reversible import macro_profile as cfs_profile
        profiles[-1]=cfs_profile(prepared["curve"],prepared["constants"][-1],coordinates=("Y","Z"))
    return profiles


def compiled_resources(prepared,kind,row,rd,rp,readout_policy):
    profiles=profiles_for(prepared,kind)
    gates=Counter(rp["gates"])
    for signed in row["forward"]+row["cleanup"]:
        gates.update(profiles[abs(signed)-1]["gates"])
    if gates["CCX"]!=row["weighted_gate_cost"]:
        raise AssertionError("Scheduler cost differs from native Toffoli ledger")
    return {"kind":kind,"point_policy":prepared["point_policy"],
            "readout_policy":readout_policy,**row,
            "gates":dict(gates),"native_gate_count":sum(gates.values()),
            "retained_output_qubits":rp["output_qubits"],
            "readout_extra_qubits":rp["extra_qubits"],
            "step_extra_qubits":[p["extra_qubits"] for p in profiles],
            "step_toffolis":[p["gates"].get("CCX",0) for p in profiles],
            "final_point_coordinates":["Y","Z"] if prepared["point_policy"]=="cfs" and kind.startswith("legendre") else ["X","Y","Z"],
            "public_precomputation_points":len(prepared["constants"])}


def compile_choices(prepared,kind,frontier=True):
    choices=[]
    policies=("history","eager","checkpoint") if kind.startswith("legendre") else ("history","eager")
    for policy in policies:
        problem,rd,rp=problem_for(prepared,kind,policy)
        solution=optimize(problem,frontier=frontier)
        for row in solution["frontier"]:
            choices.append(compiled_resources(prepared,kind,row,rd,rp,policy))
    # Pareto combine the two readout evaluation policies.
    keep=[]
    for row in sorted(choices,key=lambda r:(r["peak_qubits"],r["weighted_gate_cost"],r["native_gate_count"])):
        if not keep or row["weighted_gate_cost"]<keep[-1]["weighted_gate_cost"]:
            keep.append(row)
    return {"minimum_peak":keep[0],"frontier":keep,
            "configuration_states":1<<(2*prepared["ns"]),
            "readout_policies_compared":list(policies)}


def retain_all(prepared,kind,readout_policy="history"):
    problem,rd,rp=problem_for(prepared,kind,readout_policy)
    forward=list(range(1,problem.steps+1));cleanup=[-x for x in reversed(forward)]
    apex=(1<<problem.steps)-1
    row={**audit_schedule(problem,forward,cleanup,apex),"forward":forward,"cleanup":cleanup,
         "apex_mask":apex,"apex_checkpoint_count":problem.steps,
         "optimality_scope":"Declared retain-every-point baseline; no optimization claim"}
    return compiled_resources(prepared,kind,row,rd,rp,readout_policy)


def execute(prepared,row,examples=None):
    """Execute every emitted native gate on all padded binary scalar pairs."""
    ns,n=prepared["ns"],prepared["n"];width=1<<ns
    if examples is None:examples=[(a,b) for b in range(width) for a in range(width)]
    c=Circuit(len(examples));inputs=[]
    for which in (0,1):
        reg=c.allocate(ns,"scalar input")
        c.set_input(reg,[pair[which] for pair in examples]);inputs.extend((wire,) for wire in reg)
    points={};trace=[]
    def toggle(signed,stage):
        j=abs(signed)-1;key=j+1
        partial=key==2*ns and row["final_point_coordinates"]==["Y","Z"]
        c.context=stage+f" step {key}"
        if signed>0:
            if key in points:raise AssertionError("Overwriting checkpoint")
            points[key]=tuple(() if partial and i==0 else c.allocate(n,f"checkpoint {key} coordinate") for i in range(3))
        if j==0:
            initial_point(c,inputs[0],points[key],prepared["constants"][0])
        elif row["point_policy"]=="cfs":
            from rcb_reversible import rcb_step
            target=points[key][1:] if partial else points[key]
            coordinates=("Y","Z") if partial else ("X","Y","Z")
            rcb_step(c,prepared["curve"],prepared["constants"][j],points[j],inputs[j],target,inverse=signed<0,coordinates=coordinates)
        else:
            point_step(c,prepared["dags"][j],points[j],inputs[j],points[key],row["point_policy"])
        if signed<0:
            for reg in points.pop(key):c.free(reg)
        trace.append({"stage":stage,"toggle":signed,"live_qubits":len(c.live),"peak_so_far":c.peak,
                      "checkpoints":sorted(points)})
    for signed in row["forward"]:toggle(signed,"compute")
    c.context="readout"
    output=readout(c,build_readout_dag(prepared["curve"],row["kind"]),points[2*ns],row["kind"],row["readout_policy"])
    trace.append({"stage":"readout","live_qubits":len(c.live),"peak_so_far":c.peak,
                  "checkpoints":sorted(points),"output_bits":sum(map(len,output))})
    for signed in row["cleanup"]:toggle(signed,"cleanup")
    if points:raise AssertionError("Final point checkpoints remain")
    if len(c.live)!=2*ns+row["retained_output_qubits"]:
        raise AssertionError("Scratch remains after whole-oracle cleanup")
    if c.peak!=row["peak_qubits"] or dict(c.gates)!=row["gates"]:
        raise AssertionError((c.peak,row["peak_qubits"],c.gates,row["gates"]))
    for i,pair in enumerate(examples):
        for which in (0,1):
            observed=sum(((c.values[inputs[which*ns+j][0]]>>i)&1)<<j for j in range(ns))
            if observed!=pair[which]:raise AssertionError("Scalar input changed")
    outputs=list(zip(*(c.read(reg) for reg in output))) if output else None
    phases=[-1 if c.phase>>i&1 else 1 for i in range(len(examples))]
    curve=prepared["curve"];labels=[]
    for i,(a,b) in enumerate(examples):
        point=curve.add(curve.multiply(a,curve.generator),curve.multiply(b,prepared["public_key"]))
        if row["kind"]=="affine":
            expected=(0,0) if point is None else point
            if outputs[i]!=expected:raise AssertionError((a,b,outputs[i],expected))
            labels.append(expected)
        elif row["kind"]=="compressed":
            expected=(curve.p,0) if point is None else (point[0],int(point_phase(curve,point)==-1))
            if outputs[i]!=expected:raise AssertionError((a,b,outputs[i],expected))
            labels.append(expected)
        else:
            expected=point_phase(curve,point)
            if phases[i]!=expected:raise AssertionError((a,b,phases[i],expected))
            labels.append(expected)
    return {"status":"PASS","binary_scalar_pairs":len(examples),"actual_peak_qubits":c.peak,
            "native_gates_per_basis_input":sum(c.gates.values()),"gates":dict(c.gates),
            "retained_output_qubits":row["retained_output_qubits"],
            "clean_ancillas_verified":True,"inputs_preserved":True,
            "phase_bits_sha256":hashlib.sha256(bytes(int(x<0) for x in phases)).hexdigest(),
            "output_labels_sha256":hashlib.sha256(json.dumps(labels).encode()).hexdigest(),
            "peak_events":c.peak_events,"allocation_trace":trace,
            "labels":labels,"examples":examples}


def fourier_from_replay(replay,curve,public_key,kind):
    q=curve.q;lookup=dict(zip(map(tuple,replay["examples"]),map(lambda x:tuple(x) if isinstance(x,list) else x,replay["labels"])))
    if kind.startswith("legendre"):
        state=np.array([[lookup[(a,b)]/q for b in range(q)] for a in range(q)],complex)
        distribution=np.abs(np.fft.fft2(state,norm="ortho"))**2
    else:
        labels=sorted({lookup[(a,b)] for a in range(q) for b in range(q)})
        index={label:i for i,label in enumerate(labels)}
        state=np.zeros((q,q,len(labels)),complex)
        for a in range(q):
            for b in range(q):state[a,b,index[lookup[(a,b)]]]=1/q
        distribution=np.sum(np.abs(np.fft.fft2(state,axes=(0,1),norm="ortho"))**2,axis=2)
    recovery=0.;relation=0.
    for s in range(q):
        for t in range(q):
            if s and curve.multiply(t*pow(s,-1,q)%q,curve.generator)==public_key:
                recovery+=distribution[s,t];relation+=distribution[s,t]
            elif s==t==0:relation+=distribution[s,t]
    target=1-1/q**2 if kind.startswith("legendre") else 1-1/q
    error=max(abs(recovery-target),abs(relation-1),abs(float(distribution.sum())-1))
    if error>2e-12:raise AssertionError("Native-oracle Fourier recovery mismatch")
    return {"verified_recovery":float(recovery),"relation_probability":float(relation),
            "target_recovery":target,"maximum_residual":float(error),
            "fourier_scope":"Ideal Z_q transforms; separate finite-width synthesis certificate"}
