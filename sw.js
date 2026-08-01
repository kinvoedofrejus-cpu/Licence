const CACHE_NAME = "license-manager-cache-v1";
const APP_SHELL = [
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (evenement) => {
  self.skipWaiting();
  evenement.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
});

self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    caches.keys().then((noms) =>
      Promise.all(
        noms
          .filter((nom) => nom !== CACHE_NAME)
          .map((nom) => caches.delete(nom))
      )
    ).then(() => self.clients.claim())
  );
});

// Stratégie : réseau d'abord (pour avoir les derniers appels API à jour),
// on ne met en cache que la coquille de l'application (HTML/manifest/icônes),
// jamais les réponses de l'API du serveur de licences.
self.addEventListener("fetch", (evenement) => {
  const url = new URL(evenement.request.url);

  // Ne jamais intercepter les appels vers le serveur de licences (API).
  if (url.origin !== self.location.origin) return;

  evenement.respondWith(
    fetch(evenement.request)
      .then((reponse) => {
        const copie = reponse.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(evenement.request, copie));
        return reponse;
      })
      .catch(() => caches.match(evenement.request))
  );
});
