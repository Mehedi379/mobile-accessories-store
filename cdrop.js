/**
 * cdrop.js — Standalone Custom Dropdown Module
 * ==============================================
 * Reusable across any project. Zero dependencies.
 * Load before your main script, then call cdropBind() directly.
 *
 * Usage:
 *   <link rel="stylesheet" href="cdrop.css">   // if separate CSS
 *   <script src="cdrop.js"></script>
 *
 *   cdropBind(document.getElementById('myDropdown'), val => {
 *     console.log('Selected:', val);
 *   });
 *
 *   // Or by ID string:
 *   cdropBind('myDropdown', onChange);
 *
 *   // Get/set values programmatically:
 *   cdropGetValue('myDropdown');
 *   cdropSetValue('myDropdown', 'some-value');
 *
 * HTML structure expected:
 *   <div class="cdrop" id="myDropdown">
 *     <button class="cdrop-trigger" aria-expanded="false">
 *       <span class="cdrop-label">Default label</span>
 *       <svg class="cdrop-arrow">...</svg>
 *     </button>
 *     <div class="cdrop-panel" role="listbox">
 *       <button class="cdrop-opt sel" data-value="val1" aria-selected="true">Option 1</button>
 *       <button class="cdrop-opt" data-value="val2" aria-selected="false">Option 2</button>
 *     </div>
 *   </div>
 */

