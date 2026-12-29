// The drawings. Every function returns SVG text, drawn standing on the point 0,0.
// Text that could come from GitHub must never be passed in here: only our own words.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const INK = "#2b1a26";

export const LOOKS = {
    amara: { skin: "#8d5636", hair: "#2a1712", top: "#ff7a59", style: "puffs" },
    kenji: { skin: "#f3c79f", hair: "#241c26", top: "#3b6fe0", style: "short" },
    tunde: { skin: "#6e4228", hair: "#1c1210", top: "#f2b632", style: "flat" },
    yuki: { skin: "#f7d3b2", hair: "#3b2430", top: "#1f9e8f", style: "bob" },
    ada: { skin: "#a86b45", hair: "#5a2b1c", top: "#8a5bd6", style: "bun" },
    you: { skin: "#7a4a2e", hair: "#1c1210", top: "#2436d9", style: "flat" },
    thief: { skin: "#e6c3a5", hair: "#33303d", top: "#4a4658", style: "mask" },
};

const HAIR = {
    puffs: (c) => `<circle cx="-11" cy="-61" r="7" fill="${c}"/><circle cx="11" cy="-61" r="7" fill="${c}"/><path d="M-12-51a12 12 0 0 1 24 0q-12-7-24 0z" fill="${c}"/>`,
    short: (c) => `<path d="M-13-49q-2-16 13-16t13 16l-4-6-5 2-5-3-6 3z" fill="${c}"/>`,
    flat: (c) => `<path d="M-12-51v-9q0-5 5-5h14q5 0 5 5v9q-12-5-24 0z" fill="${c}"/>`,
    bob: (c) => `<path d="M-14-41v-10a14 14 0 0 1 28 0v10h-5v-10q-9 0-12-5-2 5-6 5v10z" fill="${c}"/>`,
    bun: (c) => `<circle cx="0" cy="-67" r="6" fill="${c}"/><path d="M-13-49a13 14 0 0 1 26 0q-6-8-13-8t-13 8z" fill="${c}"/>`,
    mask: (c) => `<path d="M-13-52a13 13 0 0 1 26 0z" fill="${c}"/><rect x="-12.5" y="-54" width="25" height="8" rx="4" fill="${c}"/>`,
};

