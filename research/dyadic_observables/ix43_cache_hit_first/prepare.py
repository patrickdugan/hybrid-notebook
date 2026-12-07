"""Derive a narrowly changed worker from pinned IX-42, without changing its kernels."""
from pathlib import Path
import subprocess
import sys

here=Path(__file__).resolve().parent
parent=here.parent/"ix42_persistent_fusion"
subprocess.run([sys.executable,str(parent/"prepare.py")],check=True)
s=(parent/"worker.cpp").read_text()
changes=[
    ('string g=geom=="vary"?(epoch%8<4?"dense":"sparse"):geom;',
     'string g=geom=="vary"?(epoch%8<4?"dense":"sparse"):geom;\n'
     '  if(geom=="sparsefirst")g=epoch%8<4?"sparse":"dense";\n'
     '  if(geom=="late_sparse")g=epoch==0?"dense":"sparse";'),
    ('need(ref||parent||batch||eager||wait,"arm");',
     'bool hit=arm=="hit";need(ref||parent||batch||eager||wait||hit,"arm");'),
    ('bool eligible=(batch||wait)&&selectFusion(b,batchPolicy);',
     'bool eligible=(batch||wait||(hit&&!cache))&&selectFusion(b,batchPolicy);'),
    ('if(eager||(wait&&eligible&&age>=threshold)){',
     'if(eager||(wait&&eligible&&age>=threshold)||(hit&&(cache||eligible))){'),
]
for old,new in changes:
    assert s.count(old)==1,old
    s=s.replace(old,new)
(here/"worker.generated.cpp").write_text(s)
