"""Validate Obsidian study materials. Requires Python 3.10+, Git and PyYAML."""

import argparse
from collections import defaultdict
from pathlib import Path, PurePosixPath
import posixpath
import re
import subprocess
import sys
import unicodedata
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

try:
    import yaml
except ImportError:
    sys.exit("PyYAML is required. Install it with: python -m pip install PyYAML")


LESSON_DIRS = {"Лекции", "Практики", "Домашние работы"}
FINAL_DIRS = LESSON_DIRS | {"Картинки"}
PRIVATE_DIRS = {"черновики", "личные материалы", ".versions", ".git", ".obsidian"}
NUMBER = re.compile(r"^([ЛПД])(\d+)(?:\.(\d+))?(?:-([ЛПД])(\d+))?\.(?=\s|$)")
FENCE = re.compile(r"^\s*(?:>\s*)*(?:[-+*]\s+)?(`{3,}|~{3,})(.*)$")
INLINE_CODE = re.compile(r"(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)")
WIKI = re.compile(r"(?<!\\)(!)?\[\[([^\]\n]+)\]\]")
MD_LINK = re.compile(r"(?<!\\)(!)?\[[^\]\n]*\]\((<[^>]+>|[^()\s]+)(?:\s+[\"'].*?[\"'])?\)")
MATH_TOKEN = re.compile(r"(?<!\\)\$\$|(?<!\\)\$(?!\$)(?:\\.|[^$\\])+\$|\\[\[\]]|\\(begin|end)\{([^{}]+)\}")
YAML_KEY = re.compile(r"^[\w -]+:\s")


def git(root, *args):
    result = subprocess.run(["git", *args], cwd=root, capture_output=True, check=True)
    return result.stdout


def paths_from_git(root, *args):
    return set(git(root, *args, "-z").decode("utf-8").split("\0")) - {""}


def key(path):
    return unicodedata.normalize("NFC", path).casefold()


def forbidden(path):
    parts = key(path).split("/")
    file = parts[-1]
    return (
        parts[0] == "mentor"
        or PRIVATE_DIRS.intersection(parts[:-1])
        or file.endswith((".pdf", ".state.md"))
        or file == ".env"
        or file.startswith(".env.")
    )


def in_dir(path, directory):
    return not directory or path == directory or path.startswith(directory + "/")


def lesson_numbers(path):
    file = PurePosixPath(path)
    if file.suffix.lower() != ".md" or file.parent.name not in LESSON_DIRS:
        return []
    match = NUMBER.match(file.stem)
    if not match:
        return []
    kind, first, fractional, last_kind, last = match.groups()
    if last_kind == kind and 0 <= int(last) - int(first) <= 100:
        return [(file.parent, kind, n, None) for n in range(int(first), int(last) + 1)]
    return [(file.parent, kind, int(first), int(fractional) if fractional else None)]


class Catalogue:
    def __init__(self, paths):
        self.paths = set()
        self.dirs = set()
        self.names = defaultdict(set)
        self.numbered = defaultdict(set)
        for path in paths:
            self.paths.add(key(path))
            file = PurePosixPath(path)
            self.dirs.update(key(parent.as_posix()) for parent in file.parents)
            self.names[key(file.name)].add(path)
            if file.suffix.lower() == ".md":
                self.names[key(file.stem)].add(path)
            for number in lesson_numbers(path):
                self.numbered[number].add(path)

    def wikilink(self, source, target):
        if target.startswith(("./", "../")):
            target = posixpath.normpath(posixpath.join(posixpath.dirname(source), target))
            return self.has_note_or_file(target)
        target = target.lstrip("/")
        if "/" not in target:
            return len(self.names[key(target)])
        for candidate in (target, target.removeprefix("ITMO/")):
            if self.has_note_or_file(candidate):
                return 1
        suffixes = ["/" + key(target), "/" + key(target) + ".md"]
        return sum(any(path.endswith(suffix) for suffix in suffixes) for path in self.paths)

    def has_note_or_file(self, path):
        path = key(path)
        return int(path in self.paths or path + ".md" in self.paths)


