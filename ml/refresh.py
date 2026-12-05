"""Build the browser forecast from a legacy CSV, recent cohort and market category lookup."""
import argparse
import json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, average_precision_score, brier_score_loss, precision_score, recall_score, roc_auc_score

parser = argparse.ArgumentParser()
for arg in ('legacy', 'recent', 'market'):
    parser.add_argument(arg)
args = parser.parse_args()
old = pd.read_csv(args.legacy, usecols=['id','country','currency','goal','state','launch_date','deadline','main_category'])
old = old.rename(columns={'deadline':'deadline_date','main_category':'category'})
recent = pd.read_csv(args.recent)
market = pd.read_csv(args.market, usecols=['id','category'])
lookup = recent.merge(market, on='id')
lookup['category'] = lookup.category.str.split('/').str[0].str.lower()
stable = lookup.groupby('category_id').category.agg(lambda s: s.iloc[0] if s.nunique()==1 else '')
recent['category'] = recent.category_id.map(stable)
old = old[~old.id.isin(recent.id) & (old.launch_date < recent.loc[recent.split=='calibration','launch_date'].min())].copy()
old['split'] = 'train'
d = pd.concat([recent,old],ignore_index=True)
d = d[(d.country=='US') & (d.currency=='USD') & d.state.isin(['successful','failed','canceled','suspended'])].copy()
launch = pd.to_datetime(d.launch_date,errors='coerce')
deadline = pd.to_datetime(d.deadline_date,errors='coerce')
d['days'] = (deadline-launch).dt.days
d['month'] = launch.dt.month
d['weekday'] = launch.dt.day_of_week
d['category'] = d.category.fillna('').str.lower().replace({'film & video':'film & video','film-and-video':'film & video'})
d = d[d.days.between(1,60) & (d.goal>0) & (launch.dt.year>=2009)].drop_duplicates('id').copy()
# Reserve progressively later windows for calibration, monitoring and the fixed future test.
development = d.split!='test'
d.loc[development,'split']=np.select([d.loc[development,'launch_date']<'2026-01-01',d.loc[development,'launch_date']<'2026-05-01'],['train','calibration'],default='selection')
# Keep outcomes whose deadlines precede the next evaluation period.
for split,next_split in [('train','calibration'),('calibration','selection'),('selection','test')]:
    cutoff = d.loc[d.split==next_split,'launch_date'].min()
    d = d[(d.split!=split) | (d.deadline_date<cutoff)]
train=d.split=='train'
categories=sorted(set(d.loc[train,'category'])-{''})
med=d[train].groupby('category').goal.median().to_dict()
median=float(d.loc[train,'goal'].median())
x=np.column_stack([np.log(d.goal), d.days, d.month, d.weekday, np.log(d.goal/d.category.map(med).fillna(median)), *[(d.category==c).astype(int) for c in categories]])
y=(d.state=='successful').astype(int)
m=HistGradientBoostingClassifier(max_iter=85,max_leaf_nodes=15,min_samples_leaf=80,early_stopping=False,random_state=14).fit(x[train],y[train])
cal=d.split=='calibration'
c=LogisticRegression().fit(m.decision_function(x[cal]).reshape(-1,1),y[cal])
calibration_prevalence=float(y[cal].mean())
def probability(x):
    return c.predict_proba(m.decision_function(x).reshape(-1,1))[:,1]
def stats(split):
    mask=d.split==split
    pred=probability(x[mask])
    observed=y[mask].to_numpy()
    predicted=(pred>=.5).astype(int)
    reference_split='train' if split in ('train','calibration') else 'calibration'
    prevalence=float(y[d.split==reference_split].mean())
    result = dict(n=int(mask.sum()),start=d.loc[mask,'launch_date'].min(),end=d.loc[mask,'launch_date'].max(),
                funded=int(observed.sum()),auc=roc_auc_score(observed,pred),average_precision=average_precision_score(observed,pred),
                brier=brier_score_loss(observed,pred),constant_base_rate_brier=brier_score_loss(observed,np.full(len(observed),prevalence)),
                mean=float(pred.mean()),accuracy_at_50=accuracy_score(observed,predicted),
                precision_at_50=precision_score(observed,predicted,zero_division=0),recall_at_50=recall_score(observed,predicted,zero_division=0),
                predicted_success_at_50=int(predicted.sum()))
    if split == 'test':
        order=np.argsort(pred)
        result['calibration_bins']=[dict(n=int(len(indices)),predicted=float(np.mean(pred[indices])),observed=float(np.mean(observed[indices])))
                                    for indices in np.array_split(order,6) if len(indices)]
    return result
metrics={s:stats(s) for s in ['train','calibration','selection','test']}
trees=[]
for stage in m._predictors:
    trees.append([[float(n['value'])] if n['is_leaf'] else [int(n['feature_idx']),float(n['num_threshold']),int(n['left']),int(n['right'])] for n in stage[0].nodes])
bundle=dict(categories=categories,median=med,fallback=median,base=float(m._baseline_prediction.item()),trees=trees,slope=float(c.coef_.item()),intercept=float(c.intercept_.item()),calibrationPrevalence=calibration_prevalence,metrics=metrics)
test=d[d.split=='test'].copy()
test['probability']=probability(x[d.split=='test'])
names=pd.read_csv(args.market,usecols=['id','name'])
cases=test.merge(names,on='id').sample(frac=1,random_state=14).head(80)
bundle['cases']=[dict(title=r['name'],category=r['category'],goal=r['goal'],funded=r['state']=='successful',launch=r['launch_date'],probability=r['probability']) for _,r in cases.iterrows()]
row=test.iloc[0]
fixture=dict(category=row.category,country='US',currency='USD',launchDate=row.launch_date,goal=float(row.goal),duration=int(row.days),month=int(row.month),expected=float(row.probability))
root=Path(__file__).resolve().parents[1]
(root/'ml/recent-check.json').write_text(json.dumps(fixture)+'\n')
engine=root/'engine.js'
body=engine.read_text().split('\nconst recentModel=')[0]
engine.write_text(body+'\nconst recentModel='+json.dumps(bundle,separators=(',',':'))+';\n')
(root/'ml/recent-evaluation.json').write_text(json.dumps(metrics,indent=2)+'\n')
print(json.dumps(metrics,indent=2))
