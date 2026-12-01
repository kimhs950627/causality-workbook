// ch11.mjs — 11장 인과 발견 (PC, GES, NOTEARS)
import { pcFig, dag } from '../figs.mjs';

const skelFig = () => dag(
  [{ id: 'A', x: 80, y: 70, label: 'A' }, { id: 'B', x: 230, y: 70, label: 'B' },
   { id: 'D', x: 300, y: 190, label: 'C' }, { id: 'C', x: 150, y: 190, label: 'B' }],
  [{ a: 'A', b: 'B' }, { a: 'A', b: 'C' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }],
  { w: 460, h: 250 });

export default {
  no: 11,
  title: '인과 발견: 구조를 데이터에서 찾기',
  short: '인과 발견',
  blocks: [
    { t: 'h1', no: 11, text: '인과 발견', short: '인과 발견',
      sub: 'DAG 를 사람이 그리지 않고 데이터에서 뽑을 수 있는가' },

    { t: 'lead', text: '지금까지는 DAG 를 사람이 그렸다. 변수가 수백 개인 유전체·전자차트 자료에서는 그것이 불가능하다. 인과 발견(causal discovery)은 데이터의 조건부 독립 패턴에서 그래프 구조를 추정한다. 단, 얻는 것은 방향이 아니라 방향의 후보 집합인 경우가 많다.' },

    { t: 'h2', id: 'c11-1', text: '11.1  PC 알고리즘' },
    { t: 'p', text: 'PC(Peter-Clark)는 가장 기본적인 제약 기반 알고리즘이다. 세 단계로 진행한다.' },
    { t: 'ol', items: [
      '**골격 찾기**: 모든 변수 쌍을 연결한 뒤, 조건화했을 때 독립이 되는 쌍의 간선을 지운다.',
      '**충돌 방향 정하기**: $A - C - B$ 에서 $A$ 와 $B$ 가 조건화 없이 독립이고 $C$ 를 조건화하면 연관이면, $A \\to C \\leftarrow B$ 로 정한다(v-구조).',
      '**나머지 전파**: 비순환을 유지하면서 방향을 전파한다.',
    ] },

    { t: 'fig', svg: pcFig(), caption: 'PC 의 첫 두 단계. 완전그래프에서 시작해 독립성 검정으로 간선을 지우고, 남은 골격에서 v-구조를 찾는다.' },

    { t: 'code', caption: '11-1', title: 'PC 의 첫 단계를 직접 구현한다', code:
`import itertools
import numpy as np
import pandas as pd

def partial_corr(x, y, Z):
    Z = np.asarray(Z, float).reshape(len(x), -1)
    if Z.shape[1] == 0:
        return np.corrcoef(x, y)[0, 1]
    M = np.column_stack([np.ones(len(x)), Z])
    ex = x - M @ np.linalg.lstsq(M, x, rcond=None)[0]
    ey = y - M @ np.linalg.lstsq(M, y, rcond=None)[0]
    return np.corrcoef(ex, ey)[0, 1]

def pc_skeleton(df, alpha=0.01):
    cols = list(df.columns)
    edges = {frozenset(p) for p in itertools.combinations(cols, 2)}
    n = len(df)
    for k in range(len(cols) - 1):
        for a, b in list(edges):
            others = [c for c in cols if c not in (a, b)]
            for S in itertools.combinations(others, k):
                r = partial_corr(df[a].values, df[b].values, df[list(S)].values)
                z = 0.5*np.log((1+r)/(1-r))*np.sqrt(n - len(S) - 3)
                if abs(z) < 1.96:            # 독립
                    edges.discard(frozenset((a, b)))
                    break
    return sorted(tuple(sorted(e)) for e in edges)` },

    { t: 'p', text: '이 함수는 골격만 돌려준다. 실제 라이브러리(`causal-learn`, `pcalg`, `cdt`)는 v-구조 방향까지 붙여 준다.' },

    { t: 'h2', id: 'c11-2', text: '11.2  NOTEARS: 제약을 벌점으로' },
    { t: 'p', text: 'PC 는 조합적 탐색이라 변수가 수십 개를 넘으면 느려진다. NOTEARS(Zheng et al., 2018)는 **비순환 제약을 미분 가능한 함수로 바꿔** 연속 최적화로 푼다.' },
    { t: 'eq', tex: 'h(W) = \\text{tr}\\left(e^{W \\circ W}\\right) - d', note: 'W 가 DAG 일 때만 0, 아니면 양수' },

    { t: 'code', caption: '11-2', title: 'NOTEARS 의 핵심: 비순환성을 미분 가능하게 만든다', code:
`import numpy as np
from scipy.linalg import expm

def h_and_grad(W):
    E = expm(W * W)
    return float(np.trace(E) - W.shape[0]), 2 * W * E.T

# 손실 = 잔차제곱 + L1 + rho * h(W)
# 갱신: W <- W - lr * (grad + rho * h * dh)` },

    { t: 'p', text: '실제로 돌려 보자. 참 구조는 $A \\to B$, $A \\to C$, $B \\to C$, $C \\to D$ 이다.' },

    { t: 'table', caption: '11-1  NOTEARS 추정 결과 (임계값 0.25)',
      head: ['', 'A', 'B', 'C', 'D'],
      align: ['l', 'r', 'r', 'r', 'r'],
      rows: [
        ['A (자식)', '0', '0.67', '0', '0'],
        ['B (자식)', '0', '0', '0', '0'],
        ['C (자식)', '-0.47', '0.62', '0', '0'],
        ['D (자식)', '0', '0', '0.42', '0'],
      ] },
    { t: 'p', text: '얻은 구조는 $B \\to A$, $A \\to C$, $B \\to C$, $C \\to D$ 다. 참 구조와 비교해 보자. $A$ 와 $B$ 사이의 화살표 방향이 **반대**이고, $A \\to C$ 가 $B \\to C$ 로 바뀌었다.' },

    { t: 'box', kind: 'key', title: '이것이 정상이다',
      body: [{ t: 'p', text: '$A \\to B$ 와 $B \\to A$ 는 같은 조건부 독립을 만든다. 데이터만으로는 구별할 수 없다. NOTEARS 를 포함한 대부분의 방법은 **Markov 동치류**까지만 식별한다. 위 결과는 참 구조와 같은 동치류에 속한다.' }] },

    { t: 'h2', id: 'c11-3', text: '11.3  방향을 식별하는 추가 가정' },
    { t: 'table', caption: '11-2  방향 식별에 쓰이는 가정',
      head: ['가정', '방법', '요구사항'],
      align: ['l', 'l', 'l'],
      rows: [
        ['비가우시안 잔차', 'LiNGAM', '노이즈가 가우시안이 아니어야'],
        ['시간 순서', 'DyNOTEARS, VAR-LiNGAM', '시계열·패널 자료'],
        ['개입 실험', 'Interventional data', '일부 변수를 실제로 조작'],
        ['비선형 + 비가우시안', 'ANM, CAM', '함수형 가정'],
        ['도메인 지식', '수동 방향 지정', '사람의 판단'],
      ] },

    { t: 'p', text: '가장 실용적인 것은 비가우시안성을 이용하는 LiNGAM 이다. 잔차의 분포가 더 비가우시안적인 방향을 인과 방향으로 고른다.' },

    { t: 'code', caption: '11-3', title: 'LiNGAM: 방향을 어떻게 고르는가', code:
`import numpy as np

def kurt(v):
    v = v - v.mean()
    return (v**4).mean() / (v**2).mean()**2 - 3

def resid(y, x):
    A = np.column_stack([np.ones(len(x)), x])
    return y - A @ np.linalg.lstsq(A, y, rcond=None)[0]

# A → B 인지 B → A 인지: 회귀 잔차의 첨도를 비교한다
# 참 방향에서는 잔차에 독립 노이즈만 남아 첨도가 더 크다(비가우시안)` },

    { t: 'table', caption: '11-3  LiNGAM 방향 판정 실험 (참: A→B)',
      head: ['노이즈 분포', '\\|kurt(잔차 A→B)\\|', '\\|kurt(잔차 B→A)\\|', '판정'],
      align: ['l', 'r', 'r', 'l'],
      rows: [
        ['가우시안', '0.033', '0.022', 'A→B (근소)'],
        ['라플라스', '2.715', '1.928', 'A→B (명확)'],
        ['균등', '1.180', '0.854', 'A→B (명확)'],
      ] },

    { t: 'p', text: '가우시안에서는 차이가 0.011 로 사실상 판정 불가다. 이론과 맞는다. 라플라스·균등에서는 차이가 커져 방향이 분명해진다. 실제 자료가 가우시안에 가까우면 LiNGAM 도 방향을 못 정한다.' },

    { t: 'h2', id: 'c11-4', text: '11.4  실무에서의 순서' },
    { t: 'ol', items: [
      '**도메인 지식으로 금지 방향을 먼저 정한다** (시간 역행, 해부학적 불가능).',
      '**알고리즘으로 후보 구조를 얻는다** (PC 로 골격, NOTEARS 로 연속 최적화).',
      '**안정성 검사를 한다** (부트스트랩, 하위표본). 간선이 자주 나타나는지 센다.',
      '**전문가 검토로 확정한다.** 알고리즘 결과는 가설이지 결론이 아니다.',
    ] },

    { t: 'box', kind: 'warn', title: '인과 발견의 흔한 실패',
      body: [
        { t: 'p', text: '**숨은 교란**: 알고리즘은 관측된 변수만 본다. 미관측 교란이 있으면 엉뚱한 간선을 만든다.' },
        { t: 'p', text: '**선택 편향**: 자료 수집 과정이 콜라이더면, 알고리즘이 그것을 "인과"로 읽는다.' },
        { t: 'p', text: '**측정 오차**: 오차가 크면 독립성 검정이 약해져 간선이 남는다.' },
      ] },

    { t: 'box', kind: 'med', title: '임상에서 언제 쓰나',
      body: [{ t: 'p', text: '전자차트에서 "어떤 검사값이 어떤 합병증의 선행 지표인가"를 탐색할 때 유용하다. 다만 처치 변수가 섞이면(치료가 검사값에 영향) 시간 순서를 반드시 넣어야 한다. 발견된 구조는 **가설**이며, 검증은 별도 코호트에서 한다.' }] },

    { t: 'h2', id: 'c11-5', text: '11.5  요약' },
    { t: 'ul', items: [
      'PC 는 조건부 독립 검정으로 골격을 찾고, v-구조로 일부 방향을 정한다.',
      'NOTEARS 는 비순환 제약을 미분 가능한 벌점으로 바꿔 연속 최적화한다.',
      '데이터만으로는 Markov 동치류까지만 식별된다.',
      '방향은 비가우시안성·시간 순서·개입 실험·도메인 지식으로 보완한다.',
    ] },

    { t: 'h2', id: 'c11-ex', text: '11.6  연습문제' },
    { t: 'box', kind: 'ex', title: '11-1  동치류',
      body: [{ t: 'p', text: '$A \\to B \\to C$ 와 $A \\leftarrow B \\leftarrow C$ 는 같은 조건부 독립을 만든다. 두 구조가 만드는 독립성 진술을 각각 쓰고, 왜 구별할 수 없는지 설명하시오.' }] },
    { t: 'box', kind: 'ex', title: '11-2  v-구조',
      body: [{ t: 'p', text: '세 변수 $A, B, C$ 에서 $A \\indep B$ 이고 $A \\not\\indep B \\mid C$ 이면 어떤 구조인가?' }] },
    { t: 'box', kind: 'ex', title: '11-3  판단',
      body: [{ t: 'p', text: 'NOTEARS 결과가 참 구조와 방향이 달랐다(표 11-1). 이 알고리즘을 틀렸다고 말할 수 있는가?' }] },

    { t: 'h2', id: 'c11-sol', text: '11.7  정답과 해설' },
    { t: 'box', kind: 'ans', title: '11-1',
      body: [{ t: 'p', text: '$A \\to B \\to C$: $A \\indep C \\mid B$ 이고 $A \\not\\indep C$. $A \\leftarrow B \\leftarrow C$: 똑같이 $A \\indep C \\mid B$ 이고 $A \\not\\indep C$. 두 구조가 만드는 독립성 집합이 같아 데이터로 구별할 수 없다.' }] },
    { t: 'box', kind: 'ans', title: '11-2',
      body: [{ t: 'p', text: '$A \\to C \\leftarrow B$. 충돌을 조건화하면 열리므로, 조건화 전 독립·후 연관은 v-구조의 특징이다.' }] },
    { t: 'box', kind: 'ans', title: '11-3',
      body: [{ t: 'p', text: '아니다. 얻은 구조가 참 구조와 같은 Markov 동치류에 있으면 식별 한계 내의 정답이다. 방향을 더 정하려면 추가 가정이나 개입 데이터가 필요하다.' }] },
  ],
};
