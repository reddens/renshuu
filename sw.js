// Keeps a whole copy of the app on the phone, so it opens at once, even with no internet.
// The deploy puts the commit in this name. A new name makes every phone fetch a fresh copy.
const CACHE = "renshuu-dev";
const SHELL = ["./", "app.css", "app.js", "engine.js", "concepts.js", "github.js", "course.js", "art.js", "rig.js", "grown.js", "grown.json", "films.js", "film.css", "stage.js", "tracer.js", "traces.json", "games.js", "path.js", "snapshot.json", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (event) => {
    // All the files or none, so old and new ones never mix
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    // Throw away the copy that belonged to an older version
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET" || new URL(event.request.url).origin !== location.origin) return;
    // The saved copy first. The internet is only for what isn't saved.
    event.respondWith(caches.open(CACHE).then((cache) => cache.match(event.request, { ignoreSearch: true })).then((saved) => saved ?? fetch(event.request)));
});
