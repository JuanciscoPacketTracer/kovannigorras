/* ==========================================================================
   KOVANNI GORRAS — Datos del catálogo y motor de precios
   Edita este archivo para cambiar modelos, colores, precios y contacto.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------------- Datos de la marca ---------------- */
  var brand = {
    name: 'Kovanni Gorras',
    claim: 'Tu gorra, a tu gusto. Desde una sola pieza.',
    city: 'Guamúchil, Sinaloa',
    email: 'hola@kovannigorras.mx',
    instagram: '@kovannigorras',
    instagramUrl: 'https://instagram.com/kovannigorras',
    whatsapp: '526731234567',            // ← Cambia por el número real (52 + 10 dígitos)
    whatsappLabel: '+52 673 123 4567',   // ← Texto visible del mismo número
    hours: 'Lunes a sábado · 9:00 a 19:00 h',
    delivery: '2 días a 2 semanas según diseño y cantidad'
  };

  /* ---------------- Siluetas ---------------- */
  var silhouettes = [
    {
      id: 'snapback', name: 'Snapback Clásica', price: 349,
      tagline: 'La más vendida',
      desc: 'Corona alta estructurada, visera plana y broche ajustable.',
      params: { radius: 1.22, height: 1.18, depth: 1.07, visorAngle: 0.96, visorLength: 0.86, visorCurve: 0.22, visorDrop: 0.07, visorTilt: 0.01, visorThick: 0.050, meshBack: false, arch: true, button: 1 },
      icon: '<path d="M10 38c0-15 30-15 30 0h14c2 0 2 4-1 4H10z"/><path d="M26 23v-2"/><circle cx="26" cy="19" r="2"/>'
    },
    {
      id: 'dadhat', name: 'Dad Hat Curva', price: 329,
      tagline: 'Relajada',
      desc: 'Perfil bajo y suave, con visera pre-curvada y caída natural.',
      params: { radius: 1.24, height: 1.04, depth: 1.05, visorAngle: 0.94, visorLength: 0.80, visorCurve: 0.38, visorDrop: 0.17, visorTilt: -0.03, visorThick: 0.045, meshBack: false, arch: false, button: 1 },
      icon: '<path d="M11 38c0-13 27-13 27 0q11 1 18 8-9-3-18-4H11z"/><circle cx="25" cy="22" r="2"/>'
    },
    {
      id: 'trucker', name: 'Trucker Malla', price: 339,
      tagline: 'Transpirable',
      desc: 'Frente rígido y paneles traseros de malla, ideal para bordado 3D.',
      params: { radius: 1.24, height: 1.14, depth: 1.06, visorAngle: 0.96, visorLength: 0.82, visorCurve: 0.30, visorDrop: 0.11, visorTilt: 0.00, visorThick: 0.050, meshBack: true, arch: true, button: 1 },
      icon: '<path d="M11 38c0-15 28-15 28 0q10 2 16 7-8-3-16-3H11z"/><path d="M24 23v12M17 27h10M15 32h11M20 23v12" opacity=".65"/>'
    },
    {
      id: 'runner', name: 'Runner 5 Paneles', price: 319,
      tagline: 'Ligera',
      desc: 'Perfil compacto y visera corta; la opción más ligera del catálogo.',
      params: { radius: 1.18, height: 0.99, depth: 1.08, visorAngle: 0.98, visorLength: 0.78, visorCurve: 0.16, visorDrop: 0.06, visorTilt: 0.02, visorThick: 0.042, meshBack: false, arch: false, button: 0.9 },
      icon: '<path d="M12 37c0-14 26-14 26 0h18c1 0 1 4-2 4H12z"/><path d="M18 37c0-8 6-11 10-11"/>'
    },
    {
      id: 'vintage', name: 'Vintage Lavado', price: 359,
      tagline: 'Edición especial',
      desc: 'Acabado envejecido, corona media y visera muy curva.',
      params: { radius: 1.24, height: 1.10, depth: 1.06, visorAngle: 0.94, visorLength: 0.81, visorCurve: 0.40, visorDrop: 0.19, visorTilt: -0.04, visorThick: 0.046, meshBack: false, arch: true, button: 1 },
      icon: '<path d="M12 37c0-14 27-14 27 0q10 1 17 8-9-3-17-4H12z"/><circle cx="26" cy="20" r="2"/><path d="M14 32c4 2 20 2 24 0" opacity=".6"/>'
    }
  ];

  /* ---------------- Tejidos ---------------- */
  var fabrics = [
    { id: 'gabardina', name: 'Gabardina de algodón', desc: 'Mate, suave y resistente. La base clásica.', price: 0, roughness: 0.86, metalness: 0.02, bump: 0.010 },
    { id: 'sarga', name: 'Sarga satinada', desc: 'Brillo discreto, tacto premium.', price: 25, roughness: 0.42, metalness: 0.20, bump: 0.006 },
    { id: 'lona', name: 'Lona pesada', desc: 'Estructura firme, look workwear.', price: 35, roughness: 0.95, metalness: 0.0, bump: 0.016 },
    { id: 'pana', name: 'Pana acanalada', desc: 'Textura aterciopelada, muy temporada.', price: 45, roughness: 0.88, metalness: 0.04, bump: 0.022 },
    { id: 'mezclilla', name: 'Mezclilla', desc: 'Denim con caída y costuras visibles.', price: 40, roughness: 0.80, metalness: 0.05, bump: 0.018 },
    { id: 'tecnica', name: 'Malla técnica', desc: 'Ultraligera y transpirable.', price: 30, roughness: 0.55, metalness: 0.12, bump: 0.012 }
  ];

  /* ---------------- Paleta ---------------- */
  var palette = [
    {
      name: 'Negros y grises', colors: [
        { name: 'Negro tinta', hex: '#0B0B0C' },
        { name: 'Negro carbón', hex: '#1C1C1E' },
        { name: 'Grafito', hex: '#34343A' },
        { name: 'Gris humo', hex: '#5A5A62' },
        { name: 'Platinado', hex: '#9EA0A6' },
        { name: 'Blanco puro', hex: '#FFFFFF' },
        { name: 'Blanco hueso', hex: '#F3EFE6' },
        { name: 'Arena', hex: '#D9CBB4' },
        { name: 'Crema', hex: '#F5EFE2' }
      ]
    },
    {
      name: 'Tierra', colors: [
        { name: 'Camel', hex: '#B08A5A' },
        { name: 'Moca', hex: '#7A5641' },
        { name: 'Café cuero', hex: '#4B342A' },
        { name: 'Terracota', hex: '#A9553A' },
        { name: 'Mostaza', hex: '#C08A2E' },
        { name: 'Oliva', hex: '#6B6B3A' },
        { name: 'Salvia', hex: '#9AA68C' },
        { name: 'Beige', hex: '#E7DCC8' },
        { name: 'Bronce', hex: '#8C6239' }
      ]
    },
    {
      name: 'Azules', colors: [
        { name: 'Marino', hex: '#14213D' },
        { name: 'Cobalto', hex: '#2446A8' },
        { name: 'Denim', hex: '#3E5C8A' },
        { name: 'Cielo', hex: '#9BC1DC' },
        { name: 'Petróleo', hex: '#17424A' },
        { name: 'Índigo', hex: '#2A2A6B' },
        { name: 'Celeste', hex: '#BFD8E8' },
        { name: 'Turquesa', hex: '#2C8C8C' },
        { name: 'Acero', hex: '#6C7E93' }
      ]
    },
    {
      name: 'Verdes', colors: [
        { name: 'Bosque', hex: '#1E3A2F' },
        { name: 'Esmeralda', hex: '#15564A' },
        { name: 'Militar', hex: '#4A523A' },
        { name: 'Menta', hex: '#A8D5C2' },
        { name: 'Lima', hex: '#A9C23F' },
        { name: 'Musgo', hex: '#7C7F3C' },
        { name: 'Pino', hex: '#29513F' },
        { name: 'Verde seco', hex: '#8D9A72' },
        { name: 'Jade', hex: '#3E7D6B' }
      ]
    },
    {
      name: 'Rojos y rosas', colors: [
        { name: 'Carmesí', hex: '#9E1B1B' },
        { name: 'Rojo óxido', hex: '#7E2E20' },
        { name: 'Vino', hex: '#4A1526' },
        { name: 'Rosa palo', hex: '#D8A0A6' },
        { name: 'Fucsia', hex: '#B02A6A' },
        { name: 'Coral', hex: '#E07A5F' },
        { name: 'Guinda', hex: '#5E1F32' },
        { name: 'Durazno', hex: '#EFC2A6' },
        { name: 'Rosa', hex: '#EBC7C7' }
      ]
    },
    {
      name: 'Morados y dorados', colors: [
        { name: 'Berenjena', hex: '#3B2144' },
        { name: 'Uva', hex: '#6B2E6B' },
        { name: 'Lavanda', hex: '#B9A8D8' },
        { name: 'Oro Kovanni', hex: '#C9A227' },
        { name: 'Oro viejo', hex: '#A9841D' },
        { name: 'Champán', hex: '#E2C88C' },
        { name: 'Cobre', hex: '#B06A3B' },
        { name: 'Amarillo', hex: '#E3B93C' },
        { name: 'Plata', hex: '#CFCFD3' }
      ]
    }
  ];

  /* ---------------- Zonas de color ---------------- */
  var zones = [
    { id: 'crown', name: 'Corona' },
    { id: 'front', name: 'Paneles frontales' },
    { id: 'visor', name: 'Visera' },
    { id: 'under', name: 'Bajo visera' },
    { id: 'details', name: 'Botón y ojales' },
    { id: 'strap', name: 'Broche trasero' }
  ];

  /* ---------------- Combinaciones ---------------- */
  var combos = [
    {
      id: 'black-gold', name: 'Royal Black & Gold',
      colors: { crown: '#0B0B0C', front: '#0B0B0C', visor: '#0B0B0C', under: '#C9A227', details: '#C9A227', strap: '#0B0B0C' },
      thread: '#C9A227'
    },
    {
      id: 'ivory', name: 'Ivory Luxury',
      colors: { crown: '#F3EFE6', front: '#F3EFE6', visor: '#0B0B0C', under: '#C9A227', details: '#C9A227', strap: '#F3EFE6' },
      thread: '#C9A227'
    },
    {
      id: 'sinaloa', name: 'Sinaloa Sunset',
      colors: { crown: '#7E2E20', front: '#B08A5A', visor: '#4B342A', under: '#C9A227', details: '#C9A227', strap: '#4B342A' },
      thread: '#F5EFE2'
    },
    {
      id: 'navy', name: 'Navy & Oro',
      colors: { crown: '#14213D', front: '#14213D', visor: '#0B0B0C', under: '#C9A227', details: '#C9A227', strap: '#14213D' },
      thread: '#E2C88C'
    },
    {
      id: 'olive', name: 'Crema & Oliva',
      colors: { crown: '#E7DCC8', front: '#6B6B3A', visor: '#6B6B3A', under: '#E7DCC8', details: '#C9A227', strap: '#6B6B3A' },
      thread: '#0B0B0C'
    },
    {
      id: 'mono', name: 'Monocromo',
      colors: { crown: '#1C1C1E', front: '#34343A', visor: '#1C1C1E', under: '#5A5A62', details: '#9EA0A6', strap: '#1C1C1E' },
      thread: '#FFFFFF'
    }
  ];

  /* ---------------- Técnicas de aplicación ---------------- */
  var techniques = [
    { id: 'bordado3d', name: 'Bordado 3D', desc: 'Relieve máximo, hilo grueso. El favorito.', price: 65, style: 'emboss' },
    { id: 'bordado', name: 'Bordado plano', desc: 'Limpio y clásico, ideal para detalles finos.', price: 35, style: 'flat' },
    { id: 'pvc', name: 'Parche PVC', desc: 'Caucho moldeado, resistente al agua.', price: 85, style: 'pvc' },
    { id: 'dtf', name: 'Estampado DTF', desc: 'Color ilimitado, perfecto para fotos o degradados.', price: 45, style: 'print' },
    { id: 'liso', name: 'Sin aplicación', desc: 'Gorra lisa, solo color y tejido.', price: 0, style: 'none' }
  ];

  /* ---------------- Emblemas ---------------- */
  var emblems = [
    { id: 'monograma', name: 'Monograma KG', desc: 'Iniciales geométricas de la marca.', price: 0, icon: '<text x="32" y="42" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="700" font-size="30" fill="currentColor">KG</text>' },
    { id: 'corona', name: 'Corona Kovanni', desc: 'Emblema circular con corona de ramas.', price: 15, icon: '<circle cx="32" cy="32" r="22" stroke="currentColor" stroke-width="2.5" stroke-dasharray="9 4" fill="none"/><path d="M20 38c0-9 24-9 24 0h6H20z" fill="currentColor"/>' },
    { id: 'firma', name: 'Firma cursiva', desc: 'El nombre de la casa en script.', price: 10, icon: '<text x="32" y="40" text-anchor="middle" font-family="Great Vibes,cursive" font-size="26" fill="currentColor">Kovanni</text>' },
    { id: 'estrella', name: 'Estrella Sinaloa', desc: 'Destello de cuatro puntas.', price: 12, icon: '<path d="M32 12l4 16 16 4-16 4-4 16-4-16-16-4 16-4z" fill="currentColor"/>' },
    { id: 'ninguno', name: 'Sin emblema', desc: 'Solo texto o gorra limpia.', price: 0, icon: '<path d="M20 20l24 24M44 20L20 44" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' }
  ];

  /* ---------------- Tipografías ---------------- */
  var fonts = [
    { id: 'oswald', name: 'Urbana (Oswald)', css: '600 __PX__px "Oswald", sans-serif', upper: true, sample: 'KOVANNI' },
    { id: 'bebas', name: 'Condensada (Bebas)', css: '__PX__px "Bebas Neue", "Oswald", sans-serif', upper: true, sample: 'KOVANNI' },
    { id: 'inter', name: 'Minimal (Inter)', css: '800 __PX__px "Inter", sans-serif', upper: true, sample: 'KOVANNI' },
    { id: 'playfair', name: 'Serif (Playfair)', css: '700 __PX__px "Playfair Display", serif', upper: false, sample: 'Kovanni' },
    { id: 'script', name: 'Cursiva (Great Vibes)', css: '__PX__px "Great Vibes", cursive', upper: false, sample: 'Kovanni' }
  ];

  /* ---------------- Hilos ---------------- */
  var threads = ['#C9A227', '#E2C88C', '#F3EFE6', '#FFFFFF', '#0B0B0C', '#9E1B1B', '#14213D', '#6B6B3A', '#A9553A', '#B9A8D8'];

  /* ---------------- Extras ---------------- */
  var extras = [
    { id: 'lateral', name: 'Parche lateral bordado', desc: 'Emblema pequeño en el costado derecho.', price: 35 },
    { id: 'trasero', name: 'Nombre en la parte trasera', desc: 'Tu nombre o apodo sobre el broche.', price: 45 },
    { id: 'bolsa', name: 'Bolsa de tela Kovanni', desc: 'Para guardar y transportar tu gorra.', price: 25 },
    { id: 'caja', name: 'Caja regalo', desc: 'Empaque rígido negro con sello dorado.', price: 35 }
  ];

  /* ---------------- Tallas ---------------- */
  var sizes = [
    { id: 'ajustable', name: 'Ajustable', desc: 'Unisex, broche de presión.', price: 0 },
    { id: 'sm', name: 'Chica / Mediana', desc: '54 – 56 cm.', price: 0 },
    { id: 'lxl', name: 'Grande / XG', desc: '58 – 61 cm.', price: 0 },
    { id: 'medida', name: 'A la medida', desc: 'Tomamos tus medidas exactas.', price: 40 }
  ];

  /* ---------------- Descuentos por volumen ---------------- */
  var tiers = [
    { min: 1, max: 5, label: '1 a 5 piezas', discount: 0 },
    { min: 6, max: 11, label: '6 a 11 piezas', discount: 0.10 },
    { min: 12, max: 35, label: '12 a 35 piezas', discount: 0.18 },
    { min: 36, max: Infinity, label: '36 piezas o más', discount: 0.25 }
  ];

  /* ---------------- Utilerías ---------------- */
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  function tierFor(qty) {
    for (var i = tiers.length - 1; i >= 0; i--) {
      if (qty >= tiers[i].min) return tiers[i];
    }
    return tiers[0];
  }

  var DEFAULT = {
    silhouette: 'snapback',
    fabric: 'gabardina',
    colors: { crown: '#0B0B0C', front: '#0B0B0C', visor: '#0B0B0C', under: '#C9A227', details: '#C9A227', strap: '#0B0B0C' },
    technique: 'bordado3d',
    emblem: 'monograma',
    text: '',
    font: 'oswald',
    thread: '#C9A227',
    textScale: 1,
    textY: 0,
    placement: 'centro',
    extras: { lateral: false, trasero: false, bolsa: false, caja: false },
    size: 'ajustable',
    quantity: 1
  };

  function cloneConfig(c) {
    return {
      silhouette: c.silhouette,
      fabric: c.fabric,
      colors: Object.assign({}, c.colors),
      technique: c.technique,
      emblem: c.emblem,
      text: c.text,
      font: c.font,
      thread: c.thread,
      textScale: c.textScale,
      textY: c.textY,
      placement: c.placement,
      extras: Object.assign({}, c.extras),
      size: c.size,
      quantity: c.quantity
    };
  }

  /* ---------------- Motor de precios ---------------- */
  function quote(cfg) {
    var sil = byId(silhouettes, cfg.silhouette);
    var fab = byId(fabrics, cfg.fabric);
    var tech = byId(techniques, cfg.technique);
    var size = byId(sizes, cfg.size);
    var lines = [];
    var unit = 0;

    lines.push({ label: 'Gorra ' + sil.name, value: sil.price });
    unit += sil.price;

    if (fab.price > 0) { lines.push({ label: 'Tejido ' + fab.name, value: fab.price }); unit += fab.price; }
    if (tech.price > 0) { lines.push({ label: tech.name, value: tech.price }); unit += tech.price; }

    var emblemCost = (cfg.emblem === 'ninguno' || tech.style === 'none') ? 0 : byId(emblems, cfg.emblem).price;
    if (emblemCost > 0) { lines.push({ label: 'Emblema ' + byId(emblems, cfg.emblem).name, value: emblemCost }); unit += emblemCost; }

    if (size.price > 0) { lines.push({ label: 'Talla ' + size.name, value: size.price }); unit += size.price; }

    extras.forEach(function (ex) {
      if (cfg.extras[ex.id]) { lines.push({ label: ex.name, value: ex.price }); unit += ex.price; }
    });

    var qty = Math.max(1, Math.min(999, parseInt(cfg.quantity, 10) || 1));
    var tier = tierFor(qty);
    var subtotal = unit * qty;
    var discountAmount = Math.round(subtotal * tier.discount);
    var total = subtotal - discountAmount;

    return {
      unit: unit,
      qty: qty,
      subtotal: subtotal,
      tier: tier,
      discountPct: Math.round(tier.discount * 100),
      discountAmount: discountAmount,
      total: total,
      lines: lines
    };
  }

  /* ---------------- Presets para el catálogo / fotos ---------------- */
  var shots = [
    {
      id: 'shot-snapback', label: 'Snapback',
      cfg: {
        silhouette: 'snapback', fabric: 'gabardina',
        colors: { crown: '#0B0B0C', front: '#0B0B0C', visor: '#0B0B0C', under: '#C9A227', details: '#C9A227', strap: '#0B0B0C' },
        technique: 'bordado3d', emblem: 'monograma', text: '', font: 'oswald', thread: '#C9A227',
        textScale: 1, textY: 0, placement: 'centro',
        extras: { lateral: false, trasero: false, bolsa: false, caja: false }, size: 'ajustable', quantity: 1
      }
    },
    {
      id: 'shot-ivory', label: 'Ivory',
      cfg: {
        silhouette: 'dadhat', fabric: 'sarga',
        colors: { crown: '#F3EFE6', front: '#F3EFE6', visor: '#0B0B0C', under: '#C9A227', details: '#C9A227', strap: '#F3EFE6' },
        technique: 'bordado3d', emblem: 'firma', text: '', font: 'script', thread: '#C9A227',
        textScale: 1, textY: 0, placement: 'centro',
        extras: { lateral: false, trasero: false, bolsa: false, caja: false }, size: 'ajustable', quantity: 1
      }
    },
    {
      id: 'shot-navy', label: 'Navy',
      cfg: {
        silhouette: 'trucker', fabric: 'tecnica',
        colors: { crown: '#14213D', front: '#14213D', visor: '#0B0B0C', under: '#C9A227', details: '#C9A227', strap: '#14213D' },
        technique: 'bordado3d', emblem: 'estrella', text: 'SINALOA', font: 'bebas', thread: '#E2C88C',
        textScale: 0.85, textY: 0.15, placement: 'centro',
        extras: { lateral: false, trasero: false, bolsa: false, caja: false }, size: 'ajustable', quantity: 1
      }
    },
    {
      id: 'shot-olive', label: 'Oliva',
      cfg: {
        silhouette: 'runner', fabric: 'lona',
        colors: { crown: '#E7DCC8', front: '#6B6B3A', visor: '#6B6B3A', under: '#E7DCC8', details: '#C9A227', strap: '#6B6B3A' },
        technique: 'pvc', emblem: 'corona', text: '', font: 'oswald', thread: '#0B0B0C',
        textScale: 1, textY: 0, placement: 'centro',
        extras: { lateral: true, trasero: false, bolsa: false, caja: false }, size: 'ajustable', quantity: 1
      }
    },
    {
      id: 'shot-terracota', label: 'Terracota',
      cfg: {
        silhouette: 'vintage', fabric: 'pana',
        colors: { crown: '#7E2E20', front: '#B08A5A', visor: '#4B342A', under: '#C9A227', details: '#C9A227', strap: '#4B342A' },
        technique: 'bordado3d', emblem: 'monograma', text: 'ALEX', font: 'playfair', thread: '#F5EFE2',
        textScale: 0.8, textY: 0.18, placement: 'centro',
        extras: { lateral: false, trasero: true, bolsa: false, caja: false }, size: 'ajustable', quantity: 1
      }
    }
  ];

  /* ---------------- Exportar ---------------- */
  global.KOVANNI = {
    brand: brand,
    silhouettes: silhouettes,
    fabrics: fabrics,
    palette: palette,
    zones: zones,
    combos: combos,
    techniques: techniques,
    emblems: emblems,
    fonts: fonts,
    threads: threads,
    extras: extras,
    sizes: sizes,
    tiers: tiers,
    shots: shots,
    defaultConfig: DEFAULT,
    quote: quote,
    byId: byId,
    tierFor: tierFor,
    clone: cloneConfig
  };
})(window);
