"""启动六级词航：只监听本机，不依赖互联网或第三方库。"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, webbrowser, threading
os.chdir(Path(__file__).resolve().parent)
for port in range(8000, 8011):
    try:
        server=ThreadingHTTPServer(("127.0.0.1",port), SimpleHTTPRequestHandler)
        break
    except OSError:
        continue
else:
    raise SystemExit("8000-8010 端口均被占用")
url=f"http://127.0.0.1:{port}/"
print(f"六级词航已启动：{url}\n请保持本窗口开启，Ctrl+C 退出。")
threading.Timer(.5,lambda:webbrowser.open(url)).start()
try: server.serve_forever()
except KeyboardInterrupt: server.server_close()
