"""Sequential Fourier measurement by adaptive cyclic-shift probes."""
from dataclasses import dataclass
from fractions import Fraction
from functools import lru_cache

from gates import Block, native
from adder_seed import compile_modular_adder
from arithmetic import ripple_add


def nearest(x):
    """Round a nonnegative fraction to nearest, breaking ties upward."""
    return (2*x.numerator + x.denominator) // (2*x.denominator)


def quadrant(x, y):
    # 0 means positive, 1 means negative.
    return Fraction(((1, 7), (3, 5))[x][y], 8)


def axis(estimate):
    return nearest(4*estimate)


def refine(estimate, sign):
    return (estimate + sign) / 2


def majority_length(variance, budget):
    # Chernoff affinity bound variance**(r/2), checked without floats.
    r = 1
    while variance**r > budget**2:
        r += 2
    return r


@dataclass(frozen=True)
class Plan:
    q: int
    epsilon: Fraction = Fraction(1, 1000)

    def __post_init__(self):
        if self.q < 3 or self.q % 2 == 0 or not 0 < self.epsilon < 1:
            raise ValueError("Require odd q >= 3 and 0 < epsilon < 1")
        if not isinstance(self.epsilon, Fraction):
            raise TypeError("Supply epsilon as a Fraction")
        m = self.q.bit_length()
        miss = 1 - Fraction(self.q, 1 << m)
        tries = 1
        while miss**tries > self.epsilon/4:
            tries += 1
        budget = self.epsilon / (4*(m+1))
        loose = majority_length(Fraction(3, 4), budget)
        tight = majority_length(Fraction(1, 2), budget)
        object.__setattr__(self, "m", m)
        object.__setattr__(self, "tries", tries)
        object.__setattr__(self, "miss", miss)
        object.__setattr__(self, "reps", (loose, loose, loose) + (tight,)*(m-2))

    @property
    def abort(self):
        return 1 - (1-self.miss**self.tries)**2

    @property
    def preparation_width(self):
        return 3*self.m + 2

    @property
    def sampling_width(self):
        return 4*self.m + 6

    @property
    def powers(self):
        return (self.m-1, *reversed(range(self.m)))

    def port(self, side):
        return tuple(range(side*self.m, (side+1)*self.m))

    def attempt(self, side):
        m = self.m
        const = tuple(range(2*m, 3*m))
        carry, flag = 3*m, 3*m+1
        x = self.port(side)
        load = [("X", w) for i, w in enumerate(const) if self.q >> i & 1]
        compare = ripple_add(const, x, carry, flag)[::-1] + ripple_add(const, x, carry)
        return Block(self.preparation_width, (
            *(("H", w) for w in x), *load, *native(compare), *load, ("M", flag)))

    def reset(self, wires):
        return Block(max(wires)+1, tuple(("Reset", w) for w in wires))

    @lru_cache(maxsize=256)
    def probe(self, side, j, k):
        """Measure cos(2 pi (2**j s/q - k/8)). k=3,4 require a bit flip."""
        if side not in (0, 1) or not 0 <= j < self.m or not 0 <= k <= 4:
            raise ValueError("Invalid probe")
        m = self.m
        control = 2*m
        source = tuple(range(control+1, control+1+m))
        scratch = tuple(range(control+1+m, self.sampling_width))
        mapping = (*source, *self.port(side), *scratch)
        c = -pow(2, j, self.q) % self.q
        load = [("CX", control, w) for i, w in enumerate(source) if c >> i & 1]
        add = compile_modular_adder(self.q)
        shift = native(g.remap(mapping) for g in add["gates"])
        basis = (None, "Tdg", "Sdg", "T", None)[k]
        phase = () if basis is None else ((basis, control),)
        return Block(self.sampling_width, (("H", control), *load, *shift, *load,
                                           *phase, ("H", control), ("M", control)))

    def prepare(self):
        """Yield measurement blocks. Send each measured bit back to the generator."""
        flag = 3*self.m + 1
        for side in (0, 1):
            attempt = self.attempt(side)
            for _ in range(self.tries):
                accepted = yield attempt
                yield self.reset((flag,))
                if accepted:
                    break
                yield self.reset(self.port(side))
            else:
                if side:
                    yield self.reset(self.port(0))
                return False
        return True

    def measure(self, side):
        estimate = None
        for level, (j, r) in enumerate(zip(self.powers, self.reps, strict=True)):
            k = 2*level if level < 2 else axis(estimate)
            block = self.probe(side, j, k)
            reset = self.reset((2*self.m,))
            ones = 0
            for _ in range(r):
                bit = yield block
                ones += bit ^ int(k >= 3)
                yield reset
            sign = int(2*ones > r)
            if level == 0:
                x = sign
            elif level == 1:
                estimate = quadrant(x, sign)
            else:
                estimate = refine(estimate, sign)
        yield self.reset(self.port(side))
        return nearest(self.q*estimate) % self.q


def program(plan, arithmetic):
    """Dynamic logical program. Each action is a block and its wire attachment."""
    if arithmetic.q != plan.q:
        raise ValueError("Mismatched order")
    def attached(generator):
        bit = None
        while True:
            try:
                block = generator.send(bit)
            except StopIteration as done:
                return done.value
            bit = yield block, range(block.width)

    if not (yield from attached(plan.prepare())):
        return None  # explicit abort
    yield from arithmetic.calls
    s = yield from attached(plan.measure(0))
    t = yield from attached(plan.measure(1))
    return s, t


def emit(plan, arithmetic):
    """Flat finite-gate stream. Send 0/1 on M, otherwise advance with next()."""
    body = program(plan, arithmetic)
    bit = None
    while True:
        try:
            block, mapping = body.send(bit)
        except StopIteration as done:
            return done.value
        bit = None
        for gate in block.emit(mapping):
            answer = yield gate
            if gate[0] == "M":
                if answer not in (0, 1):
                    raise ValueError("Return a measurement bit with send()")
                bit = answer
        yield ("Barrier",)
