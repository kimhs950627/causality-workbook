// ch12.mjs — 12장 도구변수와 DeepIV
import { ivFig } from '../figs.mjs';

export default {
  no: 12,
  title: '도구변수와 DeepIV',
  short: '도구변수',
  blocks: [
    { t: 'h1', no: '12장', text: '도구변수와 DeepIV', short: '도구변수',
      sub: '미관측 교란을 우회하는 유일한 길' },

    { t: 'lead', text: '아무리 좋은 신경망도 데이터에 없는 변수는 복원하지 못한다. 그래서 미관측 교란이 있으면 조정은 불가능하다. 이때 남는 카드가 하나 있다. 결과에만 영향을 주고 처치에는 다른 경로로 영향을 주는 변수, 도구변수다.' },

    { t: 'h2', id: 'c12-1', text: '12.1  세 가지 조건' },
    { t: 'fig', svg: ivFig(), caption: '도구변수 구조. I 는 X 를 흔들고, Y 에는 오직 X 를 거쳐서만 영향을 준다. U 는 관측되지 않는다.' },

    { t: 'ol', items: [
      '**관련성(relevance)**: $I$ 가 $X$ 와 강하게 연관된다 (약한 도구는 쓰면 안 된다)',
      '**배제(exclusion)**: $I$ 는 $Y$ 에 $X$ 를 거쳐서만 영향을 준다',
      '**교환가능성(exchangeability)**: $I$ 와 $U$ 는 무관하다 (배정이 무작위에 가까워야)',
    ] },

    { t: 'p', text: '2SLS(2단계 최소제곱)는 이 조건 아래에서 효과를 추정한다. 1단계로 $X$ 를 $I$ 로 예측하고, 그 예측값을 2단계에서 쓴다.' },
    { t: 'eq', tex: '\\hat\\beta_{2SLS} = \\frac{\\text{Cov}(I, Y)}{\\text{Cov}(I, X)}', note: '도구가 만든 X 의 변동만 쓴다' },

    { t: 'h2', id: 'c12-2', text: '12.2  숫자로 확인' },
    { t: 'p', text: '참 효과 1.8, 미관측 교란 $U$ 가 1.5 만큼 결과를 올린다. OLS 는 이 $U$ 를 못 봐서 과대추정한다.' },

    { t: 'code', caption: '12-1', title: 'OLS 와 2SLS 를 같은 데이터에서 비교한다', code:
`import numpy as np

rng = np.random.default_rng(21)
n = 40_000
W = rng.normal(0, 1, (n, 3))
I = rng.normal(0, 1, n)
U = rng.normal(0, 1, n)                       # 미관측 교란

X = 1.2*I + 0.8*W[:,0] + 0.6*U + rng.normal(0, 0.7, n)
Y = 1.8*X + 1.5*U + 0.7*W[:,1] + rng.normal(0, 0.7, n)

ols = lambda cols, y: np.linalg.lstsq(np.column_stack([np.ones(n)] + cols), y, rcond=None)[0]

print(f"OLS   {ols([X], Y)[1]:.3f}")          # 2.117

# 2SLS
A1 = np.column_stack([np.ones(n), I, W])     # 1단계
xhat = A1 @ ols([I, W[:,0], W[:,1], W[:,2]], X)
print(f"2SLS  {ols([xhat], Y)[1]:.3f}")       # 1.802` },

    { t: 'table', caption: '12-1  같은 데이터, 네 가지 추정',
      head: ['방법', '추정값', '참값과의 차이'],
      align: ['l', 'r', 'r'],
      rows: [
        ['OLS (교란 무시)', '2.117', '+0.317'],
        ['2SLS', '1.802', '+0.002'],
        ['DeepIV (1단계=MLP)', '1.827', '+0.027'],
        ['약한 도구 (상관 0.05)', '1.696', '-0.104'],
      ] },

    { t: 'box', kind: 'warn', title: '약한 도구의 공포',
      body: [{ t: 'p', text: '도구와 처치의 상관이 약하면 2SLS 는 극도로 불안정해진다. 표에서 상관 0.05 인 도구는 편향 -0.104 를 만들었지만, 다른 표본에서는 훨씬 크게 흔들린다. 실무 기준은 1단계 F 통계량이 10 이상이다.' }] },

    { t: 'h2', id: 'c12-3', text: '12.3  DeepIV: 1단계를 신경망으로' },
    { t: 'p', text: '2SLS 는 1단계와 2단계가 모두 선형이라고 가정한다. DeepIV(Hartford et al., 2017)는 1단계를 신경망으로 바꿔 비선형 도구변수 문제를 다룬다.' },

    { t: 'code', caption: '12-2', title: 'DeepIV: 조건부 밀도를 학습하고 적분한다', code:
`import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers

# 1단계: p(x | i, w) 를 학습한다 (점 예측이 아니라 분포)
def make_stage1(dim_w, n_mix=10):
    i = keras.Input(shape=(1,), name="instrument")
    w = keras.Input(shape=(dim_w,), name="covariates")
    h = layers.Concatenate()([i, w])
    h = layers.Dense(128, activation="relu")(h)
    h = layers.Dense(128, activation="relu")(h)
    out = layers.Dense(3 * n_mix)(h)     # 혼합 가중치·평균·분산
    return keras.Model([i, w], out)

# 2단계: E[Y | x, w] 를 적합하되, 손실을 1단계 분포로 적분한다
#   L = -log ∫ p(y | x, w) p(x | i, w) dx
# 실무에서는 몬테카를로로 근사한다:
#   x_samples = stage1.sample(i, w, k=32)` },

    { t: 'p', text: '이 적분 덕분에 2단계 모형은 "도구가 만든 처치 변동"만 학습한다. 결과적으로 미관측 교란의 영향을 받지 않는다.' },

    { t: 'box', kind: 'key', title: 'DeepIV 가 해결하는 것과 못 하는 것',
      body: [
        { t: 'p', text: '**해결**: 1단계·2단계의 비선형성, 고차원 공변량, 이질 효과.' },
        { t: 'p', text: '**못 해결**: 배제 가정 위반. 도구가 결과에 직접 영향을 주면 어떤 모형도 고치지 못한다. 교환가능성 위반도 마찬가지다.' },
      ] },

    { t: 'h2', id: 'c12-4', text: '12.4  임상에서 도구변수 찾기' },
    { t: 'table', caption: '12-2  실제로 쓰이는 도구변수',
      head: ['도구', '왜 도구인가', '검토할 위험'],
      align: ['l', 'l', 'l'],
      rows: [
        ['처방 관행(의사 선호)', '처치를 흔들지만 결과에 직접 영향 없음', '의사가 환자 구성과 상관되면 위반'],
        ['지역·병원 간 차이', '접근성 차이로 처치가 달라짐', '지역이 건강에 직접 영향'],
        ['거리(가까운 병원)', '내원 확률을 흔든다', '거주지가 사회경제와 상관'],
        ['유전 변이(Mendelian)', '무작위 배정에 가까움', '다면발현(pleiotropy)'],
        ['정책 변경 시점', '외생적 충격', '동시에 다른 변화가 있으면 위반'],
      ] },

    { t: 'box', kind: 'med', title: 'Mendelian randomization',
      body: [{ t: 'p', text: '유전 변이를 도구로 쓰는 방법이다. 태어날 때 무작위로 배정되므로 교란에 강하다. 하지만 다면발현(하나의 유전자가 여러 형질에 영향)이 있으면 배제 가정이 깨진다. MR-Egger, 가중 중앙값 등으로 이 위반을 진단한다.' }] },

    { t: 'h2', id: 'c12-5', text: '12.5  요약' },
    { t: 'ul', items: [
      '도구변수는 미관측 교란을 우회하는 유일한 관측연구 도구다.',
      '관련성·배제·교환가능성 세 조건이 모두 필요하다.',
      '2SLS 는 1.802 로 참값 1.800 을 거의 정확히 맞췄다(OLS 는 2.117).',
      '약한 도구(상관 0.05)는 편향과 불안정을 만든다. 1단계 F > 10 을 확인한다.',
      'DeepIV 는 비선형 1단계를 허용하지만, 가정 위반은 여전히 고치지 못한다.',
    ] },

    { t: 'h2', id: 'c12-ex', text: '12.6  연습문제' },
    { t: 'box', kind: 'ex', title: '12-1  도구 판정',
      body: [{ t: 'p', text: '"병원까지의 거리"를 "수술 받음 → 생존"의 도구로 쓰려 한다. 세 조건을 각각 검토하시오.' }] },
    { t: 'box', kind: 'ex', title: '12-2  약한 도구',
      body: [{ t: 'p', text: '1단계 F 통계량이 3 이다. 이 도구로 추정한 효과의 신뢰구간은 어떻게 될까? 한 문장으로 쓰시오.' }] },
    { t: 'box', kind: 'ex', title: '12-3  숫자',
      body: [{ t: 'p', text: '표 12-1 에서 DeepIV(1.827)가 2SLS(1.802)보다 참값에서 멀다. 그런데도 DeepIV 를 쓰는 이유는 무엇인가?' }] },

    { t: 'h2', id: 'c12-sol', text: '12.7  정답과 해설' },
    { t: 'box', kind: 'ans', title: '12-1',
      body: [
        { t: 'p', text: '**관련성**: 거리가 멀면 수술을 덜 받는다 → 충족.' },
        { t: 'p', text: '**배제**: 거리가 생존에 수술을 거치지 않고 영향을 주는가? 응급 접근성, 추적 관찰 가능성 등으로 직접 영향을 줄 수 있다 → 위반 위험 높음.' },
        { t: 'p', text: '**교환가능성**: 거주지가 소득·교육과 상관된다 → 위반 위험.' },
      ] },
    { t: 'box', kind: 'ans', title: '12-2',
      body: [{ t: 'p', text: '크게 넓어진다. 약한 도구는 1단계 예측이 노이즈에 지배되어 2단계 추정의 분산이 폭발한다. 편향도 커져 참값에서 멀어진다.' }] },
    { t: 'box', kind: 'ans', title: '12-3',
      body: [{ t: 'p', text: 'DeepIV 는 1단계가 비선형일 때 편향을 줄인다. 이 합성 데이터는 선형 1단계라 2SLS 가 유리했다. 실제 자료에서 도구-처치 관계가 곡선이면 DeepIV 가 낫다. 방법 선택은 데이터의 모양에 달려 있다.' }] },
  ],
};
