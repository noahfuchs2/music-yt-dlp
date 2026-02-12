// Service Worker for Music YT-DLP PWA

const CACHE_NAME = "music-yt-dlp-v1";

// Files to exclude from caching
const NEVER_CACHE = ["songs.json"];

// Install: cache the app shell
self.addEventListener("install", (event) => {
    self.skipWaiting();
});

// Activate: clean up old caches and take control
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key !== CACHE_NAME)
                        .map((key) => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

// Helper: check if a URL should never be cached
function shouldExclude(url) {
    return NEVER_CACHE.some((pattern) => url.includes(pattern));
}

// Fetch: network-first for navigation & excluded files, cache-first for assets
self.addEventListener("fetch", (event) => {
    const { request } = event;

    // Skip non-GET requests
    if (request.method !== "GET") return;

    // Never cache excluded files (songs.json etc.)
    if (shouldExclude(request.url)) {
        event.respondWith(fetch(request));
        return;
    }

    // Navigation requests: network-first with cache fallback
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
                    return response;
                })
                .catch(() => caches.match(request))
        );
        return;
    }

    // Static assets: cache-first with network fallback
    event.respondWith(
        caches.match(request).then((cached) => {
            if (cached) return cached;

            return fetch(request).then((response) => {
                // Only cache successful responses
                if (!response || response.status !== 200 || response.type !== "basic") {
                    return response;
                }

                const clone = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
                return response;
            });
        })
    );
});
