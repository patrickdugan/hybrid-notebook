"""Contextual local Clifford proof admission over an identical ideal prefix."""
from dataclasses import dataclass
from collections import OrderedDict
from pathlib import Path
import itertools,sys
from fractions import Fraction
from functools import lru_cache
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from adapter import AliasBook,syntax,checker,ck

# Hermitian Pauli word, low qubit first. W=P Q = i^phase R.
LET="IXYZ"
def product(p,q):
    r=[];phase=0
    for a,b in zip(p,q,strict=True):
        if a=="I":r.append(b)
        elif b=="I":r.append(a)
        elif a==b:r.append("I")
        else:
            r.append(next(x for x in "XYZ" if x not in (a,b)))
            phase+=1 if a+b in ("XY","YZ","ZX") else 3
    return "".join(r),phase%4

@dataclass(frozen=True)
class Base:
    n:int
    axes:str
    epoch:str
    sites:tuple
    rotations:tuple
    def __post_init__(self):
        ck(type(self.n) is int and 1<=self.n<=8,"width")
        ck(type(self.axes) is str and len(self.axes)==self.n and set(self.axes)<=set("XYZ"),"preparation")
        ck(type(self.epoch) is str and self.epoch,"epoch")
        ck(type(self.sites) is tuple and len(self.sites)==self.n and len(set(self.sites))==self.n and all(type(i) is int and i>=0 for i in self.sites),"ordered sites")
        ck(type(self.rotations) is tuple and len(self.rotations)<=18,"bounded base")
        for g in self.rotations:
            ck(type(g) is tuple and len(g)==4,"immutable rotation")
            p,a,b,d=g
            ck(type(p) is str and len(p)==self.n and set(p)<=set(LET) and any(x!="I" for x in p),"Pauli")
            ck(all(type(x) is int for x in (a,b,d)) and 0<d<=13 and a*a+b*b==d*d,"exact rational rotation")

@dataclass(frozen=True)
class Tail:
    local_n:int
    wires:tuple
    gates:tuple
    def __post_init__(self):
        ck(type(self.wires) is tuple and len(self.wires)==self.local_n and len(set(self.wires))==self.local_n and all(type(q) is int and q>=0 for q in self.wires),"injective local wire map")
        ck(type(self.gates) is tuple and all(type(g) is tuple for g in self.gates),"immutable local gates")
        syntax(self.local_n,self.gates)
    def mapped(self,n):
        ck(all(q<n for q in self.wires),"mapped width")
        return tuple((g[0],*(self.wires[q] for q in g[1:])) for g in self.gates)

# U=(a I-i b P)/d. Under U† Q U, commuting words are unchanged;
# anticommuting words have coefficients (a²-b²)/d² and (2ab)/d²,
# with the sign of i P Q. The integer recurrence uses D=prod d².
class Recurrence:
    def __init__(self,base,memo=False):
        self.base=base;self.memo=memo;self.data={}
        self.den=[1]
        for _,a,b,d in base.rotations:self.den.append(self.den[-1]*d*d)
        self.visits=0;self.hits=0;self.root_calls=0
    def eval(self,i,q):
        k=(i,q)
        if self.memo and k in self.data:
            self.hits+=1
            return self.data[k]
        self.visits+=1
        if i==0:
            v=int(all(p=="I" or p==a for p,a in zip(q,self.base.axes,strict=True)))
        else:
            p,a,b,d=self.base.rotations[i-1];r,ph=product(p,q)
            if ph%2==0:v=d*d*self.eval(i-1,q)
            else:
                c=a*a-b*b;s=2*a*b*(1 if ph==3 else -1)
                v=(c*self.eval(i-1,q) if c else 0)+(s*self.eval(i-1,r) if s else 0)
        if self.memo:self.data[k]=v
        return v
    def root(self,q):
        self.root_calls+=1
        x=self.eval(len(self.base.rotations),q)
        ck(abs(x)<=self.den[-1],"expectation bound")
        return Fraction(x,self.den[-1])

# Independent exact statevector: Pauli action on computational-basis
# indices, with Gaussian integer amplitudes. No recurrence, float, or
# dense matrices. Normalization computed directly.
Z=(0,0);O=(1,0);I=(0,1)
add=checker.add;mul=checker.mul;conj=checker.conj
def neg(a):return (-a[0],-a[1])
def scale(a,k):return (a[0]*k,a[1]*k)
def pauli_apply(word,vec):
    out=[Z]*len(vec)
    for j,v in enumerate(vec):
        k=j;phase=(1,0)
        for q,p in enumerate(word):
            bit=(j>>q)&1
            if p=="X":k^=1<<q
            elif p=="Y":
                k^=1<<q;phase=mul(phase,(0,-1) if bit else I)
            elif p=="Z" and bit:phase=neg(phase)
        out[k]=mul(phase,v)
    return out
def initial(base):
    out=[]
    for j in range(1<<base.n):
        v=O
        for q,a in enumerate(base.axes):
            if (j>>q)&1:
                v=mul(v,O if a=="X" else I if a=="Y" else Z)
        out.append(v)
    return out
