/* ==========================================================================
   KOVANNI GORRAS — Lógica del personalizador
   ========================================================================== */
(function () {
  'use strict';

  var D = window.KOVANNI;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var STORAGE_KEY = 'kovanni.diseno.v1';
  var state = D.clone(D.defaultConfig);
  var activeZone = 'crown';
  var customLogo = null;
  var lastQuote = D.quote(state);
  var surpriseTimer = null;
  var PREFS_KEY = 'kovanni.prefs.v1';
  var prefs = { spin: 20, surprise: 60 };

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (o && isFinite(o.spin)) prefs.spin = Math.min(90, Math.max(5, Number(o.spin)));
      if (o && isFinite(o.surprise)) prefs.surprise = Math.min(300, Math.max(15, Number(o.surprise)));
    } catch (e) { /* valores por defecto */ }
  }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* sin persistencia */ }
  }

  function intervalLabel(sec) {
    if (sec < 60) return sec + ' s';
    var min = sec / 60;
    return min === 1 ? '1 minuto' : min + ' minutos';
  }
  var captureMode = false;

  /* ======================================================================
     Utilidades
     ====================================================================== */
  function money(n) {
    return '$' + Number(n).toLocaleString('es-MX');
  }
  function hexNice(h) { return (h || '').toUpperCase(); }
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    $('#toast-text').textContent = msg;
    t.classList.add('is-visible');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('is-visible'); }, 2600);
  }
  function encodeState(s) {
    return encodeURIComponent(JSON.stringify(s));
  }
  function decodeState(str) {
    try {
      var raw = decodeURIComponent(str);
      var obj = JSON.parse(raw);
      if (obj && obj.colors) return obj;
    } catch (e) { /* ignora */ }
    return null;
  }

  /* ======================================================================
     Render de las opciones
     ====================================================================== */
  function renderSilhouettes() {
    var box = $('#list-silhouette');
    if ($('#sil-count')) $('#sil-count').textContent = D.silhouettes.length + ' modelos';
    box.innerHTML = D.silhouettes.map(function (s) {
      return '' +
        '<button class="opt" data-sil="' + s.id + '" type="button">' +
        '<span class="opt__icon"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' + s.icon + '</svg></span>' +
        '<span class="opt__body">' +
        '<span class="opt__name">' + s.name + '</span>' +
        '<span class="opt__desc">' + s.desc + '</span>' +
        '</span>' +
        '<span class="opt__price">' + money(s.price) + '</span>' +
        '</button>';
    }).join('');
    $$('#list-silhouette .opt').forEach(function (b) {
      b.addEventListener('click', function () { state.silhouette = b.dataset.sil; refresh(); });
    });
  }

  function renderFabrics() {
    var box = $('#list-fabric');
    if ($('#fab-count')) $('#fab-count').textContent = D.fabrics.length + ' opciones';
    box.innerHTML = D.fabrics.map(function (f) {
      return '' +
        '<button class="opt" data-fab="' + f.id + '" type="button">' +
        '<span class="opt__body">' +
        '<span class="opt__name">' + f.name + '</span>' +
        '<span class="opt__desc">' + f.desc + '</span>' +
        '</span>' +
        '<span class="opt__price">' + (f.price ? '+' + money(f.price) : 'Incluido') + '</span>' +
        '</button>';
    }).join('');
    $$('#list-fabric .opt').forEach(function (b) {
      b.addEventListener('click', function () { state.fabric = b.dataset.fab; refresh(); });
    });
  }

  function renderZones() {
    var box = $('#zone-list');
    box.innerHTML = D.zones.map(function (z) {
      return '<button class="zone" data-zone="' + z.id + '" type="button">' +
        '<span>' + z.name + '</span><i data-swatch="' + z.id + '"></i></button>';
    }).join('');
    $$('#zone-list .zone').forEach(function (b) {
      b.addEventListener('click', function () {
        activeZone = b.dataset.zone;
        syncColors();
      });
    });
  }

  function renderPalette() {
    var box = $('#palette');
    if ($('#tone-count')) {
      var total = D.palette.reduce(function (n, f) { return n + f.colors.length; }, 0);
      $('#tone-count').textContent = total;
    }
    box.innerHTML = D.palette.map(function (family) {
      return '<div class="family">' +
        '<div class="family__name">' + family.name + '</div>' +
        '<div class="swatches">' + family.colors.map(function (c) {
          return '<button class="swatch' + (isLight(c.hex) ? ' is-light' : '') + '" type="button" data-hex="' + c.hex + '" title="' + c.name + ' · ' + c.hex.toUpperCase() + '" aria-label="' + c.name + ' ' + c.hex + '" style="background:' + c.hex + '"></button>';
        }).join('') + '</div></div>';
    }).join('');
    $$('#palette .swatch').forEach(function (b) {
      b.addEventListener('click', function () { applyColor(b.dataset.hex); });
    });
  }

  function renderCombos() {
    var box = $('#combos');
    box.innerHTML = D.combos.map(function (c) {
      var dots = ['crown', 'front', 'visor', 'under'].map(function (k) {
        return '<i style="background:' + c.colors[k] + '"></i>';
      }).join('');
      return '<button class="combo" type="button" data-combo="' + c.id + '">' +
        '<span class="combo__dots">' + dots + '</span><span>' + c.name + '</span></button>';
    }).join('');
    $$('#combos .combo').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = D.byId(D.combos, b.dataset.combo);
        state.colors = Object.assign({}, c.colors);
        state.thread = c.thread;
        refresh();
        toast('Combinación “' + c.name + '” aplicada');
      });
    });
  }

  function renderTechniques() {
    var box = $('#list-technique');
    box.innerHTML = D.techniques.map(function (t) {
      return '' +
        '<button class="opt" data-tech="' + t.id + '" type="button">' +
        '<span class="opt__body">' +
        '<span class="opt__name">' + t.name + '</span>' +
        '<span class="opt__desc">' + t.desc + '</span>' +
        '</span>' +
        '<span class="opt__price">' + (t.price ? '+' + money(t.price) : 'Incluido') + '</span>' +
        '</button>';
    }).join('');
    $$('#list-technique .opt').forEach(function (b) {
      b.addEventListener('click', function () { state.technique = b.dataset.tech; refresh(); });
    });
  }

  function renderEmblems() {
    var box = $('#grid-emblem');
    if ($('#emb-count')) $('#emb-count').textContent = (D.emblems.length + 1) + ' opciones';
    var items = D.emblems.map(function (e) {
      var icon;
      if (e.text) {
        icon = '<span style="font-family:var(--display);font-weight:600;font-size:15px;letter-spacing:.02em">' + e.text + '</span>';
      } else {
        icon = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' + e.icon + '</svg>';
      }
      var label = e.name.replace(' Monograma', '').replace(' Corona Kovanni', 'Corona').replace(' Firma cursiva', 'Firma').replace(' Estrella Sinaloa', 'Estrella');
      return '<button class="opt" data-emblem="' + e.id + '" type="button" title="' + e.desc + '" style="flex-direction:column;align-items:center;text-align:center;gap:6px;padding:10px 6px">' +
        '<span class="opt__icon" style="width:44px;height:44px;padding:3px;overflow:hidden">' + icon + '</span>' +
        '<span class="opt__name" style="font-size:10.5px;justify-content:center">' + label + '</span>' +
        '</button>';
    }).join('');
    var upload = '<button class="opt" data-emblem="custom" type="button" style="flex-direction:column;align-items:center;text-align:center;gap:6px;padding:10px 6px">' +
      '<span class="opt__icon" style="width:44px;height:44px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<span class="opt__name" style="font-size:10.5px;justify-content:center">Tu logo</span></button>';
    box.innerHTML = items + upload;

    $$('#grid-emblem .opt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.emblem === 'custom') {
          $('#logo-upload').click();
          return;
        }
        state.emblem = b.dataset.emblem;
        refresh();
      });
    });
  }

  function renderFonts() {
    var sel = $('#sel-font');
    sel.innerHTML = D.fonts.map(function (f) {
      return '<option value="' + f.id + '">' + f.name + '</option>';
    }).join('');
    sel.addEventListener('change', function () {
      state.font = sel.value;
      refresh();
    });
  }

  function renderThreads() {
    var box = $('#thread-row');
    box.innerHTML = D.threads.map(function (h) {
      return '<button class="thread' + (isLight(h) ? ' is-light' : '') + '" type="button" data-thread="' + h + '" style="background:' + h + '" aria-label="Hilo ' + h + '"></button>';
    }).join('') + '<input type="color" id="thread-custom" value="' + state.thread + '" title="Otro color de hilo">';
    $$('#thread-row .thread').forEach(function (b) {
      b.addEventListener('click', function () { state.thread = b.dataset.thread; refresh(); });
    });
    $('#thread-custom').addEventListener('input', function (e) {
      state.thread = e.target.value;
      refresh();
    });
  }

  function renderExtras() {
    var box = $('#list-extras');
    box.innerHTML = D.extras.map(function (e) {
      return '<button class="toggle" data-extra="' + e.id + '" type="button">' +
        '<span class="toggle__body"><b>' + e.name + '</b><span>' + e.desc + '</span></span>' +
        '<span class="toggle__price">+' + money(e.price) + '</span>' +
        '<span class="toggle__switch"></span>' +
        '</button>';
    }).join('');
    $$('#list-extras .toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.extra;
        state.extras[id] = !state.extras[id];
        refresh();
      });
    });
  }

  function renderSizes() {
    var box = $('#list-size');
    box.innerHTML = D.sizes.map(function (s) {
      return '<button class="opt" data-size="' + s.id + '" type="button">' +
        '<span class="opt__body"><span class="opt__name">' + s.name + '</span>' +
        '<span class="opt__desc">' + s.desc + '</span></span>' +
        '<span class="opt__price">' + (s.price ? '+' + money(s.price) : 'Incluido') + '</span></button>';
    }).join('');
    $$('#list-size .opt').forEach(function (b) {
      b.addEventListener('click', function () { state.size = b.dataset.size; refresh(); });
    });
  }

  /* ======================================================================
     Colores
     ====================================================================== */
  function applyColor(hex) {
    state.colors[activeZone] = hex;
    var picker = $('#custom-color');
    if (picker) picker.value = hex;
    refresh();
  }

  function isLight(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 186;
  }

  function syncColors() {
    $$('#zone-list .zone').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.zone === activeZone);
      var sw = $('[data-swatch="' + b.dataset.zone + '"]', b);
      if (sw) sw.style.background = state.colors[b.dataset.zone];
    });
    var zoneName = D.byId(D.zones, activeZone).name;
    var label = $('#zone-active-name');
    if (label) label.textContent = zoneName;
    var picker = $('#custom-color');
    if (picker) picker.value = state.colors[activeZone];
    if ($('#hex-label')) $('#hex-label').textContent = hexNice(state.colors[activeZone]);
    var hi = $('#hex-input');
    if (hi && document.activeElement !== hi) { hi.value = hexNice(state.colors[activeZone]); hi.classList.remove('is-error'); }
    $$('#palette .swatch').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.hex.toLowerCase() === (state.colors[activeZone] || '').toLowerCase());
    });
  }

  /* ======================================================================
     Sincronización de UI
     ====================================================================== */
  function syncUI() {
    $$('#list-silhouette .opt').forEach(function (b) { b.classList.toggle('is-active', b.dataset.sil === state.silhouette); });
    $$('#list-fabric .opt').forEach(function (b) { b.classList.toggle('is-active', b.dataset.fab === state.fabric); });
    $$('#list-technique .opt').forEach(function (b) { b.classList.toggle('is-active', b.dataset.tech === state.technique); });
    $$('#grid-emblem .opt').forEach(function (b) { b.classList.toggle('is-active', b.dataset.emblem === state.emblem); });
    $$('#list-extras .toggle').forEach(function (b) { b.classList.toggle('is-on', !!state.extras[b.dataset.extra]); });
    $$('#list-size .opt').forEach(function (b) { b.classList.toggle('is-active', b.dataset.size === state.size); });
    $$('#thread-row .thread').forEach(function (b) {
      b.classList.toggle('is-active', (b.dataset.thread || '').toLowerCase() === (state.thread || '').toLowerCase());
    });
    if ($('#thread-hex')) $('#thread-hex').textContent = hexNice(state.thread);

    var sil = D.byId(D.silhouettes, state.silhouette);
    $('#hud-model').textContent = sil.name;
    $('#qty-input').value = state.quantity;
    $('#sel-font').value = state.font;
    $('#inp-text').value = state.text;
    $('#range-scale').value = Math.round(state.textScale * 100);
    $('#range-emblem').value = Math.round((state.emblemScale || 1) * 100);
    $('#range-y').value = Math.round(state.textY * 100);
    $('#val-scale').textContent = Math.round(state.textScale * 100) + '%';
    $('#val-emblem').textContent = Math.round((state.emblemScale || 1) * 100) + '%';
    $('#val-y').textContent = Math.round(state.textY * 100) + '%';
    $$('#placement-group .seg-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.placement === state.placement);
    });
    if (state.emblem === 'custom' && customLogo) {
      $('#upload-name').textContent = 'Logotipo cargado';
    }
    syncColors();
  }

  function refresh() {
    lastQuote = D.quote(state);
    syncUI();
    renderPrice();
    window.KM.update(state);
  }

  function renderPrice() {
    var q = lastQuote;
    $('#live-price').innerHTML = money(q.total) + '<small>MXN</small>';
    $('#line-unit').innerHTML = money(q.unit) + ' <span style="color:var(--muted-2)">× ' + q.qty + '</span>';
    var discRow = $('#line-discount');
    if (q.discountPct > 0) {
      discRow.hidden = false;
      $('#line-discount-label').textContent = 'Mayoreo −' + q.discountPct + '%';
      $('#line-discount-value').textContent = '−' + money(q.discountAmount);
    } else {
      discRow.hidden = true;
    }
    $('#line-total').innerHTML = money(q.total) + '<small>MXN</small>';
    $('#tier-hint').textContent = q.discountPct > 0
      ? q.tier.label + ' · ahorras ' + money(q.discountAmount)
      : (q.qty < 6 ? 'Suma 6 piezas y obtén 10% de descuento' : '');
  }

  /* ======================================================================
     Resumen
     ====================================================================== */
  function summaryText() {
    var q = lastQuote;
    var sil = D.byId(D.silhouettes, state.silhouette);
    var fab = D.byId(D.fabrics, state.fabric);
    var tech = D.byId(D.techniques, state.technique);
    var em = D.byId(D.emblems, state.emblem);
    var size = D.byId(D.sizes, state.size);
    var extras = D.extras.filter(function (e) { return state.extras[e.id]; }).map(function (e) { return e.name; });

    var lines = [
      'Hola Kovanni Gorras, quiero cotizar este diseño:',
      '',
      'Modelo: ' + sil.name,
      'Tejido: ' + fab.name,
      'Aplicación: ' + tech.name,
      'Emblema: ' + (state.emblem === 'custom' ? 'Logotipo propio' : em.name) + (state.emblem !== 'ninguno' ? ' · hilo ' + hexNice(state.thread) : ''),
      'Colores: corona ' + hexNice(state.colors.crown) + ' / frente ' + hexNice(state.colors.front) + ' / visera ' + hexNice(state.colors.visor) + ' / bajo visera ' + hexNice(state.colors.under),
      'Texto: ' + (state.text.trim() ? '"' + state.text.trim() + '"' : 'sin texto'),
      'Talla: ' + size.name,
      'Extras: ' + (extras.length ? extras.join(', ') : 'ninguno'),
      'Cantidad: ' + q.qty,
      'Total estimado: ' + money(q.total) + ' MXN' + (q.discountPct ? ' (incluye ' + q.discountPct + '% de mayoreo)' : '')
    ];
    return lines.join('\n');
  }

  function whatsappUrl() {
    return 'https://wa.me/' + D.brand.whatsapp + '?text=' + encodeURIComponent(summaryText());
  }

  function openModal() {
    stopSurprise(true);
    var q = lastQuote;
    var img = window.KM.screenshot();
    $('#modal-img').src = img;

    var sil = D.byId(D.silhouettes, state.silhouette);
    var tech = D.byId(D.techniques, state.technique);
    var em = D.byId(D.emblems, state.emblem);
    var extras = D.extras.filter(function (e) { return state.extras[e.id]; }).map(function (e) { return e.name; });

    $('#spec-model').textContent = sil.name + ' · ' + D.byId(D.fabrics, state.fabric).name;
    $('#spec-tech').textContent = tech.name + ' · ' + (state.emblem === 'custom' ? 'logo propio' : em.name);
    $('#spec-colors').textContent = hexNice(state.colors.crown) + ' / ' + hexNice(state.colors.front) + ' / ' + hexNice(state.colors.visor);
    $('#spec-text').textContent = state.text.trim() ? '"' + state.text.trim() + '"' : '—';
    $('#spec-extras').textContent = extras.length ? extras.join(', ') : 'Sin extras';
    $('#spec-size').textContent = D.byId(D.sizes, state.size).name + ' × ' + q.qty;
    $('#spec-total').textContent = money(q.total) + ' MXN';

    $('#modal').classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    $('#modal').classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /* ======================================================================
     Compartir / guardar
     ====================================================================== */
  function shareLink() {
    var base = location.origin + location.pathname;
    var url = base + '#d=' + encodeState(state);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        toast('Enlace del diseño copiado');
      }, function () {
        prompt('Copia el enlace de tu diseño:', url);
      });
    } else {
      prompt('Copia el enlace de tu diseño:', url);
    }
    history.replaceState(null, '', '#d=' + encodeState(state));
  }

  /* ======================================================================
     Mis diseños — lista local + sincronización opcional con el servidor
     ====================================================================== */
  var DESIGNS_KEY = 'kovanni.disenos.v2';
  var API_URL = 'api/disenos.php';
  var sync = { enabled: false, token: null, busy: false };

  function ensureToken() {
    var t = null;
    try { t = localStorage.getItem('kovanni.token'); } catch (e) { t = null; }
    if (!t || !/^[A-Za-z0-9_-]{10,64}$/.test(t)) {
      t = 't' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      try { localStorage.setItem('kovanni.token', t); } catch (e) { /* sin token */ }
    }
    sync.token = t;
  }

  // En hosting estático (GitHub Pages, Netlify, etc.) no hay PHP: no se sondea la API
  var STATIC_HOST = /(^|\.)github\.io$|(^|\.)pages\.dev$|(^|\.)netlify\.app$|(^|\.)vercel\.app$|(^|\.)gitlab\.io$/i;

  function apiCheck() {
    ensureToken();
    if (STATIC_HOST.test(location.hostname) || location.protocol === 'file:') {
      sync.enabled = false;
      setSyncLabel();
      return Promise.resolve(false);
    }
    return fetch(API_URL + '?action=ping', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { sync.enabled = !!(j && j.ok); setSyncLabel(); return sync.enabled; })
      .catch(function () { sync.enabled = false; setSyncLabel(); return false; });
  }

  function setSyncLabel() {
    var el = $('#saved-status');
    if (!el) return;
    el.textContent = sync.enabled
      ? 'Sincronizado con el servidor: tus diseños se recuperan en cualquier dispositivo con este navegador.'
      : 'Guardado solo en este navegador. Si borras sus datos se pierden; comparte el enlace para conservarlos.';
    el.classList.toggle('is-sync', sync.enabled);
  }

  function readDesigns() {
    try {
      var raw = localStorage.getItem(DESIGNS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function writeDesigns(list) {
    try {
      localStorage.setItem(DESIGNS_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* Convierte el diseño único de la versión anterior en una ficha de la lista */
  function migrateLegacyDesign() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var obj = JSON.parse(raw);
      if (obj && obj.colors && !readDesigns().length) {
        writeDesigns([{
          id: 'd' + Date.now(),
          name: 'Diseño anterior',
          date: Date.now(),
          thumb: '',
          cfg: obj,
          logo: obj.logo || null
        }]);
      }
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* sin migración */ }
  }

  function applyLogoData(data, done) {
    if (!data) {
      customLogo = null;
      state.logo = null;
      window.KM.setLogo(null);
      if (done) done();
      return;
    }
    var img = new Image();
    img.onload = function () {
      customLogo = img;
      window.KM.setLogo(img);
      if (done) done();
    };
    img.onerror = function () {
      customLogo = null;
      window.KM.setLogo(null);
      if (done) done();
    };
    img.src = data;
  }

  function openSaved() {
    stopSurprise(true);
    renderSaved();
    $('#saved-modal').classList.add('is-open');
    document.body.style.overflow = 'hidden';
    var inp = $('#saved-name');
    if (inp && !inp.value) inp.value = defaultDesignName();
  }

  function closeSaved() {
    $('#saved-modal').classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function defaultDesignName() {
    var sil = D.byId(D.silhouettes, state.silhouette);
    return sil.name + (state.text ? ' · ' + state.text : '');
  }

  function saveCurrentDesign() {
    var name = ($('#saved-name').value || '').trim() || defaultDesignName();
    var thumb = '';
    try { thumb = window.KM.thumbnail(260); } catch (e) { thumb = ''; }

    var item = {
      id: 'd' + Date.now() + Math.floor(Math.random() * 999),
      name: name.slice(0, 40),
      date: Date.now(),
      thumb: thumb,
      cfg: D.clone(state),
      logo: state.logo || null
    };

    var list = readDesigns();
    list.unshift(item);
    if (list.length > 40) list = list.slice(0, 40);

    if (!writeDesigns(list)) {
      list[0].thumb = '';
      if (!writeDesigns(list)) {
        list[0].logo = null;
        if (!writeDesigns(list)) {
          toast('No hay espacio para guardar más diseños');
          return;
        }
        toast('Guardado sin el logo: no hay espacio suficiente');
        renderSaved();
        pushRemote(list[0]);
        return;
      }
      toast('Guardado sin miniatura: no hay espacio suficiente');
      renderSaved();
      pushRemote(list[0]);
      return;
    }

    renderSaved();
    toast('Diseño “' + item.name + '” guardado');
    pushRemote(item);
  }

  function pushRemote(item) {
    if (!sync.enabled) return;
    fetch(API_URL + '?action=save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: sync.token,
        name: item.name,
        cfg: item.cfg,
        logo: item.logo || '',
        thumb: item.thumb || ''
      })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && j.id) {
        var list = readDesigns();
        list.forEach(function (d) { if (d.id === item.id) d.sid = j.id; });
        writeDesigns(list);
        renderSaved();
      }
    }).catch(function () { /* sin conexión: queda local */ });
  }

  function loadSavedItem(id) {
    var list = readDesigns();
    var item = null;
    list.forEach(function (d) { if (d.id === id) item = d; });
    if (!item) return;
    state = mergeState(item.cfg);
    state.logo = item.logo || null;
    applyLogoData(item.logo, function () {
      refresh();
      closeSaved();
      toast('Diseño “' + item.name + '” cargado');
    });
  }

  function loadRemoteItem(sid) {
    fetch(API_URL + '?action=get&id=' + encodeURIComponent(sid), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.item) { toast('No se pudo cargar el diseño'); return; }
        state = mergeState(j.item.cfg);
        state.logo = j.item.logo || null;
        applyLogoData(state.logo, function () {
          refresh();
          closeSaved();
          toast('Diseño “' + j.item.name + '” cargado del servidor');
        });
      })
      .catch(function () { toast('Sin conexión con el servidor'); });
  }

  function overwriteSavedItem(id) {
    var list = readDesigns();
    var item = null;
    list.forEach(function (d) { if (d.id === id) item = d; });
    if (!item) return;

    var thumb = '';
    try { thumb = window.KM.thumbnail(260); } catch (e) { thumb = ''; }

    item.cfg = D.clone(state);
    item.logo = state.logo || null;
    item.thumb = thumb;
    item.date = Date.now();

    if (!writeDesigns(list)) {
      item.logo = null;
      if (!writeDesigns(list)) {
        toast('No hay espacio para actualizar este diseño');
        return;
      }
    }
    renderSaved();
    toast('Diseño “' + item.name + '” actualizado');

    if (item.sid && sync.enabled) {
      fetch(API_URL + '?action=update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: sync.token,
          id: item.sid,
          name: item.name,
          cfg: item.cfg,
          logo: item.logo || '',
          thumb: item.thumb || ''
        })
      }).catch(function () { /* queda actualizado en local */ });
    }
  }

  function deleteSavedItem(id) {
    var list = readDesigns();
    var item = null;
    list.forEach(function (d) { if (d.id === id) item = d; });
    list = list.filter(function (d) { return d.id !== id; });
    writeDesigns(list);
    if (item && item.sid && sync.enabled) {
      fetch(API_URL + '?action=delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: sync.token, id: item.sid })
      }).catch(function () { /* queda borrado en local */ });
    }
    renderSaved();
    toast('Diseño eliminado');
  }

  function deleteRemoteItem(sid) {
    fetch(API_URL + '?action=delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: sync.token, id: sid })
    }).then(function () { renderSaved(); toast('Diseño eliminado del servidor'); })
      .catch(function () { toast('Sin conexión con el servidor'); });
  }

  function escapeAttr(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function savedCard(d, isRemote) {
    var date = new Date(d.date || Date.now());
    var dateStr = date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
    var thumb = d.thumb
      ? '<img class="saved-card__thumb" src="' + d.thumb + '" alt="">'
      : '<div class="saved-card__thumb" style="display:grid;place-items:center;color:#3a3a3f;font-size:10px">sin vista previa</div>';
    var key = isRemote ? 'srv:' + d.id : d.id;
    return '<article class="saved-card">' +
      thumb +
      '<div class="saved-card__body">' +
      '<div class="saved-card__name" title="' + escapeAttr(d.name) + '">' + escapeAttr(d.name) + '</div>' +
      '<div class="saved-card__date">' + dateStr + (isRemote ? ' · servidor' : '') + '</div>' +
      '<div class="saved-card__actions">' +
      '<button type="button" data-load="' + key + '">Cargar</button>' +
      '<button type="button" data-over="' + key + '">Sobrescribir</button>' +
      '<button type="button" data-del="' + key + '">Eliminar</button>' +
      '</div></div></article>';
  }

  function renderSaved() {
    var grid = $('#saved-grid');
    var list = readDesigns();

    var html = list.map(function (d) { return savedCard(d, false); }).join('');
    if (!html) {
      html = '<div class="saved-empty">Todavía no tienes diseños guardados.<br>Ponle nombre al tuyo y pulsa «Guardar este diseño».</div>';
    }
    grid.innerHTML = html;

    if (!sync.enabled) return;
    fetch(API_URL + '?action=list&token=' + encodeURIComponent(sync.token), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.items || !j.items.length) return;
        var known = {};
        readDesigns().forEach(function (d) { if (d.sid) known[d.sid] = true; });
        var extra = j.items.filter(function (it) { return !known[it.id]; });
        if (!extra.length) return;
        var remoteHtml = extra.map(function (it) { return savedCard(it, true); }).join('');
        var empty = grid.querySelector('.saved-empty');
        if (empty) empty.remove();
        grid.insertAdjacentHTML('beforeend', remoteHtml);
      })
      .catch(function () { /* sin servidor */ });
  }

  function mergeState(obj) {
    var base = D.clone(D.defaultConfig);
    var s = Object.assign(base, obj);
    s.colors = Object.assign({}, D.defaultConfig.colors, obj.colors || {});
    s.extras = Object.assign({}, D.defaultConfig.extras, obj.extras || {});
    s.quantity = Math.max(1, Math.min(999, parseInt(obj.quantity, 10) || 1));
    s.logo = obj.logo || null;
    return s;
  }

  function downloadImage() {
    var img = window.KM.screenshot();
    var a = document.createElement('a');
    a.href = img;
    a.download = 'kovanni-' + state.silhouette + '-' + Date.now() + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Imagen del diseño descargada');
  }

  function stopSurprise(silent) {
    if (!surpriseTimer) return;
    clearInterval(surpriseTimer);
    surpriseTimer = null;
    var b = $('#btn-surprise');
    if (b) {
      b.classList.remove('is-on');
      b.setAttribute('aria-pressed', 'false');
      b.title = 'Diseño sorpresa cada ' + intervalLabel(prefs.surprise);
    }
    syncSettingsUI();
    if (!silent) toast('Modo sorpresa desactivado');
  }

  function startSurprise() {
    var b = $('#btn-surprise');
    if (b) {
      b.classList.add('is-on');
      b.setAttribute('aria-pressed', 'true');
      b.title = 'Modo sorpresa activo · toca para detenerlo';
    }
    randomDesign(true);
    surpriseTimer = setInterval(function () { randomDesign(); }, prefs.surprise * 1000);
    syncSettingsUI();
    toast('Modo sorpresa: un diseño nuevo cada ' + intervalLabel(prefs.surprise));
  }

  function restartSurpriseTimer() {
    if (!surpriseTimer) return;
    clearInterval(surpriseTimer);
    surpriseTimer = setInterval(function () { randomDesign(); }, prefs.surprise * 1000);
  }

  function syncSettingsUI() {
    if ($('#spin-range')) {
      $('#spin-range').value = prefs.spin;
      $('#spin-value').textContent = prefs.spin + '°/s';
    }
    if ($('#surprise-every')) {
      $('#surprise-every').value = String(prefs.surprise);
      $('#surprise-value').textContent = intervalLabel(prefs.surprise);
    }
    var rotating = !!(window.KM && window.KM.autoRotate);
    if ($('#sw-rotate')) $('#sw-rotate').setAttribute('aria-checked', rotating ? 'true' : 'false');
    $('#btn-rotate').classList.toggle('is-on', rotating);
    if ($('#sw-surprise')) $('#sw-surprise').setAttribute('aria-checked', surpriseTimer ? 'true' : 'false');
    if ($('#btn-surprise')) {
      $('#btn-surprise').classList.toggle('is-on', !!surpriseTimer);
      if (!surpriseTimer) $('#btn-surprise').title = 'Diseño sorpresa cada ' + intervalLabel(prefs.surprise);
    }
  }

  function toggleSettings(force) {
    var el = $('#stage-settings');
    if (!el) return;
    var open = (typeof force === 'boolean') ? force : el.hidden;
    el.hidden = !open;
    $('#btn-settings').setAttribute('aria-expanded', String(open));
    $('#btn-settings').classList.toggle('is-on', open);
    if (open) syncSettingsUI();
  }

  function toggleSurprise() {
    if (surpriseTimer) stopSurprise();
    else startSurprise();
  }

  function randomDesign(quiet) {
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    var flat = D.palette.reduce(function (acc, f) { return acc.concat(f.colors); }, []);
    state.silhouette = pick(D.silhouettes).id;
    state.fabric = pick(D.fabrics).id;
    state.technique = pick(['bordado3d', 'bordado3d', 'bordado', 'pvc', 'dtf']);
    state.emblem = pick(D.emblems.filter(function (e) { return e.id !== 'ninguno'; })).id;
    var base = pick(flat).hex;
    var accent = Math.random() > 0.45 ? pick(flat).hex : '#C9A227';
    state.colors = {
      crown: base,
      front: Math.random() > 0.55 ? accent : base,
      visor: Math.random() > 0.5 ? accent : base,
      under: Math.random() > 0.5 ? accent : '#C9A227',
      details: '#C9A227',
      strap: base
    };
    state.thread = isLight(base) ? '#0B0B0C' : (Math.random() > 0.6 ? '#F3EFE6' : '#C9A227');
    state.text = '';
    refresh();
    // Se conserva el giro actual de la gorra y la cámara del usuario
    if (!quiet) toast('Diseño sorpresa generado');
  }

  function resetAll() {
    state = D.clone(D.defaultConfig);
    customLogo = null;
    state.logo = null;
    window.KM.setLogo(null);
    $('#upload-name').textContent = 'PNG con fondo transparente o JPG';
    refresh();
    window.KM.setView('front');
    toast('Diseño reiniciado');
  }

  /* ======================================================================
     Pestañas
     ====================================================================== */
  function initTabs() {
    $$('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('.tab').forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        $$('.panel-view').forEach(function (v) {
          v.hidden = v.id !== 'view-' + tab.dataset.tab;
        });
        $('.panel-body').scrollTop = 0;
      });
    });
  }

  /* ======================================================================
     Eventos
     ====================================================================== */
  function initEvents() {
    // Vistas de cámara
    $$('#view-switch button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#view-switch button').forEach(function (x) { x.classList.toggle('is-active', x === b); });
        window.KM.setView(b.dataset.view);
      });
    });

    $('#btn-rotate').addEventListener('click', function () {
      window.KM.toggleAutoRotate();
      syncSettingsUI();
    });

    /* --- Ajustes de vista previa --- */
    $('#btn-settings').addEventListener('click', function () { toggleSettings(); });
    $('#btn-close-settings').addEventListener('click', function () { toggleSettings(false); });

    $('#sw-rotate').addEventListener('click', function () {
      window.KM.toggleAutoRotate();
      syncSettingsUI();
    });

    $('#spin-range').addEventListener('input', function (e) {
      prefs.spin = Number(e.target.value);
      window.KM.setSpinSpeed(prefs.spin);
      savePrefs();
      syncSettingsUI();
    });

    $('#sw-surprise').addEventListener('click', function () { toggleSurprise(); });

    $('#surprise-every').addEventListener('change', function (e) {
      prefs.surprise = Number(e.target.value);
      savePrefs();
      restartSurpriseTimer();
      syncSettingsUI();
      var b = $('#btn-surprise');
      if (b) b.title = surpriseTimer ? 'Modo sorpresa activo · toca para detenerlo' : 'Diseño sorpresa cada ' + intervalLabel(prefs.surprise);
      if (surpriseTimer) toast('Ahora un diseño nuevo cada ' + intervalLabel(prefs.surprise));
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') toggleSettings(false);
    });

    $('#btn-shot').addEventListener('click', downloadImage);

    // Color libre
    $('#custom-color').addEventListener('input', function (e) {
      applyColor(e.target.value);
    });
    $('#hex-input').addEventListener('input', function (e) {
      var v = e.target.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(v)) {
        e.target.classList.remove('is-error');
        applyColor(v.charAt(0) === '#' ? v : '#' + v);
      }
    });
    $('#hex-input').addEventListener('blur', function (e) {
      var v = e.target.value.trim();
      if (!/^#?[0-9a-fA-F]{6}$/.test(v)) {
        e.target.classList.add('is-error');
        e.target.value = hexNice(state.colors[activeZone]);
      } else {
        e.target.classList.remove('is-error');
      }
    });
    $('#hex-input').addEventListener('paste', function (e) {
      var txt = (e.clipboardData || window.clipboardData).getData('text') || '';
      var m = txt.match(/#?[0-9a-fA-F]{6}/);
      if (m) {
        e.preventDefault();
        var hex = (m[0].charAt(0) === '#' ? '' : '#') + m[0].replace('#', '');
        e.target.value = hex.toUpperCase();
        e.target.classList.remove('is-error');
        applyColor(hex);
      }
    });
    $('#btn-copy-color').addEventListener('click', function () {
      var hex = hexNice(state.colors[activeZone]);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(hex).then(function () { toast('Color ' + hex + ' copiado'); });
      } else {
        prompt('Copia el color:', hex);
      }
    });
    $('#btn-random-color').addEventListener('click', function () {
      var flat = D.palette.reduce(function (acc, f) { return acc.concat(f.colors); }, []);
      applyColor(flat[Math.floor(Math.random() * flat.length)].hex);
    });

    // Texto
    $('#inp-text').addEventListener('input', function (e) {
      state.text = e.target.value.slice(0, 18);
      if (e.target.value.length > 18) e.target.value = state.text;
      refresh();
    });
    $$('#placement-group .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.placement = b.dataset.placement;
        refresh();
      });
    });
    $('#range-scale').addEventListener('input', function (e) {
      state.textScale = parseInt(e.target.value, 10) / 100;
      refresh();
    });
    $('#range-emblem').addEventListener('input', function (e) {
      state.emblemScale = parseInt(e.target.value, 10) / 100;
      refresh();
    });
    $('#range-y').addEventListener('input', function (e) {
      state.textY = parseInt(e.target.value, 10) / 100;
      refresh();
    });

    // Logo
    $('#logo-upload').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          // Se guarda una copia reducida para poder recuperarla al cargar diseños
          var max = 512;
          var sc = Math.min(1, max / Math.max(img.width, img.height));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * sc));
          cv.height = Math.max(1, Math.round(img.height * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          try { state.logo = cv.toDataURL('image/png'); } catch (err) { state.logo = null; }

          customLogo = img;
          state.emblem = 'custom';
          window.KM.setLogo(img);
          $('#upload-name').textContent = file.name.length > 24 ? file.name.slice(0, 22) + '…' : file.name;
          refresh();
          toast('Logotipo cargado: se aplica al frente');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    // Cantidad
    $('#qty-minus').addEventListener('click', function () {
      state.quantity = Math.max(1, state.quantity - 1);
      refresh();
    });
    $('#qty-plus').addEventListener('click', function () {
      state.quantity = Math.min(999, state.quantity + 1);
      refresh();
    });
    $('#qty-input').addEventListener('change', function (e) {
      state.quantity = Math.max(1, Math.min(999, parseInt(e.target.value, 10) || 1));
      refresh();
    });

    // Barra y acciones
    $('#btn-reset').addEventListener('click', resetAll);
    $('#btn-random').addEventListener('click', function () { randomDesign(); });
    $('#btn-surprise').addEventListener('click', toggleSurprise);

    // Cualquier cambio manual detiene el modo sorpresa para no pisar el diseño
    ['pointerdown', 'keydown'].forEach(function (ev) {
      $('.panel').addEventListener(ev, function () { stopSurprise(true); });
    });
    $('#btn-save').addEventListener('click', openSaved);
    $('#btn-share').addEventListener('click', shareLink);
    $('#btn-open-summary').addEventListener('click', openModal);
    $('#btn-summary-bottom').addEventListener('click', openModal);
    $('#btn-close-modal').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', function (e) {
      if (e.target === this) closeModal();
    });

    $('#saved-grid').addEventListener('click', function (e) {
      var load = e.target.closest ? e.target.closest('[data-load]') : null;
      if (load) {
        var key = load.dataset.load;
        if (key.indexOf('srv:') === 0) loadRemoteItem(key.slice(4));
        else loadSavedItem(key);
        return;
      }
      var over = e.target.closest ? e.target.closest('[data-over]') : null;
      if (over) {
        var k3 = over.dataset.over;
        if (k3.indexOf('srv:') === 0) loadRemoteItem(k3.slice(4));
        else overwriteSavedItem(k3);
        return;
      }
      var del = e.target.closest ? e.target.closest('[data-del]') : null;
      if (del) {
        var key2 = del.dataset.del;
        if (key2.indexOf('srv:') === 0) deleteRemoteItem(key2.slice(4));
        else deleteSavedItem(key2);
      }
    });

    $('#btn-close-saved').addEventListener('click', closeSaved);
    $('#btn-save-current').addEventListener('click', saveCurrentDesign);
    $('#saved-modal').addEventListener('click', function (e) {
      if (e.target === this) closeSaved();
    });
    $('#saved-name').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') saveCurrentDesign();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeModal(); closeSaved(); }
    });

    $('#btn-download').addEventListener('click', downloadImage);
    $('#btn-whatsapp').addEventListener('click', function () {
      window.open(whatsappUrl(), '_blank');
    });
    $('#btn-whatsapp-modal').addEventListener('click', function () {
      window.open(whatsappUrl(), '_blank');
    });
    $('#btn-copy').addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summaryText()).then(function () { toast('Resumen copiado al portapapeles'); });
      } else {
        prompt('Resumen del diseño:', summaryText());
      }
    });

    // Teclas de cámara
    document.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      var map = { 1: 'front', 2: 'angle', 3: 'side', 4: 'back', 5: 'top' };
      if (map[e.key]) {
        $$('#view-switch button').forEach(function (x) { x.classList.toggle('is-active', x.dataset.view === map[e.key]); });
        window.KM.setView(map[e.key]);
      }
    });
  }

  /* ======================================================================
     Modo captura (imágenes del catálogo)
     ====================================================================== */
  function initCapture(params) {
    var shotId = params.get('captura');
    captureMode = true;
    document.body.classList.add('capture');
    if (shotId !== 'propio') {
      var shot = null;
      D.shots.forEach(function (s) { if (s.id === shotId) shot = s; });
      if (shot) state = mergeState(D.clone(shot.cfg));
    }    var view = params.get('vista') || 'angle';
    refresh();
    window.KM.setView(view, true);
    window.KM.toggleAutoRotate(false);
    if (params.get('fondo') === 'limpio') {
      document.body.classList.add('capture-clean');
      window.KM.setStudio(false);
    }
    setTimeout(function () {
      document.documentElement.setAttribute('data-ready', '1');
      document.title = 'READY ' + shotId;
    }, 700);
  }

  function runSelfTest() {
    var errs = [];
    var probe = function (label, fn) {
      try { fn(); } catch (e) { errs.push(label + ': ' + e.message); }
    };
    var sigs = {};
    D.silhouettes.forEach(function (s) { probe('sil:' + s.id, function () { state.silhouette = s.id; refresh(); }); });
    D.emblems.forEach(function (e) {
      probe('emb:' + e.id, function () {
        state.emblem = e.id;
        refresh();
        var s = window.KM.artSignature ? window.KM.artSignature() : '';
        if (e.id !== 'ninguno' && s && sigs[s]) errs.push('sin cambio: ' + e.id + ' = ' + sigs[s]);
        if (s) sigs[s] = e.id;
      });
    });
    D.techniques.forEach(function (x) { probe('tec:' + x.id, function () { state.technique = x.id; refresh(); }); });
    D.fabrics.forEach(function (f) { probe('fab:' + f.id, function () { state.fabric = f.id; refresh(); }); });
    // Matriz de combinaciones extremas
    var base = D.clone(state);
    var extremes = function () {
      state.text = 'KOVANNI GORRAS MX';
      state.textScale = 2.2;
      state.emblemScale = 1.8;
      state.textY = 0.3;
      state.quantity = 999;
      state.extras = { lateral: true, trasero: true, bolsa: true, caja: true };
    };
    D.silhouettes.forEach(function (s) {
      D.techniques.forEach(function (tech) {
        probe('mx:' + s.id + '/' + tech.id, function () {
          state = mergeState(D.clone(base));
          state.silhouette = s.id;
          state.technique = tech.id;
          extremes();
          refresh();
          var st = window.KM.extrasState ? window.KM.extrasState() : null;
          if (!st || !st.bag || !st.box) errs.push('extras perdidos: ' + s.id + '/' + tech.id);
        });
      });
    });
    D.emblems.forEach(function (e) {
      probe('mx-emb:' + e.id, function () {
        state = mergeState(D.clone(base));
        state.emblem = e.id;
        state.technique = 'pvc';
        extremes();
        refresh();
      });
    });
    D.fabrics.forEach(function (f) {
      probe('mx-fab:' + f.id, function () {
        state = mergeState(D.clone(base));
        state.fabric = f.id;
        state.size = 'medida';
        refresh();
      });
    });
    probe('giro-persistente', function () {
      window.KM.toggleAutoRotate(false);
      window.KM.setRotation(1.234);
      state.silhouette = D.silhouettes[(D.silhouettes.indexOf(D.byId(D.silhouettes, state.silhouette)) + 1) % D.silhouettes.length].id;
      refresh();
      if (Math.abs(window.KM.debug().rotationY - 1.234) > 0.001) errs.push('el giro se reinicio al reconstruir');
      state.silhouette = base.silhouette;
      refresh();
      window.KM.setRotation(0);
    });
    probe('giro', function () {
      window.KM.setSpinSpeed(75);
      window.KM.toggleAutoRotate(true);
      var d = window.KM.debug();
      if (d.spin !== 75 || !d.autoRotate) errs.push('giro no aplicado');
      window.KM.setSpinSpeed(500);
      if (window.KM.debug().spin !== 180) errs.push('giro sin limite');
      window.KM.setSpinSpeed(0);
      if (window.KM.debug().spin !== 0) errs.push('giro cero');
      window.KM.toggleAutoRotate(false);
      window.KM.setSpinSpeed(20);
    });
    probe('reset', function () { state = mergeState(D.clone(base)); refresh(); });
    probe('random', randomDesign);
    document.documentElement.setAttribute('data-selftest', errs.length ? errs.join(' | ') : 'OK');
  }

  /* ======================================================================
     Arranque
     ====================================================================== */
  function boot() {
    var params = new URLSearchParams(location.search);

    $('#year') && ($('#year').textContent = new Date().getFullYear());

    renderSilhouettes();
    renderFabrics();
    renderZones();
    renderPalette();
    renderCombos();
    renderTechniques();
    renderEmblems();
    renderFonts();
    renderThreads();
    renderExtras();
    renderSizes();
    initTabs();
    loadPrefs();

    // Parámetros de vista previa
    var giroParam = parseInt(params.get('giro'), 10);
    var girar = false;
    if (isFinite(giroParam)) {
      prefs.spin = Math.min(90, Math.max(5, giroParam));
      girar = giroParam > 0;
    }
    var surpresaParam = params.get('sorpresa');
    if (surpresaParam && surpresaParam !== '1') {
      var cada = parseInt(surpresaParam, 10);
      if (isFinite(cada)) prefs.surprise = Math.min(300, Math.max(15, cada));
    }

    initEvents();

    // Estado inicial: enlace > diseño guardado > predeterminado
    var hash = location.hash;
    if (hash.indexOf('#d=') === 0) {
      var decoded = decodeState(hash.slice(3));
      if (decoded) state = mergeState(decoded);
    } else if (!params.get('captura')) {
      migrateLegacyDesign();
      var last = readDesigns()[0];
      if (last) {
        state = mergeState(last.cfg);
        state.logo = last.logo || null;
      }
    }

    var disenoParam = params.get('diseno');
    if (disenoParam) {
      D.shots.forEach(function (s) {
        if (s.id === disenoParam) state = mergeState(D.clone(s.cfg));
      });
    }

    var _tech = params.get('tecnica');
    if (_tech && D.techniques.some(function (x) { return x.id === _tech; })) state.technique = _tech;
    var _em = params.get('emblema');
    if (_em && D.emblems.some(function (x) { return x.id === _em; })) state.emblem = _em;
    if (params.get('texto')) state.text = params.get('texto').slice(0, 18);
    if (params.get('hilo')) state.thread = params.get('hilo');

    if (params.get('bolsa')) state.extras.bolsa = params.get('bolsa') !== '0';
    if (params.get('caja')) state.extras.caja = params.get('caja') !== '0';

    var silParam = params.get('silueta');    if (silParam) {
      var ok = D.silhouettes.some(function (s) { return s.id === silParam; });
      if (ok) state.silhouette = silParam;
    }
    var colorParam = params.get('combo');
    if (colorParam) {
      D.combos.forEach(function (c) {
        if (c.id === colorParam) {
          state.colors = Object.assign({}, c.colors);
          state.thread = c.thread;
        }
      });
    }

    window.KM.init($('#canvas-holder'));
    window.KM.setSpinSpeed(prefs.spin);
    if (girar) window.KM.toggleAutoRotate(true);
    syncSettingsUI();

    if (params.get('captura')) {
      initCapture(params);
      return;
    }

    refresh();
    if (state.logo) {
      applyLogoData(state.logo, function () {
        $('#upload-name').textContent = 'Logotipo guardado';
        refresh();
      });
    }
    apiCheck();
    window.KM.setView('angle', true);
    setTimeout(function () { window.KM.resize(); }, 60);

    var tabParam = params.get('tab');
    if (tabParam) {
      var tabBtn = document.querySelector('.tab[data-tab="' + tabParam + '"]');
      if (tabBtn) tabBtn.click();
    }
    if (params.get('resumen')) {
      setTimeout(openModal, 500);
    }
    if (params.get('selftest')) {
      setTimeout(runSelfTest, 1800);
    }
    if (surpresaParam) {
      setTimeout(startSurprise, 900);
    }
    if (params.get('misd')) {
      setTimeout(openSaved, 600);
    }
    if (params.get('ajustes')) {
      setTimeout(function () { toggleSettings(true); }, 400);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
