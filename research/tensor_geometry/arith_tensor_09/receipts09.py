"""Generate receipts or check supplied certificates against the prescribed fixtures."""
from functools import lru_cache
from pathlib import Path
import sys
import replay09
import layers09 as layers
import team09 as team
import restart09 as fresh
import ceilings09 as cap
from channels import Q, graph, cones, reference, scale, apply, tr, diagonal
from test08 import boundaries

EPS = Q(1,1000)
PAID = {'steered':(layers.steered,'7/8','7/8'),'links':(layers.links,'1/4','3/8')}


def same(a,b):
    assert graph.encode(a) == graph.encode(b)


@lru_cache(None)
def paid(name):
    fixture,d,C = PAID[name]
    p,h = fixture()
    return layers.compile_layers(p,h,d,C,EPS)


@lru_cache(None)
def private(mode):
    return team.compile_team(team.fixture(),mode,EPS)


@lru_cache(None)
def constrained():
    p,_ = layers.steered()
    cfg = cap.contract()
    c = cap.witness(paid('steered'))
    return dict(contract=cfg,certificate=c,**cap.check(p,cfg,c))


@lru_cache(None)
def readout(grouped):
    p,h = layers.steer_readout(grouped)
    return layers.compile_layers(p,h,'1/2','1/2',EPS)


def controls():
    # The AT-08 nonflat example checks all eight tape budgets internally,
    # along with every hidden split and the entire physical marginal.
    tape = boundaries.nonflat()
    assert len(tape['tapes']) == 8 and tape['weighted'] == Q(7,90)
    # The AT-07 disk family certifies a noncontractive mixed-direction menu.
    mixed = cones.bracket(*cones.rotation(True))
    assert mixed['gap'] == 0 and mixed['lower'] == Q(7,8)
    p,_ = layers.steered()
    nodes,x = graph.parse(p)
    branches = nodes['q'][2]['pay'][1]
    post = []
    for _,ks in branches:
        y = apply(ks,x)
        post.append(dict(prob=tr(y),conditional=reference(scale(1/tr(y),y),2)))
    assert post[1]['conditional'] != reference(x,2) != post[2]['conditional']
    # A rare paid observation can distinguish nearby inputs exactly.
    delta = Q(1,10**6)
    a = diagonal([1-delta,delta,0,0])
    b = diagonal([1-delta,0,0,delta])
    rare = branches[2][1]
    A,B = apply(rare,a),apply(rare,b)
    assert tr(A) == tr(B) == delta
    assert A == diagonal([0,delta,0,0]) and B == diagonal([0,0,0,delta])
    return dict(mixed_disk=mixed,nonflat=dict(tapes=tape['tapes'],weighted=tape['weighted'],
                source=tape['source']),paid_posteriors=post,
                rare=dict(probability=delta,normalized_separation=1,whole_difference=delta))


def generate():
    return dict(private_menu=team.fixture(),private={m:private(m) for m in team.MODES},
                fresh_menu=fresh.fixture(),fresh=fresh.compile_restart(fresh.fixture(),EPS),
                paid={name:dict(problem=fixture()[0],plane=layers.plane(fixture()[0]),**paid(name))
                      for name,(fixture,_,_) in PAID.items()},
                readout=[readout(i) for i in (False,True)],
                constrained=constrained(),controls=controls())


def verify(data):
    same(data['controls'],controls())
    task = team.fixture()
    same(task,data['private_menu'])
    assert set(data['private']) == set(team.MODES)
    for mode,row in data['private'].items():
        r = team.check(task,mode,row['certificate'])
        same(r,row)
        assert r['gap'] < EPS
    game = fresh.fixture()
    same(game,data['fresh_menu'])
    r = fresh.check(game,data['fresh']['certificate'])
    same(r,data['fresh'])
    assert r['gap'] < EPS
    for grouped,item in zip((False,True),data['readout'],strict=True):
        p,_ = layers.steer_readout(grouped)
        r = layers.verify(p,item['certificate'])
        same(item,dict(certificate=item['certificate'],**r))
        assert r['lower'] == (Q(7,50) if grouped else Q(1,2)) and r['gap'] < EPS
    assert set(data['paid']) == set(PAID)
    for name,(fixture,_,_) in PAID.items():
        p,_ = fixture()
        item = data['paid'][name]
        same(item['problem'],p)
        r = layers.verify(p,item['certificate'])
        u,_ = graph.upper(p,item['plane'])
        assert r['lower'] <= u <= r['upper'] and r['gap'] < EPS
        same(item,dict(problem=p,plane=item['plane'],certificate=item['certificate'],**r))
    p,_ = layers.steered()
    task = cap.contract()
    row = data['constrained']
    c = row['certificate']
    same(task,row['contract'])
    result = cap.check(p,task,c)
    same(row,dict(contract=task,certificate=c,**result))
    w = cap.adjusted(p,task['resources'],Q(14,15),[Q(0),Q(0)])
    assert graph.upper(w,layers.plane(w,True))[0] == 0
    assert result['lower'] <= Q(21,25) <= result['upper'] and result['gap'] < EPS


if __name__ == '__main__':
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name('EVIDENCE.json')
    verify(replay09.verify08.load(path)['cases'])
    print('PASS private, synchronized, paid and constrained certificates')