def prepared(base):
    v=initial(base)
    for p,a,b,d in base.rotations:
        w=pauli_apply(p,v)
        v=[add(scale(x,a),mul((0,-b),y)) for x,y in zip(v,w,strict=True)]
    den=sum(checker.norm2(x) for x in v)
    expected=(1<<sum(x!="Z" for x in base.axes))
    for p,a,b,d in base.rotations:expected*=d*d
    ck(den==expected and den>0,"exact statevector norm")
    return v,den
def direct_expectation(state,word):
    v,den=state;w=pauli_apply(word,v)
    s=checker.gsum(mul(conj(a),b) for a,b in zip(v,w,strict=True))
    ck(s[1]==0 and abs(s[0])<=den,"Hermitian expectation")
    return Fraction(s[0],den)

def positive_word(tail,n,word):
    p=checker.pullback(tail.mapped(n),word)
    return (-1 if p["negative"] else 1),p["letters"]

class Store:
    """Matched exact evaluators; all validation and miss computation charged.

    fresh: recursive base, no reuse.
    syntax: endpoint records by complete syntactic tail identity.
    certified: endpoint records by checked local block alias, with exact wire map.
    pulled: strongest root-level control, key the normalized pulled-back word.
    memo: pulled root records plus all completed base subproblem numerators.
    state: direct exact prepared state and pulled root records.
    Only the certified arm uses the Lean proof book. All contexts are immutable.
    """
    def __init__(self,mode,book=None,capacity=4096):
        ck(mode in ("fresh","syntax","certified","pulled","memo","state"),"mode")
        ck(mode!="certified" or type(book) is AliasBook,"verified book")
        ck(type(capacity) is int and capacity>0,"capacity")
        self.mode=mode;self.book=book;self.cap=capacity;self.data=OrderedDict()
        self.engines={};self.states={}
        self.stats=dict(requests=0,hits=0,misses=0,alias_requests=0,cross_spelling_hits=0,
                        pullbacks=0,writes=0,evictions=0,peak_entries=0,state_builds=0,state_expectations=0)
    def query(self,base,tail,word):
        ck(type(base) is Base and type(tail) is Tail and type(word) is str and len(word)==base.n and set(word)<=set(LET),"query contract")
        mapped=tail.mapped(base.n)
        s=self.stats;s["requests"]+=1
        src=(tail.local_n,tail.wires,tail.gates)
        sign=1;pulled=None
        if self.mode in ("pulled","memo","state"):
            sign,pulled=positive_word(tail,base.n,word);s["pullbacks"]+=1
            key=(base,"positive_pulled",pulled)
        else:
            canon=tail.gates
            if self.mode=="certified":
                k,cert=self.book.resolve((tail.local_n,tail.gates))
                ck(k[0]==tail.local_n,"local width")
                canon=k[1];s["alias_requests"]+=int(cert is not None)
            key=(base,"endpoint",tail.local_n,tail.wires,canon,word)
        if self.mode!="fresh" and key in self.data:
            value,producer=self.data[key];s["hits"]+=1
            s["cross_spelling_hits"]+=int(src!=producer)
            return sign*value
        s["misses"]+=1
        if pulled is None:
            sign,pulled=positive_word(tail,base.n,word);s["pullbacks"]+=1
        if self.mode=="state":
            if base not in self.states:
                self.states[base]=prepared(base);s["state_builds"]+=1
            value=direct_expectation(self.states[base],pulled);s["state_expectations"]+=1
        else:
            if base not in self.engines:self.engines[base]=Recurrence(base,self.mode=="memo")
            value=self.engines[base].root(pulled)
        # Endpoint stores include the signed result. Pulled-key stores use
        # positive Hermitian gauge and apply the current sign on retrieval.
        pulled_mode=self.mode in ("pulled","memo","state")
        stored=value if pulled_mode else sign*value
        if self.mode!="fresh":
            if len(self.data)==self.cap:self.data.popitem(last=False);s["evictions"]+=1
            self.data[key]=(stored,src);s["writes"]+=1;s["peak_entries"]=max(s["peak_entries"],len(self.data))
        return sign*value
    def snapshot(self):
        s=dict(self.stats,entries=len(self.data),base_calls=sum(e.root_calls for e in self.engines.values()),
               recurrence_visits=sum(e.visits for e in self.engines.values()),subproblem_hits=sum(e.hits for e in self.engines.values()),
               subproblem_entries=sum(len(e.data) for e in self.engines.values()))
        ck(s["requests"]==s["hits"]+s["misses"],"ledger")
        ck(s["base_calls"]+s["state_expectations"]==s["misses"],"miss ledger")
        ck(s["entries"]<=self.cap and s["cross_spelling_hits"]<=s["hits"],"capacity")
        if self.mode!="fresh":ck(s["writes"]==s["misses"] and s["writes"]-s["evictions"]==s["entries"],"publication")
        return s
