// Small games. Each one gets a place to draw in, and calls done(true) or done(false).
import { draw, picture } from "./art.js";
import { makeSearch, shuffle } from "./engine.js";

const el = (tag, className, text) => { const n = document.createElement(tag); n.className = className ?? ""; if (text !== undefined) n.textContent = text; return n; };
const art = (what, box) => `<svg viewBox="${box}" aria-hidden="true">${draw(what)}</svg>`;
const button = (className, text, onclick) => { const b = el("button", className, text); b.addEventListener("click", onclick); return b; };

export const GAMES = {
    // Binary search: find the number behind 15 doors
    search(place, done) {
        const { numbers, target } = makeSearch();
        let looks = 0, low = 0, high = 14;
        const say = el("p", "tell", `Looking for ${numbers[target]}. The numbers behind the doors go up from left to right.`);
        const row = el("div", "doors");
        const doors = numbers.map((n, i) => {
            const b = button("door", undefined, () => {
                looks += 1;
                b.innerHTML = art(["door", n], "-20 -60 40 62");
                b.classList.add("open");
                b.dataset.seen = "1";
                if (i < target) low = Math.max(low, i + 1);
                if (i > target) high = Math.min(high, i - 1);
                doors.forEach((d, j) => { d.disabled = i === target || j < low || j > high || d.dataset.seen; });
                if (i === target) { b.classList.add("found"); say.textContent = `Found it in ${looks} ${looks === 1 ? "look" : "looks"}!`; done(looks <= 4); }
                else say.textContent = `${n} is too ${i < target ? "small" : "big"}, so all of those doors are out. Looks so far: ${looks}.`;
            });
            b.innerHTML = art(["door", n], "-20 -60 40 62");
            b.setAttribute("aria-label", `Door ${i + 1}`);
            return b;
        });
        row.append(...doors);
        place.append(say, row);
    },

    // Bubble sort: swap neighbours until they're in order of height
    sort(place, done) {
        const names = ["amara", "yuki", "kenji", "ada", "tunde"];
        const sizes = [0.62, 0.8, 0.98, 1.16, 1.34];
        let line = shuffle(sizes.map((size, i) => ({ size, name: names[i] })));
        if (line.every((k, i) => k.size === sizes[i])) line.reverse();
        let picked = null, swaps = 0;
        const best = line.reduce((n, a, i) => n + line.slice(i + 1).filter((b) => b.size < a.size).length, 0);
        const say = el("p", "tell", "Tap one child, then the one next to them, to swap their places.");
        const row = el("div", "kids");
        function show() {
            row.replaceChildren(...line.map((kid, i) => {
                const b = button(`kid${picked === i ? " picked" : ""}`, undefined, () => tap(i));
                b.innerHTML = `<svg viewBox="-25 -116 50 121" aria-hidden="true"><g transform="scale(${kid.size})"><g class="actor">${draw(["person", kid.name])}</g></g></svg>`;
                b.setAttribute("aria-label", `Place ${i + 1}, height ${sizes.indexOf(kid.size) + 1} of 5`);
                return b;
            }));
        }
        function tap(i) {
            if (picked === null || picked === i) { picked = picked === i ? null : i; return show(); }
            if (Math.abs(picked - i) > 1) { say.textContent = "Those two aren't neighbours."; picked = i; return show(); }
            [line[i], line[picked]] = [line[picked], line[i]];
            picked = null;
            swaps += 1;
            const sorted = line.every((k, n) => k.size === sizes[n]);
            say.textContent = sorted ? `In order after ${swaps} swaps. The fewest possible was ${best}.` : `Swaps: ${swaps}`;
            show();
            if (sorted) { row.querySelectorAll("button").forEach((b) => { b.disabled = true; b.querySelector(".actor").classList.add("cheer"); }); done(true); }
        }
        show();
        place.append(say, row);
    },

    // A stack: push and pop plates to serve them in the right order
    stack(place, done) {
        const colors = { blue: "#7fd0e8", yellow: "#ffd75e", red: "#ff9d8a" };
        const orders = [["yellow", "blue", "red"], ["yellow", "red", "blue"], ["blue", "red", "yellow"], ["red", "yellow", "blue"]];
        const order = shuffle(orders)[0];
        let sink = ["blue", "yellow", "red"], pile = [], served = [];
        const say = el("p", "tell"), scene = el("div", "pic"), row = el("div", "pair");
        const push = button("plain", "Push next plate", () => { pile.push(sink.shift()); show(); });
        const pop = button("go", "Serve the top", () => {
            const plate = pile.pop();
            served.push(plate);
            show();
            const right = order[served.length - 1] === plate;
            if (!right) say.textContent = `The ticket wanted ${order[served.length - 1]}, but ${plate} was on top.`;
            if (!right || served.length === 3) { push.disabled = pop.disabled = true; done(right); }
        });
        function show() {
            say.textContent = `The ticket: ${order.join(", then ")}.`;
            const plates = (list, x, y) => list.map((c, i) => [x, y - i * 9, 0.9, "", "plate", colors[c]]);
            scene.innerHTML = picture("kitchen", [[180, 206, 1.1, "", "desk"], [65, 206, 1, "", "desk"], [300, 206, 1, "", "desk"], ...plates([...sink].reverse(), 65, 166), ...plates(pile, 180, 162), ...plates(served, 300, 166),
                [65, 96, 1, "", "card", "washed"], [180, 96, 1, "", "card", "stack", "blue"], [300, 96, 1, "", "card", "served", "green"]]);
            push.disabled = sink.length === 0;
            pop.disabled = pile.length === 0;
        }
        show();
        row.append(push, pop);
        place.append(say, scene, row);
    },

    // A sliding window: 3 failures within 60 seconds
    window(place, done) {
        const start = 2 + Math.floor(Math.random() * 9);
        const times = [start, start + 40, start + 85, start + 130, start + 150, start + 172];
        let low = 0, high = 0;   // the window is times[low] up to, but not including, times[high]
        const say = el("p", "tell"), row = el("div", "times"), keys = el("div", "pair");
        const cards = times.map((t) => el("span", "time", String(t)));
        row.append(...cards);
        const move = (what) => () => { if (what === "add") high += 1; else low += 1; show(); };
        const add = button("go", "Add the next", move("add"));
        const drop = button("plain", "Drop the oldest", move("drop"));
        function show() {
            const count = high - low, gap = count ? times[high - 1] - times[low] : 0;
            cards.forEach((c, i) => { c.className = `time${i >= low && i < high ? gap > 60 ? " wide" : " in" : i < low ? " gone" : ""}`; });
            const won = count === 3 && gap <= 60;
            say.textContent = count === 0 ? "The window is empty. These are seconds." : `${count} in the window, ${gap} seconds from first to last.${gap > 60 ? " Too wide!" : won ? " That's an attack!" : ""}`;
            add.disabled = won || high === times.length || gap > 60;
            drop.disabled = won || count === 0;
            if (won) done(true);
            else if (high === times.length && gap <= 60 && count < 3) { drop.disabled = true; say.textContent = "You dropped one too many. The attack slipped past."; done(false); }
        }
        show();
        keys.append(drop, add);
        place.append(say, row, keys);
    },

    // A hash table: work out the peg from the key
    hash(place, done) {
        const keys = shuffle(["cat", "bee", "ad", "face", "dab", "beg", "fig", "ice"]);
        const sum = (word) => [...word].reduce((n, c) => n + c.charCodeAt(0) - 96, 0);
        const chosen = [];
        for (const k of keys) if (chosen.length < 3 && !chosen.some((c) => sum(c) % 5 === sum(k) % 5)) chosen.push(k);
        let at = 0, wrong = 0;
        const say = el("p", "tell"), sumLine = el("p", "sum"), row = el("div", "pegs");
        const pegs = [0, 1, 2, 3, 4].map((n) => {
            const b = button("peg", String(n), () => {
                const word = chosen[at];
                if (sum(word) % 5 !== n) { wrong += 1; say.textContent = `Not that one. ${sum(word)} divided by 5 leaves ${sum(word) % 5}.`; return; }
                b.append(el("span", "hung", word));
                b.disabled = true;
                at += 1;
                if (at === chosen.length) { say.textContent = "All hung up. To find one again, do the same sum."; sumLine.textContent = ""; pegs.forEach((p) => { p.disabled = true; }); done(wrong === 0); }
                else show();
            });
            return b;
        });
        function show() {
            const word = chosen[at];
            say.textContent = "Add up the letters, with a = 1, b = 2 and so on. Divide by 5. The remainder is the peg.";
            sumLine.textContent = `${word}: ${[...word].map((c) => c.charCodeAt(0) - 96).join(" + ")} = ${sum(word)}`;
        }
        show();
        row.append(...pegs);
        place.append(say, sumLine, row);
    },
};
