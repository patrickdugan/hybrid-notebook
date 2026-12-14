"""MT08 exact three-cut certificates. Small-grid integer arithmetic."""
import argparse, json, itertools as it
from fractions import Fraction as F
from mt07 import cl, old, bounds, p2

def positive_cap(a,b,c,d,e,f,U,T,W):
    return min(U,a*b*c),min(T,b*c*d*e),min(W,f*c*e)

def nuclear_budget(b,c,e,p,q):
    n=b*c*e;P=p*e;Q=q*b
    # Direct block trace-norm and rank bounds; also apply to complements.
    J=min(P,Q,p*q,P+Q-n+min(n-P,n-Q,(b*c-p)*(c*e-q)))
    assert max(0,P+Q-n)<=J<=min(P,Q)
    return J

def twolevel(a,r,f,s,n,P,Q,J):
    assert max(0,P+Q-n)<=J<=min(P,Q)
    return sorted([a*f]*J+[a*s]*(P-J)+[r*f]*(Q-J)+[r*s]*(n-P-Q+J),reverse=True)

def angle(a,b,c,d,e,f,U,T,W):
    U,T,W=positive_cap(a,b,c,d,e,f,U,T,W)
    p,r=divmod(U,a);q,s=divmod(W,f);m=max(a*s,f*r)
    return m*T+(a*f-m)*min(T,d*nuclear_budget(b,c,e,p,q))

def coupled(a,b,c,d,e,f,U,T,W):
    U,T,W=positive_cap(a,b,c,d,e,f,U,T,W);n=b*c*d*e
    p,r=divmod(U,a);q,s=divmod(W,f);P=p*e*d;Q=q*b*d
    J=d*nuclear_budget(b,c,e,p,q)
    v=twolevel(a,r,f,s,n,P,Q,J)
    A=([a]*P+([r]*(e*d) if r else []));A+=[0]*(n-len(A))
    B=([f]*Q+([s]*(b*d) if s else []));B+=[0]*(n-len(B))
    tail=[min(f*x,a*y) for x,y in zip(A[:T],B[:T])]
    tail_sum=sum(tail);k_sum=0;best=tail_sum
    for j in range(T):
        tail_sum-=tail[j];k_sum+=v[j];best=min(best,k_sum+tail_sum)
    return best

def complete(a,b,c,d,e,f,U,T,W):
    U,T,W=positive_cap(a,b,c,d,e,f,U,T,W)
    p,r=divmod(U,a);q,s=divmod(W,f)
    if not (p+1==b*c and q+1==c*e and r and s and b>=2 and e>=2):return None
    n=b*c*e
    # Apply the two-projection lemma to the two *low* rank-one eigenspaces.
    # Their extended projectors have ranks e,b, and nuclear overlap <= 1.
    vals=twolevel(r,a,s,f,n,e,b,1)
    return sum(sorted(vals*d,reverse=True)[:T])

def upper(a,b,c,d,e,f,U,T,W):
    U,T,W=positive_cap(a,b,c,d,e,f,U,T,W)
    S,R,Y=map(int,(x[T-1] for x in bounds(a,b,c,d,e,f,U,W)))
    H=min(old(a,b,c,d,e,f,U,T,W),S,R,Y)
    K=angle(a,b,c,d,e,f,U,T,W);C=coupled(a,b,c,d,e,f,U,T,W);J=complete(a,b,c,d,e,f,U,T,W)
    return H,K,C,J,min(H,C,J if J is not None else H)

def exact():
    counts=dict(profiles=0,previous_certified=0,angle_certified=0,coupled_certified=0,new_certified=0,strict_angle=0,strict_coupled=0,strict_complete=0,complete_cases=0,residual=0)
    gaps=[];example=None;tail_example=None;complete_example=None
    for a,b,c,d,e,f in it.product([2,3],[2,3],[2,3],[1,2,3],[2,3],[2,3]):
      for U,W,T0 in it.product(p2(a*b*c),p2(f*c*e),p2(b*c*d*e)):
        T=min(T0,b*c*d*e);L=cl(a,b,c,d,e,f,U,W,T)
        # MT07 used unclipped outer caps in old() (redundant caps have same effect).
        # For comparison use the same previous bound as the archived scan.
        S,R,Y=map(int,(x[T-1] for x in bounds(a,b,c,d,e,f,U,W)))
        H=min(old(a,b,c,d,e,f,U,T,W),S,R,Y)
        K=angle(a,b,c,d,e,f,U,T,W);C=coupled(a,b,c,d,e,f,U,T,W);J=complete(a,b,c,d,e,f,U,T,W)
        B=min(H,C,J if J is not None else H)
        assert L<=B and C<=K,(a,b,c,d,e,f,U,T,W,L,H,K,C,J,B)
        if J is not None:assert J==L
        counts['profiles']+=1;counts['previous_certified']+=H==L;counts['angle_certified']+=min(H,K)==L;counts['coupled_certified']+=min(H,C)==L;counts['new_certified']+=B==L;counts['strict_angle']+=K<H;counts['strict_coupled']+=C<min(H,K);counts['strict_complete']+=J is not None and J<min(H,C);counts['complete_cases']+=J is not None
        row=[a,b,c,d,e,f,U,T0,W,L,H,K,C,J,B]
        if H>L and B==L and example is None:example=row
        if H>L and min(H,K)>L and C==L and tail_example is None:tail_example=row
        if J==L and min(H,C)>L and complete_example is None:complete_example=row
        if B>L:gaps.append(row)
    counts['residual']=len(gaps)
    assert counts['profiles']==17681 and counts['previous_certified']==17618
    assert counts['new_certified']==17679 and counts['residual']==2
    assert all(x[:3]==[3,3,3] and x[4:7]==[3,3,16] and x[8]==16 and x[7]==16*x[3] and x[9]==126*x[3] and x[-1]==128*x[3] for x in gaps)
    return dict(status='PASS',fields='a b c d e f U T W coordinate previous angle coupled complete upper'.split(),**counts,example=example,tail_example=tail_example,complete_example=complete_example,gaps=gaps)

def algebra_checks():
    # Rational secant checks, no floating eigenvalue evaluations. For lambda_plus
    # <= y, y>=trace/2 and characteristic polynomial at y>=0 suffice.
    count=0
    for a,f in it.product(range(1,8),repeat=2):
      for r,s in it.product(range(a+1),range(f+1)):
        m=max(a*s,f*r)
        for k in range(13):
          t=F(k,12);tau=a*s+f*r+(a-r)*(f-s)*t*t;det=a*f*r*s
          y=m+(a*f-m)*t
          assert 2*y>=tau and y*y-tau*y+det>=0
          count+=1
    # Broader full-spectrum low-rank-one checks, unequal ratios included.
    import random
    rng=random.Random(20261214);full=0
    for _ in range(240):
      a,b,c,d,e,f=[rng.randint(2,5),rng.randint(2,4),rng.randint(1,4),rng.randint(1,4),rng.randint(2,4),rng.randint(2,5)]
      r=rng.randint(1,a-1);s=rng.randint(1,f-1);U=a*(b*c-1)+r;W=f*(c*e-1)+s;T=rng.randint(1,b*c*d*e)
      J=complete(a,b,c,d,e,f,U,T,W);L=cl(a,b,c,d,e,f,U,W,T)
      assert J==L;full+=1
    return dict(rational_angle_secant_cases=count,broader_full_spectrum_cases=full)

if __name__=='__main__':
    r=exact();r.update(algebra_checks());print(json.dumps(r,separators=(',',':')))