(function() {
  'use strict';

  /**
   * Toggle a cdropdown open/closed, or set a specific state.
   * @param {HTMLElement} el  The .cdrop element
   * @param {boolean}     [open]  Force open=true or open=false
   * @returns {boolean} The resulting open state
   */
  function cdropToggle(el, open) {
    var isOpen = open !== undefined ? open : el.classList.toggle('open');
    if (open !== undefined) el.classList.toggle('open', open);
    var trigger = el.querySelector('.cdrop-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', isOpen);
    return isOpen;
  }

  /**
   * Select an option in a cdropdown by data-value.
   * Updates UI, ARIA states, and closes the panel.
   * @param {HTMLElement} el   The .cdrop element
   * @param {string}      val  The data-value to select
   */
  function cdropSelect(el, val) {
    var panel = el.querySelector('.cdrop-panel');
    var label = el.querySelector('.cdrop-label');
    if (!panel) return;
    panel.querySelectorAll('.cdrop-opt').forEach(function(b) {
      var isSel = b.dataset.value === val;
      b.classList.toggle('sel', isSel);
      b.setAttribute('aria-selected', isSel ? 'true' : 'false');
      b.tabIndex = isSel ? 0 : -1;
    });
    var selOpt = panel.querySelector('.cdrop-opt.sel');
    if (label && selOpt) label.textContent = selOpt.textContent;
    cdropToggle(el, false);
  }

  // ── Internal: single delegated click-outside handler ──
  var _cdropDelegated = false;
  function _cdropInitDelegated() {
    if (_cdropDelegated) return;
    _cdropDelegated = true;
    document.addEventListener('click', function(e) {
      document.querySelectorAll('.cdrop.open').forEach(function(el) {
        if (!el.contains(e.target)) {
          cdropToggle(el, false);
        }
      });
    });
  }

  /**
   * Bind a cdropdown element: adds click/keyboard listeners.
   * The click-outside-to-close handler is added only once globally.
   * Listener references are stored on the element for cleanup via cdropUnbind().
   * @param {HTMLElement|string} el        The .cdrop element or its ID
   * @param {function(string)}   onChange  Called with the selected data-value
   */
  function cdropBind(el, onChange) {
    var cdrop = typeof el === 'string' ? document.getElementById(el) : el;
    if (!cdrop) return;
    var trigger = cdrop.querySelector('.cdrop-trigger');
    var panel = cdrop.querySelector('.cdrop-panel');
    if (!trigger || !panel) return;

    // Ensure single delegated click-outside handler exists (added once ever)
    _cdropInitDelegated();

    var h = []; // listener registry: {target, type, handler}

    var fnTriggerClick = function(e) { e.stopPropagation(); cdropToggle(cdrop); };
    trigger.addEventListener('click', fnTriggerClick);
    h.push({target: trigger, type: 'click', handler: fnTriggerClick});

    var fnTriggerKeydown = function(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cdropToggle(cdrop); }
      if (e.key === 'Escape') { cdropToggle(cdrop, false); trigger.focus(); }
    };
    trigger.addEventListener('keydown', fnTriggerKeydown);
    h.push({target: trigger, type: 'keydown', handler: fnTriggerKeydown});

    var fnPanelClick = function(e) {
      var opt = e.target.closest('.cdrop-opt');
      if (opt) { cdropSelect(cdrop, opt.dataset.value); if (onChange) onChange(opt.dataset.value); }
    };
    panel.addEventListener('click', fnPanelClick);
    h.push({target: panel, type: 'click', handler: fnPanelClick});

    var fnPanelKeydown = function(e) {
      var opts = [].slice.call(panel.querySelectorAll('.cdrop-opt'));
      var idx = opts.indexOf(e.target);
      if (e.key === 'ArrowDown') { e.preventDefault(); opts[(idx + 1) % opts.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); opts[(idx - 1 + opts.length) % opts.length].focus(); }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (e.target.classList.contains('cdrop-opt')) {
          cdropSelect(cdrop, e.target.dataset.value);
          if (onChange) onChange(e.target.dataset.value);
        }
      }
      if (e.key === 'Escape') { cdropToggle(cdrop, false); trigger.focus(); }
    };
    panel.addEventListener('keydown', fnPanelKeydown);
    h.push({target: panel, type: 'keydown', handler: fnPanelKeydown});

    // Store listener registry for later cleanup
    cdrop._cdropListeners = h;
  }

  /**
   * Unbind a cdropdown element: removes all click/keyboard listeners
   * that were added by cdropBind(). Call before removing the element from the DOM.
   * @param {HTMLElement|string} el  The .cdrop element or its ID
   */
  function cdropUnbind(el) {
    var cdrop = typeof el === 'string' ? document.getElementById(el) : el;
    if (!cdrop || !cdrop._cdropListeners) return;
    var listeners = cdrop._cdropListeners;
    for (var i = 0; i < listeners.length; i++) {
      var entry = listeners[i];
      entry.target.removeEventListener(entry.type, entry.handler);
    }
    cdrop._cdropListeners = null;
  }

  /**
   * Get the currently selected value of a cdropdown.
   * @param {string} id  Element ID of the .cdrop
   * @returns {string} The data-value of the selected option, or empty string
   */
  function cdropGetValue(id) {
    var el = document.getElementById(id);
    if (!el) return '';
    var sel = el.querySelector('.cdrop-opt.sel');
    return sel ? sel.dataset.value : '';
  }

  /**
   * Programmatically set the value of a cdropdown.
   * @param {string} id  Element ID of the .cdrop
   * @param {string} val The data-value to select
   */
  function cdropSetValue(id, val) {
    var el = document.getElementById(id);
    if (!el || !val) return;
    var panel = el.querySelector('.cdrop-panel');
    var label = el.querySelector('.cdrop-label');
    if (!panel) return;
    panel.querySelectorAll('.cdrop-opt').forEach(function(b) {
      var isSel = b.dataset.value === val;
      b.classList.toggle('sel', isSel);
      b.setAttribute('aria-selected', isSel ? 'true' : 'false');
      b.tabIndex = isSel ? 0 : -1;
    });
    var selOpt = panel.querySelector('.cdrop-opt.sel');
    if (label && selOpt) label.textContent = selOpt.textContent;
  }

  // ── Export to global scope ──
  window.cdropToggle    = cdropToggle;
  window.cdropSelect    = cdropSelect;
  window.cdropBind      = cdropBind;
  window.cdropUnbind    = cdropUnbind;
  window.cdropGetValue  = cdropGetValue;
  window.cdropSetValue  = cdropSetValue;

})();
