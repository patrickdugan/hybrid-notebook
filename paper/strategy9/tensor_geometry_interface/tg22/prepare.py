#!/usr/bin/env python3
from pathlib import Path
import hashlib,runpy
p=Path(__file__).resolve().parent
pins={'../tg21/tg21.cpp':'ae488725ba09873a8838246e54b1f82998ef1adc971b9e6b6051720958ee97a4','../tg21/prepare.py':'4ca7959c1bda5c666f5d678006278d6c46d0c81325fbbef44a1d15635887edf4'}
for f,h in pins.items():assert hashlib.sha256((p/f).read_bytes()).hexdigest()==h,f
runpy.run_path(str(p/'../tg21/prepare.py'))
b=(p/'../tg21/tg21.cpp').read_bytes();marker=b'\nint main(int argc,char**argv)'
assert b.count(marker)==1
(p/'tg21_core.hpp').write_bytes(b.split(marker)[0].replace(b'#include "tg20_core.hpp"',b'#include "../tg21/tg20_core.hpp"')+b'\n')
