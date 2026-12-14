"""Uniform horizon certificate for mixed graphs with arbitrary free phase loops."""
from fractions import Fraction as Q
from math import isqrt, ceil
from cones import graph, rotation
from exact import eye, Z, times, conj, margin, mat, kron


def balanced(K, d):
    # A scaled diagonal unitary on the local qubit. Verify the tensor order.
    a, b = K[0][0], K[1][1]
    U = ((a, Z), (Z, b))
    return K == kron(eye(d), U) and times(a, conj(a)) == times(b, conj(b))


def classify(problem, levels, lower, upper):
    """After contracting local random phase actions, free transitions descend."""
    d = problem["reference"]
    nodes, _ = graph.parse(problem)
    assert set(nodes) == set(levels)
    assert 0 < lower <= 1 and lower <= upper
    assert all(type(k) == int and k >= 0 for k in levels.values())
    phases = []
    for s, (n, _, actions) in nodes.items():
        found, generator = False, False
        for charge, moves in actions.values():
            if charge != eye(n, 0):
                assert margin(charge, eye(n, lower)) and margin(eye(n, upper), charge)
                continue
            if all(levels[t] < levels[s] for t, _ in moves):
                continue
            assert n == 2*d and all(t == s for t, _ in moves)
            assert all(balanced(K, d) for _, ks in moves for K in ks)
            found = True
            U = kron(eye(d), mat([[1, 0], [0, ["3/5", "4/5"]]]))
            if len(moves) == 1 and moves[0][1] == (U,):
                generator = True
        if found:
            assert generator
            phases.append(s)
    return sorted(phases)


