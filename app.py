from flask import Flask, render_template, send_from_directory, url_for, jsonify, abort
from werkzeug.utils import safe_join

import os

app = Flask(__name__)

# Carpeta base para imágenes
BASE_COMIC = os.path.join(app.root_path, "commic")
# Carpeta de templates
TEMPLATES_DIR = os.path.join(app.root_path, "templates")


@app.route("/comics/<path:filepath>")
def serve_comics(filepath):
    # Evita que alguien haga ../../
    full_path = safe_join(BASE_COMIC, filepath)
    if not full_path or not os.path.isfile(full_path):
        abort(404)
    return send_from_directory(BASE_COMIC, filepath)

# -------------------- Servir imágenes desde /comics/... --------------------
#@app.route("/comics/<path:filepath>")
#def serve_comics(filepath):
  #  return send_from_directory(BASE_COMIC, filepath)

# -------------------- Página principal --------------------
@app.route("/")
def home():
    comic_files = []
    for root, dirs, files in os.walk(BASE_COMIC):
        for file in files:
            if file.lower().endswith((".png", ".jpg", ".jpeg", ".avif")):
                rel_path = os.path.relpath(os.path.join(root, file), BASE_COMIC).replace("\\", "/")
                comic_files.append(url_for('serve_comics', filepath=rel_path))
    return render_template("index.html", comic_urls=comic_files)

# -------------------- JSON de imágenes --------------------
@app.route("/get_images")
def get_images():
    images_list = []
    for root, dirs, files in os.walk(BASE_COMIC):
        for file in files:
            if file.lower().endswith((".png", ".jpg", ".jpeg", ".avif")):
                rel_path = os.path.relpath(os.path.join(root, file), BASE_COMIC).replace("\\", "/")
                images_list.append(f"/comics/{rel_path}")
    return jsonify(images_list)

# -------------------- Cargar cualquier template dinámicamente --------------------
@app.route("/<page>")
def load_template(page):
    # Evita rutas fuera de templates
    safe_page = page.replace("/", "").replace("\\", "")
    
    # Elimina extensión si viene con .html
    if safe_page.endswith(".html"):
        safe_page = safe_page[:-5]
    
    file_path = os.path.join(TEMPLATES_DIR, safe_page + ".html")
    if os.path.exists(file_path):
        return render_template(safe_page + ".html")
    else:
        abort(404)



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