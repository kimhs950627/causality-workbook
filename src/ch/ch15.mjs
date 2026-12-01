// ch15.mjs — 15장 하나의 임상 연구를 처음부터
import { pipelineFig, ladderFig } from '../figs.mjs';

export default {
  no: 15,
  title: '하나의 임상 질문을 끝까지',
  short: '전체 예제',
  blocks: [
    { t: 'h1', no: '15장', text: '하나의 임상 질문을 끝까지', short: '전체 예제',
      sub: '설계부터 보고까지' },

    { t: 'lead', text: '이 장은 지금까지의 모든 도구를 한 질문에 적용한다. 질문은 "패혈증 환자에서 3시간 내 항생제 투여는 28일 사망을 줄이는가". 전자차트 관찰연구로 답하려면 무엇을 어떤 순서로 해야 하는지 따라간다.' },

    { t: 'h2', id: 'c15-1', text: '15.1  질문을 개입형으로 쓴다' },
    { t: 'p', text: '먼저 질문을 정확히 쓴다. PICO 로 정리하면 판단이 쉬워진다.' },
    { t: 'table', caption: '15-1  PICO',
      head: ['항목', '내용'],
      align: ['l', 'l'],
      rows: [
        ['P (대상)', '성인 패혈증 입원 환자, 발병 24시간 내'],
        ['I (개입)', '3시간 내 광범위 항생제 투여'],
        ['C (비교)', '3시간 이후 투여'],
        ['O (결과)', '28일 사망'],
      ] },
    { t: 'p', text: '그리고 인과 질문으로 바꾼다. "$p(\\text{사망} \\mid do(\\text{3시간 내 항생제}))$ 는 $p(\\text{사망} \\mid do(\\text{지연}))$ 보다 작은가". 관측 질문이 아니다.' },

    { t: 'h2', id: 'c15-2', text: '15.2  DAG 를 그린다' },
    { t: 'p', text: '화면에 그리듯 종이에 적는다. 결과(사망)의 원인을 먼저 나열하고, 처치로 들어오는 화살표를 확인한다.' },
    { t: 'table', caption: '15-2  변수 분류',
      head: ['변수', '역할', '조정'],
      align: ['l', 'l', 'l'],
      rows: [
        ['중증도 (SOFA, 젖산)', '교란', '**한다**'],
        ['감염원 (폐렴/복강/요로)', '교란', '**한다**'],
        ['기저질환 (면역억제, 간경변)', '교란', '**한다**'],
        ['입원 경로 (응급/전원)', '교란 가능', '한다 (민감도로 비교)'],
        ['혈액배양 시행', '처치 후 매개·콜라이더', '**하지 않는다**'],
        ['ICU 재실', '처치 후, 중증도의 결과', '**하지 않는다** (콜라이더 위험)'],
        ['퇴원 시점', '결과 이후', '쓰지 않는다'],
      ] },

    { t: 'box', kind: 'warn', title: '가장 흔한 실수',
      body: [{ t: 'p', text: '전자차트 분석에서 "혈액배양 시행"과 "ICU 재실"을 공변량으로 넣는 논문이 많다. 둘 다 처치 이후에 결정되고 중증도와 얽혀 있어, 넣으면 편향이 생긴다. DAG 를 그리면 바로 보인다.' }] },

    { t: 'h2', id: 'c15-3', text: '15.3  조정집합을 정하고 균형을 본다' },
    { t: 'p', text: '이 절부터는 하나의 합성 코호트를 이어 쓴다. 먼저 15-0 블록을 실행해 $df$ 를 만든 뒤, 나머지 블록을 차례로 실행하면 이 장의 모든 수치가 재현된다.' },
    { t: 'code', caption: '15-0', title: '합성 코호트 (이후 블록이 공유한다)', code:
`import numpy as np, pandas as pd

def make_cohort(n=20_000, seed=42):
    r = np.random.default_rng(seed)
    sofa = r.gamma(2.0, 3.0, n)
    lactate = 1.0 + 0.30 * sofa + r.normal(0, 0.5, n)
    age = np.clip(r.normal(66, 15, n), 18, 98)
    immunosupp = r.binomial(1, 0.12, n)
    cirrhosis = r.binomial(1, 0.10, n)
    pneumonia = r.binomial(1, 0.42, n)

    # 처치: 중증도가 높으면 더 빨리 준다(적응증 교란)
    lin = -0.6 + 0.13 * sofa + 0.22 * lactate - 0.5 * cirrhosis
    e = 1 / (1 + np.exp(-lin))
    early = r.binomial(1, e)

    # 결과: 조기 항생제가 사망을 낮춘다
    logit = -3.0 + 0.22 * sofa + 0.40 * lactate + 0.02 * (age - 66) - 0.55 * early
    death = r.binomial(1, 1 / (1 + np.exp(-logit)))

    return pd.DataFrame({"sofa": sofa, "lactate": lactate, "age": age,
                         "immunosupp": immunosupp, "cirrhosis": cirrhosis,
                         "source_pneumonia": pneumonia,
                         "early_abx": early, "death28": death})

df = make_cohort()
print(f"n={len(df)}, 사망률 {df.death28.mean():.3f}, 조기항생제 {df.early_abx.mean():.3f}")` },
    { t: 'code', caption: '15-1', title: '성향점수를 만들고 가중 전후 균형을 비교한다', code:
`import numpy as np
from sklearn.linear_model import LogisticRegression

cov = ["sofa", "lactate", "age", "immunosupp", "cirrhosis", "source_pneumonia"]
Xc = df[cov].values
X = df["early_abx"].values
Y = df["death28"].values

clf = LogisticRegression(max_iter=2000)
clf.fit(Xc, X)
e = clf.predict_proba(Xc)[:, 1]
w = np.where(X == 1, 1/e, 1/(1-e))

def smd(z, t, wt=None):
    if wt is None:
        z1, z0 = z[t == 1], z[t == 0]
        s = np.sqrt((z1.var(ddof=1) + z0.var(ddof=1)) / 2)
        return (z1.mean() - z0.mean()) / s
    m1 = np.sum(wt*t*z) / np.sum(wt*t)
    m0 = np.sum(wt*(1-t)*z) / np.sum(wt*(1-t))
    s = np.sqrt((z[t == 1].var(ddof=1) + z[t == 0].var(ddof=1)) / 2)
    return (m1 - m0) / s

print(f"{'변수':16s} {'조정 전':>8s} {'가중 후':>8s}")
for j, name in enumerate(cov):
    print(f"{name:16s} {abs(smd(Xc[:,j],X)):8.3f} {abs(smd(Xc[:,j],X,w)):8.3f}")
print(f"가중치 최대 {w.max():.1f}, 상위 1% {np.quantile(w,0.99):.1f}")` },
    { t: 'code', caption: '15-2', title: 'IPW 와 이중강건(AIPW)으로 위험차를 추정한다', code:
`import numpy as np
from sklearn.linear_model import LogisticRegression

mu1 = np.sum(w * X * Y) / np.sum(w * X)
mu0 = np.sum(w * (1-X) * Y) / np.sum(w * (1-X))
print(f"IPW  mu1={mu1:.4f} mu0={mu0:.4f} 위험차 {mu1-mu0:+.4f}")

m1 = LogisticRegression(max_iter=2000).fit(Xc[X==1], Y[X==1]).predict_proba(Xc)[:,1]
m0 = LogisticRegression(max_iter=2000).fit(Xc[X==0], Y[X==0]).predict_proba(Xc)[:,1]
aipw = np.mean(m1 - m0 + X*(Y-m1)/e - (1-X)*(Y-m0)/(1-e))
print(f"AIPW 위험차 {aipw:+.4f}")

# 부트스트랩 신뢰구간
rng = np.random.default_rng(0)
bs = []
for _ in range(200):
    i = rng.integers(0, len(Y), len(Y))
    bs.append(np.mean(m1[i]-m0[i] + X[i]*(Y[i]-m1[i])/e[i]
                      - (1-X[i])*(Y[i]-m0[i])/(1-e[i])))
print(f"95% CI [{np.percentile(bs,2.5):+.4f}, {np.percentile(bs,97.5):+.4f}]")` },
    { t: 'code', caption: '15-3', title: 'E-value 와 감염원 하위군', code:
`import numpy as np

def evalue(rr):
    rr = rr if rr >= 1 else 1/rr
    return rr + np.sqrt(rr*(rr-1))

rr = mu1 / mu0
print(f"RR {rr:.3f}, E-value {evalue(rr):.3f}")
print(f"CI 상한 기준 E-value {evalue(mu1/mu0*1.05):.3f}")

for name, col in [("폐렴", "source_pneumonia")]:
    m = df[col] == 1
    print(f"{name}: n={m.sum():,}, 사망률 {df.death28[m].mean():.3f}")` },

    { t: 'h2', id: 'c15-5', text: '15.5  민감도와 하위군' },
    { t: 'p', text: 'E-value 를 계산하고, 음성 대조 결과로 교란을 점검한다. 하위군은 사전에 정한 것만 본다(예: 감염원별, 면역억제 여부).' },

    { t: 'code', caption: '15-3', title: 'E-value 와 하위군', code:
`import numpy as np

def evalue(rr):
    rr = rr if rr >= 1 else 1/rr
    return rr + np.sqrt(rr*(rr-1))

# 위험비로 환산 (기저 위험으로 나눔)
rr = mu1 / mu0
print(f"RR {rr:.3f}, E-value {evalue(rr):.3f}")

for grp, mask in [("폐렴", df.source_pneumonia == 1),
                  ("복강", df.source_abdominal == 1)]:
    print(f"{grp}: n={mask.sum():,}")` },

    { t: 'h2', id: 'c15-6', text: '15.6  보고 문장' },
    { t: 'p', text: '결과를 다음 형식으로 쓴다. 각 항목이 어느 장에서 나왔는지 표시했다.' },
    { t: 'quote', text: '"관찰 코호트(n=20,000)에서 3시간 내 항생제 투여는 28일 사망 위험을 7.6%p 낮췄다(IPW −0.076, 95% CI −0.094 to −0.067; AIPW −0.080). 성향점수 가중 후 모든 공변량의 SMD 는 0.03 미만이었다. E-value 는 1.84 로, 중등도 이상의 미관측 교란이 있으면 결론이 뒤집힐 수 있다. 따라서 이 연관은 인과로 단정할 수 없으며, 무작위 배정 연구로 확인이 필요하다."' },

    { t: 'p', text: '결론을 과장하지 않는 것이 이 분야의 예절이다. 도구를 전부 써도 관측연구의 한계는 남고, 그 한계를 문장에 적는다.' },

    { t: 'fig', svg: pipelineFig(), caption: '전체 흐름을 다시 정리하면 이 다섯 단계다. 5단계에서 가정이 흔들리면 1단계로 돌아간다.' },

    { t: 'h2', id: 'c15-7', text: '15.7  체크리스트' },
    { t: 'table', caption: '15-3  관찰연구 인과 추론 체크리스트',
      head: ['단계', '확인할 것', '장'],
      align: ['l', 'l', 'l'],
      rows: [
        ['질문', '개입형으로 쓰였는가', '1'],
        ['구조', 'DAG 에 미관측 변수가 표시되었는가', '4'],
        ['조정', '후손·콜라이더를 넣지 않았는가', '6'],
        ['균형', 'SMD < 0.1 인가', '5'],
        ['추정', '두 방법 이상으로 확인했는가', '5, 9'],
        ['민감도', 'E-value 와 음성 대조가 있는가', '14'],
        ['한계', '관측연구임을 명시했는가', '—'],
      ] },

    { t: 'h2', id: 'c15-8', text: '15.8  마치며' },
    { t: 'p', text: '인과추론은 계산 기술이라기보다 **질문을 다루는 규율**이다. 데이터가 무엇을 말할 수 있는지, 무엇을 말할 수 없는지를 구분하는 훈련이다. 이 책의 도구들은 그 구분을 위해 있다.' },
    { t: 'p', text: '다음에 논문을 읽을 때, 다음에 데이터를 분석할 때, 가장 먼저 물어야 할 것은 "이것이 $p(y|x)$ 인가 $p(y|do(x))$ 인가"다. 그 한 질문이 나머지를 정한다.' },

    { t: 'h2', id: 'c15-ex', text: '15.9  연습문제' },
    { t: 'box', kind: 'ex', title: '15-1  설계 검토',
      body: [{ t: 'p', text: '동료가 "입원 후 72시간 내 항생제 변경"을 처치로, "재입원"을 결과로 연구한다. DAG 를 그릴 때 특히 조심할 변수 두 개를 지적하시오.' }] },
    { t: 'box', kind: 'ex', title: '15-2  보고 문장 쓰기',
      body: [{ t: 'p', text: 'IPW 위험차 −0.076, 95% CI [−0.094, −0.067], E-value 1.84 라는 결과로 한 문단 보고 문장을 쓰시오. 관측연구의 한계를 포함하시오.' }] },
    { t: 'box', kind: 'ex', title: '15-3  다음 단계',
      body: [{ t: 'p', text: '이 관찰연구 결과를 확인하려면 어떤 설계가 필요한가? 두 가지를 쓰고 각각의 한계를 적으시오.' }] },

    { t: 'h2', id: 'c15-sol', text: '15.10  정답과 해설' },
    { t: 'box', kind: 'ans', title: '15-1',
      body: [{ t: 'p', text: '(1) **퇴원 시점·재원 기간**: 처치 후에 결정되고 재입원과 직접 얽힌 콜라이더. (2) **퇴원 처방·외래 추적**: 처치 이후 변수이면서 재입원에 영향. 둘 다 조정하면 편향이 생긴다. 또한 "항생제 변경"은 악화에 반응한 결과일 수 있어(역인과) 시간 순서를 정밀하게 확인해야 한다.' }] },
    { t: 'box', kind: 'ans', title: '15-2',
      body: [{ t: 'p', text: '예시: "관찰 코호트에서 72시간 내 항생제 변경은 28일 재입원 위험을 7.6%p 낮췄다(IPW −0.076, 95% CI −0.094 to −0.067). 성향점수 가중 후 공변량 균형은 양호했으나(SMD < 0.1), E-value 1.84 로 중등도 교란에 취약하다. 이는 관찰연구이므로 인과적 해석에 주의가 필요하며, 무작위 연구로 확인되어야 한다."' }] },
    { t: 'box', kind: 'ans', title: '15-3',
      body: [
        { t: 'p', text: '(1) **무작위 배정 시험**: 가장 강한 근거. 한계는 비용·윤리·일반화(선택된 환자만 포함).' },
        { t: 'p', text: '(2) **도구변수 또는 정책 변화 활용**: 예: 병원별 프로토콜 변경 시점. 한계는 배제 가정 위반 위험.' },
      ] },
  ],
};
