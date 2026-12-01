#!/usr/bin/env python3
"""verify.py — 워크북에 실리는 모든 수치를 실제로 계산해 출력한다.
출력값을 원고에 그대로 옮긴다. 손으로 만든 숫자는 없다.
"""
import numpy as np
import pandas as pd

rng = np.random.default_rng(20261201)


def p(*a):
    print(" ".join(str(x) for x in a))


def h(t):
    p("\n" + "=" * 66)
    p(t)
    p("=" * 66)


def ols(y, Xs):
    X1 = np.column_stack([np.ones(len(y))] + [np.asarray(x, float) for x in Xs])
    b, *_ = np.linalg.lstsq(X1, y, rcond=None)
    return b


# ── 0. 1장: 교란의 최소 예 ────────────────────────────────────────────────
h("0  1장: 아이스크림-익사 합성표 (확률 직접 입력)")
days = pd.DataFrame({"hot": [1, 0], "share": [0.4, 0.6],
                     "P(ice|day)": [0.80, 0.15], "P(drown|day)": [0.0025, 0.0005]})
p(days.to_string(index=False))
ice_rate = (days.share * days["P(ice|day)"]).sum()
p(f"P(아이스크림) = {ice_rate:.4f}")
p(f"P(익사) = {(days.share * days['P(drown|day)']).sum():.5f}")
num = (days.share * days["P(ice|day)"] * days["P(drown|day)"]).sum()
den = ice_rate
num0 = (days.share * (1 - days["P(ice|day)"]) * days["P(drown|day)"]).sum()
den0 = 1 - ice_rate
p(f"P(익사|아이스크림) = {num/den:.5f}")
p(f"P(익사|아이스크림X) = {num0/den0:.5f}")
p(f"관측 RR = {(num/den)/(num0/den0):.3f}   <- 교란된 값 (진짜 효과 0)")
p("층내 RR = 1.000 (더운 날, 선선한 날 모두)")

# ── 1. 2장: 교란편향 ──────────────────────────────────────────────────────
h("1  2장: 교란편향 — 운동 X → 체중 Y, 건강관심 Z")
n = 200000
Z = rng.binomial(1, 0.45, n)
X = rng.binomial(1, np.where(Z == 1, 0.72, 0.28))
Y = 78 - 2.0 * X - 2.5 * Z + rng.normal(0, 3.5, n)
df = pd.DataFrame({"Z": Z, "X": X, "Y": Y})
naive = df.loc[df.X == 1, "Y"].mean() - df.loc[df.X == 0, "Y"].mean()
p(f"n={n},  P(Z=1)={df.Z.mean():.3f}")
p(f"P(X=1|Z=1)={df[df.Z==1].X.mean():.3f}   P(X=1|Z=0)={df[df.Z==0].X.mean():.3f}")
p(f"naive 차이 = {naive:.3f} kg")
p(f"층내 효과: Z=1 {df[df.Z==1].groupby('X').Y.mean().diff().iloc[-1]:.3f}, "
  f"Z=0 {df[df.Z==0].groupby('X').Y.mean().diff().iloc[-1]:.3f}")
p(f"참 ATE = -2.000 kg   편향 = {naive + 2.0:+.3f} kg")
w = df.Z.value_counts(normalize=True)
adj = sum(w[z] * (df[(df.Z == z) & (df.X == 1)].Y.mean() - df[(df.Z == z) & (df.X == 0)].Y.mean())
          for z in (0, 1))
p(f"백도어 표준화 추정 = {adj:.3f} kg")

# ── 2. 3장: 심슨의 역설 ───────────────────────────────────────────────────
h("2  3장: 심슨의 역설")
rows = [("경증", 2100, 0.021, 1000, 0.030), ("중증", 200, 0.180, 1000, 0.200)]
tab = [(nm, nA, int(round(nA * pA)), nB, int(round(nB * pB))) for nm, nA, pA, nB, pB in rows]
totA = sum(t[1] for t in tab)
dA = sum(t[2] for t in tab)
totB = sum(t[3] for t in tab)
dB = sum(t[4] for t in tab)
for nm, nA, da, nB, db in tab:
    p(f"{nm}: A {da}/{nA} = {da/nA:.4f}   B {db}/{nB} = {db/nB:.4f}   차이 {da/nA - db/nB:+.4f}")
