import { draw, picture } from "./art.js";
import { CONCEPTS, FILM_FOR, JAPANESE } from "./concepts.js";
import { allLessons, cardsFrom } from "./course.js";
import { buildLibrary, isDue, makeExercise, makeOrder, pickSession, review, sameList, sameText, shuffle, startOfDay } from "./engine.js";
import { FILMS } from "./films.js";
import { GAMES } from "./games.js";
import { listRepos, readRepo } from "./github.js";
import { addGrown } from "./grown.js";
import { makePath } from "./path.js";
import { lastPicture, makeFilm } from "./stage.js";
import { canWatch, loadTraces, makeTracer } from "./tracer.js";

const KEY = "renshuu.v1";
const READER = 2;                        // goes up when the app learns to read new kinds of file
const screen = document.getElementById("screen");

const state = {
    user: "reddens",
    chosen: ["login-detector", "url-shortener", "record-matcher"],
    repos: [],
    files: {},      // { repo: { path: text } }
    syncedAt: null,
    cards: {},      // { cardId: { box, due } }
    misses: {},     // { cardId: how often you've got it wrong lately }
    days: [],       // the days you practised
    learned: [],    // lessons finished in the Learn tab
    reader: 0,      // the READER that last fetched your code
    addNew: true,
    added: [],      // so a repo you untick isn't added again
};
let allowed = [];       // the repos that I chose, from grown.json
let library = { snippets: [], lessons: [], course: [] };
let session = null;
let message = "";
let justLearned = null;

// ---------- Saving on this phone ----------

function load() {
    try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) ?? {}); } catch { /* start fresh */ }
}

function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { message = "This browser isn't letting the app save your progress."; }
}

function rebuild() {
    const files = Object.fromEntries(Object.entries(state.files).filter(([repo]) => state.chosen.includes(repo)));
    library = buildLibrary(files, CONCEPTS);
    library.course = allLessons().filter((l) => state.learned.includes(l.key)).flatMap(cardsFrom);
}

// ---------- A small helper for making elements ----------
// Text always goes in as text, never as HTML, so code from GitHub can't run here.

function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(props)) {
        if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
        else if (name in node) node[name] = value;
        else node.setAttribute(name, value);
    }
    node.append(...children.flat().filter((c) => c !== null && c !== undefined));
    return node;
}

// Only for our own drawings
const drawing = (className, svg) => el("div", { className, innerHTML: svg });
const guide = (name, pose = "") => drawing("guide", `<svg viewBox="-34 -92 68 98" aria-hidden="true"><g class="actor ${pose}">${draw([name, ...(name === "person" ? ["ada"] : [])], pose)}</g></svg>`);

function show(...nodes) {
    screen.replaceChildren(...nodes.filter(Boolean));
    screen.scrollTop = 0;
}

