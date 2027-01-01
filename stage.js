// Plays a film. Every frame it moves the camera, the people and the props;
// rig.js bends their arms and legs to match.
import { LAYERS, VIGNETTE, draw } from "./art.js";
import { calm, everyFrame, stateOf } from "./rig.js";

const NS = "http://www.w3.org/2000/svg";
const WALKERS = new Set(["person", "robot", "bug"]);
const ALIVE = new Set(["person", "robot", "bug", "dev", "pod"]);
const PAPER = new Set(["card", "label", "balloon", "glass", "shaker", "frame"]);   // these float instead of standing
const HEIGHT = { dev: 98, robot: 78, person: 82, bug: 32, pod: 56 };
const DEPTH = { far: .45, mid: .72, near: 1 };
const GRAVITY = 420;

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

const clamp = (v, low, high) => Math.min(Math.max(v, low), high);
const ease = (k) => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
const spring = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;      // goes a little too far, then comes back
const bounce = (k) => k < .6 ? (k / .6) ** 2 : k < .85 ? 1 - .12 * (1 - ((k - .725) / .125) ** 2) : 1 - .03 * (1 - ((k - .925) / .075) ** 2);
const has = (pose, word) => pose.split(" ").includes(word);

// The picture at the end of a shot, with its later beats included
export function lastPicture(shot) {
    return (shot.then ?? []).reduce((now, beat) => ({ ...now, ...beat, at: { ...now.at, ...beat.at } }), shot);
}

// ---------- Dust, sparks and confetti ----------

function makeBits(layer) {
    const bits = [];
    return {
        add(x, y, count, make) {
            if (calm()) return;
            for (let i = 0; i < count && bits.length < 90; i++) {
                const bit = { x, y, vx: 0, vy: 0, g: 0, age: 0, life: 1, size: 3, color: "#fff", grow: 0, spin: 0, ...make(i) };
                bit.node = document.createElementNS(NS, bit.spin ? "rect" : "circle");
                if (bit.spin) { bit.node.setAttribute("width", bit.size * 1.5); bit.node.setAttribute("height", bit.size); } else bit.node.setAttribute("r", bit.size);
                bit.node.setAttribute("fill", bit.color);
                layer.append(bit.node);
                bits.push(bit);
            }
        },
        step(dt) {
            for (let i = bits.length - 1; i >= 0; i--) {
                const b = bits[i];
                b.age += dt;
                if (b.age > b.life) { b.node.remove(); bits.splice(i, 1); continue; }
                b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * 1.2;
                b.node.setAttribute("transform", `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${(b.spin * b.age).toFixed(0)}) scale(${(1 + b.grow * b.age).toFixed(2)})`);
                b.node.setAttribute("opacity", Math.min(1, 2.5 * (1 - b.age / b.life)).toFixed(2));
            }
        },
        clear() { bits.splice(0).forEach((b) => b.node.remove()); },
    };
}
const rand = (a, b) => a + Math.random() * (b - a);
const PARTY = ["#ffd75e", "#ff7352", "#7fd6f5", "#7dffc6", "#ff9fb8", "#8f5fe0"];
const dust = (power = 1) => () => ({ vx: rand(-36, 36) * power, vy: rand(-22, -4) * power, size: rand(1.5, 3.4), life: rand(.35, .7), color: "#fff", grow: 1.2 });
const confetti = () => () => ({ vx: rand(-95, 95), vy: rand(-190, -60), g: GRAVITY * .55, size: rand(2.6, 4.6), life: rand(1.2, 2.1), color: PARTY[Math.floor(rand(0, 6))], spin: rand(-500, 500) || 90 });
const sparks = () => () => ({ vx: rand(-80, 80), vy: rand(-120, -20), g: GRAVITY * .7, size: rand(1.2, 2.4), life: rand(.3, .7), color: PARTY[Math.floor(rand(0, 2))] });
const smoke = () => () => ({ x: rand(-5, 5), vx: rand(-14, 14), vy: rand(18, 46), size: rand(3, 6), life: rand(.5, 1), color: "#fff", grow: 1.6 });

// ---------- The player ----------