p(f"전체: A {dA}/{totA} = {dA/totA:.4f}   B {dB}/{totB} = {dB/totB:.4f}   차이 {dA/totA - dB/totB:+.4f}")
wsevA = tab[1][1] / totA
wsevB = tab[1][3] / totB
p(f"중증 비율 A={wsevA:.4f} B={wsevB:.4f}")
rA1, rA2 = tab[0][2]/tab[0][1], tab[1][2]/tab[1][1]
rB1, rB2 = tab[0][4]/tab[0][3], tab[1][4]/tab[1][3]
stdA = (1 - wsevB) * rA1 + wsevB * rA2
stdB = (1 - wsevB) * rB1 + wsevB * rB2
p(f"B의 중증도 분포로 표준화: A={stdA:.4f} B={stdB:.4f} 차이 {stdA-stdB:+.4f}")
p(f"RR 조정 전 {(dA/totA)/(dB/totB):.3f} -> 조정 후 {stdA/stdB:.3f}")

# ── 3. 4장: do-calculus 손계산 ─────────────────────────────────────────────
h("3  4장: do-calculus 손계산 (수술 X, 합병증 Y, 중증도 Z)")
share = np.array([0.7, 0.3])
PXZ = np.array([[0.2, 0.8], [0.9, 0.1]])
PYXZ = np.array([[0.05, 0.04], [0.40, 0.35]])
p(f"P(Z=중증) = {share[1]:.1f}")
p(f"P(X=1|Z=경증) = {PXZ[0,1]:.2f}, P(X=1|Z=중증) = {PXZ[1,1]:.2f}")
p(f"P(Y=1|Z=경증,X=0) = {PYXZ[0,0]:.2f}, X=1 = {PYXZ[0,1]:.2f}")
p(f"P(Y=1|Z=중증,X=0) = {PYXZ[1,0]:.2f}, X=1 = {PYXZ[1,1]:.2f}")
P = share[:, None, None] * PXZ[:, :, None]
PY = P * np.stack([1 - PYXZ, PYXZ], axis=2)
p("결합분포 P(z,x,y):")
for zi in range(2):
    for xi in range(2):
        p(f"  z={zi} x={xi}: y=0 {PY[zi,xi,0]:.4f}   y=1 {PY[zi,xi,1]:.4f}")
cond = lambda xi: PY[:, xi, 1].sum() / PY[:, xi, :].sum()
p(f"P(Y=1|x=1) = {cond(1):.4f},  P(Y=1|x=0) = {cond(0):.4f},  차이 {cond(1)-cond(0):+.4f}")
p(f"P(X=1) = {(share*PXZ[:,1]).sum():.4f}")
do1 = (share * PYXZ[:, 1]).sum()
do0 = (share * PYXZ[:, 0]).sum()
p(f"개입: P(Y=1|do(x=1)) = {do1:.4f},  do(x=0) = {do0:.4f},  ATE = {do1-do0:+.4f}")
p(f"부호 반전: 관측 {cond(1)-cond(0):+.4f}  vs  개입 {do1-do0:+.4f}")

