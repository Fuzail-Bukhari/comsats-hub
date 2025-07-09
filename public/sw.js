// Service Worker for background session management
const CACHE_NAME = 'project-x-v1';
const SESSION_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

let refreshTimer = null;

// Handle installation
self.addEventListener('install', (event) => {
  // console.log('Service Worker installed');
  self.skipWaiting();
});

// Handle activation
self.addEventListener('activate', (event) => {
  // console.log('Service Worker activated');
  event.waitUntil(self.clients.claim());
});

// Handle messages from the main thread
self.addEventListener('message', (event) => {
  if (event.data.type === 'START_SESSION_MONITORING') {
    startSessionMonitoring();
  } else if (event.data.type === 'STOP_SESSION_MONITORING') {
    stopSessionMonitoring();
  }
});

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

// Handle fetch events (for caching if needed)
self.addEventListener('fetch', (event) => {
  // For now, just pass through all requests
  // Could add caching logic here if needed
  event.respondWith(fetch(event.request));
});
