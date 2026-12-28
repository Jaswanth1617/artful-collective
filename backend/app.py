import importlib.machinery
import importlib.util
from pathlib import Path
import sys

# Support running directly from inside backend/ (e.g., Vercel Root Directory = "backend")
_PKG_DIR = Path(__file__).resolve().parent
if "backend" not in sys.modules and importlib.util.find_spec("backend") is None:
    _pkg = importlib.util.module_from_spec(
        importlib.machinery.ModuleSpec("backend", None, is_package=True)
    )
    _pkg.__path__ = [str(_PKG_DIR)]
    sys.modules["backend"] = _pkg

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from backend.config import Config
from backend.routes.public import public_bp
from backend.routes.auth import auth_bp
from backend.routes.dashboard import dashboard_bp
from backend.routes.participants import participants_bp
from backend.routes.events import events_bp
from backend.routes.images import images_bp
from backend.routes.enquiries import enquiries_bp
from backend.routes.accounts import accounts_bp
from backend.routes.logs import logs_bp

DIST_DIR = _PKG_DIR.parent / "dist"


def create_app() -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config["SECRET_KEY"] = Config.FLASK_SECRET_KEY
    app.config["MAX_CONTENT_LENGTH"] = Config.MAX_IMAGE_BYTES + (2 * 1024 * 1024)

    allowed_origins = list(Config.CORS_ORIGINS)
    if Config.ALLOW_VERCEL_PREVIEWS:
        allowed_origins.append(r"^https://.*\.vercel\.app$")

    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    app.register_blueprint(public_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(participants_bp)
    app.register_blueprint(events_bp)
    app.register_blueprint(images_bp)
    app.register_blueprint(enquiries_bp)
    app.register_blueprint(accounts_bp)
    app.register_blueprint(logs_bp)

    @app.errorhandler(413)
    def handle_too_large(_err):
        return jsonify({"error": "Uploaded file exceeds maximum allowed size (10 MB)."}), 413

    @app.errorhandler(HTTPException)
    def handle_http_exception(err):
        return jsonify({"error": err.description or err.name}), err.code

    @app.errorhandler(Exception)
    def handle_unexpected_error(err):
        app.logger.exception("Unhandled backend exception: %s", err)
        return jsonify({"error": "Internal server error."}), 500

    # Serve built Vite SPA in combined local/production mode when dist/ exists;
    # otherwise expose a clean JSON root response for standalone backend deployments.
    if DIST_DIR.exists():

        @app.get("/", defaults={"path": ""})
        @app.get("/<path:path>")
        def serve_spa(path: str):
            if path.startswith("api/"):
                return jsonify({"error": "API endpoint not found."}), 404
            target = DIST_DIR / path
            if path and target.is_file():
                return send_from_directory(DIST_DIR, path)
            return send_from_directory(DIST_DIR, "index.html")
    else:

        @app.get("/")
        def backend_root():
            return jsonify({"service": "ARTful Collective API", "status": "ok"})

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.FLASK_PORT, debug=False, threaded=True)
