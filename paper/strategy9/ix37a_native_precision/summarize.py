"""Validate directed boxes, preserve raw repetitions and summarize timings."""
import argparse, hashlib, json, statistics as st
from collections import Counter
from pathlib import Path

def parse(path):
    rows={}; refs={};boxes={};raw=[]
    for line in Path(path).read_text().splitlines():
        k,id,*a=line.split();v=rows.setdefault(id,{'runs':[]})
        if k=='R':
            q,lo,hi,D=map(int,a);refs[id,q]=(lo,hi,D);raw.append(line+'\n')
        elif k=='B':
            q,*b=map(int,a);boxes[id,q]=b
        elif k=='C':
            v.update(dict(zip(['type','bits','bound','prep','roots','cal','fl','fu','cu','bu'],[a[0],*map(int,a[1:])])))
        elif k=='T':
            rep,build,boughtbuild,bought,quotes,prefix,internal,*t=map(int,a);assert len(t)%4==0;n=len(t)//4
            v['runs'].append(dict(rep=rep,build=build,boughtbuild=boughtbuild,bought=bought,quotes=quotes,prefix=prefix,internal=internal,**{s:t[i*n:(i+1)*n] for i,s in enumerate(['forward','screen','cache','controller'])}))
        else:raise ValueError(k)
    assert refs.keys()==boxes.keys()
    maxrad=0
    for (lo,hi,D),b in ((refs[k],v) for k,v in boxes.items()):
        for l,h in [b[:2],b[2:]]:
            assert l<=lo<=hi<=h and 100*(h-l)<=D
            maxrad=max(maxrad,(h-l)/(2*D))
    h=14695981039346656037
    for c in ''.join(raw).encode():h=((h^c)*1099511628211)&((1<<64)-1)
    for v in rows.values():
        med={a:st.median(sum(r[a])+(r['build'] if a=='cache' else 0) for r in v['runs']) for a in ['forward','screen','cache','controller']}
        v['warm_ns']=med;v['warm_with_prep_ns']={a:x+v['prep']+(v['cal'] if a=='controller' else 0) for a,x in med.items()};v['cold_ns']={a:x+v['roots'] for a,x in v['warm_with_prep_ns'].items()}
        n=len(v['runs'][0]['forward']);v['prefix_cache_ratio']={k:st.median((r['build']+sum(r['cache'][:k]))/max(1,sum(r['forward'][:k])) for r in v['runs']) for k in range(1,n+1)}
    return rows,refs,{'queries':len(refs),'reference_fnv64':f'{h:016x}','reference_sha256':hashlib.sha256(''.join(raw).encode()).hexdigest(),'max_radius':maxrad}

def summary(rows):
    d={};arms=['forward','screen','cache','controller']
    d['cases']=len(rows);d['types']=dict(Counter(v['type'] for v in rows.values()));d['reps']=sum(len(v['runs']) for v in rows.values());d['controller_buys']=sum(r['bought'] for v in rows.values() for r in v['runs']);d['quote_violations']=sum(r['quotes'] for v in rows.values() for r in v['runs']);d['paired_prefix_violations']=sum(r['prefix'] for v in rows.values() for r in v['runs']);d['internal_quote_prefix_violations']=sum(r['internal'] for v in rows.values() for r in v['runs']);d['timed_prefixes']=sum(len(r['forward']) for v in rows.values() for r in v['runs']);
    for f in ['warm_ns','warm_with_prep_ns','cold_ns']:
        d[f]={a:{'wins':sum(v[f][a]<v[f]['forward'] for v in rows.values()),'aggregate_ratio':sum(v[f][a] for v in rows.values())/sum(v[f]['forward'] for v in rows.values()),'median_case_ratio':st.median(v[f][a]/max(1,v[f]['forward']) for v in rows.values())} for a in arms[1:]}
    return d

def main():
    p=argparse.ArgumentParser();p.add_argument('file');p.add_argument('--parent',type=Path);p.add_argument('--out',type=Path);a=p.parse_args();rows,refs,check=parse(a.file)
    if a.parent:
        j=json.loads(a.parent.read_text());expected={}
        for q in j['toy']:expected[f"toy-{q['fixture']}",q['radius']]=(*map(int,q['exact_box']),int(q['denominator']))
        for g in j['synthetic']:
            for i,q in enumerate(g['queries']):expected[f"synth-{g['m']}-{g['family']}",i]=(*map(int,q['exact_box']),int(q['denominator']))
        assert refs==expected,'archived exact intervals differ';check['parent_exact_matches']=len(refs)
    by={k:summary({i:v for i,v in rows.items() if i.startswith(k+'-')}) for k in sorted({i.split('-')[0] for i in rows})}
    result={'checks':check,'summary':by,'cases':rows};print(json.dumps({'checks':check,'summary':by},indent=2))
    if a.out:a.out.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
