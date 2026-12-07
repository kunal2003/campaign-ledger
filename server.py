import functools
import json
import os
import secrets
import time
import uuid
from http.cookies import SimpleCookie, CookieError
from threading import Lock
from pathlib import Path
import subprocess
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
OLLAMA = 'http://127.0.0.1:11434'
PORT = int(os.environ.get('PROTOTYPE_PORT', '8765'))
WORKSPACE_FILE = Path(os.environ.get('PROTOTYPE_WORKSPACE_FILE', ROOT / 'runtime-workspace.json'))

SESSIONS = {}
WORKSPACE = {}
LOCK = Lock()
SESSION_TTL = 1800

if WORKSPACE_FILE.exists():
    WORKSPACE = json.loads(WORKSPACE_FILE.read_text(encoding='utf-8'))


def persist_workspace():
    WORKSPACE_FILE.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=WORKSPACE_FILE.parent,
                                         prefix=WORKSPACE_FILE.name + '.', suffix='.tmp', delete=False) as stream:
            json.dump(WORKSPACE, stream, ensure_ascii=False)
            stream.flush()
            os.fsync(stream.fileno())
            temporary_path = Path(stream.name)
        os.replace(temporary_path, WORKSPACE_FILE)
    finally:
        if temporary_path is not None and temporary_path.exists():
            temporary_path.unlink()


def creator_view():
    keys = ('caseId', 'revision', 'proposal', 'text', 'evidence', 'source', 'status',
            'published', 'enrolled', 'onHold', 'conflicts', 'chosen')
    result = {key: WORKSPACE[key] for key in keys if key in WORKSPACE}
    result['log'] = [event for event in WORKSPACE.get('log', [])
                     if event.get('caseId') == WORKSPACE.get('caseId')
                     and (event.get('actor') == 'Campaign owner'
                          or event.get('action') in ('Employee decision shared','Campaign launch confirmed','Campaign progress recorded','Employee guidance') and (event.get('action') == 'Employee decision shared' or WORKSPACE.get('enrolled')))]
    return result


