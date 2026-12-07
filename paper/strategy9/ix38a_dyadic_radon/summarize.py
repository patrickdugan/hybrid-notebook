"""Check native Radon receipts and preserve measured repetitions."""
import argparse
import hashlib
import json
import statistics as st
from pathlib import Path
from fixtures import toy_cases, synthetic, controls, parent

ARMS = ['direct_real','direct_raw','aggregated_real','aggregated_raw','radon_full','radon_planned','radon_shared']
FIELDS = 'direct leaf part merge merge_add agg agg_scan fold plan slots pointslots peak nodes depth groups reuse_bins reuse_hits sources'.split()

def digest(h):
    return hashlib.sha256(h.encode()).hexdigest()

def parse(path, mode, reps):
    rows, hs = {}, {}
    for line in Path(path).read_text().splitlines():
        kind, name, *rest = line.split()
        row = rows.setdefault(name, {'runs':[]})
        if kind=='C':
            assert 'L' not in row
            row.update(dict(zip(['L','cells','directions','digest'],map(int,rest))))
        elif kind=='H':
            j,*h=map(int,rest); assert (name,j) not in hs
            hs[name,j]=h
        elif kind=='T':
            r,*nums=map(int,rest); n=len(ARMS)
            assert len(nums)==n+n*len(FIELDS)
            row['runs'].append({'rep':r,'ns':dict(zip(ARMS,nums[:n])), 'work':{arm:dict(zip(FIELDS,nums[n+i*len(FIELDS):n+(i+1)*len(FIELDS)])) for i,arm in enumerate(ARMS)}})
        else:raise ValueError(kind)
    for row in rows.values():
        assert [r['rep'] for r in row['runs']]==list(range(reps))
        row['work']=row['runs'][0]['work']
        assert all(r['work']==row['work'] for r in row['runs'])
        row['medians_ns']={a:st.median(r['ns'][a] for r in row['runs']) for a in ARMS}
        row['best_direct_ns']=min(row['medians_ns'][a] for a in ARMS[:4])
    expected=[];native_inputs=[];h_count=0;bin_count=0
    if mode=='toy':
        for c,h,p in toy_cases():
            name,L,sign,ix,dirs=c
            expected.append(name); bin_count+=sum(d[0] for d in dirs)
            assert [hs[name,j] for j in range(len(dirs))]==h
            h_count+=len(h)
            if name.endswith('-0'): native_inputs.append(p)
            r=int(name.rsplit('-',1)[1]);q=native_inputs[-1][3][r]
            q[3][:]=[hs[name,j] for j in range(len(dirs))]
            check_case(rows[name],c)
        assert len(expected)==60 and len(hs)==h_count==2872
    else:
        for c in (synthetic() if mode=='scale' else controls()):
            expected.append(c[0]);bin_count+=sum(d[0] for d in c[-1]);check_case(rows[c[0]],c)
        assert len(expected)==(50 if mode=='scale' else 5) and not hs
    assert list(rows)==expected
    lines=''.join(f'{name}\t{v["digest"]}\n' for name,v in rows.items())
    return rows, native_inputs, {'cases':len(rows),'directions':sum(r['directions'] for r in rows.values()),'raw_bins_per_recursive_arm':bin_count,'toy_parent_histograms':h_count,'output_digest_sha256':digest(lines),'raw_receipt_sha256':hashlib.sha256(Path(path).read_bytes()).hexdigest()}

def check_case(row,c):
    name,L,sign,ix,dirs=c
    assert (row['L'],row['cells'],row['directions'])==(L,len(ix),len(dirs))
    assert row['work']['direct_real']['direct']==len(ix)*len(dirs)
    assert row['work']['direct_raw']['direct']==len(ix)*len(dirs)
    assert row['work']['radon_shared']['sources']+row['work']['radon_shared']['reuse_hits']==len(dirs)

def summary(rows):
    n=len(rows);base=sum(r['best_direct_ns'] for r in rows.values());d={}
    for a in ARMS:
        d[a]={'total_median_ns':sum(r['medians_ns'][a] for r in rows.values()), 'wins_vs_best_direct':sum(r['medians_ns'][a]<r['best_direct_ns'] for r in rows.values()), 'median_case_ratio':st.median(r['medians_ns'][a]/max(1,r['best_direct_ns']) for r in rows.values()), 'work':{k:sum(r['work'][a][k] for r in rows.values()) for k in FIELDS if k!='peak'}, 'max_live_raw_hist_slots':max(r['work'][a]['peak'] for r in rows.values())}
        d[a]['aggregate_ratio_to_best_direct']=d[a]['total_median_ns']/base
    return {'cases':n,'sum_best_direct_ns':base,'arms':d}

def main():
    p=argparse.ArgumentParser();p.add_argument('file');p.add_argument('--mode',choices=['toy','scale','controls'],required=True);p.add_argument('--reps',type=int,default=7);p.add_argument('--out',type=Path);p.add_argument('--parent-native-input',type=Path);a=p.parse_args()
    rows, inputs, checks=parse(a.file,a.mode,a.reps)
    groups={'all':summary(rows)}
    if a.mode=='scale':
        for k in ['full','cluster','few','multiscale']:
            groups[k]=summary({i:r for i,r in rows.items() if i.endswith('-'+k)})
    data={'checks':checks,'summary':groups,'cases':rows};print(json.dumps({'checks':checks,'summary':groups},indent=2))
    if a.out:a.out.write_text(json.dumps(data,indent=2)+'\n')
    if a.parent_native_input:
        import contextlib
        assert a.mode=='toy'
        with a.parent_native_input.open('w') as f,contextlib.redirect_stdout(f):
            for c in inputs:parent.emit(c)
if __name__=='__main__':main()
