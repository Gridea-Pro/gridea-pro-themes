"""在仓库根目录执行。只读取主题数据，不加载主题代码。"""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

ROOT = Path("themes")
INDEX = Path("themes.json")
README = Path("README.md")
BEGIN, END = ("<!-- GALLERY:BEGIN -->", "<!-- GALLERY:END -->")
BUILTIN = "flavor-theme amore amore-jinja2 fly inotes notes simple".split()
ENGINES = {"jinja2": "Jinja2", "jinja": "Jinja2", "j2": "Jinja2", "go": "Go",
           "gotemplate": "Go", "gotemplates": "Go", "ejs": "EJS"}
FORMATS = {"png": "PNG", "jpg": "JPEG", "jpeg": "JPEG", "webp": "WEBP"}


def changes(base, tip):
    if base == "0" * 40:
        return None
    data = subprocess.check_output(["git", "diff", "--no-renames", "--name-only",
                                    "-z", base, tip, "--", "themes/"])
    return {Path(os.fsdecode(x)) for x in data.split(b"\0") if x}


def cell(value):
    # 官网直接解析 Markdown 表格，避免主题元数据插入 HTML 或额外列。
    return " ".join(value.split()).translate(str.maketrans("|<>[]*\\`", "｜＜＞［］＊＼｀"))


def theme(folder, changed):
    slug = folder.name
    if slug != "Chirpy-Gridea" and not re.fullmatch("[a-z0-9][a-z0-9-]{0,29}", slug):
        raise ValueError("目录名须为小写英文、数字和连字符，最多 30 个字符")
    config = json.loads((folder / "config.json").read_text(encoding="utf8"))
    if not isinstance(config, dict):
        raise ValueError("配置应为 JSON 对象")
    for key in ("name", "version", "author", "description", "engine", "templateEngine"):
        if not isinstance(config.get(key), str) or not config[key].strip():
            raise ValueError(f"缺少有效的 {key}")
    engine = ENGINES.get(config["engine"])
    if not engine or engine != ENGINES.get(config["templateEngine"]):
        raise ValueError("模板引擎不支持或不一致")
    if not re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}", config["version"]):
        raise ValueError("版本号应为 major.minor.patch")
    if not (folder / "README.md").is_file() or not (folder / "templates").is_dir():
        raise ValueError("缺少 README.md 或 templates 目录")
    images = [folder / f"assets/media/preview.{ext}" for ext in FORMATS]
    images = [p for p in images if p.is_file()]
    if len(images) != 1:
        raise ValueError("请保留一张预览图")
    image = images[0]
    if changed is None or image in changed:
        from PIL import Image
        if image.stat().st_size >= 500 * 1024:
            raise ValueError("预览图必须小于 500 KiB")
        with Image.open(image) as preview:
            if preview.size != (1200, 800) or preview.format != FORMATS[image.suffix[1:]]:
                raise ValueError("预览图应为 1200×800 且格式与扩展名一致")
            preview.load()
    return {
        "dir": slug, "name": config["name"], "engine": engine,
        "description": config["description"], "version": config["version"],
        "author": config["author"], "builtIn": slug in BUILTIN,
        "preview": f"https://cdn.jsdelivr.net/gh/Gridea-Pro/gridea-pro-themes@main/{image}",
        "url": f"https://github.com/Gridea-Pro/gridea-pro-themes/tree/main/themes/{slug}",
    }


def row(item):
    folder = ROOT / item["dir"]
    image = item["preview"].split("@main/", 1)[1]
    name = cell(item["name"])
    desc = cell(item["description"])
    engine = item["engine"]
    return (f'| <a href="./{folder}/"><img src="./{image}" width="240" alt="{name} 预览"></a> '
            f'| [**{name}**](./{folder}/) | {engine} | {desc} |')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="更新主题索引与画廊")
    parser.add_argument("--diff", nargs=2, metavar=("BASE", "TIP"))
    parser.add_argument("--audit", action="store_true", help="同时检查全部历史预览图")
    args = parser.parse_args()
    changed = changes(*args.diff) if args.diff else (None if args.audit else set())
    if INDEX.is_symlink() or ROOT.is_symlink() or README.is_symlink() or any(p.is_symlink() for p in ROOT.rglob("*")):
        raise SystemExit("主题和画廊不允许使用符号链接")
    # 本地可存放被 Git 忽略的原始主题，已跟踪和待提交的新主题都应参与生成。
    files = subprocess.check_output(["git", "ls-files", "--cached", "--others",
                                     "--exclude-standard", "-z", "--", "themes/"])
    names = {os.fsdecode(path).split("/")[1] for path in files.split(b"\0") if path}
    folders = [ROOT / name for name in names if name != ".gitkeep"]
    if not folders or any(not p.is_dir() for p in folders):
        raise SystemExit("themes 下请仅存放主题目录")
    items, errors = [], []

    def order(p):
        return (BUILTIN.index(p.name) if p.name in BUILTIN else len(BUILTIN), p.name.lower())

    for folder in sorted(folders, key=order):
        try:
            items.append(theme(folder, changed))
        except (OSError, ValueError, SyntaxError) as error:
            errors.append(f"{folder!r} {error!r}")
    print(f"主题检查通过 {len(items)}/{len(folders)}")
    if errors:
        raise SystemExit("\n".join(errors))
    rows = [row(item) for item in items]
    index = json.dumps(items, ensure_ascii=False, indent=2) + "\n"
    old = README.read_text(encoding="utf8")
    if old.count(BEGIN) != 1 or old.count(END) != 1 or old.index(BEGIN) > old.index(END):
        raise SystemExit("画廊标记异常")
    table = "\n".join(["| 预览 | 主题 | 引擎 | 说明 |", "|---|---|---|---|", *rows])
    new = old.split(BEGIN)[0] + BEGIN + "\n\n" + table + "\n\n" + END + old.split(END)[1]
    if new != old or not INDEX.exists() or INDEX.read_text(encoding="utf8") != index:
        if not args.write:
            raise SystemExit("请运行 python3 scripts/validate_themes.py --write 并提交 README.md 和 themes.json")
        INDEX.write_text(index, encoding="utf8")
        README.write_text(new, encoding="utf8")


if __name__ == "__main__":
    main()
