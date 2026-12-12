/* ==========================================================================
   KOVANNI GORRAS — Motor 3D del personalizador
   Construye una gorra paramétrica con Three.js y pinta el bordado/parche
   en lienzos 2D que se proyectan sobre la superficie de la corona.
   ========================================================================== */
(function (global) {
  'use strict';

  var THREE = global.THREE;
  var D = global.KOVANNI;

  var scene, camera, renderer, controls, root, holderEl;
  var raf = null;
  var autoRotate = false;
  var spinDegPerSec = 20;
  var spinAngle = 0;
  var lastFrameTime = 0;
  var cameraAnim = null;
  var userInteracting = false;
  var pendingReframe = false;
  var extrasGroup = null;
  var bagGroup = null;
  var boxGroup = null;
  var extrasVisible = false;
  var extraMats = { bagBody: null, bagString: null, bagLabel: null, boxBody: null, boxLid: null, boxRibbon: null, boxLabel: null };

  var cfg = null;
  var logoImage = null;
  var structuralKey = '';

  var zoneMats = { crown: [], front: [], visor: [], under: [], details: [], strap: [] };
  var extraObjects = { lateral: null, rear: null, strap: null, rim: null };
  var artMats = { front: null, side: null, rear: null };

  var texCache = {};
  var FRONT_AZ = 0;                 // el frente de la gorra está en +Z
  var SEGMENTS = 6;
  var SEG_ANGLE = Math.PI * 2 / SEGMENTS;

  /* ======================================================================
     Inicialización
     ====================================================================== */
  function init(holder) {
    holderEl = holder;
    var w = holder.clientWidth || 800;
    var h = holder.clientHeight || 600;

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
    camera.position.set(0.4, 1.5, 4.9);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.72;
    if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    holder.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 22;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.target.set(0, 0.16, 0.05);
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.7;
    controls.addEventListener('start', function () {
      userMoved = true;
      userInteracting = true;
    });
    controls.addEventListener('end', function () {
      userInteracting = false;
      if (pendingReframe) {
        pendingReframe = false;
        reframeNow();
      }
    });

    lights();
    floor();

    initCanvases();
    animate();

    global.addEventListener('resize', resize);
    if (global.ResizeObserver) {
      new ResizeObserver(resize).observe(holder);
    }
  }

  function lights() {
    scene.add(new THREE.AmbientLight(0xffffff, 0.24));
    scene.add(new THREE.HemisphereLight(0xf6f1e4, 0x080808, 0.18));

    var key = new THREE.DirectionalLight(0xfffdf6, 1.15);
    key.position.set(2.6, 5.2, 4.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 16;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0008;
    scene.add(key);

    var rim = new THREE.SpotLight(0xf2d98a, 0.85, 22, Math.PI / 4, 0.95, 1.6);
    rim.position.set(-4.2, 3.4, -3.6);
    scene.add(rim);

    var rim2 = new THREE.SpotLight(0xf2d98a, 0.35, 18, Math.PI / 3, 1, 1.8);
    rim2.position.set(3.8, 1.4, -3.2);
    scene.add(rim2);

    var fill = new THREE.DirectionalLight(0xd8e4ff, 0.28);
    fill.position.set(-4.4, 1.2, 3.6);
    scene.add(fill);
  }

  var studioGroup = null;

  function floor() {
    studioGroup = new THREE.Group();
    scene.add(studioGroup);
    var p = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.ShadowMaterial({ opacity: 0.5 })
    );
    p.rotation.x = -Math.PI / 2;
    p.position.y = -0.62;
    p.receiveShadow = true;
    studioGroup.add(p);


  }

  /* ======================================================================
     Texturas de tejido
     ====================================================================== */
  function fabricBump(kind) {
    var key = 'bump-' + kind;
    if (texCache[key]) return texCache[key];
    var c = document.createElement('canvas');
    c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#808080';
    x.fillRect(0, 0, 256, 256);

    if (kind === 'twill') {
      x.strokeStyle = '#9a9a9a';
      x.lineWidth = 3;
      for (var i = -256; i < 512; i += 10) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i + 256, 256);
        x.stroke();
      }
      x.strokeStyle = '#6a6a6a';
      x.lineWidth = 1.5;
      for (var j = -256; j < 512; j += 10) {
        x.beginPath();
        x.moveTo(j + 4, 0);
        x.lineTo(j + 260, 256);
        x.stroke();
      }
    } else if (kind === 'rib') {
      for (var k = 0; k < 256; k += 8) {
        var g = x.createLinearGradient(k, 0, k + 8, 0);
        g.addColorStop(0, '#5e5e5e');
        g.addColorStop(0.5, '#a2a2a2');
        g.addColorStop(1, '#5e5e5e');
        x.fillStyle = g;
        x.fillRect(k, 0, 8, 256);
      }
    } else if (kind === 'coarse') {
      for (var yy = 0; yy < 256; yy += 6) {
        for (var xx = 0; xx < 256; xx += 6) {
          var v = ((xx / 6 + yy / 6) % 2 === 0) ? 150 : 110;
          x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          x.fillRect(xx, yy, 4, 4);
        }
      }
    } else if (kind === 'denim') {
      x.fillStyle = '#707070';
      x.fillRect(0, 0, 256, 256);
      for (var d = 0; d < 256; d += 4) {
        x.strokeStyle = (d % 8 === 0) ? '#8e8e8e' : '#5c5c5c';
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(0, d);
        x.lineTo(256, d);
        x.stroke();
        x.beginPath();
        x.moveTo(d, 0);
        x.lineTo(d, 256);
        x.stroke();
      }
    } else {
      for (var q = 0; q < 256; q += 2) {
        for (var p2 = 0; p2 < 256; p2 += 2) {
          var s = ((q + p2) % 4 === 0) ? 148 : 112;
          x.fillStyle = 'rgb(' + s + ',' + s + ',' + s + ')';
          x.fillRect(q, p2, 2, 2);
        }
      }
    }

    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(kind === 'rib' ? 10 : 14, kind === 'rib' ? 4 : 14);
    texCache[key] = t;
    return t;
  }

  function meshAlpha() {
    if (texCache.mesh) return texCache.mesh;
    var S = 256;
    var c = document.createElement('canvas');
    c.width = c.height = S;
    var x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, S, S);
    x.fillStyle = '#000000';
    var step = 64;
    for (var yy = 0; yy < S + step; yy += step) {
      for (var xx = 0; xx < S + step; xx += step) {
        var ox = ((yy / step) % 2 === 0) ? 0 : step / 2;
        x.beginPath();
        x.arc(xx + ox, yy, 24, 0, Math.PI * 2);
        x.fill();
      }
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 4);
    texCache.mesh = t;
    return t;
  }

  /* ======================================================================
     Deformación compartida del domo
     ====================================================================== */
  function mix(a, b, t) {
    var ca = rgb(a), cb = rgb(b);
    return '#' + ca.map(function (v, i) {
      return ('0' + Math.round(v + (cb[i] - v) * t).toString(16)).slice(-2);
    }).join('');
  }

  function deform(geo, P) {
    var pos = geo.attributes.position;
    var R = P.radius;
    var W = P.width || 1;
    var lim = 0.55 * R * W;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var rxz = Math.hypot(x, z);
      var theta = Math.atan2(rxz, y);
      var s = Math.sin(theta);
      var c = Math.cos(theta);
      var k = (s > 1e-6) ? Math.pow(s, 0.80) / s : 0;

      x *= k * W;
      z *= k * W;
      y = R * Math.pow(Math.max(c, 0), 1.55) * P.height;
      z *= P.depth;

      var fz = z / (R * P.depth);
      if (fz > 0) z += P.frontBias * fz * fz;

      if (P.arch && z < -0.5 * R && y < 0.46 * R) {
        var ax = Math.abs(x);
        if (ax < lim) {
          var archY = Math.sqrt(Math.max(0, lim * lim - ax * ax)) * 0.42;
          if (y < archY) y = archY;
        }
      }

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  /* Punto sobre la superficie de la corona (coincide con el domo deformado) */
  function surfacePoint(az, theta, P, scale) {
    var R = P.radius * (scale || 1);
    var W = P.width || 1;
    var s = Math.sin(theta);
    var c = Math.cos(theta);
    var rxz = R * Math.pow(Math.max(s, 0), 0.80);
    var x = Math.sin(az) * rxz * W;
    var z = Math.cos(az) * rxz * W * P.depth;
    var y = R * Math.pow(Math.max(c, 0), 1.55) * P.height;
    var fz = z / (P.radius * P.depth);
    if (fz > 0) z += P.frontBias * fz * fz;
    return new THREE.Vector3(x, y, z);
  }

  function capParams(silhouetteId) {
    var sil = D.byId(D.silhouettes, silhouetteId);
    var P = Object.assign({}, sil.params);
    P.frontBias = 0.07;
    P.brimY = -0.015;
    P.width = P.width || 1;
    P.panels = P.panels || 6;
    P.brim = P.brim || 'visor';
    P.closure = P.closure || (P.arch ? 'snap' : 'closed');
    return P;
  }

  /* ======================================================================
     Construcción del modelo
     ====================================================================== */
  function disposeRoot() {
    if (!root) return;
    root.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(function (m) { m.dispose(); });
        else o.material.dispose();
      }
    });
    scene.remove(root);
    root = null;
  }

  function build() {
    disposeRoot();
    bagGroup = null;
    boxGroup = null;
    extrasGroup = null;
    extraMats = { bagBody: null, bagString: null, bagLabel: null, boxBody: null, boxLid: null, boxRibbon: null, boxLabel: null };
    zoneMats = { crown: [], front: [], visor: [], under: [], details: [], strap: [] };
    artMats = { front: null, side: null, rear: null };
    extraObjects = { lateral: null, rear: null, strap: null, rim: null };

    var P = capParams(cfg.silhouette);
    var fabric = D.byId(D.fabrics, cfg.fabric);
    var bump = fabricBump(fabric.id === 'pana' ? 'rib' : fabric.id === 'mezclilla' ? 'denim' : fabric.id === 'lona' ? 'coarse' : fabric.id === 'sarga' ? 'twill' : 'weave');

    root = new THREE.Group();

    var crownMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.crown,
      roughness: fabric.roughness,
      metalness: fabric.metalness,
      bumpMap: bump,
      bumpScale: fabric.bump,
      side: THREE.DoubleSide
    });
    var frontMat = crownMat.clone();
    frontMat.color.set(cfg.colors.front);

    var rearMat = crownMat.clone();

    if (P.meshBack) {
      rearMat.alphaMap = meshAlpha();
      rearMat.alphaTest = 0.45;
      rearMat.transparent = false;
      rearMat.bumpScale = 0.004;
    }

    var detailMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.details,
      roughness: 0.4,
      metalness: 0.6
    });

    var stitchMat = new THREE.MeshStandardMaterial({
      color: mix(cfg.colors.crown, cfg.colors.details, 0.14),
      roughness: 1.0, metalness: 0
    });

    var bandMat = crownMat.clone();
    bandMat.color.set(cfg.colors.crown);

    zoneMats.crown.push(rearMat, bandMat);
    zoneMats.front.push(frontMat);
    zoneMats.details.push(detailMat);
    zoneMats.seam = [stitchMat];

    /* --- Paneles de la corona --- */
    var panels = P.panels || 6;
    var segAngle = Math.PI * 2 / panels;
    var panelOffset = (panels % 2 === 0) ? 0 : -segAngle / 2;
    var frontPanels = (panels % 2 === 0) ? [0, panels - 1] : [0];

    for (var i = 0; i < panels; i++) {
      var start = Math.PI / 2 + panelOffset + i * segAngle;
      var geo = new THREE.SphereGeometry(P.radius, 20, 16, start, segAngle + 0.02, 0, Math.PI / 2);
      deform(geo, P);
      var mesh = new THREE.Mesh(geo, frontPanels.indexOf(i) >= 0 ? frontMat : rearMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    }

    /* --- Banda del borde --- */
    var gap = P.arch ? 0.70 : 0;
    var band = ringStrip(P, P.radius * 0.992, 0.05, Math.PI + gap, Math.PI * 3 - gap, bandMat, 0.028, true);
    root.add(band);
    extraObjects.rim = band;

    /* --- Botón superior --- */
    var btnGeo = new THREE.SphereGeometry(0.082 * P.button, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
    btnGeo.scale(1, 0.6, 1);
    var btn = new THREE.Mesh(btnGeo, detailMat);
    btn.position.y = P.radius * P.height - 0.012;
    btn.castShadow = true;
    root.add(btn);

    /* --- Ojales de ventilación --- */
    for (var e = 0; e < panels; e++) {
      var az = panelOffset + (e + 0.5) * segAngle;
      var ep = surfacePoint(az, 0.42, P, 1.002);
      var eyeGeo = new THREE.TorusGeometry(0.023, 0.006, 8, 16);
      var eye = new THREE.Mesh(eyeGeo, detailMat);
      eye.position.copy(ep);
      eye.lookAt(0, ep.y, 0);
      root.add(eye);
    }

    /* --- Costuras verticales --- */
    for (var s = 0; s < panels; s++) {
      var az2 = panelOffset + s * segAngle;
      var norm = Math.atan2(Math.sin(az2), Math.cos(az2));
      if (Math.abs(norm) < 0.01) continue;
      var pts = [];
      for (var t = 0.10; t <= Math.PI * 0.49; t += 0.07) {
        var sp = surfacePoint(az2, t, P, 1.004);
        if (P.arch && sp.z < -0.5 * P.radius && sp.y < 0.46 * P.radius) continue;
        pts.push(sp);
      }
      if (pts.length > 2) {
        var curve = new THREE.CatmullRomCurve3(pts);
        var tube = new THREE.TubeGeometry(curve, 20, 0.0032, 5, false);
        var seam = new THREE.Mesh(tube, stitchMat);
        root.add(seam);
      }
    }

    /* --- Visera o ala perimetral --- */
    if (P.brim === 'bucket') {
      buildBucketBrim(P, fabric, bump, stitchMat);
    } else {
      buildVisor(P, fabric, bump, detailMat, stitchMat);
    }

    /* --- Broche trasero --- */
    if (P.arch && P.closure !== 'closed') buildStrap(P, crownMat);

    /* --- Parches --- */
    buildPatch(P, 'front');
    if (cfg.extras.lateral) buildPatch(P, 'side');
    if (cfg.extras.trasero) buildPatch(P, 'rear');

    root.rotation.y = spinAngle;
    root.position.y = -0.34;
    scene.add(root);

    syncExtras(true);

    root.updateMatrixWorld(true);
    collectPoints();

    updateColors();
    redrawArt();
  }

  /* Puntos reales de la malla: permiten encuadrar exactamente sin el margen
     que sobra al usar la caja envolvente. */
  var cloud = [];

  function collectPoints() {
    cloud = [];
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      var pos = o.geometry.attributes.position;
      var v = new THREE.Vector3();
      var step = 1;
      if (pos.count > 900) step = Math.ceil(pos.count / 900);
      for (var i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i);
        o.localToWorld(v);
        cloud.push(v.x, v.y, v.z);
      }
    });
  }

  /* Anillo horizontal del borde de la corona */
  function ringStrip(P, radius, height, a0, a1, mat, yTop, taper) {
    var steps = 64;
    var positions = [];
    var uvs = [];
    var indices = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var a = a0 + (a1 - a0) * t;
      var x = Math.sin(a) * radius * (P.width || 1);
      var z = Math.cos(a) * radius * (P.width || 1) * P.depth;
      var y0 = (typeof yTop === 'number') ? yTop : 0.012;
      var hh = taper ? height * Math.pow(Math.sin(Math.PI * t), 0.45) : height;
      positions.push(x, y0, z, x, y0 - hh, z);
      uvs.push(t, 1, t, 0);
    }
    for (var j = 0; j < steps; j++) {
      var b = j * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    var m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    return m;
  }

  function buildVisor(P, fabric, bump, detailMat, stitchMat) {
    var A = P.visorAngle;
    var NA = 64, NV = 18;
    var r0 = P.radius * 0.985;
    var W = P.width || 1;

    function point(u, v, side) {
      var a = (u * 2 - 1) * A;
      var q = Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2)));
      var len = P.visorLength * Math.pow(q, 0.62);
      var lr = len / P.visorLength;            // 0 en los extremos, 1 al centro
      var r = r0 + len * v;
      var x = Math.sin(a) * r * W;
      var z = Math.cos(a) * r * W * P.depth;
      var shape = P.visorTilt * v
        - P.visorDrop * Math.pow(v, 1.85)
        - P.visorCurve * Math.pow(Math.abs(a) / A, 2) * (0.28 + 0.72 * v);
      var y = P.brimY + shape * lr;
      var th = P.visorThick * (0.30 + 0.70 * lr) * (1 - 0.28 * v);
      y += side * th * 0.5;
      return new THREE.Vector3(x, y, z);
    }

    function sheet(side) {
      var positions = [];
      var indices = [];
      var uvs = [];
      for (var iv = 0; iv <= NV; iv++) {
        for (var iu = 0; iu <= NA; iu++) {
          var p = point(iu / NA, iv / NV, side);
          positions.push(p.x, p.y, p.z);
          uvs.push(iu / NA, iv / NV);
        }
      }
      for (var iv2 = 0; iv2 < NV; iv2++) {
        for (var iu2 = 0; iu2 < NA; iu2++) {
          var a1 = iv2 * (NA + 1) + iu2;
          var b1 = a1 + 1;
          var c1 = a1 + (NA + 1);
          var d1 = c1 + 1;
          if (side > 0) indices.push(a1, c1, b1, b1, c1, d1);
          else indices.push(a1, b1, c1, b1, d1, c1);
        }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }

    var topMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.visor,
      roughness: fabric.roughness * 0.92,
      metalness: fabric.metalness,
      bumpMap: bump,
      bumpScale: fabric.bump * 0.7,
      side: THREE.DoubleSide
    });
    var underMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.under,
      roughness: 0.72,
      metalness: 0.16,
      side: THREE.DoubleSide
    });
    zoneMats.visor.push(topMat);
    zoneMats.under.push(underMat);

    var top = new THREE.Mesh(sheet(1), topMat);
    top.castShadow = true;
    top.receiveShadow = true;
    root.add(top);

    var under = new THREE.Mesh(sheet(-1), underMat);
    under.receiveShadow = true;
    root.add(under);

    // Canto de la visera: une las dos caras siguiendo el contorno
    var rimPos = [];
    var rimUv = [];
    var rimIdx = [];
    for (var i = 0; i <= NA; i++) {
      var pTop = point(i / NA, 1, 1);
      var pBot = point(i / NA, 1, -1);
      rimPos.push(pTop.x, pTop.y, pTop.z, pBot.x, pBot.y, pBot.z);
      rimUv.push(i / NA, 1, i / NA, 0);
    }
    for (var rq = 0; rq < NA; rq++) {
      var rb = rq * 2;
      rimIdx.push(rb, rb + 1, rb + 2, rb + 1, rb + 3, rb + 2);
    }
    var rimGeo = new THREE.BufferGeometry();
    rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
    rimGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rimUv, 2));
    rimGeo.setIndex(rimIdx);
    rimGeo.computeVertexNormals();
    var rim = new THREE.Mesh(rimGeo, topMat);
    rim.castShadow = true;
    root.add(rim);
  }

  /* Ala perimetral del bucket / pescador */
  function buildBucketBrim(P, fabric, bump, stitchMat) {
    var NA = 80, NV = 10;
    var r0 = P.radius * 0.985;
    var W = P.width || 1;
    var drop = 0.30;

    function point(u, v, side) {
      var a = u * Math.PI * 2;
      var r = r0 + P.visorLength * v;
      var wave = 0.016 * Math.sin(a * 5) * Math.pow(v, 2);
      var y = P.brimY - drop * Math.pow(v, 1.35) + wave;
      var th = P.visorThick * (1 - 0.25 * v);
      y += side * th * 0.5;
      return new THREE.Vector3(Math.sin(a) * r * W, y, Math.cos(a) * r * W * P.depth);
    }

    function sheet(side) {
      var positions = [];
      var indices = [];
      var uvs = [];
      for (var iv = 0; iv <= NV; iv++) {
        for (var iu = 0; iu <= NA; iu++) {
          var p = point(iu / NA, iv / NV, side);
          positions.push(p.x, p.y, p.z);
          uvs.push(iu / NA, iv / NV);
        }
      }
      for (var iv2 = 0; iv2 < NV; iv2++) {
        for (var iu2 = 0; iu2 < NA; iu2++) {
          var a1 = iv2 * (NA + 1) + iu2;
          var b1 = a1 + 1;
          var c1 = a1 + (NA + 1);
          var d1 = c1 + 1;
          if (side > 0) indices.push(a1, c1, b1, b1, c1, d1);
          else indices.push(a1, b1, c1, b1, d1, c1);
        }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }

    var topMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.visor,
      roughness: fabric.roughness * 0.95,
      metalness: fabric.metalness,
      bumpMap: bump,
      bumpScale: fabric.bump * 0.7,
      side: THREE.DoubleSide
    });
    var underMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.under,
      roughness: 0.72,
      metalness: 0.16,
      side: THREE.DoubleSide
    });
    zoneMats.visor.push(topMat);
    zoneMats.under.push(underMat);

    var top = new THREE.Mesh(sheet(1), topMat);
    top.castShadow = true;
    top.receiveShadow = true;
    root.add(top);

    var under = new THREE.Mesh(sheet(-1), underMat);
    under.receiveShadow = true;
    root.add(under);

    // Canto exterior del ala
    var rimPos = [], rimUv = [], rimIdx = [];
    for (var i = 0; i <= NA; i++) {
      var pt = point(i / NA, 1, 1);
      var pb = point(i / NA, 1, -1);
      rimPos.push(pt.x, pt.y, pt.z, pb.x, pb.y, pb.z);
      rimUv.push(i / NA, 1, i / NA, 0);
    }
    for (var rq = 0; rq < NA; rq++) {
      var rb = rq * 2;
      rimIdx.push(rb, rb + 1, rb + 2, rb + 1, rb + 3, rb + 2);
    }
    var rimGeo = new THREE.BufferGeometry();
    rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
    rimGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rimUv, 2));
    rimGeo.setIndex(rimIdx);
    rimGeo.computeVertexNormals();
    var rim = new THREE.Mesh(rimGeo, topMat);
    rim.castShadow = true;
    root.add(rim);

    // Costura decorativa a media ala
    var stitchPts = [];
    for (var k = 0; k <= 80; k++) {
      stitchPts.push(point(k / 80, 0.72, 1));
    }
    var stitchCurve = new THREE.CatmullRomCurve3(stitchPts, true);
    var stitch = new THREE.Mesh(new THREE.TubeGeometry(stitchCurve, 90, 0.003, 5, true), stitchMat);
    root.add(stitch);
  }

  function crownRadiusAt(P, y) {
    var c = Math.pow(Math.max(0.0001, y / (P.radius * P.height)), 1 / 1.55);
    var s = Math.sqrt(Math.max(0, 1 - c * c));
    return P.radius * Math.pow(s, 0.80);
  }

  function buildStrap(P, crownMat) {
    var strapY = 0.135;
    var strapH = 0.095;
    var span = 0.64;
    var rAt = crownRadiusAt(P, strapY) * 0.996;

    var strapMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.strap,
      roughness: 0.52,
      metalness: 0.10,
      side: THREE.DoubleSide
    });
    zoneMats.strap.push(strapMat);

    var band = ringStrip(P, rAt, strapH, Math.PI - span, Math.PI + span, strapMat, strapY, true);
    root.add(band);

    // Refuerzo superior de la correa (da volumen al cierre)
    var rim = ringStrip(P, rAt * 1.004, 0.016, Math.PI - span, Math.PI + span, strapMat, strapY + 0.002, true);
    root.add(rim);

    var metalMat = new THREE.MeshStandardMaterial({ color: cfg.colors.details, roughness: 0.3, metalness: 0.85 });
    zoneMats.details.push(metalMat);

    var zAt = -rAt * P.depth;

    // Hebilla central
    var buckle = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.085, 0.022), metalMat);
    buckle.position.set(0, strapY - strapH * 0.45, zAt - 0.012);
    buckle.castShadow = true;
    root.add(buckle);

    var pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), metalMat);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(0, strapY - strapH * 0.45, zAt - 0.028);
    root.add(pin);

    // Broches laterales
    [-0.16, 0.16].forEach(function (off) {
      var snap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 16), metalMat);
      snap.rotation.x = Math.PI / 2;
      snap.position.set(off, strapY - strapH * 0.45, zAt - 0.012);
      root.add(snap);
    });
  }

  /* ======================================================================
     Parches con textura dibujada
     ====================================================================== */
  function buildPatch(P, kind) {
    var geo, mat, mesh, canvasName = kind;

    if (kind === 'front') {
      geo = new THREE.SphereGeometry(P.radius * 1.012, 48, 32, Math.PI / 2 - 0.58, 1.16, 0.46, 0.82);
    } else if (kind === 'side') {
      geo = new THREE.SphereGeometry(P.radius * 1.016, 20, 14, Math.PI - 0.19, 0.38, 0.62, 0.34);
    } else {
      geo = new THREE.SphereGeometry(P.radius * 1.012, 28, 14, Math.PI * 1.5 - 0.40, 0.80, 0.40, 0.32);
    }
    deform(geo, P);

    var tech = D.byId(D.techniques, cfg.technique);
    mat = new THREE.MeshStandardMaterial({
      map: art[canvasName].tex,
      transparent: true,
      roughness: tech.style === 'pvc' ? 0.38 : 0.62,
      metalness: tech.style === 'pvc' ? 0.05 : 0.04,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });

    mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    root.add(mesh);

    artMats[canvasName] = mat;
    if (kind === 'front') extraObjects.front = mesh;
    if (kind === 'side') extraObjects.lateral = mesh;
    if (kind === 'rear') extraObjects.rear = mesh;
  }

  /* ======================================================================
     Extras de packaging: bolsa de tela y caja de regalo
     ====================================================================== */
  function disposeGroup(g) {
    if (!g) return;
    g.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(function (m) { m.dispose(); });
        else o.material.dispose();
      }
    });
    if (g.parent) g.parent.remove(g);
  }

  function syncExtras(first) {
    if (!root || !cfg) return;
    if (!extrasGroup) {
      extrasGroup = new THREE.Group();
      root.add(extrasGroup);
    }

    var wantBag = !!cfg.extras.bolsa;
    var wantBox = !!cfg.extras.caja;
    var changed = false;

    if (wantBag && !bagGroup) {
      bagGroup = buildBag();
      extrasGroup.add(bagGroup);
      changed = true;
    }
    if (!wantBag && bagGroup) {
      disposeGroup(bagGroup);
      bagGroup = null;
      changed = true;
    }
    if (wantBox && !boxGroup) {
      boxGroup = buildBox();
      extrasGroup.add(boxGroup);
      changed = true;
    }
    if (!wantBox && boxGroup) {
      disposeGroup(boxGroup);
      boxGroup = null;
      changed = true;
    }

    extrasVisible = wantBag || wantBox;
    layoutExtras();
    updateExtrasColors();
    drawProductArt();

    if (changed && !first) {
      root.updateMatrixWorld(true);
      collectPoints();
      requestReframe();
    }
  }

  function layoutExtras() {
    var both = !!bagGroup && !!boxGroup;
    if (bagGroup) {
      bagGroup.position.set(both ? -3.15 : -2.85, 0, both ? -0.75 : -0.35);
      bagGroup.rotation.y = 0.42;
    }
    if (boxGroup) {
      boxGroup.position.set(both ? 3.35 : 3.05, 0, both ? -1.30 : -1.10);
      boxGroup.rotation.y = -0.36;
    }
  }

  /* Bolsa de tela con cordón */
  function buildBag() {
    var g = new THREE.Group();

    var bodyMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.crown,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    var stringMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.details,
      roughness: 0.45,
      metalness: 0.35
    });
    extraMats.bagBody = bodyMat;
    extraMats.bagString = stringMat;

    var perfil = [
      [0.002, 0.00], [0.17, 0.012], [0.29, 0.06], [0.355, 0.16],
      [0.378, 0.34], [0.372, 0.52], [0.33, 0.68], [0.25, 0.80],
      [0.16, 0.88], [0.142, 0.96]
    ].map(function (p) { return new THREE.Vector2(p[0], p[1]); });

    var body = new THREE.Mesh(new THREE.LatheGeometry(perfil, 44), bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // fruncido del cuello
    var neck = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.023, 8, 26), stringMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.y = 0.955;
    neck.castShadow = true;
    g.add(neck);

    // cordones
    [0.55, 2.3].forEach(function (a) {
      var curva = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.14, 0.96, Math.sin(a) * 0.14),
        new THREE.Vector3(Math.cos(a) * 0.25, 0.84, Math.sin(a) * 0.25),
        new THREE.Vector3(Math.cos(a) * 0.30, 0.62, Math.sin(a) * 0.30)
      ]);
      var cord = new THREE.Mesh(new THREE.TubeGeometry(curva, 14, 0.013, 6, false), stringMat);
      cord.castShadow = true;
      g.add(cord);
    });

    // etiqueta con el arte de la gorra
    var labelMat = new THREE.MeshStandardMaterial({
      map: art.pack.tex,
      transparent: true,
      roughness: 0.62,
      metalness: 0.05,
      depthWrite: false
    });
    extraMats.bagLabel = labelMat;
    var label = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), labelMat);
    label.position.set(0, 0.45, 0.386);
    label.renderOrder = 2;
    g.add(label);

    // La gorra cabe dentro: la bolsa es más grande que la corona
    g.scale.setScalar(2.95);
    return g;
  }

  /* Caja rígida con tapa y lazo */
  function buildBox() {
    var g = new THREE.Group();

    var baseMat = new THREE.MeshStandardMaterial({ color: cfg.colors.crown, roughness: 0.6, metalness: 0.06 });
    var lidMat = new THREE.MeshStandardMaterial({ color: cfg.colors.front, roughness: 0.5, metalness: 0.1 });
    var ribbonMat = new THREE.MeshStandardMaterial({ color: cfg.colors.details, roughness: 0.32, metalness: 0.6 });
    extraMats.boxBody = baseMat;
    extraMats.boxLid = lidMat;
    extraMats.boxRibbon = ribbonMat;

    var base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.62), baseMat);
    base.position.y = 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    var lid = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.66), lidMat);
    lid.position.y = 0.40;
    lid.castShadow = true;
    lid.receiveShadow = true;
    g.add(lid);

    // cintas cruzadas sobre la tapa
    [[0.69, 0.035, 0.09], [0.09, 0.035, 0.69]].forEach(function (d) {
      var band = new THREE.Mesh(new THREE.BoxGeometry(d[0], d[1], d[2]), ribbonMat);
      band.position.y = 0.465;
      band.castShadow = true;
      g.add(band);
    });

    // lazo
    [-1, 1].forEach(function (s) {
      var loop = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 20), ribbonMat);
      loop.position.set(s * 0.055, 0.525, 0);
      loop.rotation.y = Math.PI / 2;
      loop.rotation.z = s * 0.55;
      loop.castShadow = true;
      g.add(loop);
    });
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), ribbonMat);
    knot.position.y = 0.515;
    g.add(knot);

    // etiqueta frontal
    var labelMat = new THREE.MeshStandardMaterial({
      map: art.pack.tex,
      transparent: true,
      roughness: 0.62,
      metalness: 0.05,
      depthWrite: false
    });
    extraMats.boxLabel = labelMat;
    var label = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.30), labelMat);
    label.position.set(0, 0.17, 0.313);
    label.renderOrder = 2;
    g.add(label);

    // Caja de gorra: más ancha y profunda que la gorra
    g.scale.setScalar(3.9);
    return g;
  }

  function updateExtrasColors() {
    if (!cfg) return;
    if (extraMats.bagBody) setMatColor(extraMats.bagBody, cfg.colors.crown);
    if (extraMats.bagString) setMatColor(extraMats.bagString, cfg.colors.details);
    if (extraMats.boxBody) setMatColor(extraMats.boxBody, cfg.colors.crown);
    if (extraMats.boxLid) setMatColor(extraMats.boxLid, cfg.colors.front);
    if (extraMats.boxRibbon) setMatColor(extraMats.boxRibbon, cfg.colors.details);
  }

  /* Emblema + texto sobre la bolsa y la caja */
  function drawProductArt() {
    var c = art.pack;
    if (!c || !cfg) return;
    var ctx = c.ctx;
    var W = c.canvas.width;
    var H = c.canvas.height;
    ctx.clearRect(0, 0, W, H);

    var tech = D.byId(D.techniques, cfg.technique);
    if (tech.style === 'none') {
      c.tex.needsUpdate = true;
      return;
    }

    var hasEmblem = cfg.emblem !== 'ninguno';
    var hasText = !!(cfg.text && cfg.text.trim());
    var size = H * (hasText ? 0.52 : 0.72);
    var cy = hasText ? H * 0.42 : H * 0.5;

    if (hasEmblem) {
      if (cfg.emblem === 'custom' && logoImage) {
        var box = size * 1.05;
        var ratio = Math.min(box / logoImage.width, box / logoImage.height);
        var dw = logoImage.width * ratio;
        var dh = logoImage.height * ratio;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.45)';
        ctx.shadowBlur = 6;
        ctx.drawImage(logoImage, W / 2 - dw / 2, cy - dh / 2, dw, dh);
        ctx.restore();
      } else if (cfg.emblem !== 'custom') {
        paintEmblem(ctx, cfg.emblem, tech.style, cfg.thread, size, W / 2, cy);
      }
    }

    if (hasText) {
      var txt = cfg.text.trim();
      if (fontUpper(cfg.font)) txt = txt.toUpperCase();
      var px = H * 0.11;
      ctx.save();
      ctx.font = fontString(cfg.font, px, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var maxW = W * 0.74;
      var measured = ctx.measureText(txt).width;
      var ty = cy + size * 0.52;
      ctx.translate(W / 2, ty);
      if (measured > maxW) ctx.scale(maxW / measured, 1);
      styled(ctx, tech.style, cfg.thread, function (col) {
        ctx.fillStyle = col;
        ctx.fillText(txt, 0, 0);
      });
      ctx.restore();
    }

    c.tex.needsUpdate = true;
  }

  /* Encuadre suave al aparecer o desaparecer los extras */
  function requestReframe() {
    if (userInteracting) {
      pendingReframe = true;
      return;
    }
    reframeNow();
  }

  function reframeNow() {
    if (!root || !camera) return;
    var dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0.4, 1);
    dir.normalize();
    var f = fitFor(dir);
    if (!f) return;
    stopCameraAnim();
    cameraAnim = {
      from: camera.position.clone(),
      to: f.pos,
      tFrom: controls.target.clone(),
      tTo: f.target,
      t: 0,
      speed: 0.045
    };
  }

  /* ======================================================================
     Actualización (colores / textura)
     ====================================================================== */
  function setMatColor(mat, hex) {
    mat.color.set(hex);
    if (mat.color.convertSRGBToLinear) mat.color.convertSRGBToLinear();
  }

  function updateColors() {
    if (!cfg) return;
    zoneMats.crown.forEach(function (m) { setMatColor(m, cfg.colors.crown); });
    zoneMats.front.forEach(function (m) { setMatColor(m, cfg.colors.front); });
    zoneMats.visor.forEach(function (m) { setMatColor(m, cfg.colors.visor); });
    zoneMats.under.forEach(function (m) { setMatColor(m, cfg.colors.under); });
    zoneMats.details.forEach(function (m) { setMatColor(m, cfg.colors.details); });
    zoneMats.strap.forEach(function (m) { setMatColor(m, cfg.colors.strap); });
    if (zoneMats.seam) {
      var seamColor = mix(cfg.colors.crown, cfg.colors.details, 0.14);
      zoneMats.seam.forEach(function (m) { setMatColor(m, seamColor); });
    }
    updateExtrasColors();
  }

  function structuralSignature(c) {
    return [c.silhouette, c.fabric, c.extras.lateral ? 1 : 0, c.extras.trasero ? 1 : 0, c.technique].join('|');
  }

  function update(config) {
    cfg = config;
    var sig = structuralSignature(config);
    if (sig !== structuralKey || !root) {
      structuralKey = sig;
      build();
    } else {
      updateColors();
      syncExtras(false);
      redrawArt();
      if (artMats.front) {
        var tech = D.byId(D.techniques, config.technique);
        artMats.front.roughness = tech.style === 'pvc' ? 0.38 : 0.62;
        artMats.front.metalness = tech.style === 'pvc' ? 0.05 : 0.04;
        artMats.front.needsUpdate = true;
      }
    }
  }

  /* ======================================================================
     Lienzos de arte
     ====================================================================== */
  var art = {};

  function initCanvases() {
    art.front = makeCanvas(1024, 740);
    art.side = makeCanvas(512, 512);
    art.rear = makeCanvas(1024, 320);
    art.pack = makeCanvas(512, 512);
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return { canvas: c, ctx: c.getContext('2d'), tex: tex };
  }

  function redrawArt() {
    if (!cfg || !art.front) return;
    drawFront();
    drawSide();
    drawRear();
    drawProductArt();
  }

  /* ---------- utilidades de color ---------- */
  function rgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function shade(hex, amt) {
    var c = rgb(hex);
    return 'rgb(' + c.map(function (v) {
      var n = amt < 0 ? v * (1 + amt) : v + (255 - v) * amt;
      return Math.max(0, Math.min(255, Math.round(n)));
    }).join(',') + ')';
  }
  function rgba(hex, a) {
    var c = rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function lum(hex) {
    var c = rgb(hex);
    return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  }

  /* ---------- pass de estilo ---------- */
  function styled(ctx, style, color, draw) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (style === 'emboss') {
      ctx.save();
      ctx.translate(3.5, 5);
      ctx.shadowColor = 'rgba(0,0,0,.72)';
      ctx.shadowBlur = 9;
      draw(shade(color, -0.62));
      ctx.restore();
      draw(color);
      ctx.save();
      ctx.translate(-2, -2.5);
      globalAlpha(ctx, 0.42);
      draw(shade(color, 0.42));
      ctx.restore();
    } else if (style === 'flat') {
      ctx.shadowColor = 'rgba(0,0,0,.5)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      draw(color);
    } else if (style === 'pvc') {
      ctx.shadowColor = 'rgba(0,0,0,.55)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
      draw(color);
    } else {
      draw(color);
    }
    ctx.restore();
  }

  function globalAlpha(ctx, a) { ctx.globalAlpha = a; }

  /* ---------- emblemas ---------- */
  function trackedText(ctx, text, fontCss, px, tracking, color, cx, cy) {
    ctx.save();
    ctx.font = fontCss;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var chars = text.split('');
    var widths = [];
    var total = 0;
    chars.forEach(function (ch) {
      var w = ctx.measureText(ch).width;
      widths.push(w);
      total += w + tracking;
    });
    total -= tracking;
    var x = cx - total / 2;
    chars.forEach(function (ch, i) {
      ctx.fillText(ch, x, cy);
      x += widths[i] + tracking;
    });
    ctx.restore();
  }

  function drawEmblem(ctx, kind, color, size, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    var u = size / 100;

    if (kind === 'monograma') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 15 * u;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'miter';

      // K
      ctx.beginPath();
      ctx.moveTo(-54 * u, -50 * u);
      ctx.lineTo(-54 * u, 50 * u);
      ctx.moveTo(-54 * u, 2 * u);
      ctx.lineTo(-16 * u, -50 * u);
      ctx.moveTo(-30 * u, -12 * u);
      ctx.lineTo(-6 * u, 50 * u);
      ctx.stroke();

      // G
      ctx.globalAlpha *= 0.94;
      ctx.beginPath();
      ctx.moveTo(62 * u, -34 * u);
      ctx.lineTo(62 * u, -50 * u);
      ctx.lineTo(24 * u, -50 * u);
      ctx.lineTo(24 * u, 50 * u);
      ctx.lineTo(62 * u, 50 * u);
      ctx.lineTo(62 * u, 6 * u);
      ctx.lineTo(40 * u, 6 * u);
      ctx.stroke();

    } else if (kind === 'corona') {
      var r = 58 * u;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4.4 * u;
      for (var i = 0; i < 8; i++) {
        var a0 = (i / 8) * Math.PI * 2 + 0.16;
        var a1 = a0 + Math.PI * 2 / 8 - 0.34;
        ctx.beginPath();
        ctx.arc(0, 0, r, a0, a1);
        ctx.stroke();
      }
      // ramas
      for (var b = 0; b < 8; b++) {
        var ang = (b / 8) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.lineWidth = 3.1 * u;
        ctx.beginPath();
        ctx.moveTo(r * 0.90, 0);
        ctx.lineTo(r * 1.15, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r * 1.02, -1.5 * u);
        ctx.lineTo(r * 1.11, -9 * u);
        ctx.stroke();
        ctx.restore();
      }
      // gorra
      ctx.globalAlpha *= 0.96;
      ctx.beginPath();
      ctx.arc(-6 * u, -12 * u, 23 * u, Math.PI, 0);
      ctx.lineTo(36 * u, -12 * u);
      ctx.lineTo(36 * u, -6 * u);
      ctx.lineTo(-30 * u, -6 * u);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      // texto dentro del círculo
      ctx.fillStyle = color;
      ctx.font = '600 ' + Math.round(15 * u) + 'px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KOVANNI', 0, 28 * u);

    } else if (kind === 'uadeo') {
      // Escudo institucional UAdeO, dibujado a línea (como el resto de emblemas)
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 4.6 * u;
      ctx.beginPath();
      ctx.arc(0, 0, 58 * u, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 1.7 * u;
      ctx.beginPath();
      ctx.arc(0, 0, 48 * u, 0, Math.PI * 2);
      ctx.stroke();

      // corona de hojas entre los dos aros
      for (var ul = 0; ul < 26; ul++) {
        var ua = (ul / 26) * Math.PI * 2;
        ctx.save();
        ctx.translate(Math.cos(ua) * 53 * u, Math.sin(ua) * 53 * u);
        ctx.rotate(ua + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.2 * u, 5.2 * u, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // cruz central
      ctx.lineWidth = 1.9 * u;
      ctx.beginPath();
      ctx.moveTo(-42 * u, 0);
      ctx.lineTo(42 * u, 0);
      ctx.moveTo(0, -42 * u);
      ctx.lineTo(0, 42 * u);
      ctx.stroke();

      // cuadrante 1: sol sobre el campo
      ctx.lineWidth = 2.1 * u;
      ctx.beginPath();
      ctx.arc(-19 * u, -20 * u, 7.6 * u, Math.PI, 0);
      ctx.stroke();
      for (var ur = 0; ur < 4; ur++) {
        var ura = Math.PI + (ur + 0.5) * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(-19 * u + Math.cos(ura) * 10.5 * u, -20 * u + Math.sin(ura) * 10.5 * u);
        ctx.lineTo(-19 * u + Math.cos(ura) * 15 * u, -20 * u + Math.sin(ura) * 15 * u);
        ctx.stroke();
      }
      ctx.lineWidth = 1.4 * u;
      for (var uf = 0; uf < 3; uf++) {
        ctx.beginPath();
        ctx.moveTo(-30 * u, -10 * u + uf * 3.6 * u);
        ctx.lineTo(-26 * u, -13 * u + uf * 3.6 * u);
        ctx.stroke();
      }

      // cuadrante 2: dos peces
      var drawFish = function (fx, fy, rot) {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        ctx.lineWidth = 1.8 * u;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7 * u, 4.1 * u, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(7 * u, 0);
        ctx.lineTo(10.8 * u, -3.2 * u);
        ctx.lineTo(10.8 * u, 3.2 * u);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-1.8 * u, -0.8 * u, 0.8 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawFish(17 * u, -26 * u, 0.3);
      drawFish(23 * u, -12 * u, -0.3);

      // cuadrante 3: mazorca
      ctx.lineWidth = 1.9 * u;
      ctx.beginPath();
      ctx.ellipse(-19 * u, 14 * u, 5.4 * u, 9 * u, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.2 * u;
      for (var uk = 0; uk < 4; uk++) {
        ctx.beginPath();
        ctx.moveTo(-23.5 * u, 8.5 * u + uk * 3.6 * u);
        ctx.lineTo(-14.5 * u, 8.5 * u + uk * 3.6 * u);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-19 * u, 23 * u);
      ctx.lineTo(-19 * u, 31 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-19 * u, 26 * u);
      ctx.quadraticCurveTo(-26 * u, 28 * u, -27 * u, 34 * u);
      ctx.moveTo(-19 * u, 26 * u);
      ctx.quadraticCurveTo(-12 * u, 28 * u, -11 * u, 34 * u);
      ctx.stroke();

      // cuadrante 4: agua
      ctx.lineWidth = 1.8 * u;
      for (var uw = 0; uw < 3; uw++) {
        var uy = 8 * u + uw * 7 * u;
        ctx.beginPath();
        ctx.moveTo(9 * u, uy);
        ctx.quadraticCurveTo(13.5 * u, uy - 3.6 * u, 18 * u, uy);
        ctx.quadraticCurveTo(22.5 * u, uy + 3.6 * u, 27 * u, uy);
        ctx.stroke();
      }

    } else if (kind === 'isof') {
      // Logo ISOF: portátil con código y engranaje, a línea
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4.2 * u;

      roundRect(ctx, -30 * u, -32 * u, 60 * u, 40 * u, 4 * u);
      ctx.stroke();

      roundRect(ctx, -40 * u, 12 * u, 80 * u, 7 * u, 3.5 * u);
      ctx.stroke();

      roundRect(ctx, -9 * u, 14.5 * u, 18 * u, 2 * u, 1 * u);
      ctx.fill();

      ctx.lineWidth = 3.6 * u;
      ctx.beginPath();
      ctx.moveTo(-13 * u, -25 * u);
      ctx.lineTo(-21 * u, -13 * u);
      ctx.lineTo(-13 * u, -1 * u);
      ctx.moveTo(13 * u, -25 * u);
      ctx.lineTo(21 * u, -13 * u);
      ctx.lineTo(13 * u, -1 * u);
      ctx.moveTo(5 * u, -26 * u);
      ctx.lineTo(-5 * u, 0);
      ctx.stroke();

      // engranaje
      var gx = 26 * u, gy = 12 * u;
      ctx.lineWidth = 3.4 * u;
      ctx.beginPath();
      ctx.arc(gx, gy, 8.5 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, gy, 3.2 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 4 * u;
      for (var ug = 0; ug < 8; ug++) {
        var uga = (ug / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(uga) * 9.5 * u, gy + Math.sin(uga) * 9.5 * u);
        ctx.lineTo(gx + Math.cos(uga) * 13 * u, gy + Math.sin(uga) * 13 * u);
        ctx.stroke();
      }

    } else if (kind === 'uadeo_txt') {
      // Placa institucional: regla superior con remates y doble filete inferior
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      var tw = 30 * u;
      trackedText(ctx, 'UAdeO', '600 ' + Math.round(tw) + 'px "Oswald", "Arial Narrow", sans-serif', tw, 2.2 * u, color, 0, 0);

      ctx.lineWidth = 2.4 * u;
      ctx.beginPath();
      ctx.moveTo(-54 * u, -26 * u);
      ctx.lineTo(54 * u, -26 * u);
      ctx.stroke();

      [-54 * u, 54 * u].forEach(function (dx) {
        ctx.save();
        ctx.translate(dx, -26 * u);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-2.4 * u, -2.4 * u, 4.8 * u, 4.8 * u);
        ctx.restore();
      });

      ctx.lineWidth = 2.2 * u;
      ctx.beginPath();
      ctx.moveTo(-46 * u, 23 * u);
      ctx.lineTo(46 * u, 23 * u);
      ctx.stroke();

      ctx.lineWidth = 1.2 * u;
      ctx.beginPath();
      ctx.moveTo(-30 * u, 28 * u);
      ctx.lineTo(30 * u, 28 * u);
      ctx.stroke();

    } else if (kind === 'isof_txt') {
      // Wordmark técnico con corchetes y cursor
      var px = 28 * u;
      trackedText(ctx, 'ISOF', '700 ' + Math.round(px) + 'px "Oswald", "Arial Narrow", sans-serif', px, 2.6 * u, color, 0, -2 * u);

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6 * u;
      ctx.beginPath();
      ctx.moveTo(-43 * u, -14 * u);
      ctx.lineTo(-52 * u, 0);
      ctx.lineTo(-43 * u, 14 * u);
      ctx.moveTo(43 * u, -14 * u);
      ctx.lineTo(52 * u, 0);
      ctx.lineTo(43 * u, 14 * u);
      ctx.stroke();

      ctx.lineWidth = 2.4 * u;
      ctx.beginPath();
      ctx.moveTo(-36 * u, 24 * u);
      ctx.lineTo(40 * u, 24 * u);
      ctx.stroke();

      ctx.fillRect(43 * u, 20.5 * u, 7 * u, 7 * u);

    } else if (kind === 'firma') {
      ctx.fillStyle = color;
      ctx.font = Math.round(58 * u) + 'px "Great Vibes", cursive';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Kovanni', 0, -4 * u);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6 * u;
      ctx.beginPath();
      ctx.moveTo(-44 * u, 26 * u);
      ctx.lineTo(44 * u, 26 * u);
      ctx.stroke();

    } else if (kind === 'estrella') {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (var k = 0; k < 8; k++) {
        var rr = (k % 2 === 0) ? 50 * u : 12 * u;
        var th = (k / 8) * Math.PI * 2 - Math.PI / 2;
        var px = Math.cos(th) * rr;
        var py = Math.sin(th) * rr;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  var fontCache = {};
  function fontString(fontId, px, scale) {
    var f = D.byId(D.fonts, fontId);
    return f.css.replace('__PX__', Math.round(px * (scale || 1)));
  }
  function fontUpper(fontId) { return D.byId(D.fonts, fontId).upper; }

  /* ---------- emblemas con imagen o monograma tipográfico ---------- */
  function drawWordmark(ctx, text, color, size, cx, cy) {
    var px = size * 0.34;
    ctx.save();
    ctx.font = '700 ' + Math.round(px) + 'px "Oswald", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    var gap = px * 0.07;
    var chars = text.split('');
    var total = 0;
    chars.forEach(function (ch) { total += ctx.measureText(ch).width + gap; });
    total -= gap;
    var maxW = size * 1.30;
    var sc = total > maxW ? maxW / total : 1;
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    var x = -total / 2;
    chars.forEach(function (ch) {
      var w = ctx.measureText(ch).width;
      ctx.fillText(ch, x + w / 2, 0);
      x += w + gap;
    });
    ctx.restore();
  }

  /* Dibuja cualquier emblema (vectorial, tipográfico o imagen) */
  function renderEmblemArt(ctx, id, color, size, cx, cy) {
    var e = D.byId(D.emblems, id);
    if (e && e.text) {
      drawWordmark(ctx, e.text, color, size, cx, cy);
      return true;
    }
    drawEmblem(ctx, id, color, size, cx, cy);
    return true;
  }

  function paintEmblem(ctx, id, style, color, size, cx, cy) {
    styled(ctx, style, color, function (col) {
      renderEmblemArt(ctx, id, col, size, cx, cy);
    });
  }

  /* ---------- dibujo frontal ---------- */
  function drawFront() {
    var c = art.front;
    var ctx = c.ctx;
    var W = c.canvas.width, H = c.canvas.height;
    ctx.clearRect(0, 0, W, H);

    var tech = D.byId(D.techniques, cfg.technique);
    if (tech.style === 'none') { c.tex.needsUpdate = true; return; }

    var style = tech.style;
    var thread = cfg.thread;
    var hasEmblem = cfg.emblem !== 'ninguno';
    var hasText = !!(cfg.text && cfg.text.trim());
    var textScale = cfg.textScale || 1;
    var emblemScale = cfg.emblemScale || 1;

    var offX = cfg.placement === 'izquierda' ? -W * 0.17 : cfg.placement === 'derecha' ? W * 0.17 : 0;
    var offY = (cfg.textY || 0) * H * 0.42;
    var cx = W / 2 + offX;
    var cy = H / 2 + offY;

    var emblemSize = H * (hasText ? 0.36 : 0.54) * emblemScale;
    if (emblemSize > H * 0.72) emblemSize = H * 0.72;
    var emblemCy = hasText ? cy - H * 0.17 : cy;
    var half = emblemSize * 0.64;
    if (emblemCy - half < 8) emblemCy = 8 + half;
    if (emblemCy + half > H - 8) emblemCy = H - 8 - half;

    if (hasEmblem) {
      if (cfg.emblem === 'custom' && logoImage) {
        styled(ctx, style, thread, function (col) {
          var box = emblemSize * 1.08;
          var ratio = Math.min(box / logoImage.width, box / logoImage.height);
          var dw = logoImage.width * ratio, dh = logoImage.height * ratio;
          ctx.save();
          ctx.globalAlpha = 0.98;
          ctx.drawImage(logoImage, cx - dw / 2, emblemCy - dh / 2, dw, dh);
          ctx.restore();
        });
      } else if (cfg.emblem !== 'custom') {
        paintEmblem(ctx, cfg.emblem, style, thread, emblemSize, cx, emblemCy);
      }
    }

    if (hasText) {
      var txt = cfg.text.trim();
      if (fontUpper(cfg.font)) txt = txt.toUpperCase();
      var px = H * (hasEmblem ? 0.17 : 0.28) * textScale;
      var ty = hasEmblem ? cy + H * 0.26 : cy;
      ctx.save();
      ctx.font = fontString(cfg.font, px, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var maxW = W * 0.62;
      var measured = ctx.measureText(txt).width;
      if (measured > maxW) {
        ctx.save();
        ctx.translate(cx, ty);
        ctx.scale(maxW / measured, 1);
        styled(ctx, style, thread, function (col) {
          ctx.fillStyle = col;
          ctx.fillText(txt, 0, 0);
        });
        ctx.restore();
      } else {
        styled(ctx, style, thread, function (col) {
          ctx.fillStyle = col;
          ctx.fillText(txt, cx, ty);
        });
      }
      ctx.restore();
    }

    if (style === 'pvc') {
      paintPatch(ctx, W, H);
    }

    c.tex.needsUpdate = true;
  }

  /* Dibuja el fondo del parche detrás del bordado, ajustado a su tamaño real */
  function paintPatch(ctx, W, H) {
    var bb = inkBounds(ctx, W, H);
    if (!bb) return;
    var pad = Math.max(14, H * 0.035);
    var x0 = Math.max(3, bb.x - pad);
    var y0 = Math.max(3, bb.y - pad);
    var x1 = Math.min(W - 3, bb.x + bb.w + pad);
    var y1 = Math.min(H - 3, bb.y + bb.h + pad);
    var w = x1 - x0, h = y1 - y0;
    var radius = Math.min(30, Math.min(w, h) * 0.22);

    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    roundRect(ctx, x0, y0, w, h, radius);
    ctx.fillStyle = shade(cfg.colors.front, 0.12);
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x0, y0, w, h, radius);
    ctx.lineWidth = Math.max(4, H * 0.008);
    ctx.strokeStyle = cfg.thread;
    ctx.stroke();
    ctx.restore();
  }

  /* Caja de la tinta dibujada en el lienzo */
  function inkBounds(ctx, W, H) {
    var data;
    try {
      data = ctx.getImageData(0, 0, W, H).data;
    } catch (e) {
      return null;
    }
    var minX = W, minY = H, maxX = -1, maxY = -1;
    for (var y = 0; y < H; y += 2) {
      var row = y * W * 4;
      for (var x = 0; x < W; x += 2) {
        if (data[row + x * 4 + 3] > 16) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------- parche lateral ---------- */
  function drawSide() {
    var c = art.side;
    var ctx = c.ctx;
    var W = c.canvas.width, H = c.canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!cfg.extras.lateral) { c.tex.needsUpdate = true; return; }

    var tech = D.byId(D.techniques, cfg.technique);
    var style = tech.style === 'none' ? 'flat' : tech.style;
    var em = cfg.emblem === 'custom' ? 'monograma' : cfg.emblem;
    if (em === 'ninguno') em = 'monograma';

    var size = H * 0.58;
    var cx = W / 2, cy = H / 2;

    paintEmblem(ctx, em, style, cfg.thread, size, cx, cy);

    if (style === 'pvc') {
      paintPatch(ctx, W, H);
    }
    c.tex.needsUpdate = true;
  }

  /* ---------- nombre trasero ---------- */
  function drawRear() {
    var c = art.rear;
    var ctx = c.ctx;
    var W = c.canvas.width, H = c.canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!cfg.extras.trasero) { c.tex.needsUpdate = true; return; }

    var tech = D.byId(D.techniques, cfg.technique);
    var style = tech.style === 'none' ? 'flat' : tech.style;
    var text = (cfg.text && cfg.text.trim()) ? cfg.text.trim().toUpperCase() : 'KOVANNI';

    ctx.save();
    ctx.font = fontString('bebas', H * 0.62, 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var maxW = W * 0.78;
    var m = ctx.measureText(text).width;
    ctx.translate(W / 2, H / 2);
    if (m > maxW) ctx.scale(maxW / m, 1);
    styled(ctx, style, cfg.thread, function (col) {
      ctx.fillStyle = col;
      ctx.fillText(text, 0, 0);
    });
    ctx.restore();
    c.tex.needsUpdate = true;
  }

  /* ======================================================================
     Cámara y captura
     ====================================================================== */
  var VIEW_ANGLES = {
    front: { az: 0.02, el: 0.10 },
    angle: { az: 0.62, el: 0.22 },
    side: { az: 1.57, el: 0.12 },
    back: { az: 3.12, el: 0.14 },
    top: { az: 0.30, el: 1.02 }
  };
  var currentView = 'angle';
  var userMoved = false;

  function frameFor(view) {
    var v = VIEW_ANGLES[view] || VIEW_ANGLES.angle;
    var dir = new THREE.Vector3(
      Math.sin(v.az) * Math.cos(v.el),
      Math.sin(v.el),
      Math.cos(v.az) * Math.cos(v.el)
    ).normalize();
    return fitFor(dir);
  }

  /* Encuadra desde una dirección concreta (permite conservar el giro del usuario) */
  function fitFor(dir) {
    if (!root || !cloud.length) return null;

    var worldUp = new THREE.Vector3(0, 1, 0);
    var right = new THREE.Vector3().crossVectors(worldUp, dir).normalize();
    var up = new THREE.Vector3().crossVectors(dir, right).normalize();

    var minX = Infinity, minY = Infinity, minZ = Infinity;
    var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (var i = 0; i < cloud.length; i += 3) {
      if (cloud[i] < minX) minX = cloud[i];
      if (cloud[i] > maxX) maxX = cloud[i];
      if (cloud[i + 1] < minY) minY = cloud[i + 1];
      if (cloud[i + 1] > maxY) maxY = cloud[i + 1];
      if (cloud[i + 2] < minZ) minZ = cloud[i + 2];
      if (cloud[i + 2] > maxZ) maxZ = cloud[i + 2];
    }
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;

    var tanV = Math.tan(camera.fov * Math.PI / 360);
    var tanH = tanV * camera.aspect;
    var margin = 0.86;
    var target = new THREE.Vector3(cx, cy, cz);
    var d = 3;

    // 1) distancia mínima que contiene toda la malla
    // 2) desplaza el objetivo para centrar la silueta proyectada
    for (var pass = 0; pass < 3; pass++) {
      d = 2.0;
      for (var j = 0; j < cloud.length; j += 3) {
        var rx = cloud[j] - target.x, ry = cloud[j + 1] - target.y, rz = cloud[j + 2] - target.z;
        var xc0 = rx * right.x + ry * right.y + rz * right.z;
        var yc0 = rx * up.x + ry * up.y + rz * up.z;
        var zc0 = rx * dir.x + ry * dir.y + rz * dir.z;
        var reqU = zc0 + Math.abs(xc0) / (margin * tanH);
        var reqV = zc0 + Math.abs(yc0) / (margin * tanV);
        if (reqU > d) d = reqU;
        if (reqV > d) d = reqV;
      }

      var minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
      for (var k = 0; k < cloud.length; k += 3) {
        var rx2 = cloud[k] - target.x, ry2 = cloud[k + 1] - target.y, rz2 = cloud[k + 2] - target.z;
        var u = (rx2 * right.x + ry2 * right.y + rz2 * right.z) / d;
        var vv = (rx2 * up.x + ry2 * up.y + rz2 * up.z) / d;
        if (u < minU) minU = u;
        if (u > maxU) maxU = u;
        if (vv < minV) minV = vv;
        if (vv > maxV) maxV = vv;
      }

      if (pass === 2) break;
      var midU = (minU + maxU) / 2;
      var midV = (minV + maxV) / 2;
      if (Math.abs(midU) < 0.004 && Math.abs(midV) < 0.004) break;
      target.addScaledVector(right, midU * d);
      target.addScaledVector(up, midV * d);
    }

    d = Math.max(2.0, Math.min(20.0, d * 1.02));
    return {
      pos: target.clone().add(dir.clone().multiplyScalar(d)),
      target: target
    };
  }

  function setView(name, instant) {
    currentView = VIEW_ANGLES[name] ? name : 'angle';
    userMoved = false;
    stopCameraAnim();
    var f = frameFor(currentView);
    if (!f) return;
    if (instant) {
      camera.position.copy(f.pos);
      controls.target.copy(f.target);
      controls.update();
      return;
    }
    cameraAnim = { from: camera.position.clone(), to: f.pos, tFrom: controls.target.clone(), tTo: f.target, t: 0 };
  }

  function stopCameraAnim() { cameraAnim = null; }

  function toggleAutoRotate(force) {
    autoRotate = (typeof force === 'boolean') ? force : !autoRotate;
    return autoRotate;
  }

  function setRotation(rad) {
    var v = Number(rad);
    if (!isFinite(v)) return spinAngle;
    spinAngle = v;
    if (root) root.rotation.y = v;
    return spinAngle;
  }

  /* Velocidad del giro automático en grados por segundo */
  function setSpinSpeed(degPerSec) {
    var v = Number(degPerSec);
    if (!isFinite(v)) return spinDegPerSec;
    spinDegPerSec = Math.max(0, Math.min(180, v));
    return spinDegPerSec;
  }

  function screenshot() {
    if (!renderer) return '';
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  }

  /* Miniatura cuadrada con fondo de estudio, para la lista de diseños */
  function thumbnail(size) {
    if (!renderer) return '';
    var s = size || 240;
    renderer.render(scene, camera);
    var src = renderer.domElement;
    var c = document.createElement('canvas');
    c.width = c.height = s;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(s * 0.5, s * 0.42, 2, s * 0.5, s * 0.52, s * 0.75);
    g.addColorStop(0, '#1b1710');
    g.addColorStop(0.6, '#0b0b0c');
    g.addColorStop(1, '#050506');
    x.fillStyle = g;
    x.fillRect(0, 0, s, s);
    var k = Math.min(s / src.width, s / src.height);
    x.drawImage(src, (s - src.width * k) / 2, (s - src.height * k) / 2, src.width * k, src.height * k);
    return c.toDataURL('image/jpeg', 0.72);
  }

  function resize() {
    if (!renderer || !holderEl) return;
    var w = holderEl.clientWidth, h = holderEl.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (!userMoved) {
      var f = frameFor(currentView);
      if (f) {
        camera.position.copy(f.pos);
        controls.target.copy(f.target);
        controls.update();
      }
    }
  }

  function animate() {
    raf = requestAnimationFrame(animate);
    if (cameraAnim) {
      cameraAnim.t += (cameraAnim.speed || 0.075);
      var e = 1 - Math.pow(1 - Math.min(1, cameraAnim.t), 3);
      camera.position.lerpVectors(cameraAnim.from, cameraAnim.to, e);
      controls.target.lerpVectors(cameraAnim.tFrom, cameraAnim.tTo, e);
      controls.update();
      if (cameraAnim.t >= 1) cameraAnim = null;
    } else {
      controls.update();
    }
    var ahora = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
    var dt = lastFrameTime ? Math.min(0.08, (ahora - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = ahora;
    if (autoRotate && root) {
      root.rotation.y += spinDegPerSec * Math.PI / 180 * dt;
    }
    if (root) spinAngle = root.rotation.y;
    if (renderer && scene && camera) renderer.render(scene, camera);
  }

  function setLogo(img) {
    logoImage = img || null;
    redrawArt();
  }

  /* ======================================================================
     API pública
     ====================================================================== */
  function artSignature() {
    if (!art.front) return '';
    var ctx2 = art.front.ctx;
    var d;
    try { d = ctx2.getImageData(0, 0, art.front.canvas.width, art.front.canvas.height).data; } catch (e) { return ''; }
    var sum = 0;
    for (var i = 3; i < d.length; i += 943) sum = (sum * 31 + d[i]) % 1000003;
    return String(sum);
  }

  global.KM = {
    init: init,
    update: update,
    setView: setView,
    toggleAutoRotate: toggleAutoRotate,
    setSpinSpeed: setSpinSpeed,
    setRotation: setRotation,
    screenshot: screenshot,
    thumbnail: thumbnail,
    artSignature: artSignature,
    extrasState: function () { return { bag: !!bagGroup, box: !!boxGroup, visible: extrasVisible }; },
    resize: resize,
    setLogo: setLogo,
    redraw: redrawArt,
    setStudio: function (visible) {
      if (studioGroup) studioGroup.visible = !!visible;
    },
    debug: function () {
      var f = frameFor(currentView);
      return {
        cloud: cloud.length / 3,
        aspect: camera.aspect,
        cam: camera.position.toArray().map(function (n) { return +n.toFixed(2); }),
        target: controls.target.toArray().map(function (n) { return +n.toFixed(2); }),
        fitted: f ? f.pos.toArray().map(function (n) { return +n.toFixed(2); }) : null,
        view: currentView,
        spin: spinDegPerSec,
        autoRotate: autoRotate,
        rotationY: root ? +root.rotation.y.toFixed(3) : 0
      };
    },
    get autoRotate() { return autoRotate; }
  };

  global.addEventListener('load', function () {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { redrawArt(); });
    }
  });
})(window);
