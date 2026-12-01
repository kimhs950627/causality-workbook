// ch09.mjs — 9장 머신러닝으로 조정하기
import { tarnetFig, balanceFig } from '../figs.mjs';

export default {
  no: 9,
  title: '머신러닝으로 조정하기',
  short: 'ML 조정',
  blocks: [
    { t: 'h1', no: 9, text: '머신러닝으로 조정하기', short: 'ML 조정',
      sub: '함수형 가정을 버리고도 편향을 남기지 않는 법' },

    { t: 'lead', text: '회귀 조정은 교란 $Z$ 의 효과가 직선이라고 가정한다. 실제로는 곡선이고, 상호작용도 있다. 신경망은 그 모양을 데이터에서 배운다. 그런데 "그냥 신경망에 다 넣으면 되지 않나?"는 틀렸다. 이 장은 왜 틀렸는지, 그리고 무엇을 바꿔야 하는지를 다룬다.' },

    { t: 'h2', id: 'c9-1', text: '9.1  왜 그냥 넣으면 안 되는가' },
    { t: 'p', text: '처치 $X$ 를 특징 하나로 넣고 $Y$ 를 예측하는 신경망(S-learner)은 예측은 잘한다. 하지만 인과 효과를 뽑으려면 두 가지가 어긋난다.' },
    { t: 'ul', items: [
      '**정규화 편향**: 신경망은 $X$ 의 계수를 0 쪽으로 줄이려 한다. 효과가 작으면 통째로 지워진다.',
      '**공변량 불균형**: 두 군의 $Z$ 분포가 다르면, 한쪽 군에 없는 영역에서 예측하게 된다(외삽).',
    ] },

    { t: 'p', text: '특히 두 번째가 치명적이다. 처치군에 60세 이상이 없는데 그 구간의 처치 효과를 예측하면, 신경망은 조용히 엉뚱한 값을 내놓는다. 오류 메시지도 없다.' },

    { t: 'code', caption: '9-1', title: 'S-learner: X 를 특징으로 넣는다', code:
`import numpy as np
import tensorflow as tf
from tensorflow import keras

def make_slearner(dim):
    inp = keras.Input(shape=(dim + 1,))          # Z + X
    h = keras.layers.Dense(64, activation="relu")(inp)
    h = keras.layers.Dense(64, activation="relu")(h)
    out = keras.layers.Dense(1)(h)
    m = keras.Model(inp, out)
    m.compile(optimizer=keras.optimizers.Adam(2e-3), loss="mse")
    return m

model = make_slearner(Z.shape[1])
model.fit(np.column_stack([Z, X]), y, epochs=40, batch_size=512, verbose=0)

# 반사실 예측: 같은 Z 에 대해 X=1 과 X=0 을 각각 넣는다
Zt1 = np.column_stack([Zt, np.ones(len(Zt))])
Zt0 = np.column_stack([Zt, np.zeros(len(Zt))])
tau_hat = model.predict(Zt1, verbose=0)[:, 0] - model.predict(Zt0, verbose=0)[:, 0]
print(f"ATE {tau_hat.mean():.3f}")` },

    { t: 'h2', id: 'c9-2', text: '9.2  실험: 메타러너 vs 표현학습' },
    { t: 'p', text: '같은 데이터, 같은 용량의 신경망으로 네 가지를 비교한다. 데이터는 교란 5개, 이질 처치효과(나이·변수에 따라 효과가 다름), 참 ATE $2.740$ 이다. 단순 평균차는 $4.831$ 로 크게 부풀어 있다.' },

    { t: 'table', caption: '9-1  네 가지 접근의 실제 성능 (n=30,000, 테스트 20,000)',
      head: ['방법', 'ATE 오차', 'PEHE (개인효과 오차)', '비고'],
      align: ['l', 'r', 'r', 'l'],
      rows: [
        ['T-learner (군별 MLP)', '0.047', '0.347', '단순하지만 데이터를 반으로 나눔'],
        ['S-learner (X를 특징으로)', '0.085', '0.338', '정규화 편향 위험'],
        ['TARNet (공유표현+2헤드)', '0.082', '**0.261**', '표현을 공유해 개인효과 개선'],
        ['CFR-lite (균형벌점 추가)', '0.053', '0.289', '균형 개선, 개인효과는 약간 손해'],
        ['오라클 (정답)', '0.000', '0.000', '참조용'],
      ] },

    { t: 'p', text: 'TARNet 은 ATE 오차에서 T-learner 보다 나쁘지만(0.082 vs 0.047), 개인효과(PEHE)에서는 확실히 낫다(0.261 vs 0.347). 즉 "평균은 잘 맞는데 개인별로는 틀린" 모형과 "평균은 조금 틀리지만 개인별로는 나은" 모형이 다르다.' },

    { t: 'fig', svg: tarnetFig(), caption: 'TARNet 구조. 표현 φ(Z) 를 공유하고 처치별 헤드를 둔다. 손실은 각자 자기 군의 헤드에만 흐른다.' },

    { t: 'code', caption: '9-2', title: 'TARNet 을 keras 로 만든다', code:
`import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers

def make_tarnet(dim, dh=64):
    z = keras.Input(shape=(dim,), name="covariates")
    shared = layers.Dense(dh, activation="relu")(z)
    shared = layers.Dense(dh, activation="relu", name="phi")(shared)

    h0 = layers.Dense(dh, activation="relu")(shared)
    h1 = layers.Dense(dh, activation="relu")(shared)
    y0 = layers.Dense(1, name="y0")(h0)
    y1 = layers.Dense(1, name="y1")(h1)

    model = keras.Model(z, [y0, y1])

    # 핵심: 각 표본의 손실을 자기 처치군 헤드에만 흘린다
    def masked_mse(y_true, y_pred, t):
        return tf.reduce_mean(tf.square(y_true - tf.squeeze(y_pred)) * t)

    model.compile(optimizer=keras.optimizers.Adam(2e-3), loss={"y0": "mse", "y1": "mse"})
    return model

# 훈련 루프 (마스킹된 손실을 쓰려면 직접 쓴다)
model = make_tarnet(Z.shape[1])
opt = keras.optimizers.Adam(2e-3)

for epoch in range(40):
    idx = np.random.permutation(len(y))
    for s in range(0, len(y), 512):
        b = idx[s:s+512]
        with tf.GradientTape() as tape:
            o0, o1 = model(Z[b], training=True)
            loss = (masked_mse(y[b], o0, 1 - X[b].astype("float32"))
                    + masked_mse(y[b], o1, X[b].astype("float32")))
        g = tape.gradient(loss, model.trainable_variables)
        opt.apply_gradients(zip(g, model.trainable_variables))

tau = (model.predict(Zt, verbose=0)[1] - model.predict(Zt, verbose=0)[0]).ravel()` },

    { t: 'h2', id: 'c9-3', text: '9.3  균형을 손실에 넣기' },
    { t: 'p', text: 'TARNet 의 표현 $\phi(Z)$ 가 두 군에서 같은 분포를 갖게 만들면, 남은 차이는 표현이 흡수한다. 이를 손실에 벌점으로 넣은 것이 CFR(균형 표현)이다.' },
    { t: 'eq', tex: '\\mathcal{L} = \\mathcal{L}_{\\text{예측}} + \\gamma \\cdot \\text{MMD}\\left(\\phi(Z) \\mid X=1,\\; \\phi(Z) \\mid X=0\\right)' },

    { t: 'table', caption: '9-2  균형 벌점의 효과 (표준화 평균차 SMD)',
      head: ['표현', '평균 SMD', '최대 SMD'],
      align: ['l', 'r', 'r'],
      rows: [
        ['원 공변량 Z', '0.291', '0.709'],
        ['TARNet 표현', '0.292', '0.666'],
        ['CFR-lite 표현', '**0.161**', '0.507'],
      ] },

    { t: 'p', text: '균형은 확실히 개선되지만 공짜가 아니다. CFR-lite 는 ATE 오차가 0.053 으로 TARNet(0.082) 보다 좋아졌지만, PEHE 는 0.289 로 나빠졌다. 균형을 강하게 요구하면 표현이 처치 예측에 특화되어 개인효과 정보가 손실될 수 있다.' },

    { t: 'fig', svg: balanceFig(), caption: '러브 플롯으로 표현의 균형을 확인한다. 이 그림이 0.1 아래로 내려오지 않으면 개인효과 추정을 믿기 어렵다.' },

    { t: 'h2', id: 'c9-4', text: '9.4  DML: 잔차를 학습한다' },
    { t: 'p', text: '접근이 하나 더 있다. **이중 머신러닝(Double ML)** 이다. 처치와 결과 각각을 공변량으로 예측하고, 그 **잔차끼리** 회귀한다. 프리슈-와우-로벨 정리에서 나온 아이디어다.' },
    { t: 'eq', tex: '\\tilde y = Y - \\hat{E}[Y|Z],\\quad \\tilde x = X - \\hat{E}[X|Z],\\quad \\theta = \\frac{\\sum \\tilde x_i \\tilde y_i}{\\sum \\tilde x_i^2}' },

    { t: 'code', caption: '9-3', title: 'DML: 두 예측 모형의 잔차로 효과를 추정한다', code:
`import numpy as np

rng = np.random.default_rng(20261201)
n = 40_000
W = rng.normal(0, 1, (n, 3))
X = 0.8*W[:,0] - 0.5*W[:,1] + rng.normal(0, 1, n)
Y = 2.5*X + np.sin(W[:,0])*3 + W[:,1]**2 + rng.normal(0, 1, n)

def ols(y, cols):
    A = np.column_stack([np.ones(len(y))] + cols)
    return np.linalg.lstsq(A, y, rcond=None)[0]

A = np.column_stack([np.ones(n), W])
xr = X - A @ ols(X, [W[:,0], W[:,1], W[:,2]])
yr = Y - A @ ols(Y, [W[:,0], W[:,1], W[:,2]])

theta = np.sum(xr * yr) / np.sum(xr * xr)
se = np.sqrt(np.sum((yr - theta*xr)**2) / (n-4) / np.sum(xr**2))
print(f"naive OLS {ols(Y,[X])[1]:.3f}")      # 3.271
print(f"DML       {theta:.3f} ± {1.96*se:.3f}")   # 2.505 ± 0.018` },

    { t: 'table', caption: '9-3  교란의 함수형이 틀렸을 때',
      head: ['교란의 모양', 'naive OLS', '선형 조정(DML with linear)', '참값'],
      align: ['l', 'r', 'r', 'r'],
      rows: [
        ['비선형 ($\\sin$, 제곱)', '3.271', '2.505', '2.500'],
        ['지수 ($e^{z}$)', '3.880', '2.522', '2.500'],
      ] },

    { t: 'p', text: '선형 조정만으로도 크게 개선되지만, 곡선이 심하면 남는 편향이 있다. DML 에서 두 예측 모형을 신경망·부스팅으로 바꾸면 이 잔여 편향이 줄어든다. 단, **표본 분할(교차적합)** 을 해야 과적합 편향이 사라진다.' },

    { t: 'box', kind: 'key', title: 'DML 의 세 가지 규칙',
      body: [
        { t: 'p', text: '1. 처치 모형과 결과 모형을 **따로** 적합한다.' },
        { t: 'p', text: '2. **교차적합**: K 폴드로 나눠, 각 폴드의 잔차를 그 폴드를 제외한 데이터로 예측한다.' },
        { t: 'p', text: '3. 잔차끼리 회귀하고, 표준오차는 **직교화**된 잔차로 계산한다.' },
      ] },

    { t: 'h2', id: 'c9-5', text: '9.5  어떤 방법을 언제' },
    { t: 'table', caption: '9-4  방법 선택 가이드',
      head: ['상황', '권장', '이유'],
      align: ['l', 'l', 'l'],
      rows: [
        ['교란 적고 선형', '회귀', '가장 단순하고 해석 쉬움'],
        ['교란 많고 비선형', 'DML', '함수형 가정 없이 편향 제거'],
        ['개인별 효과가 목표', 'TARNet/CFR', '표현 공유로 개인효과 개선'],
        ['처치군이 아주 작음', '성향점수 매칭', '가중치 폭발 방지'],
        ['도구변수만 있음', 'DeepIV (12장)', '미관측 교란 대응'],
      ] },

    { t: 'box', kind: 'warn', title: '딥러닝이 해결하지 못하는 것',
      body: [{ t: 'p', text: '미관측 교란은 어떤 신경망도 해결하지 못한다. 모형을 아무리 키워도, 데이터에 없는 변수는 복원되지 않는다. 딥러닝은 **함수형 오설정**과 **고차원 공변량** 문제를 줄일 뿐이다. 인과 구조는 여전히 사람이 정해야 한다.' }] },

    { t: 'h2', id: 'c9-6', text: '9.6  요약' },
    { t: 'ul', items: [
      'S-learner 는 정규화 편향과 외삽 위험이 있다.',
      'TARNet 은 표현을 공유해 개인효과(PEHE)를 개선한다(0.347 → 0.261).',
      'CFR 은 균형을 개선하지만 개인효과와 교환관계가 있다.',
      'DML 은 잔차 회귀로 함수형 가정을 완화한다(3.271 → 2.505).',
      '미관측 교란은 어떤 모형으로도 해결되지 않는다.',
    ] },

    { t: 'h2', id: 'c9-ex', text: '9.7  연습문제' },
    { t: 'box', kind: 'ex', title: '9-1  PEHE 와 ATE',
      body: [{ t: 'p', text: '표 9-1 에서 T-learner 는 ATE 오차가 0.047 로 TARNet(0.082) 보다 작은데 PEHE 는 0.347 로 더 크다. 임상의가 "누구에게 처방할지"를 정할 때 어느 지표가 더 중요한가?' }] },
    { t: 'box', kind: 'ex', title: '9-2  잔차 회귀',
      body: [{ t: 'p', text: '$\\hat{E}[X|Z]$ 와 $\\hat{E}[Y|Z]$ 를 각각 구해 잔차를 만들었다. 잔차 회귀 계수가 인과 효과가 되려면 어떤 조건이 필요한가?' }] },
    { t: 'box', kind: 'ex', title: '9-3  교차적합',
      body: [{ t: 'p', text: 'DML 에서 교차적합을 생략하면 어떤 방향으로 편향되는가? 한 문장으로 쓰시오.' }] },

    { t: 'h2', id: 'c9-sol', text: '9.8  정답과 해설' },
    { t: 'box', kind: 'ans', title: '9-1',
      body: [{ t: 'p', text: 'PEHE 다. 개인에게 처방할지는 그 사람의 효과 예측이 맞아야 결정할 수 있다. ATE 는 정책·예산 결정에 더 중요하다. 두 지표를 목적에 따라 골라야 한다.' }] },
    { t: 'box', kind: 'ans', title: '9-2',
      body: [{ t: 'p', text: '부분선형모형 $Y = \\theta X + g(Z) + \\varepsilon$ 이 성립해야 하고, $E[\\varepsilon|Z,X]=0$ 이어야 한다. 즉 $Z$ 가 모든 교란을 포함해야 한다(선택에 의한 편향 가정).' }] },
    { t: 'box', kind: 'ans', title: '9-3',
      body: [{ t: 'p', text: '과적합으로 잔차가 실제보다 작아져, 효과 추정이 0 쪽으로 편향된다(감쇠). 교차적합은 이 편향을 제거한다.' }] },
  ],
};
