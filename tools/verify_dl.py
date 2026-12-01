#!/usr/bin/env python3
"""verify_dl.py — 인과 딥러닝 장(9~12장)에 실리는 수치를 numpy 로 실제 학습해 출력한다.
원고에는 keras/tensorflow 코드를 싣지만, 수치는 이 numpy 재현으로 얻은 실제 값이다.
"""
import numpy as np

rng = np.random.default_rng(7)
p = lambda *a: print(" ".join(str(x) for x in a))
h = lambda t: print("\n" + "=" * 66 + "\n" + t + "\n" + "=" * 66)


# ══ 최소 신경망 부품 ═══════════════════════════════════════════════════════
class Adam:
    def __init__(self, params, lr=2e-3, b1=0.9, b2=0.999, eps=1e-8):
        self.P = params
        self.lr, self.b1, self.b2, self.eps = lr, b1, b2, eps
        self.m = [np.zeros_like(q) for q in params]
        self.v = [np.zeros_like(q) for q in params]
        self.t = 0

    def step(self, grads):
        self.t += 1
        for i, g in enumerate(grads):
            self.m[i] = self.b1 * self.m[i] + (1 - self.b1) * g
            self.v[i] = self.b2 * self.v[i] + (1 - self.b2) * g * g
            mh = self.m[i] / (1 - self.b1 ** self.t)
            vh = self.v[i] / (1 - self.b2 ** self.t)
            self.P[i] -= self.lr * mh / (np.sqrt(vh) + self.eps)


def init(din, dh, seed, scale=2.0):
    r = np.random.default_rng(seed)
    return [r.normal(0, np.sqrt(scale / din), (din, dh)), np.zeros(dh)]


class Net2:  # 2 은닉층 MLP, 스칼라 출력
    def __init__(self, din, dh=64, seed=0, lr=2e-3):
        self.W1, self.b1 = init(din, dh, seed)
        self.W2, self.b2 = init(dh, dh, seed + 1)
        self.W3, self.b3 = init(dh, 1, seed + 2, 1.0)
        self.P = [self.W1, self.b1, self.W2, self.b2, self.W3, self.b3]
        self.opt = Adam(self.P, lr=lr)

    def fwd(self, Z, cache=False):
        z1 = Z @ self.W1 + self.b1
        a1 = np.maximum(z1, 0)
        z2 = a1 @ self.W2 + self.b2
        a2 = np.maximum(z2, 0)
        out = a2 @ self.W3 + self.b3
        if cache:
            self.cache = (Z, z1, a1, z2, a2)
        return out

    def bwd(self, dout):
        Z, z1, a1, z2, a2 = self.cache
        gW3 = a2.T @ dout
        gb3 = dout.sum(0)
        dz2 = (dout @ self.W3.T) * (z2 > 0)
        gW2 = a1.T @ dz2
        gb2 = dz2.sum(0)
        dz1 = (dz2 @ self.W2.T) * (z1 > 0)
        gW1 = Z.T @ dz1
        gb1 = dz1.sum(0)
        return [gW1, gb1, gW2, gb2, gW3, gb3]

    def fit(self, Z, y, epochs=60, batch=512, seed=0):
        r = np.random.default_rng(seed)
        n = len(y)
        for ep in range(epochs):
            idx = r.permutation(n)
            for s in range(0, n, batch):
                ii = idx[s:s + batch]
                out = self.fwd(Z[ii], cache=True)
                self.opt.step(self.bwd(2 * (out - y[ii][:, None]) / len(ii)))
        return self