# ── 4. 5장: 성향점수 / IPW ────────────────────────────────────────────────
h("4  5장: 성향점수 IPW")
n = 300000
Zc = rng.normal(0, 1, n)
e_true = 1 / (1 + np.exp(-(0.2 + 1.6 * Zc)))
X = rng.binomial(1, e_true)
Y = 60 - 5.0 * X + 3.5 * Zc + rng.normal(0, 4, n)
p(f"naive ATE = {Y[X==1].mean() - Y[X==0].mean():.3f}")
p(f"회귀 조정 ATE = {ols(Y, [X, Zc])[1]:.3f}")
w1 = 1 / e_true
w0 = 1 / (1 - e_true)
mu1 = np.sum(w1 * X * Y) / np.sum(w1 * X)
mu0 = np.sum(w0 * (1 - X) * Y) / np.sum(w0 * (1 - X))
p(f"IPW ATE = {mu1 - mu0:.3f}  (mu1={mu1:.3f}, mu0={mu0:.3f})")
p(f"가중치: 평균 {np.mean(np.where(X==1, w1, w0)):.3f}, 최대 {np.max(np.where(X==1, w1, w0)):.1f}")
wc = e_true[X == 0] / (1 - e_true[X == 0])
p(f"ATT(IPW) = {Y[X==1].mean() - np.sum(wc*Y[X==0])/np.sum(wc):.3f} "
  f"(대조군 가중치 평균 {wc.mean():.3f}, 최대 {wc.max():.1f})")
p("참 ATE = -5.000")

# ── 5. 6장: 콜라이더 ──────────────────────────────────────────────────────
h("5  6장: 콜라이더 조건화 — 재능 T, 노력 E → 합격 S")
n = 400000
T = rng.normal(0, 1, n)
E = rng.normal(0, 1, n)
S = (T + E + rng.normal(0, 1, n)) > 1.6
p(f"전체 corr(T,E) = {np.corrcoef(T, E)[0,1]:+.4f}")
p(f"합격자만 = {np.corrcoef(T[S], E[S])[0,1]:+.4f}  (n={S.sum()})")
p(f"불합격자만 = {np.corrcoef(T[~S], E[~S])[0,1]:+.4f}  (n={(~S).sum()})")
p(f"합격률 = {S.mean():.4f}")

# ── 6. 7장: 매개분해 ──────────────────────────────────────────────────────
h("6  7장: 매개분해 X→M→Y")
n = 200000
X = rng.binomial(1, 0.5, n)
M = 40 + 6.0 * X + rng.normal(0, 4, n)
Y = 10 + 0.8 * M + 3.0 * X + rng.normal(0, 5, n)
p(f"총효과(단순회귀) = {ols(Y,[X])[1]:.3f}")
a = ols(M, [X])[1]
bY = ols(Y, [X, M])
p(f"a (X→M) = {a:.3f}")
p(f"b (M→Y|X) = {bY[2]:.3f}, c' (직접효과) = {bY[1]:.3f}")
p(f"간접 a·b = {a*bY[2]:.3f}, 총 = {a*bY[2] + bY[1]:.3f}")
p(f"매개비율 = {a*bY[2]/(a*bY[2]+bY[1]):.3f}")

# ── 7. 8장: 조건부 독립 ───────────────────────────────────────────────────
h("7  8장: 조건부 독립 / 부분상관")
n = 20000
C = rng.normal(0, 1, n)
A = C + rng.normal(0, 1, n)
B = C + rng.normal(0, 1, n)
D = A + rng.normal(0, 1, n)


def pcorr(x, y, Z):
    Z = np.asarray(Z, float).reshape(len(x), -1)
    M = np.column_stack([np.ones(len(x)), Z])
    ex = x - M @ np.linalg.lstsq(M, x, rcond=None)[0]
    ey = y - M @ np.linalg.lstsq(M, y, rcond=None)[0]
    return np.corrcoef(ex, ey)[0, 1]


p(f"corr(A,B) = {np.corrcoef(A,B)[0,1]:+.3f}   <- 교란 C 때문에 커 보임")
r_abc = pcorr(A, B, C)
p(f"corr(A,B|C) = {r_abc:+.3f}   <- 교란 제거")
p(f"corr(A,D) = {np.corrcoef(A,D)[0,1]:+.3f}   (D는 A의 자식)")
p(f"corr(A,B|C,D) = {pcorr(A, B, np.column_stack([C,D])):+.3f}   <- 콜라이더 D까지 조건화 = 새 편향")
zs = 0.5*np.log((1+r_abc)/(1-r_abc))*np.sqrt(n-3-1)
p(f"Fisher z = {zs:+.3f}  (|z|>1.96 이면 독립 기각)")

