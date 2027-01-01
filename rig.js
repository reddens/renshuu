// The moving bodies. Every frame, this works out where each arm, leg and eye should be.
//
// A rig has a pose (from the class of its .actor group) and a few inputs that a film can set:
//   walk   how fast it's going: -1 (left) to 1 (right), 0 when standing
//   look   where the face points: -1 (left) to 1 (right)
//   talk   true while it's speaking
//   hold   true while it carries a sign
//   air    0 on the ground, 1 in mid-jump
export const INK = "#2b1a26";

export const LOOKS = {
    amara: { skin: "#9a5f3c", hair: "#2c1813", top: "#ff7352", legs: "#3b4a86", shoes: "#fff4e3", style: "puffs", extra: "dungarees" },
    kenji: { skin: "#f6cba4", hair: "#2a2130", top: "#3f78ea", legs: "#4a4560", shoes: "#e9e3ee", style: "short", extra: "glasses" },
    tunde: { skin: "#74462b", hair: "#1d1211", top: "#f6b92f", legs: "#2f6b62", shoes: "#fff4e3", style: "flat", extra: "stripes" },
    yuki: { skin: "#fbd7b7", hair: "#40283a", top: "#1fa797", legs: "#5a4a78", shoes: "#ff8fa6", style: "bob", extra: "scarf" },
    ada: { skin: "#b27549", hair: "#63301f", top: "#8f5fe0", legs: "#37325a", shoes: "#ffd75e", style: "bun", extra: "coat" },
    you: { skin: "#82502f", hair: "#1d1211", top: "#3145ea", legs: "#33304a", shoes: "#ffffff", style: "flat", extra: "headphones" },
    thief: { skin: "#e9c8ab", hair: "#33303d", top: "#55516a", legs: "#33303d", shoes: "#22202b", style: "mask", extra: "stripes" },
};

// Hair is drawn around the middle of the head: [behind it, in front of it]
const SHINE = 'fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2.4" stroke-linecap="round"';
const HAIR = {
    puffs: (c) => [`<circle cx="-13.500" cy="-11" r="8.800" fill="${c}"/><circle cx="13.500" cy="-11" r="8.800" fill="${c}"/><path d="M-18-14q2-3 5-3M9-14q2-3 5-3" ${SHINE}/>`,
        `<path d="M-15.300-1a15.300 15.300 0 0 1 30.600 0q-5-8-15.300-8.500-10.300.5-15.300 8.500z" fill="${c}"/><circle cx="-9" cy="-11.500" r="2.200" fill="#ffd75e"/><circle cx="9" cy="-11.500" r="2.200" fill="#ffd75e"/>`],
    short: (c) => ["", `<path d="M-15.600 1q-3-18 9-18.500 5-4 12-1 11 1 10.200 19.500l-3-6-4 2.500-4-5-4.500 3.500-5-3.500-4 4.500-3.500-2z" fill="${c}"/><path d="M-9-12q4-3.500 9-3" ${SHINE}/>`],
    flat: (c) => ["", `<path d="M-14.900-2v-11q.5-7.500 7.500-7.800h14.800q7 .3 7.500 7.800v11q-2.500-6-14.900-6.300-12.400.3-14.900 6.300z" fill="${c}"/><path d="M-9-16.500h8" ${SHINE}/>`],
    bob: (c) => [`<path d="M-17.500 12v-13a17.500 17.500 0 0 1 35 0v13q-5 4-9 0h-17q-4 4-9 0z" fill="${c}"/>`,
        `<path d="M-16.200 5q-2.500-22 16.200-22t16.200 22q-4-5-5-11-10 4.500-22.400 0-1 6-5 11z" fill="${c}"/><path d="M-9-11.500q5-3 11-2.500" ${SHINE}/><path d="M9.500-7l5-2.500-.5 5.500z" fill="#ff8fa6"/>`],
    bun: (c) => [`<circle cx="0" cy="-19.500" r="7.500" fill="${c}"/><path d="M-4-22q2-2.500 5-2.500" ${SHINE}/>`,
        `<path d="M-15.700 1q-1.500-18 15.700-18t15.700 18q-5-10.500-17-11.500-10 1-14.400 11.500z" fill="${c}"/><path d="M-6-13.500h7" stroke="#ffd75e" stroke-width="2.200" stroke-linecap="round"/>`],
    mask: (c) => ["", `<path d="M-15.700-3a15.700 15.700 0 0 1 31.400 0z" fill="${c}"/><rect x="-16.300" y="-5.500" width="32.600" height="4.500" rx="2.200" fill="#4a4659"/><rect x="-15" y="-2.200" width="30" height="8" rx="4" fill="${c}"/>`],
};

