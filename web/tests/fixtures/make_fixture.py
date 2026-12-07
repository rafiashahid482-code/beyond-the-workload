# Builds a reference dataset and the SciPy / statsmodels answers the TypeScript engine must reproduce.
import os
import json, numpy as np, pandas as pd
from scipy import stats
import statsmodels.formula.api as smf
from statsmodels.stats.diagnostic import het_breuschpagan
from statsmodels.stats.outliers_influence import variance_inflation_factor
from statsmodels.stats.oneway import anova_oneway
rng=np.random.default_rng(3)
n=120
g=rng.choice(['engineering','cs','polisci','bio'],n,p=[.4,.2,.2,.2])
study=np.round(rng.gamma(4,4,n)*2)/2; work=np.round(np.clip(rng.normal(8,8,n),0,40)*2)/2
resp=rng.integers(0,6,n); sw=rng.integers(1,6,n); worry=rng.integers(1,6,n); plan=rng.integers(0,90,n); sleep=np.round(np.clip(rng.normal(6.8,1.1,n),3,10)*2)/2
lat=.03*study+.04*work+.25*resp+.3*worry+.15*sw-.25*sleep+rng.normal(0,1,n)
stress=np.clip(np.round(1+ (lat-lat.min())/(lat.max()-lat.min())*4 + rng.normal(0,.4,n)),1,5).astype(int)
df=pd.DataFrame(dict(group=g,stress=stress,study_hours=study,work_hours=work,responsibilities=resp,task_switching=sw,deadline_worry=worry,planning_minutes=plan,sleep_hours=sleep))
out={'rows':df.to_dict('records')}
s=df.stress.astype(float)
out['describe']={'mean':s.mean(),'sd':s.std(ddof=1),'median':s.median(),'ci':list(stats.t.interval(.95,len(s)-1,loc=s.mean(),scale=stats.sem(s)))}
out['spearman']=list(stats.spearmanr(df.study_hours,s)); out['pearson']=list(stats.pearsonr(df.sleep_hours,s))
grp=[df.loc[df.group==k,'stress'].astype(float).values for k in ['engineering','cs','polisci','bio']]
out['anova']=list(stats.f_oneway(*grp)); out['levene']=list(stats.levene(*grp)); out['kruskal']=list(stats.kruskal(*grp))
w=anova_oneway(grp,use_var='unequal',welch_correction=True); out['welch']=[float(w.statistic),float(w.pvalue)]
out['welch_t']=list(stats.ttest_ind(grp[0],grp[1],equal_var=False))
out['shapiro']=[list(stats.shapiro(grp[0])), list(stats.shapiro(df.sleep_hours)), list(stats.shapiro(df.stress[:9]))]
preds=['study_hours','work_hours','responsibilities','task_switching','deadline_worry','planning_minutes','sleep_hours']
m=smf.ols('stress ~ '+' + '.join(preds)+" + C(group, Treatment('engineering'))",data=df).fit()
out['ols']={'params':m.params.tolist(),'bse':m.bse.tolist(),'pvalues':m.pvalues.tolist(),'r2':m.rsquared,'adj':m.rsquared_adj,'F':m.fvalue,'Fp':m.f_pvalue,'names':list(m.params.index)}
out['ols']['bp']=list(het_breuschpagan(m.resid,m.model.exog))[:2]
X=m.model.exog; out['ols']['vif']=[variance_inflation_factor(X,i) for i in range(4,4+len(preds))]
out['ols']['shapiro_resid']=list(stats.shapiro(m.resid))
import scikit_posthocs as sp
d=sp.posthoc_dunn(df,val_col='stress',group_col='group',p_adjust='holm')
out['dunn_holm']={f'{a}|{b}':float(d.loc[a,b]) for a in ['engineering','cs','polisci','bio'] for b in ['engineering','cs','polisci','bio'] if a!=b}
from statsmodels.stats.multitest import multipletests
ps=[.01,.04,.03,.2,.005]; out['holm_in']=ps; out['holm_out']=list(multipletests(ps,method='holm')[1])
out['wilson']=list(__import__('statsmodels.stats.proportion',fromlist=['x']).proportion_confint(50,120,method='wilson'))
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'scipy-reference.json'),'w'),default=float)
print('ok', m.rsquared)
