"""Prepare entry-point-only adapters from the pinned parent sources."""
from pathlib import Path
import subprocess
import sys
here=Path(__file__).resolve().parent
stage=here.parent/'ix40a_fused_adjoint_pilot'/'stage_c'
subprocess.run([sys.executable,str(stage/'prepare.py')],check=True)
src=(stage/'pipeline.cpp').read_text()
old='int main(int argc,char**argv)'
assert src.count(old)==1
(stage/'ix42_adapter.inc').write_text(src.replace(old,'int ix40a_stage_c_main(int argc,char**argv)'))
