// Reads public code from GitHub. No password or token needed.
import { isWorthReading } from "./engine.js";

const API = "https://api.github.com";
const RAW = "https://raw.githubusercontent.com";

async function getJson(url) {
    const response = await fetch(url);
    if (response.status === 409) return { tree: [] };   // an empty repo
    if (response.status === 404) throw new Error("GitHub couldn't find that. Check the spelling, and that it's public.");
    if (response.status === 403 || response.status === 429) throw new Error("GitHub's hourly limit is used up. Try again in an hour.");
    if (!response.ok) throw new Error(`GitHub answered with status ${response.status}.`);
    return response.json();
}

export async function listRepos(user) {
    const repos = await getJson(`${API}/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`);
    return repos.filter((r) => !r.fork).map((r) => ({ name: r.name, created: Date.parse(r.created_at) }));
}

// Returns { path: text } for the code files in one repo
export async function readRepo(user, repo) {
    const base = `${encodeURIComponent(user)}/${encodeURIComponent(repo)}`;
    const { tree } = await getJson(`${API}/repos/${base}/git/trees/HEAD?recursive=1`);
    const paths = tree
        .filter((f) => f.type === "blob" && f.size < 40000 && isWorthReading(f.path))
        .map((f) => f.path)
        .slice(0, 40);
    const files = await Promise.all(paths.map(async (path) => {
        const response = await fetch(`${RAW}/${base}/HEAD/${path.split("/").map(encodeURIComponent).join("/")}`);
        if (!response.ok) throw new Error(`Couldn't read ${path}.`);
        return [path, await response.text()];
    }));
    return Object.fromEntries(files);
}
