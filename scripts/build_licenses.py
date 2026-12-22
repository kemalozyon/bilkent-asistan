"""Masaüstü paketine giren üçüncü taraf lisanslarını toplar: ui/src-tauri/binaries/THIRD_PARTY_LICENSES.txt

Kaynaklar: Python'un kendisi, `bilkent-asistan[app]` çalışma zamanı bağımlılıkları, Rust crate'leri
(bu platform için) ve arayüzün npm paketleri (`npm run build`'in ui_dist'e yazdığı dosya).
Lisans metni bulunamayan paket derlemeyi durdurur. build_sidecar.py çağırır; tek başına:

    uv run --extra app python scripts/build_licenses.py
"""

from __future__ import annotations

import argparse
import importlib.metadata as md
import json
import re
import subprocess
import sys
import sysconfig
from dataclasses import dataclass
from pathlib import Path

from packaging.requirements import Requirement
from packaging.utils import canonicalize_name

ROOT = Path(__file__).resolve().parents[1]
TAURI = ROOT / "ui" / "src-tauri"
OUT = TAURI / "binaries" / "THIRD_PARTY_LICENSES.txt"
NPM = ROOT / "src" / "bilkent_asistan" / "ui_dist" / "THIRD_PARTY_LICENSES.txt"
OWN = "bilkent-asistan"

LICENSE_NAME = re.compile(r"licen[cs]e|notice|copying|copyright", re.IGNORECASE)
NOT_TEXT = {".py", ".pyc", ".pyi", ".js", ".json", ".html", ".rs", ".toml"}
RULE = "=" * 80

MIT = """MIT License

Copyright (c) {holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE."""


@dataclass
class Component:
    name: str
    version: str
    license: str
    source: str
    texts: list[str]

    @property
    def label(self) -> str:
        return f"{self.name} {self.version}"


def is_license(path: Path) -> bool:
    return bool(LICENSE_NAME.search(path.name)) and path.suffix.lower() not in NOT_TEXT


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n").strip()


# --- Python ---------------------------------------------------------------------------------


def python_license() -> Component:
    # Unix'te stdlib klasöründe, Windows'ta kurulum kökünde.
    for d in (Path(sysconfig.get_path("stdlib")), Path(sys.base_prefix)):
        if (d / "LICENSE.txt").is_file():
            return Component("Python", sys.version.split()[0], "PSF-2.0", "https://www.python.org",
                             [read(d / "LICENSE.txt")])
    raise SystemExit("Python'un LICENSE.txt dosyası bulunamadı")


def dist_license(meta) -> str:
    named = [c.split("::")[-1].strip() for c in meta.get_all("Classifier", []) if c.startswith("License ::")]
    return meta.get("License-Expression") or ", ".join(named) or "lisans metnine bakın"


def python_component(d: md.Distribution, license: str = "") -> Component:
    name = d.metadata["Name"]
    return Component(name, d.version, license or dist_license(d.metadata), f"https://pypi.org/project/{name}/",
                     [read(Path(d.locate_file(f))) for f in sorted(d.files or [], key=str) if is_license(Path(f))])


def pyinstaller_components() -> list[Component]:
    """Tek dosyalık çekirdeğe yalnızca PyInstaller'ın açılış kodu ve çalışma zamanı kancaları girer."""
    return [
        python_component(md.distribution("pyinstaller"), "GPL-2.0-or-later WITH Bootloader-exception"),
        python_component(md.distribution("pyinstaller-hooks-contrib"), "Apache-2.0, runtime hooks"),
    ]


def python_components(roots: list[str]) -> list[Component]:
    """Kök gereksinimlerden bu platformda gerçekten kurulan bağımlılıkların tamamı."""
    done: set[tuple[str, str]] = set()
    dists: dict[str, md.Distribution] = {}
    todo = [Requirement(r) for r in roots]
    while todo:
        req = todo.pop()
        name = canonicalize_name(req.name)
        for extra in ("", *req.extras):
            if (name, extra) in done:
                continue
            done.add((name, extra))
            dists[name] = dist = md.distribution(req.name)
            for line in dist.requires or []:
                dep = Requirement(line)
                if dep.marker is None or dep.marker.evaluate({"extra": extra}):
                    todo.append(dep)
    dists.pop(OWN, None)
    return [python_component(d) for _, d in sorted(dists.items())]


