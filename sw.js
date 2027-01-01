// Runs in the background and keeps a copy of the app, so it opens offline.
const CACHE = "renshuu-v3";
const SHELL = ["./", "app.css", "app.js", "engine.js", "concepts.js", "github.js", "course.js", "art.js", "rig.js", "grown.js", "grown.json", "films.js", "film.css", "stage.js", "tracer.js", "traces.json", "games.js", "path.js", "snapshot.json", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    // Throw away the copy that belonged to an older version
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);
    const isFont = url.hostname.startsWith("fonts.g");
    if (event.request.method !== "GET" || (url.origin !== location.origin && !isFont)) return;
    // Try the internet first so updates arrive, then fall back to the saved copy
    event.respondWith(
        fetch(event.request).then((response) => {
            if (response.ok) {
                const copy = response.clone();
                event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
            }
            return response;
        }).catch(async () => (await caches.match(event.request)) ?? Response.error()),
    );
});
