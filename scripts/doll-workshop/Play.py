"""Serve the workshop beside this launcher using the browser's saved-board address."""
import argparse
import errno
import hashlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import socket
import sys
import webbrowser


class WorkshopServer(ThreadingHTTPServer):
    # Windows can give a second server the same port when SO_REUSEADDR is set.
    allow_reuse_address = os.name != "nt"
    allow_reuse_port = False

    def server_bind(self):
        if os.name == "nt":
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def main():
    parser = argparse.ArgumentParser(description="Open this copy of Paper Couture.")
    parser.add_argument("--wifi", action="store_true", help="also serve this workshop to devices on your local network")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent / "workshop"
    index = root / "index.html"
    if not index.is_file():
        sys.exit("Extract the whole Paper Couture ZIP before starting Play.py.")
    build = hashlib.sha256(index.read_bytes()).hexdigest()[:10]
    host, port = ("0.0.0.0" if args.wifi else "127.0.0.1"), 8734
    address = f"http://127.0.0.1:{port}/?build={build}"
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    while True:
        try:
            server = WorkshopServer((host, port), handler)
            break
        except OSError as error:
            if error.errno != errno.EADDRINUSE and getattr(error, "winerror", None) not in (10013, 10048):
                raise
            print(f"Paper Couture needs port {port} to open your saved board.\n"
                  "Close the earlier Play.py window, or press Ctrl+C in that window.\n"
                  "If another program is using this port, close it first.", flush=True)
            if not sys.stdin or not sys.stdin.isatty():
                sys.exit("Run this Play.py again when the port is free.")
            input("Then press Enter here to open this copy. ")

    with server:
        print(f"Serving Paper Couture from {root}\n{address}\n"
              "Keep this window open while playing. Press Ctrl+C here to stop.", flush=True)
        if args.wifi:
            print("Wi-Fi play is on: devices on your local network can open this workshop.\n"
                  "On your iPad, use the same Wi-Fi and open http://<computer-IP>:8734/\n"
                  "Find the computer's IPv4 address in its Wi-Fi/network settings.\n"
                  "Allow Python through the firewall on your private network if asked.\n"
                  "The iPad keeps its own saved board. Ctrl+C stops Wi-Fi sharing.", flush=True)
            try:
                addresses = sorted({info[4][0] for info in socket.getaddrinfo(socket.gethostname(), port, socket.AF_INET, socket.SOCK_STREAM)
                                    if not info[4][0].startswith("127.") and info[4][0] != "0.0.0.0"})
                for ip in addresses:
                    print(f"Possible local address: http://{ip}:{port}/?build={build}", flush=True)
            except socket.gaierror:
                pass
        webbrowser.open(address)
        server.serve_forever()


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        pass
