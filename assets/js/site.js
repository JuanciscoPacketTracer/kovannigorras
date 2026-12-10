/* ==========================================================================
   KOVANNI GORRAS — Interacciones del sitio
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Datos de marca compartidos ---------- */
  var brand = (window.KOVANNI && window.KOVANNI.brand) || null;
  if (brand) {
    $$('a[href^="https://wa.me/"]').forEach(function (a) {
      a.href = 'https://wa.me/' + brand.whatsapp;
    });
    $$('a[href^="mailto:"]').forEach(function (a) {
      a.href = 'mailto:' + brand.email;
      if (a.textContent.indexOf('@') > -1 && a.children.length === 0) a.textContent = brand.email;
    });
    $$('a[href*="instagram.com"]').forEach(function (a) {
      a.href = brand.instagramUrl;
      var label = a.querySelector('span > span');
      if (label) label.textContent = brand.instagram;
    });
    $$('[data-whatsapp-label]').forEach(function (el) {
      el.textContent = brand.whatsappLabel;
    });
  }

  /* ---------- Header fijo ---------- */
  var header = $('#site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  var burger = $('#burger');
  var menu = $('#mobile-menu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      menu.classList.toggle('is-open', !open);
    });
    $$('a', menu).forEach(function (a) {
      a.addEventListener('click', function () {
        burger.setAttribute('aria-expanded', 'false');
        menu.classList.remove('is-open');
      });
    });
  }

  /* ---------- Revelado al hacer scroll ---------- */
  var reveals = $$('.reveal');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var noAnim = reduceMotion || /(?:\?|&)estatico=1/.test(location.search);
  if (noAnim) {
    document.documentElement.classList.add('no-anim');
  }
  if (!noAnim && 'IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

    reveals.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94 && rect.bottom > 0) {
        el.classList.add('is-in');
      } else {
        io.observe(el);
      }
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Enlace activo en la navegación ---------- */
  var links = $$('.nav a');
  var sections = links.map(function (a) {
    var id = a.getAttribute('href');
    return { link: a, el: id && id.charAt(0) === '#' ? document.getElementById(id.slice(1)) : null };
  }).filter(function (s) { return s.el; });

  if ('IntersectionObserver' in window && sections.length) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sections.forEach(function (s) { s.link.classList.toggle('is-active', s.el === entry.target); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { navIO.observe(s.el); });
  }

  /* ---------- Año del pie ---------- */
  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Formulario de contacto → WhatsApp ---------- */
  var form = $('#contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#f-name').value.trim();
      var qty = $('#f-qty').value || '1';
      var type = $('#f-type').value;
      var msg = $('#f-msg').value.trim();

      if (!name) {
        $('#f-name').focus();
        $('#f-name').style.borderColor = '#9E1B1B';
        return;
      }
      $('#f-name').style.borderColor = '';

      var lines = [
        'Hola Kovanni Gorras, quiero cotizar.',
        'Nombre: ' + name,
        'Tipo de pedido: ' + type,
        'Cantidad: ' + qty,
        msg ? 'Detalles: ' + msg : '',
        '',
        'Enviado desde kovannigorras.mx'
      ].filter(Boolean);

      var phone = (brand && brand.whatsapp) || '526731234567';
      window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\n')), '_blank');
    });
  }
})();
