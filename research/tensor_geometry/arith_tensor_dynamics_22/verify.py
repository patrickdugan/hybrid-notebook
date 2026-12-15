"""ATD arithmetic reproducibility entry point. Python 3.10+ and Node 24."""
import argparse
import hashlib
import json
import re
from pathlib import Path
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
TG = HERE.parent
OUT = HERE/'receipts'
def phase(i):
    return TG/f'arith_tensor_dynamics_{i:02d}'

def require(condition, message):
    if not condition:
        raise ValueError(message)

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def read(p):
    return json.loads(p.read_bytes())

def run(args, cwd=HERE):
    print('Running', *map(str, args), flush=True)
    return subprocess.check_output(args, cwd=cwd)

def blob(cache, name):
    require(re.fullmatch('[0-9a-f]{64}',name), 'Malformed digest')
    raw = (cache/(name+'.json')).read_bytes()
    require(sha(raw) == name, 'Hash mismatch '+name)
    return json.loads(raw)

def replay_baseline():
    checks = [('boundary', 'boundary')]
    for T,K,m in [(12,8192,128),(12,16384,128),(13,8192,64)]:
        tag = str(T)+(f'_K{K}' if T!=12 or K!=8192 else '')
        checks.append(('coefficients'+tag, 'coefficients', str(T), str(K)))
        if T!=12 or K!=8192:
            checks.extend([('smoother'+tag, 'smoother','coefficients'+tag+'.json',str(m)),
                           ('finite'+tag, 'finite','smoother'+tag+'.json')])
    for name,script,*args in checks:
        folder = phase(18 if name=='boundary' else 19)
        raw = run(['node',script+'.cjs',*args],folder)
        require(raw == (folder/(name+'.json')).read_bytes(), 'Replay '+name)

def control():
    result = json.loads(run([sys.executable,'numerical-controls.py',TG]))
    require(result==read(OUT/'controls.json'),'Adversarial controls')
    with tempfile.TemporaryDirectory() as tmp:
        run(['node','selftest.cjs',tmp])

