"""Servidor local do Pulse.

Serve a página e guarda os dados em dados/varal.json (com backup diário em dados/backups/).
Só usa a biblioteca padrão do Python.

Uso:
    python server.py            -> só neste computador (http://localhost:8765)
    python server.py --rede     -> libera pra outras pessoas da rede abrirem pelo IP
    python server.py --porta 9000 --sem-navegador
"""
import argparse
import json
import os
import shutil
import socket
import sys
import threading
import time
import webbrowser
from datetime import date
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE, "dados")
DATA_FILE = os.path.join(DATA_DIR, "varal.json")
BACKUP_DIR = os.path.join(DATA_DIR, "backups")
KEEP_BACKUPS = 60
MAX_BODY = 30 * 1024 * 1024

# Só esses arquivos são servidos (nada de dados/, .venv, server.py...)
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css"}  # fixo: o registro do Windows às vezes erra

STATIC = {
    "/": "index.html",
    "/index.html": "index.html",
    "/app.js": "app.js",
    "/styles.css": "styles.css",
    "/config.js": "config.js",
}

lock = threading.Lock()
state = {"rev": 0, "data": None}


def load_state():
    if not os.path.exists(DATA_FILE):
        return
    try:
        with open(DATA_FILE, encoding="utf-8") as f:
            saved = json.load(f)
        state["rev"] = int(saved.get("rev", 0))
        state["data"] = saved.get("data")
    except Exception as e:  # arquivo corrompido: não perde nada, só avisa
        broken = DATA_FILE + f".quebrado-{int(time.time())}"
        shutil.copy2(DATA_FILE, broken)
        print(f"!! Não consegui ler {DATA_FILE} ({e}). Cópia guardada em {broken}")


def backup_today():
    if not os.path.exists(DATA_FILE):
        return
    os.makedirs(BACKUP_DIR, exist_ok=True)
    target = os.path.join(BACKUP_DIR, f"varal-{date.today().isoformat()}.json")
    if not os.path.exists(target):
        shutil.copy2(DATA_FILE, target)
        backups = sorted(f for f in os.listdir(BACKUP_DIR) if f.startswith("varal-") and f.endswith(".json"))
        for old in backups[:-KEEP_BACKUPS]:
            try:
                os.remove(os.path.join(BACKUP_DIR, old))
            except OSError:
                pass


def write_state():
    os.makedirs(DATA_DIR, exist_ok=True)
    backup_today()
    tmp = DATA_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump({"rev": state["rev"], "data": state["data"]}, f, ensure_ascii=False, indent=1)
    os.replace(tmp, DATA_FILE)


class Handler(BaseHTTPRequestHandler):
    server_version = "Pulse/1.0"

    def log_message(self, fmt, *args):  # silencioso, a não ser erros
        pass

    def send_json(self, obj, status=HTTPStatus.OK):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/rev":
            return self.send_json({"rev": state["rev"]})
        if path == "/api/state":
            with lock:
                return self.send_json({"rev": state["rev"], "data": state["data"]})
        name = STATIC.get(path)
        if not name:
            return self.send_error(HTTPStatus.NOT_FOUND)
        file = os.path.join(BASE, name)
        try:
            with open(file, "rb") as f:
                body = f.read()
        except OSError:
            return self.send_error(HTTPStatus.NOT_FOUND)
        ctype = TYPES.get(os.path.splitext(file)[1], "application/octet-stream") + "; charset=utf-8"
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def do_PUT(self):
        if urlparse(self.path).path != "/api/state":
            return self.send_error(HTTPStatus.NOT_FOUND)
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY:
            return self.send_error(HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            data = payload["data"]
            if not isinstance(data, dict) or not isinstance(data.get("stickers"), list):
                raise ValueError("formato inválido")
        except Exception as e:
            return self.send_json({"erro": str(e)}, HTTPStatus.BAD_REQUEST)
        with lock:
            state["rev"] += 1
            state["data"] = data
            try:
                write_state()
            except OSError as e:
                return self.send_json({"erro": f"não consegui gravar: {e}"}, HTTPStatus.INTERNAL_SERVER_ERROR)
            return self.send_json({"rev": state["rev"]})


def lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return None


def main():
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    ap = argparse.ArgumentParser(description="Servidor do Pulse")
    ap.add_argument("--porta", type=int, default=8765)
    ap.add_argument("--rede", action="store_true", help="aceita acesso de outros computadores da rede")
    ap.add_argument("--sem-navegador", action="store_true", help="não abre o navegador sozinho")
    args = ap.parse_args()

    load_state()
    host = "0.0.0.0" if args.rede else "127.0.0.1"
    httpd = None
    for port in range(args.porta, args.porta + 20):
        try:
            httpd = ThreadingHTTPServer((host, port), Handler)
            break
        except OSError:
            continue
    if not httpd:
        print("!! Nenhuma porta livre encontrada.")
        sys.exit(1)

    url = f"http://localhost:{port}"
    print()
    print("  Pulse rodando!")
    print(f"      Neste computador:  {url}")
    if args.rede:
        ip = lan_ip()
        if ip:
            print(f"      Pela rede:         http://{ip}:{port}")
    print(f"      Dados em:          {DATA_FILE}")
    print()
    print("  Deixe esta janela aberta. Pra parar: feche a janela ou aperte Ctrl+C.")
    print()

    if not args.sem_navegador:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  Servidor encerrado.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
