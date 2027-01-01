// The logic of the app, with no screen code, so it can be tested with Node.

const DAY = 24 * 60 * 60 * 1000;
export const GAPS = [0, 1, 3, 7, 16, 35]; // days to wait in each box

// ---------- Finding snippets in a file ----------

export function languageOf(path) {
    if (/^\.github\/workflows\/.+\.ya?ml$/.test(path)) return "yaml";
    if (/\.ya?ml$/.test(path)) return "k8s";      // only Kubernetes files become exercises: see extractManifests
    if (/(^|\/)(Dockerfile(\.[\w-]+)?|[\w-]+\.dockerfile)$/i.test(path)) return "docker";
    const types = { py: "python", js: "js", mjs: "js", jsx: "js", ts: "js", tsx: "js", cs: "csharp", php: "php" };
    return types[path.split(".").pop()] ?? null;
}

export function isWorthReading(path) {
    return languageOf(path) !== null
        && !/(^|\/)(node_modules|vendor|dist|build|migrations|\.venv|venv)\//.test(path)
        && !/\.min\.js$/.test(path);
}

export function isTestFile(path) {
    return /(^|\/)(tests?|__tests__)\/|(^|\/)test_|[._]test\.|\.spec\./i.test(path);
}

const indentOf = (line) => line.match(/^\s*/)[0].length;

// Python has no closing brace: a function ends where the indentation does.
function pythonEnd(lines, start) {
    const base = indentOf(lines[start]);
    let end = start;
    for (let i = start + 1; i < lines.length; i++) {
        if (lines[i].trim() === "") continue;
        if (indentOf(lines[i]) <= base) break;
        end = i;
    }
    return end;
}

// In formatted code, the closing brace lines up with the first line.
function braceEnd(lines, start) {
    const base = indentOf(lines[start]);
    if (/[;}]\s*$/.test(lines[start]) && !/\{\s*$/.test(lines[start])) return start;
    for (let i = start + 1; i < lines.length; i++) {
        if (indentOf(lines[i]) === base && lines[i].trim().startsWith("}")) return i;
    }
    return start;
}

