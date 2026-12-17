"""Generate manuscript numbers from exact integer receipts only."""
import json
from pathlib import Path
from decimal import Decimal, localcontext, ROUND_CEILING, ROUND_FLOOR
import sys

sys.stdout.reconfigure(newline="\n")
base=Path(__file__).resolve().parent
data=base/'receipts'
def read(name):
    return json.loads((data/(name+'.json')).read_bytes())
def sci(value,up=True):
    with localcontext() as ctx:
        ctx.rounding=ROUND_CEILING if up else ROUND_FLOOR
        a,b=format(value,'.3E').split('E')
        return a+r'\cdot10^{'+str(int(b))+'}'
def num(n):
    return f'{n:,}'.replace(',',r'\,')
def math(value):
    return '$'+value+'$'
def table(rows):
    return '\n'+'\n'.join(' & '.join(row)+r' \\' for row in rows)+'\n'
def macro(name,value):
    print(r'\newcommand{'+chr(92)+name+'}{'+value+'}')

with localcontext() as ctx:
    ctx.prec=100
    old=json.loads((base.parent/'arith_tensor_dynamics_18/boundary.json').read_bytes())
    best=Decimal(min(int(arm['repairUpper']) for row in old['rows'] for arm in row['arms']))/Decimal(old['scale'])
    runs=[read('medium'),read('high')]
    budgets=[]
    def scaled(r,key):
        return Decimal(r.get(key,0))/Decimal(r['S'])
    macro('FinalBound',sci(scaled(runs[-1],'total')))
    rows=[]
    for r in runs:
        bound=scaled(r,'total')
        rows.append([num(r['K']),num(r['P']),str(2*r['d']),num(r['n']),math(sci(bound)),math(sci(best/bound,False))])
    macro('ContinuumRows',table(rows))
    for label,keys in [('Diagonal transfer',['transfer']),('Coefficient widths',['widthCost']),
                       ('Interpolation',['interpolation']),('Image correction',['aliasLow','aliasHigh']),
                       ('Omitted prime modes',['tail']),('Total',['total'])]:
        row=[label]
        for r in runs:
            val=sum(scaled(r,k) for k in keys)
            row.append(math(sci(val)) if val else 'included above')
        budgets.append(row)
    macro('BudgetRows',table(budgets))
    campaigns=[]
    strict=[]
    diag=[]
    for T in (12,13,14,15,16):
        U=max(T,13)
        r=read('campaign'+str(U))[-1]
        if T>=13:
            campaigns.append([str(T),num(r['K']),num(r['primePowers']),str(r['blocked']['degree']),
                              num(r['blocked']['butterflies']),math(sci(Decimal(r['tail']['traceUpper'])/Decimal(r['scale'])))])
        g=read('grid'+str(U))
        w=read('window'+str(T))
        diag.append(Decimal(w['diagonal'])/Decimal(w['S']))
        assert g['input']==w['input']==r['smoother']
        bounds=[int(a['bound']) for a in g['lower'] if a['T']==T]
        assert len(bounds)==4
        strict.append([str(T)]+[math(sci(Decimal(b)/Decimal(g['S']),False)) if b else '---' for b in bounds]+
                      [math(str((Decimal(w['upper'])/Decimal(w['S'])).quantize(Decimal('0.001'),rounding=ROUND_CEILING)))])
    macro('CampaignRows',table(campaigns))
    macro('StrictRows',table(strict))
    macro('DiagonalBound',str(min(diag).quantize(Decimal('0.001'),rounding=ROUND_FLOOR)))
    timings=read('benchmarks')['runs']
    macro('TimingText','Under Node.js '+timings[0]['node']+', the cutoff ladders at $U=13,14,15$ and the single high-cutoff run at $U=16$ took '+
          ', '.join(str(Decimal(x['wallMs'])/1000) for x in timings)+' seconds, respectively. The largest reported process peak was '+
          num(max(x['maxRSS'] for x in timings))+r' KiB.')
