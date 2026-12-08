#!/usr/bin/env python3
"""Prepare pinned parent headers without their benchmark entry points."""
from pathlib import Path
import hashlib, runpy
p=Path(__file__).resolve().parent
pins={'../tg19/tg19.cpp':'f9018e34f976e02a66a7b2c65c6ff15ea288aabac8f900a5c2881f6d39e5ef58','../tg19/prepare.py':'c56cf0fb31033004abfacea800755d952dce1574f10278c9eafc7dd792365acc','../tg18/tg18.cpp':'28c65c69c5401496eaa60e3ce1dcaf96ce8b75e608c8dcd91e74d6bcb1ffbdbe','../tg17/tg17.cpp':'5e8eb040c6bacb170188040545b89b500619b7949fa9ce8c02b88187e91268d1','../tg17/basis.tsv':'351cd7e80dc9ece421c0852f3b0c09410240328a6a27e546432e2e551e02e3a1'}
for f,h in pins.items(): assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
runpy.run_path(str(p/'../tg19/prepare.py'))
b=(p/'../tg19/tg19.cpp').read_bytes()
marker=b'\nint main(int argc,char**argv)'
assert b.count(marker)==1
(p/'tg19_core.hpp').write_bytes(b.split(marker)[0].replace(b'#include "tg18_core.hpp"',b'#include "../tg19/tg18_core.hpp"')+b'\n')
