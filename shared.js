/**
 * Mobile Accessories E-commerce - Shared JavaScript Module
 * Centralized functions for all pages
 */

(function() {
  'use strict';

  // ============== STORAGE KEYS ==============
  const KEYS = {
    PAGES: 'ma-pages',
    PRODUCTS: 'ma-products-v1',
    ORDERS: 'ma-orders-v1',
    CART: 'ma-cart',
    WISHLIST: 'ma-wishlist',
    ACCOUNT: 'ma-account',
    SETTINGS: 'ma-settings-v1',
    REVIEWS: 'ma-admin-reviews-v1',
    THEME: 'ma-theme',
    USERS: 'ma-registered-users',
    CATEGORIES: 'ma-categories-v1',
    SAVED_ADDRESSES: 'ma-saved-addresses',
    PROMO_CODES: 'ma-promo-codes-v1',
    GUEST_ID: 'ma-guest-id',
    LAST_SYNCED: 'ma-last-synced'
  };

  // ============== CURRENCY SYMBOLS ==============
  const CURRENCY_SYMBOLS = {
    USD: '$',
    BDT: '৳',
    INR: '₹'
  };

  // ============== DEFAULT SETTINGS ==============
  const DEFAULT_SETTINGS = {
    storeName: 'Gripzy',
    supportEmail: 'support@gripzy.com',
    supportPhone: '+1 (800) 555-0192',
    address: 'Gulshan Avenue, Dhaka 1212, Bangladesh',
    currency: 'BDT',
    enableCheckout: true,
    hideOutOfStock: false,
    enableCOD: true,
    enableCard: true,
    enableBkash: true,
    enableNagad: true,
    enableWallet: true,
    enableRocket: true,
    bkashNumber: '01XXXXXXXXX',
    nagadNumber: '01XXXXXXXXX',
    lowStockAlerts: true,
    orderEmails: true,
    taxRate: 0,
    shippingCost: 6,
    freeShippingThreshold: 40,
    expressShippingCost: 12,
    storeHours: '9:00 AM - 9:00 PM'
  };

  // ============== DEFAULT CATEGORIES (with subcategory support) ==============
  const DEFAULT_CATEGORIES = [
    { name: 'Chargers', icon: 'zap', subcategories: [] },
    { name: 'Earbuds', icon: 'headphones', subcategories: [] },
    { name: 'Cases', icon: 'smartphone', subcategories: [] },
    { name: 'Cables', icon: 'cable', subcategories: [] },
    { name: 'Power Banks', icon: 'battery-charging', subcategories: [] },
    { name: 'Mounts', icon: 'car', subcategories: [] }
  ];

  /**
   * Legacy CATEGORIES for backward compatibility (no subcategories)
   * New code should use loadCategories() instead
   */
  const CATEGORIES = DEFAULT_CATEGORIES.map(c => ({ name: c.name, icon: c.icon }));

  /**
   * Load categories from localStorage with subcategory support
   * Falls back to DEFAULT_CATEGORIES if nothing saved
   */
  function loadCategories() {
    try {
      const raw = localStorage.getItem(KEYS.CATEGORIES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          // Ensure each category has subcategories array
          return parsed.map(c => ({
            ...c,
            subcategories: Array.isArray(c.subcategories) ? c.subcategories : []
          }));
        }
      }
    } catch (e) {
      console.warn('Failed to load categories, using defaults:', e);
    }
    // Migrate from old format if needed
    const oldRaw = localStorage.getItem('ma-categories');
    if (oldRaw) {
      try {
        const oldParsed = JSON.parse(oldRaw);
        if (Array.isArray(oldParsed) && oldParsed.length) {
          const migrated = oldParsed.map(c => ({
            name: c.name || c,
            icon: c.icon || 'tag',
            subcategories: c.subcategories || []
          }));
          write(KEYS.CATEGORIES, migrated);
          localStorage.removeItem('ma-categories');
          return migrated;
        }
      } catch (e) {}
    }
    // Save defaults if nothing exists
    const defaults = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    write(KEYS.CATEGORIES, defaults);
    return defaults;
  }

  /**
   * Save categories to localStorage + Firebase
   */
  function saveCategories(cats) {
    write(KEYS.CATEGORIES, cats);
    // 🔥 Fire-and-forget Firebase sync
    saveCategoriesToFirebase(cats).catch(() => {});
    return true;
  }

  /**
   * Add a new category
   */
  function addCategory(name, icon) {
    const cats = loadCategories();
    if (cats.find(c => c.name.toLowerCase() === name.toLowerCase())) {
      return null; // duplicate
    }
    cats.push({ name, icon: icon || 'tag', subcategories: [] });
    saveCategories(cats);
    return cats;
  }

  /**
   * Delete a category by name
   */
  function deleteCategory(name) {
    let cats = loadCategories();
    cats = cats.filter(c => c.name !== name);
    saveCategories(cats);
    return cats;
  }

  /**
   * Add a subcategory to a category
   */
  function addSubcategory(categoryName, subName) {
    const cats = loadCategories();
    const cat = cats.find(c => c.name === categoryName);
    if (!cat) return null;
    if (cat.subcategories.find(s => s.toLowerCase() === subName.toLowerCase())) {
      return null; // duplicate
    }
    cat.subcategories.push(subName);
    saveCategories(cats);
    return cats;
  }

  /**
   * Delete a subcategory from a category
   */
  function deleteSubcategory(categoryName, subName) {
    const cats = loadCategories();
    const cat = cats.find(c => c.name === categoryName);
    if (!cat) return null;
    cat.subcategories = cat.subcategories.filter(s => s !== subName);
    saveCategories(cats);
    return cats;
  }

  /**
   * Get category names array (for dropdowns)
   */
  function getCategoryNames() {
    return loadCategories().map(c => c.name);
  }

  /**
   * Get subcategories for a given category
   */
  function getSubcategories(categoryName) {
    const cats = loadCategories();
    const cat = cats.find(c => c.name === categoryName);
    return cat ? [...cat.subcategories] : [];
  }

  // ============== COLOR NAME MAP (for order tracking) ==============
  const COLOR_NAMES = {
    '#141210': 'Black',
    '#e8e4dd': 'White',
    '#f5f2ec': 'Ivory',
    '#c9c5bd': 'Silver',
    '#8a8f99': 'Gray',
    '#3a5a8c': 'Navy Blue',
    '#b5651d': 'Brown',
    '#d4af37': 'Gold'
  };

  /**
   * Convert hex color to human-readable name
   */
  function colorName(hex) {
    return COLOR_NAMES[hex] || hex;
  }

  // ============== SEED PRODUCTS ==============
  // ============== SEED PROMO CODES ==============
  const SEED_PROMO_CODES = [
    { id: 'SAVE10', code: 'SAVE10', discount: 10, enabled: true, createdAt: '2026-07-01', used: 0 },
    { id: 'GRIPZY15', code: 'GRIPZY15', discount: 15, enabled: true, createdAt: '2026-07-01', used: 0 },
    { id: 'WELCOME20', code: 'WELCOME20', discount: 20, enabled: false, createdAt: '2026-07-15', used: 0 },
    { id: 'SUMMER25', code: 'SUMMER25', discount: 25, enabled: true, createdAt: '2026-07-20', used: 0 }
  ];

  /**
   * Load promo codes from localStorage with seed fallback
   */
  function loadPromoCodes() {
    try {
      const raw = localStorage.getItem(KEYS.PROMO_CODES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load promo codes, using seed:', e);
    }
    const seed = JSON.parse(JSON.stringify(SEED_PROMO_CODES));
    write(KEYS.PROMO_CODES, seed);
    return seed;
  }

  /**
   * Save promo codes to localStorage + Firebase
   */
  function savePromoCodes(codes) {
    write(KEYS.PROMO_CODES, codes);
    // 🔥 Fire-and-forget Firebase sync
    savePromoCodesToFirebase(codes).catch(() => {});
    return true;
  }

  /**
   * Validate a promo code — returns { valid, code, discount, message } or null
   */
  function validatePromoCode(code) {
    if (!code || !code.trim()) return { valid: false, message: 'Please enter a promo code' };
    const codes = loadPromoCodes();
    const match = codes.find(c => c.code.toUpperCase() === code.trim().toUpperCase());
    if (!match) return { valid: false, message: 'Invalid promo code' };
    if (!match.enabled) return { valid: false, message: 'This promo code is no longer valid' };
    return { valid: true, code: match.code, discount: match.discount, message: `${match.discount}% off applied!` };
  }

  /**
   * Generate a random promo code
   */
  function generatePromoCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Toggle promo code enabled/disabled
   */
  function togglePromoCode(codeId) {
    const codes = loadPromoCodes();
    const match = codes.find(c => c.id === codeId);
    if (!match) return null;
    match.enabled = !match.enabled;
    savePromoCodes(codes);
    return codes;
  }

  /**
   * Delete a promo code
   */
  function deletePromoCode(codeId) {
    let codes = loadPromoCodes();
    codes = codes.filter(c => c.id !== codeId);
    savePromoCodes(codes);
    return codes;
  }

  /**
   * Add a new promo code
   */
  function addPromoCode(code, discount) {
    const codes = loadPromoCodes();
    const upperCode = code.trim().toUpperCase();
    if (codes.find(c => c.code === upperCode)) return { success: false, message: 'Code already exists' };
    const id = upperCode + '-' + Date.now().toString(36);
    codes.push({
      id,
      code: upperCode,
      discount: Math.min(Math.max(Number(discount) || 0, 1), 100),
      enabled: true,
      createdAt: new Date().toISOString().slice(0, 10),
      used: 0
    });
    savePromoCodes(codes);
    return { success: true, codes };
  }

  const SEED_PRODUCTS = [
    { id: 1, sku: 'MA-CHG-0001', name: 'GaN 65W Fast Charger', brand: 'VoltCore', category: 'Chargers', price: 42, original: 59, discount: 29, stockType: 'in', units: 184, colors: ['#141210','#e8e4dd'], reviews: 214, featured: true, bestseller: true, newArrival: false, image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80', desc: 'Compact GaN charger delivering 65W across USB-C. Fast enough to power a phone to 50% in about 20 minutes.', specs: { Output: '65W USB-C', Ports: '2× USB-C, 1× USB-A', Tech: 'GaN II', Warranty: '2 years' } },
    { id: 7, sku: 'MA-CHG-0007', name: 'Wireless Charging Pad', brand: 'VoltCore', category: 'Chargers', price: 29, original: 42, discount: 31, stockType: 'in', units: 96, colors: ['#141210','#f5f2ec'], reviews: 132, featured: false, bestseller: false, newArrival: false, image: 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?auto=format&fit=crop&w=800&q=80', desc: 'Slim 15W wireless pad with a grippy surface and case-friendly charging.', specs: { Output: '15W Qi', Surface: 'Anti-slip TPU', Indicator: 'Soft LED', Warranty: '2 years' } },
    { id: 14, sku: 'MA-CHG-0014', name: 'MagSafe Charger 15W', brand: 'VoltCore', category: 'Chargers', price: 38, original: 52, discount: 27, stockType: 'low', units: 12, colors: ['#141210','#e8e4dd'], reviews: 176, featured: false, bestseller: false, newArrival: true, image: 'https://images.unsplash.com/photo-1591290619762-aa5b0b6f1c8a?auto=format&fit=crop&w=800&q=80', desc: 'Magnetic snap-on charging with braided cable and aluminum body.', specs: { Output: '15W MagSafe', Cable: '1.5m braided', Body: 'Aluminum', Warranty: '2 years' } },
    { id: 2, sku: 'MA-EAR-0002', name: 'Pro ANC Earbuds', brand: 'Sona Audio', category: 'Earbuds', price: 89, original: 129, discount: 31, stockType: 'low', units: 8, colors: ['#141210','#f5f2ec','#b5651d'], reviews: 342, featured: true, bestseller: true, newArrival: false, image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80', desc: 'Active noise cancelling earbuds with rich sound, 30h with case.', specs: { ANC: 'Hybrid, 42dB', Battery: '8h + 22h case', Bluetooth: '5.3', Water: 'IPX4' } },
    { id: 15, sku: 'MA-EAR-0015', name: 'Studio Wireless Headphones', brand: 'Sona Audio', category: 'Earbuds', price: 119, original: 169, discount: 30, stockType: 'in', units: 54, colors: ['#141210','#f5f2ec'], reviews: 289, featured: true, bestseller: false, newArrival: true, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80', desc: 'Over-ear headphones with plush cushions and 40h playback.', specs: { Drivers: '40mm', Battery: '40h', Bluetooth: '5.3', ANC: 'Yes' } },
    { id: 3, sku: 'MA-CAS-0003', name: 'Armor Clear Case', brand: 'ShellGuard', category: 'Cases', price: 24, original: 34, discount: 29, stockType: 'in', units: 210, colors: ['#c9c5bd','#141210','#3a5a8c'], reviews: 156, featured: false, bestseller: true, newArrival: false, image: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80', desc: 'Crystal-clear case with reinforced corners and anti-yellow coating.', specs: { Drop: '3m tested', Material: 'TPU + PC', Coating: 'Anti-yellow', Compatible: 'MagSafe' } },
    { id: 18, sku: 'MA-CAS-0018', name: 'Rugged Defender Case', brand: 'ShellGuard', category: 'Cases', price: 32, original: 45, discount: 29, stockType: 'low', units: 15, colors: ['#141210','#3a5a8c'], reviews: 168, featured: false, bestseller: false, newArrival: true, image: 'https://images.unsplash.com/photo-1541877944-ac82a091518a?auto=format&fit=crop&w=800&q=80', desc: 'Military-grade protection with a built-in kickstand.', specs: { Drop: '4m tested', Standard: 'MIL-STD-810G', Extra: 'Kickstand', Compatible: 'MagSafe' } },
    { id: 4, sku: 'MA-CAB-0004', name: 'Braided USB-C Cable 2m', brand: 'VoltCore', category: 'Cables', price: 16, original: 24, discount: 33, stockType: 'in', units: 480, colors: ['#141210','#8a8f99','#b5651d'], reviews: 421, featured: false, bestseller: true, newArrival: false, image: 'https://images.unsplash.com/photo-1558756520-22cfe5d382ca?auto=format&fit=crop&w=800&q=80', desc: 'Nylon-braided USB-C cable rated for 100W and 480Mbps.', specs: { Length: '2m', Power: '100W', Data: '480Mbps', Bend: '25,000+' } },
    { id: 19, sku: 'MA-CAB-0019', name: '3-in-1 Charging Cable', brand: 'VoltCore', category: 'Cables', price: 22, original: 32, discount: 31, stockType: 'in', units: 132, colors: ['#141210','#8a8f99'], reviews: 189, featured: false, bestseller: false, newArrival: false, image: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=800&q=80', desc: 'One cable, three tips: USB-C, Lightning, Micro-USB.', specs: { Tips: 'USB-C / Lightning / Micro', Power: '60W', Length: '1.2m', Jacket: 'Braided' } },
    { id: 5, sku: 'MA-POW-0005', name: '20000mAh Power Bank', brand: 'CellMax', category: 'Power Banks', price: 54, original: 75, discount: 28, stockType: 'in', units: 88, colors: ['#141210','#e8e4dd'], reviews: 267, featured: true, bestseller: true, newArrival: false, image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80', desc: 'High-capacity bank with 22.5W output and digital readout.', specs: { Capacity: '20000mAh', Output: '22.5W', Display: 'Digital %', Ports: '2× USB-C' } },
    { id: 21, sku: 'MA-POW-0021', name: 'MagSafe Battery Pack', brand: 'VoltCore', category: 'Power Banks', price: 48, original: 66, discount: 27, stockType: 'low', units: 9, colors: ['#141210','#e8e4dd'], reviews: 198, featured: false, bestseller: false, newArrival: true, image: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=800&q=80', desc: 'Magnetic battery that snaps on and charges wirelessly.', specs: { Capacity: '5000mAh', Output: '7.5W MagSafe', Attach: 'Magnetic', Passthrough: 'Yes' } },
    { id: 6, sku: 'MA-MNT-0006', name: 'MagSafe Car Mount', brand: 'DriveGrip', category: 'Mounts', price: 32, original: 45, discount: 29, stockType: 'low', units: 11, colors: ['#141210'], reviews: 143, featured: false, bestseller: false, newArrival: false, image: 'https://images.unsplash.com/photo-1519558260268-cde7e03a0152?auto=format&fit=crop&w=800&q=80', desc: 'Strong magnetic vent mount with one-hand snap-on.', specs: { Mount: 'Air vent', Hold: 'Magnetic', Rotation: '360°', Compatible: 'MagSafe' } },
    { id: 12, sku: 'MA-MNT-0012', name: 'Adjustable Desk Stand', brand: 'DriveGrip', category: 'Mounts', price: 27, original: 38, discount: 29, stockType: 'in', units: 143, colors: ['#141210','#8a8f99'], reviews: 176, featured: false, bestseller: false, newArrival: false, image: 'https://images.unsplash.com/photo-1512499617640-c74ae3a79d37?auto=format&fit=crop&w=800&q=80', desc: 'Aluminum desk stand with adjustable height and angle.', specs: { Material: 'Aluminum', Angle: 'Adjustable', Height: 'Adjustable', Base: 'Weighted' } }
  ];

  // ============== SEED ORDERS ==============
  const SEED_ORDERS = [
    { id: 'MA-483027', customer: 'Mehedi Hassan', email: 'hassan@email.com', phone: '+880 1712 345678', date: '2026-07-14', address: '123 Gulshan Ave, Dhaka 1212, Bangladesh', payment: 'Credit card', status: 'pending', items: [ { id: 1, qty: 1 }, { id: 2, qty: 1 }, { id: 4, qty: 2 } ], delivery: 0, discount: 16 },
    { id: 'MA-482910', customer: 'Sara Rahman', email: 'sara.r@email.com', phone: '+880 1811 220033', date: '2026-07-13', address: '9 Banani Rd 11, Dhaka 1213, Bangladesh', payment: 'Mobile wallet (bKash)', status: 'processing', items: [ { id: 15, qty: 1 }, { id: 19, qty: 1 } ], delivery: 0, discount: 0 },
    { id: 'MA-482744', customer: 'Daniel Cole', email: 'dcole@email.com', phone: '+1 415 555 0132', date: '2026-07-12', address: '742 Market St, San Francisco, CA 94102, USA', payment: 'Credit card', status: 'shipped', items: [ { id: 5, qty: 1 }, { id: 21, qty: 1 } ], delivery: 12, discount: 0 },
    { id: 'MA-482611', customer: 'Aisha Karim', email: 'aisha.k@email.com', phone: '+971 50 123 4567', date: '2026-07-11', address: 'Marina Walk 22, Dubai, UAE', payment: 'Cash on delivery', status: 'delivered', items: [ { id: 3, qty: 2 }, { id: 4, qty: 3 } ], delivery: 6, discount: 0 },
    { id: 'MA-482498', customer: 'Tanvir Ahmed', email: 'tanvir@email.com', phone: '+880 1911 887766', date: '2026-07-10', address: '55 Dhanmondi 27, Dhaka 1209, Bangladesh', payment: 'Credit card', status: 'delivered', items: [ { id: 14, qty: 1 } ], delivery: 6, discount: 0 },
    { id: 'MA-482355', customer: 'Priya Nair', email: 'priya.n@email.com', phone: '+91 98765 43210', date: '2026-07-09', address: '12 MG Road, Bengaluru 560001, India', payment: 'Mobile wallet', status: 'cancelled', items: [ { id: 2, qty: 1 } ], delivery: 0, discount: 0 },
    { id: 'MA-482201', customer: 'Daniel Cole', email: 'dcole@email.com', phone: '+1 415 555 0132', date: '2026-07-08', address: '742 Market St, San Francisco, CA 94102, USA', payment: 'Credit card', status: 'delivered', items: [ { id: 6, qty: 1 }, { id: 12, qty: 1 } ], delivery: 0, discount: 8 },
    { id: 'MA-482087', customer: 'Aisha Karim', email: 'aisha.k@email.com', phone: '+971 50 123 4567', date: '2026-07-07', address: 'Marina Walk 22, Dubai, UAE', payment: 'Cash on delivery', status: 'delivered', items: [ { id: 5, qty: 2 } ], delivery: 0, discount: 0 },
    { id: 'MA-481990', customer: 'Sara Rahman', email: 'sara.r@email.com', phone: '+880 1811 220033', date: '2026-07-06', address: '9 Banani Rd 11, Dhaka 1213, Bangladesh', payment: 'Credit card', status: 'delivered', items: [ { id: 3, qty: 1 }, { id: 19, qty: 2 } ], delivery: 0, discount: 0 }
  ];

  // ============== SEED REVIEWS ==============
  const SEED_REVIEWS = [
    { id: 'rv-1', productId: 1, productName: 'GaN 65W Fast Charger', customer: 'Priya N.', rating: 5, date: '2026-07-12', status: 'published', text: 'Fast, compact, and premium. Exactly what I wanted.', helpful: 24 },
    { id: 'rv-2', productId: 2, productName: 'Pro ANC Earbuds', customer: 'Marcus T.', rating: 5, date: '2026-07-11', status: 'published', text: 'Great sound and real ANC. Easy recommend.', helpful: 18 },
    { id: 'rv-3', productId: 3, productName: 'Armor Clear Case', customer: 'Lena K.', rating: 4, date: '2026-07-10', status: 'pending', text: 'Looks good and feels solid. Just wish it had more grip.', helpful: 4 },
    { id: 'rv-4', productId: 5, productName: '20000mAh Power Bank', customer: 'Tanvir H.', rating: 5, date: '2026-07-09', status: 'published', text: 'Super useful for travel. Charges fast and lasts.', helpful: 12 },
    { id: 'rv-5', productId: 14, productName: 'MagSafe Charger 15W', customer: 'Sara M.', rating: 3, date: '2026-07-08', status: 'hidden', text: 'Works okay, but I expected stronger magnets.', helpful: 2 },
    { id: 'rv-6', productId: 19, productName: '3-in-1 Charging Cable', customer: 'Aisha Karim', rating: 4, date: '2026-07-07', status: 'pending', text: 'Very handy. Good for trips and desk setup.', helpful: 6 }
  ];

  // ============== FIREBASE HELPER ==============
  
  /**
   * Check if Firebase Data Service is available and ready
   */
  function isFirebaseReady() {
    return typeof window.FirebaseDataService !== 'undefined' && 
           window.FirebaseDataService.ready && 
           window.FirebaseDataService.ready();
  }

  /**
   * Wait for Firebase to be ready (or timeout after 3s)
   */
  function waitForFirebase(timeoutMs = 3000) {
    if (isFirebaseReady()) return Promise.resolve(true);
    
    return new Promise(resolve => {
      const check = () => {
        if (isFirebaseReady()) {
          resolve(true);
        }
      };
      
      // Check periodically
      const interval = setInterval(check, 100);
      
      // Timeout
      setTimeout(() => {
        clearInterval(interval);
        resolve(false);
      }, timeoutMs);
      
      // Also use the ready promise
      if (window.FirebaseDataService && window.FirebaseDataService.waitForReady) {
        window.FirebaseDataService.waitForReady().then(ready => {
          clearInterval(interval);
          resolve(ready);
        });
      }
    });
  }

  const FDS = () => window.FirebaseDataService;

  // ============== FIREBASE SYNCED DATA LOADERS ==============
  
  /**
   * Load products — Firebase ONLY
   */
  async function loadProductsAsync() {
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      throw new Error('Firebase not connected. Cannot load products.');
    }
    
    const products = await FDS().getAll(
      FDS().COLLECTIONS.PRODUCTS,
      FDS().LS_KEYS.PRODUCTS,
      SEED_PRODUCTS
    );
    return (products || []).map(normalizeProduct);
  }

  /**
   * Load orders — Firebase ONLY
   */
  async function loadOrdersAsync() {
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      throw new Error('Firebase not connected. Cannot load orders.');
    }
    
    const orders = await FDS().getAll(
      FDS().COLLECTIONS.ORDERS,
      FDS().LS_KEYS.ORDERS,
      SEED_ORDERS
    );
    return orders || [];
  }

  /**
   * Load reviews — Firebase ONLY
   */
  async function loadReviewsAsync() {
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      throw new Error('Firebase not connected. Cannot load reviews.');
    }
    
    const reviews = await FDS().getAll(
      FDS().COLLECTIONS.REVIEWS,
      FDS().LS_KEYS.REVIEWS,
      SEED_REVIEWS
    );
    return reviews || [];
  }

  /**
   * Load categories — Firebase ONLY
   */
  async function loadCategoriesAsync() {
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      throw new Error('Firebase not connected. Cannot load categories.');
    }
    
    const cats = await FDS().getAll(
      FDS().COLLECTIONS.CATEGORIES,
      FDS().LS_KEYS.CATEGORIES,
      DEFAULT_CATEGORIES
    );
    if (cats && cats.length) {
      return cats.map(c => ({
        ...c,
        subcategories: Array.isArray(c.subcategories) ? c.subcategories : []
      }));
    }
    return JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
  }

  /**
   * Load promo codes — Firebase ONLY
   */
  async function loadPromoCodesAsync() {
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      throw new Error('Firebase not connected. Cannot load promo codes.');
    }
    
    const codes = await FDS().getAll(
      FDS().COLLECTIONS.PROMO_CODES,
      FDS().LS_KEYS.PROMO_CODES,
      SEED_PROMO_CODES
    );
    return (codes || []).map(c => ({
      id: c.id || c.code + '-' + Date.now(),
      code: c.code,
      discount: c.discount || 0,
      enabled: typeof c.enabled === 'boolean' ? c.enabled : true,
      createdAt: c.createdAt || new Date().toISOString().slice(0, 10),
      used: c.used || 0
    }));
  }

  /**
   * Load settings — Firebase ONLY
   */
  async function loadSettingsAsync() {
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      throw new Error('Firebase not connected. Cannot load settings.');
    }
    
    const settings = await FDS().getAll(
      FDS().COLLECTIONS.SETTINGS,
      FDS().LS_KEYS.SETTINGS,
      [DEFAULT_SETTINGS]
    );
    return settings && settings.length ? { ...DEFAULT_SETTINGS, ...settings[0] } : { ...DEFAULT_SETTINGS };
  }

  // ============== FIREBASE SYNCED SAVERS ==============
  
  /**
   * Recursively strip values Firestore cannot store (undefined, null, NaN,
   * Infinity, functions) so a missing form field never breaks an order/product
   * sync. Firestore rejects `undefined` with "Unsupported field value".
   */
  function sanitizeForFirestore(value) {
    if (value === undefined || value === null) return null;
    if (value instanceof Date) return value; // Firestore supports Date natively
    if (typeof value === 'number' && !isFinite(value)) return null;
    if (Array.isArray(value)) return value.map(sanitizeForFirestore);
    if (typeof value === 'object') {
      const clean = {};
      for (const k of Object.keys(value)) {
        const v = sanitizeForFirestore(value[k]);
        if (v !== undefined) clean[k] = v; // keep nulls (Firestore-safe), drop only undefined
      }
      return clean;
    }
    return value;
  }

  /**
   * Save product to Firebase ONLY
   */
  async function saveProductToFirebase(product) {
    await waitForFirebase();
    
    if (!isFirebaseReady()) return false;
    
    try {
      const clean = sanitizeForFirestore(product);
      // Query-by-id first: editing a legacy .add()-created product must update the
      // existing auto-ID doc instead of creating a duplicate named-ID doc.
      if (product.id) {
        const _snap = await window.db.collection(FDS().COLLECTIONS.PRODUCTS).where('id', '==', product.id).get();
        if (!_snap.empty) {
          await Promise.all(_snap.docs.map(d => d.ref.set(clean)));
        } else {
          await window.db.collection(FDS().COLLECTIONS.PRODUCTS).doc(String(product.id)).set(clean);
        }
      } else {
        await window.db.collection(FDS().COLLECTIONS.PRODUCTS).add(clean);
      }
      return true;
    } catch (e) {
      console.warn('[Firebase] Product sync failed:', e);
      return false;
    }
  }

  /**
   * Delete product from Firebase ONLY (by product id — doc id = product id)
   */
  async function deleteProductToFirebase(productId) {
    await waitForFirebase();
    
    if (isFirebaseReady()) {
      try {
        // Query-by-id pattern (consistent with orders/reviews) - heals legacy auto doc IDs
        const _snap = await window.db.collection(FDS().COLLECTIONS.PRODUCTS).where('id', '==', productId).get();
        if (!_snap.empty) { await Promise.all(_snap.docs.map(d => d.ref.delete())); }
        else { await window.db.collection(FDS().COLLECTIONS.PRODUCTS).doc(String(productId)).delete(); }
        console.log('[Firebase] ✅ Product deleted from cloud:', productId);
        return true;
      } catch (e) {
        console.warn('[Firebase] Product delete failed:', e);
        return false;
      }
    }
    return false;
  }

  /**
   * Save order to Firebase ONLY
   */
  async function saveOrderToFirebase(order) {
    await waitForFirebase();
    
    if (isFirebaseReady()) {
      try {
        // 🔥 Direct Firestore write — cloud ONLY (sanitized for Firestore)
        const clean = sanitizeForFirestore(order);
        if (order.id) {
          await window.db.collection(FDS().COLLECTIONS.ORDERS).doc(String(order.id)).set(clean);
        } else {
          await window.db.collection(FDS().COLLECTIONS.ORDERS).add(clean);
        }
        console.log('[Firebase] ✅ Order synced to cloud');
        return true;
      } catch (e) {
        console.warn('[Firebase] Order sync failed:', e);
        return false;
      }
    }
    
    return false;
  }

  /**
   * Save settings to Firebase ONLY
   */
  async function saveSettingsToFirebase(settings) {
    await waitForFirebase();
    
    if (isFirebaseReady()) {
      try {
        await window.db.collection(FDS().COLLECTIONS.SETTINGS).doc('store_settings').set(sanitizeForFirestore(settings));
        return true;
      } catch (e) {
        console.warn('[Firebase] Settings sync failed:', e);
        return false;
      }
    }
    return false;
  }

  /**
   * Save reviews to Firebase ONLY
   */
  async function saveReviewToFirebase(review) {
    await waitForFirebase();
    
    if (isFirebaseReady()) {
      try {
        const clean = sanitizeForFirestore(review);
        // Use review.id as the doc ID so admin moderation (doc(id).update / .delete) works
        if (review.id) {
          await window.db.collection(FDS().COLLECTIONS.REVIEWS).doc(String(review.id)).set(clean);
        } else {
          await window.db.collection(FDS().COLLECTIONS.REVIEWS).add(clean);
        }
        return true;
      } catch (e) {
        console.warn('[Firebase] Review sync failed:', e);
        return false;
      }
    }
    return false;
  }

  /**
   * Toggle a 'Helpful' like on a review — per-device (guest ID), no login needed.
   * No admin approval required: the like applies immediately and everyone sees the count.
   * Returns { liked, count, likedBy } or null on failure.
   */
  async function toggleReviewHelpful(review) {
    await waitForFirebase();
    if (!isFirebaseReady() || !review || !review.id) return null;
    const gid = getGuestId();
    const rid = String(review.id);
    try {
      const col = window.db.collection(FDS().COLLECTIONS.REVIEWS);
      // Find the doc (query by id field so auto-generated or named doc IDs both work)
      const snap = await col.where('id', '==', rid).get();
      let data = {};
      let ref = null;
      if (!snap.empty) {
        const d = snap.docs[0];
        ref = d.ref;
        data = d.data() || {};
      }
      // likedBy holds the set of guest/user IDs that liked this review.
      // Live count = baseHelpful + likedBy.length, so a seed review's legacy
      // demo count (helpful: 24) is preserved as a fixed baseline and real
      // likes toggle on top of it (unlike truly decreases the count).
      let likedBy = Array.isArray(data.likedBy) ? data.likedBy.filter(x => typeof x === 'string') : [];
      const hadLikedBy = Array.isArray(data.likedBy);
      const baseHelpful = typeof data.baseHelpful === 'number'
        ? data.baseHelpful
        : (hadLikedBy ? 0 : (typeof data.helpful === 'number' ? data.helpful : 0));
      const isLiked = likedBy.includes(gid);
      likedBy = isLiked ? likedBy.filter(x => x !== gid) : [...likedBy, gid];
      const helpful = baseHelpful + likedBy.length;
      // When creating a brand-new doc, carry over ALL review content fields so
      // the like doesn't wipe the review (status/text/rating/productId etc.)
      const base = ref ? data : { ...(review || {}), id: rid, status: (review && review.status) || 'published' };
      const clean = sanitizeForFirestore({
        ...base,
        id: rid,
        likedBy,
        baseHelpful,
        helpful
      });
      if (ref) {
        await ref.update(clean);
      } else {
        // Review not in Firebase yet — create it so the like persists for everyone
        await col.doc(rid).set(clean);
      }
      return { liked: !isLiked, count: helpful, likedBy, baseHelpful };
    } catch (e) {
      console.warn('[Firebase] toggleReviewHelpful failed:', e);
      return null;
    }
  }

  /**
   * Save categories to Firebase ONLY
   * Uses category name as doc ID so concurrent calls are idempotent — no duplicates!
   * Also cleans up stale docs (deleted/renamed categories) by removing docs whose
   * ID doesn't match any current category name.
   */
  async function saveCategoriesToFirebase(cats) {
    await waitForFirebase();
    
    if (!isFirebaseReady()) return false;
    
    try {
      const col = window.db.collection(FDS().COLLECTIONS.CATEGORIES);
      
      // Read ALL existing docs to find stale ones (deleted or renamed categories)
      const existing = await col.get();
      const currentIds = new Set(cats.map(c => c.name || 'uncategorized'));
      
      // Delete stale docs whose ID isn't in the current set
      // This is idempotent: delete on an already-deleted doc is a no-op
      const deletes = [];
      existing.forEach(doc => {
        if (!currentIds.has(doc.id)) {
          deletes.push(doc.ref.delete());
        }
      });
      await Promise.all(deletes);
      
      // Write each category using its name as the doc ID
      // set() with same doc ID is idempotent — concurrent calls overwrite, not duplicate
      for (const c of cats) {
        const docId = c.name || 'uncategorized';
        await col.doc(docId).set(sanitizeForFirestore(c), { merge: true });
      }
      return true;
    } catch (e) {
      console.warn('[Firebase] Categories sync failed:', e);
      return false;
    }
  }

  /**
   * Save promo codes to Firebase ONLY
   * Uses existing doc ID — set() is idempotent, no duplicates!
   * Also cleans up stale docs (deleted codes) by removing docs whose
   * ID doesn't match any current code ID.
   */
  async function savePromoCodesToFirebase(codes) {
    await waitForFirebase();
    
    if (!isFirebaseReady()) return false;
    
    try {
      const col = window.db.collection(FDS().COLLECTIONS.PROMO_CODES);
      
      // Read ALL existing docs to find stale ones (deleted promo codes)
      const existing = await col.get();
      const currentIds = new Set(codes.map(c => c.id || c.code || 'promo-' + Date.now()));
      
      // Delete stale docs whose ID isn't in the current set
      // This is idempotent: delete on an already-deleted doc is a no-op
      const deletes = [];
      existing.forEach(doc => {
        if (!currentIds.has(doc.id)) {
          deletes.push(doc.ref.delete());
        }
      });
      await Promise.all(deletes);
      
      // Write each promo code using its existing ID
      // set() with same doc ID is idempotent — concurrent calls overwrite, not duplicate
      for (const c of codes) {
        const docId = c.id || c.code || 'promo-' + Date.now();
        await col.doc(docId).set(sanitizeForFirestore(c), { merge: true });
      }
      return true;
    } catch (e) {
      console.warn('[Firebase] Promo codes sync failed:', e);
      return false;
    }
  }

  // ============== LAST SYNCED TIMESTAMP ==============
  
  /**
   * Save the "last synced" timestamp to localStorage
   */
  function saveLastSynced() {
    const now = new Date().toISOString();
    write(KEYS.LAST_SYNCED, now);
    return now;
  }

  /**
   * Get the "last synced" timestamp from localStorage
   */
  function getLastSynced() {
    try {
      const raw = localStorage.getItem(KEYS.LAST_SYNCED);
      if (raw) {
        return raw;
      }
    } catch (e) {}
    return null;
  }

  /**
   * Format an ISO timestamp for display (e.g., "Jul 30 2026, 14:30")
   */
  function formatTimestamp(iso) {
    if (!iso) return 'Never';
    try {
      const d = new Date(iso);
      const options = { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' };
      return d.toLocaleDateString('en-US', options);
    } catch (e) {
      return iso;
    }
  }

  /**
   * 🔥 Firebase Deduplicate All — merge any duplicated docs across ALL collections
   * Reads ALL docs from each collection, groups by natural key, keeps one per key.
   * Safe to run anytime; idempotent (delete on already-deleted is a no-op).
   * Returns a results object with per-collection stats.
   */
  async function firebaseDeduplicateAll() {
    const results = { started: new Date().toISOString(), collections: {} };
    
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      results.error = 'Firebase not connected';
      return results;
    }
    
    const db = window.db;
    
    // ── Helper: deduplicate one collection ──
    // Groups docs by a "natural key" function, keeps one per group, deletes rest
    async function dedupCollection(name, getKey) {
      const col = db.collection(name);
      let kept = 0, deleted = 0, errors = 0;
      
      try {
        const existing = await col.get();
        const groups = {};  // key → [doc, doc, ...]
        
        existing.forEach(doc => {
          const key = getKey(doc.data());
          if (!groups[key]) groups[key] = [];
          groups[key].push(doc);
        });
        
        const keysTotal = Object.keys(groups).length;
        const deletePromises = [];
        
        Object.entries(groups).forEach(([key, docs]) => {
          // Keep the first doc, schedule the rest for deletion
          docs.slice(1).forEach(doc => {
            deletePromises.push(doc.ref.delete());
            deleted++;
          });
          if (docs.length > 0) kept++;
        });
        
        await Promise.all(deletePromises);
        
        return { total: existing.size, uniqueKeys: keysTotal, kept, deleted, errors };
      } catch (e) {
        console.warn(`[Deduplicate] ${name}: error (${e.message})`);
        return { total: 0, uniqueKeys: 0, kept: 0, deleted: 0, errors: 1, error: e.message };
      }
    }
    
    // 1. Categories — group by name
    results.collections.categories = await dedupCollection(
      FDS().COLLECTIONS.CATEGORIES,
      d => d.name || 'uncategorized'
    );
    
    // 2. Promo Codes — group by id or code
    results.collections.promoCodes = await dedupCollection(
      FDS().COLLECTIONS.PROMO_CODES,
      d => d.id || d.code || 'unknown'
    );
    
    // 3. Products — group by numeric id
    results.collections.products = await dedupCollection(
      FDS().COLLECTIONS.PRODUCTS,
      d => String(d.id)
    );
    
    // 4. Orders — group by order id
    results.collections.orders = await dedupCollection(
      FDS().COLLECTIONS.ORDERS,
      d => d.id
    );
    
    // 5. Users — group by user id
    results.collections.users = await dedupCollection(
      FDS().COLLECTIONS.USERS,
      d => d.id
    );
    
    // 6. Reviews — additive-only: just report, don't delete
    // Customer-submitted reviews may have auto-generated IDs; don't risk data loss
    try {
      const revCol = db.collection(FDS().COLLECTIONS.REVIEWS);
      const revSnap = await revCol.get();
      results.collections.reviews = { total: revSnap.size, uniqueKeys: revSnap.size, kept: revSnap.size, deleted: 0, errors: 0, note: 'Additive-only — no deletions to preserve customer reviews' };
    } catch (e) {
      results.collections.reviews = { total: 0, uniqueKeys: 0, kept: 0, deleted: 0, errors: 1, error: e.message };
    }
    
    results.completed = new Date().toISOString();
    results.totalDeleted = Object.values(results.collections).reduce((s, c) => s + (c.deleted || 0), 0);
    results.totalErrors = Object.values(results.collections).reduce((s, c) => s + (c.errors || 0), 0);
    
    return results;
  }

  /**
   * 🔥 Firebase Resync All — full migration utility
   * Reads ALL data from localStorage and pushes it to Firebase using
   * idempotent named-doc-ID pattern. Safe to call at any time.
   * Returns a results object with per-collection counts.
   * 
   * Collections and their doc ID strategies:
   *   - products:   product.id (numeric)
   *   - orders:     order.id (string like "MA-483027")
   *   - reviews:    auto-generated (via FDS().setAll)
   *   - settings:   single doc "store_settings"
   *   - categories: category name (string)
   *   - promoCodes: promo code ID (string like "SAVE10")
   *   - users:      user ID (string)
   */
  async function firebaseResyncAll() {
    const results = { started: new Date().toISOString(), collections: {} };
    
    // Read ALL data from localStorage first (snapshot)
    const products = loadProducts();
    const orders = loadOrders();
    const reviews = loadReviews();
    const settings = loadSettings();
    const categories = loadCategories();
    const promoCodes = loadPromoCodes();
    const users = loadUsers();
    
    results.collections.products = { count: products.length };
    results.collections.orders = { count: orders.length };
    results.collections.reviews = { count: reviews.length };
    results.collections.settings = { count: 1 };
    results.collections.categories = { count: categories.length };
    results.collections.promoCodes = { count: promoCodes.length };
    results.collections.users = { count: users.length };
    
    await waitForFirebase();
    
    if (!isFirebaseReady()) {
      results.error = 'Firebase not connected';
      return results;
    }
    
    const db = window.db;
    
    // ── Helper to sync a collection with stale-doc cleanup ──
    // Uses named doc IDs. Deletes any existing doc whose ID is NOT in the
    // current set, so renamed/deleted items don't leave stale cloud data.
    async function syncCollection(name, docs, getId) {
      const col = db.collection(name);
      let written = 0, errors = 0;
      
      // Build set of current doc IDs for stale detection
      const currentIds = new Set(docs.map(d => getId(d)));
      
      // Read existing docs and delete stale ones
      try {
        const existing = await col.get();
        const deletes = [];
        existing.forEach(doc => {
          if (!currentIds.has(doc.id)) {
            deletes.push(doc.ref.delete());
          }
        });
        await Promise.all(deletes);
      } catch (e) {
        console.warn(`[Resync] ${name}: stale cleanup skipped (${e.message})`);
      }
      
      // Write current docs — idempotent, no duplicates
      for (const doc of docs) {
        try {
          const docId = getId(doc);
          await col.doc(docId).set(doc, { merge: true });
          written++;
        } catch (e) {
          errors++;
          console.warn(`[Resync] ${name}: error writing ${getId(doc)}:`, e);
        }
      }
      
      return { written, errors };
    }
    
    try {
      // 1. Products — use product.id as doc ID
      const prodResult = await syncCollection(
        FDS().COLLECTIONS.PRODUCTS,
        products,
        p => String(p.id)
      );
      results.collections.products = { ...results.collections.products, ...prodResult };
      
      // 2. Orders — use order.id as doc ID
      const ordResult = await syncCollection(
        FDS().COLLECTIONS.ORDERS,
        orders,
        o => o.id
      );
      results.collections.orders = { ...results.collections.orders, ...ordResult };
      
      // 3. Reviews — additive-only: write local reviews with named IDs
      // NO stale cleanup — customer-submitted reviews may exist only in Firebase
      // with auto-generated IDs; deleting them would cause data loss.
      const revCol = db.collection(FDS().COLLECTIONS.REVIEWS);
      let revWritten = 0, revErrors = 0;
      for (const r of reviews) {
        try {
          await revCol.doc(String(r.id)).set(r, { merge: true });
          revWritten++;
        } catch (e) {
          revErrors++;
        }
      }
      results.collections.reviews = { count: reviews.length, written: revWritten, errors: revErrors };
      
      // 4. Settings — single doc at "store_settings"
      try {
        await db.collection(FDS().COLLECTIONS.SETTINGS).doc('store_settings').set(settings, { merge: true });
        results.collections.settings = { ...results.collections.settings, written: 1, errors: 0 };
      } catch (e) {
        results.collections.settings = { ...results.collections.settings, written: 0, errors: 1, error: e.message };
      }
      
      // 5. Categories — use category name as doc ID (idempotent!)
      const catResult = await syncCollection(
        FDS().COLLECTIONS.CATEGORIES,
        categories,
        c => c.name || 'uncategorized'
      );
      results.collections.categories = { ...results.collections.categories, ...catResult };
      
      // 6. Promo Codes — use c.id || c.code as doc ID
      const promoResult = await syncCollection(
        FDS().COLLECTIONS.PROMO_CODES,
        promoCodes,
        c => c.id || c.code || 'promo-' + Date.now()
      );
      results.collections.promoCodes = { ...results.collections.promoCodes, ...promoResult };
      
      // 7. Users — use user.id as doc ID
      const userResult = await syncCollection(
        FDS().COLLECTIONS.USERS,
        users,
        u => u.id
      );
      results.collections.users = { ...results.collections.users, ...userResult };
      
      results.completed = new Date().toISOString();
      results.totalWritten = Object.values(results.collections).reduce((s, c) => s + (c.written || 0), 0);
      results.totalErrors = Object.values(results.collections).reduce((s, c) => s + (c.errors || 0), 0);
      
      // Save last-synced timestamp to localStorage
      saveLastSynced();
      
    } catch (e) {
      results.error = e.message;
    }
    
    return results;
  }

  /**
   * Register user + sync to Firebase
   */
  async function registerUserToFirebase(userData) {
    const users = registerUser(userData); // save to localStorage first
    
    await waitForFirebase();
    
    if (isFirebaseReady()) {
      try {
        await FDS().set(FDS().COLLECTIONS.USERS, FDS().LS_KEYS.USERS, userData.id, sanitizeForFirestore(userData));
        return true;
      } catch (e) {
        console.warn('[Firebase] User sync failed:', e);
        return false;
      }
    }
    return false;
  }

  /**
   * Subscribe to real-time order updates (for admin panel)
   */
  function subscribeOrders(onChange) {
    return FDS().listenAll(
      FDS().COLLECTIONS.ORDERS,
      FDS().LS_KEYS.ORDERS,
      loadOrders(),
      onChange
    );
  }

  /**
   * Subscribe to real-time product updates (for admin panel)
   */
  function subscribeProducts(onChange) {
    return FDS().listenAll(
      FDS().COLLECTIONS.PRODUCTS,
      FDS().LS_KEYS.PRODUCTS,
      loadProducts(),
      onChange
    );
  }

  /**
   * Subscribe to real-time review updates (for admin panel)
   */
  function subscribeReviews(onChange) {
    return FDS().listenAll(
      FDS().COLLECTIONS.REVIEWS,
      FDS().LS_KEYS.REVIEWS,
      loadReviews(),
      onChange
    );
  }

  /**
   * Subscribe to real-time settings updates (for admin panel)
   */
  function subscribeSettings(onChange) {
    return FDS().listenAll(
      FDS().COLLECTIONS.SETTINGS,
      FDS().LS_KEYS.SETTINGS,
      [DEFAULT_SETTINGS],
      docs => {
        if (onChange) onChange(docs.length ? docs[0] : DEFAULT_SETTINGS);
      }
    );
  }

  /**
   * Subscribe to real-time user updates (for admin panel)
   */
  function subscribeUsers(onChange) {
    return FDS().listenAll(
      FDS().COLLECTIONS.USERS,
      FDS().LS_KEYS.USERS,
      loadUsers(),
      docs => {
        // Sync to localStorage
        saveUsers(docs);
        if (onChange) onChange(docs);
      }
    );
  }

  /**
   * Subscribe to real-time category updates (for admin panel)
   */
  function subscribeCategories(onChange) {
    return FDS().listenAll(
      FDS().COLLECTIONS.CATEGORIES,
      FDS().LS_KEYS.CATEGORIES,
      DEFAULT_CATEGORIES,
      docs => {
        const cats = docs.map(c => ({
          ...c,
          subcategories: Array.isArray(c.subcategories) ? c.subcategories : []
        }));
        if (onChange) onChange(cats);
      }
    );
  }

  /**
   * Subscribe to real-time promo code updates (for admin panel)
   */
  function subscribePromoCodes(onChange) {
    return FDS().listenAll(
      FDS().COLLECTIONS.PROMO_CODES,
      FDS().LS_KEYS.PROMO_CODES,
      SEED_PROMO_CODES,
      docs => {
        const codes = docs.map(c => ({
          id: c.id || c.code + '-' + Date.now(),
          code: c.code,
          discount: c.discount || 0,
          enabled: typeof c.enabled === 'boolean' ? c.enabled : true,
          createdAt: c.createdAt || new Date().toISOString().slice(0, 10),
          used: c.used || 0
        }));
        if (onChange) onChange(codes);
      }
    );
  }

  // ============== UTILITY FUNCTIONS ==============
  
  /**
   * Safe localStorage read with fallback
   */
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.error(`Failed to read ${key}:`, e);
      return fallback;
    }
  }

  /**
   * Safe localStorage write
   */
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`Failed to write ${key}:`, e);
      return false;
    }
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Generate a SKU from category and id
   */
  function generateSKU(category, id) {
    const prefix = (category || 'GEN').substring(0, 3).toUpperCase();
    return `MA-${prefix}-${String(id).padStart(4, '0')}`;
  }

  /**
   * Export data as CSV download
   */
  function exportToCSV(data, filename) {
    if (!data || !data.length) return;
    const keys = Object.keys(data[0]);
    const csvRows = [
      keys.join(','),
      ...data.map(row => keys.map(k => {
        let val = row[k];
        if (val == null) val = '';
        if (typeof val === 'object') val = JSON.stringify(val);
        return `"${String(val).replace(/"/g, '""')}"`;
      }).join(','))
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'export.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Validate email format
   */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /**
   * Validate phone number (basic check)
   */
  function isValidPhone(phone) {
    return phone.replace(/\D/g, '').length >= 10;
  }

  /**
   * Get element by ID
   */
  function $(id) {
    return document.getElementById(id);
  }

  /**
   * Format currency
   */
  function formatCurrency(value, currencyCode) {
    if (currencyCode == null) {
      try {
        const s = loadSettings();
        currencyCode = s.currency;
      } catch (e) { currencyCode = 'USD'; }
    }
    const symbol = CURRENCY_SYMBOLS[currencyCode] || '$';
    return `${symbol}${Number(value).toFixed(0)}`;
  }

  /**
   * Generate star rating string
   */
  function starString(rating) {
    return '★★★★★☆☆☆☆☆'.slice(5 - rating, 10 - rating);
  }

  /**
   * URL slug generator
   */
  function slug(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }

  /**
   * Compute discount percentage
   */
  function computeDiscount(price, original) {
    if (!original || original <= price) return 0;
    return Math.round((1 - price / original) * 100);
  }

  /**
   * Normalize product data
   */
  function normalizeProduct(product) {
    let normColors = ['#141210', '#8a8f99'];
    if (Array.isArray(product.colors) && product.colors.length) {
      // Convert old format ['#hex'] or mixed format to [{hex, name, stock}]
      normColors = product.colors.map(c => {
        if (typeof c === 'string') return { hex: c, name: colorName(c), stock: Math.floor((product.units || 0) / product.colors.length) || 10 };
        if (typeof c === 'object' && c.hex) return { hex: c.hex, name: c.name || colorName(c.hex), stock: typeof c.stock === 'number' ? c.stock : 10 };
        return { hex: '#8a8f99', name: 'Gray', stock: 10 };
      });
    }
    // Compute total stock and stock flags
    const totalStock = normColors.reduce((sum, c) => sum + (typeof c === 'object' ? (c.stock || 0) : 10), 0);
    const allOut = totalStock === 0;
    const isLow = totalStock > 0 && totalStock <= 15;
    return {
      colors: normColors,
      reviews: typeof product.reviews === 'number' ? product.reviews : 0,
      specs: product.specs && typeof product.specs === 'object' ? product.specs : {},
      original: product.original || product.price,
      discount: product.discount || 0,
      desc: product.desc || 'Premium mobile accessory built to last.',
      stockLabel: allOut ? 'Out of Stock' : (isLow ? totalStock + ' left' : 'In Stock'),
      stockType: allOut ? 'out' : (isLow ? 'low' : 'in'),
      totalStock: totalStock,
      outOfStock: allOut,
      sku: product.sku || generateSKU(product.category, product.id),
      featured: !!product.featured,
      bestseller: !!product.bestseller,
      newArrival: !!product.newArrival,
      ...product,
      // Ensure images array exists (AFTER spread so fallback overrides empty [])
      images: Array.isArray(product.images) && product.images.length
        ? product.images
        : (product.image ? [product.image] : []),
    };
  }

  /**
   * Load products with seed fallback
   */
  function loadProducts() {
    try {
      const raw = localStorage.getItem(KEYS.PRODUCTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed.map(normalizeProduct);
        }
      }
    } catch (e) {
      console.warn('Failed to load products, using seed:', e);
    }
    const seed = JSON.parse(JSON.stringify(SEED_PRODUCTS));
    write(KEYS.PRODUCTS, seed);
    return seed.map(normalizeProduct);
  }

  /**
   * Load settings with defaults
   */
  function loadSettings() {
    try {
      const raw = localStorage.getItem(KEYS.SETTINGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Handle both formats: array (from listenAll merge) or single object (from saveSettings)
        const settings = Array.isArray(parsed) ? parsed[0] : parsed;
        if (settings && typeof settings === 'object') {
          return { ...DEFAULT_SETTINGS, ...settings };
        }
      }
    } catch (e) {
      console.warn('Failed to load settings, using defaults:', e);
    }
    return { ...DEFAULT_SETTINGS };
  }

  /**
   * Load orders with seed fallback
   */
  function loadOrders() {
    try {
      const raw = localStorage.getItem(KEYS.ORDERS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load orders, using seed:', e);
    }
    const seed = JSON.parse(JSON.stringify(SEED_ORDERS));
    write(KEYS.ORDERS, seed);
    return seed;
  }

  /**
   * Load reviews with seed fallback
   */
  function loadReviews() {
    try {
      const raw = localStorage.getItem(KEYS.REVIEWS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load reviews, using seed:', e);
    }
    const seed = JSON.parse(JSON.stringify(SEED_REVIEWS));
    write(KEYS.REVIEWS, seed);
    return seed;
  }

  /**
   * Toast notification
   */
  function toast(message, icon = 'check-circle-2') {
    const stack = $('toastStack');
    if (!stack) {
      console.warn('Toast stack not found');
      return;
    }
    
    const toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.innerHTML = `<i data-lucide="${icon}" style="width:18px;height:18px;color:var(--accent-deep);"></i><span style="font-size:0.9rem;">${message}</span>`;
    stack.appendChild(toastEl);
    
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
    
    setTimeout(() => {
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translateY(10px)';
      setTimeout(() => toastEl.remove(), 220);
    }, 2400);
  }

  /**
   * Apply theme
   */
  function applyTheme() {
    const theme = localStorage.getItem(KEYS.THEME);
    if (theme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  /**
   * Toggle theme
   */
  function toggleTheme() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem(KEYS.THEME, isDark ? 'dark' : 'light');
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
  }

  // ============== NAVIGATION ==============
  
  /**
   * Register current page in navigation map
   */
  function registerPage(pageId) {
    try {
      const map = read(KEYS.PAGES, {});
      map[pageId] = location.href.split('#')[0];
      write(KEYS.PAGES, map);
    } catch (e) {
      console.warn('Failed to register page:', e);
    }
  }

  /**
   * Navigate to another page
   */
  function navigateTo(pageId, hash = '') {
    const map = read(KEYS.PAGES, {});
    const url = map[pageId];
    if (url) {
      location.href = hash ? url + hash : url;
    } else {
      console.error(`Page ${pageId} not found in navigation map`);
    }
  }

  /**
   * Get page URL by ID
   */
  function getPageUrl(pageId) {
    const map = read(KEYS.PAGES, {});
    return map[pageId] || null;
  }

  // ============== CART FUNCTIONS ==============
  
  /**
   * Get cart from localStorage
   */
  function getCart() {
    return read(KEYS.CART, []);
  }

  /**
   * Save cart to localStorage
   */
  function saveCart(cart) {
    return write(KEYS.CART, cart);
  }

  /**
   * Add item to cart
   */
  function addToCart(productId, qty = 1, color = null) {
    const cart = getCart();
    const normColor = color ?? null;
    const existing = cart.find(item => item.id === productId && (item.color ?? null) === normColor);
    
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ id: productId, qty, color: normColor });
    }
    
    saveCart(cart);
    return cart;
  }

  /**
   * Update cart item quantity
   */
  function updateCartQty(productId, delta, color = null) {
    const cart = getCart();
    const normColor = color ?? null;
    const item = cart.find(i => i.id === productId && (i.color ?? null) === normColor);
    
    if (!item) return cart;
    
    item.qty += delta;
    
    if (item.qty <= 0) {
      return removeFromCart(productId, normColor);
    }
    
    saveCart(cart);
    return cart;
  }

  /**
   * Remove item from cart
   */
  function removeFromCart(productId, color = null) {
    const cart = getCart();
    const normColor = color ?? null;
    const filtered = cart.filter(i => !(i.id === productId && (i.color ?? null) === normColor));
    saveCart(filtered);
    return filtered;
  }

  /**
   * Clear cart
   */
  function clearCart() {
    saveCart([]);
    return [];
  }

  /**
   * Get cart count
   */
  function getCartCount() {
    const cart = getCart();
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }

  /**
   * Calculate cart subtotal
   */
  function getCartSubtotal(products) {
    const cart = getCart();
    return cart.reduce((sum, item) => {
      const product = products.find(p => p.id === item.id);
      return sum + (product ? product.price * item.qty : 0);
    }, 0);
  }

  // ============== WISHLIST FUNCTIONS ==============
  
  /**
   * Get wishlist from localStorage
   */
  function getWishlist() {
    return read(KEYS.WISHLIST, []);
  }

  /**
   * Save wishlist to localStorage
   */
  function saveWishlist(wishlist) {
    return write(KEYS.WISHLIST, wishlist);
  }

  /**
   * Check if product is in wishlist
   */
  function isInWishlist(productId) {
    const wishlist = getWishlist();
    return wishlist.includes(productId);
  }

  /**
   * Toggle product in wishlist
   */
  function toggleWishlist(productId) {
    const wishlist = getWishlist();
    const index = wishlist.indexOf(productId);
    
    if (index > -1) {
      wishlist.splice(index, 1);
    } else {
      wishlist.push(productId);
    }
    
    saveWishlist(wishlist);
    return wishlist;
  }

  /**
   * Remove from wishlist
   */
  function removeFromWishlist(productId) {
    const wishlist = getWishlist();
    const filtered = wishlist.filter(id => id !== productId);
    saveWishlist(filtered);
    return filtered;
  }

  /**
   * Get wishlist count
   */
  function getWishlistCount() {
    return getWishlist().length;
  }

  // ============== ORDER FUNCTIONS ==============
  
  /**
   * Calculate order subtotal
   */
  function getOrderSubtotal(order, products) {
    return order.items.reduce((sum, item) => {
      const product = products.find(p => p.id === item.id);
      return sum + (product ? product.price * item.qty : 0);
    }, 0);
  }

  /**
   * Calculate order total
   */
  function getOrderTotal(order, products) {
    const subtotal = getOrderSubtotal(order, products);
    return subtotal + (order.delivery || 0) - (order.discount || 0);
  }

  /**
   * Get order item count
   */
  function getOrderItemCount(order) {
    return order.items.reduce((sum, item) => sum + item.qty, 0);
  }

  /**
   * Generate order ID
   */
  function generateOrderId() {
    return 'MA-' + Math.floor(100000 + Math.random() * 900000);
  }

  /**
   * Create order from cart
   */
  function createOrderFromCart(cart, checkoutData, delivery, discount) {
    const orderId = generateOrderId();
    const today = new Date().toISOString().slice(0, 10);
    
    const order = {
      id: orderId,
      customer: `${checkoutData.firstName} ${checkoutData.lastName}`.trim() || 'Guest',
      email: checkoutData.email || '',
      phone: checkoutData.phone,
      guestId: getGuestId(),
      date: today,
      createdAt: Date.now(),
      address: [
        checkoutData.address,
        checkoutData.city,
        checkoutData.zip,
        checkoutData.country
      ].filter(Boolean).join(', '),
      payment: checkoutData.paymentMethod,
      status: 'pending',
      items: cart.map(item => ({ id: item.id, qty: item.qty, color: item.color || null })),
      delivery,
      discount,
      note: checkoutData.note || '',
      promoCode: checkoutData.promoCode || '',
      promoDiscount: checkoutData.promoDiscount || 0
    };
    
    return order;
  }

  /**
   * Save order to localStorage
   */
  function saveOrder(order) {
    const orders = loadOrders();
    orders.unshift(order);
    write(KEYS.ORDERS, orders);
    return order;
  }

  // ============== USER REGISTRATION ==============
  function loadUsers() {
    try {
      const raw = localStorage.getItem(KEYS.USERS);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [];
  }

  function saveUsers(users) {
    write(KEYS.USERS, users);
  }

  // ============== SAVED ADDRESSES ==============
  function loadAddresses() {
    return read(KEYS.SAVED_ADDRESSES, []);
  }

  function saveAddress(address) {
    const addresses = loadAddresses();
    addresses.unshift(address);
    write(KEYS.SAVED_ADDRESSES, addresses);
    return addresses;
  }

  function deleteAddress(index) {
    const addresses = loadAddresses();
    if (index >= 0 && index < addresses.length) {
      addresses.splice(index, 1);
      write(KEYS.SAVED_ADDRESSES, addresses);
    }
    return addresses;
  }

  // ============== GUEST ID SYSTEM ==============
  /**
   * Generate a unique device guest ID
   */
  function generateGuestId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return 'GST-' + code;
  }

  /**
   * Get or create a persistent guest ID for this device/browser
   * Each device gets a unique ID that persists across sessions
   */
  function getGuestId() {
    try {
      let guestId = localStorage.getItem(KEYS.GUEST_ID);
      if (!guestId) {
        guestId = generateGuestId();
        localStorage.setItem(KEYS.GUEST_ID, guestId);
        console.log('[Guest] 🆔 New guest ID created:', guestId);
      }
      return guestId;
    } catch (e) {
      console.warn('[Guest] Failed to get guest ID:', e);
      return 'GST-UNKNOWN';
    }
  }

  function registerUser(userData) {
    const users = loadUsers();
    const idx = users.findIndex(u => u.id === userData.id);
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...userData, lastLogin: new Date().toISOString().split('T')[0] };
    } else {
      users.push({ ...userData, registeredAt: new Date().toISOString().split('T')[0], lastLogin: new Date().toISOString().split('T')[0] });
    }
    saveUsers(users);
    return users;
  }

  // ── Custom Dropdowns — delegated to cdrop.js (loaded before shared.js) ──
  // cdropToggle, cdropSelect, cdropBind, cdropGetValue, cdropSetValue
  // are defined as globals in cdrop.js and re-exported here for backward compat.
  function _getCdropFn(name) {
    return typeof window[name] === 'function' ? window[name] : function() {};
  }

  // ============== EXPORT TO WINDOW ==============
  window.MobileAccessories = {
    // Keys
    KEYS,

    // Constants
    CATEGORIES,
    DEFAULT_CATEGORIES,
    CURRENCY_SYMBOLS,
    DEFAULT_SETTINGS,
    SEED_PRODUCTS,
    SEED_ORDERS,
    SEED_REVIEWS,

    // Utilities
    $,
    read,
    write,
    formatCurrency,
    starString,
    slug,
    computeDiscount,
    normalizeProduct,
    toast,
    isValidEmail,
    isValidPhone,
    escapeHtml,

    generateSKU,
    exportToCSV,
    isFirebaseReady,
    waitForFirebase,

    // Data loading (sync — localStorage only)
    loadProducts,
    loadSettings,
    loadOrders,
    loadReviews,
    
    // Data loading (async — Firebase first, fallback localStorage)
    loadProductsAsync,
    loadSettingsAsync,
    loadOrdersAsync,
    loadReviewsAsync,
    loadCategoriesAsync,
    loadPromoCodesAsync,
    
    // Firebase sync savers
    saveProductToFirebase,
    deleteProductToFirebase,
    saveOrderToFirebase,
    saveSettingsToFirebase,
    saveReviewToFirebase,
    toggleReviewHelpful,
    saveCategoriesToFirebase,
    savePromoCodesToFirebase,
    registerUserToFirebase,
    firebaseResyncAll,
    firebaseDeduplicateAll,
    saveLastSynced,
    getLastSynced,
    formatTimestamp,
    
    // Firebase real-time subscriptions (for admin panel)
    subscribeOrders,
    subscribeProducts,
    subscribeReviews,
    subscribeSettings,
    subscribeUsers,
    subscribeCategories,
    subscribePromoCodes,

    // Theme
    applyTheme,
    toggleTheme,

    // Navigation
    registerPage,
    navigateTo,
    getPageUrl,

    // Custom Dropdowns — delegated to cdrop.js
    cdropToggle:   _getCdropFn('cdropToggle'),
    cdropSelect:   _getCdropFn('cdropSelect'),
    cdropBind:     _getCdropFn('cdropBind'),
    cdropUnbind:   _getCdropFn('cdropUnbind'),
    cdropGetValue: _getCdropFn('cdropGetValue'),
    cdropSetValue: _getCdropFn('cdropSetValue'),

    // Cart
    getCart,
    saveCart,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    getCartCount,
    getCartSubtotal,

    // Wishlist
    getWishlist,
    saveWishlist,
    isInWishlist,
    toggleWishlist,
    removeFromWishlist,
    getWishlistCount,

    // Orders
    getOrderSubtotal,
    getOrderTotal,
    getOrderItemCount,
    generateOrderId,
    createOrderFromCart,
    saveOrder,

    // Guest ID
    generateGuestId,
    getGuestId,

    // Users
    loadUsers,
    saveUsers,
    registerUser,

    // Saved Addresses
    loadAddresses,
    saveAddress,
    deleteAddress,

    // Categories (dynamic — with subcategory support)
    loadCategories,
    saveCategories,
    addCategory,
    deleteCategory,
    addSubcategory,
    deleteSubcategory,
    getCategoryNames,
    getSubcategories,

    // Color helpers
    colorName,
    COLOR_NAMES,

    // Promo Codes
    SEED_PROMO_CODES,
    loadPromoCodes,
    savePromoCodes,
    validatePromoCode,
    generatePromoCode,
    togglePromoCode,
    deletePromoCode,
    addPromoCode
  };

  // Auto-apply theme on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyTheme);
  } else {
    applyTheme();
  }

})();
