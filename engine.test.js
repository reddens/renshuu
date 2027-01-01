import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sameText, buildLibrary, extractSnippets, makeBlanks, makeExercise, makeOrder, pickSession, review, sameList } from "./engine.js";
import { execFileSync } from "node:child_process";
import { CONCEPTS } from "./concepts.js";
import { draw, PLACES } from "./art.js";
import { allLessons, COURSE } from "./course.js";
import { FILMS } from "./films.js";
import { addGrown, problemsWith } from "./grown.js";

const GROWN = JSON.parse(readFileSync("grown.json", "utf8"));
addGrown(GROWN);   // so every test below checks the grown lessons as well

const PYTHON = `from datetime import datetime

def parse_line(line):
    parts = line.split()

    text = parts[0] + " " + parts[1]
    return datetime.strptime(text, "%Y-%m-%d %H:%M:%S")

print("hello")
`;
const [parseLine] = extractSnippets("demo", "detector.py", PYTHON);
const traces = JSON.parse(readFileSync("traces.json", "utf8"));
const NOW = new Date(2026, 11, 29, 14, 0).getTime();

test("a Python function ends where its indentation ends", () => {
    assert.equal(parseLine.name, "parse_line");
    assert.ok(parseLine.code.endsWith('%S")'));
});

test("Express routes are found, with their closing line", () => {
    const [route] = extractSnippets("demo", "server.js", 'app.get("/:code", (req, res) => {\n    res.send("hi");\n});\nconst x = 1;');
    assert.equal(route.name, "GET /:code");
    assert.ok(route.code.endsWith("});"));
});

test("test files are not turned into snippets", () => {
    assert.deepEqual(extractSnippets("demo", "test_detector.py", PYTHON), []);
});

test("putting the answers back in the gaps rebuilds the code", () => {
    for (let i = 0; i < 200; i++) {
        const { parts, answers, bank } = makeBlanks(parseLine);
        assert.equal(parts.map((part, n) => part + (answers[n] ?? "")).join(""), parseLine.code);
        assert.ok(answers.every((a) => bank.includes(a)));
        assert.equal(new Set(bank).size, bank.length);
    }
});

test("lines to order are always mixed up", () => {
    for (let i = 0; i < 200; i++) {
        const { answer, mixed } = makeOrder(parseLine);
        assert.equal(sameList(answer, mixed), false);
        assert.deepEqual([...mixed].sort(), [...answer].sort());
    }
});

test("a right answer waits longer, a wrong one comes back tomorrow", () => {
    const tomorrow = new Date(2026, 11, 30).getTime();
    assert.deepEqual(review(undefined, true, NOW), { box: 1, due: tomorrow });
    assert.deepEqual(review({ box: 1 }, true, NOW), { box: 2, due: new Date(2027, 0, 1).getTime() });
    assert.deepEqual(review({ box: 4 }, false, NOW), { box: 0, due: tomorrow });
});

test("a right answer with a hint comes back tomorrow, in the same box", () => {
    assert.equal(review({ box: 2 }, true, NOW, true).box, 2);
});

test("everyone in a film exists", () => {
    for (const [name, film] of Object.entries(FILMS)) {
        film.shots.forEach((shot, i) => {
            for (const id of Object.keys(shot.at)) assert.ok(film.cast[id], `${name} shot ${i}: ${id}`);
            for (const id of Object.keys(shot.talk ?? {})) assert.ok(shot.at[id], `${name} shot ${i}: ${id} talks off screen`);
            const here = new Set(Object.keys(shot.at));
            for (const beat of shot.then ?? []) {
                for (const id of beat.off ?? []) assert.ok(here.delete(id), `${name} shot ${i}: ${id} leaves before arriving`);
                for (const id of Object.keys(beat.at ?? {})) { assert.ok(film.cast[id], `${name} shot ${i}: ${id}`); here.add(id); }
                for (const id of Object.keys(beat.talk ?? {})) assert.ok(here.has(id), `${name} shot ${i}: ${id} talks off screen`);
            }
        });
    }
});

test("a session holds only cards that are due", () => {
    const library = { snippets: [{ id: "a" }, { id: "b" }], lessons: [{ id: "c", found: null }] };
    const cards = { a: { box: 1, due: NOW + 1000 } };
    assert.deepEqual(pickSession(library, cards, NOW).map((c) => c.id), ["b"]);
});

test("the built-in copy of the code gives snippets and lessons", () => {
    const library = buildLibrary(JSON.parse(readFileSync("snapshot.json", "utf8")), CONCEPTS);
    assert.ok(library.snippets.length >= 10);
    assert.ok(library.lessons.filter((l) => l.found).length >= 15);
});

