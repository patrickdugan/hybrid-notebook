"""Native reversible gate execution and exact reusable-wire allocation.

Verification packs all selected computational-basis inputs into Python
integers, one column per example. X/CX/CCX act on every column; Z/CZ record
its exact phase. Resource compilation follows the identical allocation path.
"""
from __future__ import annotations

from collections import Counter
from functools import lru_cache

from arithmetic import compile_oracle


class Circuit:
    def __init__(self, examples=0):
        self.examples=examples
        self.all_ones=(1<<examples)-1
        self.values=[]
        self.live=set()
        self.labels={}
        self.peak=0
        self.peak_events=[]
        self.gates=Counter()
        self.phase=0
        self.context="initialization"

    def allocate(self,n,label):
        unused=[i for i in range(len(self.values)) if i not in self.live]
        wires=unused[:n]
        while len(wires)<n:
            wires.append(len(self.values));self.values.append(0)
        for w in wires:
            if self.values[w]:
                raise AssertionError("Reused a nonzero scratch wire")
            self.live.add(w);self.labels[w]=label
        if len(self.live)>self.peak:
            self.peak=len(self.live)
            self.peak_events.append({"peak":self.peak,"context":self.context,"allocation":label})
        return tuple(wires)

    def free(self,wires):
        for w in wires:
            if w not in self.live or self.values[w]:
                raise AssertionError("Freed a nonzero or absent wire")
            self.live.remove(w);del self.labels[w]

    def set_input(self,wires,values):
        if len(values)!=self.examples:
            raise ValueError("Input basis column count mismatch")
        for bit,w in enumerate(wires):
            self.values[w]=sum(((v>>bit)&1)<<i for i,v in enumerate(values))

    def native(self,controls,target):
        if len(controls)>2 or len(set((*controls,target)))!=len(controls)+1:
            raise ValueError("Native X/CX/CCX requires distinct wires")
        if any(w not in self.live for w in (*controls,target)):
            raise ValueError("Native gate touches an unallocated wire")
        self.gates[("X","CX","CCX")[len(controls)]]+=1
        if self.examples:
            flip=self.all_ones
            for c in controls: flip &= self.values[c]
            self.values[target] ^= flip

    def load_constant(self,wires,value):
        for i,w in enumerate(wires):
            if value>>i&1:self.native((),w)

    def copy(self,source,target):
        if len(source)!=len(target):raise ValueError("Copy width mismatch")
        for s,t in zip(source,target):self.native((s,),t)

    def z(self,wire):
        self.gates["Z"]+=1
        if self.examples:self.phase ^= self.values[wire]

    def cz(self,left,right):
        self.gates["CZ"]+=1
        if self.examples:self.phase ^= self.values[left]&self.values[right]

    def multi_x(self,controls,target):
        controls=tuple(controls)
        if len(controls)<=2:
            self.native(controls,target);return
        scratch=self.allocate(len(controls)-2,"multicontrol scratch")
        self.native(controls[:2],scratch[0])
        for i in range(1,len(scratch)):
            self.native((scratch[i-1],controls[i+1]),scratch[i])
        self.native((scratch[-1],controls[-1]),target)
        for i in reversed(range(1,len(scratch))):
            self.native((scratch[i-1],controls[i+1]),scratch[i])
        self.native(controls[:2],scratch[0]);self.free(scratch)

    def equality_x(self,source,value,target):
        negative=[w for i,w in enumerate(source) if not value>>i&1]
        for w in negative:self.native((),w)
        self.multi_x(source,target)
        for w in negative:self.native((),w)

    def phase_pattern(self,conditions):
        # Conditions are (wire,required_bit). Arbitrary-degree controlled Z
        # is decomposed into CCX and one CZ using clean, charged scratch.
        controls=[w for w,_ in conditions]
        if len(controls)!=len(set(controls)):raise ValueError("Repeated phase control")
        negative=[w for w,b in conditions if not b]
        for w in negative:self.native((),w)
        if len(controls)==0:
            if self.examples:self.phase ^= self.all_ones
            self.gates["global_phase"]+=1
        elif len(controls)==1:self.z(controls[0])
        elif len(controls)==2:self.cz(*controls)
        else:
            scratch=self.allocate(len(controls)-2,"phase scratch")
            self.native(tuple(controls[:2]),scratch[0])
            for i in range(1,len(scratch)):
                self.native((scratch[i-1],controls[i+1]),scratch[i])
            self.cz(scratch[-1],controls[-1])
            for i in reversed(range(1,len(scratch))):
                self.native((scratch[i-1],controls[i+1]),scratch[i])
            self.native(tuple(controls[:2]),scratch[0]);self.free(scratch)
        for w in negative:self.native((),w)

    def oracle(self,operation,p,inputs,target,constant=None):
        oracle=compile_oracle(operation,p,constant)
        if len(inputs)!=len(oracle.inputs) or len(target)!=oracle.n:
            raise ValueError("Oracle attachment has incompatible registers")
        scratch=self.allocate(oracle.scratch_qubits,"field arithmetic scratch")
        mapping=[-1]*oracle.width
        for old,new in zip(oracle.inputs,inputs):
            if len(old)!=len(new):raise ValueError("Oracle input width mismatch")
            for a,b in zip(old,new):mapping[a]=b
        for old,new in ((oracle.target,target),(oracle.scratch,scratch)):
            for a,b in zip(old,new):mapping[a]=b
        if min(mapping)<0 or len(set(mapping))!=len(mapping):
            raise AssertionError("Native field macro has overlapping registers")
        self.gates.update(oracle_counts(operation,p,constant))
        if self.examples:
            values=self.values;ones=self.all_ones
            for gate in oracle.gates:
                controls=gate.controls
                flip=ones if not controls else values[mapping[controls[0]]]
                if len(controls)==2:flip &= values[mapping[controls[1]]]
                values[mapping[gate.target]] ^= flip
        self.free(scratch)

    def read(self,wires):
        return [sum(((self.values[w]>>j)&1)<<i for i,w in enumerate(wires))
                for j in range(self.examples)]


