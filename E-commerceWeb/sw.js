// Service Worker for ShopSmart PWA
const CACHE_NAME = "shopsmart-v1";
const STATIC_CACHE = "shopsmart-static-v1";
const DYNAMIC_CACHE = "shopsmart-dynamic-v1";

// Files to cache immediately
const STATIC_FILES = [
  "/",
  "/index.html",
  "/index.css",
  "/app.js",
  "/manifest.json",
  "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap",
];

// API endpoints to cache
const API_CACHE = ["/api/products", "/api/deals", "/api/categories"];

// Install event - cache static files
self.addEventListener("install", (event) => {
  console.log("Service Worker installing...");

  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => {
        console.log("Caching static files");
        return cache.addAll(STATIC_FILES);
      })
      .then(() => {
        console.log("Static files cached successfully");
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error("Error caching static files:", error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener("activate", (event) => {
  console.log("Service Worker activating...");

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log("Deleting old cache:", cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log("Service Worker activated");
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache or network
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== "GET") {
    return;
  }

  // Handle different types of requests
  if (request.destination === "document") {
    // HTML files - network first, fallback to cache
    event.respondWith(networkFirst(request, STATIC_CACHE));
  } else if (
    request.destination === "style" ||
    request.destination === "script"
  ) {
    // CSS and JS files - cache first, fallback to network
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  } else if (request.destination === "image") {
    // Images - cache first with network fallback
    event.respondWith(cacheFirst(request, DYNAMIC_CACHE));
  } else if (url.pathname.startsWith("/api/")) {
    // API requests - network first with cache fallback
    event.respondWith(networkFirst(request, DYNAMIC_CACHE));
  } else {
    // Other requests - network first
    event.respondWith(networkFirst(request, DYNAMIC_CACHE));
  }
});

// Cache First Strategy
async function cacheFirst(request, cacheName) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.error("Cache first strategy failed:", error);
    return new Response("Network error", { status: 503 });
  }
}

// Network First Strategy
async function networkFirst(request, cacheName) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.log("Network failed, trying cache:", error);
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    // Return offline page for HTML requests
    if (request.destination === "document") {
      return caches.match("/offline.html");
    }

    return new Response("Offline", { status: 503 });
  }
}

// Push notification event
self.addEventListener("push", (event) => {
  console.log("Push notification received");

  let notificationData = {
    title: "ShopSmart",
    body: "You have a new notification!",
    icon: "/icons/icon-192x192.png",
    badge: "/icons/icon-72x72.png",
    data: {
      url: "/",
    },
  };

  if (event.data) {
    try {
      const data = event.data.json();
      notificationData = { ...notificationData, ...data };
    } catch (error) {
      console.error("Error parsing push data:", error);
    }
  }

  event.waitUntil(
    self.registration.showNotification(notificationData.title, {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: notificationData.badge,
      data: notificationData.data,
      actions: [
        {
          action: "view",
          title: "View",
          icon: "/icons/icon-72x72.png",
        },
        {
          action: "dismiss",
          title: "Dismiss",
        },
      ],
      requireInteraction: true,
      tag: "shopsmart-notification",
    })
  );
});

// Notification click event
self.addEventListener("notificationclick", (event) => {
  console.log("Notification clicked:", event.action);

  event.notification.close();

  if (event.action === "dismiss") {
    return;
  }

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // Check if there's already a window/tab open
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            return client.focus();
          }
        }

        // If no window/tab is open, open a new one
        if (clients.openWindow) {
          return clients.openWindow(event.notification.data.url || "/");
        }
      })
  );
});

// Background sync for offline actions
self.addEventListener("sync", (event) => {
  console.log("Background sync triggered:", event.tag);

  if (event.tag === "background-sync") {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  try {
    // Sync any pending offline actions
    const pendingActions = await getPendingActions();

    for (const action of pendingActions) {
      await syncAction(action);
    }

    console.log("Background sync completed");
  } catch (error) {
    console.error("Background sync failed:", error);
  }
}

async function getPendingActions() {
  // This would typically read from IndexedDB
  return [];
}

async function syncAction(action) {
  // This would sync the action with the server
  console.log("Syncing action:", action);
}

// Message event for communication with main thread
self.addEventListener("message", (event) => {
  console.log("Service Worker received message:", event.data);

  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (event.data && event.data.type === "GET_VERSION") {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

// Error handling
self.addEventListener("error", (event) => {
  console.error("Service Worker error:", event.error);
});

self.addEventListener("unhandledrejection", (event) => {
  console.error("Service Worker unhandled rejection:", event.reason);
});

// Periodic background sync (if supported)
if ("periodicSync" in self.registration) {
  self.addEventListener("periodicsync", (event) => {
    console.log("Periodic sync triggered:", event.tag);

    if (event.tag === "content-sync") {
      event.waitUntil(syncContent());
    }
  });
}

async function syncContent() {
  try {
    // Sync content in the background
    console.log("Syncing content...");

    // This would typically fetch new content and update the cache
    const response = await fetch("/api/products");
    if (response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put("/api/products", response);
    }
  } catch (error) {
    console.error("Content sync failed:", error);
  }
}

// Cache warming for better performance
async function warmCache() {
  try {
    const cache = await caches.open(STATIC_CACHE);

    // Pre-cache important resources
    const resourcesToWarm = ["/api/products", "/api/deals"];

    for (const resource of resourcesToWarm) {
      try {
        const response = await fetch(resource);
        if (response.ok) {
          cache.put(resource, response);
        }
      } catch (error) {
        console.log("Failed to warm cache for:", resource);
      }
    }
  } catch (error) {
    console.error("Cache warming failed:", error);
  }
}

// Warm cache when service worker activates
self.addEventListener("activate", (event) => {
  event.waitUntil(warmCache());
});
