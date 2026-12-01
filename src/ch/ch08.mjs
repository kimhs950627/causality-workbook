// ch08.mjs — 8장 조건부 독립과 d-분리
import { dsepFig, dag } from '../figs.mjs';

const dsepChain = () => dag(
  [{ id: 'A', x: 80, y: 120, label: 'A' }, { id: 'C', x: 230, y: 120, label: 'C', fill: '#F4EFEC' },
   { id: 'B', x: 380, y: 120, label: 'B' }],
  [{ a: 'A', b: 'C' }, { a: 'C', b: 'B' }],
  { w: 460, h: 200, legend: 'A ⊥ B | C : C 를 알면 A 와 B 는 무관' });

export default {
  no: 8,
  title: '조건부 독립과 d-분리',
  short: '조건부 독립',
  blocks: [
    { t: 'h1', no: 8, text: '조건부 독립과 d-분리', short: '조건부 독립',
      sub: '데이터로 가정을 반박하는 방법' },

    { t: 'lead', text: 'DAG 는 가정이지만, 가정 중 일부는 데이터가 반박할 수 있다. "이 두 변수는 저 변수를 알면 무관하다"는 주장은 표본에서 검정할 수 있다. 통과하면 가정이 그럴듯해지고, 실패하면 DAG 를 고쳐야 한다.' },

    { t: 'h2', id: 'c8-1', text: '8.1  조건부 독립의 뜻' },
    { t: 'p', text: '$A \\indep B \\mid C$ 는 "$C$ 를 알면 $A$ 와 $B$ 는 서로에 대해 아무 정보도 주지 않는다"는 뜻이다. 수식으로는 모든 $a, b, c$ 에 대해 다음이 성립한다.' },
    { t: 'eq', tex: 'p(a, b \\mid c) = p(a \\mid c)\\, p(b \\mid c)', note: 'C 를 고정하면 A 와 B 가 곱으로 분해된다' },

    { t: 'h2', id: 'c8-2', text: '8.2  d-분리: 그림에서 판정하기' },
    { t: 'p', text: 'd-분리는 DAG 에서 두 변수가 조건부 독립인지 **그림만 보고** 판정하는 규칙이다. 경로 하나를 따라가며 각 중간 변수가 경로를 여는지 닫는지 센다.' },
    { t: 'table', caption: '8-1  경로 위의 중간 변수 판정',
      head: ['중간 변수 모양', '조건화 안 함', '조건화 함'],
      align: ['l', 'l', 'l'],
      rows: [
        ['사슬 $\\to Z \\to$', '열림', '닫힘'],
        ['포크 $\\leftarrow Z \\to$', '열림', '닫힘'],
        ['충돌 $\\to Z \\leftarrow$', '닫힘', '열림'],
        ['충돌의 후손', '닫힘', '열림'],
      ] },

    { t: 'p', text: '모든 경로가 하나라도 닫혀 있으면 d-분리(조건부 독립)다. 하나라도 열려 있으면 d-연결이다.' },

    { t: 'fig', svg: dsepFig(), caption: '왼쪽: 사슬의 중간을 조건화하면 닫힌다. 오른쪽: 충돌을 조건화하면 열린다. 같은 "조건화"인데 결과가 반대다.' },

    { t: 'h2', id: 'c8-3', text: '8.3  데이터로 확인하기' },
    { t: 'p', text: '부분상관(partial correlation)은 조건부 독립을 근사적으로 검정하는 가장 간단한 도구다. $Z$ 를 조건화한 $A$ 와 $B$ 의 부분상관은, 각각을 $Z$ 로 회귀한 잔차의 상관이다.' },

    { t: 'code', caption: '8-1', title: '부분상관으로 조건부 독립을 확인한다', code:
`import numpy as np

rng = np.random.default_rng(20261201)
n = 20_000
C = rng.normal(0, 1, n)
A = C + rng.normal(0, 1, n)
B = C + rng.normal(0, 1, n)      # A, B 는 C 를 통해서만 연결
D = A + rng.normal(0, 1, n)      # D 는 A 의 자식(콜라이더의 부모)

def pcorr(x, y, Z):
    Z = np.asarray(Z, float).reshape(len(x), -1)
    M = np.column_stack([np.ones(len(x)), Z])
    ex = x - M @ np.linalg.lstsq(M, x, rcond=None)[0]
    ey = y - M @ np.linalg.lstsq(M, y, rcond=None)[0]
    return np.corrcoef(ex, ey)[0, 1]

print(f"corr(A,B)       {np.corrcoef(A,B)[0,1]:+.3f}")   # +0.504
print(f"corr(A,B|C)     {pcorr(A,B,C):+.3f}")            # -0.003
print(f"corr(A,B|C,D)   {pcorr(A,B,np.column_stack([C,D])):+.3f}")` },

    { t: 'table', caption: '8-2  검정 결과',
      head: ['양', '값', '해석'],
      align: ['l', 'r', 'l'],
      rows: [
        ['corr(A, B)', '+0.504', '교란 C 때문에 커 보인다'],
        ['corr(A, B \\| C)', '-0.003', '교란을 제거하면 사라진다 → d-분리 확인'],
        ['corr(A, D)', '+0.814', 'D 는 A 의 자식이므로 당연히 강하다'],
      ] },

    { t: 'p', text: 'Fisher z 변환으로 유의성을 볼 수도 있다. $n = 20{,}000$ 에서 부분상관 $-0.003$ 의 $z$ 값은 $-0.427$ 로, 유의수준 1.96 에 한참 못 미친다. 즉 "독립"이라는 가설을 기각하지 못한다.' },

    { t: 'code', caption: '8-2', title: 'Fisher z 검정', code:
`import numpy as np

rng = np.random.default_rng(20261201)
n = 20_000
C = rng.normal(0, 1, n)
A = C + rng.normal(0, 1, n)
B = C + rng.normal(0, 1, n)

def pcorr(x, y, Z):
    Z = np.asarray(Z, float).reshape(len(x), -1)
    M = np.column_stack([np.ones(len(x)), Z])
    ex = x - M @ np.linalg.lstsq(M, x, rcond=None)[0]
    ey = y - M @ np.linalg.lstsq(M, y, rcond=None)[0]
    return np.corrcoef(ex, ey)[0, 1]

def fisher_z(r, n, k):
    """k = 조건화한 변수 개수"""
    return 0.5 * np.log((1 + r) / (1 - r)) * np.sqrt(n - k - 3)

r = pcorr(A, B, C)
print(f"r = {r:+.4f}, z = {fisher_z(r, n, 1):+.3f}")
print("|z| < 1.96 이면 독립 가설을 기각하지 못한다")` },

    { t: 'h2', id: 'c8-4', text: '8.4  가정을 검증하는 절차' },
    { t: 'ol', items: [
      'DAG 에서 **검증 가능한 함의**를 뽑는다 (관측 변수만 포함된 d-분리 진술).',
      '각 함의를 부분상관·회귀·카이제곱으로 검정한다.',
      '모두 통과하면 DAG 가 그럴듯하다. 하나라도 실패하면 그림을 고친다.',
      '어떤 DAG 도 반박되지 않으면, 그중 **가장 단순한 것**을 쓴다(간결성).',
    ] },

    { t: 'box', kind: 'warn', title: '검증의 한계',
      body: [{ t: 'p', text: 'd-분리 검정은 DAG 를 **반박**할 수는 있지만 **증명**하지는 못한다. 같은 독립성 집합을 만족하는 여러 DAG(Markov 동치류)가 존재하기 때문이다. 화살표 방향은 별도의 가정(시간 순서, 비가우시안성 등)이 필요하다.' }] },

    { t: 'h2', id: 'c8-5', text: '8.5  실무에서' },
    { t: 'box', kind: 'med', title: '임상 데이터에서 자주 검정하는 것',
      body: [{ t: 'p', text: '"중증도(SOFA)를 조건화하면 입원 경로와 사망은 무관해야 한다"는 식의 진술을 검정한다. 만약 강한 잔여 연관이 남으면, 중증도 측정이 불충분하거나 다른 교란이 있다는 신호다. 이때 모형을 확장한다.' }] },

    { t: 'table', caption: '8-3  검정 결과에 따른 조치',
      head: ['결과', '해석', '조치'],
      align: ['l', 'l', 'l'],
      rows: [
        ['예상대로 독립', 'DAG 가 그럴듯함', '다음 단계로'],
        ['연관이 남음', '교란 누락 또는 측정 오차', '변수 추가, 오차 모형 검토'],
        ['예상과 반대로 연관', '충돌을 조건화했을 가능성', 'DAG 재검토'],
      ] },

    { t: 'h2', id: 'c8-6', text: '8.6  요약' },
    { t: 'ul', items: [
      '조건부 독립은 DAG 의 검증 가능한 함의를 만든다.',
      'd-분리는 그림만으로 판정하는 규칙이다(사슬·포크 닫힘, 충돌 열림).',
      '부분상관 + Fisher z 로 근사 검정한다.',
      '검정은 반박만 가능하고, 방향은 Markov 동치류 때문에 별도 가정이 필요하다.',
    ] },

    { t: 'h2', id: 'c8-ex', text: '8.7  연습문제' },
    { t: 'box', kind: 'ex', title: '8-1  d-분리 판정',
      body: [{ t: 'p', text: '$A \\to C \\to D$, $B \\to C$. (가) $A \\indep B$ 인가? (나) $A \\indep B \\mid C$ 인가? (다) $A \\indep B \\mid D$ 인가?' }] },
    { t: 'box', kind: 'ex', title: '8-2  부분상관 손계산',
      body: [{ t: 'p', text: '$\\text{corr}(A,B) = 0.6$, $\\text{corr}(A,C) = 0.7$, $\\text{corr}(B,C) = 0.7$ 이다. 일차 부분상관 공식 $r_{AB \\cdot C} = (r_{AB} - r_{AC} r_{BC})/\\sqrt{(1-r_{AC}^2)(1-r_{BC}^2)}$ 로 값을 구하시오.' }] },
    { t: 'box', kind: 'ex', title: '8-3  판단',
      body: [{ t: 'p', text: 'DAG 상 "치료를 조건화하면 부작용과 생존은 독립"이어야 하는데 데이터에서 강한 연관이 나왔다. 가능한 원인 두 가지를 쓰시오.' }] },

    { t: 'h2', id: 'c8-sol', text: '8.8  정답과 해설' },
    { t: 'box', kind: 'ans', title: '8-1',
      body: [
        { t: 'p', text: '(가) $A \\to C \\leftarrow B$ 로 가는 경로의 $C$ 가 충돌점이므로, 조건화하지 않으면 이 경로는 닫혀 있다. 다른 경로가 없으므로 $A \\indep B$ 이다.' },
        { t: 'p', text: '(나) $C$ 를 조건화하면 충돌이 열려 $A$ 와 $B$ 가 연관된다. 즉 독립이 아니다.' },
        { t: 'p', text: '(다) $D$ 는 $C$ 의 자식, 즉 충돌의 후손이다. 후손을 조건화해도 충돌이 열리므로 $A$ 와 $B$ 는 연관된다.' },
      ] },
    { t: 'box', kind: 'ans', title: '8-2',
      body: [{ t: 'p', text: '분자 $0.6 - 0.49 = 0.11$. 분모 $\\sqrt{(1-0.49)(1-0.49)} = 0.51$. 따라서 $r = 0.11/0.51 \\approx 0.216$. 조건화로 상관이 크게 줄었지만 0 은 아니다.' }] },
    { t: 'box', kind: 'ans', title: '8-3',
      body: [{ t: 'p', text: '(1) **교란 누락**: 부작용과 생존을 동시에 흔드는 미관측 변수(예: 중증도)가 있다. (2) **측정 오차·시간 순서 오류**: 부작용이 실제로는 치료 전 상태를 반영하거나, 조건화한 시점이 달라 콜라이더가 열렸다.' }] },
  ],
};