const EXTRA = {
    dungarees: () => `<path d="M-6.500-26v-12h13v12z" fill="#3b4a86"/><path d="M-5.500-38l-1.500-9M5.500-38l1.500-9" stroke="#3b4a86" stroke-width="2.800"/><circle cx="-5" cy="-36.500" r="1.100" fill="#ffd75e"/><circle cx="5" cy="-36.500" r="1.100" fill="#ffd75e"/><path d="M-3-33h6v4q-3 2-6 0z" fill="#000" opacity=".16"/>`,
    glasses: () => `<path d="M-4-48l4 5 4-5z" fill="#fff"/><path d="M0-43v16" stroke="#000" stroke-opacity=".14" stroke-width="1.400"/>`,
    stripes: () => `<path d="M-10.400-41q10.400 3 20.800 0M-10.400-35q10.400 3 20.800 0M-10.200-29q10.200 3 20.400 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.400"/>`,
    scarf: () => `<path d="M-8-48q8 6 16 0l1 4.500q-9 6-18 0z" fill="#ff8fa6"/><path d="M3-43l5 11-5.500 1.500-3-11z" fill="#f2708b"/>`,
    coat: () => `<path d="M-3.500-48l3.500 9 3.500-9z" fill="#fff"/><path d="M-3.500-48l-3 5 6.500 8 6.500-8-3-5-3.500 9z" fill="#6f43bd"/><path d="M0-35v10" stroke="#6f43bd" stroke-width="1.600"/><circle cx="2.800" cy="-32" r="1" fill="#ffd75e"/><circle cx="2.800" cy="-28" r="1" fill="#ffd75e"/>`,
    headphones: () => `<path d="M-7.500-47q7.500 8 15 0" fill="none" stroke="#1d2450" stroke-width="3.200" stroke-linecap="round"/><rect x="-10.500" y="-49" width="5" height="7" rx="2.300" fill="#ffd75e"/><rect x="5.500" y="-49" width="5" height="7" rx="2.300" fill="#ffd75e"/><path d="M-4-33h8v4.500q-4 2-8 0z" fill="#000" opacity=".16"/>`,
};

const n = (v) => Math.round(v * 100) / 100;
const mix = (a, b, k) => a + (b - a) * k;

// Two bones of length l, from (x,y) to a target. Returns the path, the joint and where the end really lands.
function limb(x, y, tx, ty, l, bend) {
    let dx = tx - x, dy = ty - y;
    const far = Math.hypot(dx, dy) || .01, reach = Math.min(far, l * 1.98);
    dx *= reach / far; dy *= reach / far;
    const out = Math.sqrt(Math.max(0, l * l - reach * reach / 4)) * bend;
    const jx = x + dx / 2 - dy / reach * out, jy = y + dy / 2 + dx / reach * out;
    return { d: `M${n(x)} ${n(y)}Q${n(jx + (jx - x - dx / 2) * .35)} ${n(jy + (jy - y - dy / 2) * .35)} ${n(x + dx)} ${n(y + dy)}`, x: n(x + dx), y: n(y + dy) };
}

// Where a hand wants to be, measured from its shoulder. side: -1 left, 1 right.
function handFor(pose, s, side) {
    const t = s.t;
    if (s.hold && side > 0) return [4, 2];
    if (pose.cheer) return [side * 11 + Math.sin(t * 9 + side) * 3.5, -17 + Math.cos(t * 9) * 2];
    if (Math.abs(s.walk) > .1) return [Math.sin(s.phase + (side > 0 ? Math.PI : 0)) * 10 * s.walk + side * 3, 18];
    if (pose.work) return [6 - side * 3 + side * 5, 8 + Math.sin(t * 11 + side * 1.6) * 6];
    if (pose.point) return side > 0 ? [18, -8 + Math.sin(t * 3)] : [side * 4, 19];
    if (pose.think) return side > 0 ? [-5, -7 + Math.sin(t * 2.4) * .8] : [9, 9];
    if (s.talk) return side > 0 ? [13 + Math.sin(t * 5) * 2, 1 + Math.sin(t * 7.3) * 5] : [side * 6, 16 + Math.sin(t * 6) * 1.5];
    if (pose.sad || pose.sleep) return [side * 2, 20];
    return [side * 5.5, 18.5 + Math.sin(t * 2) * .7];
}

// Slow the body down between poses, so nothing ever snaps
function settle(s, pose, dt) {
    const k = dt ? 1 - Math.exp(-dt * 13) : 1, slow = dt ? 1 - Math.exp(-dt * 7) : 1;
    for (const side of [-1, 1]) {
        const key = side < 0 ? "l" : "r", [x, y] = handFor(pose, s, side);
        s[key] = s[key] ? [mix(s[key][0], x, k), mix(s[key][1], y, k)] : [x, y];
    }
    s.face = mix(s.face, Math.abs(s.walk) > .1 ? Math.sign(s.walk) * .9 : s.look, slow);
    s.mood = mix(s.mood, pose.sad ? -1 : pose.cheer ? 1 : .55, slow);
    s.lean = mix(s.lean, s.walk * 6 + (pose.work ? 3 : 0), slow);
    s.droop = mix(s.droop, pose.sad ? 1 : pose.sleep ? .8 : 0, slow);
    const open = s.talk ? .35 + .65 * Math.abs(Math.sin(s.t * 11) * Math.sin(s.t * 6.1 + 1)) : pose.cheer ? .8 : 0;
    s.open = mix(s.open, open, dt ? Math.min(1, dt * 24) : 1);
    // Blink every few seconds
    const beat = (s.t + s.seed * 5) % 3.7;
    s.lid = pose.sleep || (beat < .14 && dt) ? .1 : 1;
    // Hop when cheering, and squash on landing
    const wave = Math.abs(Math.sin(s.t * 5.6 + s.seed * 3));
    s.hop = mix(s.hop, pose.cheer && dt ? wave * 9 : 0, dt ? Math.min(1, dt * 30) : 1);
    s.squash = pose.cheer && dt ? (wave < .25 ? .07 * (1 - wave * 4) : -.03) : Math.sin(s.t * 2) * .008;
}

