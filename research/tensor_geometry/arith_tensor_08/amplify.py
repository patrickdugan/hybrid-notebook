"""A rational sealed-state amplifier with two delimiters and no public sample."""
from fractions import Fraction as Q
from itertools import product
from channels import blind, graph


def amplify(initial,letters,accept,cut):
    n = len(initial)
    assert n and len(accept) == n and sum(initial) == 1 and min(initial) >= 0
    assert all(0 <= p <= 1 for p in accept) and 0 < cut < 1
    assert letters and not {'check','end','!','accept'}.intersection(letters)
    assert all(type(v) in (int,Q) for v in [*initial,*accept,cut])
    assert all(len(P) == n and all(len(row) == n and sum(row) == 1 and
               all(type(p) in (int,Q) and p >= 0 for p in row) for row in P)
               for P in letters.values())
    minus,rest,yes,no = range(n,n+4)
    N = n+4
    start = [Q(x,2) for x in initial]+[Q(1,2),0,0,0]
    def unit(i):
        return [int(i == j) for j in range(N)]
    def mix(t,x,y):
        return [t*a+(1-t)*b for a,b in zip(x,y,strict=True)]
    out = {letter:[list(r)+[0]*4 for r in M]+[unit(i) for i in range(n,N)]
           for letter,M in letters.items()}
    for cmd in ('check','end'):
        end = cmd == 'end'
        reject = start if end else unit(rest)
        pos = unit(yes) if end else list(initial)+[0]*4
        neg = unit(no) if end else unit(minus)
        rows = [mix(x,pos,reject) for x in accept]
        out[cmd] = rows+[mix(cut,neg,reject),reject,unit(yes),unit(no)]
    return start,out,unit(yes)


def expression(initial,letters,accept,cut,word):
    """Independent block formula. Only completed end-delimited trials contribute."""
    live,win,lose = Q(1),Q(0),Q(0)
    x = y = Q(1,2)
    part = []
    for letter in word:
        if letter not in ('check','end'):
            part.append(letter)
            continue
        x *= blind.chance(initial,letters,accept,part)
        y *= cut
        part = []
        if letter == 'end':
            win += live*x
            lose += live*y
            live *= 1-x-y
            x = y = Q(1,2)
    assert win+lose+live == 1
    return win,lose


def regression():
    results = {}
    for label,p in [('low',Q(1,2)),('high',Q(3,4))]:
        a = ([1,0],{'x':[[1-p,p],[1-p,p]]},[0,1],Q(1,2))
        b = amplify(*a)
        menu = blind.compile_pfa(*b)
        tested = 0
        for length in range(6):
            for word in product(b[1],repeat=length):
                yes,no = expression(*a,word)
                assert yes == blind.chance(*b,word)
                if label == 'low':
                    assert yes <= no
                if length <= 2:
                    assert graph.execute(menu,blind.program(word))['score'] == yes
                tested += 1
        # k tests of a strict word per trial, then geometric repetition.
        x,y = p**8/2,Q(1,2)**9
        score = x/(x+y)*(1-(1-x-y)**128)
        assert (score > Q(9,10)) == (label == 'high')
        results[label] = dict(menu=menu,words=tested,score=score,limit=x/(x+y))
    return results
