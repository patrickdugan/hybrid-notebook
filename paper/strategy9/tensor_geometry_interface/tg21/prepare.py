#!/usr/bin/env python3
"""Verify parent sources and derive reusable TG-20 core without its benchmark main."""
from pathlib import Path
import hashlib, runpy
p=Path(__file__).resolve().parent
pins={'../tg20/tg20.cpp':'4dfce8bf165a9b64316b3c87dfbaffdfeef6b3176a7b9996870bdf7f40dbc468','../tg20/prepare.py':'e3662cb34223f9152556b3ed112c53176914f1760487d09064fd18a191ba3ef1','../tg19/tg19.cpp':'f9018e34f976e02a66a7b2c65c6ff15ea288aabac8f900a5c2881f6d39e5ef58','../tg18/tg18.cpp':'28c65c69c5401496eaa60e3ce1dcaf96ce8b75e608c8dcd91e74d6bcb1ffbdbe','../tg17/tg17.cpp':'5e8eb040c6bacb170188040545b89b500619b7949fa9ce8c02b88187e91268d1'}
for f,h in pins.items(): assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
runpy.run_path(str(p/'../tg20/prepare.py'))
b=(p/'../tg20/tg20.cpp').read_bytes(); marker=b'\nint main(int argc,char**argv)'
assert b.count(marker)==1
(p/'tg20_core.hpp').write_bytes(b.split(marker)[0].replace(b'#include "tg19_core.hpp"',b'#include "../tg20/tg19_core.hpp"')+b'\n')