const STARTS = {
    python: [[/^\s*(?:async )?def (\w+)/, (m) => m[1]]],
    js: [
        [/^(?:export )?(?:default )?(?:async )?function (\w+)/, (m) => m[1]],
        [/^(?:export )?const (\w+) = (?:async )?(?:\([^)]*\)|\w+) =>/, (m) => m[1]],
        [/^(?:app|router)\.(get|post|put|patch|delete)\(\s*["'`]([^"'`]+)/, (m) => `${m[1].toUpperCase()} ${m[2]}`],
        [/^\w+\.exec\(.*CREATE TABLE (?:IF NOT EXISTS )?(\w+)/, (m) => `CREATE TABLE ${m[1]}`],
    ],
    php: [[/^\s*(?:(?:public|private|protected|static) )*function (\w+)/, (m) => m[1]]],
    csharp: [[/^\s*(?:(?:public|private|protected|internal|static|async|override) )+[\w<>\[\],?]+ (\w+)\s*\(/, (m) => m[1]]],
};

// One YAML file can hold several Kubernetes objects, with --- between them.
// Secrets are left out, and so is any YAML that isn't for Kubernetes.
function extractManifests(text, make) {
    return text.split(/^---.*$/m).flatMap((part) => {
        const code = part.split("\n").map((l) => l.trimEnd()).join("\n").trim();
        const kind = code.match(/^kind:\s*["']?(\w+)/m)?.[1];
        if (!kind || kind === "Secret" || !/^apiVersion:/m.test(code)) return [];
        const name = code.match(/^metadata:[^]*?^\s+name:\s*["']?([\w.-]+)/m)?.[1];
        return [make(name ? `${kind} ${name}` : kind, code)];
    });
}

export function extractSnippets(repo, path, text) {
    const lang = languageOf(path);
    if (!lang || isTestFile(path)) return [];
    const lines = text.replace(/\r\n/g, "\n").replace(/\t/g, "    ").split("\n");
    const make = (name, code) => ({ id: `${repo}/${path}#${name}`, repo, path, lang, name, code });

    if (lang === "yaml") return [make(path.split("/").pop(), lines.join("\n").trim())];

    if (lang === "docker") return [make(path.split("/").pop(), lines.join("\n").trim())];
    if (lang === "k8s") return extractManifests(lines.join("\n"), make);

    const found = [];
    for (let i = 0; i < lines.length; i++) {
        for (const [pattern, nameOf] of STARTS[lang]) {
            const match = lines[i].match(pattern);
            if (!match) continue;
            const end = lang === "python" ? pythonEnd(lines, i) : braceEnd(lines, i);
            const cut = indentOf(lines[i]);
            const code = lines.slice(i, end + 1).map((l) => l.slice(cut)).join("\n").trimEnd();
            const size = code.split("\n").length;
            // Skip exercises that you haven't solved yet
            const unsolved = /NotImplementedError|Not done yet/.test(code);
            if (!unsolved && size <= 40 && (size > 1 || code.length > 40)) found.push(make(nameOf(match), code));
            break;
        }
    }
    return found;
}

// files looks like { "login-detector": { "detector.py": "from datetime..." } }
export function buildLibrary(files, concepts) {
    const snippets = [];
    const seen = new Set();
    for (const [repo, paths] of Object.entries(files)) {
        for (const [path, text] of Object.entries(paths)) {
            for (const snippet of extractSnippets(repo, path, text)) {
                if (seen.has(snippet.id)) continue;
                seen.add(snippet.id);
                snippets.push(snippet);
            }
        }
    }
    const lessons = concepts.map((concept) => ({ ...concept, id: `concept:${concept.key}`, found: findLine(files, concept) }));
    return { snippets, lessons };
}

function findLine(files, concept) {
    for (const [repo, paths] of Object.entries(files)) {
        for (const [path, text] of Object.entries(paths)) {
            if (concept.lang !== languageOf(path)) continue;
            const line = text.split(/\r?\n/).find((l) => concept.find.test(l));
            if (line) return { repo, path, line: line.trim() };
        }
    }
    return null;
}

// ---------- Making exercises ----------

export function shuffle(list, random = Math.random) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Words worth remembering in each language. They make the best blanks and wrong answers.
const KEY_WORDS = {
    python: "split strptime replace sorted set open return Decimal DictReader in not elif else for with append items join get strip range len %H %M %S %Y %m %d %I %p",
    js: "const return prepare run get all json status send redirect params body canParse protocol typeof randomBytes toString SELECT INSERT INTO VALUES WHERE FROM LEFT JOIN COUNT GROUP BY ON UNIQUE REFERENCES 201 400 404 500 200 map filter find await async",
    yaml: "on push pull_request permissions contents read write jobs runs-on ubuntu-latest steps uses with run name",
    k8s: "apiVersion kind Deployment Service metadata name labels spec replicas selector matchLabels template containers image ports containerPort port targetPort env resources limits requests readinessProbe livenessProbe httpGet path type ClusterIP NodePort serviceAccountName rules verbs",
    docker: "FROM WORKDIR COPY RUN CMD EXPOSE ENV ENTRYPOINT USER ARG install slim",
    php: "function return public private this foreach array where get first create validate",
    csharp: "public static void int string return new var foreach List Console ReadLine WriteLine Parse",
};
const words = (lang) => KEY_WORDS[lang].split(" ");
const TOKEN = /%[A-Za-z]|[A-Za-z_][\w-]*|\b\d{3}\b/g;

function tokensOf(code, lang) {
    const tokens = [];
    let start = 0;
    for (const line of code.split("\n")) {
        const comment = line.search(["python", "yaml", "k8s", "docker"].includes(lang) ? /(^|\s)#/ : /(^|\s)\/\//);
        for (const match of line.matchAll(TOKEN)) {
            if (comment !== -1 && match.index > comment) break;
            // "a-b" is one word in YAML but a subtraction everywhere else
            const text = lang === "yaml" || lang === "k8s" ? match[0] : match[0].split("-")[0];
            tokens.push({ text, at: start + match.index });
        }
        start += line.length + 1;
    }
    return tokens;
}

export function makeBlanks(snippet, count = 3, random = Math.random) {
    const key = new Set(words(snippet.lang));
    const firstLine = snippet.code.indexOf("\n");
    const all = tokensOf(snippet.code, snippet.lang).filter((t) => t.text.length > 1);
    let choices = all.filter((t) => key.has(t.text));
    if (choices.length < count) {
        choices = choices.concat(all.filter((t) => !key.has(t.text) && t.text.length > 2 && t.at > firstLine));
    }
    const picked = [];
    const used = new Set();
    // Key words first, and never the same word twice
    for (const token of [...shuffle(choices.filter((t) => key.has(t.text)), random), ...shuffle(choices.filter((t) => !key.has(t.text)), random)]) {
        if (picked.length === count) break;
        if (used.has(token.text)) continue;
        used.add(token.text);
        picked.push(token);
    }
    if (picked.length === 0) return null;
    picked.sort((a, b) => a.at - b.at);

    const parts = [];
    let from = 0;
    for (const token of picked) {
        parts.push(snippet.code.slice(from, token.at));
        from = token.at + token.text.length;
    }
    parts.push(snippet.code.slice(from));

    const answers = picked.map((t) => t.text);
    const inCode = new Set(all.map((t) => t.text));
    const wrong = shuffle(words(snippet.lang).filter((w) => !inCode.has(w)), random);
    // A format code like %H is only a fair question beside other format codes
    const codes = answers.some((a) => a.startsWith("%"));
    wrong.sort((a, b) => (b.startsWith("%") === codes) - (a.startsWith("%") === codes));
    return { kind: "blanks", parts, answers, bank: shuffle([...answers, ...wrong.slice(0, 3)], random) };
}

export function makeOrder(snippet, size = 6, random = Math.random) {
    const lines = snippet.code.split("\n").filter((l) => l.trim() !== "");
    if (lines.length < 4) return null;
    const start = 1 + Math.floor(random() * Math.max(1, lines.length - size));
    const answer = lines.slice(start, start + size);
    let mixed = shuffle(answer, random);
    if (mixed.join("\n") === answer.join("\n")) mixed = [...answer].reverse();
    return { kind: "order", before: lines.slice(0, start), after: lines.slice(start + size), answer, mixed };
}

export function makeExercise(snippet, box, random = Math.random) {
    if (box >= 3) return { kind: "recall" };
    // YAML often means the same thing in another order, so it's never an ordering exercise
    const orders = box === 1 && snippet.lang !== "yaml" && snippet.lang !== "k8s";
    if (orders) return makeOrder(snippet, 6, random) ?? makeBlanks(snippet, 4, random) ?? { kind: "recall" };
    return makeBlanks(snippet, box === 0 ? 3 : 5, random) ?? { kind: "recall" };
}

export const sameList = (a, b) => a.length === b.length && a.every((item, i) => item === b[i]);

// 15 numbers in order, one of them hidden
export function makeSearch(random = Math.random) {
    const numbers = [];
    let n = Math.floor(random() * 5);
    while (numbers.length < 15) numbers.push(n += 1 + Math.floor(random() * 6));
    return { numbers, target: Math.floor(random() * 15) };
}

// "[1,2]" and "[1, 2]" are the same answer
export const sameText = (a, b) => a.replace(/[\s"'`]/g, "").toLowerCase() === b.replace(/[\s"'`]/g, "").toLowerCase();

// ---------- Deciding when to show a card again ----------

export function startOfDay(time) {
    const date = new Date(time);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
}

// A right answer moves the card up a box, so it comes back later.
// A wrong one sends it back to the start, so it comes back tomorrow.
// With a hint, it stays where it is.
export function review(card, correct, now, helped = false) {
    const box = correct && helped ? card?.box ?? 0 : correct ? Math.min((card?.box ?? 0) + 1, GAPS.length - 1) : 0;
    const due = startOfDay(startOfDay(now) + Math.max(1, GAPS[box]) * DAY + DAY / 8);
    return { box, due };
}

export const isDue = (card, now) => !card || card.due <= now;

export function pickSession(library, cards, now, size = 8, random = Math.random, misses = {}) {
    const ready = (items) => {
        const due = shuffle(items.filter((i) => isDue(cards[i.id], now)), random)
            .sort((a, b) => (misses[b.id] ?? 0) - (misses[a.id] ?? 0));   // the ones you find hardest first
        return [...due.filter((i) => cards[i.id]), ...due.filter((i) => !cards[i.id])];
    };
    const snippets = ready(library.snippets);
    const lessons = ready([...library.lessons.filter((l) => l.found), ...(library.course ?? [])]);
    const session = [];
    // Take turns, so code and ideas are mixed
    while (session.length < size && (snippets.length || lessons.length)) {
        if (snippets.length) session.push(snippets.shift());
        if (lessons.length && session.length < size) session.push(lessons.shift());
    }
    return session;
}