export function makeFilm(film, onEnd) {
    const box = document.createElement("section");
    box.className = "film";
    box.setAttribute("aria-label", film.title);
    const place = LAYERS[film.place];
    box.innerHTML = `<div class="shots">${film.shots.map(() => "<i><b></b></i>").join("")}</div>
        <div class="screen"><svg viewBox="0 0 360 250" aria-hidden="true">${Object.keys(DEPTH).map((d) => `<g class="layer" data-depth="${DEPTH[d]}">${place[d]}</g>`).join("")}<g class="layer world ${film.place}" data-depth="1"><g class="cast"></g><g class="bits"></g><g class="bubbles"></g></g>${VIGNETTE}</svg></div>
        <p class="say" role="status"></p>
        <div class="remote"><button class="round" aria-label="Back">${icon("back")}</button><button class="round big" aria-label="Pause"></button><button class="round" aria-label="Next">${icon("next")}</button></div>`;
    const layers = [...box.querySelectorAll(".layer")].map((node) => ({ node, depth: Number(node.dataset.depth) }));
    const cast = box.querySelector(".cast");
    const bubbles = box.querySelector(".bubbles");
    const bits = makeBits(box.querySelector(".bits"));
    const say = box.querySelector(".say");
    const bars = [...box.querySelectorAll(".shots i")];
    const [back, play, next] = box.querySelectorAll("button");

    const actors = Object.entries(film.cast).map(([id, what], i) => {
        const spot = group(cast, "spot"), stick = group(spot), actor = group(spot, "actor");
        actor.innerHTML = draw(what);
        spot.style.display = "none";
        return { id, what, type: what[0], spot, stick, actor, rig: actor.querySelector(".rig"), seed: i * 1.7, on: false, x: 0, y: 0, size: 1, tilt: 0, pose: "", move: null, look: 0, holds: null };
    });
    const who = Object.fromEntries(actors.map((a) => [a.id, a]));

    const last = film.shots.length - 1;
    const view = { x: 180, y: 125, zoom: 1, tx: 180, ty: 125, tz: 1 };
    let shot = 0, playing = false, timer, beats = [], clock = 0, lines = [], seen = false, now = null;

    // ---------- Where everyone should be ----------

    function enter(a, x, y, first, order) {
        const walks = WALKERS.has(a.type) && a.type !== "bug";
        const side = x < 130 ? -1 : x > 230 ? 1 : 0;
        a.on = true;
        a.spot.style.display = "";
        if (walks && side && view.tz < 1.2) return { kind: "walk", x0: side < 0 ? -34 : 394, y0: y, wait: first ? .05 * order : .1 };
        return { kind: a.type === "parcel" || a.type === "crate" ? "drop" : "pop", x0: x, y0: y, wait: first && !ALIVE.has(a.type) && !PAPER.has(a.type) ? 0 : .12 + .07 * order, still: first && !PAPER.has(a.type) && !walks };
    }

    function place_(picture, first) {
        now = picture;
        let order = 0;
        for (const a of actors) {
            const at = picture.at[a.id];
            if (!at) { leave(a); continue; }
            const [x, y, size = 1, pose = ""] = at;
            const was = { x: a.x, y: a.y, size: a.size };
            let move = null;
            if (!a.on || a.leaving) {
                a.leaving = false;
                move = enter(a, x, y, first, order++);
                was.x = move.x0; was.y = move.y0; was.size = size;
            } else if (Math.hypot(a.goal[0] - x, a.goal[1] - y) > 1 || a.goal[2] !== size) {
                const far = Math.hypot(x - a.x, y - a.y), walks = WALKERS.has(a.type);
                move = has(pose, "jump") ? { kind: "jump" } : has(pose, "fly") ? { kind: "launch" }
                    : walks && Math.abs(y - a.y) < 16 ? { kind: "walk" } : walks ? { kind: "jump" }
                    : far < 2 ? { kind: "slide" } : { kind: PAPER.has(a.type) ? "arc" : a.type === "parcel" && Math.abs(y - a.y) < 3 || ["belt", "server", "desk", "ship", "db", "lamp", "door", "shelf", "vault", "grinder", "house"].includes(a.type) ? "slide" : "arc", wait: .05 * order++ };
            }
            a.goal = [x, y, size];
            if (move) {
                const far = Math.hypot(x - was.x, y - was.y);
                const time = { walk: clamp(far / (92 * size), .4, 1.7), jump: .75, launch: 1.5, arc: clamp(far / 200, .5, .9), slide: clamp(far / 90, .5, 1.3), pop: .5, drop: .6 }[move.kind];
                a.move = { wait: 0, ...move, ...was, x1: x, y1: y, size1: size, time, at: 0 };
                if (has(pose, "jump") && !move.x0) a.move.x = a.x;
                if (has(pose, "jump") && move.kind === "pop") Object.assign(a.move, { kind: "jump", time: .8, x: x + 46, y, size: .3, wait: .25 });
                if (move.still) { a.move = null; }
            }
            if (!a.move) [a.x, a.y, a.size] = [x, y, size];
            a.pose = pose;
            if (calm()) { a.move = null; [a.x, a.y, a.size] = [x, y, size]; }
        }
        carry(picture);
        gaze(picture);
    }

    function leave(a) {
        if (!a.on || a.leaving) return;
        a.leaving = true;
        const walks = WALKERS.has(a.type) && a.type !== "bug" && (a.x < 130 || a.x > 230) && view.tz < 1.2;
        const x1 = walks ? (a.x < 180 ? -40 : 400) : a.x;
        a.move = { kind: walks ? "walk" : "shrink", x: a.x, y: a.y, size: a.size, x1, y1: a.y, size1: a.size, time: walks ? clamp(Math.abs(x1 - a.x) / 130, .4, 1) : .28, wait: 0, at: 0 };
        a.pose = "";
        if (calm()) gone(a);
    }
    function gone(a) { a.on = a.leaving = false; a.move = null; a.spot.style.display = "none"; }

    // A card right above somebody's head becomes a sign that they hold up
    function carry(picture) {
        for (const a of actors) { a.holds = null; a.heldBy = null; }
        for (const card of actors) {
            const at = picture.at[card.id];
            if (card.type !== "card" || !at || at[1] < 99 || at[1] > 118 || at[3]) continue;
            const holder = actors.find((a) => {
                const spot = picture.at[a.id];
                return spot && !a.holds && (a.type === "person" || a.type === "robot") && !has(spot[3] ?? "", "sad") && spot[1] > 190 && Math.abs(spot[0] - at[0]) <= 24 && (spot[2] ?? 1) <= 1.05 && !picture.talk?.[a.id];
            });
            if (holder) { holder.holds = card; card.heldBy = holder; }
        }
    }

    // Everyone looks at whoever is speaking, or at whatever just arrived
    function gaze(picture) {
        const talkers = Object.keys(picture.talk ?? {}).map((id) => who[id]);
        const alive = actors.filter((a) => picture.at[a.id] && ALIVE.has(a.type));
        const moved = actors.filter((a) => a.move && picture.at[a.id] && !a.leaving);
        for (const a of alive) {
            const x = picture.at[a.id][0];
            const others = alive.filter((b) => b !== a).sort((p, q) => Math.abs(picture.at[p.id][0] - x) - Math.abs(picture.at[q.id][0] - x));
            const target = talkers.find((t) => t !== a) ?? (talkers.includes(a) ? others[0] : moved.find((m) => m !== a)) ?? others[0];
            a.look = target ? clamp((picture.at[target.id][0] - x) / 90, -.8, .8) * (has(picture.at[a.id][3] ?? "", "cheer") ? .3 : 1) : 0;
        }
    }

    // ---------- Moving, one frame at a time ----------

    function step(a, dt) {
        const m = a.move;
        let squash = 0, tilt = 0, walk = 0, air = 0, dx = 0;
        if (m) {
            m.at += dt;
            const k = clamp((m.at - m.wait) / m.time, 0, 1), from = a.x;
            const started = m.at >= m.wait;
            const along = m.kind === "walk" ? (k < .15 ? k * k / .255 : k > .85 ? 1 - (1 - k) ** 2 / .255 : (k - .075) / .85) : m.kind === "launch" ? k * k * k : ease(k);
            a.x = m.x + (m.x1 - m.x) * along; a.y = m.y + (m.y1 - m.y) * along; a.size = m.size + (m.size1 - m.size) * along;
            dx = a.x - from;
            if (m.kind === "walk") walk = k > 0 && k < 1 ? clamp(Math.sign(m.x1 - m.x) * Math.min(1, k * 8, (1 - k) * 8), -1, 1) : 0;
            if (m.kind === "jump") {
                air = k > 0 && k < 1 ? 1 : 0;
                a.y -= Math.sin(k * Math.PI) * 44;
                squash = k < .12 && started ? -(k / .12) * .2 : 0;
                tilt = (m.x1 - m.x) * .25 * Math.sin(k * Math.PI);
            }
            if (m.kind === "arc") { a.y -= Math.sin(k * Math.PI) * Math.min(26, Math.hypot(m.x1 - m.x, m.y1 - m.y) * .3); tilt = clamp((m.x1 - m.x) * .12, -14, 14) * Math.sin(k * Math.PI); }
            if (m.kind === "pop") { a.size = started ? m.size1 * Math.max(.01, spring(k)) : .001; tilt = (1 - k) * -10; }
            if (m.kind === "drop") { a.y = m.y1 - (1 - bounce(k)) * 90; a.size = started ? m.size1 : .001; }
            if (m.kind === "shrink") { a.size = m.size * Math.max(.001, 1 - k * k); }
            if (m.kind === "launch") { tilt = 0; if (Math.random() < .7) bits.add(a.x, a.y, 1, smoke()); }
            if (k >= 1) {
                a.move = null;
                if (a.leaving) return gone(a);
                [a.x, a.y, a.size] = a.goal;
                if (m.kind === "jump") { a.land = .22; bits.add(a.x, a.y, 7, dust()); }
                if (m.kind === "drop") { a.land = .18; bits.add(a.x, a.y, 6, dust(.9)); }
                if (m.kind === "pop" && !PAPER.has(a.type)) bits.add(a.x, a.y, 5, dust(.8));
                if (a.type === "burst") bits.add(a.x, a.y, 46, confetti());
            }
        }
        if (a.land > 0) { a.land -= dt; squash = .9 * a.land; }
        const shaking = has(a.pose, "shake");
        if (shaking && Math.random() < dt * 9) bits.add(a.x, a.y - 20 * a.size, 1, sparks());
        const still = calm();
        let x = a.x, y = a.y;
        if (!still) {
            if (shaking) { x += Math.sin(clock * 55) * 1.5; tilt += Math.sin(clock * 47) * 2.5; }
            if (has(a.pose, "fly") && !a.move) { y += Math.sin(clock * 3) * 3; x += Math.sin(clock * 40) * .6; if (Math.random() < .4) bits.add(x, a.y, 1, smoke()); }
            if (PAPER.has(a.type) && a.type !== "frame" && !a.heldBy) { y += Math.sin(clock * 1.7 + a.seed) * 1.5; tilt += Math.sin(clock * 1.1 + a.seed) * .7; }
            if (a.type === "ship") { y += Math.sin(clock * 1.3) * 1.6; tilt += Math.sin(clock * .9) * 1.2; }
            if (a.type === "glass") { x += Math.sin(clock * 2.3) * 4; y += Math.cos(clock * 1.9) * 2.5; }
            if (a.type === "person" && walk && Math.random() < dt * 5) bits.add(x - Math.sign(walk) * 6, a.y, 1, dust(.5));
        }
        if (a.rig) {
            const s = stateOf(a.rig);
            s.walk = walk; s.air = air; s.look = a.look; s.hold = Boolean(a.holds) && !a.holds.move;
            s.phase += Math.abs(dx) * .165 / Math.max(.4, a.size);
            s.talk = lines.some((l) => l.a === a && l.typing);
            if (walk) a.face = Math.sign(walk);
        }
        // A bump of leaning as people hold their signs
        if (a.heldBy?.rig && !a.move && !a.heldBy.move && !still) {
            const s = stateOf(a.heldBy.rig);
            y -= s.hop * a.heldBy.size; tilt += Math.sin(clock * 2.1 + a.seed) * 1.6;
        }
        if (has(a.pose, "tiltl")) tilt -= 9;
        if (has(a.pose, "tiltr")) tilt += 9;
        a.sx = x; a.sy = y;
        a.spot.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${tilt.toFixed(2)}) scale(${(a.size * (1 + squash)).toFixed(3)} ${(a.size * (1 - squash)).toFixed(3)})`);
        const words = `actor ${a.pose}`;
        if (a.words !== words) { a.words = words; a.actor.setAttribute("class", words); }
    }

    // The stick between a hand and its sign
    function sticks() {
        for (const a of actors) {
            const h = a.heldBy, ready = h?.rig && a.on && !a.move && !h.move && stateOf(h.rig).grip;
            if (!ready) { if (a.stuck) { a.stick.replaceChildren(); a.stuck = false; } continue; }
            if (!a.stuck) { a.stick.innerHTML = `<path stroke="#8a5a34" stroke-width="4" stroke-linecap="round"/>`; a.stuck = true; }
            const [gx, gy] = stateOf(h.rig).grip;
            const tx = (h.sx + gx * h.size - a.sx) / a.size, ty = (h.sy + gy * h.size - a.sy) / a.size;
            a.stick.firstChild.setAttribute("d", `M${clamp(tx, -30, 30).toFixed(1)} 6L${tx.toFixed(1)} ${(ty + 7).toFixed(1)}`);
            if (a.spot.nextSibling !== h.spot && a.spot.compareDocumentPosition(h.spot) & Node.DOCUMENT_POSITION_PRECEDING) cast.insertBefore(a.spot, h.spot);
        }
    }

    function camera(dt) {
        const k = calm() ? 1 : 1 - Math.exp(-dt * 2.9);
        view.x += (view.tx - view.x) * k; view.y += (view.ty - view.y) * k; view.zoom += (view.tz - view.zoom) * k;
        // A slow drift, so that the picture is never quite still
        const breath = calm() ? 0 : .012 + Math.sin(clock * .5) * .012;
        const sway = calm() ? 0 : Math.sin(clock * .37) * 2.2;
        for (const { node, depth } of layers) {
            const zoom = 1 + (view.zoom * (1 + breath) - 1) * depth;
            const x = clamp(180 + (view.x + sway - 180) * depth, 180 / zoom, 360 - 180 / zoom), y = clamp(125 + (view.y - 125) * depth, 125 / zoom, 250 - 125 / zoom);
            node.setAttribute("transform", `translate(${(180 - x * zoom).toFixed(2)} ${(125 - y * zoom).toFixed(2)}) scale(${zoom.toFixed(4)})`);
        }
    }

    // ---------- Speech bubbles ----------

    function speak(picture, wait) {
        bubbles.replaceChildren();
        lines = [];
        const zoom = view.tz, half = 180 / zoom;
        let middle = view.tx;
        // Boxes that a bubble mustn't cover: the paper cards, then the bubbles before it
        const taken = Object.entries(picture.at).filter(([id]) => ["card", "plate"].includes(who[id].type)).map(([id, [x, y, size = 1]]) => {
            if (who[id].type === "plate") return { x, y: y - 5, w: 58, h: 14 };
            const [, text, , font = 13] = film.cast[id];
            return { x, y, w: (text.length * font * 0.61 + 16) * size, h: font * 2 * size };
        });
        let highest = 999;
        for (const [id, text] of Object.entries(picture.talk ?? {})) {
            const [x, y, size = 1] = picture.at[id];
            const rows = text.split("|");
            const w = Math.max(...rows.map((r) => r.length)) * 7.4 + 22;
            const h = rows.length * 15 + 13;
            const left = clamp(x - w / 2, middle - half + 5, middle + half - w - 5);
            let top = y - HEIGHT[film.cast[id][0]] * size - h - 11;
            for (let tries = 0; tries < 6; tries++) {
                const hit = taken.find((t) => Math.abs(t.x - left - w / 2) < (t.w + w) / 2 && Math.abs(t.y - top - h / 2) < (t.h + h) / 2 + 2);
                if (hit) top = hit.y - hit.h / 2 - h - 10;
            }
            taken.push({ x: left + w / 2, y: top + h / 2, w, h });
            highest = Math.min(highest, top);
            const tail = clamp(x, left + 14, left + w - 14);
            const node = group(bubbles, "bubble");
            node.style.transformOrigin = `${tail}px ${top + h + 8}px`;
            node.innerHTML = `<rect x="${left + 1}" y="${top + 3}" width="${w}" height="${h}" rx="13" fill="#1a0a30" opacity=".18"/><path d="M${tail - 6} ${top + h - 2}h12q-2 6-5 10.500-5-3.500-7-10.500z" fill="#fff"/><rect x="${left}" y="${top}" width="${w}" height="${h}" rx="13" fill="#fff"/>`;
            const texts = rows.map((row, i) => {
                const t = document.createElementNS(NS, "text");
                t.setAttribute("x", left + w / 2); t.setAttribute("y", top + 18.5 + i * 15);
                t.setAttribute("text-anchor", "middle"); t.setAttribute("font-size", "13");
                t.textContent = row;
                node.append(t);
                return t;
            });
            const line = { a: who[id], node, texts, rows, at: -wait - lines.length * .55, length: rows.join("").length, typing: false };
            node.style.opacity = 0;
            lines.push(line);
        }
        // Tip the camera up if a bubble would be cut off
        if (highest - 7 < view.ty - 125 / zoom) view.ty = clamp(highest - 7 + 125 / zoom, 125 / zoom, 250 - 125 / zoom);
    }

    function talk(dt) {
        for (const l of lines) {
            l.at += dt;
            const k = calm() ? 1 : clamp(l.at / .32, 0, 1);
            l.node.style.opacity = k > 0 ? 1 : 0;
            l.node.style.transform = `scale(${Math.max(.01, spring(k)).toFixed(3)})`;
            l.typing = !calm() && l.at > .05 && l.at < .35 + l.length * .055;
        }
    }

    // ---------- Shots ----------

    function show(to, first = false) {
        beats.forEach(clearTimeout);
        beats = [];
        shot = to;
        const scene = film.shots[shot];
        say.textContent = scene.say;
        aim(scene);
        place_(scene, first);
        speak(scene, first ? .7 : arrival());
        (scene.then ?? []).reduce((picture, beat, i) => {
            const full = { ...picture, talk: {}, ...beat, at: { ...picture.at, ...beat.at } };
            for (const id of beat.off ?? []) delete full.at[id];
            const turn = () => { aim(full); place_(full, false); speak(full, arrival()); };
            if (calm()) turn(); else beats.push(setTimeout(() => box.isConnected && turn(), (i + 1) * 1900));
            return full;
        }, scene);
        bars.forEach((bar, i) => { bar.className = i < shot ? "seen" : i === shot ? "now" : ""; });
        back.disabled = shot === 0;
        next.disabled = shot === last;
        remote();
    }
    const arrival = () => Math.min(.9, Math.max(.2, ...actors.filter((a) => a.move && a.rig && !a.leaving).map((a) => a.move.time + a.move.wait - .25)));

    function aim(scene) {
        const [cx, cy, zoom] = scene.cam ?? [180, 125, 1];
        Object.assign(view, { tz: zoom, tx: clamp(cx, 180 / zoom, 360 - 180 / zoom), ty: clamp(cy, 125 / zoom, 250 - 125 / zoom) });
    }

    function remote() {
        const ended = shot === last && !playing;
        play.innerHTML = icon(playing ? "pause" : ended ? "again" : "play");
        play.setAttribute("aria-label", playing ? "Pause" : ended ? "Play again" : "Play");
        box.classList.toggle("playing", playing);
        if (shot === last) onEnd?.();
    }

    function wait() {
        const scene = film.shots[shot];
        // Time to read the caption, and to see every beat
        const ms = Math.max(2300 + scene.say.length * 50, 2600 + (scene.then?.length ?? 0) * 1900);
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
        if (shot === last) { actors.forEach(gone); bits.clear(); show(0, true); }
        start();
    });

    function frame(dt) {
        if (!box.isConnected) return !seen;     // stop when the film leaves the page
        seen = true;
        clock += dt;
        for (const a of actors) if (a.on) step(a, dt);
        sticks();
        talk(dt);
        bits.step(dt);
        camera(dt);
    }

    show(0, true);
    Object.assign(view, { x: view.tx, y: view.ty, zoom: view.tz * (calm() ? 1 : 1.06) });
    frame.call(null, 0);
    for (const a of actors) if (a.on) step(a, 0);
    camera(0);
    everyFrame(frame);
    if (!calm()) start();
    return box;
}
