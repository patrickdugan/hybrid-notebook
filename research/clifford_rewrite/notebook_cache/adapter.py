"""Proof-gated ideal Pauli boundary records for the small Clifford checker.

This is a CPU reference adapter, not the IX-59/69 production journal. No
hardware results, calibration, non-unitary circuits, or arbitrary input states.
The trusted in-process Python runtime must not be modified by callers.
"""
from dataclasses import dataclass
from collections import OrderedDict
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import sys
from time import perf_counter_ns
from types import MappingProxyType

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import checker

KIND = "ideal_normalized_hermitian_pauli_v1"
def ck(ok,msg):
    if not ok:
        raise ValueError(msg)

def syntax(n,gates):
    # Never resolve a digest in isolation; exact operands and list order bind
    # the proof. Validation refuses unsupported gates and exceeds-bound inputs.
    gs=[list(g) for g in gates]
    checker.validate({"n":n,"original":gs,"rewritten":gs})
    return (n,tuple(tuple(g) for g in gs))

@dataclass(frozen=True)
class Context:
    n: int
    sites: tuple[int,...]
    axes: str
    epoch: str
    kind: str = KIND
    def __post_init__(self):
        ck(type(self.n) is int and 1<=self.n<=checker.MAX_QUBITS,"context width")
        ck(type(self.sites) is tuple and len(self.sites)==self.n and
           all(type(q) is int and q>=0 for q in self.sites) and
           len(set(self.sites))==self.n,"ordered site map")
        ck(type(self.axes) is str and len(self.axes)==self.n and set(self.axes)<=set("XYZ"),"product positive eigenstate")
        ck(type(self.epoch) is str and bool(self.epoch),"immutable epoch identity")
        ck(self.kind==KIND,"only ideal normalized Pauli records")

class AliasBook:
    """Immutable direct equivalence classes for a single trusted CPU process.

    Build from the actual circuit pairs; do not load booleans, candidate
    tables, a caller-supplied proof status or a historical receipt as authority.
    No aliases publish until the complete batch of generated declarations
    has passed the existing Lean kernel. Multiple sources may point to one
    representative; conflicting aliases/chains are refused.
    """
    def __init__(self, candidates):
        start=perf_counter_ns()
        ids=set();proposals={};roots=set();rows=[];decls=[]
        for case in candidates:
            name=case["id"]
            ck(type(name) is str and name.isidentifier() and name.isascii() and name not in ids,"case id")
            ids.add(name)
            obj=json.loads(json.dumps(case["input"]))
            result=checker.analyze(obj)
            status=result["status"]
            if status.startswith("CANDIDATE_"):
                decls.append(checker.declaration(obj,result,"admit_"+name))
            if status=="CANDIDATE_EQUIVALENT":
                a=syntax(obj["n"],obj["original"])
                b=syntax(obj["n"],obj["rewritten"])
                roots.add(b)
                if a!=b:
                    ck(a not in proposals or proposals[a][0]==b,"conflicting direct aliases")
                    proposals[a]=(b,name)
            rows.append({"id":name,"input":obj,"result":result})
        ck(not roots.intersection(proposals),"alias chains forbidden")
        source=checker.HEADER+"\n".join(decls)
        # The actual kernel is called even when a matching historical receipt
        # exists. An exception stops construction before publication.
        prepared=perf_counter_ns()
        log=checker.verify_declarations(source) if decls else ""
        finished=perf_counter_ns()
        for row in rows:
            if row["result"]["status"].startswith("CANDIDATE_"):
                checker.promote(row["result"])
        self._aliases=MappingProxyType(proposals)
        self.records=tuple(rows)
        self.source=source
        self.kernel_log=log
        self.certificate_sha256=hashlib.sha256(source.encode()).hexdigest()
        self.preflight_ns=prepared-start
        self.kernel_ns=finished-prepared
        self.setup_ns=perf_counter_ns()-start

    def resolve(self,key):
        return self._aliases.get(key,(key,None))

    @property
    def alias_count(self):
        return len(self._aliases)

class PrefixStore:
    """Cache normalized integer leaf expectations; scale only at the caller.

    Fresh and syntax arms use the same exact evaluator and contexts. The
    certified arm admits only direct, verified aliases. A miss evaluates
    the *requested* syntax, so the comparison does not silently shorten it.
    FIFO eviction publishes only completed exact values.
    """
    def __init__(self,mode,book=None,capacity=4096):
        ck(mode in ("fresh","syntax","certified"),"mode")
        ck(type(capacity) is int and capacity>0,"capacity")
        ck(mode!="certified" or isinstance(book,AliasBook),"verified alias book required")
        self.mode=mode
        self.book=book
        self.capacity=capacity
        self._data=OrderedDict()
        self.stats={k:0 for k in ("requests","lookups","hits","misses","evaluations",
                "gate_steps","writes","evictions","alias_requests","cross_spelling_hits","peak_entries")}
    def query(self,context,gates,observable):
        ck(type(context) is Context,"exact context required")
        ck(type(observable) is str and len(observable)==context.n and
           set(observable)<=set("IXYZ"),"observable in Hermitian gauge")
        original=syntax(context.n,gates)
        canonical,cert=self.book.resolve(original) if self.mode=="certified" else (original,None)
        key=(context,canonical,observable)
        s=self.stats;s["requests"]+=1
        s["alias_requests"]+=int(cert is not None)
        if self.mode!="fresh":
            s["lookups"]+=1
            if key in self._data:
                value,created=self._data[key]
                s["hits"]+=1;s["cross_spelling_hits"]+=int(created!=original)
                return value
        s["misses"]+=1
        value=checker.product_expectation(checker.pullback(original[1],observable),context.axes)
        ck(value in (-1,0,1),"normalized expectation")
        s["evaluations"]+=1;s["gate_steps"]+=len(original[1])
        if self.mode!="fresh":
            ck(key not in self._data,"duplicate publication")
            if len(self._data)==self.capacity:
                self._data.popitem(last=False);s["evictions"]+=1
            self._data[key]=(value,original)
            s["writes"]+=1;s["peak_entries"]=max(s["peak_entries"],len(self._data))
        return value

    def numerator(self,context,gates,observable,denominator):
        # IX-59-style raw numerators are representation-scale dependent.
        # Preserve the caller's declared positive integer scale, never the
        # original representative's scale or unnormalized matrix amplitude.
        ck(type(denominator) is int and denominator>0,"positive integer scale")
        return denominator*self.query(context,gates,observable)

    def contract(self,context,gates,terms):
        # A rational linear combination of boundary observables, e.g. the
        # fully retained terms at a finite Heisenberg separator. The caller
        # supplies these coefficients; this adapter is not an outer solver.
        result=Fraction(0)
        for weight,word in terms:
            ck(type(weight) in (Fraction,int),"exact rational coefficient")
            result+=weight*self.query(context,gates,word)
        return result

    def snapshot(self):
        s=dict(self.stats,retained_entries=len(self._data))
        ck(s["requests"]==s["hits"]+s["misses"] and s["misses"]==s["evaluations"],"query ledger")
        ck(s["cross_spelling_hits"]<=s["hits"] and s["retained_entries"]<=self.capacity,"cache ledger")
        if self.mode!="fresh":
            ck(s["lookups"]==s["requests"] and s["writes"]==s["misses"] and s["writes"]-s["evictions"]==len(self._data),"publication ledger")
        else:
            ck(s["lookups"]==s["writes"]==s["evictions"]==len(self._data)==0,"fresh ledger")
        return s
