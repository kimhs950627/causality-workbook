// ch13.mjs — 13장 반사실과 개인화
import { counterfactualFig, dag } from '../figs.mjs';

const scmFig = () => dag(
  [{ id: 'U1', x: 90, y: 50, label: 'U₁', r: 20, dashed: true, fill: '#F7F4F2' },
   { id: 'U2', x: 370, y: 50, label: 'U₂', r: 20, dashed: true, fill: '#F7F4F2' },
   { id: 'X', x: 150, y: 150, label: 'X' },
   { id: 'M', x: 300, y: 150, label: 'M' },
   { id: 'Y', x: 225, y: 235, label: 'Y' }],
  [{ a: 'U1', b: 'X' }, { a: 'U1', b: 'M' }, { a: 'U2', b: 'M' }, { a: 'U2', b: 'Y' },
   { a: 'X', b: 'M' }, { a: 'M', b: 'Y' }],
  { w: 470, h: 290, legend: '구조방정식 모형: 각 변수는 부모와 잡음의 함수' });

export default {
  no: 13,
  title: '반사실과 개인화',
  short: '반사실',
  blocks: [
    { t: 'h1', no: '13장', text: '반사실과 개인화', short: '반사실',
      sub: '"이 환자에게" 효과를 말할 수 있는가' },

    { t: 'lead', text: '평균 처치효과(ATE)는 정책에는 충분하지만 침상에서는 부족하다. 65세 남성과 30세 여성은 같은 약에 다르게 반응한다. 이 장은 개인 수준 효과(CATE)를 추정하는 방법과, 그 한계를 다룬다.' },

    { t: 'h2', id: 'c13-1', text: '13.1  ATE, CATE, 그리고 개인 효과' },
    { t: 'table', caption: '13-1  세 가지 효과',
      head: ['이름', '정의', '쓸 수 있는 곳'],
      align: ['l', 'l', 'l'],
      rows: [
        ['개인 효과', '$Y_i(1) - Y_i(0)$', '원칙적으로 관측 불가'],
        ['조건부 효과 (CATE)', '$E[Y(1)-Y(0) \\mid Z=z]$', '환자군별 의사결정'],
        ['평균 효과 (ATE)', '$E[Y(1)-Y(0)]$', '정책·예산'],
      ] },

    { t: 'p', text: '개인 효과는 근본 문제(fundamental problem) 때문에 직접 관측할 수 없다. 같은 사람이 두 세계에 동시에 있을 수 없기 때문이다. CATE 는 같은 특성을 가진 사람들을 묶어 평균을 낸 것으로, 실무에서 개인화의 현실적인 형태다.' },

    { t: 'fig', svg: counterfactualFig(), caption: '관측 세계와 반사실 세계. 같은 사람의 두 결과를 동시에 볼 수 없다는 것이 근본 문제다.' },

    { t: 'h2', id: 'c13-2', text: '13.2  이질 효과를 찾아내기' },
    { t: 'p', text: '합성 데이터로 시작하자. 효과가 나이에 따라 변한다. 젊을수록 크고, 고령에서는 작아진다.' },
    { t: 'code', caption: '13-1', title: '나이 사분위로 나눠 효과를 본다', code:
`import numpy as np, pandas as pd

rng = np.random.default_rng(20261201)
n = 200_000
age = np.clip(rng.normal(60, 12, n), 30, 90)
X = rng.binomial(1, 0.5, n)
tau = -6.0 + 0.12 * (age - 60)          # 나이 들수록 효과가 약해진다
Y = 100 + tau * X + 0.05 * age + rng.normal(0, 5, n)

q = pd.qcut(age, 4, labels=["Q1", "Q2", "Q3", "Q4"])
g = pd.DataFrame({"age": age, "X": X, "Y": Y, "q": q}) \\
      .groupby(["q", "X"], observed=True).Y.mean().unstack()
g["차이"] = g[1] - g[0]
print(g.round(3))` },

    { t: 'table', caption: '13-2  나이 사분위별 효과',
      head: ['분위', '대조군 평균', '처치군 평균', '차이 (효과)'],
      align: ['l', 'r', 'r', 'r'],
      rows: [
        ['Q1 (젊음)', '102.243', '94.404', '-7.839'],
        ['Q2', '102.788', '96.339', '-6.449'],
        ['Q3', '103.171', '97.675', '-5.496'],
        ['Q4 (고령)', '103.734', '99.616', '-4.118'],
      ] },

    { t: 'p', text: '효과가 $-7.84$ 에서 $-4.12$ 로 꾸준히 줄어든다. 평균 $-5.99$ 만 보고하면 이 구조를 놓친다. 고령 환자에게는 이득이 작고, 젊은 환자에게는 크다.' },

    { t: 'h2', id: 'c13-3', text: '13.3  CATE 를 학습하는 방법' },
    { t: 'p', text: 'CATE 를 추정하는 접근은 크게 셋이다.' },
    { t: 'table', caption: '13-3  CATE 추정 접근',
      head: ['접근', '방법', '장점', '단점'],
      align: ['l', 'l', 'l', 'l'],
      rows: [
        ['메타러너', 'T/S/X-learner', '구현 쉬움', '편향에 취약'],
        ['인과 포레스트', 'causal forest', '신뢰구간 제공', '표본 필요'],
        ['표현학습', 'TARNet, CFR', '고차원 공변량', '해석 어려움'],
        ['직접 모형', 'X-learner', '불균형 처치군에 강함', '구현 복잡'],
      ] },

    { t: 'code', caption: '13-2', title: 'X-learner: 처치군이 작을 때 강하다', code:
`# 앞 절 13-1 의 age, X, Y 를 그대로 쓴다
import numpy as np

def ols(y, cols):
    A = np.column_stack([np.ones(len(y))] + cols)
    return np.linalg.lstsq(A, y, rcond=None)[0]

# 1단계: 각 군에서 결과모형 적합
m1 = ols(Y[X == 1], [age[X == 1]])
m0 = ols(Y[X == 0], [age[X == 0]])

# 2단계: 상대 군 모형으로 개인효과의 대리값을 만든다
D1 = Y[X == 1] - (m0[0] + m0[1] * age[X == 1])   # 처치군의 대리 효과
D0 = (m1[0] + m1[1] * age[X == 0]) - Y[X == 0]   # 대조군의 대리 효과

# 3단계: 대리 효과를 공변량으로 회귀
t1 = ols(D1, [age[X == 1]])
t0 = ols(D0, [age[X == 0]])
print(f"tau(age=40) = {0.5*(t1[0]+t1[1]*40) + 0.5*(t0[0]+t0[1]*40):.2f}")
print(f"tau(age=80) = {0.5*(t1[0]+t1[1]*80) + 0.5*(t0[0]+t0[1]*80):.2f}")` },

    { t: 'h2', id: 'c13-4', text: '13.4  개인화의 한계' },
    { t: 'box', kind: 'warn', title: 'CATE 를 처방에 쓸 때의 세 가지 위험',
      body: [
        { t: 'p', text: '**과적합**: 하위군을 잘게 나누면 우연한 차이가 효과처럼 보인다. 사전 등록된 하위군만 쓴다.' },
        { t: 'p', text: '**오버랩 부족**: 특정 하위군에 처치 사례가 없으면 그 CATE 는 외삽이다.' },
        { t: 'p', text: '**정책 학습과의 혼동**: "효과가 큰 사람을 찾기"와 "전체 이득을 최대화하기"는 다른 문제다.' },
      ] },

    { t: 'code', caption: '13-3', title: '정책 학습: 누구에게 줄 것인가', code:
`# 13-1 의 age 로 계산한다
import numpy as np

rng = np.random.default_rng(20261201)
age = np.clip(rng.normal(60, 12, 200_000), 30, 90)

# CATE 추정치가 있고, 처치 비용이 c 라 하자
# 규칙: CATE > c 인 사람에게만 준다
cate = -6.0 + 0.12 * (age - 60)
cost = -5.0

give = cate > cost
print(f"처치 대상 비율 {give.mean():.2f}")
print(f"총 이득 {np.sum((cate - cost)[give]):.1f}")` },

    { t: 'box', kind: 'med', title: '임상에서 CATE',
      body: [{ t: 'p', text: '고혈압 약의 효과가 나이·신기능에 따라 다르다는 것은 잘 알려져 있다. CATE 모형은 이런 이질성을 데이터에서 확인한다. 다만 개별 환자에게 "당신의 효과는 -7.8"이라고 말할 수는 없다. 신뢰구간이 그만큼 넓기 때문이다. 실무적으로는 "이 환자군의 평균 효과"로 표현한다.' }] },

    { t: 'h2', id: 'c13-5', text: '13.5  요약' },
    { t: 'ul', items: [
      '개인 효과는 관측 불가하고, CATE 는 하위군 평균으로 근사한다.',
      '이질 효과는 실재한다(나이 사분위에서 -7.84 → -4.12).',
      'X-learner 는 처치군이 작을 때 유용하다.',
      'CATE 를 처방에 쓸 때는 과적합·오버랩·정책 목표를 구분해야 한다.',
    ] },

    { t: 'h2', id: 'c13-ex', text: '13.6  연습문제' },
    { t: 'box', kind: 'ex', title: '13-1  하위군',
      body: [{ t: 'p', text: '표 13-2 에서 Q4 의 효과는 -4.118 이다. 이 값의 신뢰구간이 넓다면, 임상 결정에 어떻게 반영해야 하는가?' }] },
    { t: 'box', kind: 'ex', title: '13-2  정책 학습',
      body: [{ t: 'p', text: 'CATE 가 -8 (젊은 군)과 -3 (고령군)이고, 처치 비용이 -5 라면 누구에게 줄 것인가? 총 이득은 어떻게 계산하는가?' }] },
    { t: 'box', kind: 'ex', title: '13-3  과적합',
      body: [{ t: 'p', text: '하위군 20개를 만들어 그중 하나에서만 유의한 효과가 나왔다. 어떻게 판단할 것인가?' }] },

    { t: 'h2', id: 'c13-sol', text: '13.7  정답과 해설' },
    { t: 'box', kind: 'ans', title: '13-1',
      body: [{ t: 'p', text: '신뢰구간이 0 을 포함하면 "고령에서 효과가 없다"고 단정할 수 없다. 점추정 -4.1 이라도 구간이 [-9, +1] 이면 이득과 손해를 모두 배제하지 못한다. 이때는 전체 ATE 를 기본으로 하고, 하위군은 탐색적 결과로 표시한다.' }] },
    { t: 'box', kind: 'ans', title: '13-2',
      body: [{ t: 'p', text: '젊은 군에게만 준다(효과 -8 > 비용 -5). 총 이득은 $\\sum_{i: \\tau_i > c}(\\tau_i - c)$ 로, 젊은 군 인원 $\\times 3$ 이 된다.' }] },
    { t: 'box', kind: 'ans', title: '13-3',
      body: [{ t: 'p', text: '다중비교 문제다. 20개 중 1개가 우연히 유의할 확률은 $1-0.95^{20} \\approx 0.64$ 로 높다. 사전 가설이 아니면 검증 코호트에서 재현하기 전까지는 우연으로 본다.' }] },
  ],
};
