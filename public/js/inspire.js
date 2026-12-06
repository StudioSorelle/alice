(function () {
  var GROUP_SIZES = [
    { key: 'inspire.group.alone', val: 'Alone' },
    { key: 'inspire.group.2',     val: '2' },
    { key: 'inspire.group.3',     val: '3' },
    { key: 'inspire.group.4',     val: '4' },
    { key: 'inspire.group.5plus', val: '5+' }
  ];
  var STYLES = [
    { key: 'style.abstract',        val: 'Abstract' },
    { key: 'style.minimalist',      val: 'Minimalist' },
    { key: 'style.realistic',       val: 'Realistic' },
    { key: 'style.impressionistic', val: 'Impressionistic' },
    { key: 'style.surreal',         val: 'Surreal' },
    { key: 'style.geometric',       val: 'Geometric' },
    { key: 'style.expressive',      val: 'Expressive' },
    { key: 'style.colorful',        val: 'Colorful' },
    { key: 'style.monochromatic',   val: 'Monochromatic' },
    { key: 'style.softdreamy',      val: 'Soft and dreamy' },
    { key: 'style.seasonal',        val: 'Seizoensgebonden' }
  ];
  var TOPICS = [
    { key: 'topic.landschappen', val: 'Landschappen' },
    { key: 'topic.stilleven',    val: 'Stilleven' },
    { key: 'topic.dranken',      val: 'Dranken' },
    { key: 'topic.dieren',       val: 'Dieren' },
    { key: 'topic.fantasie',     val: 'Fantasie' },
    { key: 'topic.natuur',       val: 'Natuur' },
    { key: 'topic.mensen',       val: 'Mensen' },
    { key: 'topic.party',        val: 'Party' },
    { key: 'topic.stad',         val: 'Stad' },
    { key: 'topic.vlakken',      val: 'Vlakken' }
  ];
  // XMas box: decoration styles and Christmas motifs (keys match prompts.json → xmas)
  var XMAS_STYLES = [
    { key: 'style.minimalist',    val: 'Minimalist' },
    { key: 'style.geometric',     val: 'Geometric' },
    { key: 'style.colorful',      val: 'Colorful' },
    { key: 'style.monochromatic', val: 'Monochromatic' },
    { key: 'style.softdreamy',    val: 'Soft and dreamy' }
  ];
  var XMAS_TOPICS = [
    { key: 'xtopic.sneeuwvlok', val: 'Sneeuwvlok' },
    { key: 'xtopic.kerstboom',  val: 'Kerstboom' },
    { key: 'xtopic.ster',       val: 'Ster' },
    { key: 'xtopic.hartjes',    val: 'Hartjes' },
    { key: 'xtopic.initialen',  val: 'Initialen' },
    { key: 'xtopic.rendier',    val: 'Rendier' },
    { key: 'xtopic.sneeuwman',  val: 'Sneeuwman' },
    { key: 'xtopic.zuurstok',   val: 'Zuurstok' }
  ];
  // XMas box: colour of the felt in the kit
  var FELT_COLOURS = [
    { key: 'felt.bordeaux', val: 'bordeaux' },
    { key: 'felt.beige',    val: 'beige' }
  ];
  var TIMES = [
    { key: 'time.30min', val: '30 minutes' },
    { key: 'time.1h',    val: '1 hour' },
    { key: 'time.2h',    val: '2+ hours' }
  ];
  var DIFFS = [
    { key: 'diff.relaxed',   val: 'Relaxed' },
    { key: 'diff.balanced',  val: 'Balanced' },
    { key: 'diff.ambitious', val: 'Ambitious' }
  ];

  // The box comes from the box selection page; it is no longer asked here.
  // Server expects answers[0]=group, [1]=product, [2]=style, [3]=topic, [4]=time, [5]=level
  var ANSWER_IDX = { group: 0, style: 2, topic: 3, time: 4, level: 5 };

  var state = {
    step: 0, answers: [], box: '',
    idea: '', ideaEn: '', feltColour: '', imageCount: 0, currentImageUrl: '',
    paintTogether: null   // true=together, false=separate, null=not asked
  };

  function t(key, vars) { return window.t ? window.t(key, vars) : key; }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escAttr(s) { return String(s).replace(/"/g, '&quot;'); }

  function boxKey() { return window.boxKeyOf ? window.boxKeyOf(state.box) : 'canvas'; }
  function isXmas() { return boxKey() === 'xmas'; }

  // "Paint together or separately?" only makes sense for the canvas box with a group
  function needsTogetherStep() {
    var group = state.answers[0];
    return !!group && group !== 'Alone' && boxKey() === 'canvas';
  }

  // "How many people?" is only asked for the canvas and mini canvas boxes;
  // the other boxes (tote, baby, XMas) always get a single-person idea.
  function asksGroup() {
    var key = boxKey();
    return key === 'canvas' || key === 'mini';
  }

  // Ordered list of question slots for the current box and answers
  function getSlots() {
    var slots = asksGroup() ? ['group'] : [];
    if (needsTogetherStep()) slots.push('together');
    if (isXmas()) slots.push('felt');
    slots.push('style', 'topic');
    if (!isXmas()) slots.push('time');
    slots.push('level');
    return slots;
  }
  function currentSlot() { return getSlots()[state.step]; }

  function render() {
    var el = document.getElementById('inspire-flow');
    if (!el) return;
    renderStep(el);
  }

  function optionGrid(list, selected) {
    var html = '<div class="option-grid" id="opt-grid">';
    list.forEach(function (o) {
      var sel = selected === o.val ? ' active' : '';
      html += '<button class="option-btn' + sel + '" data-val="' + escAttr(o.val) + '">' + t(o.key) + '</button>';
    });
    return html + '</div>';
  }

  function renderStep(el) {
    var slots = getSlots();
    var step  = state.step;
    var slot  = slots[step];
    var xmas  = isXmas();
    var html  = '<p class="flow-step-num">' + t('common.step', { n: step + 1, total: slots.length }) + '</p>';

    if (slot === 'group') {
      html += '<p class="flow-question">' + t(xmas ? 'inspire.q.group.xmas' : 'inspire.q.group') + '</p>';
      html += optionGrid(GROUP_SIZES, state.answers[0]);

    } else if (slot === 'together') {
      html += '<p class="flow-question">' + t('inspire.q.together') + '</p>';
      html += '<div class="option-grid" id="opt-grid">';
      var togSel = state.paintTogether === true  ? ' active' : '';
      var sepSel = state.paintTogether === false ? ' active' : '';
      html += '<button class="option-btn' + togSel + '" data-val="together">' + t('inspire.together.yes') + '</button>';
      html += '<button class="option-btn' + sepSel + '" data-val="separate">' + t('inspire.together.no') + '</button>';
      html += '</div>';

    } else if (slot === 'felt') {
      html += '<p class="flow-question">' + t('inspire.q.felt.xmas') + '</p>';
      html += optionGrid(FELT_COLOURS, state.feltColour);

    } else if (slot === 'style') {
      html += '<p class="flow-question">' + t(xmas ? 'inspire.q2.xmas' : 'inspire.q2') + '</p>';
      html += optionGrid(xmas ? XMAS_STYLES : STYLES, state.answers[2]);

    } else if (slot === 'topic') {
      var topics = xmas ? XMAS_TOPICS : TOPICS;
      html += '<p class="flow-question">' + t(xmas ? 'inspire.q.topic.xmas' : 'inspire.q.topic') + '</p>';
      html += '<input class="flow-other-input" id="topic-input" placeholder="' + escAttr(t(xmas ? 'inspire.topic.ph.xmas' : 'inspire.topic.ph')) + '" value="' + escAttr(state.answers[3] && state.answers[3] !== '__any__' ? topicLabel(state.answers[3], topics) : '') + '" autocomplete="off">';
      html += '<p class="flow-hint">' + t('inspire.topic.en_note') + '</p>';
      html += '<p class="flow-hint">' + t('inspire.topic.hint') + '</p>';
      html += '<div class="option-grid topic-presets" id="topic-grid">';
      topics.forEach(function (tp) {
        var sel = state.answers[3] === tp.val ? ' active' : '';
        html += '<button class="option-btn' + sel + '" data-val="' + tp.val + '">' + t(tp.key) + '</button>';
      });
      var anySel = state.answers[3] === '__any__' ? ' active' : '';
      html += '<button class="option-btn' + anySel + '" data-val="__any__">' + t('inspire.topic.any') + '</button>';
      html += '</div>';

    } else if (slot === 'time') {
      html += '<p class="flow-question">' + t('inspire.q3') + '</p>';
      html += optionGrid(TIMES, state.answers[4]);

    } else if (slot === 'level') {
      html += '<p class="flow-question">' + t('inspire.q4') + '</p>';
      html += optionGrid(DIFFS, state.answers[5]);
    }

    html += '<div class="flow-nav">';
    if (step > 0) html += '<button class="flow-ghost-btn" id="flow-back">' + t('common.back') + '</button>';
    html += '<button class="flow-next-btn" id="flow-next">' + (step === slots.length - 1 ? t('common.getidea') : t('common.next')) + '</button>';
    html += '</div>';

    el.innerHTML = html;
    bindStepEvents();
  }

  // Preset topics are stored by value; show the translated label in the text field
  function topicLabel(val, topics) {
    var match = topics.filter(function (tp) { return tp.val === val; })[0];
    return match ? t(match.key) : val;
  }

  function slotAnswered(slot) {
    if (slot === 'together') return state.paintTogether !== null;
    if (slot === 'felt') return !!state.feltColour;
    var v = state.answers[ANSWER_IDX[slot]];
    return !!(v && v.length);
  }

  function bindStepEvents() {
    var slot    = currentSlot();
    var nextBtn = document.getElementById('flow-next');
    var backBtn = document.getElementById('flow-back');

    function updateNext() { if (nextBtn) nextBtn.disabled = !slotAnswered(slot); }

    if (slot === 'together') {
      var grid = document.getElementById('opt-grid');
      if (grid) {
        grid.addEventListener('click', function (e) {
          var btn = e.target.closest('.option-btn');
          if (!btn) return;
          state.paintTogether = btn.getAttribute('data-val') === 'together';
          grid.querySelectorAll('.option-btn').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          updateNext();
        });
      }

    } else if (slot === 'topic') {
      var topicInput = document.getElementById('topic-input');
      var topicGrid  = document.getElementById('topic-grid');

      if (topicInput) {
        topicInput.addEventListener('input', function () {
          state.answers[3] = topicInput.value.trim() || '';
          if (topicGrid) topicGrid.querySelectorAll('.option-btn').forEach(function (b) { b.classList.remove('active'); });
          updateNext();
        });
      }
      if (topicGrid) {
        topicGrid.addEventListener('click', function (e) {
          var btn = e.target.closest('.option-btn');
          if (!btn) return;
          var val = btn.getAttribute('data-val');
          state.answers[3] = val;
          if (topicInput) topicInput.value = val === '__any__' ? '' : btn.textContent;
          topicGrid.querySelectorAll('.option-btn').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          updateNext();
        });
      }

    } else {
      var grid = document.getElementById('opt-grid');
      if (grid) {
        grid.addEventListener('click', function (e) {
          var btn = e.target.closest('.option-btn');
          if (!btn) return;
          if (slot === 'felt') state.feltColour = btn.getAttribute('data-val');
          else state.answers[ANSWER_IDX[slot]] = btn.getAttribute('data-val');
          // Changing the group can add/remove the together step; reset its answer
          if (slot === 'group') state.paintTogether = null;
          grid.querySelectorAll('.option-btn').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          updateNext();
        });
      }
    }

    if (nextBtn) {
      updateNext();
      nextBtn.addEventListener('click', function () {
        if (!slotAnswered(slot)) return;
        if (state.step === getSlots().length - 1) {
          submitInspire();
        } else {
          state.step++;
          render();
        }
      });
    }

    if (backBtn) {
      backBtn.addEventListener('click', function () { state.step--; render(); });
    }
  }

  function submitInspire() {
    var el = document.getElementById('inspire-flow');
    el.innerHTML = '<div class="flow-loading"><div class="flow-spinner"></div><p class="flow-loading-text">' + t('inspire.loading') + '</p></div>';
    state.answers[1] = state.box;
    var qs = [t('inspire.q.group'), t('inspire.q1'), t('inspire.q2'), t('inspire.q.topic'), t('inspire.q3'), t('inspire.q4')];
    var answers = [0, 1, 2, 3, 4, 5].map(function (i) { return { question: qs[i] || '', answer: state.answers[i] || '' }; });
    fetch('/api/inspire', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: answers,
        lang: window.currentLang || 'en',
        feltColour: state.feltColour,
        paintTogether: needsTogetherStep() ? state.paintTogether : null
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error) { showError(data.error); return; }
        state.idea   = data.idea;
        state.ideaEn = data.ideaEn || data.idea;
        state.imageCount = 0;
        state.currentImageUrl = '';
        renderResult(document.getElementById('inspire-flow'));
      })
      .catch(function () { showError(t('common.retry')); });
  }

  function renderResult(el) {
    var html = '<div class="inspire-result">';

    if (state.currentImageUrl) {
      html += '<img src="' + escAttr(state.currentImageUrl) + '" class="inspire-img inspire-img-full" alt="Generated idea">';
    }

    html += '<div class="inspire-image-wrap" id="inspire-image-wrap">';
    if (state.imageCount < 3) {
      var btnLabel = state.imageCount === 0 ? t('inspire.img.generate') : t('inspire.img.regenerate');
      html += '<button class="flow-next-btn inspire-img-btn" id="inspire-img-btn">' + btnLabel + '</button>';
    } else {
      html += '<p class="inspire-img-note">' + t('inspire.img.max') + '</p>';
    }
    html += '</div>';

    html += '<div class="result-actions">';
    html += '<button class="flow-ghost-btn" id="inspire-again">' + t('inspire.again') + '</button>';
    html += '<button class="flow-ghost-btn" id="inspire-restart">' + t('inspire.restart') + '</button>';
    html += '</div>';
    html += '<p class="inspire-again-note">' + t('inspire.again.note') + '</p>';
    html += '</div>';

    el.innerHTML = html;

    var againBtn   = document.getElementById('inspire-again');
    var restartBtn = document.getElementById('inspire-restart');
    var imgBtn     = document.getElementById('inspire-img-btn');

    if (againBtn)   againBtn.addEventListener('click', submitInspire);
    if (restartBtn) restartBtn.addEventListener('click', initInspire);
    if (imgBtn)     imgBtn.addEventListener('click', generateImage);
  }

  function generateImage() {
    var wrap = document.getElementById('inspire-image-wrap');
    if (wrap) {
      wrap.innerHTML = '<div class="flow-loading inspire-img-loading"><div class="flow-spinner"></div><p class="flow-loading-text">' + t('inspire.img.loading') + '</p></div>';
    }
    fetch('/api/generate-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idea: state.ideaEn,
        style: state.answers[2],
        topic: state.answers[3],
        box: state.box,
        group: state.answers[0],
        feltColour: state.feltColour,
        paintTogether: needsTogetherStep() ? state.paintTogether : null
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error) {
          var w = document.getElementById('inspire-image-wrap');
          if (w) w.innerHTML = '<button class="flow-next-btn inspire-img-btn" id="inspire-img-btn">' + t('inspire.img.regenerate') + '</button>';
          var b = document.getElementById('inspire-img-btn');
          if (b) b.addEventListener('click', generateImage);
          return;
        }
        state.imageCount++;
        state.currentImageUrl = data.imageUrl;
        renderResult(document.getElementById('inspire-flow'));
      })
      .catch(function () {
        var w = document.getElementById('inspire-image-wrap');
        if (w) w.innerHTML = '<button class="flow-next-btn inspire-img-btn" id="inspire-img-btn">' + t('inspire.img.regenerate') + '</button>';
        var b = document.getElementById('inspire-img-btn');
        if (b) b.addEventListener('click', generateImage);
      });
  }

  function showError(msg) {
    var el = document.getElementById('inspire-flow');
    if (!el) return;
    el.innerHTML = '<div class="flow-error"><p>' + escHtml(msg) + '</p><button class="flow-ghost-btn" id="err-restart">' + t('inspire.restart') + '</button></div>';
    var rb = document.getElementById('err-restart');
    if (rb) rb.addEventListener('click', initInspire);
  }

  window.initInspire = function () {
    state.step = 0;
    state.answers = [];
    state.box = window.getSelectedBox ? window.getSelectedBox() : '';
    state.idea = '';
    state.ideaEn = '';
    state.feltColour = '';
    state.imageCount = 0;
    state.currentImageUrl = '';
    state.paintTogether = null;
    if (!asksGroup()) state.answers[0] = 'Alone';
    render();
  };
})();
