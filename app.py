import os
import re
from functools import wraps

from flask import (
    Flask,
    Response,
    jsonify,
    render_template,
    request,
    send_from_directory,
    url_for,
    abort,
)
from werkzeug.utils import safe_join

import config
import content

app = Flask(__name__)
app.json.sort_keys = False

BASE_COMIC = os.path.join(app.root_path, "commic")
STATIC_COMICS_DIR = os.path.join(app.root_path, "static", "comics")
TEMPLATES_DIR = os.path.join(app.root_path, "templates")

CATCHALL_DENYLIST = {
    "base", "partials", "sections", "pages",
}

PAGE_RE = re.compile(r"^[A-Za-z0-9_-]+$")

IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".avif", ".webp")


@app.context_processor
def inject_globals():
    return {
        "vltn_public": config.public_config(),
        "APP_VERSION": config.APP_VERSION,
        "TOKEN": content.tokenomics.TOKEN,
        "DISTRIBUTION": content.tokenomics.DISTRIBUTION,
        "STATS": content.tokenomics.STATS,
        "PHASES": content.roadmap.PHASES,
        "HERO": content.lore.HERO,
        "ORIGIN": content.lore.ORIGIN,
        "MISSION": content.lore.MISSION,
        "PHYSICAL": content.lore.PHYSICAL,
        "POWERS": content.lore.POWERS,
        "ULTIMATE": content.lore.ULTIMATE,
        "ASCENSION": content.lore.ASCENSION,
        "VILLAINS": content.lore.VILLAINS,
        "SLOGAN": content.lore.SLOGAN,
        "SOCIAL_LINKS": content.socials.LINKS,
        "LISTING_TARGETS": content.socials.LISTING_TARGETS,
        "CONTACT_EMAIL": content.socials.CONTACT_EMAIL,
        "FAQS": content.faq.FAQS,
    }


def _natural_key(name: str):
    parts = re.split(r"(\d+)", name)
    return [int(p) if p.isdigit() else p.lower() for p in parts]


def _scan_static_comics():
    if not os.path.isdir(STATIC_COMICS_DIR):
        return {}

    folders = sorted(os.listdir(STATIC_COMICS_DIR))
    folders.sort(key=lambda f: (0 if "trailer" in f.lower() else 1, f))

    catalog = {}
    for comic_folder in folders:
        comic_path = os.path.join(STATIC_COMICS_DIR, comic_folder)
        if not os.path.isdir(comic_path):
            continue

        seasons = sorted([
            s for s in os.listdir(comic_path)
            if os.path.isdir(os.path.join(comic_path, s))
        ])
        if not seasons:
            continue

        for season in seasons:
            season_path = os.path.join(comic_path, season)
            files = [
                f for f in os.listdir(season_path)
                if f.lower().endswith(IMAGE_EXTS)
            ]

            cover_file = None
            page_files = []
            for f in files:
                if os.path.splitext(f)[0].lower() == "principal":
                    cover_file = f
                else:
                    page_files.append(f)

            page_files.sort(key=_natural_key)

            cover_url = url_for(
                "static",
                filename=f"comics/{comic_folder}/{season}/{cover_file}",
            ) if cover_file else (
                url_for(
                    "static",
                    filename=f"comics/{comic_folder}/{season}/{page_files[0]}",
                ) if page_files else None
            )

            images = [
                url_for(
                    "static",
                    filename=f"comics/{comic_folder}/{season}/{f}",
                )
                for f in page_files
            ]

            comic_id = f"{comic_folder}-{season}" if len(seasons) > 1 else comic_folder

            catalog[comic_id] = {
                "cover": cover_url,
                "folder": comic_folder,
                "season": season,
                "count": len(images),
                "wallet_address": config.MERCHANT_WALLET,
                "comic_name": comic_folder.replace("-", " ").title(),
                "images": images,
            }

    return catalog


@app.route("/comics/<path:filepath>")
def serve_comics(filepath):
    full_path = safe_join(BASE_COMIC, filepath)
    if not full_path or not os.path.isfile(full_path):
        abort(404)
    return send_from_directory(BASE_COMIC, filepath)


