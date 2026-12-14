"""Replay an upper/lower certificate against the caller's own problem."""
import argparse
import json
from pathlib import Path
from channels import graph, rat
import compiler08
import constraints
import public08
import regions

CHECKS = dict(menu=compiler08.check,regions=regions.verify,public=public08.check)


def check(problem,proposal,kind='menu',contract=None):
    if kind == 'constrained':
        assert contract is not None
        return constraints.check(problem,contract,proposal)
    assert contract is None
    return CHECKS[kind](problem,proposal)


def kind_of(name):
    return ('regions' if name in ('lobes','qutrit') else name
            if name in ('public','constrained') else 'menu')


def verify_receipt(receipt):
    rows = {}
    for name,item in receipt['programs'].items():
        v = check(item['problem'],item['certificate'],kind_of(name),item.get('contract'))
        assert graph.encode(v) == graph.encode({k:item[k] for k in v})
        rows[name] = {k:v[k] for k in ('lower','upper','gap')}
        assert v['gap'] < rat('1/1000')
    return rows


def load(file):
    def unique(pairs):
        d = dict(pairs)
        if len(d) != len(pairs):
            raise ValueError('duplicate key')
        return d
    def reject(_):
        raise ValueError('use rational strings')
    return json.loads(Path(file).read_bytes(),object_pairs_hook=unique,
                      parse_float=reject,parse_constant=reject)


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Enable assertions')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--kind',choices=[*CHECKS,'constrained'],default='menu')
    parser.add_argument('--contract')
    parser.add_argument('files',nargs='*')
    args = parser.parse_args()
    if not args.files:
        result = verify_receipt(load(Path(__file__).with_name('EVIDENCE.json')))
    else:
        assert len(args.files) == 2
        result = check(*map(load,args.files),args.kind,load(args.contract) if args.contract else None)
    print(json.dumps(result,sort_keys=True,default=str,indent=2))
