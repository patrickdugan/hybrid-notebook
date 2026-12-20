#!/usr/bin/env bash
set -euo pipefail
g++ -std=c++17 -O3 -shared -fPIC -ffp-contract=off -Wall -Wextra route.cpp -o base/counts.so
g++ -std=c++17 -O3 -march=native -shared -fPIC -ffp-contract=off -Wall -Wextra precise.cpp -o base/precise.so
