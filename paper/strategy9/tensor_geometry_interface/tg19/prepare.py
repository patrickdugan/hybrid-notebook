#!/usr/bin/env python3
"""Generate the exact parent core header, without its benchmark entry point."""
from pathlib import Path
import hashlib
p=Path(__file__).resolve().parent
b=(p/'../tg18/tg18.cpp').read_bytes()
assert hashlib.sha256(b).hexdigest()=='28c65c69c5401496eaa60e3ce1dcaf96ce8b75e608c8dcd91e74d6bcb1ffbdbe'
marker=b'\nint main(int argc,char**argv)'
assert b.count(marker)==1
(p/'tg18_core.hpp').write_bytes(b.split(marker)[0]+b'\n')