def mesh(step, places=18):
    """Positive powers in one orientation. No floating-point angle comparisons."""
    assert type(step) == int and step > 0
    # Repeated squaring of the Gaussian integer 3+4i.
    def power(n):
        if n == 0:
            return 1, 0
        x, y = power(n//2)
        a, b = x*x-y*y, 2*x*y
        return (3*a-4*b, 4*a+3*b) if n%2 else (a, b)
    a, b = power(step)
    d = 5**step
    assert a > 0 and b and a*a+b*b == d*d
    steps = ceil(Q(7*d, abs(b)))
    assert type(places) == int and places > 0
    scale = 10**places
    cosine = Q(isqrt((d+a)*scale**2//(2*d)), scale)
    assert cosine**2 <= Q(d+a, 2*d)
    return step*steps, 1-cosine


def modulus(problem, levels, lower, upper, paid, step, places=18):
    assert type(paid) == int and paid >= 0
    lower, upper = Q(lower), Q(upper)
    phases = classify(problem, levels, lower, upper)
    turns, loss = mesh(step, places) if phases else (0, 0)
    blocks = (paid+1)*(1+max(levels.values()))
    # Each phase block can be replaced by an inscribed polygon. The loss is
    # at most its radial deficit times the full score range of a continuation.
    tail = (1-lower)**paid
    angular = blocks*(1+paid*upper)*loss
    return dict(pin=graph.digest(problem), levels=levels, min_fee=lower, max_fee=upper,
                phase_nodes=phases, paid=paid, step=step, places=places, powers=turns, radial_loss=loss,
                horizon=blocks*(1+turns), tail=tail, angular=angular, error=tail+angular)


def choose(problem, levels, lower, upper, tolerance):
    """Search a finite witness for every positive rational tolerance on this class."""
    eps = Q(tolerance)
    d, C = Q(lower), Q(upper)
    assert eps > 0
    phases = classify(problem, levels, d, C)
    k, tail = 0, Q(1)
    while 2*tail >= eps:
        k += 1
        tail *= 1-d
    if not phases:
        return modulus(problem, levels, d, C, k, 1)
    factor = (k+1)*(1+max(levels.values()))*(1+k*C)
    places = 1
    while 4*factor >= eps*10**places:
        places += 1
    # c0 >= cos(theta/2) - 10^-places >= cos(theta) - 10^-places.
    a, b, scale, m = 1, 0, 1, 0
    while True:
        a, b, scale, m = 3*a-4*b, 4*a+3*b, 5*scale, m+1
        if a > 0 and b and (scale-a)*4*factor < eps*scale:
            proof = modulus(problem, levels, d, C, k, m, places)
            assert proof["error"] < eps
            return proof


def finite_policy(problem, horizon):
    """Exact search on subnormalized visible states. Intended for small horizons."""
    assert type(horizon) == int and horizon >= 0
    nodes, initial = graph.parse(problem)
    key = (problem["start"], initial)
    # Build only the states reached by some word at the corresponding depth.
    layers = [{key}]
    edges = {}
    for _ in range(horizon):
        more = set()
        for s, rho in layers[-1]:
            for name, (fee, branches) in nodes[s][2].items():
                token = s, rho, name
                if token not in edges:
                    moves = [(t, graph.total(graph.mul(graph.mul(K, rho), graph.adj(K)) for K in ks))
                             for t, ks in branches]
                    edges[token] = graph.ev(fee, rho), moves
                more.update(edges[token][1])
        if not more:
            break
        layers.append(more)
    options = {}
    for layer in reversed(layers):
        prior, options = options, {}
        for s, rho in layer:
            tests, actions = nodes[s][1:]
            score, gate = max((graph.ev(test, rho), name) for name, test in tests.items())
            choice = []
            if prior:
                for name in sorted(actions):
                    bill, moves = edges[s, rho, name]
                    value = sum(prior[m][0] for m in moves)-bill
                    if value > score:
                        score, gate = value, name
                        choice = [prior[m][1] for m in moves]
            options[s, rho] = score, (s, gate, choice)
    best, tree = options[key]
    # Use postorder to construct an executable tree. Keep each observed outcome.
    stack, program, ids = [(tree, False)], [], []
    while stack:
        node, done = stack.pop()
        s, name, children = node
        if children and not done:
            stack.append((node, True))
            stack.extend((c, False) for c in reversed(children))
        else:
            k = len(ids)-len(children)
            assert k >= 0
            program.append([s, name, ids[k:]])
            ids[k:] = [len(program)-1]
    assert ids == [len(program)-1] and graph.execute(problem, program)["score"] == best
    return best, program


def solve(problem, levels, lower, upper, tolerance, *, disk=None, limit=None):
    """Return a bracket at the rate horizon or stop early with a verified disk.

    A smaller work limit never imports the error bound for the longer horizon.
    """
    from cones import disk_upper
    witness = choose(problem, levels, lower, upper, tolerance)
    n = witness["horizon"]
    if limit is not None:
        assert type(limit) == int and limit >= 0
    end = n if limit is None else min(limit, n)
    hi = min(1, disk_upper(problem, disk)[0]) if disk is not None else Q(1)
    for k in range(end+1) if disk is not None else [end]:
        lo, program = finite_policy(problem, k)
        if k == n:
            hi = min(hi, lo+witness["error"])
        assert lo <= hi
        if hi-lo <= Q(tolerance):
            break
    return dict(upper=hi, lower=lo, policy=program, depth=k, gap=hi-lo,
                met=hi-lo <= Q(tolerance), modulus=witness)


def retry():
    # Independent stopping example, separate from physical delivery.
    # The outcome failure returns to the decision node through a free edge.
    half = [[["1/2"]], [["1/2"]]]
    attempt = dict(kind="A", charge=[["1/8"]], branches=[["won", half], ["again", half]])
    back = dict(kind="A", charge=[[0]], branches=[["q", [[[1]]]]])
    problem = dict(start="q", reference=1, input=[[1]], nodes={
        "q": dict(A=1, B=1, stop={}, actions={"try": attempt}),
        "again": dict(A=1, B=1, stop={}, actions={"reset": back}),
        "won": dict(A=1, B=1, stop={"win": [[1]]}, actions={})})
    proof = solve(problem, {"q": 0, "again": 1, "won": 0}, "1/8", "1/8", "1/1000")
    attempts = (proof["depth"]+1)//2
    assert proof["lower"] == Q(3, 4)*(1-Q(1, 2)**attempts)
    assert proof["lower"] < Q(3, 4) <= proof["upper"] and proof["met"]
    return dict(problem=problem, proof=proof)


def example():
    p, _, _ = rotation(True)
    record = modulus(p, {"a": 0, "f": 0}, "1/8", "1/8", 72, 2690)
    assert record["error"] < Q(1, 1000)
    return record


if __name__ == "__main__":
    print(example())
