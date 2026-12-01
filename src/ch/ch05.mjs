// ch05.mjs — 5장 회귀·성향점수·IPW
import { overlapFig, balanceFig, pipelineFig } from '../figs.mjs';

export default {
  no: 5,
  title: '조정의 세 가지 도구',
  short: '조정의 도구',
  blocks: [
    { t: 'h1', no: '5장', text: '조정의 세 가지 도구', short: '조정의 도구',
      sub: '회귀, 성향점수, 역확률가중' },

    { t: 'lead', text: '조정집합을 찾았다면 이제 계산해야 한다. 같은 답을 세 가지 방법으로 구해 보고, 세 방법이 언제 같고 언제 갈라지는지 확인한다. 그리고 실제 데이터에서 가장 먼저 확인할 것 하나를 배운다: 균형.' },

    { t: 'h2', id: 'c5-1', text: '5.1  문제 설정' },
    { t: 'p', text: '관측 교란 $Z$ 하나, 처치 $X$(이진), 결과 $Y$(연속)인 가장 단순한 경우로 시작하자. 참 모형은 $Y = 60 - 5X + 3.5Z + \\varepsilon$ 이다. 즉 진짜 효과는 $-5.0$ 이다. 교란은 $Z$ 가 클수록 처치를 받을 확률이 높아지는 구조다.' },

    { t: 'code', caption: '5-1', title: '데이터를 만들고 세 방법으로 추정한다', code:
`import numpy as np

rng = np.random.default_rng(20261201)
n = 300_000

Z = rng.normal(0, 1, n)                       # 관측 교란
e = 1 / (1 + np.exp(-(0.2 + 1.6 * Z)))        # 참 성향점수
X = rng.binomial(1, e)
Y = 60 - 5.0 * X + 3.5 * Z + rng.normal(0, 4, n)

print(f"naive     {Y[X==1].mean() - Y[X==0].mean():+.3f}")   # -1.161

# (1) 회귀 조정
A = np.column_stack([np.ones(n), X, Z])
beta = np.linalg.lstsq(A, Y, rcond=None)[0]
print(f"회귀 조정  {beta[1]:+.3f}")                            # -5.008

# (2) IPW
w = np.where(X == 1, 1/e, 1/(1-e))
mu1 = np.sum(w*X*Y)/np.sum(w*X)
mu0 = np.sum(w*(1-X)*Y)/np.sum(w*(1-X))
print(f"IPW       {mu1-mu0:+.3f}")                          # -4.988` },

    { t: 'table', caption: '5-1  세 가지 추정과 참값',
      head: ['방법', '추정값', '오차', '핵심 아이디어'],
      align: ['l', 'r', 'r', 'l'],
      rows: [
        ['naive (아무것도 안 함)', '-1.161', '+3.839', '그냥 두 군 평균 비교'],
        ['회귀 조정', '-5.008', '-0.008', 'Z 를 공변량으로 넣는다'],
        ['IPW', '-4.988', '+0.012', 'Z 분포를 두 군에서 같게 만든다'],
        ['참값', '-5.000', '0', '—'],
      ] },

    { t: 'h2', id: 'c5-2', text: '5.2  회귀 조정: 왜 통하는가' },
    { t: 'p', text: '회귀에 $Z$ 를 넣으면 "같은 $Z$ 를 가진 사람끼리" 비교하는 것과 같아진다. 선형 모형에서는 이 직관이 계수 하나로 요약된다. 다만 두 가지 조건이 필요하다.' },
    { t: 'ul', items: [
      '**함수형이 맞아야 한다.** $Z$ 의 효과가 곡선이면 선형 회귀는 편향된다',
      '**교란을 빠뜨리면 안 된다.** 빠뜨린 변수는 편향으로 남는다',
    ] },

    { t: 'p', text: '또 하나 자주 놓치는 점: 회귀 계수는 **모형이 맞을 때만** 인과 효과다. $Z$ 의 효과가 비선형이면, 선형으로 조정한 계수는 참값에서 벗어난다. 9장에서 이 문제를 기계학습으로 완화한다.' },

    { t: 'h2', id: 'c5-3', text: '5.3  성향점수' },
    { t: 'p', text: '성향점수(propensity score)는 "$Z$ 가 이러할 때 처치를 받을 확률"이다. 로젠바움-루빈 정리에 따르면, 이 하나의 숫자만 조건화해도 교란이 제거된다.' },
    { t: 'eq', tex: 'e(z) = p(X=1 \\mid Z=z)', note: '공변량을 하나의 확률로 압축한다' },
    { t: 'p', text: '왜 압축해도 되는가? 성향점수가 같은 두 사람은 "처치받을 확률"이 같다. 그 확률을 만든 $Z$ 조합이 서로 달라도, 처치 배정 메커니즘이 같으므로 비교가 공정해진다.' },

    { t: 'code', caption: '5-2', title: '성향점수를 추정하고 매칭·층화·가중에 쓴다', code:
`import numpy as np
from sklearn.linear_model import LogisticRegression   # 실제 분석에서는 보통 이렇게

# 여기서는 참 성향점수를 쓴다(합성이라 가능). 실무에서는 아래 두 줄로 추정한다.
# clf = LogisticRegression(max_iter=1000).fit(Z.reshape(-1,1), X)
# e_hat = clf.predict_proba(Z.reshape(-1,1))[:, 1]

# 가중치의 분포를 먼저 본다 — 이걸 안 보면 조용히 망한다
print(f"가중치 평균 {w.mean():.3f}, 최대 {w.max():.1f}")
print(f"상위 1%    {np.quantile(w, 0.99):.1f}")

# 절단(trimming): 극단 가중치를 잘라 분산을 줄인다
w_clip = np.minimum(w, 20)
mu1c = np.sum(w_clip*X*Y)/np.sum(w_clip*X)
mu0c = np.sum(w_clip*(1-X)*Y)/np.sum(w_clip*(1-X))
print(f"절단 후 IPW {mu1c-mu0c:+.3f}")` },

    { t: 'fig', svg: overlapFig(), caption: '성향점수 분포. 두 군이 겹치는 구간에서만 공정한 비교가 가능하다. 오른쪽 끝처럼 겹침이 없으면 그 구간의 추정은 사실상 외삽이다.' },

    { t: 'box', kind: 'warn', title: '가중치를 먼저 보라',
      body: [{ t: 'p', text: 'IPW 는 가중치가 몇 개의 관측에 몰리면 분산이 폭발한다. 실무 순서는 항상 (1) 가중치 분포 확인 (2) 최대값·상위 1% 확인 (3) 필요하면 절단 (4) 그 다음 효과 추정이다. 이 순서를 건너뛰면 신뢰구간이 무의미해진다.' }] },

    { t: 'h2', id: 'c5-4', text: '5.4  균형 진단' },
    { t: 'p', text: '조정이 잘 됐는지는 **효과를 보기 전에** 확인할 수 있다. 처치군과 대조군의 공변량 분포가 비슷해졌는지 보는 것이다. 표준화 평균차(SMD)를 쓴다.' },
    { t: 'eq', tex: '\\text{SMD} = \\frac{\\bar z_{1} - \\bar z_{0}}{\\sqrt{(s_1^2 + s_0^2)/2}}', note: '0.1 미만이면 균형으로 본다 (관례)' },

    { t: 'fig', svg: balanceFig(), caption: '러브 플롯. 조정 전에는 0.7 수준이던 차이가 조정 후 0.1 아래로 내려온다. 효과 추정 전에 이 그림부터 확인한다.' },

    { t: 'code', caption: '5-3', title: 'SMD 를 계산하는 함수', code:
`import numpy as np

def smd(z, x):
    """표준화 평균차. x 는 0/1 처치."""
    z1, z0 = z[x == 1], z[x == 0]
    pooled = np.sqrt((z1.var(ddof=1) + z0.var(ddof=1)) / 2)
    return (z1.mean() - z0.mean()) / pooled

for name, zz in [("조정 전", Z), ("IPW 가중 후", None)]:
    if zz is None:
        # 가중 평균으로 다시 계산
        m1 = np.sum(w * X * Z) / np.sum(w * X)
        m0 = np.sum(w * (1-X) * Z) / np.sum(w * (1-X))
        pooled = np.sqrt((Z[X==1].var(ddof=1) + Z[X==0].var(ddof=1)) / 2)
        print(f"{name:12s} SMD {abs(m1-m0)/pooled:.3f}")
    else:
        print(f"{name:12s} SMD {abs(smd(zz, X)):.3f}")` },

    { t: 'h2', id: 'c5-5', text: '5.5  세 방법은 언제 같은가' },
    { t: 'table', caption: '5-2  방법별 강점과 약점',
      head: ['방법', '강점', '약점', '쓸 때'],
      align: ['l', 'l', 'l', 'l'],
      rows: [
        ['회귀 조정', '빠르고 해석이 쉽다', '함수형 가정에 민감, 외삽 위험', '교란이 적고 관계가 선형일 때'],
        ['성향점수 매칭', '균형을 직접 확인할 수 있다', '매칭 후 표본 손실, 모형 오설정', '처치군이 작을 때'],
        ['IPW', '전체 표본을 쓴다, 시간가변에도 확장', '극단 가중치에 취약', '종단·생존 자료'],
        ['이중강건 (AIPW)', '둘 중 하나만 맞아도 된다', '구현이 복잡', '기본값으로 권장'],
      ] },

    { t: 'p', text: '실무에서는 회귀와 IPW 를 **둘 다** 돌려 결과가 비슷한지 본다. 크게 다르면 모형 오설정이나 오버랩 부족을 의심한다. 이중강건 추정량(AIPW)은 두 모형을 결합해 이 위험을 줄인다.' },

    { t: 'code', caption: '5-4', title: 'AIPW: 두 모형을 결합한다', code:
`import numpy as np

rng = np.random.default_rng(20261201)
n = 300_000
Z = rng.normal(0, 1, n)
e = 1 / (1 + np.exp(-(0.2 + 1.6 * Z)))
X = rng.binomial(1, e)
Y = 60 - 5.0 * X + 3.5 * Z + rng.normal(0, 4, n)
w = np.where(X == 1, 1/e, 1/(1-e))

def fit_linear(y, A):
    return np.linalg.lstsq(A, y, rcond=None)[0]

A1 = np.column_stack([np.ones(n), Z])
m1 = A1 @ fit_linear(Y[X == 1], A1[X == 1])
# 전체 표본에 대해 예측 (처치별 counterfactual)
m0_all = A1 @ fit_linear(Y[X == 0], A1[X == 0])
m1_all = A1 @ fit_linear(Y[X == 1], A1[X == 1])

aipw = np.mean(m1_all - m0_all
               + X * (Y - m1_all) / e
               - (1 - X) * (Y - m0_all) / (1 - e))
print(f"IPW  {np.sum(w*X*Y)/np.sum(w*X) - np.sum(w*(1-X)*Y)/np.sum(w*(1-X)):+.3f}")
print(f"AIPW {aipw:+.3f}")` },

    { t: 'box', kind: 'med', title: '임상 적용: 성향점수 매칭 논문을 읽을 때',
      body: [{ t: 'p', text: '관찰연구에서 성향점수 매칭을 썼다면 다음 세 가지를 확인한다. (1) 매칭 후 SMD 표가 있는가 (2) 공통지지 영역(overlap)을 보고했는가 (3) 매칭으로 잃은 표본이 얼마인가. 이 셋이 없으면 효과 추정치를 그대로 믿기 어렵다.' }] },

    { t: 'h2', id: 'c5-6', text: '5.6  요약' },
    { t: 'ul', items: [
      '회귀·성향점수·IPW 는 같은 조정 원리의 다른 구현이다.',
      '세 방법 모두 "교란을 모두 관측했다"는 가정에 기대고 있다.',
      '효과를 보기 전에 균형(SMD < 0.1)과 가중치 분포를 먼저 확인한다.',
      '두 방법을 함께 돌려 결과가 비슷한지 보는 것이 가장 실용적인 점검이다.',
    ] },

    { t: 'h2', id: 'c5-ex', text: '5.7  연습문제' },
    { t: 'box', kind: 'ex', title: '5-1  손으로 IPW',
      body: [{ t: 'p', text: '네 명이 있다. (처치, 성향점수, 결과) = (1, 0.8, 10), (1, 0.5, 20), (0, 0.5, 30), (0, 0.2, 40). IPW 로 처치군 평균과 대조군 평균을 구하고 차이를 쓰시오.' }] },
    { t: 'box', kind: 'ex', title: '5-2  SMD 해석',
      body: [{ t: 'p', text: '매칭 후 SMD 표에서 "나이 0.28, 성별 0.04, 병기 0.31" 이 나왔다. 어떻게 판단하고 무엇을 할 것인가?' }] },
    { t: 'box', kind: 'ex', title: '5-3  왜 절단인가',
      body: [{ t: 'p', text: 'IPW 가중치 최대값이 1,600 이고 상위 1%가 14 였다. 절단했더니 추정값이 -5.03 에서 -3.56 으로 바뀌었다. 무엇을 의미하며, 어느 쪽을 보고할 것인가?' }] },

    { t: 'h2', id: 'c5-sol', text: '5.8  정답과 해설' },
    { t: 'box', kind: 'ans', title: '5-1',
      body: [
        { t: 'p', text: '처치군: 가중치 $1/0.8 = 1.25$, $1/0.5 = 2.0$. 가중평균 $= (1.25 \\times 10 + 2.0 \\times 20)/(1.25+2.0) = (12.5+40)/3.25 = 16.15$.' },
        { t: 'p', text: '대조군: $1/0.5 = 2.0$, $1/0.8 = 1.25$. 가중평균 $= (2.0 \\times 30 + 1.25 \\times 40)/3.25 = (60+50)/3.25 = 33.85$.' },
        { t: 'p', text: '차이 $= 16.15 - 33.85 = -17.69$. (대조군의 가중치는 $1/(1-e)$ 이므로 $1/0.5 = 2.0$, $1/(1-0.2) = 1.25$ 다.)' },
      ] },
    { t: 'box', kind: 'ans', title: '5-2',
      body: [{ t: 'p', text: '나이와 병기가 0.1 을 넘으므로 균형이 잡히지 않았다. 매칭을 세밀화(칼리퍼 축소, 정확 매칭 추가)하거나, 이 변수들을 회귀에 함께 넣는 이중 조정, 또는 층화로 다시 맞춘다. 그대로 효과를 보고하면 안 된다.' }] },
    { t: 'box', kind: 'ans', title: '5-3',
      body: [{ t: 'p', text: '가중치 최대 1,600 은 한 사람이 처치군 전체를 대표하는 셈이다. 절단은 분산을 줄이지만 편향을 만든다. 두 값을 함께 보고하고, 절단 기준(10, 20, 50)을 바꿔 가며 만든 표를 함께 제시하는 것이 정직하다. 오버랩 부족 자체를 결론의 한계로 적는다.' }] },
  ],
};
