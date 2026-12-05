# Nqobani Masayile
import csv
import json
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

SNAPSHOT = '2018-01-02'
SOURCE = 'kaggle-ks-projects-201801'
STATES = {'successful', 'failed', 'canceled', 'suspended', 'live', 'undefined'}

source, database = sys.argv[1], sys.argv[2]
db = sqlite3.connect(database)
db.executescript(Path(__file__).with_name('schema.sql').read_text())
with open(source, newline='', encoding='utf-8') as stream:
    rows = list(csv.DictReader(stream))
db.executemany('INSERT OR REPLACE INTO raw_snapshot VALUES (?, ?, ?, ?)',
               ((SNAPSHOT, SOURCE, int(r['ID']), json.dumps(r, ensure_ascii=False)) for r in rows))

campaigns, splits, rejected = [], [], {}
for r in rows:
    launched = datetime.fromisoformat(r['launched'])
    deadline = datetime.fromisoformat(r['deadline'])
    duration = (deadline - launched).total_seconds() / 86400
    checks = {
        'launch before 2009': launched.year < 2009,
        'goal not positive': float(r['goal']) <= 0 or float(r['usd_goal_real']) <= 0,
        'deadline before launch': duration <= 0,
        'unknown state': r['state'] not in STATES,
    }
    failed = [reason for reason, bad in checks.items() if bad]
    if failed:
        rejected[failed[0]] = rejected.get(failed[0], 0) + 1
        continue
    pledged = float(r['usd_pledged_real']) if r['usd_pledged_real'] else None
    campaigns.append((int(r['ID']), r['name'] or None, r['main_category'], r['category'], r['country'],
                      r['currency'], float(r['goal']), float(r['usd_goal_real']), r['launched'],
                      r['deadline'], duration, r['state'], pledged, int(r['backers']), SNAPSHOT))
    if r['currency'] == 'USD' and r['usd pledged'] and r['deadline'] < SNAPSHOT:
        if r['deadline'] < '2016-01-01':
            splits.append((int(r['ID']), 'train'))
        elif r['launched'] >= '2016-01-01' and r['deadline'] < '2017-01-01':
            splits.append((int(r['ID']), 'validation'))
        elif r['launched'] >= '2017-01-01':
            splits.append((int(r['ID']), 'test'))
db.executemany('INSERT OR REPLACE INTO campaign VALUES (' + ', '.join('?' * 15) + ')', campaigns)
db.executemany('INSERT OR REPLACE INTO campaign_split VALUES (?, ?)', splits)
db.commit()
print(json.dumps({'raw_rows': len(rows), 'validated_campaigns': len(campaigns), 'rejected': rejected,
                  'split_rows': dict(db.execute('SELECT split, COUNT(*) FROM campaign_split GROUP BY split').fetchall())},
                 indent=2))
