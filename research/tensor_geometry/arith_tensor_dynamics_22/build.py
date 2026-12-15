"""Build the paper in a temporary directory and check references and tables."""
from pathlib import Path
import argparse
import shutil
import subprocess
import tempfile
import sys

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, default=here/'paper.pdf')
parser.add_argument('--miktex', action='store_true', help='disable on-demand package installation')
args = parser.parse_args()
options = ['--disable-installer'] if args.miktex else []
if subprocess.check_output([sys.executable, 'tables.py'], cwd=here) != (here/'numbers.tex').read_bytes():
    sys.exit('Run verify.py to diagnose table differences.')
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp)
    for suffix in ('tex','bib'):
        for p in here.glob('*.'+suffix):
            shutil.copy2(p, path/p.name)
    for exe in ('pdflatex','bibtex','pdflatex','pdflatex'):
        inputs = ['-interaction=nonstopmode','-halt-on-error','paper.tex'] if exe=='pdflatex' else ['paper']
        result = subprocess.run([exe,*options,*inputs], cwd=path, stdout=subprocess.PIPE)
        if result.returncode:
            sys.exit(result.stdout[-2500:].decode(errors='replace'))
    for ext in ('log','blg'):
        for line in (path/('paper.'+ext)).read_text(errors='replace').splitlines():
            if any(word in line for word in ('Warning','Overfull','Underfull','Output written')):
                print(line)
            if 'undefined' in line or 'Warning--' in line or 'Rerun to get' in line:
                sys.exit('Check the bibliography and cross-references.')
    shutil.copy2(path/'paper.pdf',args.output)
print(args.output)
