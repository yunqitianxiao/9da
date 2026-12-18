"""Production WSGI entrypoint for Jiuda with socket/TLS timeouts (cheroot)."""
import os
from pathlib import Path
from threading import Thread

from app import DATA, WEBHOOK, app, worker


def main():
    if WEBHOOK:
        Thread(target=worker, daemon=True).start()

    host = os.environ.get("JIUDA_HOST", "0.0.0.0")
    port = int(os.environ.get("JIUDA_PORT", "8765"))
    cert, key = DATA / "cert.pem", DATA / "key.pem"
    use_ssl = cert.is_file() and key.is_file() and os.environ.get("JIUDA_HTTP") != "1"

    try:
        from cheroot.wsgi import Server as WSGIServer
        from cheroot.ssl.builtin import BuiltinSSLAdapter
    except ImportError:
        ssl_ctx = (str(cert), str(key)) if use_ssl else None
        app.run(host=host, port=port, threaded=True, ssl_context=ssl_ctx)
        return

    server = WSGIServer(
        bind_addr=(host, port),
        wsgi_app=app,
        numthreads=32,
        request_queue_size=128,
        timeout=10,
        shutdown_timeout=5,
        accepted_queue_size=128,
        accepted_queue_timeout=10,
    )
    if use_ssl:
        server.ssl_adapter = BuiltinSSLAdapter(str(cert), str(key))

    proto = "https" if use_ssl else "http"
    print(f"Jiuda Cheroot WSGI listening on {proto}://{host}:{port}", flush=True)
    try:
        server.start()
    except KeyboardInterrupt:
        server.stop()


if __name__ == "__main__":
    main()
