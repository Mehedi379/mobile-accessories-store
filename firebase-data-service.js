/**
 * 🔥 Gripzy — Firebase Data Service
 * ===================================
 * Handles all Firestore CRUD operations.
 * FIREBASE-ONLY mode — no localStorage fallback for synced data.
 * Cart, wishlist, addresses, guest ID stay local (per-device).
 */

(function() {
  'use strict';

  // ============== INITIALIZATION ==============
  let isReady = false;
  let initError = null;
  const pendingOps = [];

  function ready() {
    return isReady;
  }

  function waitForReady() {
    return new Promise(resolve => {
      if (isReady) return resolve(true);
      pendingOps.push(resolve);
    });
  }

  function getInitError() {
    return initError;
  }

  // Initialize Firebase
  function init() {
    try {
      const ok = window.initFirebase && window.initFirebase();
      isReady = ok;
      if (!ok) initError = 'Firebase SDK not available';
    } catch (e) {
      initError = e.message || 'Firebase init failed';
      console.warn('[FirebaseData] Init error:', e);
      isReady = false;
    }
    
    // Resolve pending operations
    pendingOps.forEach(fn => fn(isReady));
    pendingOps.length = 0;
  }

  // Auto-init if DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ============== GENERIC CRUD (Firebase ONLY) ==============
  
  /**
   * Get all documents from a collection — Firebase only
   */
  async function getAll(collectionName, lsKey, fallback) {
    if (isReady && window.db) {
      try {
        const snap = await window.db.collection(collectionName).get();
        if (!snap.empty) {
          const docs = [];
          snap.forEach(doc => docs.push({ id: doc.id, ...doc.data() }));
          return docs;
        }
        return []; // empty collection — not an error
      } catch (e) {
        console.warn(`[FirebaseData] getAll(${collectionName}) failed:`, e);
        throw new Error(`Failed to load ${collectionName}: ${e.message}`);
      }
    }
    
    // Firebase not ready — throw error
    throw new Error(`Firebase not connected. Cannot load ${collectionName}.`);
  }

  /**
   * Listen to a collection in real-time (admin panel).
   * Firebase ONLY — no localStorage cache.
   * Calls `onChange` with full data whenever something changes.
   * Returns unsubscribe function.
   */
  function listenAll(collectionName, lsKey, fallback, onChange) {
    if (isReady && window.db) {
      try {
        const unsubscribe = window.db.collection(collectionName)
          .onSnapshot(snap => {
            const docs = [];
            snap.forEach(doc => docs.push({ id: doc.id, ...doc.data() }));
            if (onChange) onChange(docs);
          }, error => {
            console.warn(`[FirebaseData] listenAll(${collectionName}) error:`, error);
          });
        return unsubscribe;
      } catch (e) {
        console.warn(`[FirebaseData] listenAll(${collectionName}) init failed:`, e);
      }
    }
    
    // Firebase not ready — fire onChange with empty data
    if (onChange) onChange(Array.isArray(fallback) ? [] : fallback);
    return () => {}; // no-op unsubscribe
  }

  /**
   * Add a document to a collection — Firebase only
   */
  async function add(collectionName, lsKey, data) {
    if (isReady && window.db) {
      try {
        const docRef = await window.db.collection(collectionName).add(data);
        return { id: docRef.id, ...data };
      } catch (e) {
        console.error(`[FirebaseData] add(${collectionName}) failed:`, e);
        throw new Error(`Failed to save: ${e.message}`);
      }
    }
    
    throw new Error('Firebase not connected. Cannot save data.');
  }

  /**
   * Update a document in a collection — Firebase only
   */
  async function update(collectionName, lsKey, id, data) {
    if (isReady && window.db) {
      try {
        await window.db.collection(collectionName).doc(id).update(data);
        return true;
      } catch (e) {
        console.error(`[FirebaseData] update(${collectionName}) failed:`, e);
        throw new Error(`Failed to update: ${e.message}`);
      }
    }
    
    throw new Error('Firebase not connected. Cannot update data.');
  }

  /**
   * Delete a document from a collection — Firebase only
   */
  async function remove(collectionName, lsKey, id) {
    if (isReady && window.db) {
      try {
        await window.db.collection(collectionName).doc(id).delete();
        return true;
      } catch (e) {
        console.error(`[FirebaseData] remove(${collectionName}) failed:`, e);
        throw new Error(`Failed to delete: ${e.message}`);
      }
    }
    
    throw new Error('Firebase not connected. Cannot delete data.');
  }

  /**
   * Set (overwrite) a single document — Firebase only
   */
  async function set(collectionName, lsKey, id, data) {
    if (isReady && window.db) {
      try {
        await window.db.collection(collectionName).doc(id).set(data);
        return true;
      } catch (e) {
        console.error(`[FirebaseData] set(${collectionName}) failed:`, e);
        throw new Error(`Failed to save: ${e.message}`);
      }
    }
    
    throw new Error('Firebase not connected. Cannot save data.');
  }

  // ============== EXPORT ==============
  window.FirebaseDataService = {
    ready,
    waitForReady,
    getInitError,
    init,
    
    // Storage keys (kept for backward compat — no longer used for reads/writes)
    LS_KEYS: {
      PRODUCTS: 'ma-products-v1',
      ORDERS: 'ma-orders-v1',
      SETTINGS: 'ma-settings-v1',
      REVIEWS: 'ma-admin-reviews-v1',
      USERS: 'ma-registered-users',
      CATEGORIES: 'ma-categories-v1',
      PROMO_CODES: 'ma-promo-codes-v1'
    },
    
    COLLECTIONS: {
      PRODUCTS: 'products',
      ORDERS: 'orders',
      SETTINGS: 'settings',
      REVIEWS: 'reviews',
      USERS: 'users',
      CATEGORIES: 'categories',
      PROMO_CODES: 'promoCodes'
    },
    
    // CRUD operations
    getAll,
    listenAll,
    add,
    update,
    remove,
    set
  };

  console.log('[FirebaseDataService] ✅ Loaded (Firebase-only mode)');
})();