function faceParts(s, white) {
    const f = s.face, turn = f * 4.4, near = 1 - Math.abs(f) * .1;
    const joy = s.mood > .85 && !white;
    const eye = (side) => `translate(${n(side * 5.6 * near + turn)} ${n(1.6 + s.droop)}) scale(${n(1 - Math.max(0, side * f) * .18)} ${s.lid})`;
    const w = mix(3.4, 4.6, s.open), curve = s.mood * 4.2;
    return {
        eyeL: { transform: eye(-1), display: joy ? "none" : "inline" }, eyeR: { transform: eye(1), display: joy ? "none" : "inline" },
        joy: { transform: `translate(${n(turn)} 0)`, display: joy ? "inline" : "none" },
        brows: { transform: `translate(${n(turn)} ${n(-s.mood * 1 - s.open * .8)})`, d: `M-8.500 ${n(-4.4 + s.droop * .6)}L-3.400 ${n(-4.9 - s.droop * 2)}M3.400 ${n(-4.9 - s.droop * 2)}L8.500 ${n(-4.4 + s.droop * .6)}` },
        cheeks: { transform: `translate(${n(turn * .9)} 0)` },
        mouth: { transform: `translate(${n(turn * 1.15)} ${n(7.6 + s.droop)})`, fill: s.open > .15 ? "#7d2338" : "none",
            d: s.open > .15 ? `M${n(-w)} 0Q0 ${n(-1.2 + (s.mood < 0 ? -2 : 0))} ${n(w)} 0Q0 ${n(3 + s.open * 7)} ${n(-w)} 0z` : `M${n(-w)} ${n(-curve * .25)}Q0 ${n(curve * .75)} ${n(w)} ${n(-curve * .25)}` },
    };
}

