"""Reuse QTP-06 paired blocks with a new bootstrap seed and reference."""
from analyze import analyze
from run import works
if __name__=='__main__':
    analyze(corpora=works,ref='bloch',baseline='adaptive',rng_seed=707013)
