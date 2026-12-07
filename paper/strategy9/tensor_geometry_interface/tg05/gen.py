import json,sys
from fractions import Fraction as F
from pathlib import Path
r=json.loads(Path(sys.argv[1]).read_text());V=r['decoder'];E=r['encoder_basis'];I=[0,1,2,3,4,5,6,7,8,9,10,12]
W=[[sum(V[i][k]*E[k][j] for k in range(12)) for j in range(12)] for i in range(16)]
def inv(m):
 n=len(m); a=[[F(x) for x in row]+[F(i==j) for j in range(n)] for i,row in enumerate(m)]
 for j in range(n):
  k=next(k for k in range(j,n) if a[k][j]);a[j],a[k]=a[k],a[j]; d=a[j][j];a[j]=[v/d for v in a[j]]
  for i in range(n):
   if i!=j:
    d=a[i][j];a[i]=[x-d*y for x,y in zip(a[i],a[j])]
 return [row[n:] for row in a]
def arr(name,a):
 return 'constexpr int '+name+'['+str(len(a))+']['+str(len(a[0]))+']={\n'+''.join('  {'+','.join(map(str,row))+'},\n' for row in a)+'};\n'
s='#pragma once\n// Generated from pinned TG-04 receipt.\nconstexpr int base_ids[12]={'+','.join(map(str,I))+'};\n'+arr('dual_v',V)+arr('dual_e',E)
for k in range(12,16):
 ids=r['frontier'][str(k)]['ids'];T=inv([W[i] for i in ids[:12]])
 D=[]
 for i in range(16):
  row=[int(i==j) for j in ids] if i in ids else [sum(W[i][l]*T[l][j] for l in range(12)) for j in range(12)]+[0]*(k-12)
  assert all(F(v).denominator==1 for v in row); D.append([int(v) for v in row])
 assert all(sum(D[i][j]*W[ids[j]][l] for j in range(k))==W[i][l] for i in range(16) for l in range(12))
 s+='constexpr int ids'+str(k)+'['+str(k)+']={'+','.join(map(str,ids))+'};\n'+arr('dec'+str(k),D)
Path('basis.hpp').write_text(s)