const FRAMES = {
    person(s) {
        const moving = Math.abs(s.walk) > .1, dir = Math.sign(s.walk) || 1;
        const step = moving ? Math.abs(Math.cos(s.phase)) * 2.4 : 0;
        const dip = s.droop * 1.5 + step - (moving ? 1 : 0);
        const parts = { all: { transform: `translate(0 ${n(-s.hop)}) scale(${n(1 + s.squash)} ${n(1 - s.squash)})` },
            shadow: { transform: `scale(${n(1 - s.hop * .03)})` },
            body: { transform: `translate(0 ${n(dip)}) rotate(${n(s.lean)} 0 -25)` },
            head: { transform: `translate(${n(s.face * 1.2)} ${n(-62.5 + s.droop * 2.5 + Math.sin(s.t * 2 - .6) * .5)}) rotate(${n(s.droop * 4 + Math.sin(s.t * (s.talk ? 5 : 1.1) + s.seed * 6) * (s.talk ? 3 : 1.4))})` },
            hairB: { transform: `translate(${n(-s.face * 1.6)} 0)` }, hairF: { transform: `translate(${n(s.face * 1)} 0)` },
            ears: { transform: `translate(${n(-s.face * 2.4)} 0)` },
            ...faceParts(s, s.white) };
        for (const side of [-1, 1]) {
            const key = side < 0 ? "L" : "R", p = s.phase + (side > 0 ? Math.PI : 0);
            const x = side * 4.6;
            const fx = moving ? x * .5 + Math.cos(p) * 9.5 * s.walk : side * 5.2, lift = moving ? Math.max(0, -Math.sin(p)) * 6 : 0;
            const tuck = s.air * 8 + (s.hop > 2 ? 3 : 0);
            const leg = limb(x, -24 + dip * .6, fx, -3.2 - lift - tuck, 11.5, moving || s.air ? -dir : side * -.25);
            parts[`leg${key}`] = { d: leg.d };
            parts[`shoe${key}`] = { transform: `translate(${leg.x} ${leg.y}) rotate(${n(lift * 4 * dir)}) scale(${moving ? dir : side < 0 ? -1 : 1} 1)` };
            const [hx, hy] = s[side < 0 ? "l" : "r"];
            const arm = limb(side * 9.5, -43.5 + s.droop, side * 9.5 + hx, -43.5 + s.droop + hy, 11, hy < -2 ? side * .7 : -side);
            parts[`arm${key}`] = { d: arm.d }; parts[`armS${key}`] = { d: arm.d };
            parts[`hand${key}`] = { transform: `translate(${arm.x} ${arm.y})` };
            if (side > 0) s.grip = [arm.x, arm.y + dip - s.hop];
        }
        return parts;
    },
    dev(s, pose) {
        const still = pose.sad || pose.cheer, tap = (side) => still ? 0 : Math.max(0, Math.sin(s.t * 15 + side * 1.7 + Math.sin(s.t * 3) * 2)) * 3.2;
        const parts = { body: { transform: `translate(0 ${n(-15 - s.hop * .7 + s.droop * 2 + Math.sin(s.t * 2) * .5)})` },
            head: { transform: `translate(${n(s.face)} ${n(-62.5 + s.droop * 3)}) rotate(${n(Math.sin(s.t * 1.6) * 2 + s.droop * 4)})` },
            hairB: { transform: `translate(${n(-s.face * 1.6)} 0)` }, hairF: { transform: `translate(${n(s.face)} 0)` }, ears: { transform: `translate(${n(-s.face * 2.4)} 0)` }, ...faceParts(s) };
        for (const side of [-1, 1]) {
            const key = side < 0 ? "L" : "R";
            const [hx, hy] = pose.cheer || s.talk ? s[side < 0 ? "l" : "r"] : [side * 11, 24 - tap(side)];
            const arm = limb(side * 9.5, -58.5, side * 9.5 + hx, -58.5 + hy, 12.5, hy < -2 ? side * .7 : -side);
            parts[`arm${key}`] = { d: arm.d }; parts[`armS${key}`] = { d: arm.d };
            parts[`hand${key}`] = { transform: `translate(${arm.x} ${arm.y})` };
        }
        return parts;
    },
    robot(s, pose) {
        const roll = Math.abs(s.walk) > .1;
        s.sway = mix(s.sway ?? 0, -s.walk * 16 + (roll ? Math.sin(s.t * 14) * 3 : 0), .12);
        const parts = { all: { transform: `translate(0 ${n(-s.hop * .8 + (roll ? Math.sin(s.t * 22) * .5 : 0))}) scale(${n(1 + s.squash)} ${n(1 - s.squash)})` },
            shadow: { transform: `scale(${n(1 - s.hop * .03)})` }, track: { "stroke-dashoffset": n(-s.phase * 5) },
            body: { transform: `rotate(${n(s.lean * .9)} 0 -10)` },
            head: { transform: `translate(${n(s.face * 1.6)} ${n(-50 + Math.sin(s.t * 2.2) * .8 + s.droop * 3)}) rotate(${n(s.droop * 7 + (s.talk ? Math.sin(s.t * 6) * 4 : 0) + (pose.work ? Math.sin(s.t * 5) * 3 : 0))})` },
            antenna: { d: `M0-13Q0-18 ${n(s.sway * .35)}-22` }, bulb: { transform: `translate(${n(s.sway * .35)} -24)` },
            visor: { transform: `translate(${n(s.face * 2.6)} 0)` } };
        const joy = s.mood > .85;
        parts.eyeL = { transform: `translate(${n(-5.6 + s.face * 2)} -.5) rotate(${n(-s.droop * 16)}) scale(1 ${s.lid})`, display: joy ? "none" : "inline" };
        parts.eyeR = { transform: `translate(${n(5.6 + s.face * 2)} -.5) rotate(${n(s.droop * 16)}) scale(1 ${s.lid})`, display: joy ? "none" : "inline" };
        parts.joy = { transform: `translate(${n(s.face * 2)} 0)`, display: joy ? "inline" : "none" };
        parts.mouth = { transform: `translate(${n(s.face * 2)} 0)`, d: s.open > .15 ? `M-3.500 5h7v${n(s.open * 3)}h-7z` : `M-3 ${n(5.5 - s.mood)}Q0 ${n(5.5 + s.mood * 1.6)} 3 ${n(5.5 - s.mood)}` };
        for (const side of [-1, 1]) {
            const key = side < 0 ? "L" : "R", [hx, hy] = s[side < 0 ? "l" : "r"];
            const arm = limb(side * 15, -31, side * 16.5 + hx * 1.05, -31 + hy * .95, 11, hy < -2 ? side * .7 : -side);
            parts[`arm${key}`] = { d: arm.d };
            parts[`hand${key}`] = { transform: `translate(${arm.x} ${arm.y}) rotate(${hy < -2 ? 180 : 0})` };
            if (side > 0) s.grip = [arm.x, arm.y - s.hop * .8];
        }
        return parts;
    },
    bug(s, pose) {
        const busy = Math.abs(s.walk) > .1 || s.air > 0, rate = busy ? 30 : 7;
        const hop = busy ? Math.abs(Math.sin(s.t * 12)) * 2.5 : Math.sin(s.t * 3.2) * .8;
        const parts = { body: { transform: `translate(0 ${n(-hop)}) rotate(${n(s.walk * 6 + Math.sin(s.t * 2.6) * 3)} 0 -8)` },
            eyes: { transform: `translate(${n(s.face * 1.8)} ${n(Math.sin(s.t * 1.3) * .5)})` }, lids: { transform: `scale(1 ${s.lid})` },
            feelers: { d: `M-5-22q-3-7-9-7l${n(Math.sin(s.t * 9) * 1.5)} ${n(Math.cos(s.t * 7) * 1.5)}M5-22q3-7 9-7l${n(Math.sin(s.t * 8 + 1) * 1.5)} ${n(Math.cos(s.t * 9) * 1.5)}` } };
        for (let i = 0; i < 6; i++) {
            const side = i < 3 ? -1 : 1, x = side * (5 + (i % 3) * 3.4), w = Math.sin(s.t * rate + i * 2.1) * (busy ? 3.5 : 1.1);
            parts[`leg${i}`] = { d: `M${n(x)}-7l${n(side * 4.5 + w)} 1.500 ${n(side * 1.5)} ${n(5.2 - Math.max(0, w))}` };
        }
        return parts;
    },
    // A Kubernetes pod: a small capsule with one copy of your app inside
    pod(s, pose) {
        const ill = pose.sad ? 1 : 0;
        const parts = { all: { transform: `translate(0 ${n(-s.hop - (ill ? 0 : Math.abs(Math.sin(s.t * 2.4 + s.seed * 6)) * 2))}) rotate(${n(ill * -14 + (ill ? Math.sin(s.t * 20) : 0))}) scale(${n(1 + s.squash)} ${n(1 - s.squash)})` },
            shadow: { transform: `scale(${n(1 - s.hop * .03)})` }, ...faceParts(s) };
        parts.eyeL.display = parts.eyeR.display = ill || s.mood > .85 ? "none" : "inline";
        parts.ill = { display: ill ? "inline" : "none" }; parts.light = { fill: ill ? "#ff4d62" : "#5df0a2" };
        return parts;
    },
};

