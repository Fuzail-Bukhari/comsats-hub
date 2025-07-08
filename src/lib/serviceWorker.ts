// Service Worker registration and management
let swRegistration: ServiceWorkerRegistration | null = null;

export const registerServiceWorker = async () => {
  if ('serviceWorker' in navigator && 'Notification' in window) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      swRegistration = registration;
      
      console.log('Service Worker registered successfully');
      
      // Set up message listener for service worker communication
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
      
      // Start session monitoring in service worker
      if (registration.active) {
        registration.active.postMessage({
          type: 'START_SESSION_MONITORING'
        });
      }
      
      return registration;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return null;
    }
  } else {
    console.log('Service Worker not supported in this browser');
    return null;
  }
};

export const unregisterServiceWorker = async () => {
  if (swRegistration) {
    try {
      // Stop session monitoring
      if (swRegistration.active) {
        swRegistration.active.postMessage({
          type: 'STOP_SESSION_MONITORING'
        });
      }
      
      const success = await swRegistration.unregister();
      if (success) {
        console.log('Service Worker unregistered successfully');
      }
      
      navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage);
      swRegistration = null;
    } catch (error) {
      console.error('Service Worker unregistration failed:', error);
    }
  }
};

// Handle messages from service worker
const handleServiceWorkerMessage = (event: MessageEvent) => {
  const { data } = event;
  
  switch (data.type) {
    case 'SESSION_EXPIRING':
      console.log('Service Worker: Session expiring soon');
      // Dispatch custom event to notify the application
      window.dispatchEvent(new CustomEvent('sessionExpiring', {
        detail: { expiryTime: data.expiryTime }
      }));
      break;
      
    case 'GET_SESSION_DATA':
      // Service Worker is asking for session data
      const sessionData = localStorage.getItem('session');
      if (sessionData && swRegistration?.active) {
        try {
          const parsedSession = JSON.parse(sessionData);
          swRegistration.active.postMessage({
            type: 'SESSION_DATA_RESPONSE',
            requestId: data.requestId,
            session: parsedSession
          });
        } catch (error) {
          console.error('Error parsing session data for service worker:', error);
          swRegistration.active.postMessage({
            type: 'SESSION_DATA_RESPONSE',
            requestId: data.requestId,
            session: null
          });
        }
      }
      break;
      
    default:
      console.log('Unknown message from service worker:', data);
  }
};

// Update service worker when needed
export const updateServiceWorker = async () => {
  if (swRegistration) {
    try {
      await swRegistration.update();
      console.log('Service Worker updated');
    } catch (error) {
      console.error('Service Worker update failed:', error);
    }
  }
};
