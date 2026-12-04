"""Measure incremental title information on validation, using only pre-launch mechanics."""
import sys,json
import pandas as pd
from pathlib import Path
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder,StandardScaler
from sklearn.metrics import brier_score_loss
import numpy as np
d=pd.read_csv(sys.argv[1],low_memory=False)
d=d[d.currency.eq('USD') & d.state.isin(['successful','failed'])].copy()
v=d[d.split.eq('validation')]
t=d[d.split.eq('train') & (d.deadline<v.launch_date.min())].sample(18000,random_state=42)
def prep(f):
    return f.assign(title=f.name.fillna(''),month=pd.to_datetime(f.launch_date).dt.month.astype(str),loggoal=np.log(f.goal))
scores={}
for text in (False,True):
    steps=[('categories',OneHotEncoder(handle_unknown='ignore'),['month','main_category']),('numbers',StandardScaler(),['loggoal','duration'])]
    if text:steps.append(('title',TfidfVectorizer(min_df=3,ngram_range=(1,2)),'title'))
    fit=make_pipeline(ColumnTransformer(steps),LogisticRegression(max_iter=400)).fit(prep(t),t.state.eq('successful'))
    scores[str(text)]=brier_score_loss(v.state.eq('successful'),fit.predict_proba(prep(v))[:,1])
Path(__file__).with_name('title-evaluation.json').write_text(json.dumps(scores,indent=2))
