(function () {
  // XMas box step-by-step instructions: one video (with music) + text per step.
  // Videos live on Cloudflare R2 under learn/xmas/stap-NN.mp4; the base URL comes from /api/config.
  // Texts per step go in i18n.js as 'learn.N.title' and 'learn.N.text' (optional).
  var TOTAL_STEPS = 15;
  var state = { idx: 0, videoBase: null };

  function t(key, vars) { return window.t ? window.t(key, vars) : key; }
  function escAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  // Returns the translation, or '' when the key has no text yet
  function optional(key) {
    var v = t(key);
    return v === key ? '' : v;
  }

  function videoUrl(n) {
    return state.videoBase + '/stap-' + (n < 10 ? '0' : '') + n + '.mp4';
  }

  function render() {
    var el = document.getElementById('learn-flow');
    if (!el) return;
    var n = state.idx + 1;
    var title = optional('learn.' + n + '.title') || t('learn.step.fallback', { n: n });
    var text = optional('learn.' + n + '.text');

    var html = '<div class="learn-step">';
    html += '<p class="flow-step-num">' + t('common.step', { n: n, total: TOTAL_STEPS }) + '</p>';
    html += '<p class="flow-question">' + escAttr(title) + '</p>';
    html += '<video class="learn-video" src="' + escAttr(videoUrl(n)) + '" controls playsinline preload="metadata"></video>';
    if (text) html += '<p class="learn-text">' + escAttr(text) + '</p>';
    html += '<div class="flow-nav">';
    if (state.idx > 0) html += '<button class="flow-ghost-btn" id="learn-prev">' + t('common.back') + '</button>';
    if (state.idx < TOTAL_STEPS - 1) html += '<button class="flow-next-btn" id="learn-next">' + t('common.next') + '</button>';
    else html += '<button class="flow-next-btn" id="learn-restart">' + t('learn.restart') + '</button>';
    html += '</div></div>';
    el.innerHTML = html;

    var prev = document.getElementById('learn-prev');
    var next = document.getElementById('learn-next');
    var restart = document.getElementById('learn-restart');
    if (prev) prev.addEventListener('click', function () { state.idx--; render(); window.scrollTo(0, 0); });
    if (next) next.addEventListener('click', function () { state.idx++; render(); window.scrollTo(0, 0); });
    if (restart) restart.addEventListener('click', function () { state.idx = 0; render(); window.scrollTo(0, 0); });
  }

  window.initLearn = function () {
    state.idx = 0;
    if (state.videoBase) { render(); return; }
    fetch('/api/config')
      .then(function (r) { return r.json(); })
      .then(function (cfg) { state.videoBase = (cfg && cfg.learnVideoBase) || ''; render(); })
      .catch(function () { state.videoBase = ''; render(); });
  };
})();