class TARNet:
    """공유 표현 φ(Z) + 처치별 헤드 h0, h1 (Shalit et al. 2017)."""

    def __init__(self, din, dh=64, seed=0, lr=2e-3):
        self.Wp, self.bp = init(din, dh, seed)
        self.W2, self.b2 = init(dh, dh, seed + 1)
        self.WH = [init(dh, 1, seed + 2 + t, 1.0)[0] for t in (0, 1)]
        self.bH = [np.zeros(1) for _ in (0, 1)]
        self.P = [self.Wp, self.bp, self.W2, self.b2, self.WH[0], self.bH[0], self.WH[1], self.bH[1]]
        self.opt = Adam(self.P, lr=lr)

    def rep(self, Z, cache=False):
        z1 = Z @ self.Wp + self.bp
        a1 = np.maximum(z1, 0)
        z2 = a1 @ self.W2 + self.b2
        R = np.maximum(z2, 0)
        if cache:
            self.cache = (Z, z1, a1, z2, R)
        return R

    def heads(self, R):
        return R @ self.WH[0] + self.bH[0], R @ self.WH[1] + self.bH[1]

    def fit(self, Z, X, y, epochs=60, batch=512, seed=0):
        r = np.random.default_rng(seed)
        n = len(y)
        for ep in range(epochs):
            idx = r.permutation(n)
            for s in range(0, n, batch):
                ii = idx[s:s + batch]
                R = self.rep(Z[ii], cache=True)
                o0, o1 = self.heads(R)
                xb, yb = X[ii][:, None], y[ii][:, None]
                m0 = (xb == 0).astype(float)
                m1 = 1.0 - m0
                d0 = 2 * m0 * (o0 - yb) / len(ii)
                d1 = 2 * m1 * (o1 - yb) / len(ii)
                gWH0 = R.T @ d0
                gbH0 = d0.sum(0)
                gWH1 = R.T @ d1
                gbH1 = d1.sum(0)
                dR = d0 @ self.WH[0].T + d1 @ self.WH[1].T
                Zc, z1, a1, z2, _ = self.cache
                dz2 = dR * (z2 > 0)
                gW2 = a1.T @ dz2
                gb2 = dz2.sum(0)
                dz1 = (dz2 @ self.W2.T) * (z1 > 0)
                gWp = Zc.T @ dz1
                gbp = dz1.sum(0)
                self.opt.step([gWp, gbp, gW2, gb2, gWH0, gbH0, gWH1, gbH1])
        return self

    def tau(self, Z):
        R = self.rep(Z)
        o0, o1 = self.heads(R)
        return (o1 - o0)[:, 0]


# ══ 데이터 ═════════════════════════════════════════════════════════════════
h("1  공통 데이터: 교란 + 이질 처치효과 (n=30,000)")


def make_data(n=30000, seed=11):
    r = np.random.default_rng(seed)
    Z = r.normal(0, 1, (n, 5))
    e = 1 / (1 + np.exp(-(0.9 * Z[:, 0] - 0.6 * Z[:, 1] + 0.3 * Z[:, 2])))
    X = r.binomial(1, e)
    mu0 = 3 * Z[:, 0] + 2 * np.sin(2 * Z[:, 1]) + Z[:, 2] ** 2 - 1
    tau = 2.0 + 1.5 * (Z[:, 0] > 0) - 1.0 * Z[:, 3]
    y = mu0 + tau * X + r.normal(0, 0.5, n)
    return Z, X, y, mu0, tau, e


Z, X, y, mu0, tau, e = make_data()
Zt, Xt, yt, m0t, taut, _ = make_data(n=20000, seed=99)
p(f"참 ATE = {tau.mean():.3f}   tau 의 표준편차 = {tau.std():.3f}")
p(f"교란: P(X=1|Z0>0) = {X[Z[:,0]>0].mean():.3f} vs P(X=1|Z0<0) = {X[Z[:,0]<0].mean():.3f}")
p(f"단순 평균차 = {y[X==1].mean() - y[X==0].mean():.3f}   <-- 교란 때문에 과대")


def pehe(t):
    return float(np.sqrt(np.mean((t - taut) ** 2)))


def ate_err(t):
    return abs(float(np.mean(t) - taut.mean()))


# ══ 2. 메타러너 ════════════════════════════════════════════════════════════
h("2  T-learner vs S-learner (완전히 분리된 MLP)")
m1 = Net2(5, seed=1).fit(Z[X == 1], y[X == 1])
m0 = Net2(5, seed=2).fit(Z[X == 0], y[X == 0])
t_t = (m1.fwd(Zt) - m0.fwd(Zt))[:, 0]
p(f"{'T-learner':16s} ATE오차 {ate_err(t_t):.3f}   PEHE {pehe(t_t):.3f}")

