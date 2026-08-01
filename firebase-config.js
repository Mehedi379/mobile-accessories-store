/**
 * 🔥 Gripzy — Firebase Configuration
 * =====================================
 * 
 * ⚠️  IMPORTANT: Replace the placeholder values below with YOUR Firebase project config.
 * 
 * How to get your Firebase config:
 * 1. Go to https://console.firebase.google.com/
 * 2. Create a new project (or use existing)
 * 3. Go to Project Settings → General → Your apps → Web app
 * 4. Copy the config object values
 * 5. Paste them below
 * 
 * Also enable Firestore Database:
 * 1. In Firebase Console → Firestore Database → Create database
 * 2. Choose "Start in test mode" (for development)
 * 3. Select your region
 */

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDu5nlTK6xvRAlVA0kXm_G1PDJMMqZJv7M",
  authDomain: "gripzy-dbc0f.firebaseapp.com",
  projectId: "gripzy-dbc0f",
  storageBucket: "gripzy-dbc0f.firebasestorage.app",
  messagingSenderId: "414949454582",
  appId: "1:414949454582:web:bc570aaf17aecc807d32d7",
  measurementId: "G-TPM03CBXER"
};

// Firestore collection names
const FIRESTORE_COLLECTIONS = {
  PRODUCTS: 'products',
  ORDERS: 'orders',
  SETTINGS: 'settings',
  REVIEWS: 'reviews',
  USERS: 'users'
};

// Track initialization state
let firebaseInitialized = false;

// Initialize Firebase immediately at load time so Auth, Firestore, etc. are ready
// before any inline script tries to use them (prevents "No Firebase App created" error)
try {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    window.db = firebase.firestore();
    firebaseInitialized = true;
    
    // Enable offline persistence (works even when offline!)
    window.db.enablePersistence()
      .then(() => console.log('[Firebase] ✅ Offline persistence enabled'))
      .catch(function(err) {
        if (err.code === 'failed-precondition') {
          console.warn('[Firebase] ⚠️ Persistence failed (multiple tabs open)');
        } else if (err.code === 'unimplemented') {
          console.warn('[Firebase] ⚠️ Persistence not supported in this browser');
        }
      });
    
    console.log('[Firebase] ✅ Initialized successfully');
  } else {
    console.warn('[Firebase] SDK not loaded. Using localStorage fallback.');
  }
} catch (e) {
  console.error('[Firebase] ❌ Init failed:', e);
}

// Backward-compatible initFirebase() for firebase-data-service.js
// Returns immediately since Firebase is already initialized above
function initFirebase() {
  if (firebaseInitialized) return true;
  if (typeof firebase === 'undefined') {
    console.warn('[Firebase] SDK not loaded. Using localStorage fallback.');
    return false;
  }
  firebaseInitialized = true;
  return true;
}
