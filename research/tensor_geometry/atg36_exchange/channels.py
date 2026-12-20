"""Independent quantum cut and time-sharing certificates. No hardware needed."""
from fractions import Fraction as F
from itertools import product


def require(y):
    if not y:
        raise ValueError('invalid channel witness')


def min_mean(m, error):
    """Expected sent qubits on maximally mixed joint input, free classical messages."""
    error = F(error)
    require(type(m) is int and m>0 and 0<=error<=1)
    return 2*m*max(F(0),1-error/(1-F(1,4**m)))


def fidelity_upper(m, branches, shared_rank=1):
    """branches: pairs (normalized Choi probability, product of link dimensions)."""
    require(type(m) is int and m>0 and type(shared_rank) is int and shared_rank>=1)
    ps = [(F(p),n) for p,n in branches]
    require(sum(p for p,_ in ps)==1)
    require(all(p>=0 and type(n) is int and n>=1 for p,n in ps))
    return sum(p*min(1,F(shared_rank*n,4**m)) for p,n in ps)


def pauli_vectors(m):
    """Vectorize (X^a Z^b) tensor its inverse using real signed permutations."""
    n = 1<<m
    vectors = []
    for a,b in product(range(n),repeat=2):
        v = {}
        for i,j in product(range(n),repeat=2):
            sign = (-1)**(((i&b).bit_count()+((j^a)&b).bit_count())%2)
            v[(i^a,j^a,i,j)] = sign
        vectors.append(v)
    return vectors


def certify(m):
    require(1<=m<=4)
    n = 1<<m
    vv = pauli_vectors(m)
    sums = {}
    for index,v in enumerate(vv):
        require(len(v)==n*n and all(abs(z)==1 for z in v.values()))
        require(len({(a,b) for a,b,i,j in v})==n*n)
        require(len({(i,j) for a,b,i,j in v})==n*n)
        for u in vv[:index]:
            require(sum(z*u.get(k,0) for k,z in v.items())==0)
        for k,z in v.items():
            sums[k] = sums.get(k,0)+z
    # sum U_i = N*SWAP gives membership in the support of the Choi projector.
    require({k:z for k,z in sums.items() if z}==
            {(j,i,i,j):n for i,j in product(range(n),repeat=2)})
    frontier = []
    for error in (F(0),F(1,100),F(1,10),F(1,2),1-F(1,n*n),F(1)):
        cost = min_mean(m,error)
        p = cost/(2*m)
        score = fidelity_upper(m,[(1-p,1),(p,n*n)])
        require(1-score<=error and (not cost or 1-score==error))
        frontier.append([str(error),str(cost),str(score)])
    return dict(m=m,basis=len(vv),frontier=frontier)


def run():
    for m in range(1,17):
        for c in range(2*m+1):
            require(min_mean(m,1-F(2**c,4**m))<=c)
    return dict(pauli=[certify(m) for m in range(1,5)],chord_points=sum(2*m+1 for m in range(1,17)),
                reference=[dict(m=m,one_percent=str(min_mean(m,F(1,100))))
                           for m in (8,16,32,64,128)])


if __name__=='__main__':
    import json
    print(json.dumps(run(),sort_keys=True,indent=2))