@app.route("/")
def home():
    return render_template("pages/landing.html")


@app.route("/get_images")
def get_images():
    images_list = []
    if os.path.isdir(BASE_COMIC):
        for root, _dirs, files in os.walk(BASE_COMIC):
            for file in files:
                if file.lower().endswith(IMAGE_EXTS):
                    rel_path = os.path.relpath(
                        os.path.join(root, file), BASE_COMIC
                    ).replace("\\", "/")
                    images_list.append(f"/comics/{rel_path}")
    return jsonify(images_list)


@app.route("/list-comics")
def list_comics():
    catalog = _scan_static_comics()
    return jsonify({"success": True, "comics": catalog})


@app.route("/api/config")
def api_config():
    return jsonify(config.public_config())


@app.route("/api/health")
def api_health():
    return jsonify({"status": "ok"})


def _check_admin_auth(auth):
    if not auth:
        return False
    if not config.ADMIN_PASS:
        return False
    return auth.username == config.ADMIN_USER and auth.password == config.ADMIN_PASS


def admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        auth = request.authorization
        if not _check_admin_auth(auth):
            return Response(
                "Authentication required",
                401,
                {"WWW-Authenticate": 'Basic realm="Velatron Admin"'},
            )
        return view(*args, **kwargs)
    return wrapped


@app.route("/admin")
@admin_required
def admin_page():
    return render_template("admin.html")


@app.route("/comic")
def comic_page():
    return render_template("comic.html")


@app.route("/whitepaper")
def whitepaper_page():
    return render_template("pages/whitepaper.html")


@app.route("/lore")
def lore_page():
    return render_template("pages/lore_full.html")


@app.route("/legal")
def legal_page():
    return render_template("pages/legal_disclaimer.html")


@app.route("/404")
def not_found_page():
    return render_template("pages/404.html"), 404


@app.errorhandler(404)
def handle_404(e):
    return render_template("pages/404.html"), 404


@app.route("/music/")
def music():
    return render_template("music/index.html")


@app.route("/music/music/<path:filename>")
def serve_music(filename):
    base_path = os.path.join(app.root_path, "templates", "music", "music")
    return send_from_directory(base_path, filename)


@app.route("/music/img/<path:filename>")
def serve_musicimage(filename):
    base_path = os.path.join(app.root_path, "templates", "music", "img")
    return send_from_directory(base_path, filename)


@app.route("/game/")
def game():
    return render_template("game/index.html")


@app.route("/game/img/<path:filename>")
def serve_gameimage(filename):
    base_path = os.path.join(app.root_path, "templates", "game", "img")
    return send_from_directory(base_path, filename)


@app.route("/game/velatronOsos/<path:filename>")
def serve_velatron_osos(filename):
    base_path = os.path.join(app.root_path, "templates", "game", "velatronOsos")
    return send_from_directory(base_path, filename)


@app.route("/game/velatronGolpes/<path:filename>")
def serve_velatron_golpes(filename):
    base_path = os.path.join(app.root_path, "templates", "game", "velatronGolpes")
    return send_from_directory(base_path, filename)


@app.route("/game/velatronGolpes")
def gameGolpes():
    return render_template("game/velatronGolpes/index.html")


@app.route("/<page>")
def load_template(page):
    safe_page = page.replace("/", "").replace("\\", "")
    if safe_page.endswith(".html"):
        safe_page = safe_page[:-5]

    if not safe_page or safe_page.startswith("_"):
        abort(404)
    if safe_page.lower() in CATCHALL_DENYLIST:
        abort(404)
    if not PAGE_RE.match(safe_page):
        abort(404)

    file_path = os.path.join(TEMPLATES_DIR, safe_page + ".html")
    if os.path.exists(file_path):
        return render_template(safe_page + ".html")
    abort(404)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5001"))
    app.run(host="127.0.0.1", port=port, debug=config.FLASK_DEBUG)
