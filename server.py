#%%
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8000

# Always serve the folder this file is in, wherever it is launched from
handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parent)

# 127.0.0.1: only this computer can reach the site
with ThreadingHTTPServer(("127.0.0.1", PORT), handler) as server:
    url = f"http://localhost:{PORT}"
    print(f"Weapon finder running at {url} (Ctrl+C to stop)")
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
