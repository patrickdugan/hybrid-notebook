import math
import random

P256 = (1 << 256) - (1 << 32) - 977

def bl(x: int) -> int:
    return x.bit_length()

def binshift_eea_check(x: int, p: int):
    """
    MSB-first Binary-Shifted Zero-Tape Euclid!
    Forward rule (R0 >= R1 > 0, invariant R0*u1 + R1*u0 == p):
      If R0 >= R1:
        Find largest s >= 0 with (R1 << s) <= R0:
          R0' = R0 - (R1 << s)
          u0' = u0 + (u1 << s)
        Wait: if R0' < R1, SWAP (R0, R1) and (u0, u1) and flip sign!
        Otherwise (R0' >= R1), DO NOT SWAP (next step will have a STRICTLY SMALLER s' < s)!
    Check: Can reverse recover EVERY (swap?, s) with ZERO tape from (R0, R1, u0, u1, sign)?
      YES! Because stripping q = floor(R0/R1) MSB-first adds sum_{j} 2^{s_j} * u1 to u0
      with STRICTLY DECREASING s_1 > s_2 > ... > s_m >= 0!
      After SWAP, u1_new = u0_base + q * u1_old with 0 <= u0_base < u1_old (except x > p/2 at step 1),
      so q = floor(u1_new / u0_new), and its LOWEST SET BIT s = ctz(q) is LITERALLY s_m!!
      Before SWAP (if m > 1), u0_cur = u0_base + q_partial * u1_old has q_partial = floor(u0_cur / u1_cur) > 0,
      and its LOWEST SET BIT s = ctz(q_partial) is the EXACT s just added!!
    """
    R0, R1 = p, x
    u0, u1 = 0, 1
    sign = 1
    steps = 0
    trace = []
    while R1 != 0:
        # Largest s >= 0 with (R1 << s) <= R0
        s = bl(R0) - bl(R1)
        if (R1 << s) > R0:
            s -= 1
        assert s >= 0 and (R1 << s) <= R0 < (R1 << (s + 1))
        R0 = R0 - (R1 << s)
        u0 = u0 + (u1 << s)
        if R0 < R1:
            R0, R1 = R1, R0
            u0, u1 = u1, u0
            sign = -sign
        steps += 1
        assert R0 * u1 + R1 * u0 == p
        trace.append((bl(R0), bl(R1), bl(u0), bl(u1), s))
    assert R0 == 1 and R1 == 0 and u1 == p
    inv_x = (p - u0) if sign == 1 else u0
    assert (inv_x * x) % p == 1

    # NOW REVERSE WITH ZERO TAPE!
    rR0, rR1, ru0, ru1 = R0, R1, u0, u1
    rsign = sign
    rsteps = 0
    while not (ru0 == 0 and ru1 == 1):
        # Determine whether the last forward step swapped or didn't swap:
        # - After a NO-SWAP step: u0_cur = u0_prev + 2^s u1 >= u1 (in fact ru0 >= ru1)!
        # - After a SWAP step: u1_new = u0_old + 2^s u1_old >= u1_old = u0_new (so ru1 >= ru0)!
        #   Edge case: ru0 == ru1 == 1 (only happens right after step 1 when x > p/2, where SWAP happened with s=0!).
        if ru0 > ru1:
            # Undo NO-SWAP: note if ru1 == 1 and rsign == -1, u0_base was 1 (from q_1=1), so qp = ru0 - 1!
            qp = (ru0 - 1) if (ru1 == 1 and rsign == -1) else (ru0 // ru1)
            s = (qp & -qp).bit_length() - 1
            ru0 = ru0 - (ru1 << s)
            rR0 = rR0 + (rR1 << s)
        elif ru0 == 1 and rsign == 1 and ru1 > 1:
            # Special q_1 = 1 parity split: total quotient of penultimate step was ru1 - 1!
            qfull = ru1 - 1
            s = (qfull & -qfull).bit_length() - 1
            ru1, ru0 = ru0, ru1 - (ru0 << s)
            rR1, rR0 = rR0, rR1 + (rR0 << s)
            rsign = -rsign
        else:
            # Undo SWAP: qfull = ru1 // ru0 >= 1, lowest set bit is s!
            qfull = ru1 // ru0
            s = (qfull & -qfull).bit_length() - 1
            ru1, ru0 = ru0, ru1 - (ru0 << s)
            rR1, rR0 = rR0, rR1 + (rR0 << s)
            rsign = -rsign
        rsteps += 1
        if rsteps > steps + 5:
            return False, steps, trace
    ok = (rR0 == p and rR1 == x and ru0 == 0 and ru1 == 1 and rsteps == steps and rsign == 1)
    return ok, steps, trace

print("=== MSB-FIRST BINARY-SHIFTED ZERO-TAPE EUCLID ===")
for p in (251, 4093):
    ok_cnt = 0
    max_st = 0
    max_w = 0
    for x in range(1, p):
        ok, st, tr = binshift_eea_check(x, p)
        if ok: ok_cnt += 1
        max_st = max(max_st, st)
        for b0, b1, bu0, bu1, _ in tr:
            max_w = max(max_w, b0 + b1 + bu0 + bu1)
    print(f"  p={p:4d} (n={bl(p):2d}): BIJECTIVE {ok_cnt}/{p-1} | max_steps={max_st} (ratio={max_st/bl(p):.2f}n) | max_wtot={max_w} (2n+{max_w-2*bl(p)})")

rng = random.Random(42)
N = 2000
sts = []
max_w = 0
ok256 = 0
rsum_at = {}
s_hist = {}
for _ in range(N):
    x = rng.randrange(1, P256)
    ok, st, tr = binshift_eea_check(x, P256)
    if ok: ok256 += 1
    sts.append(st)
    for idx, (b0, b1, bu0, bu1, s) in enumerate(tr):
        w = b0 + b1 + bu0 + bu1
        if w > max_w: max_w = w
        s_hist[s] = s_hist.get(s, 0) + 1
        if idx in (50, 100, 150, 200, 250):
            rsum_at.setdefault(idx, []).append(b0 + b1)
sts.sort()
print(f"  secp256k1 (N={N}): BIJECTIVE {ok256}/{N} | steps min={sts[0]} med={sts[N//2]} p99={sts[int(0.99*N)]} max={sts[-1]} (max={sts[-1]/256:.2f}n!) | max_wtot={max_w} (512+{max_w-512})")
for idx in sorted(rsum_at):
    vals = sorted(rsum_at[idx])
    p01 = vals[int(0.01*len(vals))]; p50 = vals[len(vals)//2]; p99 = vals[int(0.99*len(vals))]
    print(f"    step {idx:3d} (cnt={len(vals):4d}): bl(R0)+bl(R1) p01={p01} p50={p50} p99={p99} (98% width={p99-p01}, full spread={vals[-1]-vals[0]})")
tot_s = sum(s_hist.values())
print("  Shift s distribution:", ", ".join(f"s={k}:{100*s_hist.get(k,0)/tot_s:.1f}%" for k in range(6)), f"s>=6:{100*sum(v for k,v in s_hist.items() if k>=6)/tot_s:.2f}%")
