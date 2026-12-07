"""Check the role boundary against a running local test server."""
import json
import sys
import urllib.error
import urllib.request
import uuid
from http.cookiejar import CookieJar

base = sys.argv[1]
browser = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))


version = None

def request(path, payload=None, expected=200, client=None, seen=None):
    global version
    body = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(base + path, data=body)
    try:
        if path in ('/api/workspace', '/api/intelligence'):
            req.add_header('If-Match', f'"{version if seen is None else seen}"')
        response = (client or browser).open(req)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        assert response.code == expected, (path, response.code)
        result = json.load(response)
        if 'version' in result:
            version = result['version']
        return result


request('/history.json', expected=403)
request('/api/login', {'role': 'creator'})
request('/api/login', {'role': 'employee'}, 409)
request('/history.json', expected=403)
request('/api/workspace', {'role': 'employee', 'state': {}}, 403)
case = {'caseId': str(uuid.uuid4()), 'revision': 1, 'proposal': {'title': 'Access test', 'goal': 30000, 'country': 'US', 'currency': 'USD'},
        'text': 'test', 'evidence': {}, 'source': 'test', 'conflicts': [], 'published': {'decision': 'Accept'}}
request('/api/workspace', {'role': 'creator', 'state': case, 'action': 'Proposal submitted',
                          'event': {'details': {}, 'time': ''}})
request('/api/logout', {})
request('/api/login', {'role': 'employee'})
state = request('/api/session')['state']
assert state['proposal']['title'] == 'Access test' and state['published'] is None
assert request('/history.json')['winner']
guidance = {'id': case['caseId'], 'kind': 'Employee guidance', 'message': 'Confirm supplier terms.'}
request('/api/intelligence', guidance, 403)
decision = {'decision': 'Accept', 'decisionId': str(uuid.uuid4()), 'revision': 1}
request('/api/workspace', {'role': 'employee', 'state': {'published': decision, 'enrolled': True}})
assert not request('/api/session')['state']['enrolled']
request('/api/logout', {})
request('/api/login', {'role': 'creator'})
request('/api/workspace', {'role': 'creator', 'action': 'Creator enrolled', 'state': {'caseId': case['caseId']},
                          'event': {'details': {}, 'time': ''}})
request('/api/logout', {})
request('/api/login', {'role': 'employee'})
state = request('/api/session')['state']
assert state['enrolled']
second = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
old_version = request('/api/login', {'role': 'employee'}, client=second)['version']
request('/api/intelligence', guidance)
stale = request('/api/workspace', {'role': 'employee', 'state': state}, 409, client=second, seen=old_version)
assert stale['code'] == 'workspace_changed'
request('/api/intelligence', guidance, 409, client=second, seen=old_version)
saved = request('/api/session', client=second)
assert saved['version'] == old_version + 1
assert saved['state']['log'][0]['details']['message'] == guidance['message']
request('/api/workspace', {'role': 'employee', 'state': {'weights': [20, 20, 20, 15, 10, 15]}}, client=second)
request('/api/logout', {})
request('/history.json', expected=403)
request('/api/login', {'role': 'creator'})
assert 'weights' not in request('/api/session')['state']
print('Role separation and shared proposal verified.')

sample = {
    **case,
    'caseId': str(uuid.uuid4()),
    'source': 'Creator questionnaire',
    'proposal': {
        **case['proposal'],
        'title': 'GridSignal',
        'quote': 'Supplier quote R-14 specifies an $8,000 deposit before production.',
        'market': 'Local-first home energy monitor for renters. Comparable retail products range from $89 to $149.',
    },
}
submit = {'role': 'creator', 'action': 'Proposal submitted', 'state': sample,
          'event': {'details': {}, 'time': ''}}
request('/api/workspace', submit)
preview = request('/api/session', client=second)
assert preview['state']['caseId'] == sample['caseId']
reset = {'role': 'creator', 'action': 'Reset GridSignal demo'}
request('/api/workspace', {**reset, 'role': 'employee'}, 403, client=second)
request('/api/workspace', {**submit, 'state': {**sample, 'caseId': str(uuid.uuid4())}})
request('/api/workspace', reset, 409, seen=preview['version'])
request('/api/session')
fresh = request('/api/workspace', reset)
assert fresh['state']['caseId'] is None and not fresh['state']['log']
assert request('/api/workspace', reset)['version'] == fresh['version']
board = request('/api/session', client=second)['state']
assert list(board['archive']) == [case['caseId']]
assert board['archive'][case['caseId']]['proposal']['title'] == 'Access test'
assert all(event['caseId'] == case['caseId'] for event in board['log'])
print('Sample reset clears repeated attempts, preserves other campaigns, and rejects stale or wrong-role writes.')
