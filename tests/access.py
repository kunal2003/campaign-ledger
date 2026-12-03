"""Check the role boundary against a running local test server."""
import json
import sys
import urllib.error
import urllib.request
import uuid
from http.cookiejar import CookieJar

base, code = sys.argv[1:3]
browser = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))


def request(path, payload=None, expected=200):
    body = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(base + path, data=body)
    try:
        response = browser.open(req)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        assert response.code == expected, (path, response.code)
        return json.load(response)


request('/history.json', expected=403)
request('/api/login', {'role': 'employee', 'code': 'wrong'}, 401)
request('/api/login', {'role': 'creator'})
request('/api/login', {'role': 'employee', 'code': code}, 409)
request('/history.json', expected=403)
request('/api/workspace', {'role': 'employee', 'state': {}}, 403)
case = {'caseId': str(uuid.uuid4()), 'revision': 1, 'proposal': {'title': 'Access test'},
        'text': 'test', 'evidence': {}, 'source': 'test', 'conflicts': [], 'published': {'decision': 'Accept'}}
request('/api/workspace', {'role': 'creator', 'state': case, 'action': 'Proposal submitted',
                          'event': {'details': {}, 'time': ''}})
request('/api/logout', {})
request('/api/login', {'role': 'employee', 'code': code})
state = request('/api/session')['state']
assert state['proposal']['title'] == 'Access test' and state['published'] is None
assert request('/history.json')['winner']
request('/api/workspace', {'role': 'employee', 'state': {'weights': [20, 20, 20, 15, 10, 15]}})
request('/api/logout', {})
request('/history.json', expected=403)
request('/api/login', {'role': 'creator'})
assert 'weights' not in request('/api/session')['state']
print('Role separation and shared proposal verified.')
