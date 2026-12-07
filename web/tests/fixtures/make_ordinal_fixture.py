# Independent reference answers for tied ordinal data (SciPy, statsmodels, scikit-posthocs).
# Test data only: generated here, never stored in the study database or shown on the site.
import os
import json, numpy as np, pandas as pd
from scipy import stats
import statsmodels.api as sm
from statsmodels.miscmodels.ordinal_model import OrderedModel
from statsmodels.stats.multitest import multipletests
from statsmodels.stats.proportion import proportion_confint
import scikit_posthocs as sp

rng = np.random.default_rng(11)
n = 150
g = rng.choice(['engineering', 'cs', 'polisci', 'bio'], n, p=[.35, .25, .2, .2])
cls = np.round(rng.uniform(6, 22, n))                 # heavy ties (whole hours)
study = np.round(rng.gamma(3, 5, n))
work = np.where(rng.random(n) < .4, 0, np.round(rng.uniform(2, 25, n)))   # many zeros
resp = rng.integers(0, 6, n)
sw = rng.integers(1, 6, n)
sleep = np.round(np.clip(rng.normal(6.7, 1.1, n), 3, 10) * 2) / 2
lat = .02 * study + .03 * work + .35 * resp + .25 * sw - .45 * sleep + .3 * (g == 'cs') + rng.logistic(0, 1, n)
cuts = np.quantile(lat, [.12, .35, .7, .9])
stress = 1 + np.searchsorted(cuts, lat)              # 1..5 with many ties
df = pd.DataFrame(dict(group=g, stress=stress, class_hours=cls, study_hours=study, work_hours=work, responsibilities=resp, task_switching=sw, sleep_hours=sleep))
out = {'rows': df.to_dict('records')}

s = df.stress.astype(float)
q1, med, q3 = np.percentile(s, [25, 50, 75])
out['describe'] = dict(mean=s.mean(), sd=s.std(ddof=1), median=med, q1=q1, q3=q3, ci=list(stats.t.interval(.95, n - 1, loc=s.mean(), scale=stats.sem(s))))
out['describe_study'] = dict(zip(['q1', 'median', 'q3'], np.percentile(df.study_hours, [25, 50, 75]).tolist()))

preds = ['class_hours', 'study_hours', 'work_hours', 'responsibilities', 'task_switching', 'sleep_hours']
sp_out = []
for p in preds:
    r, pv = stats.spearmanr(df[p], s)
    se = np.sqrt((1 + r * r / 2) / (n - 3))          # Bonett & Wright (2000)
    z = np.arctanh(r)
    sp_out.append(dict(key=p, r=r, p=pv, ci=[np.tanh(z - 1.959963984540054 * se), np.tanh(z + 1.959963984540054 * se)]))
out['spearman'] = sp_out
out['holm'] = multipletests([x['p'] for x in sp_out], method='holm')[1].tolist()

groups = ['engineering', 'cs', 'polisci', 'bio']
grp = [df.loc[df.group == k, 'stress'].astype(float).values for k in groups]
H, p = stats.kruskal(*grp)
out['kruskal'] = dict(H=H, p=p, epsilon2=H / (n - 1))
d = sp.posthoc_dunn(df, val_col='stress', group_col='group', p_adjust='holm')
out['dunn_holm'] = {f'{a}|{b}': float(d.loc[a, b]) for i, a in enumerate(groups) for b in groups[i + 1:]}
k = int((s >= 4).sum())
out['wilson'] = dict(k=k, n=n, ci=list(proportion_confint(k, n, method='wilson')))

# ordinal logistic regression (proportional odds)
X = df[preds].astype(float)
mod = OrderedModel(df.stress.astype(int), X, distr='logit')
om = mod.fit(start_params=mod.fit(method='bfgs', maxiter=20000, disp=False).params, method='newton', maxiter=200, disp=False)
assert om.mle_retvals['converged'] and np.abs(mod.score(om.params)).max() < 1e-5
out['ordinal'] = dict(params=om.params[:len(preds)].tolist(), bse=om.bse[:len(preds)].tolist(), llf=float(om.llf),
                      thresholds=om.model.transform_threshold_params(om.params)[1:-1].tolist())

# Brant test, independent NumPy implementation of Brant (1990)
Z = ((X - X.mean()) / X.std(ddof=1)).values
Xc = np.column_stack([np.ones(n), Z])
Jm1 = 4
fits = [sm.Logit((df.stress >= j + 2).astype(int).values, Xc).fit(disp=False, tol=1e-12, maxiter=200) for j in range(Jm1)]
pis = [f.predict(Xc) for f in fits]
def V(m, l):
    Wmm = Xc.T @ (Xc * (pis[m] * (1 - pis[m]))[:, None]); Wll = Xc.T @ (Xc * (pis[l] * (1 - pis[l]))[:, None])
    if m == l: return np.linalg.inv(Wmm)
    Wml = Xc.T @ (Xc * (pis[l] * (1 - pis[m]))[:, None])
    return np.linalg.inv(Wmm) @ Wml @ np.linalg.inv(Wll)
p_ = len(preds)
Vfull = np.zeros((Jm1 * p_, Jm1 * p_))
for m in range(Jm1):
    for l in range(m, Jm1):
        B = V(m, l)[1:, 1:]
        Vfull[m*p_:(m+1)*p_, l*p_:(l+1)*p_] = B; Vfull[l*p_:(l+1)*p_, m*p_:(m+1)*p_] = B.T
beta = np.concatenate([f.params[1:] for f in fits])
D = np.zeros(((Jm1 - 1) * p_, Jm1 * p_))
for m in range(1, Jm1):
    D[(m-1)*p_:m*p_, :p_] = np.eye(p_); D[(m-1)*p_:m*p_, m*p_:(m+1)*p_] = -np.eye(p_)
db = D @ beta
chi2 = float(db @ np.linalg.inv(D @ Vfull @ D.T) @ db)
out['brant'] = dict(chi2=chi2, df=(Jm1 - 1) * p_, p=float(stats.chi2.sf(chi2, (Jm1 - 1) * p_)))
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ordinal-reference.json'), 'w'), default=float)
print('stress counts', np.bincount(stress)[1:], 'brant', out['brant'], 'kruskal', out['kruskal'])
