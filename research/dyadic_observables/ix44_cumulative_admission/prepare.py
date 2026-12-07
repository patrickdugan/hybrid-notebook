"""Generate only an entry-point adapter for the pinned generic worker."""
from pathlib import Path
import subprocess
import sys

here=Path(__file__).resolve().parent
parent=here.parent/"ix42_persistent_fusion"
subprocess.run([sys.executable,str(parent/"prepare.py")],check=True)
s=(parent/"worker.cpp").read_text()
old="int main(int argc,char**argv)"
assert s.count(old)==1
(parent/"ix44_adapter.inc").write_text(s.replace(old,"int ix42_parent_main(int argc,char**argv)"))
