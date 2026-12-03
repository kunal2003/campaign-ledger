import functools
import json
import os
from pathlib import Path
import subprocess
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
OLLAMA = 'http://127.0.0.1:11434'
PORT = int(os.environ.get('PROTOTYPE_PORT', '8765'))

class Handler(SimpleHTTPRequestHandler):
    def send_json(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.headers.get('Origin') not in (None, f'http://127.0.0.1:{PORT}', f'http://localhost:{PORT}'):
            return self.send_json({'error': 'Open the prototype from its local address.'}, 403)
        length = int(self.headers.get('Content-Length', '0'))
        if not 0 < length <= 10_000_000:
            return self.send_json({'error': 'Upload a file under 10 MB.'}, 413)
        raw = self.rfile.read(length)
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
