"""Render the Flask app to static HTML for Firebase Hosting deploy."""
import json
import os
import shutil
from pathlib import Path

ROOT = Path(__file__).parent
PUBLIC = ROOT / "public"
SRC_STATIC = ROOT / "static"
SRC_TPL = ROOT / "templates"


def clean():
    if PUBLIC.exists():
        shutil.rmtree(PUBLIC)
    PUBLIC.mkdir()


def render_pages(client):
    """Render server-side pages and write to public/."""
    pages = [
        ("/", "index.html"),
        ("/whitepaper", "whitepaper.html"),
        ("/lore", "lore.html"),
        ("/legal", "legal.html"),
        ("/comic", "comic/index.html"),
        ("/music/", "music/index.html"),
        ("/game/", "game/index.html"),
    ]
    for route, dest in pages:
        resp = client.get(route)
        if resp.status_code != 200:
            print(f"  FAIL {route}: {resp.status_code}")
            continue
        out = PUBLIC / dest
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(resp.data)
        print(f"  wrote  {dest:32s}  {len(resp.data):>8} bytes")


def render_comics_json(client):
    """Generate comics.json fallback used by comics/main.js."""
    resp = client.get("/list-comics")
    data = resp.get_json()
    catalog = data.get("comics", {})
    (PUBLIC / "comic").mkdir(parents=True, exist_ok=True)
    (PUBLIC / "comic" / "comics.json").write_text(json.dumps(catalog, indent=2))
    (PUBLIC / "comics.json").write_text(json.dumps(catalog, indent=2))
    print(f"  wrote  comics.json  ({len(catalog)} comics)")


def copy_tree(src: Path, dest: Path, label: str):
    if not src.exists():
        print(f"  SKIP {label} (missing)")
        return
    if dest.exists():
        shutil.rmtree(dest)
    shutil.copytree(src, dest)
    n = sum(1 for _ in dest.rglob("*") if _.is_file())
    print(f"  copied {label:32s}  {n} files")


def copy_assets():
    """Copy static/, plus the self-contained music & game templates."""
    def ignore_dupes(dirname, names):
        skipped = []
        for name in names:
            if name == "music" and Path(dirname).name == "static":
                skipped.append(name)
        return skipped

    if (PUBLIC / "static").exists():
        shutil.rmtree(PUBLIC / "static")
    shutil.copytree(SRC_STATIC, PUBLIC / "static", ignore=ignore_dupes)
    n = sum(1 for _ in (PUBLIC / "static").rglob("*") if _.is_file())
    print(f"  copied static/ (excluding static/music dupes)  {n} files")

    def skip_index(dirname, names):
        return [n for n in names if n == "index.html" and Path(dirname) in (SRC_TPL / "music", SRC_TPL / "game")]

    for sub in ("music", "game"):
        src = SRC_TPL / sub
        dest = PUBLIC / sub
        if not src.exists():
            continue
        if dest.exists():
            for item in dest.iterdir():
                if item.name == "index.html":
                    continue
                if item.is_dir():
                    shutil.rmtree(item)
                else:
                    item.unlink()
        else:
            dest.mkdir(parents=True, exist_ok=True)
        for item in src.iterdir():
            if item.name == "index.html":
                continue
            target = dest / item.name
            if item.is_dir():
                if target.exists():
                    shutil.rmtree(target)
                shutil.copytree(item, target)
            else:
                shutil.copy2(item, target)
        n = sum(1 for _ in dest.rglob("*") if _.is_file())
        print(f"  copied {sub}/ assets (rendered index.html separately)  {n} files")


def write_404(client):
    """Render the custom /404 template into public/404.html (Firebase auto-serves)."""
    resp = client.get("/404")
    (PUBLIC / "404.html").write_bytes(resp.data)


def main():
    print("== Building static export ==")
    clean()
    from app import app

    with app.test_client() as client:
        render_pages(client)
        render_comics_json(client)
        write_404(client)

    copy_assets()
    print("== Done ==")
    total = sum(1 for _ in PUBLIC.rglob("*") if _.is_file())
    size_mb = sum(p.stat().st_size for p in PUBLIC.rglob("*") if p.is_file()) / 1024 / 1024
    print(f"   public/  {total} files, {size_mb:.1f} MB")


if __name__ == "__main__":
    main()
