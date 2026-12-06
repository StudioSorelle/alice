(function () {
  var VIEWS = ['home', 'mix', 'inspire', 'spark', 'moment', 'gallery', 'learn'];

  // ── Box type (same mapping as getBoxKey() in server.js) ──
  window.boxKeyOf = function (productName) {
    var lower = (productName || '').toLowerCase();
    if (lower.indexOf('xmas') >= 0 || lower.indexOf('christmas') >= 0 || lower.indexOf('kerst') >= 0) return 'xmas';
    if (lower.indexOf('mini') >= 0) return 'mini';
    if (lower.indexOf('tote') >= 0) return 'tote';
    if (lower.indexOf('hairclip') >= 0 || lower.indexOf('dazzl') >= 0) return 'hairclip';
    if (lower.indexOf('baby') >= 0) return 'baby';
    return 'canvas';
  };

  // Selected box is stored in the browser only
  function getBox() {
    try { return JSON.parse(localStorage.getItem('alice_box') || 'null'); } catch (e) { return null; }
  }
  function setBox(product) {
    try { localStorage.setItem('alice_box', JSON.stringify({ id: product.id, name: product.name })); } catch (e) {}
  }
  function clearBox() {
    try { localStorage.removeItem('alice_box'); } catch (e) {}
  }
  window.getSelectedBox = function () {
    var b = getBox();
    return b ? b.name : '';
  };

  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function setAppVisible(visible) {
    var nav = document.getElementById('mainNav');
    var main = document.querySelector('main');
    if (nav) nav.style.display = visible ? '' : 'none';
    if (main) main.style.display = visible ? '' : 'none';
  }

  function applyBox(name) {
    var key = window.boxKeyOf(name);
    document.body.setAttribute('data-box', key);

    document.querySelectorAll('[data-box-hide]').forEach(function (el) {
      el.style.display = el.getAttribute('data-box-hide').split(' ').indexOf(key) >= 0 ? 'none' : '';
    });
    document.querySelectorAll('[data-box-only]').forEach(function (el) {
      el.style.display = el.getAttribute('data-box-only').split(' ').indexOf(key) >= 0 ? '' : 'none';
    });

    // Box-specific texts: swap the i18n key, then refresh all texts
    document.querySelectorAll('[data-i18n-xmas]').forEach(function (el) {
      if (!el.getAttribute('data-i18n-default')) el.setAttribute('data-i18n-default', el.getAttribute('data-i18n'));
      el.setAttribute('data-i18n', key === 'xmas' ? el.getAttribute('data-i18n-xmas') : el.getAttribute('data-i18n-default'));
    });
    if (window.setLang) window.setLang(window.currentLang || 'en');

    // Renumber visible tiles and tell the grid how many there are
    var grid = document.querySelector('.hero-swatches');
    if (grid) {
      // Tiles marked data-box-first come first for that box (e.g. Learn for the XMas box), last otherwise
      grid.querySelectorAll('[data-box-first]').forEach(function (el) {
        if (el.getAttribute('data-box-first').split(' ').indexOf(key) >= 0) grid.insertBefore(el, grid.firstChild);
        else grid.appendChild(el);
      });
      var visible = Array.prototype.filter.call(grid.querySelectorAll('.swatch-tile'), function (el) { return el.style.display !== 'none'; });
      visible.forEach(function (el, i) {
        var num = el.querySelector('.tile-num');
        if (num) num.textContent = (i < 9 ? '0' : '') + (i + 1);
      });
      // Odd number of tiles: the last one spans two columns so the grid has no gap
      grid.querySelectorAll('.tile-wide').forEach(function (el) { el.classList.remove('tile-wide'); });
      if (visible.length % 2 === 1) visible[visible.length - 1].classList.add('tile-wide');
    }

    var nameEl = document.getElementById('currentBoxName');
    if (nameEl) nameEl.textContent = name;
  }

  function showBoxSelect(products, errorMsg) {
    var gate = document.getElementById('view-boxselect');
    var grid = document.getElementById('boxselect-grid');
    setAppVisible(false);
    if (gate) gate.style.display = '';
    if (!grid) return;
    if (!products || !products.length) {
      grid.innerHTML = '<p class="auth-error">' + escHtml(errorMsg || (window.t ? window.t('common.retry') : 'Try again')) + '</p>';
      return;
    }
    var saved = getBox();
    grid.innerHTML = products.map(function (p) {
      var sel = saved && saved.name === p.name ? ' active' : '';
      return '<button class="option-btn' + sel + '" data-box-id="' + p.id + '">' + escHtml(p.name) + '</button>';
    }).join('');
    grid.onclick = function (e) {
      var btn = e.target.closest('[data-box-id]');
      if (!btn) return;
      var id = btn.getAttribute('data-box-id');
      var product = products.filter(function (p) { return String(p.id) === id; })[0];
      if (!product) return;
      setBox(product);
      enterApp(product.name);
    };
  }

  function enterApp(boxName) {
    var gate = document.getElementById('view-boxselect');
    if (gate) gate.style.display = 'none';
    applyBox(boxName);
    setAppVisible(true);
    showView('home');
  }

  // After login: make sure a valid (still active) box is selected
  function ensureBox(forceSelect) {
    fetch('/api/products')
      .then(function (r) { return r.json(); })
      .then(function (products) {
        var saved = getBox();
        // Match by id as well, so a renamed box keeps working; store its current name
        var current = saved && products.filter(function (p) {
          return p.name === saved.name || (saved.id != null && String(p.id) === String(saved.id));
        })[0];
        var stillActive = !!current;
        if (current && current.name !== saved.name) { setBox(current); saved = getBox(); }
        if (saved && !stillActive) clearBox();
        if (forceSelect || !stillActive) showBoxSelect(products);
        else enterApp(saved.name);
      })
      .catch(function () {
        // Offline / server hiccup: keep using the saved box if there is one
        var saved = getBox();
        if (saved && !forceSelect) enterApp(saved.name);
        else showBoxSelect([], window.t ? window.t('common.retry') : 'Try again');
      });
  }

  // ── Auth ──
  function getAuth() {
    try { return JSON.parse(localStorage.getItem('alice_auth') || 'null'); } catch (e) { return null; }
  }

  function checkAuth() {
    var auth = getAuth();
    var gate = document.getElementById('view-auth');
    var nav = document.getElementById('mainNav');
    var main = document.querySelector('main');

    if (!auth || !auth.expiresAt || new Date(auth.expiresAt) <= new Date()) {
      if (gate) gate.style.display = '';
      if (nav) nav.style.display = 'none';
      if (main) main.style.display = 'none';
      if (auth && auth.expiresAt && new Date(auth.expiresAt) <= new Date()) {
        var expired = document.getElementById('auth-msg-expired');
        var normal = document.getElementById('auth-msg-normal');
        var formWrap = document.getElementById('auth-form-wrap');
        if (expired) expired.style.display = '';
        if (normal) normal.style.display = 'none';
        if (formWrap) formWrap.style.display = 'none';
      }
      return false;
    }
    // Logged in: nav/main stay hidden until a box is selected (see ensureBox)
    if (gate) gate.style.display = 'none';
    return true;
  }

  function initAuthForm() {
    var submitBtn = document.getElementById('auth-submit');
    var input = document.getElementById('auth-code-input');
    var errorEl = document.getElementById('auth-error');

    function tryCode() {
      var code = input ? input.value.trim().toUpperCase() : '';
      if (!code) return;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '…'; }
      fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code })
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.valid) {
            localStorage.setItem('alice_auth', JSON.stringify({ code: code, expiresAt: data.expiresAt }));
            if (checkAuth()) ensureBox(false);
          } else {
            if (errorEl) errorEl.style.display = '';
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = window.t ? window.t('auth.submit') : 'Unlock'; }
          }
        })
        .catch(function () {
          if (errorEl) errorEl.style.display = '';
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = window.t ? window.t('auth.submit') : 'Unlock'; }
        });
    }

    if (submitBtn) submitBtn.addEventListener('click', tryCode);
    if (input) {
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryCode(); });
      input.addEventListener('input', function () {
        if (errorEl) errorEl.style.display = 'none';
        input.value = input.value.toUpperCase();
      });
    }
  }

  // ── View navigation ──
  function showView(name) {
    if (VIEWS.indexOf(name) === -1) return;
    VIEWS.forEach(function (v) {
      var el = document.getElementById('view-' + v);
      if (el) el.classList.toggle('active', v === name);
    });
    var isHome = name === 'home';
    document.getElementById('backBtn').style.display = isHome ? 'none' : '';
    document.getElementById('backBtn').classList.toggle('visible', !isHome);
    document.getElementById('navLinks').style.display = isHome ? '' : 'none';
    window.scrollTo(0, 0);
    if (name === 'mix' && typeof window.initMixer === 'function') setTimeout(window.initMixer, 60);
    if (name === 'inspire' && typeof window.initInspire === 'function') setTimeout(window.initInspire, 60);
    if (name === 'spark' && typeof window.initSpark === 'function') setTimeout(window.initSpark, 60);
    if (name === 'moment' && typeof window.initMoment === 'function') setTimeout(window.initMoment, 60);
    if (name === 'gallery' && typeof window.initGallery === 'function') setTimeout(window.initGallery, 60);
    if (name === 'learn' && typeof window.initLearn === 'function') setTimeout(window.initLearn, 60);
  }
  window.showView = showView;

  function init() {
    var nav = document.getElementById('mainNav');
    var main = document.querySelector('main');
    if (nav) nav.style.display = 'none';
    if (main) main.style.display = 'none';

    if (window.setLang) {
      window.setLang(localStorage.getItem('alice_lang') || 'en');
    }

    initAuthForm();
    if (checkAuth()) ensureBox(false);

    function toggleLang() { window.setLang(window.currentLang === 'en' ? 'nl' : 'en'); }
    var langBtn = document.getElementById('langToggle');
    if (langBtn) langBtn.addEventListener('click', toggleLang);
    var langBtnMobile = document.getElementById('langToggleMobile');
    if (langBtnMobile) langBtnMobile.addEventListener('click', toggleLang);

    document.getElementById('backBtn').addEventListener('click', function () { showView('home'); });

    // Feedback modal
    fetch('/api/config').then(function (r) { return r.json(); }).then(function (cfg) {
      var btn = document.getElementById('feedbackBtn');
      var link = document.getElementById('feedbackLink');
      if (cfg && cfg.feedbackUrl && btn) {
        btn.style.display = '';
        if (link) link.href = cfg.feedbackUrl;
      }
    }).catch(function () {});
    var feedbackBtn = document.getElementById('feedbackBtn');
    var feedbackOverlay = document.getElementById('feedbackOverlay');
    var feedbackClose = document.getElementById('feedbackClose');
    if (feedbackBtn) feedbackBtn.addEventListener('click', function () { if (feedbackOverlay) feedbackOverlay.style.display = ''; });
    if (feedbackClose) feedbackClose.addEventListener('click', function () { if (feedbackOverlay) feedbackOverlay.style.display = 'none'; });
    if (feedbackOverlay) feedbackOverlay.addEventListener('click', function (e) { if (e.target === feedbackOverlay) feedbackOverlay.style.display = 'none'; });

    document.addEventListener('click', function (e) {
      var changeBox = e.target.closest('[data-action="change-box"]');
      if (changeBox) {
        e.preventDefault();
        ensureBox(true);
        return;
      }
      var target = e.target.closest('[data-view]');
      if (!target) return;
      e.preventDefault();
      showView(target.getAttribute('data-view'));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