test("every question in the course is complete", () => {
    const keys = allLessons().map((l) => l.key);
    assert.equal(new Set(keys).size, keys.length);
    for (const lesson of allLessons()) {
        assert.ok(!lesson.film || FILMS[lesson.film], lesson.key);
        assert.ok(lesson.glyph && lesson.teach.length, lesson.key);
        assert.ok(!lesson.watch || traces[lesson.watch], `Run tools/make_traces.py: ${lesson.key}`);
        for (const q of lesson.questions) {
            assert.ok(q.ask && q.why, lesson.key);
            assert.ok(q.options || q.answer || q.build || q.game || q.bug < q.code.split("\n").length, lesson.key);
            if (q.options) assert.equal(new Set(q.options).size, 4, q.ask);
        }
    }
});

test("the typed answers match what Python really prints", () => {
    const python = process.platform === "win32" ? "python" : "python3";
    for (const q of allLessons().flatMap((l) => l.questions)) {
        if (q.build?.startsWith("def ")) execFileSync(python, ["-c", q.build]);
        if (!q.answer || !q.code || q.lang === "text") continue;
        const printed = execFileSync(python, ["-c", q.code], { encoding: "utf8" });
        assert.ok(sameText(printed, q.answer), `${q.code}\nprinted ${printed}`);
    }
});

const MANIFESTS = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3   # three copies
---
apiVersion: v1
kind: Service
metadata:
  labels:
    app: web
  name: web
spec:
  ports:
    - port: 80
      targetPort: 8080
---
apiVersion: v1
kind: Secret
metadata:
  name: password
`;

test("each Kubernetes object becomes a snippet, but never a Secret", () => {
    const names = extractSnippets("demo", "k8s/web.yaml", MANIFESTS).map((s) => s.name);
    assert.deepEqual(names, ["Deployment web", "Service web"]);
    assert.deepEqual(extractSnippets("demo", "config.yaml", "colour: red\nsize: 3"), []);
});

test("Kubernetes files and Dockerfiles make good exercises", () => {
    const docker = extractSnippets("demo", "api/Dockerfile", 'FROM python:3.13-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .\nCMD ["python", "app.py"]');
    assert.equal(docker.length, 1);
    for (const snippet of [...docker, ...extractSnippets("demo", "web.yml", MANIFESTS)]) {
        for (let i = 0; i < 100; i++) {
            const { parts, answers } = makeBlanks(snippet);
            assert.equal(answers.length, 3);
            assert.equal(parts.map((part, n) => part + (answers[n] ?? "")).join(""), snippet.code);
        }
        // Lines of YAML can be right in more than one order
        if (snippet.lang === "k8s") assert.equal(makeExercise(snippet, 1).kind, "blanks");
    }
});

test("lessons unlock from Kubernetes files", () => {
    const { lessons } = buildLibrary({ demo: { "k8s/web.yaml": MANIFESTS } }, CONCEPTS);
    assert.deepEqual(lessons.filter((l) => l.found).map((l) => l.key), ["k8s-replicas", "k8s-target"]);
});

test("every drawing in every story can be drawn", () => {
    for (const film of Object.values(FILMS)) {
        assert.ok(PLACES[film.place], film.place);
        for (const what of Object.values(film.cast)) assert.doesNotMatch(draw(what, "cheer"), /undefined|NaN/, what.join(" "));
    }
    for (const world of COURSE) assert.ok(PLACES[world.place], world.track);
});

test("every grown lesson is complete, and was added", () => {
    for (const lesson of GROWN.lessons) assert.deepEqual(problemsWith(lesson), [], lesson.key);
    const keys = new Set(allLessons().map((l) => l.key));
    assert.equal(new Set(GROWN.lessons.map((l) => l.key)).size, GROWN.lessons.length);
    for (const lesson of GROWN.lessons) assert.ok(keys.has(lesson.key) && allLessons().find((l) => l.key === lesson.key).from, `${lesson.key} is already taken`);
});

test("a broken or unsafe lesson is kept out", () => {
    const good = GROWN.lessons[0], copy = (change) => { const c = structuredClone(good); change(c); return problemsWith(c).length; };
    assert.equal(copy(() => {}), 0);
    assert.ok(copy((c) => { c.questions[0].options = ["a", "a", "b", "c"]; }));
    assert.ok(copy((c) => { c.story.cast.evil = ["pod", '"><script>']; }));
    assert.ok(copy((c) => { c.story.cast.evil = ["parcel", "red;"]; }));
    assert.ok(copy((c) => { c.story.shots[0].talk = { nobody: "hi" }; }));
    assert.ok(problemsWith({}).length && problemsWith({ questions: 3 }).length);
});

test("the saved copy of the app has every file it needs", () => {
    const worker = readFileSync("sw.js", "utf8");
    assert.match(worker, /"renshuu-dev"/);   // the deploy replaces this name
    const saved = [...worker.match(/SHELL = \[(.*)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    for (const file of saved.filter((f) => f !== "./")) readFileSync(file);
    for (const file of saved.filter((f) => f.endsWith(".js"))) {
        for (const [, name] of readFileSync(file, "utf8").matchAll(/from "\.\/([\w.]+)"/g)) assert.ok(saved.includes(name), `${file} needs ${name}`);
    }
});
