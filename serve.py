#!/usr/bin/env python3
"""Serve this standalone lesson with byte-range support for video seeking."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import os

ROOT = Path(__file__).resolve().parent


class PlayerHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        self._range_length = None
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            self._range_length = None
            return super().send_head()
        try:
            file_handle = open(path, "rb")
        except OSError:
            self._range_length = None
            return super().send_head()

        stat = os.fstat(file_handle.fileno())
        size = stat.st_size
        content_type = self.guess_type(path)
        range_header = self.headers.get("Range")
        start, end = 0, size - 1
        status = 200

        if range_header:
            try:
                unit, value = range_header.split("=", 1)
                if unit.strip().lower() != "bytes" or "," in value:
                    raise ValueError("unsupported range")
                first, last = value.split("-", 1)
                if first == "":
                    suffix_length = int(last)
                    if suffix_length <= 0:
                        raise ValueError("invalid suffix range")
                    start = max(size - suffix_length, 0)
                else:
                    start = int(first)
                end = int(last) if last else size - 1
                if size == 0 or start < 0 or start >= size or end < start:
                    raise ValueError("range outside file")
                end = min(end, size - 1)
                status = 206
            except (ValueError, TypeError):
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                file_handle.close()
                return None

        length = max(0, end - start + 1)
        self._range_length = length if status == 206 else None
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
        self.send_header("Accept-Ranges", "bytes")
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        file_handle.seek(start)
        return file_handle

    def copyfile(self, source, outputfile):
        if self._range_length is None:
            return super().copyfile(source, outputfile)
        remaining = self._range_length
        while remaining:
            block = source.read(min(64 * 1024, remaining))
            if not block:
                break
            outputfile.write(block)
            remaining -= len(block)


def main():
    parser = argparse.ArgumentParser(description="Serve the local instructional-design player.")
    parser.add_argument("--host", default="127.0.0.1", help="interface to bind (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8000, help="port to bind (default: 8000)")
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), PlayerHandler)
    print(f"Serving {ROOT} at http://{args.host}:{args.port} (Ctrl+C to stop)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
