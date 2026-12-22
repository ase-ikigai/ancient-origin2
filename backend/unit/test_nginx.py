"""The frontend's nginx config: every page address must reach the app, never a folder."""
import re
from pathlib import Path

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"


def spa_try_files():
    conf = (FRONTEND / "nginx.conf").read_text()
    block = re.search(r"location / \{(.*?)\}", conf, re.S).group(1)
    return re.search(r"try_files ([^;]+);", block).group(1).split()


def test_pages_fall_back_to_the_app_without_trying_folders():
    # "$uri/" made /store (a page, and also the folder public/store/) redirect to /store/ and
    # answer 403 Forbidden, because that folder has no index.html
    assert spa_try_files() == ["$uri", "/index.html"]


def test_folders_named_like_pages_are_harmless():
    # The reason the rule above matters: public/ really does hold a folder named after a page
    routes = set(re.findall(r'path="/([a-z-]+)"', (FRONTEND / "src" / "App.js").read_text()))
    folders = {p.name for p in (FRONTEND / "public").iterdir() if p.is_dir()}
    assert "store" in routes & folders
