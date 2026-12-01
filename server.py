from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse
import json, base64, urllib.request, urllib.error, mimetypes, uuid, time

ROOT = Path(__file__).resolve().parent.parent
ADMIN = ROOT / "admin"
CONFIG_PATH = ADMIN / "local_config.json"
DEFAULT_CONFIG = {"owner": "SiYulKim1605", "repo": "CardVault", "branch": "main", "token": ""}
PORT = 8765

def load_config():
    if CONFIG_PATH.exists():
        cfg = DEFAULT_CONFIG | json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    else:
        cfg = DEFAULT_CONFIG.copy()
    return cfg

def save_config(cfg):
    CONFIG_PATH.write_text(json.dumps(cfg, indent=2), encoding="utf-8")

def gh_request(method, path, payload=None):
    cfg = load_config()
    if not cfg.get("token"):
        raise RuntimeError("먼저 GitHub 토큰을 저장하세요.")
    url = f"https://api.github.com/repos/{cfg['owner']}/{cfg['repo']}/contents/{path.lstrip('/')}"
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": "Bearer " + cfg["token"],
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "CardVault-Local-Admin"
    })
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            raw = response.read()
            return json.loads(raw.decode()) if raw else {}
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")
        raise RuntimeError(f"GitHub API 오류 ({e.code}): {detail[:500]}")

def get_file(path):
    return gh_request("GET", path)

def get_json(path):
    try:
        item = get_file(path)
        return json.loads(base64.b64decode(item["content"]).decode("utf-8")), item.get("sha")
    except RuntimeError as e:
        if "404" in str(e):
            return [], None
        raise

def put_file(path, content, message, sha=None):
    cfg = load_config()
    raw = content if isinstance(content, bytes) else content.encode("utf-8")
    payload = {
        "message": message,
        "content": base64.b64encode(raw).decode(),
        "branch": cfg["branch"]
    }
    if sha:
        payload["sha"] = sha
    return gh_request("PUT", path, payload)

def save_json(path, value, message):
    try:
        _, sha = get_json(path)
    except Exception:
        sha = None
    put_file(path, json.dumps(value, ensure_ascii=False, indent=2) + "\n", message, sha)

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ADMIN), **kwargs)

    def send_json(self, code, obj):
        raw = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def body(self):
        n = int(self.headers.get("Content-Length", "0"))
        return json.loads(self.rfile.read(n).decode()) if n else {}

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/status":
            cfg = load_config()
            self.send_json(200, {"configured": bool(cfg.get("token")), "owner": cfg["owner"], "repo": cfg["repo"]})
            return
        if path == "/api/data":
            try:
                events, _ = get_json("data/events.json")
                cards, _ = get_json("data/cards.json")
                self.send_json(200, {"events": events, "cards": cards})
            except Exception as e:
                self.send_json(400, {"error": str(e)})
            return
        if path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        data = self.body()
        if path == "/api/config":
            cfg = load_config()
            cfg.update({
                "owner": str(data.get("owner", cfg["owner"])).strip(),
                "repo": str(data.get("repo", cfg["repo"])).strip(),
                "branch": str(data.get("branch", "main")).strip(),
                "token": str(data.get("token", "")).strip()
            })
            if not cfg["owner"] or not cfg["repo"] or not cfg["token"]:
                self.send_json(400, {"error": "Owner, 저장소, 토큰을 모두 입력하세요."}); return
            save_config(cfg)
            self.send_json(200, {"ok": True}); return
        if path == "/api/save":
            try:
                kind = data.get("kind")
                if kind not in ("events", "cards"):
                    raise ValueError("잘못된 데이터 종류입니다.")
                items = data.get("items")
                if not isinstance(items, list):
                    raise ValueError("데이터 형식이 올바르지 않습니다.")
                save_json(f"data/{kind}.json", items, f"Update {kind}.json via CardVault Admin")
                self.send_json(200, {"ok": True})
            except Exception as e:
                self.send_json(400, {"error": str(e)})
            return
        if path == "/api/upload":
            try:
                name = Path(str(data.get("name", "image.png"))).name
                raw = str(data.get("data", ""))
                if "," not in raw or not raw.startswith("data:image/"):
                    raise ValueError("이미지 데이터가 올바르지 않습니다.")
                header, encoded = raw.split(",", 1)
                mime = header[5:].split(";")[0]
                ext = mimetypes.guess_extension(mime) or ".img"
                filename = f"{uuid.uuid4().hex}{ext}"
                put_file(f"uploads/{filename}", base64.b64decode(encoded), f"Add card image {filename}")
                self.send_json(200, {"url": f"https://raw.githubusercontent.com/{load_config()['owner']}/{load_config()['repo']}/{load_config()['branch']}/uploads/{filename}"})
            except Exception as e:
                self.send_json(400, {"error": str(e)})
            return
        self.send_json(404, {"error": "Not found"})

    def log_message(self, fmt, *args):
        print("[CardVault Admin]", fmt % args)

if __name__ == "__main__":
    print("CardVault Admin: http://localhost:8765")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
