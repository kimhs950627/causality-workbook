// ch10.mjs — 10장 인과 표현학습 (비교란 표현·VAE·교차도메인)
import { counterfactualFig, tarnetFig } from '../figs.mjs';

export default {
  no: 10,
  title: '인과 표현학습',
  short: '표현학습',
  blocks: [
    { t: 'h1', no: '10장', text: '인과 표현학습', short: '표현학습',
      sub: '변하지 않는 것을 학습한다' },

    { t: 'lead', text: '병원이 세 곳이면 모형도 세 개가 필요할까? 아니다. "질병의 원인 구조"는 병원이 달라도 같고, "측정 장비와 환자 구성"만 다르다. 이 둘을 분리하는 것이 인과 표현학습(causal representation learning)의 목표다.' },

    { t: 'h2', id: 'c10-1', text: '10.1  왜 표현이 문제인가' },
    { t: 'p', text: '9장의 TARNet 은 표현 $\\phi(Z)$ 를 학습해 처치군과 대조군의 차이를 흡수했다. 그런데 그 표현은 **한 데이터셋에서만** 균형이 맞는다. 새 병원 데이터가 오면 다시 틀어진다.' },
    { t: 'p', text: '인과 표현학습은 한 걸음 더 간다. 데이터 생성 과정을 **변하는 부분(환경·배치·장비)** 과 **변하지 않는 부분(인과 메커니즘)** 으로 나누고, 후자만 학습한다. 그러면 새 환경에서도 효과 추정이 유지된다.' },

    { t: 'box', kind: 'analogy', title: '여러 나라의 체온계',
      body: [{ t: 'p', text: '같은 열병을 세 나라에서 재면, 체온계 눈금과 계절이 다르다. 눈금(장비)과 계절(환경)은 변하지만 "감염 → 발열"이라는 관계는 변하지 않는다. 인과 표현학습은 눈금을 지우고 관계만 남기려 한다.' }] },

    { t: 'h2', id: 'c10-2', text: '10.2  불변 리스크 최소화 (IRM)' },
    { t: 'p', text: '여러 환경 $e = 1, \\dots, E$ 가 있을 때, 모든 환경에서 동시에 잘 맞는 예측기를 찾는다. 관건은 **환경마다 최적이 되는 표현**을 요구하는 것이다.' },
    { t: 'eq', tex: '\\min_{\\phi, w} \\sum_{e} \\mathcal{R}^{e}(w \\circ \\phi) \\quad \\text{s.t.}\\quad w \\in \\arg\\min_{\\bar w} \\mathcal{R}^{e}(\\bar w \\circ \\phi)\\; \\forall e' },
    { t: 'p', text: '제약이 없으면 "환경별로 다른 규칙"을 외우는 해가 나온다. 제약은 그 해를 배제하고, 모든 환경에서 같은 규칙이 최적인 표현을 요구한다.' },

    { t: 'code', caption: '10-1', title: 'IRM 벌점을 keras 로 구현한다', code:
`import tensorflow as tf

def irm_penalty(logits, y, env_id):
    """환경별로 그래디언트를 계산해 그 노름의 제곱을 더한다."""
    total = 0.0
    for e in tf.unique(env_id)[0]:
        mask = tf.equal(env_id, e)
        with tf.GradientTape() as tape:
            tape.watch(logits)
            loss_e = tf.reduce_mean(
                tf.boolean_mask(tf.square(logits - y), mask))
        g = tape.gradient(loss_e, logits)
        g = tf.boolean_mask(g, mask)
        total += tf.reduce_mean(tf.square(g))
    return total

# 학습 루프 안에서
# loss = task_loss + lam * irm_penalty(logits, y, env_id)` },

    { t: 'p', text: '실무에서 IRM 은 불안정한 것으로 알려져 있다. 벌점 가중치 $\\lambda$ 에 민감하고, 환경 수가 적으면 과적합된다. 최근 변형(IRMv1, REx)이 더 안정적이다.' },

    { t: 'h2', id: 'c10-3', text: '10.3  반사실 오토인코더' },
    { t: 'p', text: '관측하지 못한 반사실을 **생성**하는 접근도 있다. 잠재 변수 $z$ 를 인과 구조로 분해하고, 처치를 바꿨을 때 잠재를 이동시켜 결과를 복원한다.' },

    { t: 'fig', svg: counterfactualFig(), caption: '두 세계가 같은 잠재 요인을 공유한다는 가정. 이 공유가 있어야 반사실을 복원할 수 있다(근본 문제의 완화).' },

    { t: 'code', caption: '10-2', title: '반사실 오토인코더의 골격', code:
`import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers

class CVAE(keras.Model):
    def __init__(self, dim_z=10, dim_cov=5, dim_t=2):
        super().__init__()
        self.enc = keras.Sequential([
            layers.Dense(128, activation="relu"),
            layers.Dense(128, activation="relu"),
        ])
        self.mu = layers.Dense(dim_z)
        self.logvar = layers.Dense(dim_z)
        self.dec = keras.Sequential([
            layers.Dense(128, activation="relu"),
            layers.Dense(128, activation="relu"),
            layers.Dense(1),
        ])

    def call(self, x, t):
        h = self.enc(tf.concat([x, t], axis=-1))
        mu, logvar = self.mu(h), self.logvar(h)
        eps = tf.random.normal(tf.shape(mu))
        z = mu + tf.exp(0.5 * logvar) * eps
        # 반사실: 잠재를 유지한 채 처치만 바꾼다
        return self.dec(tf.concat([z, t], axis=-1)), mu, logvar

    def counterfactual(self, x, t_now, t_cf):
        h = self.enc(tf.concat([x, t_now], axis=-1))
        z = self.mu(h)                      # 평균 잠재 사용
        return self.dec(tf.concat([z, t_cf], axis=-1))` },

    { t: 'box', kind: 'warn', title: '생성 모형의 함정',
      body: [{ t: 'p', text: '반사실 생성은 "잠재가 처치와 독립"이라는 가정(no hidden confounders)에 기대고 있다. 미관측 교란이 있으면 그럴듯하지만 틀린 반사실을 만든다. 시각적으로 자연스럽다는 것이 인과적으로 옳다는 뜻은 아니다.' }] },

    { t: 'h2', id: 'c10-4', text: '10.4  교차도메인 일반화' },
    { t: 'p', text: '인과 표현의 가장 실용적인 검증은 **다른 도메인에서의 성능**이다. 병원 A 에서 학습하고 병원 B 에서 평가한다. 표현이 인과적이면 성능 하락이 작다.' },
    { t: 'table', caption: '10-1  같은 모형, 다른 평가 방식',
      head: ['학습 → 평가', '무엇을 재는가', '기대'],
      align: ['l', 'l', 'l'],
      rows: [
        ['A → A (같은 병원)', '보간 성능', '높음 (과대평가)'],
        ['A → B (다른 병원)', '일반화', '인과 표현이면 하락 작음'],
        ['A + B → C (새 병원)', '전이', '가장 어려움, 실무 목표'],
      ] },

    { t: 'box', kind: 'med', title: '임상 적용: 다기관 연구',
      body: [{ t: 'p', text: '여러 병원 자료를 합칠 때, 병원별로 측정 방식과 환자 구성이 다르다. 인과 표현학습은 "병원"을 환경 변수로 두고, 병원 간에 변하지 않는 질병 메커니즘을 학습한다. 이때 병원 자체가 콜라이더가 될 수 있으므로(입원 경로), 환경 변수로만 쓰고 조정 변수로 쓰지 않는다.' }] },

    { t: 'h2', id: 'c10-5', text: '10.5  요약' },
    { t: 'ul', items: [
      '인과 표현학습은 환경에 따라 변하는 부분과 변하지 않는 메커니즘을 분리한다.',
      'IRM 은 모든 환경에서 최적인 표현을 요구하지만 불안정하다.',
      '반사실 오토인코더는 잠재 공유 가정 위에서 반사실을 생성한다.',
      '가장 실용적인 검증은 다른 도메인에서의 성능 하락이다.',
    ] },

    { t: 'h2', id: 'c10-ex', text: '10.6  연습문제' },
    { t: 'box', kind: 'ex', title: '10-1  환경 변수',
      body: [{ t: 'p', text: '세 병원 자료를 합쳐 사망 예측 모형을 만든다. 병원 ID 를 (가) 특징으로 넣는 것과 (나) IRM 의 환경 변수로 쓰는 것의 차이는?' }] },
    { t: 'box', kind: 'ex', title: '10-2  반사실 신뢰',
      body: [{ t: 'p', text: '반사실 오토인코더가 만든 "이 환자가 약을 안 먹었다면" 예측이 그럴듯해 보인다. 이것이 옳다는 것을 데이터로 확인할 수 있는가?' }] },
    { t: 'box', kind: 'ex', title: '10-3  IRM 의 실패',
      body: [{ t: 'p', text: '환경이 2개뿐일 때 IRM 이 잘 작동하지 않는 이유를 한 문장으로 쓰시오.' }] },

    { t: 'h2', id: 'c10-sol', text: '10.7  정답과 해설' },
    { t: 'box', kind: 'ans', title: '10-1',
      body: [{ t: 'p', text: '(가) 병원 ID 를 특징으로 넣으면 모형이 병원별 차이를 외워 새 병원에서 무너진다. 또한 병원이 콜라이더면 편향된다. (나) IRM 은 병원을 환경으로만 쓰고, 모든 환경에서 최적인 표현을 요구한다. 새 병원 전이에 유리하다.' }] },
    { t: 'box', kind: 'ans', title: '10-2',
      body: [{ t: 'p', text: '개인 수준에서는 원칙적으로 확인할 수 없다(근본 문제). 다만 집단 수준에서는 (1) 무작위 실험 일부로 검증 (2) 다른 도메인 전이 성능 (3) 알려진 기전과의 일치로 간접 확인한다.' }] },
    { t: 'box', kind: 'ans', title: '10-3',
    body: [{ t: 'p', text: '환경이 2개면 "두 환경 모두에서 최적"인 표현이 무수히 많아 제약이 약해진다. 환경이 다양할수록 불변성을 식별할 수 있다.' }] },
  ],
};
