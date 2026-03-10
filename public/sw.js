// Service Worker for background session management and resource caching
const CACHE_NAME = 'project-x-cache-v1';
const STATIC_CACHE_NAME = 'project-x-static-v1';
const DYNAMIC_CACHE_NAME = 'project-x-dynamic-v1';
const SESSION_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Resources to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/images/favicon.jpg',
  // Add other critical static assets that exist
];

// Resources to cache on runtime
const RUNTIME_CACHE_PATTERNS = [
  /\.(?:js|css|woff2|png|jpg|jpeg|svg|webp)$/,
  /^\/api\/courses\/index\.json$/
];

let refreshTimer = null;

// Handle installation - cache static assets
self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then(cache => {
      console.log('Caching static assets');
      // Cache assets individually to avoid failing the entire cache operation
      return Promise.allSettled(
        STATIC_ASSETS.map(asset => 
          cache.add(asset).catch(error => {
            console.warn(`Failed to cache ${asset}:`, error);
            return null;
          })
        )
      );
    }).catch(error => {
      console.error('Cache installation failed:', error);
    })
  );
  self.skipWaiting();
});

// Handle activation - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker activated.');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(cacheName => {
          return cacheName.startsWith('project-x-') && 
                 cacheName !== STATIC_CACHE_NAME && 
                 cacheName !== DYNAMIC_CACHE_NAME;
        }).map(cacheName => {
          console.log('Deleting outdated cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Handle fetch requests - implement cache-first strategy
self.addEventListener('fetch', (event) => {
  // Skip cross-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }
  
  // Skip API requests that shouldn't be cached
  if (event.request.url.includes('/api/') && !event.request.url.includes('/api/static/')) {
    return;
  }

  // For HTML navigation requests, use network-first strategy
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Cache a copy of the response if it's successful
          if (response && response.status === 200) {
            const responseClone = response.clone();
            caches.open(DYNAMIC_CACHE_NAME).then(cache => {
              cache.put(event.request, responseClone).catch(error => {
                console.warn('Failed to cache navigation response:', error);
              });
            }).catch(error => {
              console.warn('Failed to open dynamic cache:', error);
            });
          }
          return response;
        })
        .catch(() => {
          // If network fails, try to serve from cache
          return caches.match(event.request).then(cachedResponse => {
            return cachedResponse || new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
          });
        })
    );
    return;
  }

  // For other requests, use cache-first strategy
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        // Return cached response immediately
        return cachedResponse;
      }

      // If not in cache, fetch from network
      return fetch(event.request).then(response => {
        // Don't cache non-successful responses
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        // Cache a copy of the response
        const responseToCache = response.clone();
        caches.open(DYNAMIC_CACHE_NAME).then(cache => {
          cache.put(event.request, responseToCache).catch(error => {
            console.warn('Failed to cache response:', error);
          });
        }).catch(error => {
          console.warn('Failed to open dynamic cache:', error);
        });

        return response;
      }).catch(error => {
        console.warn('Fetch failed:', error);
        // Return a generic offline response
        return new Response('Resource unavailable offline', { 
          status: 503, 
          statusText: 'Service Unavailable' 
        });
      });
    }).catch(error => {
      console.warn('Cache match failed:', error);
      // Fallback to network
      return fetch(event.request);
    })
  );
});

// Handle messages from the main thread
self.addEventListener('message', (event) => {
  if (event.data.type === 'START_SESSION_MONITORING') {
    startSessionMonitoring();
  } else if (event.data.type === 'STOP_SESSION_MONITORING') {
    stopSessionMonitoring();
  } else if (event.data.type === 'CLEAR_DYNAMIC_CACHE') {
    clearDynamicCache();
  }
});

// Clear dynamic cache
async function clearDynamicCache() {
  try {
    const cache = await caches.open(DYNAMIC_CACHE_NAME);
    await cache.keys().then(requests => {
      return Promise.all(requests.map(request => cache.delete(request)));
    });
    console.log('Dynamic cache cleared');
  } catch (error) {
    console.error('Error clearing dynamic cache:', error);
  }
}

// Start session monitoring
function startSessionMonitoring() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
  
  refreshTimer = setInterval(() => {
    // Check if any clients are visible
    self.clients.matchAll().then(clients => {
      const visibleClients = clients.filter(client => 
        client.visibilityState === 'visible' || 
        client.focused
      );
      
      // Only refresh if no clients are visible (all tabs are hidden/inactive)
      if (visibleClients.length === 0) {
        // console.log('All tabs inactive, checking session validity');
        checkSessionValidity();
      }
    });
  }, SESSION_REFRESH_INTERVAL);
}

// Stop session monitoring
function stopSessionMonitoring() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

// Check session validity
async function checkSessionValidity() {
  try {
    // Get stored session
    const sessionData = await getStoredSession();
    
    if (!sessionData) {
      // console.log('No session found in storage');
      return;
    }
    
    // Check if session is close to expiry
    const expiryTime = new Date(sessionData.expires_at * 1000);
    const now = new Date();
    const timeUntilExpiry = expiryTime.getTime() - now.getTime();
    
    if (timeUntilExpiry < 10 * 60 * 1000) { // 10 minutes
      // console.log('Session expiring soon, notifying main thread');
      
      // Notify all clients about session expiry
      self.clients.matchAll().then(clients => {
        clients.forEach(client => {
          client.postMessage({
            type: 'SESSION_EXPIRING',
            expiryTime: expiryTime.toISOString()
          });
        });
      });
    }
  } catch (error) {
    console.error('Error checking session validity:', error);
  }
}

// Helper function to get stored session
async function getStoredSession() {
  return new Promise((resolve) => {
    // Since we can't access localStorage directly in service worker,
    // we'll ask the main thread for the session data
    self.clients.matchAll().then(clients => {
      if (clients.length > 0) {
        clients[0].postMessage({
          type: 'GET_SESSION_DATA',
          requestId: Date.now()
        });
        
        // Set up a temporary listener for the response
        const messageHandler = (event) => {
          if (event.data.type === 'SESSION_DATA_RESPONSE') {
            self.removeEventListener('message', messageHandler);
            resolve(event.data.session);
          }
        };
        
        self.addEventListener('message', messageHandler);
        
        // Timeout after 5 seconds
        setTimeout(() => {
          self.removeEventListener('message', messageHandler);
          resolve(null);
        }, 5000);
      } else {
        resolve(null);
      }
    });
  });
}


