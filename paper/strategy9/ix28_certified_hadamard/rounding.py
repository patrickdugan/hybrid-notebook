"""Outward real and complex arithmetic using the Python standard library."""
from dataclasses import dataclass
from decimal import Context, Decimal, ROUND_CEILING, ROUND_FLOOR, ROUND_HALF_EVEN
from fractions import Fraction
from functools import lru_cache
from math import factorial

PRECISION = 44
DOWN = Context(prec=PRECISION, rounding=ROUND_FLOOR)
UP = Context(prec=PRECISION, rounding=ROUND_CEILING)
NEAR = Context(prec=PRECISION, rounding=ROUND_HALF_EVEN)
D0, D1 = Decimal(0), Decimal(1)


def decimal(value):
    return Decimal.from_float(value) if isinstance(value, float) else Decimal(value)


@dataclass(frozen=True, slots=True)
class I:
    lo: Decimal
    hi: Decimal

    @classmethod
    def point(cls, value):
        value = decimal(value)
        if not value.is_finite():
            raise ValueError("nonfinite input")
        return cls(value, value)

    def __add__(self, other):
        return I(DOWN.add(self.lo, other.lo), UP.add(self.hi, other.hi))

    def __neg__(self):
        return I(self.hi.copy_negate(), self.lo.copy_negate())

    def __sub__(self, other):
        return self + -other

    def __mul__(self, other):
        ends = [(x, y) for x in (self.lo, self.hi) for y in (other.lo, other.hi)]
        return I(min(DOWN.multiply(x, y) for x, y in ends),
                 max(UP.multiply(x, y) for x, y in ends))

    def __truediv__(self, other):
        if other.lo <= D0 <= other.hi:
            raise ValueError("division interval contains zero")
        return self * I(DOWN.divide(D1, other.hi), UP.divide(D1, other.lo))

    def abs(self):
        low = D0 if self.lo <= D0 <= self.hi else min(self.lo.copy_abs(), self.hi.copy_abs())
        return I(low, max(self.lo.copy_abs(), self.hi.copy_abs()))

    def square(self):
        positive = self.abs()
        return I(DOWN.multiply(positive.lo, positive.lo), UP.multiply(positive.hi, positive.hi))

    def sqrt(self):
        if self.hi < 0:
            raise ValueError("nonnegative quantity has empty intersection")
        lo = NEAR.sqrt(max(D0, self.lo))
        hi = NEAR.sqrt(self.hi)
        # Decimal.sqrt is correctly rounded to nearest. Adjacent representable
        # numbers enclose the exact endpoints even though sqrt ignores the mode.
        return I(D0 if lo.is_zero() else NEAR.next_minus(lo),
                 D0 if hi.is_zero() else NEAR.next_plus(hi))

    def unit(self):
        result = I(max(D0, self.lo), min(D1, self.hi))
        if result.lo > result.hi:
            raise ValueError("probability interval is inconsistent")
        return result

    def endpoints(self):
        return [str(self.lo), str(self.hi)]


ZERO, ONE, TWO = map(I.point, (0, 1, 2))


@dataclass(frozen=True, slots=True)
class Z:
    re: I
    im: I = ZERO

    def __add__(self, other):
        return Z(self.re + other.re, self.im + other.im)

    def __neg__(self):
        return Z(-self.re, -self.im)

    def __sub__(self, other):
        return self + -other

    def __mul__(self, other):
        return Z(self.re * other.re - self.im * other.im,
                 self.re * other.im + self.im * other.re)

    def scale(self, magnitude):
        return Z(self.re * magnitude, self.im * magnitude)

    def conj(self):
        return Z(self.re, -self.im)

    def abs2(self):
        return self.re.square() + self.im.square()

    def abs(self):
        return self.abs2().sqrt()


Z0, Z1 = Z(ZERO), Z(ONE)


def fraction(value):
    value = Fraction(value)
    return I.point(value.numerator) / I.point(value.denominator)


def atan_inverse(k, n=42):
    """Alternating-series rational enclosure of arctan(1/k)."""
    total = sum((Fraction((-1)**j, (2*j + 1) * k**(2*j + 1))
                 for j in range(n)), Fraction())
    edge = total + Fraction((-1)**n, (2*n + 1) * k**(2*n + 1))
    return min(total, edge), max(total, edge)


def pi_interval():
    a, b = atan_inverse(5)
    c, d = atan_inverse(239)
    return I(fraction(16*a - 4*d).lo, fraction(16*b - 4*c).hi)


PI = pi_interval()
TAU = TWO * PI
TRIG_ORDER = 64
TRIG_REMAINDER = fraction(Fraction(4**TRIG_ORDER, factorial(TRIG_ORDER))).hi


@lru_cache(maxsize=32768)
def cis(angle):
    if angle == ZERO:
        return Z1
    shifts = round(NEAR.divide(angle.lo, TAU.lo))
    x = angle - I.point(shifts) * TAU if shifts else angle
    if x.abs().hi > 4:
        raise ValueError("unchecked trigonometric argument reduction")
    # Sum the degree-63 Taylor polynomials, using the same degree-64
    # Lagrange remainder for both functions.
    negative_square = -x.square()
    sine, cosine = x, ONE
    odd, even = x, ONE
    for j in range(1, TRIG_ORDER // 2):
        even = even * negative_square / I.point((2*j-1) * 2*j)
        odd = odd * negative_square / I.point(2*j * (2*j+1))
        cosine += even
        sine += odd
    error = I(TRIG_REMAINDER.copy_negate(), TRIG_REMAINDER)
    return Z(cosine + error, sine + error)


@lru_cache(maxsize=32768)
def root(numerator, denominator):
    numerator %= denominator
    quadrant, remainder = divmod(4*numerator, denominator)
    if not remainder:
        return (Z1, Z(ZERO, ONE), -Z1, Z(ZERO, -ONE))[quadrant]
    if 2*numerator > denominator:
        numerator -= denominator
    return cis(TAU * fraction(Fraction(numerator, denominator)))
