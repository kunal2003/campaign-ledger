"""Offline semantic search once the free model is cached. Pass a cohort CSV and a draft title."""
import sys
import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
import numpy as np
d=pd.read_csv(sys.argv[1],usecols=['id','name','state','split','currency']).dropna()
d=d[d.split.eq('train') & d.currency.eq('USD') & d.state.isin(['successful','failed'])].reset_index(drop=True)
# Retrieve candidates locally before embedding only the most relevant titles.
vec=TfidfVectorizer(analyzer='char_wb',ngram_range=(3,4),min_df=3)
titles=vec.fit_transform(d.name)
query=sys.argv[2]
lexical=(titles@vec.transform([query]).T).toarray().ravel()
rows=d.iloc[np.argsort(-lexical)[:80]].copy()
if '--lexical' in sys.argv:
    print(rows.head(5)[['id','name','state']].to_string(index=False))
    sys.exit(0)
from sentence_transformers import SentenceTransformer
model=SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
vectors=model.encode([query,*rows.name],normalize_embeddings=True)
rows['similarity']=vectors[1:]@vectors[0]
print(rows.nlargest(5,'similarity')[['id','name','state','similarity']].to_string(index=False))
