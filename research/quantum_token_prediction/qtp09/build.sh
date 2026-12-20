#!/usr/bin/env bash
set -euo pipefail
g++ -std=c++17 -O3 -fPIC -shared -Wall -Wextra packed.cpp -o base/counts.so
