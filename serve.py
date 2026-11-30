#!/usr/bin/env python3
"""No-cache static dev server for the portfolio."""
import mimetypes
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("image/svg+xml", ".svg")


class ReusableHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True


class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()


host = os.environ.get("HOST", "0.0.0.0")
port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("PORT", "8767"))
httpd = ReusableHTTPServer((host, port), NoCache)
print(f"http://{host}:{port}/  (editor: http://{host}:{port}/site/)", flush=True)
try:
    httpd.serve_forever()
except KeyboardInterrupt:
    pass