# ── 8. 9장: Double ML ─────────────────────────────────────────────────────
h("8  9장: Double ML (부분선형모형)")
n = 40000
W = rng.normal(0, 1, (n, 3))
X = 0.8*W[:,0] - 0.5*W[:,1] + rng.normal(0, 1, n)
Y = 2.5*X + np.sin(W[:,0])*3 + W[:,1]**2 + rng.normal(0, 1, n)
p(f"naive OLS = {ols(Y,[X])[1]:.3f}  (참 2.500)")
X1 = np.column_stack([np.ones(n), W])
Xr = X - X1 @ ols(X, [W[:,0], W[:,1], W[:,2]])
Yr = Y - X1 @ ols(Y, [W[:,0], W[:,1], W[:,2]])
th = np.sum(Xr*Yr)/np.sum(Xr*Xr)
se = np.sqrt(np.sum((Yr-th*Xr)**2)/(n-4)/np.sum(Xr**2))
p(f"FWL/DML = {th:.3f}   se={se:.4f}   95% CI [{th-1.96*se:.3f}, {th+1.96*se:.3f}]")
p(f"잔차분산: Xr {Xr.var():.3f}, Yr {Yr.var():.3f}")
Yb = 2.5*X + 2*np.exp(W[:,0]) + rng.normal(0, 1, n)
Xrb = X - X1 @ ols(X, [W[:,0], W[:,1], W[:,2]])
Yrb = Yb - X1 @ ols(Yb, [W[:,0], W[:,1], W[:,2]])
p(f"(비선형 교란) naive = {ols(Yb,[X])[1]:.3f}, 선형 FWL = {np.sum(Xrb*Yrb)/np.sum(Xrb**2):.3f}")

# ── 9. 10장: E-value / 민감도 ─────────────────────────────────────────────
h("9  10장: E-value (민감도분석)")


def evalue(rr):
    rr = rr if rr >= 1 else 1/rr
    return rr + np.sqrt(rr*(rr-1))


for rr in (1.3, 1.5, 1.8, 2.0, 2.6):
    p(f"RR={rr:.1f}  E-value = {evalue(rr):.3f}")

# ── 10. CATE 이질성 ───────────────────────────────────────────────────────
h("10 CATE: 나이에 따른 효과 이질성")
n = 200000
age = np.clip(rng.normal(60, 12, n), 30, 90)
X = rng.binomial(1, 0.5, n)
tau = -6.0 + 0.12*(age - 60)
Y = 100 + tau*X + 0.05*age + rng.normal(0, 5, n)
q = pd.qcut(age, 4, labels=["Q1", "Q2", "Q3", "Q4"])
g = pd.DataFrame({"age": age, "X": X, "Y": Y, "q": q}).groupby(["q", "X"], observed=True).Y.mean().unstack()
g["차이"] = g[1] - g[0]
p(g.round(3).to_string())
p(f"평균 참 효과 = {tau.mean():.3f},  범위 [{tau.min():.2f}, {tau.max():.2f}]")

# ── 11. 11장: 인과발견 ────────────────────────────────────────────────────
h("11 11장: 인과발견 — PC 알고리즘 손계산용 표본상관")
n = 10000
A = rng.normal(0, 1, n)
B = A + rng.normal(0, 0.7, n)
Cc = 0.8*A + rng.normal(0, 0.7, n)
D = B + Cc + rng.normal(0, 0.7, n)
m = pd.DataFrame({"A": A, "B": B, "C": Cc, "D": D})
p("상관행렬:")
p(m.corr().round(3).to_string())
p("부분상관 (A,B|C,D):", f"{pcorr(A,B,np.column_stack([Cc,D])):+.3f}")
p("부분상관 (A,C|B):", f"{pcorr(A,Cc,B):+.3f}")
p("부분상관 (B,C|A):", f"{pcorr(B,Cc,A):+.3f}")
p("부분상관 (B,D|A,C):", f"{pcorr(B,D,np.column_stack([A,Cc])):+.3f}")

p("\n" + "=" * 66)
p("검증 완료. 위 값을 원고에 그대로 사용한다.")
p("=" * 66)