def save_creator(payload):
    proposed = payload['state']
    action = payload['action']
    if action == 'Proposal submitted':
        uuid.UUID(proposed['caseId'])
        if proposed.get('revision') != 1 or proposed['caseId'] in WORKSPACE.get('archive', {}) or proposed['caseId'] == WORKSPACE.get('caseId'):
            raise ValueError('Invalid new proposal.')
        if WORKSPACE.get('caseId'):
            archive = WORKSPACE.setdefault('archive', {})
            archive[WORKSPACE['caseId']] = {
                k: v for k, v in WORKSPACE.items() if k not in ('archive', 'log', 'weights', '_version')
            }
        allowed = ('caseId', 'revision', 'proposal', 'text', 'evidence', 'source', 'conflicts')
        WORKSPACE.update({key: proposed[key] for key in allowed})
        WORKSPACE.update(status='Ready for review', ran=False, options=[], published=None,
                         enrolled=False, onHold=False, chosen=None)
    elif proposed.get('caseId') != WORKSPACE.get('caseId'):
        raise ValueError('This proposal changed. Sign in again to load the current case.')
    elif action == 'Creator requested intelligence':
        if WORKSPACE.get('published'):
            raise ValueError('Review your existing decision.')
    elif action == 'Evidence supplied':
        decision = WORKSPACE.get('published') or {}
        details = payload['event']['details']
        proof = str(details.get('proof', '')).strip()
        if (decision.get('decision') != 'Hold for evidence' or not proof or len(proof) > 2000
                or details.get('decisionId') != decision.get('decisionId')
                or decision.get('revision') != WORKSPACE.get('revision')):
            raise ValueError('Open the current evidence request before replying.')
        WORKSPACE['text'] += '\n\nAdditional evidence: ' + proof
        WORKSPACE.update(revision=WORKSPACE['revision'] + 1, published=None, ran=False, options=[],
                         enrolled=False, onHold=False, status='Evidence received for review')
    elif action == 'Creator revision submitted':
        decision = WORKSPACE.get('published') or {}
        revision = WORKSPACE.get('revision')
        receipt = payload['event']['details']
        if (receipt.get('authorized') is not True or receipt.get('decisionId') != decision.get('decisionId')
                or receipt.get('option') != (decision.get('option') or {}).get('name')):
            raise ValueError('Review and authorize the latest recommendation before submitting.')
        if (not WORKSPACE.get('enrolled') or WORKSPACE.get('onHold')
                or decision.get('revision') != revision or proposed.get('revision') != revision + 1):
            raise ValueError('The current case is unavailable for revision.')
        for key in ('revision', 'proposal', 'text', 'evidence', 'conflicts'):
            WORKSPACE[key] = proposed[key]
        WORKSPACE.update(ran=False, options=[], status='Revision submitted', enrolled=False)
    elif action in ('Creator enrolled', 'Creator declined support', 'Fallback activated',
                    'Scenario unavailable', 'Options exhausted · returned to employee review'):
        decision = WORKSPACE.get('published') or {}
        if (decision.get('decision') not in ('Accept', 'Request changes')
                or decision.get('revision') != WORKSPACE.get('revision') or WORKSPACE.get('onHold')):
            raise ValueError('This invitation is no longer available.')
        if action == 'Creator enrolled':
            WORKSPACE['enrolled'] = True
            if decision.get('supportRequired'):
                WORKSPACE['status'] = 'Accepted'
        elif action == 'Creator declined support':
            optional = decision['decision'] == 'Accept' and not decision.get('supportRequired')
            WORKSPACE.update(onHold=not optional, enrolled=False, status='Accepted' if optional else 'Support declined · employee follow-up')
        elif not WORKSPACE.get('enrolled') or decision['decision'] != 'Request changes':
            raise ValueError('The current case has no active change request.')
        elif action == 'Fallback activated' and decision.get('backup'):
            decision.update(option=decision['backup'], backup=None,
                            message='Fallback activated. Verify its assumptions before submitting a revision.')
        elif action == 'Options exhausted · returned to employee review' and not decision.get('backup'):
            WORKSPACE.update(onHold=True, enrolled=False, status='Held for employee follow-up')
    else:
        return
    event = {'action': action, 'actor': 'Campaign owner', 'caseId': WORKSPACE.get('caseId'),
             'revision': WORKSPACE.get('revision'), 'time': payload['event']['time'],
             'details': payload['event']['details']}
    WORKSPACE.setdefault('log', []).insert(0, event)