@lru_cache(maxsize=None)
def oracle_counts(operation,p,constant=None):
    return Counter(g.name for g in compile_oracle(operation,p,constant).gates)


def field_toggle(circuit,p,node,env,target):
    """XOR one arithmetic DAG node, specializing public constants/bit inputs."""
    op=node["op"];left,right=node["args"]
    args=[env[x] if isinstance(x,str) else x for x in (left,right)]
    n=p.bit_length()
    if all(isinstance(x,int) for x in args):
        x,y=args
        v=(x+y if op=="add" else x-y if op=="sub" else x*y)%p
        circuit.load_constant(target,v);return
    # A field expression with one Boolean input and public constants has
    # a two-value affine Boolean expansion; emit X/CX directly.
    if (isinstance(args[0],int) and len(args[1])==1) or (isinstance(args[1],int) and len(args[0])==1):
        wire=args[1][0] if isinstance(args[0],int) else args[0][0]
        def f(bit):
            x=args[0] if isinstance(args[0],int) else bit
            y=args[1] if isinstance(args[1],int) else bit
            return (x+y if op=="add" else x-y if op=="sub" else x*y)%p
        zero,one=f(0),f(1)
        circuit.load_constant(target,zero)
        for i,w in enumerate(target):
            if (zero^one)>>i&1:circuit.native((wire,),w)
        return
    if left==right:
        if op=="sub":return
        source=args[0]
        if len(source)==1:
            value=2 if op=="add" else 1
            for i,w in enumerate(target):
                if value>>i&1:circuit.native((source[0],),w)
            return
        circuit.oracle("scale" if op=="add" else "square",p,[source],target,2 if op=="add" else None)
        return
    if op=="mul" and all(not isinstance(x,int) for x in args) and any(len(x)==1 for x in args):
        bit,reg=(args[0][0],args[1]) if len(args[0])==1 else (args[1][0],args[0])
        for s,t in zip(reg,target):circuit.native((bit,s),t)
        return
    if any(isinstance(x,int) for x in args):
        const=next(x for x in args if isinstance(x,int))%p
        reg=next(x for x in args if not isinstance(x,int))
        if op=="mul":circuit.oracle("scale",p,[reg],target,const);return
        if op=="add":circuit.oracle("offset",p,[reg],target,const);return
        if isinstance(args[1],int):circuit.oracle("offset",p,[reg],target,(-const)%p);return
        if const==0:circuit.oracle("neg",p,[reg],target);return
    temporary=[];registers=[]
    for arg in args:
        if isinstance(arg,int):
            reg=circuit.allocate(n,"public constant")
            circuit.load_constant(reg,arg%p);temporary.append((reg,arg%p))
        elif len(arg)==1:
            pad=circuit.allocate(n-1,"Boolean input zero padding")
            reg=(*arg,*pad);temporary.append((pad,0))
        else:reg=arg
        registers.append(reg)
    circuit.oracle(op,p,registers,target)
    for reg,value in reversed(temporary):
        circuit.load_constant(reg,value);circuit.free(reg)


def ancestors(dag,targets):
    nodes={node["name"]:node for node in dag["nodes"]}
    required=set()
    def visit(name):
        if not isinstance(name,str) or name not in nodes or name in required:return
        required.add(name)
        for arg in nodes[name]["args"]:visit(arg)
    for name in targets:visit(name)
    return [node for node in dag["nodes"] if node["name"] in required]