function face(look) {
    const mask = look.style === "mask";
    const eye = mask ? "#fff" : INK;
    return `<circle cx="0" cy="-50" r="12" fill="${look.skin}"/>${HAIR[look.style](look.hair)}
        <g class="blink"><circle cx="-4.5" cy="-49.5" r="1.7" fill="${eye}"/><circle cx="4.5" cy="-49.5" r="1.7" fill="${eye}"/></g>
        ${mask ? "" : `<circle cx="-8" cy="-45" r="2.2" fill="#ff6b6b" opacity=".35"/><circle cx="8" cy="-45" r="2.2" fill="#ff6b6b" opacity=".35"/>`}
        <path class="smile" d="M-3.5-44.500q3.5 4 7 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
        <path class="frown" d="M-3.5-42.500q3.5-3.5 7 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
}

const width = (text, size) => text.length * size * 0.61 + 16;

export const ART = {
    person(name = "you") {
        const look = LOOKS[name];
        const arm = (side) => `<g class="arm ${side < 0 ? "l" : "r"}"><path d="M${side * 9}-34q${side * 7} 5 ${side * 5} 14" fill="none" stroke="${look.top}" stroke-width="6" stroke-linecap="round"/><circle cx="${side * 14}" cy="-19" r="3.4" fill="${look.skin}"/></g>`;
        return `<ellipse cx="0" cy="1" rx="15" ry="3.5" fill="#000" opacity=".13"/>
            <g class="legs"><path class="leg l" d="M-5-15v13h-3" fill="none" stroke="#3a3550" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path class="leg r" d="M5-15v13h3" fill="none" stroke="#3a3550" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
            <g class="bob">${arm(-1)}${arm(1)}<path d="M-10-31q0-7 7-7h6q7 0 7 7v14q0 3-3 3h-14q-3 0-3-3z" fill="${look.top}"/><path d="M4-38q6 0 6 7v14q0 3-3 3h-3z" fill="#000" opacity=".1"/>${face(look)}</g>`;
    },
    dev(name = "you") {
        const look = LOOKS[name];
        return `<ellipse cx="0" cy="1" rx="44" ry="4" fill="#000" opacity=".13"/>
            <g class="bob" transform="translate(0-14)"><path d="M-12-30q0-8 8-8h8q8 0 8 8v24h-24z" fill="${look.top}"/>${face(look)}</g>
            <g class="tap l"><circle cx="-20" cy="-36" r="4" fill="${look.skin}"/></g><g class="tap r"><circle cx="20" cy="-36" r="4" fill="${look.skin}"/></g>
            <path d="M-16-52h32q3 0 3 3v17h-38v-17q0-3 3-3z" fill="#5a6278"/><path d="M-16-52h32q3 0 3 3v1h-38v-1q0-3 3-3z" fill="#7d869e"/><circle class="glow" cx="0" cy="-41" r="3.5" fill="#ffe27a"/>
            <rect x="-44" y="-33" width="88" height="7" rx="3" fill="#d08a4e"/><path d="M-38-26v26M38-26v26" stroke="#a96a37" stroke-width="5" stroke-linecap="round"/>
            <path d="M30-42h8v9h-8zM38-40q4 0 4 3t-4 3" fill="#fff" stroke="#fff"/><path class="steam" d="M33-45q-2-3 0-6t0-6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`;
    },
    robot(tint = "#7fd0e8") {
        return `<ellipse cx="0" cy="1" rx="18" ry="3.5" fill="#000" opacity=".13"/><rect x="-14" y="-9" width="28" height="9" rx="4.5" fill="#3f4257"/><circle cx="-8" cy="-4.5" r="2.5" fill="#8a8fa8"/><circle cx="8" cy="-4.5" r="2.5" fill="#8a8fa8"/>
            <g class="bob"><g class="arm l"><path d="M-14-26q-9 3-8 11" fill="none" stroke="#8a93ad" stroke-width="4.5" stroke-linecap="round"/><circle cx="-22" cy="-14" r="3.5" fill="${tint}"/></g><g class="arm r"><path d="M14-26q9 3 8 11" fill="none" stroke="#8a93ad" stroke-width="4.5" stroke-linecap="round"/><circle cx="22" cy="-14" r="3.5" fill="${tint}"/></g>
            <rect x="-14" y="-32" width="28" height="24" rx="6" fill="${tint}"/><path d="M6-32h2q6 0 6 6v12q0 6-6 6h-2z" fill="#000" opacity=".1"/><rect x="-7" y="-26" width="14" height="9" rx="2" fill="#fff" opacity=".7"/><path class="pulse" d="M-5-21h3l2-3 2 5 1-2h2" fill="none" stroke="#1f9e8f" stroke-width="1.4"/>
            <path d="M0-55v-7" stroke="#8a93ad" stroke-width="2.5"/><circle class="glow" cx="0" cy="-64" r="3.5" fill="#ff7a59"/>
            <rect x="-16" y="-56" width="32" height="22" rx="8" fill="#eef4f8"/><rect x="-12" y="-52" width="24" height="13" rx="6" fill="${INK}"/><g class="blink"><circle cx="-5" cy="-46" r="2.6" fill="#8ff0d0"/><circle cx="5" cy="-46" r="2.6" fill="#8ff0d0"/></g></g>`;
    },
    bug() {
        const leg = (x, i) => `<path class="wig w${i % 2}" d="M${x}-6l${x < 0 ? -6 : x > 0 ? 6 : 0} 5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
        return `<ellipse cx="0" cy="1" rx="14" ry="2.5" fill="#000" opacity=".13"/>${[-9, 9, -5, 5].map(leg).join("")}<g class="bob"><path d="M-6-20q-4-6-9-6M6-20q4-6 9-6" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="0" cy="-12" rx="13" ry="10.5" fill="#e23c4e"/><path d="M0-22v20" stroke="${INK}" stroke-width="1.4" opacity=".5"/><circle cx="-7" cy="-7" r="2" fill="${INK}" opacity=".6"/><circle cx="7" cy="-7" r="2" fill="${INK}" opacity=".6"/><circle cx="-5" cy="-15" r="4" fill="#fff"/><circle cx="5" cy="-15" r="4" fill="#fff"/><circle cx="-4" cy="-14.5" r="1.9" fill="${INK}"/><circle cx="4" cy="-14.5" r="1.9" fill="${INK}"/></g>`;
    },
    jar: () => `<ellipse cx="0" cy="1" rx="19" ry="3" fill="#000" opacity=".13"/><path d="M-15-34h30q3 3 3 8v20q0 6-6 6h-24q-6 0-6-6v-20q0-5 3-8z" fill="#dff4ff" opacity=".6" stroke="#9fc6da" stroke-width="2"/><rect x="-14" y="-40" width="28" height="7" rx="2.5" fill="#d08a4e"/><path d="M-12-26v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    parcel: (color = "#e0a566") => `<ellipse cx="0" cy="1" rx="15" ry="2.5" fill="#000" opacity=".13"/><rect x="-14" y="-24" width="28" height="24" rx="3" fill="${color}"/><path d="M6-24h5q3 0 3 3v18q0 3-3 3h-5z" fill="#000" opacity=".12"/><rect x="-3.5" y="-24" width="7" height="24" fill="#fff" opacity=".55"/><path class="tick" d="M-6-13l4 5 8-10" fill="none" stroke="#0b7a43" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
    lamp: () => `<rect x="-2" y="-52" width="4" height="52" fill="#6a6f86"/><rect x="-9" y="-76" width="18" height="30" rx="7" fill="#3f4257"/><circle class="red" cx="0" cy="-68" r="5" fill="#7a3340"/><circle class="green" cx="0" cy="-54" r="5" fill="#2d5a45"/>`,
    rocket: () => `<g class="flame"><path d="M-6-12q6 26 12 0z" fill="#ffb52e"/><path d="M-3-12q3 16 6 0z" fill="#fff2b0"/></g><path d="M-10-20l-9 14 9-3zM10-20l9 14-9-3z" fill="#e23c4e"/><path d="M0-82q14 16 12 44l-3 28h-18l-3-28q-2-28 12-44z" fill="#fff"/><path d="M0-82q14 16 12 44l-3 28h-5q6-40-4-72z" fill="#000" opacity=".08"/><path d="M0-82q7 8 10 18h-20q3-10 10-18z" fill="#e23c4e"/><circle cx="0" cy="-48" r="6" fill="#7fd0e8" stroke="#6a6f86" stroke-width="2.5"/>`,
    server: () => `<ellipse cx="0" cy="1" rx="24" ry="3.5" fill="#000" opacity=".13"/><rect x="-22" y="-70" width="44" height="70" rx="6" fill="#4b5270"/>${[-62, -42, -22].map((y, i) => `<rect x="-17" y="${y}" width="34" height="14" rx="3" fill="#2f344c"/><circle class="led d${i}" cx="-11" cy="${y + 7}" r="2.2" fill="#8ff0d0"/><path d="M-4 ${y + 7}h16" stroke="#6b7396" stroke-width="2.5" stroke-linecap="round"/>`).join("")}`,
    db: () => `<ellipse cx="0" cy="1" rx="26" ry="4" fill="#000" opacity=".13"/><path d="M-24-48v42q0 8 24 8t24-8v-42z" fill="#2aa39a"/><path d="M12-42v43q12-2 12-7v-42z" fill="#000" opacity=".1"/><path d="M-24-34q0 8 24 8t24-8M-24-19q0 8 24 8t24-8" fill="none" stroke="#1d7d76" stroke-width="2"/><ellipse cx="0" cy="-48" rx="24" ry="8" fill="#67d6cb"/>`,
    house: () => `<ellipse cx="0" cy="1" rx="34" ry="4" fill="#000" opacity=".13"/><rect x="-27" y="-40" width="54" height="40" fill="#fff4e3"/><path d="M10-40h17v40h-17z" fill="#000" opacity=".06"/><path d="M-35-38l35-28 35 28z" fill="#e2603f"/><path d="M0-66l35 28h-15z" fill="#000" opacity=".12"/><rect x="-6" y="-24" width="13" height="24" rx="2" fill="#8a5a34"/><rect x="-21" y="-30" width="10" height="11" fill="#7fd0e8"/><rect x="12" y="-30" width="10" height="11" fill="#7fd0e8"/>`,
    desk: () => `<rect x="-34" y="-34" width="68" height="34" rx="4" fill="#c67f45"/><rect x="-39" y="-39" width="78" height="8" rx="4" fill="#e39d5f"/><circle cx="24" cy="-43" r="4" fill="#ffd75e"/><path d="M18-39h12" stroke="#b98a16" stroke-width="2"/>`,
    door: (n) => `<rect x="-19" y="-58" width="38" height="58" rx="5" fill="#8f4a2c"/><g class="leaf"><rect x="-15" y="-54" width="30" height="54" rx="3" fill="#e98b4d"/><circle cx="9" cy="-26" r="2.2" fill="#ffe27a"/></g><text class="inside" y="-22" font-size="16" font-weight="700" text-anchor="middle" fill="#fff">${esc(n)}</text>`,
    glass: () => `<path d="M8 8l14 16" stroke="#8a5a34" stroke-width="6" stroke-linecap="round"/><circle r="13" fill="#dff4ff" opacity=".55" stroke="#4b5270" stroke-width="4"/>`,
    pot: () => `<path d="M-22-4q6-9 11-1 5-9 11 0 6-9 11 1 6-8 9 4z" fill="#ffa52e" class="flame"/><path d="M-20-30h40v16q0 10-10 10h-20q-10 0-10-10z" fill="#5a6278"/><path d="M-26-26h6M20-26h6" stroke="#3f4257" stroke-width="5" stroke-linecap="round"/><g class="lid"><path d="M-21-30q2-7 21-7t21 7z" fill="#7d869e"/><circle cx="0" cy="-39" r="3" fill="#3f4257"/></g><path class="steam" d="M-8-44q-3-4 0-8t0-8M8-44q-3-4 0-8t0-8" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
    board: () => `<rect x="-24" y="-8" width="48" height="8" rx="3" fill="#d9a066"/><circle cx="-8" cy="-14" r="7" fill="#c77bd1"/><path d="M-8-21v14" stroke="#fff" stroke-width="1.5" opacity=".7"/><g class="chop"><path d="M4-10h18v-9h-18z" fill="#dfe6ee"/><path d="M22-17h9" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/></g>`,
    plate: (color = "#fff") => `<ellipse cx="0" cy="-4" rx="27" ry="6" fill="${color}" stroke="${INK}" stroke-opacity=".25" stroke-width="1.5"/><ellipse cx="0" cy="-5.5" rx="15" ry="2.8" fill="#000" opacity=".08"/>`,
    grinder: () => `<ellipse cx="0" cy="1" rx="40" ry="4" fill="#000" opacity=".13"/><rect x="-36" y="-44" width="72" height="44" rx="8" fill="#6b7396"/><path d="M-24-62h48l-10 18h-28z" fill="#8f98ba"/><rect x="26" y="-22" width="16" height="12" rx="2" fill="#3f4257"/><g class="spin" style="transform-origin:-8px -22px"><circle cx="-8" cy="-22" r="12" fill="#ffd75e"/><path d="M-8-36v28M-22-22h28M-18-32l20 20M2-32l-20 20" stroke="#e0a92e" stroke-width="4"/></g><circle cx="-8" cy="-22" r="5" fill="#6b7396"/>`,
    shaker: () => `<path d="M-8-24h16l3 24h-22z" fill="#eef4f8"/><path d="M-8-24q8-10 16 0z" fill="#8a93ad"/><text y="-7" font-size="8" font-weight="700" text-anchor="middle" fill="${INK}">salt</text>`,
    shelf: () => `<rect x="-26" y="-84" width="52" height="84" rx="3" fill="#a96a37"/>${[-78, -52, -26].map((y) => `<rect x="-22" y="${y}" width="44" height="21" fill="#7d4a24"/>${["#e23c4e", "#3b6fe0", "#ffd75e", "#2aa39a", "#fff4e3", "#8a5bd6"].map((c, i) => `<rect x="${-20 + i * 7}" y="${y + 3 + (i * 5 + y * -1) % 5}" width="5.5" height="${18 - (i * 5 + y * -1) % 5}" fill="${c}"/>`).join("")}`).join("")}`,
    drawer: () => `<ellipse cx="0" cy="1" rx="24" ry="3" fill="#000" opacity=".13"/><rect x="-22" y="-46" width="44" height="46" rx="4" fill="#c67f45"/>${["a-h", "i-p", "q-z"].map((t, i) => `<rect x="-17" y="${-42 + i * 14}" width="34" height="11" rx="2" fill="#f4d9b4"/><text y="${-33.5 + i * 14}" font-size="8" font-weight="700" text-anchor="middle" fill="${INK}">${t}</text>`).join("")}`,
    ship: () => `<path d="M-52-14h104l-12 18h-80z" fill="#e23c4e"/><path d="M-52-14h104l-3 5h-98z" fill="#fff"/><rect x="30" y="-36" width="16" height="22" fill="#fff4e3"/><rect x="33" y="-32" width="10" height="6" fill="#7fd0e8"/>`,
    crate: (color = "#3b6fe0") => `<rect x="-30" y="-28" width="60" height="28" rx="2" fill="${color}"/>${[-22, -13, -4, 5, 14, 23].map((x) => `<path d="M${x}-24v20" stroke="#000" stroke-opacity=".15" stroke-width="3"/>`).join("")}`,
    vault: (label) => `<ellipse cx="0" cy="1" rx="28" ry="4" fill="#000" opacity=".13"/><rect x="-26" y="-50" width="52" height="50" rx="6" fill="#5a6278"/><circle cx="0" cy="-26" r="15" fill="#8f98ba"/><path d="M0-38v24M-12-26h24" stroke="#3f4257" stroke-width="3.5" stroke-linecap="round"/><text y="-55" font-size="13" font-weight="700" text-anchor="middle" fill="${INK}">${esc(label)}</text>`,
    balloon: (color = "#e23c4e") => `<path d="M0-6q-3 8 1 16t-1 14" fill="none" stroke="${INK}" stroke-opacity=".5"/><g class="bob"><ellipse cx="0" cy="-20" rx="11" ry="14" fill="${color}"/><path d="M-3-6h6l-3-4z" fill="${color}"/><path d="M-5-26q1-4 4-5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`,
    frame: (w = 180) => `<rect x="${-w}" y="-34" width="${w + 26}" height="68" rx="10" fill="#fff" fill-opacity=".28" stroke="#2436d9" stroke-width="5"/>`,
    belt: (w = 270) => `<rect x="${-w / 2}" y="0" width="${w}" height="12" rx="6" fill="#3f4257"/><path class="belt" d="M${-w / 2 + 6} 6h${w - 12}" stroke="#8a8fa8" stroke-width="3" stroke-dasharray="8 10"/><path d="M${-w / 2 + 16} 12v18M${w / 2 - 16} 12v18" stroke="#6a6f86" stroke-width="5"/>`,
    burst: () => `<g class="spark">${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<circle cx="${Math.cos(a * Math.PI / 180) * 26}" cy="${Math.sin(a * Math.PI / 180) * 26}" r="4" fill="${["#ffd75e", "#ff7a59", "#7fd0e8", "#8ff0d0"][i % 4]}"/>`).join("")}</g>`,
    // A paper card with words on it: how data looks in this world
    card(text, tint = "white", size = 13) {
        const [fill, ink] = { white: ["#fff", INK], blue: ["#2436d9", "#fff"], green: ["#0b7a43", "#fff"], red: ["#c4203a", "#fff"], yellow: ["#ffd75e", INK] }[tint];
        const w = width(text, size);
        return `<rect x="${-w / 2 + 1}" y="${-size + 1}" width="${w}" height="${size * 2}" rx="6" fill="#000" opacity=".14"/><rect class="paper" x="${-w / 2}" y="${-size}" width="${w}" height="${size * 2}" rx="6" fill="${fill}"/><text y="${size * 0.35}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${ink}">${esc(text)}</text>`;
    },
    label: (text, size = 13) => `<text y="4" font-size="${size}" font-weight="700" text-anchor="middle" fill="${INK}" class="lab">${esc(text)}</text>`,
};

const cloud = (x, y, s, slow) => `<g class="drift" style="animation-duration:${slow}s"><path transform="translate(${x} ${y}) scale(${s})" d="M-24 0a11 11 0 0 1 4-21 15 15 0 0 1 28-3 12 12 0 0 1 16 11 7 7 0 0 1 0 13z" fill="#fff" opacity=".85"/></g>`;
const plant = (x) => `<path d="M${x - 9} 190h18l-3 18h-12z" fill="#e2603f"/><path d="M${x} 190q-16-10-12-26 12 6 12 26 0-20 13-28 4 18-13 28z" fill="#3f9a5c"/>`;

export const PLACES = {
    office: `<rect width="360" height="250" fill="#ffd9c2"/><rect y="203" width="360" height="47" fill="#e8a27f"/><rect x="38" y="26" width="110" height="72" rx="6" fill="#fff"/><rect x="44" y="32" width="98" height="60" fill="#a9def0"/><g clip-path="inset(32px 218px 158px 44px)">${cloud(80, 66, .7, 24)}</g><path d="M93 32v60" stroke="#fff" stroke-width="5"/><rect x="230" y="34" width="76" height="8" rx="3" fill="#c67f45"/><path d="M240 34v-16h7v16M249 34v-20h6v20M258 34v-14h8v14" fill="#3b6fe0"/><circle cx="288" cy="27" r="7" fill="#1f9e8f"/>${plant(338)}`,
    factory: `<rect width="360" height="250" fill="#c5e3ea"/><path d="M0 0h360v24h-360z" fill="#9fc9d6"/><path d="M30 24v28M110 24v18M250 24v30M330 24v18" stroke="#9fc9d6" stroke-width="10"/><circle cx="250" cy="66" r="13" fill="#b3d7e1"/><circle cx="30" cy="62" r="11" fill="#b3d7e1"/><rect y="205" width="360" height="45" fill="#7fb2c2"/><path d="M0 205h360" stroke="#6a9fb0" stroke-width="3"/>`,
    night: `<rect width="360" height="250" fill="#343b6e"/><circle cx="300" cy="44" r="19" fill="#ffeeb0"/><circle cx="292" cy="39" r="17" fill="#343b6e"/>${[[30, 30], [80, 58], [140, 24], [190, 50], [240, 30], [336, 92], [56, 88]].map(([x, y]) => `<circle class="twinkle" cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join("")}<path d="M0 205v-60h40v-28h36v44h30v-54h42v70h34v-40h38v68z" fill="#272d57"/><path d="M12 158h8M52 130h8M52 146h8M118 122h8M130 140h8M194 150h8" stroke="#ffd75e" stroke-width="7" opacity=".7"/><rect y="205" width="360" height="45" fill="#1f2447"/>`,
    street: `<rect width="360" height="250" fill="#b9e4f5"/>${cloud(70, 52, 1, 40)}${cloud(250, 38, .8, 55)}<path d="M0 206q60-50 130-28t120-14 110 22v24h-360z" fill="#8fd08a"/><rect y="203" width="360" height="47" fill="#f2cf93"/><path d="M0 226h360" stroke="#fff" stroke-width="4" stroke-dasharray="20 16" opacity=".7"/>`,
    field: `<rect width="360" height="250" fill="#ffe3b0"/><circle cx="290" cy="60" r="26" fill="#ff9d5c"/>${cloud(90, 58, .9, 46)}<path d="M0 200q80-60 170-26t190-22v98h-360z" fill="#f3b562"/><path d="M0 214q100-30 200-8t160-10v54h-360z" fill="#dd8a45"/>`,
    kitchen: `<rect width="360" height="250" fill="#ffeab8"/>${[0, 1, 2].map((r) => Array.from({ length: 12 }, (_, i) => `<rect x="${i * 30 + 1}" y="${r * 24 + 88}" width="28" height="22" fill="#fff" opacity=".45"/>`).join("")).join("")}<rect x="40" y="38" width="280" height="8" rx="3" fill="#c67f45"/><path d="M66 38v-14h18v14M96 38v-20h12v20M250 38v-18h22v18" fill="#e2603f"/><rect y="203" width="360" height="47" fill="#d9894f"/>`,
    library: `<rect width="360" height="250" fill="#d9c7ee"/><path d="M130 0h100v70q-50-34-100 0z" fill="#c6afe2"/><rect y="203" width="360" height="47" fill="#a27cc7"/><path d="M0 214h360" stroke="#8f68b6" stroke-width="2"/>`,
    harbour: `<rect width="360" height="250" fill="#bfe9ee"/>${cloud(80, 46, .9, 44)}${cloud(280, 62, .7, 52)}<path d="M0 168h360v82h-360z" fill="#3fa9bd"/><g class="wave"><path d="M-40 176q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0v80h-440z" fill="#57bccd"/></g><rect y="208" width="200" height="42" fill="#b5764a"/><path d="M0 214h200" stroke="#99603a" stroke-width="3"/>`,
};

export function draw([type, ...args]) { return ART[type](...args); }

export function picture(place, actors, viewBox = "0 0 360 250") {
    return `<svg viewBox="${viewBox}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${place ? PLACES[place] : ""}${actors.map(([x, y, s, pose, ...what]) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="actor ${pose}">${draw(what)}</g></g>`).join("")}</svg>`;
}
