#!/bin/bash
# Runs on the rented machine: a token-protected file drop on port 9100, then ffmpeg, Node 22 and Chromium, then each uploaded job once.
mkdir -p /workspace/in && cd /workspace
cat > /srv.py <<'PY'
import os, json, hashlib, http.server, socketserver, urllib.parse
TOK, ROOT = os.environ['UPHASH'], '/workspace'
class H(http.server.BaseHTTPRequestHandler):
    def ok(self):
        if hashlib.sha256((self.headers.get('X-Token') or '').encode()).hexdigest() == TOK: return True
        self.send_response(403); self.end_headers(); return False
    def fp(self, pre):
        p = os.path.normpath('/' + urllib.parse.unquote(self.path[len(pre):].split('?')[0])).lstrip('/')
        return os.path.join(ROOT, p)
    def do_PUT(self):
        if not self.ok(): return
        f = self.fp('/up/'); os.makedirs(os.path.dirname(f), exist_ok=True); left = n = int(self.headers['Content-Length'])
        with open(f + '.part', 'wb') as o:
            while left > 0:
                b = self.rfile.read(min(1 << 20, left))
                if not b: break
                o.write(b); left -= len(b)
        if left: self.send_response(400); self.end_headers(); return
        os.replace(f + '.part', f); self.send_response(200); self.end_headers(); self.wfile.write(str(n).encode())
    def do_GET(self):
        if not self.ok(): return
        if self.path.startswith('/ls/'):
            d = self.fp('/ls/'); b = json.dumps({x: os.path.getsize(os.path.join(d, x)) for x in sorted(os.listdir(d))} if os.path.isdir(d) else {}).encode()
            self.send_response(200); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b); return
        f = self.fp('/dl/')
        if not os.path.isfile(f): self.send_response(404); self.end_headers(); return
        self.send_response(200); self.send_header('Content-Length', str(os.path.getsize(f))); self.end_headers()
        with open(f, 'rb') as i:
            while (b := i.read(1 << 20)): self.wfile.write(b)
    def log_message(self, *a): pass
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
S(('0.0.0.0', 9100), H).serve_forever()
PY
python3 /srv.py &
export DEBIAN_FRONTEND=noninteractive
again() { for i in 1 2 3; do "$@" >> setup.log 2>&1 && return; sleep 10; done; echo "SETUP FAILED: $*" >> setup.log; }
again apt-get update -qq; again apt-get install -y -qq ffmpeg curl ca-certificates libegl1 libgl1 libvulkan1 vulkan-tools
again bash -c 'curl -fsSL https://deb.nodesource.com/setup_22.x | bash -'; again apt-get install -y -qq nodejs
mkdir -p pw && cd pw && echo '{"name":"pw","private":true}' > package.json; again npm i playwright; again npx playwright install --with-deps chromium; cd ..
touch ready
while true; do for j in in/job-*.sh; do [ -f "$j" ] && [ ! -f "$j.done" ] && { bash "$j" > "$j.log" 2>&1; touch "$j.done"; }; done; sleep 2; done
