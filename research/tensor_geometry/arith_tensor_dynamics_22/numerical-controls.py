"""Small adversarial controls. Pass the research/tensor_geometry directory."""
import decimal as dc
import itertools
import json
import math
import pathlib
import subprocess
import sys


def controls(tg):
    # A low lattice exposes pivot and rounding effects that 160 bits hide.
    cases = [
        [d, *tail] for d in (2, 3, 5, 8)
        for tail in itertools.product(range(-5, 6), repeat=3)
    ]
    cases.extend([[5, -4, 2, -2, 1, -2], [9, 8, 7, 6, 5, 4], [99, 98, 99]])
    for exponent in (20, 70, 160):
        q = 1 << exponent
        cases.extend([[q, q-1, q-2, q-3, q-4],
                      [q, 1-q, q-1, 1-q], [q, q+1], [q, q]])
    script = r"""
    const gram=require('./arith_tensor_dynamics_20/gram.cjs');
    const interval=require('./arith_tensor_dynamics_21/interval.cjs');
    const ts=JSON.parse(require('fs').readFileSync(0));
    const {isqrt}=interval(40);
    const gs=ts.map(row=>{
        try{return gram(row.map(BigInt),row[0].length<5?4:160,isqrt);}
        catch(e){if(!/^unresolved pivot /.test(e.message))throw e; return null;}
    });
    const ss=[32,36,40].map(p=>{
      const {plan,S,R,exp,log,trig,bgPrecise,sqrtInt}=interval(p);
      const n=512;
      const a=Array.from({length:n},(_,k)=>BigInt((13*k*k+3*k)%101-50)*S/13n);
      const b=Array.from({length:n},(_,k)=>BigInt((11*k*k+2*k)%73-36)*S/17n);
      const f=plan(n).fft(a,b);
      const xs=[1,2,3,16,127,65535,654321,49213457];
      return {S,n,a,b,f,xs,table:xs.map(k=>[
           log(R(k)),sqrtInt(k),trig(R(k)),trig(R(k),true),
           exp(R(k%18)),bgPrecise(R(k))])};
    });
    console.log(JSON.stringify([gs,ss],(_,v)=>typeof v==='bigint'?v.toString():v));
    """
    run = subprocess.run(
        ['node', '-e', script], cwd=tg, text=True, capture_output=True, check=True,
        input=json.dumps([[str(x) for x in row] for row in cases]))
    gs, ss = json.loads(run.stdout)

    def spd(t):
        # Fraction-free Schur elimination in a dense symmetric matrix.
        a = [[t[abs(i-j)] for j in range(len(t))] for i in range(len(t))]
        prev = 1
        while a:
            p = a[0][0]
            if p <= 0:
                return False
            a = [[(p*x - a[i][0]*a[0][j])//prev
                  for j, x in enumerate(row[1:], 1)]
                 for i, row in enumerate(a[1:], 1)]
            prev = p
        return True

    accepted = nonspd = unresolved = 0
    for t, g in zip(cases, gs, strict=True):
        if g is None:
            unresolved += 1
            continue
        n = len(t)
        assert g['n'] == n
        A = 1 << (2*g['bits'])
        # Directly materialize each whole generator, then its outer product.
        u, v = t[:], [0] + t[1:]
        us = [u]
        for i in range(1, n):
            x, y = [0] + u[:-1], v
            d, e = x[i], y[i]
            root = math.isqrt((d*d-e*e)*A*A)
            a = d*A*A//root
            b = (1 if e >= 0 else -1)*(abs(e)*A*A//root)
            u = [(a*s-b*r)//A for s, r in zip(x, y)]
            v = [(a*r-b*s)//A for s, r in zip(x, y)]
            v[i] = 0
            us.append(u)
        entry = max(abs(t[abs(i-j)]*t[0] - sum(w[i]*w[j] for w in us))
                    for i in range(n) for j in range(n))
        assert n*entry <= int(g['spectralNumerator'])
        assert int(g['denominator']) == t[0]*(1 << g['bits'])
        shifted = [t[0] + int(g['spectralNumerator'])//t[0] + 1] + t[1:]
        assert spd(shifted)
        accepted += 1
        nonspd += not spd(t)

    # Independent high-precision transcendental and DFT spot checks. These
    # are numerical controls, not certified interval computations.
    dc.getcontext().prec = 100
    D = dc.Decimal
    pi = D('3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679')

    def cs(x):
        x = x.remainder_near(2*pi)
        c, s = D(1), x
        u, v = c, s
        for k in range(2, 138, 2):
            u *= -x*x / (k*(k-1))
            v *= -x*x / (k*(k+1))
            c, s = c+u, s+v
        return c, s

    def pvalue(w):
        # Alternative digamma evaluation by recurrence to Re z > 512,
        # followed by a separate asymptotic series using exact Bernoulli numbers.
        from fractions import Fraction as Q
        def mul(a, b):
            return a[0]*b[0]-a[1]*b[1], a[1]*b[0]+a[0]*b[1]
        def inv(a):
            x, y = a
            d = x*x+y*y
            return x/d, -y/d
        B = [Q(1)]
        for j in range(1, 37):
            B.append(-sum(math.comb(j+1,k)*v for k,v in enumerate(B))/(j+1))
        def psi(y):
            x = D(5)/4
            s = -sum(inv((x+j,y))[0] for j in range(512))
            x += 512
            a = inv((x,y))
            s += (x*x+y*y).ln()/2 - a[0]/2
            z = D(1), D(0)
            for j in range(2,37,2):
                z = mul(z,mul(a,a))
                s -= (z[0]*B[j].numerator)/(j*B[j].denominator)
            return s
        return psi(w/2)-psi(D(0))

    dft = transcendentals = 0
    for s in ss:
        S, n = int(s['S']), s['n']
        for x, row in zip(s['xs'], s['table'], strict=True):
            y = D(x)
            control = [y.ln(), y.sqrt(), *cs(y), D(x%18).exp(), pvalue(y)]
            for z, pair in zip(control, row, strict=True):
                lo, hi = map(int, pair)
                assert D(lo) <= z*S <= D(hi), (x,z,lo,hi)
                transcendentals += 1
        trig = [cs((2*pi*j)/n) for j in range(n)]
        f = s['f']
        for k in range(n):
            r, i = D(0), D(0)
            for j in range(n):
                c, v = trig[k*j%n]
                x, y = int(s['a'][j]), int(s['b'][j])
                r, i = r+c*x-v*y, i+c*y+v*x
            g = (r-int(f['a'][k]))**2 + (i-int(f['b'][k]))**2
            assert g <= int(f['err'])**2
            dft += 1
    return dict(attempts=len(gs), accepted=accepted, unresolved=unresolved,
                acceptedBeforeRepairNotSPD=nonspd, complexBins=dft, scalarChecks=transcendentals)


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Assertions must be enabled')
    print(json.dumps(controls(pathlib.Path(sys.argv[1]).resolve()), sort_keys=True))
