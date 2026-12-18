from datetime import datetime
import csv, io

def _f(d, k, default=0.0):
    try: return float(d.get(k, default))
    except (TypeError, ValueError): raise ValueError(f"'{k}' must be a number")

def _pos(v, name):
    if v < 0: raise ValueError(f"{name} cannot be negative")
    return v

def out(kpis, years, invested, value, table, second=None, label2="Compared"):
    r = lambda a: [round(x, 2) for x in a]
    return dict(kpis=kpis, chart=dict(years=years, invested=r(invested), value=r(value),
                second=r(second) if second else None, label2=label2),
                table=[[round(c, 2) if isinstance(c, float) else c for c in row] for row in table],
                headers=["Year", "Invested", "Value", "Gain"])

def rows(years, inv, val): return [[y, i, v, v - i] for y, i, v in zip(years, inv, val)]

def sip_sim(P, rate, years, step=0.0, step_fixed=0.0):
    r, bal, inv = rate / 1200, 0.0, 0.0
    ys, I, V = [], [], []
    p = P
    for m in range(1, years * 12 + 1):
        if m > 1 and (m - 1) % 12 == 0: p = p * (1 + step / 100) + step_fixed
        bal = (bal + p) * (1 + r); inv += p
        if m % 12 == 0: ys.append(m // 12); I.append(inv); V.append(bal)
    return ys, I, V

def _kp(inv, val, yrs):
    gain = (val - inv) / inv * 100 if inv > 0 else 0
    return [["Total Invested", inv], ["Total Gains", val - inv], ["Final Corpus", val], ["Gain on Invested %", round(gain, 1)]]

def sip(d):
    P, rate, n = _pos(_f(d, "amount"), "Amount"), _f(d, "rate"), int(_f(d, "years"))
    ys, I, V = sip_sim(P, rate, n)
    infl = _f(d, "inflation")
    if d.get("adjust") and infl:
        V = [v / (1 + infl / 100) ** y for v, y in zip(V, ys)]
    k = _kp(I[-1], V[-1], n)
    if d.get("adjust"): k[2][0] = "Corpus (today's ₹)"
    return out(k, ys, I, V, rows(ys, I, V))

def stepup(d):
    P, rate, n = _f(d, "amount"), _f(d, "rate"), int(_f(d, "years"))
    ys, I, V = sip_sim(P, rate, n, _f(d, "step"), _f(d, "step_fixed"))
    _, _, V0 = sip_sim(P, rate, n)
    k = _kp(I[-1], V[-1], n) + [["Extra vs Flat SIP", V[-1] - V0[-1]]]
    return out(k, ys, I, V, rows(ys, I, V), V0, "Flat SIP")

def lumpsum(d):
    P, rate, n = _f(d, "amount"), _f(d, "rate"), _f(d, "years")
    ys = list(range(1, int(n) + 1)); V = [P * (1 + rate / 100) ** y for y in ys]; I = [P] * len(ys)
    return out(_kp(P, V[-1], n), ys, I, V, rows(ys, I, V))

def swp(d):
    bal, w, rate, n, g = _f(d, "corpus"), _f(d, "withdrawal"), _f(d, "rate") / 1200, int(_f(d, "years")), _f(d, "step")
    start, tot, ys, I, V, depleted = bal, 0.0, [], [], [], None
    for m in range(1, n * 12 + 1):
        cur = w * (1 + g / 100) ** ((m - 1) // 12)
        if bal <= 0: break
        take = min(cur, bal); bal -= take; tot += take; bal *= 1 + rate
        if bal <= 0.005 and depleted is None: depleted = m; bal = 0
        if m % 12 == 0: ys.append(m // 12); I.append(tot); V.append(bal)
    last = depleted or n * 12
    lasts = f"{last // 12}y {last % 12}m" + ("" if depleted else " (not depleted)")
    return out([["Total Withdrawn", tot], ["Final Balance", bal], ["Starting Corpus", start], ["Corpus Lasts", lasts]],
               ys, I, V, [[y, i, v, 0.0] for y, i, v in zip(ys, I, V)], None) | dict(headers=["Year", "Withdrawn so far", "Balance", ""])

def fd(d):
    P, rate, n, f = _f(d, "amount"), _f(d, "rate"), _f(d, "years"), int(_f(d, "freq", 4))
    ys = list(range(1, int(n) + 1))
    V = [P * (1 + rate / 100 / f) ** (f * y) for y in ys]
    if d.get("mode") == "payout":
        per = P * rate / 100 / f
        V = [P + P * (rate / 100) * y for y in ys]
        return out([["Principal", P], ["Payout / period", per], ["Total Interest", V[-1] - P], ["Maturity (with payouts)", V[-1]]],
                   ys, [P] * len(ys), V, rows(ys, [P] * len(ys), V))
    return out(_kp(P, V[-1], n), ys, [P] * len(ys), V, rows(ys, [P] * len(ys), V))

def rd(d):
    P, rate, n = _f(d, "amount"), _f(d, "rate"), int(_f(d, "years"))
    def fv(k, f):
        return sum(P * (1 + rate / 100 / f) ** (f * (k - j) / 12) for j in range(k))
    ys = list(range(1, n + 1)); V = [fv(12 * y, 4) for y in ys]; I = [P * 12 * y for y in ys]
    M = [fv(12 * y, 12) for y in ys]
    return out(_kp(I[-1], V[-1], n) + [["Monthly-compounding value", M[-1]]], ys, I, V, rows(ys, I, V), M, "Monthly compounding")

def ppf(d):
    P, rate, n = _f(d, "amount"), _f(d, "rate"), int(_f(d, "years", 15))
    if n < 15 or (n - 15) % 5: raise ValueError("PPF tenure is 15 years plus 5-year blocks (15, 20, 25...)")
    bal, ys, I, V = 0.0, [], [], []
    for y in range(1, n + 1):
        bal = (bal + P) * (1 + rate / 100); ys.append(y); I.append(P * y); V.append(bal)
    return out(_kp(I[-1], V[-1], n), ys, I, V, rows(ys, I, V))

def si(d):
    P, R, T = _f(d, "amount"), _f(d, "rate"), _f(d, "years")
    ys = list(range(1, int(T) + 1)); V = [P + P * R * y / 100 for y in ys]
    return out([["Principal", P], ["Simple Interest", P * R * T / 100], ["Total Amount", P + P * R * T / 100]], ys, [P] * len(ys), V, rows(ys, [P] * len(ys), V))

def ci(d):
    P, R, T, f = _f(d, "amount"), _f(d, "rate"), _f(d, "years"), int(_f(d, "freq", 12))
    ys = list(range(1, int(T) + 1)); V = [P * (1 + R / 100 / f) ** (f * y) for y in ys]
    S = [P + P * R * y / 100 for y in ys]
    return out([["Principal", P], ["Compound Interest", V[-1] - P], ["Total Amount", V[-1]], ["CI beats SI by", V[-1] - S[-1]]],
               ys, [P] * len(ys), V, rows(ys, [P] * len(ys), V), S, "Simple Interest")

def emi(d):
    P, rate, n, extra = _f(d, "amount"), _f(d, "rate") / 1200, int(_f(d, "years") * 12), _f(d, "prepay")
    if n <= 0: raise ValueError("Tenure must be positive")
    e = P / n if rate == 0 else P * rate * (1 + rate) ** n / ((1 + rate) ** n - 1)
    def run(x):
        b, ti, m, rec = P, 0.0, 0, []
        while b > 0.005 and m < n:
            i = b * rate; pr = min(e - i + x, b); b -= pr; ti += i; m += 1
            if m % 12 == 0 or b <= 0.005: rec.append((m, ti, b))
        return m, ti, rec
    m0, ti0, _ = run(0); m, ti, rec = run(extra)
    ys = [-(-r[0] // 12) for r in rec]; paid = [P + r[1] for r in rec]
    kp = [["Monthly EMI", e], ["Total Interest", ti], ["Total Payment", P + ti]]
    kp.append(["Saved with prepay", f"₹{ti0 - ti:,.0f} & {m0 - m} months"] if extra else ["Loan Tenure", f"{n} months"])
    res = out(kp, ys, [P] * len(ys), paid, [[y, P, P + r[1], r[2]] for y, r in zip(ys, rec)])
    res["headers"] = ["Year", "Principal", "Paid incl. interest", "Balance"]; return res

def goal(d):
    T, cur, rate, n = _f(d, "target"), _f(d, "current"), _f(d, "rate"), int(_f(d, "years"))
    r, N = rate / 1200, n * 12
    need = max(T - cur * (1 + rate / 100) ** n, 0)
    sipamt = need / N if r == 0 else need / (((1 + r) ** N - 1) / r * (1 + r))
    lump = need / (1 + rate / 100) ** n
    ys, I, V = sip_sim(sipamt, rate, n)
    V = [v + cur * (1 + rate / 100) ** y for v, y in zip(V, ys)]; I = [i + cur for i in I]
    return out([["Monthly SIP needed", sipamt], ["Or lumpsum today", lump], ["Total Invested", I[-1]], ["Target", T]], ys, I, V, rows(ys, I, V))

def inflation(d):
    E, i, n = _f(d, "amount"), _f(d, "rate"), int(_f(d, "years"))
    ys = list(range(1, n + 1)); V = [E * (1 + i / 100) ** y for y in ys]
    return out([["Today's Expense", E], [f"Cost in {n} yrs", V[-1]], ["Increase", V[-1] - E], ["Buying power of ₹100", round(100 / (1 + i / 100) ** n, 2)]],
               ys, [E] * n, V, rows(ys, [E] * n, V))

def cagr(d):
    b, e, n = _f(d, "begin"), _f(d, "end"), _f(d, "years")
    if b <= 0 or n <= 0: raise ValueError("Beginning value and years must be above zero")
    c = ((e / b) ** (1 / n) - 1) * 100
    ys = list(range(1, int(n) + 1)); V = [b * (1 + c / 100) ** y for y in ys]
    return out([["Beginning", b], ["Ending", e], ["CAGR %", round(c, 2)]], ys, [b] * len(ys), V, rows(ys, [b] * len(ys), V))

def xirr_calc(flows):
    fl = sorted(((datetime.strptime(str(a["date"])[:10], "%Y-%m-%d"), float(a["amount"])) for a in flows))
    if len(fl) < 2 or not any(a < 0 for _, a in fl) or not any(a > 0 for _, a in fl):
        raise ValueError("Need at least one investment (negative) and one redemption (positive)")
    t0 = fl[0][0]
    npv = lambda r: sum(a / (1 + r) ** ((dt - t0).days / 365) for dt, a in fl)
    lo, hi = -0.9999, 100.0
    if npv(lo) * npv(hi) > 0: raise ValueError("XIRR did not converge for these cash flows")
    for _ in range(300):
        mid = (lo + hi) / 2
        if npv(lo) * npv(mid) <= 0: hi = mid
        else: lo = mid
    return mid * 100

def xirr(d):
    flows = d.get("flows") or []
    if not flows and d.get("csv"):
        for line in d["csv"].strip().splitlines():
            p = [x.strip() for x in line.split(",")]
            if len(p) == 2 and p[0][:1].isdigit(): flows.append({"date": p[0], "amount": p[1]})
    x = xirr_calc(flows)
    inv = -sum(float(a["amount"]) for a in flows if float(a["amount"]) < 0)
    ret = sum(float(a["amount"]) for a in flows if float(a["amount"]) > 0)
    return out([["Invested", inv], ["Returned", ret], ["XIRR %", round(x, 2)]], [], [], [], [])

CALCS = dict(sip=sip, stepup=stepup, lumpsum=lumpsum, swp=swp, xirr=xirr, cagr=cagr, fd=fd, rd=rd, ppf=ppf,
             si=si, ci=ci, emi=emi, goal=goal, inflation=inflation)

def to_csv(result):
    buf = io.StringIO(); w = csv.writer(buf)
    w.writerow(result["headers"]); w.writerows(result["table"]); return buf.getvalue()