def check_receipts():
    manifest = read(OUT/'manifest.json')
    for name,digest in manifest.items():
        require(sha((TG/name).read_bytes())==digest, 'Pinned bytes '+name)
    for T in range(13,17):
        suite = read(OUT/f'campaign{T}.json')
        require([r['K'] for r in suite]=={13:[16384,32768,65536],14:[32768,65536],
                15:[32768,65536],16:[65536]}[T], 'Cutoff ladder')
        for r in suite:
            require(r['T']==T and 10**r['digits']==int(r['scale']), 'Lattice')
            require((int(r['tail']['traceUpper'])*10**r['target']<=int(r['scale']))==
                    (r==suite[-1]), 'Stopping rule')
            require(r['blocked']['momentUpdates']==(r['blocked']['degree']+1)*r['primePowers'],'Moments')
        g = read(OUT/f'grid{T}.json')
        require(g['input']==suite[-1]['smoother'], 'Grid provenance')
        for t in ([12,13] if T==13 else [T]):
            sections = [a for a in g['lower'] if a['T']==t]
            require([a['m'] for a in sections]==[16,32,64,128], 'Mesh sequence')
            for a in sections:
                require(int(a['bound'])>0 and a['certificate']['n']==a['n']==t*a['m']+1,'Positive margin')
            w = read(OUT/f'window{t}.json')
            require(w['input']==g['input'] and int(w['upper'])<int(w['diagonal']), 'Terminal bound')
    for name in ('medium','high'):
        z = read(OUT/(name+'.json'))
        require(z['input']==next(r['smoother'] for r in read(OUT/'campaign13.json') if r['K']==z['K']),'Padded input')
        g = z['certificate']
        n = z['n']
        require(n==g['n'] and g['pairs']==n*(n-1)//2,'Gram size')
        require(n*n*int(g['displacementNumerator'])==int(g['spectralNumerator']),'Gram shift')
        require(int(z['backward'])*int(g['denominator'])>=int(g['spectralNumerator'])*int(z['S']),'Gram rounding')
        require(sum(int(z.get(x,0)) for x in ['tail','transfer','interpolation','aliasLow','aliasHigh','widthCost'])==int(z['total']),'Trace budget')
        require(int(z['total'])*10**14<int(z['S']),'Milestones')
    require(run([sys.executable,'tables.py'])==(HERE/'numbers.tex').read_bytes(),'Generated tables differ')

def check_atoms(cache, c):
    # Reconstruct the block-list digest even on a resumed run.
    version = sha(b'\n'.join((phase(21)/(stem+'.cjs')).read_bytes().replace(b'\r',b'')
                             for stem in ['cache','interval']))
    ids = []
    for start in range(0,c['sieveLimit']+1,65536):
        tag = f"atoms-{version}-{c['digits']}-{start}.sha256"
        name = (cache/tag).read_text().strip()
        require(re.fullmatch('[0-9a-f]{64}',name),'Malformed block digest')
        require(sha((cache/(name+'.json')).read_bytes())==name, 'Prime block')
        ids.append(name)
    require(sha((json.dumps(ids,separators=(',',':'))+'\n').encode())==c['atomRoot'], 'Prime index')

def verify_case(cache,T,quick,existing):
    suite = read(OUT/f'campaign{T}.json')
    if not quick and not (existing and all((cache/(r['finite']+'.json')).is_file() for r in suite)):
        raw = run(['node','run.cjs',cache,str(T),str(suite[0]['K']),'21','64'], phase(21))
        r = json.loads(raw)
        r.pop('version')
        require(r==suite[-1],f'Run summary T={T}')
    for r in suite:
        c,s,f = (blob(cache,r[key]) for key in ('coefficients','smoother','finite'))
        require(c['T']==s['T']==f['T']==T and c['K']==s['K']==f['K']==r['K'],'Stage linkage')
        require(all(c[k]==r[k] for k in ('atomRoot','blocked','digits','scale','primePowers')), 'Transform')
        require(c['scale']==s['scale']==f['scale'] and s['step_denominator']==r['mesh'],'Normalization')
        require(len(c['coeff'])==len(s['coefficients'])==r['K']+1,'Transform size')
        require(s['tailRows'][-1]==r['tail'] and f['rows']==r['rows'],'Bounds')
        require([c['checks'],s['checks'],f['checks']]==r['checks'],'Checks')
        if r==suite[-1]:
            check_atoms(cache,c)
        if T==13:
            old=read(phase(19)/'coefficients13_K8192.json')
            require(len(old['coeff'])==8193,'Baseline size')
            for a,b in zip(c['coeff'],old['coeff']):
                require(int(a[0])*int(old['scale'])<=int(b[1])*int(c['scale']) and
                        int(a[1])*int(old['scale'])>=int(b[0])*int(c['scale']),'Coefficient intersection')
    sid=suite[-1]['smoother']
    for horizon in ([12,13] if T==13 else [T]):
        z=json.loads(run(['node','window.cjs',cache,sid,str(horizon)]))
        require(z==read(OUT/f'window{horizon}.json'),'Terminal bound')
    if not quick:
        z=json.loads(run(['node','strict.cjs',cache,sid],phase(20)))
        require(z==read(OUT/f'grid{T}.json'),'Gram grid')
        if T==13:
            for name,mode in [('medium',[]),('high',['upper'])]:
                z=read(OUT/(name+'.json'))
                cli=['node','reconstruct.cjs',cache,z['input'],str(z['P']),str(z['d']),str(z['shift']),*mode]
                require(json.loads(run(cli,phase(20)))==z,'Continuum '+name)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--quick',action='store_true',help='pinned summaries, tables and small controls only')
    parser.add_argument('--cache',type=Path,help='reuse hash-checked checkpoints, trusted directory only')
    parser.add_argument('--lean',action='store_true',help='also rebuild the Lean theory')
    parser.add_argument('--packages',type=Path)
    parser.add_argument('--lean-bin',default='lean')
    args=parser.parse_args()
    check_receipts()
    control()
    with tempfile.TemporaryDirectory() as tmp:
        cache=args.cache.resolve() if args.cache else Path(tmp)
        if not args.quick:
            replay_baseline()
        if not args.quick or args.cache:
            for T in (13,14,15,16):
                verify_case(cache,T,args.quick,args.cache is not None)
            run([sys.executable,'check-grid.py',OUT,cache])
        if args.lean:
            dest=Path(tmp)/'axioms.json'
            cmd=[sys.executable,'formal/verify.py','--receipt',dest]
            if args.packages:
                cmd.extend(['--packages',args.packages.resolve(),'--lean',args.lean_bin])
            subprocess.run(cmd,cwd=HERE,check=True)
            require(read(dest)==read(HERE/'formal/axioms.json'),'Lean audit')
    print('Checks passed.', 'Quick mode, no large arithmetic replay.' if args.quick else
          ('Trusted checkpoint replay.' if args.cache else 'Fresh arithmetic replay.'))

if __name__=='__main__':
    main()