def markdown_lines(lines, start):
    fence = ""
    for index in range(start, len(lines)):
        line = lines[index]
        match = FENCE.match(line)
        if fence:
            if match and match[1].startswith(fence) and not match[2].strip():
                fence = ""
            continue
        if match:
            fence = match[1]
            continue
        yield index + 1, INLINE_CODE.sub("", line)


def frontmatter(lines, required, report):
    if not lines or lines[0] != "---":
        if required:
            report("ERROR", 1, "перед учебной заметкой нужен YAML frontmatter")
        return 0
    end = next((i for i in range(1, len(lines)) if lines[i] in ("---", "...")), None)
    if end is None:
        report("ERROR", 1, "YAML frontmatter не закрыт")
        return len(lines)
    try:
        node = yaml.compose("\n".join(lines[1:end]), Loader=yaml.SafeLoader)
        if not isinstance(node, yaml.MappingNode):
            report("ERROR", 1, "YAML frontmatter должен быть отображением ключей и значений")
        else:
            seen = set()
            for field, _ in node.value:
                if not isinstance(field, yaml.ScalarNode):
                    report("ERROR", field.start_mark.line + 2, "ключ YAML должен быть скаляром")
                elif field.value in seen:
                    report("ERROR", field.start_mark.line + 2, f"повторный ключ YAML: {field.value}")
                else:
                    seen.add(field.value)
    except yaml.YAMLError as exc:
        mark = getattr(exc, "problem_mark", None)
        report("ERROR", mark.line + 2 if mark else 1, exc.problem or str(exc))
    return end + 1


def check_links(path, number, line, catalogue, unstaged_attachments, removed, report, only_removed=False):
    for match in WIKI.finditer(line):
        target = unquote(re.split(r"[|#]", match[2], maxsplit=1)[0].strip())
        if not target or re.match(r"^\w+://", target):
            continue
        matches = catalogue.wikilink(path, target)
        lost = not matches and removed is not None and removed.wikilink(path, target)
        if lost:
            report("ERROR", number, f"цель wikilink удалена из индекса: {target}")
        if lost or only_removed:
            continue
        if not matches:
            # Bare raster embeds can point to attachments elsewhere in the vault.
            # SVGs are repository assets, as are known unstaged attachments.
            attachment = PurePosixPath(target)
            local_attachment = (
                attachment.suffix.lower() == ".svg" and not target.startswith("../")
                or (unstaged_attachments is not None and key(attachment.name) in unstaged_attachments)
            )
            level = "ERROR" if unstaged_attachments is not None and match[1] and local_attachment else "WARN"
            report(level, number, f"цель wikilink не найдена: {target}")
        elif matches > 1:
            report("WARN", number, f"неоднозначный wikilink: {target}")
    for match in MD_LINK.finditer(line):
        value = match[2].strip("<>")
        try:
            url = urlsplit(value)
        except ValueError:
            if not only_removed:
                report("WARN", number, f"некорректная ссылка: {value}")
            continue
        if url.scheme or url.netloc or not url.path:
            continue
        target = unquote(url.path)
        if target.startswith("/"):
            if not only_removed:
                report("WARN", number, f"абсолютная ссылка зависит от окружения: {target}")
            continue
        relative = key(posixpath.normpath(posixpath.join(posixpath.dirname(path), target)))
        if relative not in catalogue.paths and relative not in catalogue.dirs:
            if removed is not None and (relative in removed.paths or relative in removed.dirs):
                report("ERROR", number, f"цель Markdown-ссылки удалена из индекса: {target}")
                continue
            if only_removed:
                continue
            level = "ERROR" if unstaged_attachments is not None and match[1] and not relative.startswith("../") else "WARN"
            report(level, number, f"цель Markdown-ссылки не найдена: {target}")


