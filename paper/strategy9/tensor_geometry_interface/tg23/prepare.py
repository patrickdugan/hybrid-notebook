#!/usr/bin/env python3
from pathlib import Path
import hashlib,runpy
p=Path(__file__).resolve().parent
pins={'../tg22/tg22.cpp':'2b2964ef40b79d01fb0045341c711c0c1eecbc8141dae896e71f30e600736f06','../tg22/prepare.py':'ac0a404405adab8bbf0e29cb55390f9036073a3840b5cb195251b16234a7ddca'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
runpy.run_path(str(p/'../tg22/prepare.py'))
b=(p/'../tg22/tg22.cpp').read_bytes();marker=b'\nint main(int argc,char**argv)'
assert b.count(marker)==1
(p/'tg22_core.hpp').write_bytes(b.split(marker)[0].replace(b'#include "tg21_core.hpp"',b'#include "../tg22/tg21_core.hpp"')+b'\n')
