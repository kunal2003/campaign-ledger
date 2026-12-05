"""Build comparable live campaign groups from archived observations and follow-up CSVs."""
import csv
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

source = Path(sys.argv[1])
with (source / 'followup.csv').open() as stream:
    followup = {(r['id'], r['baseline_date']): r for r in csv.DictReader(stream)}
groups = {}
seen = set()
with (source / 'observations.csv').open() as stream:
    for r in csv.DictReader(stream):
        key = (r['id'], r['observed_on'])
        if (key not in followup or r['id'] in seen or r['state'] != 'live'
                or r['country'] != 'US' or r['currency'] != 'USD' or r['conflict'] != 'FALSE'):
            continue
        goal = float(r['goal'])
        launch, deadline = int(r['launched_at']), int(r['deadline'])
        observed = datetime.fromisoformat(key[1]).replace(tzinfo=timezone.utc).timestamp()
        if goal <= 0 or not launch < observed < deadline:
            continue
        seen.add(r['id'])
        progress = float(r['pledged']) / goal
        band = sum(progress >= edge for edge in (.2, .5, 1))
        stage = int(3 * (observed - launch) / (deadline - launch))
        group = groups.setdefault(f'{stage}-{band}', dict(total=0, resolved=0, funded=0))
        group['total'] += 1
        outcome = followup[key]
        if outcome['followup_status'] == 'terminal':
            group['resolved'] += 1
            group['funded'] += int(outcome['terminal_state'] == 'successful')
print('const liveGroups = ' + json.dumps(groups, sort_keys=True) + ';')
