"""Generate a byte-preserving parent adapter except for its entry point."""
from pathlib import Path

parent=Path(__file__).resolve().parents[2]/'ix39a_integrated_pipeline'
source=(parent/'pipeline.cpp').read_text()
old='int main(int argc,char**argv)'
assert source.count(old)==1
(parent/'ix40a_parent_adapter.inc').write_text(source.replace(old,'int ix39a_parent_main(int argc,char**argv)'))
