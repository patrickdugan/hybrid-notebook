"""CPU-only finite toy elliptic-curve key recovery and point-cipher decryption.

Only the fixed seven-element public curve over F_5 is supported. Canonical
point encoding is an exponentially large table in a general field. This
program supplies no scalable elliptic-curve arithmetic circuit or hardware
execution. The evaluator generates synthetic keys; the decoder sees only
public points and a pair of measured phase-bin integers.
"""
import argparse
import json
from pathlib import Path
import numpy as np

P = 5
A = 2
B = 1
ORDER = 7
BITS = 5
SIZE = 1 << BITS
POINTS = [None] + [(x,y) for x in range(P) for y in range(P)
                   if (y*y-x*x*x-A*x-B)%P == 0]
G = (0,1)
WORK = 8
SEED = 261208


def ck(ok, msg):
    if not ok:
        raise ValueError(msg)


def add(left,right):
    if left is None:
        return right
    if right is None:
        return left
    x,y = left
    u,v = right
    if x == u and (y+v)%P == 0:
        return None
    slope = ((3*x*x+A)*pow(2*y,-1,P) if left == right
             else (v-y)*pow(u-x,-1,P))%P
    z = (slope*slope-x-u)%P
    return z, (slope*(x-z)-y)%P


def neg(point):
    return None if point is None else (point[0],(-point[1])%P)


def mul(k, point):
    ck(type(k) is int and k>=0,"nonnegative integer")
    out = None
    while k:
        if k&1:
            out = add(out,point)
        point = add(point,point)
        k >>= 1
    return out


def translation(point):
    # Canonical coordinate order, not discrete-log/exponent order.
    # The unused eighth codeword is fixed.
    perm = np.array([POINTS.index(add(x,point)) for x in POINTS]+[7])
    ck(sorted(perm.tolist())==list(range(WORK)),"permutation")
    return perm


def coherent(public):
    # Two five-bit exponent registers and the three-bit point register.
    # Calculate the full declared logical circuit by a direct Fourier transform.
    state = np.zeros((SIZE,SIZE,WORK),complex)
    for u in range(SIZE):
        for v in range(SIZE):
            state[u,v,POINTS.index(add(mul(u,G),mul(v,public)))]=1/SIZE
    state = np.fft.fft2(state,axes=(0,1))/SIZE
    return np.sum(abs(state)**2,axis=2)


def iterative(point, initial):
    # One measured control and three retained work bits. Branches contain
    # unnormalized work amplitudes; norm squared is branch probability.
    # Measurement order is least significant output bit first.
    states = {0: initial}
    for l in range(BITS):
        perm = translation(mul(2**(BITS-1-l),point))
        new = {}
        for prefix,w in states.items():
            shifted = np.empty_like(w)
            shifted[perm] = w
            correction = np.exp(-2j*np.pi*prefix/(2**(l+1)))
            for bit in (0,1):
                new[prefix+(bit<<l)] = (w+(-1)**bit*correction*shifted)/2
        states = new
    return states


def recycled(public):
    initial = np.eye(WORK,dtype=complex)[0]
    prob = np.zeros((SIZE,SIZE))
    for x,w in iterative(G,initial).items():
        for y,v in iterative(public,w).items():
            prob[x,y] = np.vdot(v,v).real
    return prob


