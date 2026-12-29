// The path of floating platforms in the Learn tab.
import { draw, picture } from "./art.js";
import { COURSE } from "./course.js";

const SPOTS = [50, 73, 56, 28];      // how far across each platform floats, in %
const STEP = 138;                    // the space between two platforms

function platform(glyph, state) {
    const node = document.createElement("span");
    node.className = `platform ${state}`;
    node.innerHTML = `<svg viewBox="-60 -34 120 92" aria-hidden="true">
        <ellipse class="shade" cx="0" cy="50" rx="34" ry="5"/>
        <g class="float"><path class="under" d="M-50 2q4 30 26 32 10 12 24 12t24-12q22-2 26-32z"/><path class="side" d="M-52-4v9a52 22 0 0 0 104 0v-9z"/><ellipse class="top" cx="0" cy="-4" rx="52" ry="22"/><ellipse class="rim" cx="0" cy="-4" rx="42" ry="16"/>
        ${state === "done" ? `<path class="check" d="M-13-5l9 8 17-15"/>` : `<text class="glyph" text-anchor="middle" y="2"></text>`}</g></svg>`;
    const text = node.querySelector(".glyph");
    if (text) text.textContent = glyph;
    return node;
}

// from: the lesson just finished, so the character can hop on from there
export function makePath(learned, current, open, from) {
    const path = document.createElement("div");
    path.className = "path";
    const places = {};
    let count = 0;
    for (const world of COURSE) {
        const section = document.createElement("section");
        section.className = `world ${world.hue}`;
        const finished = world.lessons.filter((l) => learned.includes(l.key)).length;
        const sign = document.createElement("header");
        sign.innerHTML = picture(world.place, world.crew.map((what, i) => [202 + i * 58, 206, 1, "", ...what]), "60 88 240 124");
        const words = document.createElement("div");
        const h2 = document.createElement("h2");
        h2.textContent = world.track;
        const p = document.createElement("p");
        p.textContent = finished === world.lessons.length ? "All done!" : `${finished} of ${world.lessons.length} done`;
        words.append(h2, p);
        sign.append(words);
        const steps = document.createElement("div");
        steps.className = "steps";
        steps.style.height = `${world.lessons.length * STEP + 70}px`;
        const points = [];
        world.lessons.forEach((lesson, i) => {
            const x = SPOTS[count++ % SPOTS.length];
            const y = 66 + i * STEP;
            points.push([x, y + 24]);
            const state = learned.includes(lesson.key) ? "done" : lesson === current ? "current" : "later";
            const button = document.createElement("button");
            button.className = "stop";
            button.id = `stop-${lesson.key}`;
            button.style.cssText = `left:${x}%;top:${y}px`;
            const name = document.createElement("b");
            name.textContent = lesson.title;
            button.append(platform(lesson.glyph, state), name);
            if (state === "done") button.setAttribute("aria-label", `${lesson.title}, done`);
            button.addEventListener("click", () => open(lesson));
            steps.append(button);
            places[lesson.key] = button;
        });
        const height = world.lessons.length * STEP + 70;
        const line = points.map(([x, y], i) => i === 0 ? `M${x} ${y}` : `C${points[i - 1][0]} ${y - STEP / 2} ${x} ${y - STEP / 2} ${x} ${y}`).join("");
        steps.insertAdjacentHTML("afterbegin", `<svg class="trail" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true"><path d="${line}" vector-effect="non-scaling-stroke"/></svg>`);
        section.append(sign, steps);
        path.append(section);
    }

    const hero = document.createElement("span");
    hero.className = "hero";
    hero.innerHTML = `<svg viewBox="-24 -74 48 80" aria-hidden="true"><g class="actor">${draw(["person", "you"])}</g></svg>`;
    path.append(hero);
    const standOn = (button) => {
        const home = path.getBoundingClientRect(), spot = button.getBoundingClientRect();
        hero.style.left = `${(100 * (spot.left - home.left + spot.width / 2)) / home.width}%`;
        hero.style.top = `${spot.top - home.top + 27}px`;
    };
    requestAnimationFrame(() => {
        const goal = places[current?.key ?? from];
        if (!goal) { hero.remove(); return; }
        standOn(places[from] ?? goal);
        goal.scrollIntoView({ block: "center" });
        if (from && places[from] !== goal) {
            hero.querySelector(".actor").classList.add("cheer");
            setTimeout(() => { hero.classList.add("hop"); standOn(goal); }, 700);
            setTimeout(() => { hero.classList.remove("hop"); hero.querySelector(".actor").classList.remove("cheer"); }, 1700);
        }
    });
    return path;
}