ms = Net2(6, seed=3).fit(np.column_stack([Z, X]), y)
t_s = (ms.fwd(np.column_stack([Zt, np.ones(len(Zt))]))
       - ms.fwd(np.column_stack([Zt, np.zeros(len(Zt))])))[:, 0]
p(f"{'S-learner':16s} ATE오차 {ate_err(t_s):.3f}   PEHE {pehe(t_s):.3f}")
p(f"{'정답(오라클)':16s} ATE오차 {ate_err(taut):.3f}   PEHE {pehe(taut):.3f}")

# ══ 3. TARNet ═════════════════════════════════════════════════════════════
h("3  TARNet: 공유 표현 + 두 헤드")
tar = TARNet(5, seed=5).fit(Z, X, y)
t_tar = tar.tau(Zt)
p(f"{'TARNet':16s} ATE오차 {ate_err(t_tar):.3f}   PEHE {pehe(t_tar):.3f}")


def smd(rep, name):
    d = [abs(rep[X == 1, j].mean() - rep[X == 0, j].mean()) / (rep[:, j].std() + 1e-9)
         for j in range(rep.shape[1])]
    p(f"{name:22s} 평균 SMD {np.mean(d):.4f}   최대 {np.max(d):.4f}")


smd(Z, "원 공변량")
smd(tar.rep(Z), "TARNet 표현")


class CFRLite(TARNet):
    """TARNet + 두 군 표현평균 차이에 이차 벌점 (CFR 의 선형 MMD 판)."""

    def __init__(self, din, dh=64, seed=0, lr=2e-3, gamma=5.0):
        super().__init__(din, dh, seed, lr)
        self.gamma = gamma

    def fit(self, Z, X, y, epochs=60, batch=512, seed=0):
        r = np.random.default_rng(seed)
        n = len(y)
        for ep in range(epochs):
            idx = r.permutation(n)
            for s_ in range(0, n, batch):
                ii = idx[s_:s_ + batch]
                R = self.rep(Z[ii], cache=True)
                o0, o1 = self.heads(R)
                xb, yb = X[ii][:, None], y[ii][:, None]
                m0 = (xb == 0).astype(float)
                m1 = 1.0 - m0
                d0 = 2 * m0 * (o0 - yb) / len(ii)
                d1 = 2 * m1 * (o1 - yb) / len(ii)
                gWH0 = R.T @ d0
                gbH0 = d0.sum(0)
                gWH1 = R.T @ d1
                gbH1 = d1.sum(0)
                dR = d0 @ self.WH[0].T + d1 @ self.WH[1].T
                # 균형 벌점: ||mean(R|x=1) - mean(R|x=0)||^2
                n1, n0 = m1.sum(), m0.sum()
                mu1_ = (m1 * R).sum(0) / max(n1, 1)
                mu0_ = (m0 * R).sum(0) / max(n0, 1)
                delta = mu1_ - mu0_
                pen = self.gamma * 2 * delta / len(ii)
                dR = dR + (m1 / max(n1, 1) - m0 / max(n0, 1)) * pen[None, :]
                Zc, z1, a1, z2, _ = self.cache
                dz2 = dR * (z2 > 0)
                gW2 = a1.T @ dz2
                gb2 = dz2.sum(0)
                dz1 = (dz2 @ self.W2.T) * (z1 > 0)
                self.opt.step([Zc.T @ dz1, dz1.sum(0), gW2, gb2, gWH0, gbH0, gWH1, gbH1])
        return self


cfr = CFRLite(5, seed=5).fit(Z, X, y)
t_cfr = cfr.tau(Zt)
p(f"{'CFR-lite (균형벌점)':16s} ATE오차 {ate_err(t_cfr):.3f}   PEHE {pehe(t_cfr):.3f}")
smd(cfr.rep(Z), "CFR-lite 표현")