// ---------- The markup that the frames above move around ----------

const shadow = (w) => `<ellipse data-p="shadow" cx="0" cy="1" rx="${w}" ry="${n(w * .2)}" fill="url(#rs-floor)"/>`;
const stroke = (p, color, w, more = "") => `<path data-p="${p}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

function facial(eye) {
    const dot = (p) => `<g data-p="${p}"><ellipse rx="2.300" ry="3.100" fill="${eye}"/>${eye === "#fff" ? `<circle r="1.200" cy=".4" fill="${INK}"/>` : `<circle cx=".8" cy="-1.100" r=".9" fill="#fff"/>`}</g>`;
    return `<g data-p="cheeks"><ellipse cx="-9.500" cy="6" rx="2.900" ry="2" fill="#ff5f6d" opacity=".32"/><ellipse cx="9.500" cy="6" rx="2.900" ry="2" fill="#ff5f6d" opacity=".32"/></g>
        ${dot("eyeL")}${dot("eyeR")}<path data-p="joy" d="M-8.400 2.800q2.800-4.600 5.600 0M2.800 2.800q2.800-4.600 5.600 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
        ${stroke("brows", INK, 1.5, 'opacity=".75"')}${stroke("mouth", INK, 1.6)}`;
}

function headOf(look) {
    const [behind, front] = HAIR[look.style](look.hair);
    const mask = look.style === "mask";
    return `<g data-p="head"><g data-p="hairB">${behind}</g>
        <g data-p="ears"><circle cx="-14.500" cy="2.500" r="3.300" fill="${look.skin}"/><circle cx="14.500" cy="2.500" r="3.300" fill="${look.skin}"/><circle cx="14.500" cy="2.500" r="3.300" fill="#000" opacity=".12"/></g>
        <ellipse rx="14.800" ry="14.500" fill="${look.skin}"/><ellipse rx="14.800" ry="14.500" fill="url(#rs-round)"/>
        <g data-p="hairF">${front}</g>${facial(mask ? "#fff" : INK)}
        ${look.extra === "glasses" ? `<g fill="#fff" fill-opacity=".22" stroke="#3a3144" stroke-width="1.500"><circle cx="-5.800" cy="1.800" r="4.800"/><circle cx="5.800" cy="1.800" r="4.800"/><path d="M-1 1.300h2" fill="none"/></g>` : ""}</g>`;
}

const sleeve = (key, look) => `${stroke(`arm${key}`, look.top, 6.6)}${stroke(`armS${key}`, "#000", 6.6, 'opacity=".1"')}<g data-p="hand${key}"><circle r="3.900" fill="${look.skin}"/><circle r="3.900" fill="#fff" opacity=".1"/></g>`;
const torso = (look) => `<path d="M-10.300-24l-.5-15q.3-9 8-9.300h5.600q7.700.3 8 9.300l-.5 15q-10.300 3-20.600 0z" fill="${look.top}"/>${EXTRA[look.extra]()}<path d="M-10.300-24l-.5-15q.3-9 8-9.300h5.600q7.700.3 8 9.300l-.5 15q-10.300 3-20.600 0z" fill="url(#rs-lit)"/>`;

const MARKUP = {
    person(name = "you") {
        const look = LOOKS[name];
        const shoe = (key) => `<path data-p="shoe${key}" d="M-4-2.600h4.500q5.500 1 6 5.200v.9h-10.500z" fill="${look.shoes}" stroke="#000" stroke-opacity=".18" stroke-width=".8"/>`;
        return `${shadow(19)}<g data-p="all">${stroke("legL", look.legs, 7.4)}${stroke("legR", look.legs, 7.4)}${shoe("L")}${shoe("R")}
            <g data-p="body">${sleeve("L", look)}<path d="M-9.600-28h19.200v5q-9.600 4-19.200 0z" fill="${look.legs}"/>${torso(look)}<path d="M-3.500-50h7v4q-3.500 3-7 0z" fill="${look.skin}"/><path d="M-3.500-49h7v2.500q-3.500 2.500-7 0z" fill="#000" opacity=".18"/>${headOf(look)}${sleeve("R", look)}</g></g>`;
    },
    dev(name = "you") {
        const look = LOOKS[name];
        return `<ellipse cx="0" cy="1" rx="52" ry="7" fill="url(#rs-floor)"/>
            <path d="M-13-56q13-5 26 0l2 32h-30z" fill="#4d4a6b"/><path d="M0-24v20M-12-2q12-7 24 0" stroke="#3a3752" stroke-width="4" fill="none" stroke-linecap="round"/>
            <g data-p="body">${torso(look)}<path d="M-3.500-50h7v4q-3.500 3-7 0z" fill="${look.skin}"/>${headOf(look)}</g>
            <path d="M-43-26v26M43-26v26" stroke="#a2622f" stroke-width="5.500" stroke-linecap="round"/><rect x="14" y="-28" width="25" height="17" rx="2.500" fill="#b9743c"/><path d="M23-20h7" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
            <rect x="-50" y="-34" width="100" height="8" rx="3.500" fill="#e0995a"/><rect x="-50" y="-34" width="100" height="3" rx="1.500" fill="#fff" opacity=".28"/>
            <path d="M-38-34h9v-8h-9zM-29-41q5 0 5 3t-5 3" fill="#fff" stroke="#fff" stroke-width="1.500"/><path d="M-37.500-38h8" stroke="#ff7352" stroke-width="2.500"/><path class="steam" d="M-34-45q-2-3 0-6t0-6" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>
            <path d="M31-34q-4-8 1-13 1 5 3 6 1-6 6-7 0 9-5 14z" fill="#4aa869"/><path d="M29-38h12l-1.500 5h-9z" fill="#ff8fa6"/>
            <ellipse cx="0" cy="-52" rx="24" ry="11" fill="#bfe0ff" opacity=".2"/>
            ${sleeve("L", look)}${sleeve("R", look)}
            <path d="M-17-51h34q2.500 0 2.800 2.500l1.200 14.500h-42l1.200-14.500q.3-2.500 2.800-2.500z" fill="#77809b"/><path d="M-17-51h34q2.500 0 2.800 2.500l1.200 14.500h-42l1.200-14.500q.3-2.500 2.800-2.500z" fill="url(#rs-lit)"/><path class="glow" d="M-3-46l-4 3.500 4 3.500M3-46l4 3.500-4 3.500" fill="none" stroke="#ffe27a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="-24" y="-35" width="48" height="2.500" rx="1.200" fill="#5d6680"/>`;
    },
    robot(tint = "#7fd0e8", hat = "") {
        const arm = (key) => `${stroke(`arm${key}`, "#8d97b3", 5)}<g data-p="hand${key}"><path d="M-4.500-1q0-4 4.500-4t4.500 4l-1 5h-2v-3.500h-3v3.500h-2z" fill="${tint}" stroke="#4b5270" stroke-width="1"/></g>`;
        return `${shadow(22)}<g data-p="all"><rect x="-18" y="-12" width="36" height="12.500" rx="6.200" fill="#3c4058"/>${stroke("track", "#747c9c", 2, 'd="M-11-9.500h22a4 4 0 0 1 0 7.500h-22a4 4 0 0 1 0-7.500z" stroke-dasharray="2.500 3.500"')}<circle cx="-10" cy="-5.800" r="2.400" fill="#a5adc8"/><circle cx="10" cy="-5.800" r="2.400" fill="#a5adc8"/>
            <g data-p="body">${arm("L")}<path d="M-4-40h8v6h-8z" fill="#5d6680"/><rect x="-15.500" y="-36.500" width="31" height="26.500" rx="8" fill="${tint}"/><rect x="-15.500" y="-36.500" width="31" height="26.500" rx="8" fill="url(#rs-lit)"/><rect x="-9" y="-31" width="18" height="11.500" rx="3.500" fill="#233047"/><path class="pulse" d="M-6.500-25h3l2-3.500 2.500 6.500 2-3h3.500" fill="none" stroke="#7dffc6" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"/><circle cx="-7" cy="-15" r="1.400" fill="#fff" opacity=".8"/><circle cx="-2.500" cy="-15" r="1.400" fill="#fff" opacity=".5"/>
            <g data-p="head">${hat ? "" : `${stroke("antenna", "#8d97b3", 2.4)}<g data-p="bulb"><circle r="6" fill="#ffb37a" opacity=".35" class="glow"/><circle r="3.600" fill="#ff7352"/><circle cx="-1" cy="-1" r="1.100" fill="#fff" opacity=".8"/></g>`}
            <rect x="-20" y="-5" width="5" height="9" rx="2.500" fill="#8d97b3"/><rect x="15" y="-5" width="5" height="9" rx="2.500" fill="#8d97b3"/><rect x="-17.500" y="-13" width="35" height="25" rx="10" fill="#f3f7fb"/><rect x="-17.500" y="-13" width="35" height="25" rx="10" fill="url(#rs-lit)"/>
            <g data-p="visor"><rect x="-13.500" y="-8" width="27" height="17" rx="7.500" fill="#1f2638"/><path d="M-9-5.500q3-1.500 7-1.500" stroke="#fff" stroke-opacity=".25" stroke-width="1.600" fill="none" stroke-linecap="round"/></g>
            <rect data-p="eyeL" x="-2.300" y="-3.300" width="4.600" height="6.200" rx="2.200" fill="#8ff6d6"/><rect data-p="eyeR" x="-2.300" y="-3.300" width="4.600" height="6.200" rx="2.200" fill="#8ff6d6"/><path data-p="joy" d="M-8.400 1q2.800-5 5.600 0M2.800 1q2.800-5 5.600 0" fill="none" stroke="#8ff6d6" stroke-width="2.200" stroke-linecap="round"/>${stroke("mouth", "#8ff6d6", 1.5)}
            ${hat ? `<path d="M-15-11q15-5 30 0l-1.500 4q-13.500-4-27 0z" fill="#1d2450"/><path d="M-17-16q-1-9 17-9.500 18 .5 17 9.500-3 4-4.500 4.500-12.500-4-25 0-1.500-.5-4.500-4.500z" fill="#fff"/><path d="M-13-13.500q13-4 26 0" stroke="#ffd75e" stroke-width="2.200" fill="none"/><circle cy="-19" r="3" fill="#ffd75e"/>` : ""}</g>${arm("R")}</g></g>`;
    },
    bug() {
        return `<ellipse cx="0" cy="1" rx="17" ry="3.500" fill="url(#rs-floor)"/><g data-p="body">${[0, 1, 2, 3, 4, 5].map((i) => stroke(`leg${i}`, INK, 2.3)).join("")}${stroke("feelers", INK, 1.9)}
            <ellipse cx="0" cy="-12.500" rx="14.500" ry="11.500" fill="#e8394e"/><path d="M0-24v22.500" stroke="#8f1a2c" stroke-width="1.500"/><circle cx="-8.500" cy="-6.500" r="2.400" fill="#8f1a2c"/><circle cx="8.500" cy="-6.500" r="2.400" fill="#8f1a2c"/><circle cx="-11" cy="-13" r="1.600" fill="#8f1a2c"/><circle cx="11" cy="-13" r="1.600" fill="#8f1a2c"/><ellipse cx="0" cy="-12.500" rx="14.500" ry="11.500" fill="url(#rs-round)"/><path d="M-10-19q2-2.500 5-3" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round" fill="none"/>
            <g data-p="lids" style="transform-box:fill-box;transform-origin:50% 50%"><circle cx="-5" cy="-16" r="4.800" fill="#fff"/><circle cx="5" cy="-16" r="4.800" fill="#fff"/><g data-p="eyes"><circle cx="-4.400" cy="-15.500" r="2.300" fill="${INK}"/><circle cx="4.400" cy="-15.500" r="2.300" fill="${INK}"/><circle cx="-3.700" cy="-16.300" r=".7" fill="#fff"/><circle cx="5.100" cy="-16.300" r=".7" fill="#fff"/></g></g>
            <path d="M-9-21.500l6 2M9-21.500l-6 2" stroke="${INK}" stroke-width="1.700" stroke-linecap="round"/><path d="M-4-8q4 3.500 8 0z" fill="#fff" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/></g>`;
    },
    pod(tint = "#4f7df0", label = "") {
        return `${shadow(17)}<g data-p="all"><path d="M-9-3v3M9-3v3" stroke="#3c4058" stroke-width="5" stroke-linecap="round"/><rect x="-17" y="-46" width="34" height="44" rx="15" fill="${tint}"/><rect x="-17" y="-46" width="34" height="44" rx="15" fill="url(#rs-lit)"/><rect x="-13" y="-38" width="26" height="22" rx="10.500" fill="#fff4e3"/>
            <g transform="translate(0-28) scale(.82)">${facial(INK)}<path data-p="ill" d="M-8-1l5 5M-3-1l-5 5M3-1l5 5M8-1l-5 5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>
            <path d="M0-46v-4" stroke="#3c4058" stroke-width="2.500"/><circle data-p="light" cx="0" cy="-52" r="3"/>${label ? `<text y="-6" font-size="9.500" font-weight="700" text-anchor="middle" fill="#fff">${String(label).replace(/[&<>"]/g, "")}</text>` : ""}</g>`;
    },
};

export const KINDS = Object.keys(MARKUP);

const poseOf = (words) => Object.fromEntries(words.split(" ").filter(Boolean).map((w) => [w, true]));
const fresh = (seed, white) => ({ t: seed * 4, seed, white, walk: 0, look: 0, talk: false, hold: false, air: 0, phase: 0, face: 0, mood: .55, lean: 0, droop: 0, open: 0, lid: 1, hop: 0, squash: 0 });

// The markup, already standing in its pose, so it looks right before anything moves
export function rig(kind, args, words = "") {
    const pose = poseOf(words), s = fresh(.37, args[0] === "thief");
    settle(s, pose, 0);
    const parts = FRAMES[kind](s, pose);
    const inside = MARKUP[kind](...args).replace(/data-p="(\w+)"/g, (whole, p) => parts[p] ? `${whole} ${Object.entries(parts[p]).map(([k, v]) => `${k}="${v}"`).join(" ")}` : whole);
    return `<g class="rig" data-kind="${kind}"${args[0] === "thief" ? ' data-white="1"' : ""}>${inside}</g>`;
}

// ---------- Bringing them to life ----------

const living = new WeakMap();
export function stateOf(node) {
    if (!living.has(node)) {
        const parts = {};
        for (const part of node.querySelectorAll("[data-p]")) parts[part.dataset.p] = { node: part, old: {} };
        living.set(node, { s: fresh(Math.random(), node.dataset.white === "1"), parts });
    }
    return living.get(node).s;
}

function update(node, dt) {
    const s = stateOf(node), pose = poseOf(node.parentNode.getAttribute("class") ?? "");
    s.t += dt;
    settle(s, pose, dt);
    const parts = living.get(node).parts;
    for (const [name, values] of Object.entries(FRAMES[node.dataset.kind](s, pose))) {
        const part = parts[name];
        if (!part) continue;
        for (const [key, value] of Object.entries(values)) {
            if (part.old[key] === value) continue;
            part.old[key] = value;
            part.node.setAttribute(key, value);
        }
    }
}

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const jobs = new Set();
export const everyFrame = (job) => jobs.add(job);   // the job returns false when it's finished

let before = 0, looked = 0, awake = [];
function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - before) / 1000);
    before = now;
    for (const job of jobs) if (job(dt, now) === false) jobs.delete(job);
    // Twice a second, find the characters that are on the screen
    if (now - looked > 400) {
        looked = now;
        awake = [...document.querySelectorAll(".rig")].filter((node) => {
            if (node.closest(".still")) return false;
            const box = node.getBoundingClientRect();
            return box.bottom > -50 && box.top < innerHeight + 50 && box.right > -50 && box.left < innerWidth + 50;
        });
    }
    const quiet = calm();
    for (const node of awake) if (node.isConnected) update(node, quiet ? 0 : dt);
}