def decode(x,y,public):
    # Single predeclared rounding rule; never search alternative candidates.
    k = (x*ORDER+SIZE//2)//SIZE%ORDER
    ell = (y*ORDER+SIZE//2)//SIZE%ORDER
    if not k:
        return "zero_denominator",None
    candidate = ell*pow(k,-1,ORDER)%ORDER
    if mul(candidate,G)!=public:
        return "verification_reject",None
    return "verified",candidate


def decrypt(candidate,cipher):
    R,S = cipher
    return add(S,neg(mul(candidate,R)))


def evaluate(prob, public, cipher, message):
    out = {"verified":0.0,"verification_reject":0.0,"zero_denominator":0.0}
    decryption = 0.0
    for x in range(SIZE):
        for y in range(SIZE):
            status,candidate = decode(x,y,public)
            out[status] += float(prob[x,y])
            if status=="verified":
                ck(decrypt(candidate,cipher)==message,"cipher plaintext mismatch")
                decryption += float(prob[x,y])
    ck(abs(sum(out.values())-1)<1e-12,"probability accounting")
    ck(abs(decryption-out["verified"])<1e-12,"decryption accounting")
    return {**out,"verified_plaintext":decryption}


def run():
    ck(len(POINTS)==ORDER and mul(ORDER,G) is None,"public curve")
    ck(len({mul(i,G) for i in range(ORDER)})==ORDER,"generator")
    for T in POINTS:
        translation(T)
    rows=[]; rng=np.random.default_rng(SEED)
    for d in range(1,ORDER):
        # Evaluator-only key and synthetic message generation. No key input
        # is supplied to the oracle constructor or to decode().
        public=mul(d,G)
        nonce=3
        message=G
        cipher=(mul(nonce,G),add(message,mul(nonce,public)))
        c=coherent(public)
        v=recycled(public)
        sham=np.outer(c.sum(axis=1),c.sum(axis=0))
        tv=float(np.sum(abs(c-v))/2)
        ck(tv<1e-12,"coherent/recycled parity")
        ck(abs(c.sum()-1)<1e-12 and abs(v.sum()-1)<1e-12,"normalization")
        a=evaluate(c,public,cipher,message)
        b=evaluate(v,public,cipher,message)
        s=evaluate(sham,public,cipher,message)
        ck(abs(a["verified"]-b["verified"])<1e-12,"key recovery parity")
        sample=[]
        for z in rng.choice(SIZE*SIZE,size=32,p=(v/v.sum()).flatten()):
            x,y=divmod(int(z),SIZE)
            status,candidate=decode(x,y,public)
            recovered=decrypt(candidate,cipher) if status=="verified" else None
            if status=="verified":
                ck(candidate==d and recovered==message,"sampled recovery")
            sample.append({"x":x,"y":y,"status":status,"candidate":candidate,"plaintext":recovered})
        rows.append({"evaluator_private_scalar":d,"public_point":public,"toy_ciphertext":cipher,
                     "evaluator_plaintext":message,"distribution_tv":tv,
                     "coherent":a,"recycled":b,"fresh_work_reset_sham":s,
                     "simulated_samples":sample})
    return {"schema":"toy-ec-notebook-v1","scope":"synthetic F_5 curve only; finite table simulation",
            "curve":{"p":P,"a":A,"b":B,"point_order":ORDER,"base":G,"encoding":POINTS,"unused_encoding":7},
            "precision_bits_per_phase":BITS,"width":{"two_register_coherent":13,"sequential_coherent":8,
              "single_recycled_control":4},"width_reduction_vs_two_register":9/13,
            "width_reduction_vs_sequential":.5,
            "max_distribution_tv":max(row["distribution_tv"] for row in rows),
            "rows":rows,"cpu_only":True,"qpu_seconds":0,
            "limits":"Logical widths exclude native synthesis overhead; no native gate counts or QPU fidelity measured. The classical public table and exhaustive toy search are trivial. Single-control semiclassical phase estimation is established prior art."}


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out",type=Path,required=True)
    a=p.parse_args();r=run()
    a.out.parent.mkdir(parents=True,exist_ok=True)
    a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+"\n")
    print(json.dumps({"max_distribution_tv":r["max_distribution_tv"],
        "width":r["width"],"rows":[{"d":x["evaluator_private_scalar"],
        "coherent":x["coherent"]["verified"],"recycled":x["recycled"]["verified"],
        "reset":x["fresh_work_reset_sham"]["verified"],
        "decryption":x["recycled"]["verified_plaintext"]} for x in r["rows"]]}))