# --- Rust -----------------------------------------------------------------------------------


def rust_components() -> list[Component]:
    host = subprocess.run(["rustc", "-vV"], capture_output=True, text=True, check=True).stdout
    triple = next(line.split(":", 1)[1].strip() for line in host.splitlines() if line.startswith("host:"))
    out = subprocess.run(
        ["cargo", "metadata", "--locked", "--format-version", "1", "--filter-platform", triple],
        cwd=TAURI, stdout=subprocess.PIPE, encoding="utf-8", check=True).stdout
    data = json.loads(out)
    nodes = {n["id"]: n for n in data["resolve"]["nodes"]}
    seen: set[str] = set()
    todo = [data["resolve"]["root"]]
    while todo:
        node = todo.pop()
        if node not in seen:
            seen.add(node)  # yalnızca normal bağımlılıklar: build/dev olanlar ikiliye girmez
            todo += [d["pkg"] for d in nodes[node]["deps"] if any(k["kind"] is None for k in d["dep_kinds"])]
    packages = sorted((p for p in data["packages"] if p["id"] in seen and p["name"] != OWN),
                      key=lambda p: (p["name"], p["version"]))
    texts = {p["id"]: [read(f) for f in sorted(Path(p["manifest_path"]).parent.iterdir())
                       if f.is_file() and is_license(f)] for p in packages}

    def fallback(p: dict) -> list[str]:
        """Bazı crate'ler lisans dosyasını yayınlamaz: aynı deponun, sonra aynı standart metnin kopyası."""
        for q in packages:
            if texts[q["id"]] and q["license"] == p["license"] and p["repository"] \
                    and q["repository"] == p["repository"]:
                return texts[q["id"]]
        if re.search(r"\bMIT\b(?!-)", p["license"] or ""):
            return [MIT.format(holder=", ".join(p["authors"]) or f"{p['name']} contributors")]
        if p["license"] == "MPL-2.0":  # metni sabittir, telif satırı içermez
            for q in packages:
                if texts[q["id"]] and q["license"] == "MPL-2.0":
                    return texts[q["id"]]
        return []

    std = Component("Rust standard library", "", "MIT OR Apache-2.0", "https://github.com/rust-lang/rust",
                    [MIT.format(holder="The Rust Project contributors")])
    return [std] + [
        Component(p["name"], p["version"], p["license"] or "lisans metnine bakın",
                  f"https://crates.io/crates/{p['name']}/{p['version']}", texts[p["id"]] or fallback(p))
        for p in packages
    ]


# --- Çıktı ----------------------------------------------------------------------------------


def render(components: list[Component], npm: str) -> str:
    missing = [c.label for c in components if not any(c.texts)]
    if missing:
        raise SystemExit("Lisans metni bulunamadı: " + ", ".join(missing))
    users: dict[str, list[str]] = {}  # aynı metin (ör. Apache-2.0) bir kez basılır
    for c in components:
        for text in dict.fromkeys(filter(None, c.texts)):
            users.setdefault(text, []).append(c.label.strip())
    lines = [
        "Bilkent Asistan (MIT) aşağıdaki üçüncü taraf yazılımları içerir.",
        "Bilkent Asistan (MIT) includes the third-party software listed below.",
        "Kaynak kodları verilen adreslerdedir / Source code is available at the listed addresses.",
        "",
    ]
    lines += [f"- {c.label.strip()} ({c.license}) {c.source}" for c in components]
    for text, names in users.items():
        lines += ["", RULE, ", ".join(names), RULE, "", text]
    return "\n".join(lines) + f"\n\n{RULE}\n{npm.strip()}\n"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pyinstaller", action="store_true", help="PyInstaller'ın pakete giren parçalarını da ekle")
    args = ap.parse_args()
    if not NPM.is_file():
        raise SystemExit(f"{NPM.relative_to(ROOT)} yok: önce `cd ui && npm run build`")
    components = [python_license(), *python_components([f"{OWN}[app]"]),
                  *(pyinstaller_components() if args.pyinstaller else []), *rust_components()]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(render(components, NPM.read_text(encoding="utf-8")), encoding="utf-8")
    print(f"Lisanslar: {OUT} ({len(components)} Python/Rust bileşeni + npm)")


if __name__ == "__main__":
    main()