def check_markdown(path, contents, draft, catalogue, unstaged_attachments, removed, report):
    lines = contents.splitlines()
    required = bool(lesson_numbers(path))
    start = frontmatter(lines, required, report)
    for number, line in enumerate(lines[:start], 1):
        check_links(path, number, line, catalogue, unstaged_attachments, removed, report)
    block = None
    environments = []
    possible_yaml = None
    yaml_fields = False
    for number, line in markdown_lines(lines, start):
        if line == "---":
            if possible_yaml and yaml_fields:
                report("WARN", possible_yaml, "возможный повторный YAML frontmatter")
            possible_yaml, yaml_fields = number, False
        elif possible_yaml and YAML_KEY.match(line):
            yaml_fields = True
        elif possible_yaml and (not line or not line[0].isspace()):
            possible_yaml, yaml_fields = None, False

        for token in MATH_TOKEN.finditer(line):
            if token[0] == "$$":
                if block is None:
                    block = number
                else:
                    for name, opened in environments:
                        report("ERROR", opened, f"окружение {name} не закрыто в блоке формул")
                    block = None
                    environments.clear()
                if line.lstrip(" >\t") != "$$" and token.start() == line.index("$$"):
                    report("WARN", number, "разделители блочной формулы должны быть на отдельных строках")
            elif token[0] in (r"\[", r"\]"):
                report("WARN", number, "используйте $$ вместо \\[ и \\]")
            elif block is not None:
                action, name = token.groups()
                if action == "begin":
                    environments.append((name, number))
                    if name in {"align", "align*"}:
                        report("WARN", number, "внутри $$ используйте aligned")
                elif action is None:
                    continue
                elif not environments or environments[-1][0] != name:
                    report("ERROR", number, f"нет парного начала окружения {name}")
                else:
                    environments.pop()

        check_links(path, number, line, catalogue, unstaged_attachments, removed, report)

    if block is not None:
        report("ERROR", block, "блок $$ не закрыт")
    if not draft:
        for number in lesson_numbers(path):
            other_paths = catalogue.numbered[number] - {path}
            if other_paths:
                report("WARN", 1, f"повтор номера занятия: {', '.join(sorted(other_paths))}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    areas = parser.add_mutually_exclusive_group()
    areas.add_argument("--all", action="store_true", help="весь репозиторий")
    areas.add_argument("--staged", action="store_true", help="изменения в индексе")
    areas.add_argument("--changed", action="store_true", help="изменённые и новые файлы")
    parser.add_argument("--verbose", action="store_true", help="показать проверяемые файлы")
    parser.add_argument("paths", nargs="*", type=Path, help="файлы и папки относительно текущей папки")
    args = parser.parse_args()
    if args.paths and (args.all or args.staged or args.changed):
        parser.error("явные пути нельзя объединять с --all, --staged или --changed")

    cwd = Path.cwd()
    root = Path(git(cwd, "rev-parse", "--show-toplevel").decode("utf-8").strip()).resolve()
    indexed = paths_from_git(root, "ls-files", "--cached")
    public = {path for path in indexed if not forbidden(path)}
    removed = None
    backlinks = set()
    if args.staged:
        # With rename detection disabled, a move also exposes its former path.
        deleted = paths_from_git(root, "diff", "--cached", "--no-renames", "--diff-filter=D", "--name-only")
        deleted = {path for path in deleted if not forbidden(path)}
        if deleted:
            removed = Catalogue(deleted)
            backlinks = {path for path in public if path.lower().endswith(".md")}
        selected = paths_from_git(root, "diff", "--cached", "--name-only", "--diff-filter=ACMRT", "-M")
    else:
        public.update(path for path in paths_from_git(root, "ls-files", "--others", "--exclude-standard")
                      if not forbidden(path))
        public = {path for path in public if (root / path).is_file()}
        if args.all:
            selected = public.copy()
        elif args.changed:
            selected = paths_from_git(root, "diff", "--name-only", "--diff-filter=ACMRT")
            selected |= paths_from_git(root, "diff", "--cached", "--name-only", "--diff-filter=ACMRT")
            selected |= paths_from_git(root, "ls-files", "--others", "--exclude-standard")
            selected &= public
        else:
            selected = set()
            for target in args.paths or [cwd]:
                resolved = target.resolve()
                if not resolved.is_relative_to(root) or not resolved.exists():
                    parser.error(f"путь отсутствует или находится вне репозитория: {target}")
                relative = resolved.relative_to(root).as_posix()
                if resolved.is_file() and args.paths:
                    if ".git" in resolved.relative_to(root).parts or not resolved.suffix.lower() in {".md", ".svg"}:
                        parser.error(f"укажите Markdown или SVG в учебной папке: {target}")
                    selected.add(relative)
                else:
                    selected.update(path for path in public if in_dir(path, "" if relative == "." else relative))
    catalogue = Catalogue(public | (selected if not args.staged else set()))
    unstaged_attachments = None
    if args.staged:
        unstaged_attachments = {
            key(PurePosixPath(path).name)
            for path in paths_from_git(root, "ls-files", "--others", "--exclude-standard")
            if not forbidden(path)
        }
    errors = warnings = count = 0
    style_warnings = set()

    def report(level, line, message):
        nonlocal errors, warnings
        if level == "WARN" and not args.verbose and message.startswith((
            "разделители блочной", "используйте $$", "внутри $$",
        )):
            if (path, message) in style_warnings:
                return
            style_warnings.add((path, message))
        errors += level == "ERROR"
        warnings += level == "WARN"
        location = f"{path}:{line}" if line else path
        print(f"{level}: {location}: {message}")

    if args.staged:
        for path in sorted(indexed):
            if forbidden(path):
                report("ERROR", None, "запрещённый путь в индексе Git")
    for path in sorted(selected | backlinks):
        file = PurePosixPath(path)
        draft = forbidden(path)
        if (draft and args.staged) or file.suffix.lower() not in {".md", ".svg"}:
            continue
        count += 1
        if args.verbose:
            print(f"CHECK: {path}")
        if file.parent.name in FINAL_DIRS and re.search(r"(?: v\d+|\.state)$", file.stem, re.I):
            report("ERROR", None, "рабочее имя файла в итоговой папке")
        try:
            if args.staged:
                contents = git(root, "show", f":{path}")
            else:
                full = (root / path).resolve()
                if not full.is_relative_to(root):
                    report("ERROR", None, "файл разрешается за пределами репозитория")
                    continue
                contents = full.read_bytes()
            if file.suffix.lower() == ".svg":
                if ElementTree.fromstring(contents).tag != "{http://www.w3.org/2000/svg}svg":
                    report("ERROR", 1, "корневой элемент должен быть SVG с пространством имён SVG")
            else:
                note = contents.decode("utf-8-sig")
                if path in selected:
                    check_markdown(path, note, draft, catalogue, unstaged_attachments, removed, report)
                else:
                    for number, line in markdown_lines(note.splitlines(), 0):
                        check_links(path, number, line, catalogue, None, removed, report, only_removed=True)
        except ElementTree.ParseError as exc:
            report("ERROR", exc.position[0], f"некорректный SVG: {exc}")
        except (OSError, UnicodeError, subprocess.CalledProcessError) as exc:
            report("ERROR", None, f"файл не прочитан: {exc}")
    print(f"Checked: {count} files. Errors: {errors}. Warnings: {warnings}.")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="backslashreplace")
    try:
        sys.exit(main())
    except (OSError, subprocess.CalledProcessError) as exc:
        details = exc.stderr.decode("utf-8", errors="replace").strip() if getattr(exc, "stderr", None) else str(exc)
        sys.exit(f"Validation could not run: {details}")
