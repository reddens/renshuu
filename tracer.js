// Steps through code that was recorded by tools/make_traces.py.
import { icon } from "./stage.js";

let traces = {};
export async function loadTraces() { try { traces = await (await fetch("traces.json")).json(); } catch { /* the app works without them */ } }
export const canWatch = (code) => code in traces;

const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
};

// hideEnd leaves out the last step, so that a hint doesn't give the answer away
export function makeTracer(code, { hideEnd = false } = {}) {
    const { steps: all, call } = traces[code];
    const steps = hideEnd ? all.slice(0, -1) : all;
    const box = make("section", "tracer");
    box.setAttribute("aria-label", "Watch the code run");
    if (call) box.append(make("p", "soft", `Running ${call}`));

    const list = make("div", "lines");
    const marker = make("i", "marker");
    list.append(marker);
    const rows = code.split("\n").map((text) => { const row = make("code", "", text || " "); list.append(row); return row; });
    const vars = make("div", "vars");
    const out = make("pre", "out");
    const slider = make("input");
    slider.type = "range";
    slider.max = steps.length - 1;
    slider.setAttribute("aria-label", "Step");
    const remote = make("div", "remote");
    const button = (name, label, big) => { const b = make("button", `round${big ? " big" : ""}`); b.innerHTML = icon(name); b.setAttribute("aria-label", label); remote.append(b); return b; };
    const back = button("back", "Step back"), play = button("play", "Play", true), next = button("next", "Step forward");
    box.append(list, vars, out, slider, remote);

    let step = 0, timer = null, before = {};
    function show(to) {
        step = to;
        const [line, names, depth, printed] = steps[step];
        const row = rows[line];
        rows.forEach((r) => r.classList.toggle("on", r === row));
        marker.hidden = !row;
        if (row) { marker.style.transform = `translateY(${row.offsetTop}px)`; marker.style.height = `${row.offsetHeight}px`; }
        vars.replaceChildren(...(depth > 1 ? [make("span", "deep", `${depth} calls deep`)] : []), ...Object.entries(names).map(([name, value]) => {
            const item = make("div", `var${before[name] !== value ? " new" : ""}${name === "returns" ? " returns" : ""}`);
            item.append(make("b", "", name), make("code", "", value));
            return item;
        }));
        before = names;
        out.textContent = printed;
        out.hidden = !printed;
        slider.value = step;
        back.disabled = step === 0;
        next.disabled = step === steps.length - 1;
    }
    function stop() { clearInterval(timer); timer = null; play.innerHTML = icon(step === steps.length - 1 ? "again" : "play"); play.setAttribute("aria-label", "Play"); }
    back.addEventListener("click", () => { show(step - 1); stop(); });
    next.addEventListener("click", () => { show(step + 1); stop(); });
    slider.addEventListener("input", () => { show(Number(slider.value)); stop(); });
    play.addEventListener("click", () => {
        if (timer) return stop();
        if (step === steps.length - 1) show(0);
        play.innerHTML = icon("pause");
        play.setAttribute("aria-label", "Pause");
        timer = setInterval(() => {
            if (!box.isConnected) return clearInterval(timer);
            if (step < steps.length - 1) show(step + 1);
            if (step === steps.length - 1) stop();
        }, 1000);
    });
    requestAnimationFrame(() => show(0));   // once it's on the page and has a size
    return box;
}