class Handler(SimpleHTTPRequestHandler):
    def send_json(self, data, status=200, cookie=None):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        if cookie is not None:
            self.send_header('Set-Cookie', cookie)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def session_data(self, role):
        if role == 'employee':
            state = {key: value for key, value in WORKSPACE.items() if key != '_version'}
        else:
            state = creator_view() if role == 'creator' else {}
        return {'role': role, 'state': state, 'version': WORKSPACE.get('_version', 0) if role else None}

    def current_version_matches(self):
        return self.headers.get('If-Match') == f'"{WORKSPACE.get("_version", 0)}"'

    def stale_workspace(self):
        return self.send_json({'error': 'This workspace has changed. Load the latest saved version.',
                               'code': 'workspace_changed'}, 409)

    def session(self):
        try:
            cookie = SimpleCookie(self.headers.get('Cookie', '')).get('campaign_session')
        except CookieError:
            return None, None
        token = cookie.value if cookie else None
        role, expires = SESSIONS.get(token, (None, 0))
        return token, role if expires > time.monotonic() else None

    def do_GET(self):
        if self.path == '/api/session':
            with LOCK:
                role = self.session()[1]
                return self.send_json(self.session_data(role))
        if self.path == '/history.json':
            if self.session()[1] != 'employee':
                return self.send_json({'error': 'Employee sign-in required.'}, 403)
            return self.send_json(json.loads((ROOT / 'history.json').read_text()))
        if self.path not in ('/', '/index.html', '/app.js', '/engine.js', '/style.css', '/live-reference.js', '/intelligence.js',
                             '/relay-one-proposal.pdf', '/analysis.R'):
            return self.send_json({'error': 'Page unavailable.'}, 404)
        return super().do_GET()

    def do_HEAD(self):
        if self.path not in ('/', '/index.html', '/app.js', '/engine.js', '/style.css', '/live-reference.js', '/intelligence.js',
                             '/relay-one-proposal.pdf', '/analysis.R'):
            return self.send_error(404)
        return super().do_HEAD()

    def do_POST(self):
        if self.headers.get('Origin') not in (None, f'http://127.0.0.1:{PORT}', f'http://localhost:{PORT}'):
            return self.send_json({'error': 'Open the prototype from its local address.'}, 403)
        length = int(self.headers.get('Content-Length', '0'))
        if not 0 < length <= 10_000_000:
            return self.send_json({'error': 'Upload a file under 10 MB.'}, 413)
        raw = self.rfile.read(length)
        token, role = self.session()
        if self.path in ('/api/login', '/api/logout', '/api/workspace'):
            try:
                data = json.loads(raw)
                with LOCK:
                    if self.path == '/api/logout':
                        SESSIONS.pop(token, None)
                        return self.send_json({}, cookie='campaign_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict')
                    if self.path == '/api/login':
                        if role:
                            return self.send_json({'error': 'Sign out before changing roles.'}, 409)
                        requested = data.get('role')
                        if requested not in ('creator', 'employee'):
                            raise ValueError('Choose a workspace.')
                        token = secrets.token_urlsafe(32)
                        SESSIONS[token] = (requested, time.monotonic() + SESSION_TTL)
                        return self.send_json(self.session_data(requested),
                                              cookie=f'campaign_session={token}; Path=/; Max-Age={SESSION_TTL}; HttpOnly; SameSite=Strict')
                    if data.get('role') != role:
                        return self.send_json({'error': 'Your session changed. Sign in again.'}, 403)
                    if role not in ('employee', 'creator'):
                        return self.send_json({'error': 'Sign in again to continue.'}, 401)
                    if not self.current_version_matches():
                        return self.stale_workspace()
                    previous = json.loads(json.dumps(WORKSPACE))
                    try:
                        if role == 'employee':
                            WORKSPACE.update(data['state'])
                        else:
                            save_creator(data)
                        WORKSPACE['_version'] = previous.get('_version', 0) + 1
                        persist_workspace()
                    except Exception:
                        WORKSPACE.clear()
                        WORKSPACE.update(previous)
                        raise
                    return self.send_json({'version': WORKSPACE['_version']})
            except OSError:
                return self.send_json({'error': 'Could not save this workspace. Check the folder permissions and try again.'}, 503)
            except (KeyError, ValueError, TypeError, AttributeError) as error:
                return self.send_json({'error': str(error)}, 400)
        if role not in ('creator', 'employee'):
            return self.send_json({'error': 'Sign in to continue.'}, 401)
        if self.path == '/api/intelligence':
            try:
                data = json.loads(raw)
                with LOCK:
                    if not self.current_version_matches():
                        return self.stale_workspace()
                    case_id = data['id']
                    primary = case_id == WORKSPACE.get('caseId')
                    record = WORKSPACE if primary else WORKSPACE.get('archive', {}).get(case_id)
                    creator = role == 'creator'
                    kinds = ('Creator alternative','Creator accepted guidance','Creator declined guidance') if creator else ('Employee guidance',)
                    if not record or creator and (not primary or not record.get('enrolled')):
                        return self.send_json({'error':'This workspace is unavailable.'}, 403)
                    message = data['message'].strip()
                    if data['kind'] not in kinds or not 0 < len(message) <= 1200:
                        raise ValueError('Choose a response and include your reason.')
                    reply_to = data.get('replyTo')
                    details = {'message': message}
                    if reply_to:
                        guidance = next((item for item in WORKSPACE.get('log', [])
                                         if item.get('id') == reply_to and item.get('caseId') == case_id
                                         and item.get('action') == 'Employee guidance'), None)
                        if not creator or not guidance:
                            return self.send_json({'error': 'Choose guidance from this campaign.'}, 400)
                        details['replyTo'] = reply_to
                    elif creator and data['kind'] != 'Creator alternative':
                        return self.send_json({'error': 'Choose the recommendation you are responding to.'}, 400)
                    event = dict(id=str(uuid.uuid4()), caseId=case_id, revision=record['revision'], actor='Campaign owner' if creator else 'Proposal reviewer',
                                 time=time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), action=data['kind'], details=details)
                    log = WORKSPACE.setdefault('log', [])
                    version = WORKSPACE.get('_version', 0)
                    log.insert(0,event)
                    WORKSPACE['_version'] = version + 1
                    try:
                        persist_workspace()
                    except OSError:
                        log.pop(0)
                        WORKSPACE['_version'] = version
                        return self.send_json({'error':'System failure saving guidance.'},503)
                    return self.send_json({'event':event, 'version': WORKSPACE['_version']})
            except (ValueError, KeyError, TypeError, AttributeError):
                return self.send_json({'error':'Invalid guidance.'},400)
        if self.path == '/api/funding-model':
            try:
                inputs = json.loads(raw)
                month = int(inputs['month'])
                category = inputs['category']
            except (TypeError, KeyError, ValueError):
                return self.send_json({'error': 'Choose a category and launch month.'}, 400)
            model = json.loads((ROOT / 'history.json').read_text())
            grid = [row for row in model['grid'] if row['month'] == month
                    and row['main_category'] == category]
            return self.send_json({'winner': model['winner'], 'grid': grid})
        if self.path == '/api/pdf':
            if not raw.startswith(b'%PDF-'):
                return self.send_json({'error':'Choose a PDF file or paste the proposal text.'}, 400)
            try:
                with tempfile.NamedTemporaryFile(suffix='.pdf') as pdf:
                    pdf.write(raw)
                    pdf.flush()
                    result = subprocess.run(
                        ['swift', str(ROOT / 'pdf-text.swift'), pdf.name],
                        capture_output=True, text=True, timeout=45, check=True,
                        env={**os.environ,'CLANG_MODULE_CACHE_PATH':tempfile.gettempdir()+'/prototype-swift-cache'})
                extracted = result.stdout.strip()
                if not extracted:
                    return self.send_json({'error':'This PDF has no selectable text. Use a text-based PDF or paste the proposal.'}, 422)
                return self.send_json({'text':extracted[:80000]})
            except (subprocess.SubprocessError, OSError):
                return self.send_json({'error':'PDFKit could not read this file. Use an unlocked PDF of up to 60 pages.'}, 422)
        if self.path == '/api/interpret':
            try:
                data = json.loads(raw)
                request = Request(OLLAMA+'/api/generate', data=json.dumps({
                    'model':'qwen3.5:4b', 'stream':False, 'think':False, 'format':'json',
                    'prompt':data['prompt'][:16000], 'options':{'temperature':0,'num_predict':640}
                }).encode(), headers={'Content-Type':'application/json'})
                with urlopen(request,timeout=75) as response:
                    return self.send_json({'result': json.loads(json.load(response)['response'])})
            except (OSError, ValueError, KeyError, TypeError):
                return self.send_json({'error':'Local language model unavailable.'}, 503)
        return self.send_json({'error':'Unknown action.'}, 404)

if __name__ == '__main__':
    print(f'Prototype 1 running at http://127.0.0.1:{PORT}', flush=True)
    ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(Handler,directory=str(ROOT))).serve_forever()
