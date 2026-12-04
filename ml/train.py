"""Run with the validated campaign CSV exported from campaigns.rds."""
import json, sys
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import brier_score_loss, roc_auc_score
from xgboost import XGBClassifier

out = Path(__file__).parent
raw = pd.read_csv(sys.argv[1], low_memory=False)
d = raw.loc[raw.state.isin(['successful','failed']) & raw.currency.eq('USD') & raw.split.isin(['train','validation','test'])].copy()
assert d.id.is_unique
d['month'] = pd.to_datetime(d.launch_date).dt.month.astype(str)
d['weekday'] = pd.to_datetime(d.launch_date).dt.dayofweek.astype(str)
train, val, test = [d[d.split.eq(key)].copy() for key in ('train','validation','test')]
train = train[train.deadline < val.launch_date.min()].sample(n=18000, random_state=42)
val = val[val.deadline < test.launch_date.min()]
medians = train.groupby('category').goal.median()
def features(frame):
    return frame.assign(log_goal=np.log(frame.goal), relative_goal=np.log(frame.goal/frame.category.map(medians).fillna(train.goal.median())))
def score(y,p):
    return dict(brier=round(brier_score_loss(y,p),5),auc=round(roc_auc_score(y,p),5),missed_successes=int(((p<.5)&y).sum()),successful=int(y.sum()))
labels=lambda f:f.state.eq('successful')
rates=train.groupby('main_category').state.apply(lambda s:s.eq('successful').mean())
baseline=lambda f:f.main_category.map(rates).fillna(labels(train).mean())
results={'category rate':score(labels(val),baseline(val))}
fits={}
for expanded in (False,True):
    cat=['main_category','month']+(['category','country','weekday'] if expanded else [])
    num=['log_goal','duration']+(['relative_goal'] if expanded else [])
    for name,model in [('logistic',LogisticRegression(max_iter=400)),('forest',RandomForestClassifier(n_estimators=100,min_samples_leaf=10,random_state=42,n_jobs=2)),('boosted',XGBClassifier(n_estimators=120,max_depth=4,n_jobs=2,random_state=42))]:
        key=name+(' expanded' if expanded else ' mechanics')
        prep=ColumnTransformer([('numeric',StandardScaler(),num),('categories',OneHotEncoder(handle_unknown='ignore'),cat)])
        fit=make_pipeline(prep,model).fit(features(train),labels(train))
        results[key]=score(labels(val),fit.predict_proba(features(val))[:,1])
        fits[key]=fit
winner=min(results,key=lambda k:results[k]['brier'])
p=baseline(test).to_numpy() if winner not in fits else fits[winner].predict_proba(features(test))[:,1]
bins=pd.DataFrame({'forecast':p,'funded':labels(test).to_numpy()}).groupby(pd.cut(p,np.linspace(0,1,11),include_lowest=True),observed=True).agg(['size','mean'])
bins.to_csv(out/'calibration.csv')
report=dict(source_rows=len(raw),population='USD successful and failed campaigns',counts=[len(f) for f in (train,val,test)],missing={k:int(d[k].isna().sum()) for k in ['category','country','launched','goal','duration','name']},validation=results,winner=winner,test=score(labels(test),p))
(out/'evaluation.json').write_text(json.dumps(report,indent=2))
print(winner,report['test'])
if winner.startswith('boosted expanded'):
    fit= fits[winner]
    transform, booster = fit.steps[0][1], fit.steps[1][1]
    categories=transform.named_transformers_['categories'].categories_
    scaler=transform.named_transformers_['numeric']
    trees=[json.loads(tree) for tree in booster.get_booster().get_dump(dump_format='json')]
    config=json.loads(booster.get_booster().save_config())
    prior=float(config['learner']['learner_model_param']['base_score'].strip('[]'))
    bundle=dict(trees=trees,prior=prior,categories=[list(c) for c in categories],mean=list(scaler.mean_),scale=list(scaler.scale_),median=medians.to_dict(),fallback=float(train.goal.median()))
    (out/'expanded-model.js').write_text('const expandedModel='+json.dumps(bundle,separators=(',',':'))+';\n')
    sample=test.iloc[0]
    (out/'prediction-check.json').write_text(json.dumps(dict(category=sample.main_category,subcategory=sample.category,country=sample.country,month=int(sample.month),launchDate=sample.launch_date,goal=float(sample.goal),duration=float(sample.duration),expected=float(p[0]))))
