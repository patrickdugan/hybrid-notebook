"""Menus and certificates remain separate inputs to the checkers."""
from channels import Q, blind, cones, graph, modulus, scale, eye, diagonal, mat, mul, adj
from compiler08 import compile_menu
import regions


def spec(levels,rules,d='1/8',eps='1/1000'):
    return dict(levels=levels,rules=rules,min_fee=d,max_fee=d,eps=eps)


def cool():
    # One coherent row and a hidden reset ensemble, exact reset mass 15/16.
    rows = [eye(2,Q(1,4))]
    for i in range(2):
        for a in blind.amplitudes(Q(15,16)):
            rows.append(mat([[a*int(j == i) for j in range(2)],[0,0]]))
    return dict(kind='A',charge=eye(2,0),branches=[['q',rows]])


def entangled():
    v = mat([[1],[0],[0],[1]])
    rho = scale(Q(1,2),mul(v,adj(v)))
    # Observed alternatives are win, retry and flagged rejection.
    half = [diagonal([0,'1/2'])]*2
    read = dict(kind='A',charge=eye(2,Q(7,8)),
                branches=[['win',[diagonal([1,0])]],['q',half],['lost',half]])
    p = dict(reference=2,input=rho,start='q',nodes=dict(
        q=dict(A=2,B=1,actions=dict(cool=cool(),read=read),stop={}),
        win=dict(A=2,B=1,actions={},stop=dict(accept=eye(4))),
        lost=dict(A=2,B=1,actions={},stop={})))
    rules = {'0':dict(kind='choi',block=1,H=diagonal(['15/16',0]))}
    cfg = spec(dict(q=0,win=0,lost=0),rules,'7/8')
    prices = dict(q=Q(1,8),win=1,lost=0)
    return p,cfg,singleton(p,prices)


def singleton(p,prices):
    nodes,_ = graph.parse(p)
    planes = {s:[eye(n,prices[s])] for s,(n,_,_) in nodes.items()}
    rows = {s:[[name,list(index),[1]] for name,index,_ in graph.demands(node,planes)]
            for s,node in nodes.items()}
    return dict(pin=graph.digest(p),planes=planes,mixtures=rows)


def hybrid():
    p,disk,_ = cones.rotation()
    a = p['nodes'].pop('a')
    p['nodes']['q'] = a
    p['start'] = 'q'
    a['actions']['turn']['branches'][0][0] = 'q'
    a['actions']['cool'] = cool()
    p['input'] = [['1/2',['3/20','1/5']],[['3/20','-1/5'],'1/2']]
    # Pull back X,Y through a 1/16 identity + diagonal preparation.
    disk['pin'] = graph.digest(p)
    for field in ('disks','transfers'):
        disk[field] = {'q':disk[field]['a']}
    disk['transfers']['q']['cool'] = [[0,0,0],[['1/16',0,'1/16']]]
    cfg = spec(dict(q=0),{'0':dict(kind='hybrid',block=1,H=diagonal(['15/16',0]))})
    return p,cfg,disk


def alternating():
    f = Q(1,4)
    p = blind.compile_pfa([1,0],dict(mix=[[1-f,f],[f,1-f]]),[0,1])
    q = p['nodes']['q']
    action = q['actions'].pop('mix')
    p['nodes']['b'] = dict(A=2,B=1,stop={},actions=dict(mix=action))
    # Identity on probabilities, dephasing on the joint density.
    q['actions']['wait'] = dict(kind='A',charge=eye(2,0),
                                branches=[['b',[diagonal([1,0]),diagonal([0,1])]]])
    cfg = spec(dict(q=0,b=0),{'0':dict(kind='support')})
    return p,cfg


def suite():
    out = {}
    def run(name,p,c,n,**kw):
        r = compile_menu(p,c,n,**kw)
        assert r['status'] == 'CERTIFIED' and 'rate' in r['certificate'], name
        out[name] = dict(problem=p,**r)
    p,c,z = entangled()
    run('entangled',p,c,40)
    run('short',p,c,4,planes=z)
    p,c,z = hybrid()
    run('hybrid',p,c,1,disk=z)
    p,c = alternating()
    run('alternating',p,c,25)
    for mixed in [False,True]:
        p,disk,_ = cones.rotation(mixed)
        cfg = spec({s:int(s=='a') for s in p['nodes']},
                   {'1':dict(kind='phase'),**({'0':dict(kind='down')} if mixed else {})})
        run('mixed' if mixed else 'rotation',p,cfg,2 if mixed else 0,disk=disk)
    old = modulus.retry()
    p = old['problem']
    c = spec(dict(q=0,again=1,won=0),{str(i):dict(kind='down') for i in range(2)})
    run('retry',p,c,130)
    run('retry_planes',p,c,21,planes=singleton(p,dict(q='3/4',won=1,again='3/4')))
    out['retry']['parent_depth'] = old['proof']['depth']
    for name in ('lobes','qutrit'):
        p,c = getattr(regions,name)()
        out[name] = dict(problem=p,certificate=c,**regions.verify(p,c))
    return out