# ══ 4. 콜라이더를 조정하면 딥러닝도 망가진다 ═══════════════════════════════
h("4  잘못된 조정: 콜라이더를 조정하면 딥러닝도 망가진다")
r = np.random.default_rng(3)
n = 30000
A = r.normal(0, 1, n)            # 관측 공변량(나이)
U = r.normal(0, 1, n)            # 미관측 교란(건강)
Xc = (0.9 * A + 0.9 * U + r.normal(0, 0.5, n) > 0).astype(float)
Yc = 2.0 * Xc + 0.9 * U + 0.7 * A + r.normal(0, 0.4, n)
p("참 효과 2.000, 참 모형 Y = 2·X + 0.9·U + 0.7·A")
b = lambda cols: np.linalg.lstsq(np.column_stack([np.ones(n)] + cols), Yc, rcond=None)[0][1]
p(f"  조정 없음(단순)      : {b([Xc]):.3f}")
p(f"  A(관측 교란)만 조정   : {b([Xc, A]):.3f}   <- 여전히 U 때문에 편향")
p(f"  A + U(진짜 교란 전부): {b([Xc, A, U]):.3f}   <- 참값")
S = (A + U + r.normal(0, 0.6, n) > 0.8).astype(float)   # 선택 지표 = 콜라이더
p(f"  A + S(콜라이더) 조정  : {b([Xc, A, S]):.3f}   <- 교란은 남고 콜라이더만 더해짐")
p("=> 조정집합은 '많이'가 아니라 DAG 가 정한다")

# ══ 5. DeepIV ═════════════════════════════════════════════════════════════
h("5  도구변수: 2SLS vs DeepIV 스타일 2단계")
n = 40000
r = np.random.default_rng(21)
Wz = r.normal(0, 1, (n, 3))
Iv = r.normal(0, 1, n)
U = r.normal(0, 1, n)                       # 미관측 교란
Xiv = 1.2 * Iv + 0.8 * Wz[:, 0] + 0.6 * U + r.normal(0, 0.7, n)
Yiv = 1.8 * Xiv + 1.5 * U + 0.7 * Wz[:, 1] + r.normal(0, 0.7, n)
p(f"참 효과 = 1.800")
p(f"  OLS(교란 무시)     : {np.linalg.lstsq(np.column_stack([np.ones(n),Xiv]),Yiv,rcond=None)[0][1]:.3f}")
# 1단계: X ~ (I, W) 적합 → 예측값
A1 = np.column_stack([np.ones(n), Iv, Wz])
xhat = A1 @ np.linalg.lstsq(A1, Xiv, rcond=None)[0]
A2 = np.column_stack([np.ones(n), xhat])
p(f"  2SLS               : {np.linalg.lstsq(A2, Yiv, rcond=None)[0][1]:.3f}")
# 1단계를 신경망으로(비선형 도구변수)
f1 = Net2(4, dh=48, seed=8).fit(np.column_stack([Iv, Wz]), Xiv, epochs=40)
xhat_nn = f1.fwd(np.column_stack([Iv, Wz]))[:, 0]
p(f"  DeepIV(1단계=MLP): {np.linalg.lstsq(np.column_stack([np.ones(n),xhat_nn]),Yiv,rcond=None)[0][1]:.3f}")
# 약한 도구변수
Iv2 = 0.05 * Iv + r.normal(0, 1, n)
Xiv2 = 0.15 * Iv2 + 0.8 * Wz[:, 0] + 0.6 * U + r.normal(0, 0.7, n)
A1b = np.column_stack([np.ones(n), Iv2, Wz])
xh2 = A1b @ np.linalg.lstsq(A1b, Xiv2, rcond=None)[0]
p(f"  약한 도구(상관 0.05): {np.linalg.lstsq(np.column_stack([np.ones(n),xh2]),Yiv,rcond=None)[0][1]:.3f}  <- 불안정")

# ══ 6. NOTEARS 스타일 연속 최적화 인과발견 ═════════════════════════════════
h("6  NOTEARS: 비순환 제약을 벌점으로 바꾼 연속 최적화")
n = 5000
r = np.random.default_rng(33)
A_ = r.normal(0, 1, n)
B_ = 0.9 * A_ + r.normal(0, 0.4, n)
C_ = -0.7 * A_ + 0.8 * B_ + r.normal(0, 0.4, n)
D_ = 0.6 * C_ + r.normal(0, 0.4, n)
Xm = np.column_stack([A_, B_, C_, D_])
Xm = (Xm - Xm.mean(0)) / Xm.std(0)
from scipy.linalg import expm
W = np.zeros((4, 4))
I4 = np.eye(4)
lam, rho, alpha = 0.10, 1.0, 0.0

