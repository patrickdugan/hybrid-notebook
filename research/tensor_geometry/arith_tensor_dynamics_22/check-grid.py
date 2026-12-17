from fractions import Fraction as Q
from pathlib import Path
import sys,hashlib,json
if not __debug__:
    raise RuntimeError('Assertions must be enabled')
root = Path(sys.argv[1])
cache = Path(sys.argv[2])
def read(n):return json.loads((root/(n+'.json')).read_bytes())
def arctan(q,l):return sum(Q((-1)**j,(2*j+1)*q**(2*j+1)) for j in range(l))
pi = 16*arctan(5,51)-4*arctan(239,50)
def ex(x):
    t=s=Q(1)
    for j in range(1,401):
        t=t*x/j
        s=s+t
    return 1/s
for U in range(13,17):
    r=read('campaign'+str(U))[-1]
    g=read('grid'+str(U))
    sha=r['smoother']
    assert g['input']==sha
    blob=(cache/(sha+'.json')).read_bytes()
    assert hashlib.sha256(blob).hexdigest()==sha
    s=json.loads(blob)
    tail=s['tailRows'][-1]
    assert tail==r['tail']
    S=int(r['scale']);P=16*(16*U+9);L=Q(P,128)
    a=tail['mP']; K=tail['K']
    assert g['K']==K==s['K'] and int(g['S'])==S
    fac=1
    if U==16:
        # An alternate exact upper on |sin(pi t)|, nearest integer distance.
        B=10**16; best=0
        assert K%16==0 and a==14
        for k in range(K,2*K,16):
            prod=B
            for j in range(a+1):
                q=(16*U+9)*(4*j*j if j else 1)
                h=(k+8)%q
                u=22*min(h,q-h);v=7*q
                # sin(x) <= x - x^3/6 + x^5/120, polynomial increasing.
                den=120*v**5
                num=120*u*v**4-20*u**3*v**2+u**5+176*120*v**4
                bound=min(B,(B*num+den-1)//den)
                prod*=bound**(2 if j else 4)
            val=(prod*K**a)//(B**(2*a+4)*k**a)+1
            best=max(best,val)
        assert best*2**a<=B
        fac=Q(1,2**a)
        print('refined independent upper on blocks',best,'/',B)
    ratio=(5+4*a)*(Q(1,K)+Q(1,P*(5+(2 if U==16 else 4)*a)))
    req=(128*2*pi/L*int(tail['primeUpper'])*fac)**2 *ratio
    assert [(x['T'],x['m']) for x in g['lower']]==[(u,m) for u in [12,U] for m in [16,32,64,128]]
    for row in g['lower']:
        assert int(row['foldedCost'])**2>=req
        if U==16: assert int(row['envelope'])==S*fac
        assert row['n']==row['m']*row['T']+1
        if int(row['bound'])>0: assert row['certificate']['n']==row['n']
    curvature=sum(k*k*max(abs(int(lo)),abs(int(hi))) for k,(lo,hi) in enumerate(s['coefficients']))
    for T in ([12,13] if U==13 else [U]):
        w=read('window'+str(T));m=w['m']
        assert w['input']==sha and m==s['step_denominator']==64
        assert int(w['curvature'])>=curvature*4*pi*pi/(8*m*m*L**3)
        assert int(w['edge'])==max(abs(int(x)) for d in s['B'][m*(T-1):m*T+1] for x in d)
        gap=L-T-Q(9,16)
        assert int(w['alias'])>=2*S*ex(gap*Q(5,2))/((1-ex(L*Q(5,2)))*(1-ex(2*gap)))
        assert int(w['tail'])==int(tail['pointUpper'])
        assert int(w['upper'])==int(w['edge'])+int(w['curvature'])+2*(int(w['alias'])+int(w['tail']))
        assert w['strict'] and int(w['upper'])<int(w['diagonal'])==int(s['B'][0][0])
        print('OK',U,T)