def dag_plan(dag,targets,policy="eager"):
    nodes=ancestors(dag,targets);by_name={n["name"]:n for n in nodes}
    last_use={n["name"]:-1 for n in nodes}
    for index,node in enumerate(nodes):
        for arg in node["args"]:
            if arg in last_use:last_use[arg]=index
    keep=set(targets);live=set();plan=[]
    for index,node in enumerate(nodes):
        name=node["name"];live.add(name);plan.append((name,True))
        if policy=="eager":
            for candidate in reversed(nodes[:index+1]):
                old=candidate["name"]
                if old not in live or old in keep or last_use[old]>index:continue
                if all(arg not in by_name or arg in live for arg in candidate["args"]):
                    plan.append((old,False));live.remove(old)
        elif policy!="history":raise ValueError("Unknown arithmetic DAG schedule")
    if any(isinstance(t,str) and t in by_name and t not in live for t in targets):
        raise AssertionError("DAG plan discarded an output")
    return plan


def run_plan(circuit,dag,plan,env):
    by_name={node["name"]:node for node in dag["nodes"]};n=dag["p"].bit_length()
    for name,compute in plan:
        if compute:
            if name in env:raise AssertionError("Overwriting a live DAG value")
            env[name]=circuit.allocate(n,"DAG "+name)
        field_toggle(circuit,dag["p"],by_name[name],env,env[name])
        if not compute:circuit.free(env.pop(name))


def reverse_plan(plan):
    return [(name,not compute) for name,compute in reversed(plan)]


def xor_reference(circuit,reference,env,target):
    if isinstance(reference,int):circuit.load_constant(target,reference)
    else:circuit.copy(env[reference],target)


def point_step(circuit,dag,source,control,target,policy="eager"):
    env={"X":source[0],"Y":source[1],"Z":source[2],"control":control}
    plan=dag_plan(dag,dag["outputs"],policy)
    run_plan(circuit,dag,plan,env)
    for reference,out in zip(dag["outputs"],target):xor_reference(circuit,reference,env,out)
    run_plan(circuit,dag,reverse_plan(plan),env)
    if set(env)!={"X","Y","Z","control"}:raise AssertionError("Point step left DAG registers")


def readout(circuit,dag,point,kind,policy="eager"):
    if policy=="checkpoint":
        from types import SimpleNamespace
        from readout_checkpoint import checkpoint_phase
        return checkpoint_phase(circuit,SimpleNamespace(p=dag["p"]),point,kind)
    env=dict(zip(("X","Y","Z"),point));n=dag["p"].bit_length();p=dag["p"]
    persistent=[]
    if kind=="legendre_split":
        # Sequential evaluation is important: exponentiation space is reused.
        for term in dag["phase_terms"]:
            plan=dag_plan(dag,[term["value"]],policy)
            run_plan(circuit,dag,plan,env)
            # Euler outputs lie in {0,1,p-1}; their top bit is the sign bit.
            sign=env[term["value"]][-1]
            circuit.z(sign)
            guard=term["guard_nonzero"]
            if guard is not None:
                circuit.phase_pattern([(sign,1)]+[(w,0) for w in env[guard]])
            run_plan(circuit,dag,reverse_plan(plan),env)
    else:
        plan=dag_plan(dag,dag["outputs"],policy)
        run_plan(circuit,dag,plan,env)
        if kind=="legendre_product":
            circuit.z(env[dag["outputs"][0]][-1])
        elif kind=="affine":
            for reference in dag["outputs"]:
                out=circuit.allocate(n,"canonical affine output")
                xor_reference(circuit,reference,env,out);persistent.append(out)
        elif kind=="compressed":
            xout=circuit.allocate(n,"compressed point x output")
            xor_reference(circuit,dag["outputs"][0],env,xout)
            signout=circuit.allocate(1,"compressed point sign output")
            circuit.native((env[dag["outputs"][1]][-1],),signout[0])
            flag=circuit.allocate(1,"infinity flag")
            circuit.equality_x(env["Z"],0,flag[0])
            for i,w in enumerate(xout):
                if p>>i&1:circuit.native((flag[0],),w)
            circuit.equality_x(env["Z"],0,flag[0]);circuit.free(flag)
            persistent=[xout,signout]
        else:raise ValueError(kind)
        run_plan(circuit,dag,reverse_plan(plan),env)
    if set(env)!={"X","Y","Z"}:raise AssertionError("Readout left work registers")
    return persistent


def macro_profile(dag,kind,policy="eager"):
    circuit=Circuit();n=dag["p"].bit_length()
    point=tuple(circuit.allocate(n,coord) for coord in ("X","Y","Z"))
    if kind=="step":
        control=circuit.allocate(1,"control")
        target=tuple(circuit.allocate(n,coord) for coord in ("outX","outY","outZ"))
        base=6*n+1
        point_step(circuit,dag,point,control,target,policy)
        output_bits=3*n
    else:
        base=3*n
        out=readout(circuit,dag,point,kind,policy)
        output_bits=sum(map(len,out))
    return {"peak_qubits":circuit.peak,"extra_qubits":circuit.peak-base,
            "output_qubits":output_bits,"gates":dict(circuit.gates),
            "gate_count":sum(circuit.gates.values()),"policy":policy,
            "peak_event":circuit.peak_events[-1]}
