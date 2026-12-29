// Plays a film. CSS moves everyone; this file only says where they should be.
import { PLACES, draw } from "./art.js";

const NS = "http://www.w3.org/2000/svg";
const WALKERS = new Set(["person", "robot", "bug", "dev"]);
const HEIGHT = { dev: 84, robot: 70, person: 68, bug: 32 };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const ICONS = {
    back: "M15 5l-7 7 7 7", next: "M9 5l7 7-7 7", pause: "M9 5v14M15 5v14", play: "M8 5l11 7-11 7z", again: "M5 12a7 7 0 1 0 2-5M7 3v4h4",
};
export const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}" fill="${name === "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function group(parent, className) {
    const node = document.createElementNS(NS, "g");
    if (className) node.setAttribute("class", className);
    parent.append(node);
    return node;
}

export function makeFilm(film, onEnd) {
    const box = document.createElement("section");
    box.className = "film";
    box.setAttribute("aria-label", film.title);
    box.innerHTML = `<div class="shots">${film.shots.map(() => "<i><b></b></i>").join("")}</div>
        <div class="screen"><svg viewBox="0 0 360 250" aria-hidden="true"><g class="cam">${PLACES[film.place]}<g class="cast"></g><g class="bubbles"></g></g></svg></div>
        <p class="say" role="status"></p>
        <div class="remote"><button class="round" aria-label="Back">${icon("back")}</button><button class="round big" aria-label="Pause"></button><button class="round" aria-label="Next">${icon("next")}</button></div>`;
    const cam = box.querySelector(".cam");
    const cast = box.querySelector(".cast");
    const bubbles = box.querySelector(".bubbles");
    const say = box.querySelector(".say");
    const bars = [...box.querySelectorAll(".shots i")];
    const [back, play, next] = box.querySelectorAll("button");

    const actors = {};
    for (const [id, what] of Object.entries(film.cast)) {
        const spot = group(cast, "spot off");
        const actor = group(spot, "actor");
        actor.innerHTML = draw(what);
        actors[id] = { spot, actor, type: what[0], at: null };
    }

    let shot = 0, middle = 180, playing = false, timer, walkTimer;
    const last = film.shots.length - 1;

    function show(to) {
        shot = to;
        const now = film.shots[shot];
        say.textContent = now.say;
        const [cx, cy, zoom] = now.cam ?? [180, 125, 1];
        // Keep the edges of the picture outside the view
        middle = Math.min(Math.max(cx, 180 / zoom), 360 - 180 / zoom);
        const level = Math.min(Math.max(cy, 125 / zoom), 250 - 125 / zoom);
        cam.style.transform = `translate(${180 - middle * zoom}px, ${125 - level * zoom}px) scale(${zoom})`;
        for (const [id, a] of Object.entries(actors)) {
            const at = now.at[id];
            a.spot.classList.toggle("off", !at);
            if (!at) { a.at = null; continue; }
            const [x, y, size = 1, pose = ""] = at;
            const moved = a.at && Math.abs(a.at[0] - x) > 6;
            if (!a.at) a.spot.style.transition = "none";
            a.spot.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
            if (!a.at) { a.spot.getBoundingClientRect(); a.spot.style.transition = ""; }
            a.actor.setAttribute("class", `actor ${pose}${moved && WALKERS.has(a.type) ? " walk" : ""}`);
            a.at = at;
        }
        clearTimeout(walkTimer);
        walkTimer = setTimeout(() => { for (const a of Object.values(actors)) a.actor.classList.remove("walk"); }, 900);
        speak(now);
        bars.forEach((bar, i) => { bar.className = i < shot ? "seen" : i === shot ? "now" : ""; });
        back.disabled = shot === 0;
        next.disabled = shot === last;
        remote();
    }

    function speak(now) {
        bubbles.replaceChildren();
        // Boxes that a bubble mustn't cover: the paper cards, then the bubbles before it
        const taken = Object.entries(now.at).filter(([id]) => film.cast[id][0] === "card").map(([id, [x, y, size = 1]]) => {
            const [, text, , font = 13] = film.cast[id];
            return { x, y, w: (text.length * font * 0.61 + 16) * size, h: font * 2 * size };
        });
        for (const [id, text] of Object.entries(now.talk ?? {})) {
            const [x, y, size = 1] = now.at[id];
            const rows = text.split("|");
            const w = Math.max(...rows.map((r) => r.length)) * 7.4 + 20;
            const h = rows.length * 15 + 12;
            const zoom = now.cam?.[2] ?? 1, half = 180 / zoom;
            const left = Math.min(Math.max(x - w / 2, middle - half + 5), middle + half - w - 5);
            let top = y - HEIGHT[film.cast[id][0]] * size - h - 9;
            for (let tries = 0; tries < 6; tries++) {
                const hit = taken.find((t) => Math.abs(t.x - left - w / 2) < (t.w + w) / 2 && Math.abs(t.y - top - h / 2) < (t.h + h) / 2 + 2);
                if (hit) top = hit.y - hit.h / 2 - h - 9;
            }
            taken.push({ x: left + w / 2, y: top + h / 2, w, h });
            const node = group(bubbles, "bubble");
            node.innerHTML = `<path d="M${x - 5} ${top + h - 1}h10l-5 9z" fill="#fff"/><rect x="${left}" y="${top}" width="${w}" height="${h}" rx="11" fill="#fff"/>`;
            rows.forEach((row, i) => {
                const t = document.createElementNS(NS, "text");
                t.setAttribute("x", left + w / 2);
                t.setAttribute("y", top + 18 + i * 15);
                t.setAttribute("text-anchor", "middle");
                t.setAttribute("font-size", "13");
                t.textContent = row;
                node.append(t);
            });
        }
    }

    function remote() {
        const ended = shot === last && !playing;
        play.innerHTML = icon(playing ? "pause" : ended ? "again" : "play");
        play.setAttribute("aria-label", playing ? "Pause" : ended ? "Play again" : "Play");
        box.classList.toggle("playing", playing);
        if (shot === last) onEnd?.();
    }

    function wait() {
        const ms = 1900 + film.shots[shot].say.length * 48;   // time to read the caption
        bars[shot].style.setProperty("--ms", `${ms}ms`);
        timer = setTimeout(() => {
            if (!box.isConnected) return;
            if (shot === last) { playing = false; remote(); return; }
            show(shot + 1);
            wait();
        }, ms);
    }
    const start = () => { playing = true; remote(); wait(); };
    const stop = () => { clearTimeout(timer); playing = false; remote(); };

    back.addEventListener("click", () => { stop(); show(shot - 1); });
    next.addEventListener("click", () => { stop(); show(shot + 1); });
    play.addEventListener("click", () => {
        if (playing) return stop();
        if (shot === last) show(0);
        start();
    });

    show(0);
    if (!reduced()) start();
    return box;
}
