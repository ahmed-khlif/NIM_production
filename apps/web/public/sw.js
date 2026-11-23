/* eslint-disable no-undef */
const CACHE_NAME = "nim-shell-v3";
const PUBLIC_SHELL_PATHS = ["/_next/static/", "/assets/"];
const PUBLIC_SHELL_FILES = new Set(["/favicon.ico", "/icon.svg", "/manifest.webmanifest"]);

function isPublicShellRequest(request) {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (request.mode === "navigate" || request.destination === "document") return false;
  return (
    PUBLIC_SHELL_PATHS.some((prefix) => url.pathname.startsWith(prefix)) ||
    PUBLIC_SHELL_FILES.has(url.pathname)
  );
}

self.__NIM_SERVICE_WORKER_POLICY__ = { isPublicShellRequest };
self.addEventListener("install", (event) => { event.waitUntil(caches.open(CACHE_NAME).then(() => self.skipWaiting())); });
self.addEventListener("activate", (event) => { event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME && key.startsWith("nim-shell-")).map((key) => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (!isPublicShellRequest(request)) return;
  event.respondWith(fetch(request).then((response) => { if (response.ok && request.cache !== "no-store") { const copy = response.clone(); void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); } return response; }).catch(() => caches.match(request).then((cached) => cached ?? new Response("Offline — reconnectez-vous pour continuer.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }))));
});