def h_and_grad(Wm):
    Em = expm(Wm * Wm)
    return float(np.trace(Em) - 4), 2 * Wm * Em.T

for outer in range(12):
    for k in range(800):
        E = Xm @ (I4 - W).T
        hval, gh = h_and_grad(W)
        GW = -(2 / n) * E.T @ Xm + lam * np.sign(W) + (alpha + rho * hval) * gh
        W = W - 0.02 * GW
        np.fill_diagonal(W, 0)
    hval, _ = h_and_grad(W)
    alpha += rho * hval
    if hval > 0.25:
        rho *= 10
    if hval < 1e-8:
        break
Wt = W * (np.abs(W) > 0.25)
p("추정 인접행렬 (행=자식, 열=부모):")
for i2, row in enumerate(Wt):
    p("  " + "  ".join(f"{v:5.2f}" for v in row))
p(f"참 구조: A→B, A→C, B→C, C→D")
p(f"외부 루프 {outer+1}회, 최종 h(W)=tr(e^(W∘W))-d = {h_and_grad(W)[0]:.2e} (0 이면 DAG)")
p(f"임계값 0.25 적용 후 엣지 {int((np.abs(Wt)>0).sum())}개")

# ══ 7. 표현 붕괴 / 오버랩 부족 ═════════════════════════════════════════════
h("7  오버랩 부족: 성향점수 극단값에서의 추정")
n = 20000
r = np.random.default_rng(44)
Zr = r.normal(0, 1, n)
er = 1 / (1 + np.exp(-(2.5 * Zr)))
Xr2 = r.binomial(1, er)
Yr2 = 3.0 * Xr2 + 2.0 * Zr + r.normal(0, 0.5, n)
p(f"성향점수 범위 [{er.min():.4f}, {er.max():.4f}], 0.05 미만 비율 {(er<0.05).mean():.3f}")
w = np.where(Xr2 == 1, 1 / er, 1 / (1 - er))
p(f"IPW 가중치 최대 {w.max():.1f}, 상위 1% {np.quantile(w,0.99):.1f}")
p(f"IPW ATE = {(np.sum(w*Xr2*Yr2)/np.sum(w*Xr2) - np.sum(w*(1-Xr2)*Yr2)/np.sum(w*(1-Xr2))):.3f}")
wclip = np.minimum(w, 20)
p(f"가중치 상한 20 절단 후 = {(np.sum(wclip*Xr2*Yr2)/np.sum(wclip*Xr2) - np.sum(wclip*(1-Xr2)*Yr2)/np.sum(wclip*(1-Xr2))):.3f}")

# ══ 8. LiNGAM: 잔차의 비가우시안성으로 방향 식별 ═══════════════════════════
h("8  LiNGAM: 잔차 첨도로 방향 식별 (동일 구조, 노이즈 분포만 다르게)")
n2 = 20000


def kurt(v):
    v = v - v.mean()
    return float((v ** 4).mean() / (v ** 2).mean() ** 2 - 3)


def resid(yy, xx):
    A_ = np.column_stack([np.ones(len(xx)), xx])
    return yy - A_ @ np.linalg.lstsq(A_, yy, rcond=None)[0]


for name, draw in [("가우시안 ", lambda r_, k_: r_.normal(0, 1, k_)),
                   ("라플라스 ", lambda r_, k_: r_.laplace(0, 1 / np.sqrt(2), k_)),
                   ("균등     ", lambda r_, k_: r_.uniform(-1.73, 1.73, k_))]:
    rr_ = np.random.default_rng(5)
    Aa = draw(rr_, n2)
    e = 0.4 * draw(rr_, n2)
    Bb = 0.9 * Aa + e
    ka, kb = abs(kurt(resid(Bb, Aa))), abs(kurt(resid(Aa, Bb)))
    verdict = "A→B" if ka > kb else "B→A"
    p(f"{name} |kurt(잔차 A→B)|={ka:.3f}  |kurt(잔차 B→A)|={kb:.3f}  -> {verdict} (참 A→B)")

p("\n" + "=" * 66)
p("검증 완료.")
p("=" * 66)
