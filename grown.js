// Lessons that were written from my own repos. They live in grown.json as plain data,
// so new ones can be added without touching any code. GROWING.md says how to write one.
import { ART, PLACES } from "./art.js";
import { COURSE, allLessons } from "./course.js";
import { FILMS } from "./films.js";
import { KINDS, LOOKS } from "./rig.js";

const TINTS = ["white", "blue", "green", "red", "yellow"];
const POSES = ["sad", "cheer", "work", "point", "think", "sleep", "shake", "jump", "fly", "faint", "tiltl", "tiltr", "halt", "open", "ticked"];
const text = (t, max) => typeof t === "string" && t.trim() !== "" && t.length <= max;
const number = (v, low, high) => typeof v === "number" && v >= low && v <= high;
const colour = (c) => c === undefined || /^#[0-9a-f]{6}$/i.test(c);

function checkCast(id, what, say) {
    const [type, a, b, c] = Array.isArray(what) ? what : [];
    if (type === "person" || type === "dev") return Object.hasOwn(LOOKS, a) || say(`${id}: there's nobody called ${a}`);
    if (type === "robot") return (colour(a) && [undefined, "captain"].includes(b)) || say(`${id}: a robot needs a colour, then maybe "captain"`);
    if (type === "pod") return (colour(a) && (b === undefined || /^[\w.]{1,4}$/.test(b))) || say(`${id}: a pod needs a colour, then a label of up to 4 letters`);
    if (type === "card") return (text(a, 26) && TINTS.includes(b ?? "white") && (c === undefined || number(c, 10, 18))) || say(`${id}: a card needs up to 26 letters, a tint and a size from 10 to 18`);
    if (type === "label") return (text(a, 30) && (b === undefined || number(b, 10, 18))) || say(`${id}: a label needs up to 30 letters`);
    if (type === "vault") return text(a, 12) || say(`${id}: a vault needs up to 12 letters`);
    if (type === "door") return number(a, 0, 999) || say(`${id}: a door needs a number`);
    if (type === "belt" || type === "frame") return number(a, 60, 330) || say(`${id}: needs a width from 60 to 330`);
    if (!Object.hasOwn(ART, type ?? "") && !KINDS.includes(type)) return say(`${id}: there's no drawing called ${type}`);
    return colour(a) || say(`${id}: that isn't a colour`);
}

function checkStory(story, say) {
    if (!text(story.title, 44)) say("the story needs a title");
    if (!Object.hasOwn(PLACES, story.place)) say(`there's no place called ${story.place}`);
    const cast = story.cast ?? {};
    for (const [id, what] of Object.entries(cast)) checkCast(id, what, say);
    if (!Array.isArray(story.shots) || story.shots.length < 3 || story.shots.length > 8) return say("a story needs 3 to 8 shots");
    story.shots.forEach((shot, i) => {
        if (!text(shot.say, 170)) say(`shot ${i}: needs a caption of up to 170 letters`);
        const here = new Set();
        for (const beat of [shot, ...(shot.then ?? [])]) {
            for (const id of beat.off ?? []) if (!here.delete(id)) say(`shot ${i}: ${id} leaves before arriving`);
            for (const [id, at] of Object.entries(beat.at ?? {})) {
                if (!Object.hasOwn(cast, id)) { say(`shot ${i}: ${id} isn't in the cast`); continue; }
                here.add(id);
                const [x, y, size = 1, pose = ""] = Array.isArray(at) ? at : [];
                if (!number(x, 10, 350) || !number(y, 15, 245) || !number(size, .3, 1.8)) say(`shot ${i}: ${id} is off the picture`);
                if (typeof pose !== "string" || pose.split(" ").some((p) => p && !POSES.includes(p))) say(`shot ${i}: ${id} has an unknown pose`);
            }
            for (const [id, words] of Object.entries(beat.talk ?? {})) {
                if (!here.has(id) || !KINDS.includes(cast[id]?.[0])) say(`shot ${i}: ${id} can't talk`);
                if (!text(words, 60) || words.split("|").some((row) => row.length > 24)) say(`shot ${i}: ${id} says too much for one bubble`);
            }
            if (beat.cam && !(number(beat.cam[0], 0, 360) && number(beat.cam[1], 0, 250) && number(beat.cam[2], 1, 1.8))) say(`shot ${i}: the camera is out of range`);
        }
        if (here.size === 0) say(`shot ${i}: nobody is there`);
    });
}

// Returns everything that's wrong with a lesson. An empty list means it's good.
export function problemsWith(lesson) {
    const found = [], say = (words) => { found.push(words); };
    try {
        if (!/^[a-z][a-z0-9-]{1,30}$/.test(lesson.key ?? "")) say("key must be short, in small letters");
        if (!text(lesson.glyph, 5)) say("glyph must be 1 to 5 letters");
        if (!text(lesson.title, 32)) say("title must be 1 to 32 letters");
        if (!text(lesson.from?.repo, 60) || !text(lesson.from?.path, 120)) say("from must name the repo and the file");
        if (!Array.isArray(lesson.teach) || lesson.teach.length < 1 || lesson.teach.length > 3 || !lesson.teach.every((t) => text(t, 260))) say("teach must be 1 to 3 short paragraphs");
        if (lesson.code !== undefined && (!text(lesson.code, 900) || lesson.code.split("\n").length > 20)) say("code must be 20 lines or fewer");
        if (lesson.watch || lesson.game || lesson.film) say("watch, game and film are only for the built-in lessons");
        if (!Array.isArray(lesson.questions) || lesson.questions.length < 3 || lesson.questions.length > 5) say("there must be 3 to 5 questions");
        for (const q of lesson.questions ?? []) {
            if (!text(q.ask, 220) || !text(q.why, 260)) say("every question needs ask and why");
            const kinds = ["options", "answer", "bug", "build"].filter((k) => q[k] !== undefined);
            if (kinds.length !== 1) say(`${q.ask}: needs exactly one of options, answer, bug or build`);
            if (q.options && (new Set(q.options).size !== 4 || q.options.length !== 4 || !q.options.every((o) => text(o, 90)))) say(`${q.ask}: needs 4 different options`);
            if (q.answer !== undefined && !text(q.answer, 40)) say(`${q.ask}: the answer must be short text`);
            if (q.bug !== undefined && !(Number.isInteger(q.bug) && q.bug >= 0 && q.bug < (q.code ?? "").split("\n").length)) say(`${q.ask}: bug must be a line number, from 0`);
            if (q.build !== undefined && (!text(q.build, 500) || q.build.split("\n").length < 4)) say(`${q.ask}: build needs at least 4 lines`);
        }
        if (lesson.story) checkStory(lesson.story, say);
    } catch (error) { say(`it has the wrong shape: ${error.message}`); }
    return found;
}

// Puts the good ones at the start of the path. A broken one is left out, so it can't break the app.
export function addGrown(data) {
    const taken = new Set(allLessons().map((l) => l.key));
    const lessons = [];
    for (const lesson of data?.lessons ?? []) {
        if (taken.has(lesson?.key) || problemsWith(lesson ?? {}).length) continue;
        taken.add(lesson.key);
        const { story, ...rest } = lesson;
        if (story) { rest.film = `grown-${lesson.key}`; FILMS[rest.film] = story; }
        lessons.push(rest);
    }
    if (lessons.length) COURSE.unshift({ track: "From your projects", place: "office", hue: "dusk", crew: [["person", "you"], ["robot", "#8ff0d0"]], lessons });
    return lessons.length;
}
