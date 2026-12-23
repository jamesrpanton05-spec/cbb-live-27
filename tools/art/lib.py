"""Shared helpers: serve game/ and open it in headless Chrome with a camera hook in three.js."""
import base64, functools, http.server, io, os, threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT / 'game'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def copyfile(self, src, dst):
        try: super().copyfile(src, dst)
        except (BrokenPipeError, ConnectionResetError): pass

def serve(directory=GAME):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(directory)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_port}/'

ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-background-networking']

def browser(p):
    exe = os.environ.get('CHROME') or next((x for x in ('/usr/bin/google-chrome', '/usr/bin/chromium') if os.path.exists(x)), None)
    return p.chromium.launch(executable_path=exe, args=ARGS)

HOOK = 'audience(camera,dt);reflect();composite()'
def hooked(page):
    """Let the page place the camera just before each frame is drawn."""
    src = (GAME / 'three.js').read_text()
    assert HOOK in src
    page.route('**/three.js', lambda r: r.fulfill(content_type='text/javascript',
        body=src.replace(HOOK, 'window.__cam?.(camera,scene,T,{ring,ring2,suspended,g,ball});' + HOOK)))

def image(data_url):
    return Image.open(io.BytesIO(base64.b64decode(data_url.split(',')[1])))
