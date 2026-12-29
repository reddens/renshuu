"""Runs the Python in the lessons, and writes down every step for the app to replay.

Run it after you change the code in course.js:  python tools/make_traces.py
"""
import json
import os
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
BUILTIN = {"__name__", "__builtins__"}

# Example inputs for functions from my own repos. The code must match exactly to be used.
OWN = {
    "parse_line": ("from datetime import datetime\n", "parse_line('2026-12-28 09:00:01 FAILED root 203.0.113.5')"),
    "to_number": ("from decimal import Decimal\n", "to_number('1,250.00')"),
    "load_records": ("import csv\n", "load_records('bank.csv')"),
    "compare": ("from decimal import Decimal\ndef to_number(text):\n    return Decimal(text.replace(',', ''))\n",
                "compare({'INV001': '250.00', 'INV002': '99.50'}, {'INV001': '250.00', 'INV003': '120.00'})"),
}


def show(value):
    if isinstance(value, set):
        text = "{" + ", ".join(sorted(map(repr, value))) + "}" if value else "set()"
    elif type(value).__name__ in ("datetime", "Decimal"):
        text = str(value)
    elif hasattr(value, "__dict__") and type(value).__module__ == "__lesson__":
        text = ", ".join(f"{k}: {v!r}" for k, v in vars(value).items()) or "new"
    else:
        text = repr(value)
    return text if len(text) <= 70 else text[:67] + "…"


def wanted(value):
    return not callable(value) and type(value).__name__ not in ("module", "_io.TextIOWrapper", "TextIOWrapper", "DictReader")


def trace(code, setup="", call="", limit=60):
    """Return the steps as [line, variables, depth, printed so far]."""
    steps, printed = [], []
    scope = {"__name__": "__lesson__", "print": lambda *a: printed.append(" ".join(map(str, a)))}
    folder = tempfile.TemporaryDirectory()
    home = os.getcwd()
    os.chdir(folder.name)
    pathlib.Path("bank.csv").write_text("ref,amount\nINV001,250.00\nINV002,99.50\n")
    exec(setup, scope)
    hidden = set(scope) | BUILTIN

    def depth(frame):
        n = 0
        while frame:
            n += frame.f_code.co_filename == "<lesson>"
            frame = frame.f_back
        return n

    def record(line, frame, extra=None):
        names = {k: show(v) for k, v in frame.f_locals.items() if k not in hidden and wanted(v) and not k.startswith("__")}
        if extra is not None:
            names["returns"] = extra
        steps.append([line, names, depth(frame), "\n".join(printed)])

    def watch(frame, event, arg):
        if frame.f_code.co_filename != "<lesson>" or len(steps) >= limit:
            return None if frame.f_code.co_filename != "<lesson>" else watch
        in_class = "__qualname__" in frame.f_locals
        if event == "line" and not in_class:
            record(frame.f_lineno - 1, frame)
        elif event == "return" and not in_class and frame.f_code.co_name != "<module>" and not frame.f_code.co_name.startswith("<"):
            record(frame.f_lineno - 1, frame, show(arg))
        return watch

    compiled = compile(code, "<lesson>", "exec")
    follow = compile(call or "None", "<call>", "eval")
    old = sys.gettrace()
    sys.settrace(watch if not call else None)
    try:
        exec(compiled, scope)
        if call:
            sys.settrace(watch)
            eval(follow, scope)
    finally:
        sys.settrace(old)
    os.chdir(home)
    folder.cleanup()
    lines = code.split("\n")
    if not call:  # one last step, after everything has run
        final = {k: show(v) for k, v in scope.items() if k not in hidden and wanted(v) and not k.startswith("__")}
        steps.append([len(lines), final, 1, "\n".join(printed)])
    # Defining a function is not worth watching
    return [s for s in steps if s[0] >= len(lines) or not lines[s[0]].lstrip().startswith(("def ", "class ", "import ", "from "))]


def main():
    dump = """
      import { allLessons } from './course.js';
      import { buildLibrary } from './engine.js';
      import { readFileSync } from 'node:fs';
      const files = JSON.parse(readFileSync('snapshot.json'));
      console.log(JSON.stringify({ lessons: allLessons(), own: buildLibrary(files, []).snippets.filter((s) => s.lang === 'python') }));
    """
    data = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", dump], cwd=ROOT, text=True, encoding="utf-8"))
    traces = {}
    for lesson in data["lessons"]:
        if "watch" in lesson:
            traces[lesson["watch"]] = {"steps": trace(lesson["watch"])}
        for q in lesson["questions"]:
            if "answer" in q and "code" in q and "lang" not in q:
                traces[q["code"]] = {"steps": trace(q["code"])}
            if "demo" in q:
                traces[q["build"]] = {"call": q["demo"], "steps": trace(q["build"], call=q["demo"])}
    for snippet in data["own"]:
        if snippet["name"] in OWN:
            setup, call = OWN[snippet["name"]]
            traces[snippet["code"]] = {"call": call, "steps": trace(snippet["code"], setup, call)}
    body = ",\n".join(f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}" for k, v in traces.items())
    (ROOT / "traces.json").write_text("{\n" + body + "\n}\n", encoding="utf-8")
    print(len(traces), "traces")


if __name__ == "__main__":
    main()