// Shared colours for light and shade. They sit in the page once.
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="rs-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#1a0a30" stop-opacity="0"/><stop offset="1" stop-color="#1a0a30" stop-opacity=".28"/></linearGradient>
    <radialGradient id="rs-round" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a0a28" stop-opacity=".3"/></radialGradient>
    <radialGradient id="rs-floor"><stop offset="0" stop-color="#160a24" stop-opacity=".38"/><stop offset=".6" stop-color="#160a24" stop-opacity=".2"/><stop offset="1" stop-color="#160a24" stop-opacity="0"/></radialGradient>
    <radialGradient id="rs-halo"><stop offset="0" stop-color="#fff6d0" stop-opacity=".85"/><stop offset=".35" stop-color="#fff0b8" stop-opacity=".32"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></radialGradient>
    <linearGradient id="rs-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0" stop-opacity=".5"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>
    <linearGradient id="rs-down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0a30" stop-opacity="0"/><stop offset="1" stop-color="#1a0a30" stop-opacity=".26"/></linearGradient>
    <linearGradient id="rs-up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="rs-edge" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#1a0a30" stop-opacity="0"/><stop offset="1" stop-color="#1a0a30" stop-opacity=".22"/></radialGradient>
</defs></svg>`;

if (typeof document !== "undefined") {
    document.documentElement.append(new DOMParser().parseFromString(DEFS, "text/html").body.firstChild);
    requestAnimationFrame(tick);
}
