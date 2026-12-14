"""MT09 exact scalar certificate for the two residual profiles. Stdlib only."""
from fractions import Fraction as F
from math import isqrt
import json

B=F(97,28); A=9-2*B; C=B-3
N=12

def sqrt_upper(x,scale=10**12):
    assert x>=0
    n=isqrt(x.numerator*scale*scale//x.denominator)
    if F(n*n,scale*scale)<x:n+=1
    return F(n,scale)

def cubic(t): return B*t+A*t*t+C*t*t*t

def envelope(s1,s2):
    # Certificates for the exclusions of slack budgets in the proof.
    assert 10<s1<11 and 9<s2<10 and s1*s1<N*s2
    assert B>3*C>0 and A>0
    best=None;case=None;cases=0
    for k in range(10):
        for z in [0,1]:
            n=N-k-z
            s=s1-k;q=s2-k;D=n*q-s*s
            if D<0 or s<0 or s>n:continue
            if D>(n-1)*s*s or (n-1)*D>(n-s)**2:continue
            # x=(s-sqrt(D/(n-1)))/n, y=(s+(n-1)*sqrt(D/(n-1)))/n
            # sum(t_i^3) = k + (s^3+3s D+(n-2)D sqrt(D/(n-1)))/n^2.
            m3=k+(s**3+3*s*D+(n-2)*D*sqrt_upper(D/(n-1)))/(n*n)
            v=B*s1+A*s2+C*m3;cases+=1
            if best is None or v>best:best=v;case=[k,z]
    assert best is not None
    return best,case,cases

def small_m():
    # delta=2m-m^2/2.  Upper excess using maximal third moment at fixed S2
    # and sqrt(1-delta)<=1-delta/2.  Divide by m, obtain polynomial.
    # E/m= (5B/2-9)+(9-B)/4*m + C/2*m*(2-m/2)^2
    assert B*B>12 # B>2 sqrt(3)
    # Replace (2-m/2)^2 by 4 on 0<=m<=1/8.
    coefficient=F(5,2)*B-9+((9-B)/4+2*C)/8
    assert coefficient<0
    return str(coefficient)

def run():
    small=small_m(); worst=None;where=None; candidates=0;rects=0
    # Exact layer bound applies once m>=27/100: 128-4delta<=126.
    assert 2*F(27,100)-F(27,100)**2/2>F(1,2)
    # For m in [1/8,27/100], relax both caps monotonically on each rectangle.
    den=20000
    for i in range(den//8,27*den//100):
        l=F(i,den);h=F(i+1,den)
        v,case,count=envelope(10+F(3,2)*h,10-2*l+l*l/2)
        assert v<60,(l,h,v,case)
        candidates+=count;rects+=1
        if worst is None or v>worst:worst=v;where=[str(l),str(h),case]
    return dict(status='PASS',hermite_B=str(B),hermite_A=str(A),hermite_C=str(C),small_m_linear_excess_bound=small,rectangles=rects,feasible_stationary_patterns=candidates,maximum_rational_upper=str(worst),minimum_certified_margin=str(60-worst),worst_rectangle=where,retained_numerator=126,acceptance='14/27',repeated_numerator=252,repeated_acceptance='14/27')
if __name__=='__main__':print(json.dumps(run(),separators=(',',':')))