function go(view) {
    session = null;
    document.body.classList.remove("busy");
    document.body.dataset.view = view;
    for (const button of document.querySelectorAll("nav button")) {
        if (button.dataset.view === view) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
    }
    ({ learn, home, code, github })[view]();
    countDue();
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const unlocked = () => [...library.snippets, ...library.lessons.filter((l) => l.found), ...library.course];
const dueNow = () => unlocked().filter((c) => isDue(state.cards[c.id], Date.now()));
const nextLesson = () => allLessons().find((l) => !state.learned.includes(l.key));

function countDue() {
    const due = dueNow().length;
    const badge = document.getElementById("due");
    badge.textContent = due > 99 ? "99+" : String(due);
    badge.hidden = due === 0;
}

// ---------- Learn ----------

function learn() {
    const next = nextLesson();
    const from = justLearned;
    justLearned = null;
    show(makePath(state.learned, next, openLesson, from),
        next ? el("div", { className: "upnext" },
            el("div", {}, el("span", { className: "soft" }, state.learned.length ? "Up next" : "Start here"), el("b", {}, next.title)),
            el("button", { id: "start-lesson", className: "go", onclick: () => openLesson(next) }, "Start")) : null);
}

// A lesson: the story, then the idea, then your turn
function openLesson(lesson) {
    session = null;
    document.body.classList.add("busy");
    delete document.body.dataset.view;
    lesson.film ? story(lesson) : idea(lesson);
}

const leave = () => el("button", { className: "close", ariaLabel: "Close", onclick: () => go(session && !session.lessonKey ? "home" : "learn") }, "✕");

function story(lesson) {
    show(el("div", { className: "top" }, leave(), el("b", {}, lesson.title)),
        makeFilm(FILMS[lesson.film]),
        el("button", { id: "to-idea", className: "go", onclick: () => idea(lesson) }, "Continue"));
}

function idea(lesson) {
    show(el("div", { className: "top" }, leave()),
        el("div", { className: "speaker" }, guide("robot"), el("h1", {}, lesson.title)),
        lesson.from ? el("p", { className: "soft where" }, `From your code in ${lesson.from.repo}/${lesson.from.path}`) : null,
        ...lesson.teach.map((text) => el("p", { className: "teach" }, text)),
        lesson.code ? el("div", { className: "card" }, el("pre", {}, lesson.code)) : null,
        lesson.watch && canWatch(lesson.watch) ? el("h2", {}, "Watch it run") : null,
        lesson.watch && canWatch(lesson.watch) ? makeTracer(lesson.watch) : null,
        el("button", { id: "try", className: "go", onclick: () => begin(cardsFrom(lesson), lesson.key) }, "Your turn"));
}

// ---------- Practise ----------

function home() {
    const all = unlocked();
    const due = dueNow().length;
    const hard = all.filter((c) => state.misses[c.id]).sort((a, b) => state.misses[b.id] - state.misses[a.id]).slice(0, 4);
    const repos = Object.keys(state.files).filter((r) => state.chosen.includes(r));
    const bars = [...repos.map((r) => [r, all.filter((c) => (c.repo ?? c.found?.repo) === r)]), ["Lessons", library.course]].filter(([, cards]) => cards.length);

    show(
        drawing("banner", picture("office", [[180, 206, 1.25, due ? "" : "cheer", "dev", "you"], [290, 206, 1, "", "robot", "#ffb27a"], ...(due ? [[80, 206, 1, "", "bug"]] : [])], "0 70 360 160")),
        el("h1", {}, due ? `${plural(due, "card")} to practise` : all.length ? "All caught up" : "No cards yet"),
        el("p", { className: "soft" }, due ? "Your own code, mixed with ideas from the lessons. Eight at a time." : all.length ? "Come back tomorrow, or do some extra now." : "Choose a repo in the GitHub settings, under My code."),
        message ? el("p", { role: "status" }, message) : null,
        el("button", { id: "start", className: "go", disabled: all.length === 0, onclick: () => start(due === 0) }, due ? "Start practising" : "Extra practice"),
        hard.length ? el("h2", {}, "Worth another look") : null,
        hard.length ? el("div", { className: "rows" }, hard.map((c) => el("button", { className: "row words lesson", onclick: () => begin([c]) }, el("b", {}, c.name ?? c.title), el("span", {}, `missed ${state.misses[c.id]}×`)))) : null,
        bars.length ? el("h2", {}, "How well it's sticking") : null,
        ...bars.map(([name, cards]) => {
            const strength = cards.reduce((n, c) => n + Math.min(state.cards[c.id]?.box ?? 0, 3), 0) / (3 * cards.length);
            return el("div", { className: "repo" }, el("p", {}, name, el("span", {}, `${Math.round(100 * strength)}%`)), el("div", { className: "bar" }, el("i", { style: `width:${100 * strength}%` })));
        }),
        state.days.length ? el("p", { className: "soft" }, `You've practised on ${plural(state.days.length, "day")}.`) : null,
    );
    message = "";
}

function start(extra) {
    begin(extra ? shuffle(unlocked()).slice(0, 8) : pickSession(library, state.cards, Date.now(), 8, Math.random, state.misses));
}

function begin(items, lessonKey = null) {
    session = { lessonKey, queue: [...items], total: items.length, done: 0, right: 0, missed: new Set(), helped: false };
    document.body.classList.add("busy");
    delete document.body.dataset.view;
    next();
}

function next() {
    if (session.queue.length === 0) return finish();
    session.helped = false;
    const item = session.queue[0];
    if (item.game) return game(item);
    if (item.build) return order(item, makeOrder({ code: item.build }, 14));
    if (item.bug !== undefined) return bugHunt(item);
    if (item.answer !== undefined) return typed(item);
    if (item.ask) return choose(item);
    const exercise = makeExercise(item, state.cards[item.id]?.box ?? 0);
    ({ blanks, order, recall })[exercise.kind](item, exercise);
}

function record(item, correct) {
    const first = !session.missed.has(item.id);
    session.queue.shift();
    if (first) {
        // Extra practice on a card that isn't due yet never pushes it further away
        if (!correct || isDue(state.cards[item.id], Date.now())) state.cards[item.id] = review(state.cards[item.id], correct, Date.now(), session.helped);
        const today = startOfDay(Date.now());
        if (!state.days.includes(today)) state.days.push(today);
        if (!correct) state.misses[item.id] = (state.misses[item.id] ?? 0) + 1;
        else if (!session.helped) {
            session.right += 1;
            if (state.misses[item.id] > 1) state.misses[item.id] -= 1;
            else delete state.misses[item.id];
        }
    }
    if (correct) session.done += 1;
    else {
        session.missed.add(item.id);
        session.queue.push(item);   // see it again before you finish
    }
    save();
}

function header(item, task, ask) {
    return [
        el("div", { className: "top" }, leave(),
            el("div", { className: "bar", role: "progressbar", ariaLabel: "Progress", ariaValueNow: String(session.done), ariaValueMax: String(session.total) },
                el("i", { style: `width:${100 * session.done / session.total}%` }))),
        el("p", { className: "soft where" }, task),
        el("h1", { className: "ask" }, ask ?? item.title ?? item.name),
    ];
}

// A hint helps you finish, but the card won't move up
function hintButton(give, label = "Hint") {
    const button = el("button", { id: "hint", className: "plain", onclick: () => { session.helped = true; if (give() !== true) button.remove(); } }, label);
    return button;
}

const PRAISE = ["Correct!", "Yes!", "Exactly!", "Nice work!", "You got it!"];

function verdict(item, correct, ...extra) {
    document.getElementById("hint")?.remove();
    document.getElementById("check")?.remove();
    record(item, correct);
    const film = !correct && FILMS[item.found ? FILM_FOR[item.key] : item.film];
    const box = el("div", { className: `verdict ${correct ? "good" : "bad"}`, role: "status" },
        guide(correct ? "person" : "bug", correct ? "cheer" : ""),
        el("div", {}, el("b", {}, correct ? PRAISE[session.done % PRAISE.length] : "Not quite. It'll come round again."), ...extra,
            film ? opener(`Watch the story: ${film.title}`, () => makeFilm(film)) : null,
            el("button", { id: "next", className: "go", onclick: next }, "Continue")));
    screen.append(box);
    document.getElementById("next").focus({ preventScroll: true });
    box.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// A button that turns into the thing it opens
function opener(label, make) {
    const button = el("button", { className: "plain", onclick: () => { const thing = make(); button.replaceWith(thing); thing.scrollIntoView({ block: "nearest", behavior: "smooth" }); } }, label);
    return button;
}

const watchRun = (code) => canWatch(code) ? opener("Watch it run", () => makeTracer(code)) : null;
const theCode = (item) => el("div", { className: "mine" }, el("p", { className: "soft" }, item.build ? "One way to write it" : `Your code, from ${item.repo}/${item.path}`), el("pre", {}, item.build ?? item.code));
const codeCard = (code) => code ? el("div", { className: "card" }, el("pre", {}, code)) : null;

// Fill in the missing words
function blanks(item, { parts, answers, bank }) {
    const filled = answers.map(() => null);   // which chip is in each gap
    const gaps = answers.map((_, i) => el("button", { className: "gap", onclick: () => { filled[i] = null; draw(); } }));
    const chips = bank.map((word, i) => el("button", { className: "chip", onclick: () => { filled[filled.indexOf(null)] = i; draw(); } }, word));
    const check = el("button", { id: "check", className: "go", onclick: finishUp }, "Check");
    function draw() {
        gaps.forEach((gap, i) => {
            const word = filled[i] === null ? "" : bank[filled[i]];
            gap.textContent = word || "\u00a0";
            gap.classList.toggle("filled", word !== "");
            gap.ariaLabel = `Gap ${i + 1}, ${word || "empty"}`;
        });
        const full = !filled.includes(null);
        chips.forEach((chip, i) => { chip.disabled = full || filled.includes(i); });
        check.disabled = !full;
    }
    function hint() {   // put one right word in
        const i = answers.findIndex((a, n) => filled[n] === null || bank[filled[n]] !== a);
        if (i === -1) return;
        const chip = bank.indexOf(answers[i]);
        const used = filled.indexOf(chip);
        if (used !== -1) filled[used] = null;
        filled[i] = chip;
        draw();
    }
    function finishUp() {
        const given = filled.map((i) => bank[i]);
        const correct = sameList(given, answers);
        gaps.forEach((gap, i) => { gap.disabled = true; gap.classList.add(given[i] === answers[i] ? "yes" : "no"); });
        bankRow.remove();
        verdict(item, correct, correct ? null : theCode(item), watchRun(item.code));
    }
    const snip = el("div", { className: "snip" });
    parts.forEach((part, i) => snip.append(part, gaps[i] ?? ""));
    const bankRow = el("div", { className: "bank" }, chips);
    show(...header(item, `Your code, from ${item.repo}`, `Fill the gaps in ${item.name}`), el("div", { className: "card" }, snip), bankRow, check, hintButton(hint));
    draw();
}

// Put the lines in order
function order(item, { before, after, answer, mixed }) {
    if (item.build) { answer = [...before, ...answer, ...after]; before = []; after = []; mixed = shuffle(answer); }
    const chosen = [];
    const built = el("div", { className: "rows built" });
    const pool = el("div", { className: "rows" });
    const check = el("button", { id: "check", className: "go", onclick: finishUp }, "Check");
    const row = (i, onclick) => el("button", { className: "row", onclick }, mixed[i]);
    function draw() {
        built.replaceChildren(...chosen.map((i) => row(i, () => { chosen.splice(chosen.indexOf(i), 1); draw(); })));
        pool.replaceChildren(...mixed.map((_, i) => i).filter((i) => !chosen.includes(i)).map((i) => row(i, () => { chosen.push(i); draw(); })));
        check.disabled = chosen.length !== mixed.length;
    }
    function hint() {   // take back any wrong lines, then place the next one
        const good = chosen.findIndex((c, n) => mixed[c] !== answer[n]);
        if (good !== -1) chosen.splice(good);
        const line = mixed.findIndex((text, i) => text === answer[chosen.length] && !chosen.includes(i));
        if (line !== -1) chosen.push(line);
        draw();
        return chosen.length < mixed.length;   // keep the button
    }
    function finishUp() {
        const given = chosen.map((i) => mixed[i]);
        [...built.children].forEach((node, i) => { node.disabled = true; node.classList.add(given[i] === answer[i] ? "yes" : "no"); });
        const correct = sameList(given, answer);
        title.remove(); pool.remove();
        verdict(item, correct, item.why ? el("p", {}, item.why) : null, correct ? null : theCode(item), watchRun(item.build ?? item.code));
    }
    const title = el("h2", {}, "Tap the next line");
    show(...header(item, item.build ? item.title : `Your code, from ${item.repo}`, item.ask ?? `Put ${item.name} back in order`),
        el("div", { className: "card" }, before.length ? el("pre", {}, before.join("\n")) : null, built, after.length ? el("pre", {}, after.join("\n")) : null),
        title, pool, check, hintButton(hint, "Place a line for me"));
    draw();
}

// Write it from memory, then judge it yourself
function recall(item) {
    const answer = el("div");
    const reveal = el("button", { id: "check", className: "go", onclick: () => {
        reveal.remove();
        document.getElementById("hint")?.remove();
        answer.append(codeCard(item.code), watchRun(item.code) ?? "",
            el("p", { className: "teach" }, "Did yours do the same job? It doesn't have to match word for word."),
            el("div", { className: "pair" },
                el("button", { className: "plain", onclick: () => { record(item, false); next(); } }, "Not yet"),
                el("button", { className: "go", onclick: () => { record(item, true); next(); } }, "Yes")));
        answer.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } }, "Show my code");
    const lines = item.code.split("\n");
    const seen = el("pre", {}, lines[0]);
    let shown = 1;
    show(...header(item, `Your code, from ${item.repo}/${item.path}`, `Rebuild ${item.name} from memory`),
        el("div", { className: "card" }, seen),
        el("textarea", { id: "attempt", ariaLabel: "Your attempt", autocapitalize: "off", spellcheck: false, placeholder: "Type it, write it on paper, or say it out loud" }),
        reveal, hintButton(() => { shown += 1; seen.textContent = lines.slice(0, shown).join("\n"); return shown < lines.length; }, "Show one more line"), answer);
}

// Pick an answer
function choose(item) {
    const options = shuffle(item.options);
    const buttons = options.map((text) => el("button", { className: "row words", onclick: () => {
        const correct = text === item.options[0];
        buttons.forEach((b, i) => { b.disabled = true; if (options[i] === item.options[0]) b.classList.add("yes"); });
        if (!correct) buttons[options.indexOf(text)].classList.add("no");
        verdict(item, correct, el("p", {}, item.why));
    } }, text));
    const hint = () => { shuffle(buttons.filter((_, i) => options[i] !== item.options[0])).slice(0, 2).forEach((b) => { b.disabled = true; b.classList.add("out"); }); };
    show(...header(item, item.found ? `You used this in ${item.found.repo}` : item.title, item.ask), codeCard(item.found?.line ?? item.code),
        el("div", { className: "rows" }, buttons), hintButton(hint, "Take two away"));
}

// Work it out and type it
function typed(item) {
    const input = el("input", { id: "answer", type: "text", ariaLabel: "Your answer", placeholder: "Your answer", autocapitalize: "off", autocomplete: "off", spellcheck: false });
    const form = el("form", { onsubmit: (event) => {
        event.preventDefault();
        if (input.value.trim() === "" || input.disabled) return;
        input.disabled = true;
        const correct = sameText(input.value, item.answer);
        input.classList.add(correct ? "yes" : "no");
        document.querySelector(".tracer")?.remove();
        verdict(item, correct, el("p", {}, correct ? item.why : `The answer is ${item.answer}. ${item.why}`), item.code ? watchRun(item.code) : null);
    } }, input, el("button", { id: "check", className: "go", type: "submit" }, "Check"));
    show(...header(item, item.title, item.ask), codeCard(item.code), form,
        item.code && canWatch(item.code) ? hintButton(() => { form.after(makeTracer(item.code, { hideEnd: true })); }, "Step through it with me") : null);
}

// Find the line with the bug. It crawls about until you do.
function bugHunt(item) {
    const lines = item.code.split("\n");
    const rows = lines.map((text, i) => el("button", { className: "bugline", onclick: () => {
        const correct = i === item.bug;
        rows.forEach((r) => { r.disabled = true; });
        rows[item.bug].classList.add("yes");
        if (!correct) rows[i].classList.add("no");
        rows[item.bug].append(drawing("crawler caught", `<svg viewBox="-24 -44 48 48" aria-hidden="true"><g class="actor">${draw(["bug"])}${draw(["jar"])}</g></svg>`));
        loose.remove();
        verdict(item, correct, el("p", {}, item.why));
    } }, el("code", {}, text)));
    const loose = drawing("crawler", `<svg viewBox="-22 -30 44 34" aria-hidden="true"><g class="actor">${draw(["bug"])}</g></svg>`);
    const hint = () => { shuffle(rows.filter((_, i) => i !== item.bug)).slice(0, Math.ceil((lines.length - 1) / 2)).forEach((r) => { r.disabled = true; r.classList.add("out"); }); };
    show(...header(item, `${item.title}: bug hunt`, item.ask), el("div", { className: "card hunt" }, loose, rows), hintButton(hint, "Rule some out"));
}

function game(item) {
    const place = el("div", { className: "game" });
    show(...header(item, item.title, item.ask), place);
    GAMES[item.game](place, (won) => verdict(item, won, el("p", {}, item.why)));
}

// Cherry blossom for the end of a session
function petals() {
    return el("div", { className: "petals", ariaHidden: "true" }, Array.from({ length: 30 }, () => el("i", { style:
        `left:${Math.random() * 100}%;--drift:${Math.random() * 160 - 80}px;--spin:${Math.random() * 720}deg;--time:${3 + Math.random() * 3}s;--wait:${Math.random() * 2}s` })));
}

function finish() {
    const { right, total, lessonKey, missed } = session;
    if (lessonKey) {
        justLearned = lessonKey;
        if (!state.learned.includes(lessonKey)) { state.learned.push(lessonKey); rebuild(); save(); }
    }
    const [kanji, kana, romaji, meaning] = JAPANESE[(state.days.length + state.learned.length) % JAPANESE.length];
    show(petals(),
        drawing("banner", picture("field", [[90, 206, 1, "cheer", "person", "amara"], [150, 206, 1, "cheer", "person", "kenji"], [210, 206, 1.15, "cheer", "person", "you"], [270, 206, 1, "cheer", "robot"]], "0 70 360 160")),
        el("h1", {}, lessonKey ? "Lesson finished!" : "Session finished!"),
        el("p", { className: "teach" }, `${right} of ${total} right with no help.${missed.size ? " The ones you missed come back tomorrow." : ""}${lessonKey ? " These questions will now turn up in your practice." : ""}`),
        el("div", { className: "card word" }, el("p", { className: "soft" }, "Today's word"), el("p", { className: "kanji", lang: "ja" }, kanji),
            el("p", {}, el("span", { lang: "ja" }, kana), ` (${romaji}), “${meaning}”`)),
        el("button", { id: "done", className: "go", onclick: () => go(lessonKey ? "learn" : "home") }, "Continue"));
}

// ---------- My code ----------

function code() {
    const locked = library.lessons.filter((l) => !l.found);
    const films = [...new Set(library.lessons.filter((l) => l.found).map((l) => FILM_FOR[l.key]))].filter(Boolean);
    const repos = [...new Set(library.snippets.map((s) => s.repo))];
    const level = (id) => state.cards[id] ? `level ${state.cards[id].box} of 5` : "new";
    show(el("div", { className: "top" }, el("h1", {}, "My code"), el("button", { id: "settings", className: "link", onclick: () => go("github") }, "GitHub settings")),
        el("h2", {}, "The stories behind it"),
        el("div", { className: "reel" }, films.map((key) => el("button", { className: "still", onclick: () => watchFilm(key) },
            drawing("pic", still(FILMS[key])), el("b", {}, FILMS[key].title)))),
        ...repos.flatMap((repo) => [el("h2", {}, repo), ...library.snippets.filter((s) => s.repo === repo).map((s) =>
            el("details", {}, el("summary", {}, el("code", {}, s.name), el("span", {}, level(s.id))), el("p", { className: "soft" }, s.path), el("pre", {}, s.code), watchRun(s.code),
                el("button", { className: "go", onclick: () => begin([s]) }, "Practise this one")))]),
        locked.length ? el("h2", {}, "You'll unlock") : null,
        locked.length ? el("p", {}, `Use these in a project and a question about your own code appears: ${locked.map((l) => l.title).join(", ")}.`) : null);
}

function still(film) {
    const shot = lastPicture(film.shots[Math.min(2, film.shots.length - 1)]);
    return picture(film.place, Object.entries(film.cast).filter(([id]) => shot.at[id]).map(([id, what]) => { const [x, y, size = 1, pose = ""] = shot.at[id]; return [x, y, size, pose, ...what]; }));
}

function watchFilm(key) {
    document.body.classList.add("busy");
    delete document.body.dataset.view;
    show(el("div", { className: "top" }, el("button", { className: "close", ariaLabel: "Close", onclick: () => go("code") }, "✕"), el("b", {}, FILMS[key].title)), makeFilm(FILMS[key]),
        el("button", { className: "go", onclick: () => go("code") }, "Done"));
}

// ---------- GitHub ----------

function github(status = "") {
    const user = el("input", { id: "github-user", type: "text", value: state.user, autocapitalize: "off", autocomplete: "off", spellcheck: false,
        onchange: () => { state.user = user.value.trim(); state.repos = []; save(); } });
    const names = [...new Set([...state.chosen, ...state.repos])];
    const last = state.syncedAt ? `Last updated ${new Date(state.syncedAt).toLocaleString()}.` : "You're using the copy of your code that came with the app.";
    const note = el("p", { id: "status", role: "status" }, status || last);
    const run = (label, job) => async (event) => {
        event.target.disabled = true;
        note.textContent = label;
        let result;
        try { result = await job(); }
        catch (error) { result = error instanceof TypeError ? "Couldn't reach GitHub from here. Your saved code still works." : error.message; }
        if (screen.contains(note)) github(result);
    };
    show(el("div", { className: "top" }, el("button", { className: "close", ariaLabel: "Back", onclick: () => go("code") }, "←"), el("h1", {}, "GitHub")),
        el("p", { className: "soft" }, "The app reads public repos only. It never needs a password or token."),
        el("label", { htmlFor: "github-user" }, "Username"), user,
        el("button", { className: "plain", onclick: run("Finding your repos…", async () => {
            state.repos = (await listRepos(state.user)).map((r) => r.name);
            save();
            return `Found ${plural(state.repos.length, "repo")}. Tick the ones to practise, then get the latest code.`;
        }) }, "Find my repos"),
        el("h2", {}, "Practise from"),
        ...names.map((name) => el("label", { className: "pick" },
            el("input", { type: "checkbox", id: `repo-${name}`, checked: state.chosen.includes(name), onchange: (event) => {
                state.chosen = event.target.checked ? [...state.chosen, name] : state.chosen.filter((r) => r !== name);
                rebuild(); save(); countDue();
            } }), name)),
        el("label", { className: "pick" }, el("input", { type: "checkbox", id: "add-new", checked: state.addNew, onchange: (event) => { state.addNew = event.target.checked; save(); } }), "Add the repos on my list by themselves"),
        el("button", { id: "sync", className: "go", onclick: run("Getting your code…", sync) }, "Get the latest code"),
        note);
}

async function sync() {
    if (state.addNew) {
        // Only repos on the list. One that isn't public yet is tried again next time.
        for (const { name } of await listRepos(state.user)) {
            if (!allowed.includes(name) || state.added.includes(name) || state.chosen.includes(name)) continue;
            state.added.push(name);
            state.chosen.push(name);
        }
    }
    const files = {};
    for (const repo of state.chosen) files[repo] = await readRepo(state.user, repo);
    state.files = files;
    state.syncedAt = Date.now();
    state.reader = READER;
    rebuild();
    save();
    countDue();
    return `Up to date: ${plural(library.snippets.length, "snippet")} from ${plural(state.chosen.length, "repo")}.`;
}

// ---------- Start ----------

// The font is a nicety, so the app never waits for it
document.head.append(el("link", { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700&display=swap" }));

for (const button of document.querySelectorAll("nav button")) button.addEventListener("click", () => go(button.dataset.view));

load();
await loadTraces();
try {
    const grown = await (await fetch("grown.json")).json();
    allowed = grown.use ?? [];
    addGrown(grown);
} catch { /* the built-in lessons still work */ }
if (Object.keys(state.files).length === 0) {
    try { state.files = await (await fetch("snapshot.json")).json(); } catch { message = "Open the GitHub settings to get your code."; }
}
rebuild();
go("learn");

// Look for new code once a day, quietly. Offline, the saved copy is used.
if (navigator.onLine && (state.reader < READER || Date.now() - (state.syncedAt ?? 0) > 24 * 60 * 60 * 1000)) {
    sync().then(() => { if (document.body.dataset.view === "home") home(); }).catch(() => {});
}

// The service worker keeps the app working with no internet.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
