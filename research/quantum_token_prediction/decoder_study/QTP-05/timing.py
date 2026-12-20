"""Warm prefix-to-pair latency with explicit recurrence and two inverse reads."""
from time import perf_counter_ns as ns
import platform
from evaluate import G, F, P, X, Y, train, fixture, local, np, json, OUT, recover

def trial(arm,w,g,pair):
    start=ns()
    h=[fixture.state(p) for p in pair]
    t=ns()
    if arm=='teacher':
        a=b=t
        pred=[np.argmax(fixture.scores(v)) for v in h]
    else:
        x=np.array(h)/fixture.SCALE
        a=ns()
        if arm!='direct':
            rot=np.exp(1j*np.array(G[arm])[:,None])
            phase=np.ones_like(rot)
            mem=np.tile(x[0],(8,1)).astype(complex)
            for _ in range(g):
                mem*=rot
                phase*=rot
            mem+=x[1]
            first=(mem*phase.conj()).real.mean(0)
            second=mem.real.mean(0)
            k=phase.real.mean()
            if 1-abs(k)>1e-10:
                x=np.array(recover(first,second,k,g,1.0))
            else:
                x=np.array([first,second])
        b=ns()
        pred=local(w,x).argmax(1)
    end=ns()
    return pred,[t-start,a-t,b-a,end-b,end-start]

if __name__=='__main__':
    rng=np.random.default_rng(50113)
    weights=[train.weights(F,i)['local'] for i in range(3001,3033)]
    arms=['A','B','C','zero','direct','teacher']
    samples={a:[] for a in arms}
    for i in range(-64,2048):
        j=2*int(rng.integers(1536))
        w=weights[i%32]
        g=i%64+1
        for arm in rng.permutation(arms):
            pred,v=trial(arm,w,g,P[j:j+2])
            pair=X[j:j+2]
            if arm=='zero' or (arm=='A' and g%32==0):
                pair=np.tile(pair.sum(0),(2,1))
            target=Y[j:j+2] if arm=='teacher' else local(w,pair).argmax(1)
            np.testing.assert_array_equal(pred,target)
            if i>=0: samples[arm].append(v)
    data={a:dict(zip(['prefix','scale','transport_and_inverse','score_and_decide','total'],
              (np.percentile(v,[50,95],axis=0)/1000).T.tolist())) for a,v in samples.items()}
    (OUT/'timing.json').write_text(json.dumps(data,indent=2)+'\n')
    print({a:v['total'] for a,v in data.items()})
