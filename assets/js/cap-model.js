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
  var cameraAnim = null;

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
    renderer.toneMappingExposure = 1.0;
    holder.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.target.set(0, 0.16, 0.05);
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.7;
    controls.addEventListener('start', function () { userMoved = true; });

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
    scene.add(new THREE.AmbientLight(0xffffff, 0.36));
    scene.add(new THREE.HemisphereLight(0xf6f1e4, 0x080808, 0.28));

    var key = new THREE.DirectionalLight(0xfffdf6, 1.3);
    key.position.set(2.6, 5.2, 4.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 16;
    key.shadow.camera.left = -3;
    key.shadow.camera.right = 3;
    key.shadow.camera.top = 3;
    key.shadow.camera.bottom = -3;
    key.shadow.bias = -0.0008;
    scene.add(key);

    var rim = new THREE.SpotLight(0xf2d98a, 0.95, 22, Math.PI / 4, 0.95, 1.6);
    rim.position.set(-4.2, 3.4, -3.6);
    scene.add(rim);

    var rim2 = new THREE.SpotLight(0xf2d98a, 0.45, 18, Math.PI / 3, 1, 1.8);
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
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#000000';
    var step = 17;
    for (var yy = 0; yy < 128; yy += step) {
      for (var xx = 0; xx < 128; xx += step) {
        var ox = ((yy / step) % 2 === 0) ? 0 : step / 2;
        x.beginPath();
        x.arc(xx + ox, yy, 5.8, 0, Math.PI * 2);
        x.fill();
      }
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7, 4);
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
    var lim = 0.55 * R;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var rxz = Math.hypot(x, z);
      var theta = Math.atan2(rxz, y);
      var s = Math.sin(theta);
      var c = Math.cos(theta);
      var k = (s > 1e-6) ? Math.pow(s, 0.80) / s : 0;

      x *= k;
      z *= k;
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
    var s = Math.sin(theta);
    var c = Math.cos(theta);
    var rxz = R * Math.pow(Math.max(s, 0), 0.80);
    var x = Math.sin(az) * rxz;
    var z = Math.cos(az) * rxz * P.depth;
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
    P.sideAz = Math.PI;          // costado derecho
    P.rearAz = Math.PI;          // trasera (azimut π respecto al frente)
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
    var frontPanels = [0, 5];
    for (var i = 0; i < SEGMENTS; i++) {
      var start = Math.PI / 2 + i * SEG_ANGLE;
      var geo = new THREE.SphereGeometry(P.radius, 20, 16, start, SEG_ANGLE + 0.02, 0, Math.PI / 2);
      deform(geo, P);
      var mesh = new THREE.Mesh(geo, frontPanels.indexOf(i) >= 0 ? frontMat : rearMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    }

    /* --- Banda del borde --- */
    var gap = P.arch ? 0.40 : 0;
    var band = ringStrip(P, P.radius * 0.992, 0.05, gap, Math.PI * 2 - gap, bandMat);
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
    for (var e = 0; e < SEGMENTS; e++) {
      var az = (e + 0.5) * SEG_ANGLE;
      var ep = surfacePoint(az, 0.42, P, 1.002);
      var eyeGeo = new THREE.TorusGeometry(0.023, 0.006, 8, 16);
      var eye = new THREE.Mesh(eyeGeo, detailMat);
      eye.position.copy(ep);
      eye.lookAt(0, ep.y, 0);
      root.add(eye);
    }

    /* --- Costuras verticales --- */
    for (var s = 1; s < SEGMENTS; s++) {
      var az2 = s * SEG_ANGLE;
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

    /* --- Visera --- */
    buildVisor(P, fabric, bump, detailMat, stitchMat);

    /* --- Broche trasero --- */
    if (P.arch) buildStrap(P, crownMat);

    /* --- Parches --- */
    buildPatch(P, 'front');
    if (cfg.extras.lateral) buildPatch(P, 'side');
    if (cfg.extras.trasero) buildPatch(P, 'rear');

    root.position.y = -0.34;
    scene.add(root);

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
  function ringStrip(P, radius, height, a0, a1, mat, yTop) {
    var steps = 64;
    var positions = [];
    var uvs = [];
    var indices = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var a = a0 + (a1 - a0) * t;
      var x = Math.sin(a) * radius;
      var z = Math.cos(a) * radius * P.depth;
      var y0 = (typeof yTop === 'number') ? yTop : 0.012;
      positions.push(x, y0, z, x, y0 - height, z);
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
    var NA = 60, NV = 18;
    var r0 = P.radius * 0.985;

    function point(u, v, side) {
      var a = (u * 2 - 1) * A;
      var q = Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2)));
      var len = P.visorLength * Math.pow(q, 0.62);
      var r = r0 + len * v;
      var x = Math.sin(a) * r;
      var z = Math.cos(a) * r * P.depth;
      var y = P.brimY + P.visorTilt * v
        - P.visorCurve * Math.pow(Math.abs(a) / A, 2) * (0.28 + 0.72 * v)
        - P.visorDrop * Math.pow(v, 1.85);
      var th = P.visorThick * (1 - 0.30 * v);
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

    // Borde de la visera: tubo que une las dos caras
    var edgePts = [];
    for (var i = 0; i <= 48; i++) {
      edgePts.push(point(0.05 + (i / 48) * 0.90, 1, 0));
    }
    var edgeCurve = new THREE.CatmullRomCurve3(edgePts);
    var edge = new THREE.Mesh(new THREE.TubeGeometry(edgeCurve, 64, P.visorThick * 0.62, 6, false), topMat);
    edge.castShadow = true;
    root.add(edge);


  }

  function buildStrap(P, crownMat) {
    var strapY = 0.15;
    var strapMat = new THREE.MeshStandardMaterial({
      color: cfg.colors.strap,
      roughness: 0.58,
      metalness: 0.08,
      side: THREE.DoubleSide
    });
    zoneMats.strap.push(strapMat);

    var band = ringStrip(P, P.radius * 0.985, 0.085, Math.PI - 0.34, Math.PI + 0.34, strapMat, strapY);
    root.add(band);

    // Broches metálicos sobre la correa
    var snapMat = new THREE.MeshStandardMaterial({ color: cfg.colors.details, roughness: 0.34, metalness: 0.8 });
    zoneMats.details.push(snapMat);
    [-0.06, 0.06].forEach(function (off) {
      var snap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 14), snapMat);
      snap.rotation.x = Math.PI / 2;
      snap.position.set(off, strapY - 0.03, -P.radius * 0.99 * P.depth);
      root.add(snap);
    });
  }

  /* ======================================================================
     Parches con textura dibujada
     ====================================================================== */
  function buildPatch(P, kind) {
    var geo, mat, mesh, canvasName = kind;

    if (kind === 'front') {
      geo = new THREE.SphereGeometry(P.radius * 1.012, 40, 28, Math.PI / 2 - 0.50, 1.00, 0.56, 0.62);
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
     Actualización (colores / textura)
     ====================================================================== */
  function updateColors() {
    if (!cfg) return;
    zoneMats.crown.forEach(function (m) { m.color.set(cfg.colors.crown); });
    zoneMats.front.forEach(function (m) { m.color.set(cfg.colors.front); });
    zoneMats.visor.forEach(function (m) { m.color.set(cfg.colors.visor); });
    zoneMats.under.forEach(function (m) { m.color.set(cfg.colors.under); });
    zoneMats.details.forEach(function (m) { m.color.set(cfg.colors.details); });
    zoneMats.strap.forEach(function (m) { m.color.set(cfg.colors.strap); });
    if (zoneMats.seam) {
      var seamColor = mix(cfg.colors.crown, cfg.colors.details, 0.14);
      zoneMats.seam.forEach(function (m) { m.color.set(seamColor); });
    }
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
    art.front = makeCanvas(1024, 640);
    art.side = makeCanvas(512, 512);
    art.rear = makeCanvas(1024, 320);
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return { canvas: c, ctx: c.getContext('2d'), tex: tex };
  }

  function redrawArt() {
    if (!cfg || !art.front) return;
    drawFront();
    drawSide();
    drawRear();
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
  function drawEmblem(ctx, kind, color, size, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    var u = size / 100;

    if (kind === 'monograma') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 17 * u;
      ctx.beginPath();
      ctx.moveTo(-38 * u, -50 * u);
      ctx.lineTo(-38 * u, 50 * u);
      ctx.moveTo(-38 * u, 4 * u);
      ctx.lineTo(4 * u, -50 * u);
      ctx.moveTo(-13 * u, -16 * u);
      ctx.lineTo(24 * u, 50 * u);
      ctx.stroke();

      ctx.globalAlpha *= 0.92;
      ctx.lineWidth = 12 * u;
      ctx.beginPath();
      ctx.moveTo(48 * u, -30 * u);
      ctx.lineTo(48 * u, -50 * u);
      ctx.lineTo(6 * u, -50 * u);
      ctx.lineTo(6 * u, 50 * u);
      ctx.lineTo(48 * u, 50 * u);
      ctx.lineTo(48 * u, 4 * u);
      ctx.lineTo(26 * u, 4 * u);
      ctx.stroke();

    } else if (kind === 'corona') {
      var r = 46 * u;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4.6 * u;
      for (var i = 0; i < 8; i++) {
        var a0 = (i / 8) * Math.PI * 2 + 0.12;
        var a1 = a0 + Math.PI * 2 / 8 - 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, r, a0, a1);
        ctx.stroke();
      }
      // ramas
      for (var b = 0; b < 8; b++) {
        var ang = (b / 8) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.lineWidth = 3.4 * u;
        ctx.beginPath();
        ctx.moveTo(r * 0.86, 0);
        ctx.lineTo(r * 1.16, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r * 0.98, -2 * u);
        ctx.lineTo(r * 1.08, -9 * u);
        ctx.stroke();
        ctx.restore();
      }
      // gorra
      ctx.globalAlpha *= 0.95;
      ctx.beginPath();
      ctx.arc(-6 * u, -10 * u, 22 * u, Math.PI, 0);
      ctx.lineTo(34 * u, -10 * u);
      ctx.lineTo(34 * u, -5 * u);
      ctx.lineTo(-28 * u, -5 * u);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      // texto
      ctx.fillStyle = color;
      ctx.font = 'italic 600 ' + Math.round(20 * u) + 'px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KOVANNI', 0, 22 * u);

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
    var scale = cfg.textScale || 1;

    var offX = cfg.placement === 'izquierda' ? -W * 0.19 : cfg.placement === 'derecha' ? W * 0.19 : 0;
    var offY = (cfg.textY || 0) * H * 0.55;
    var cx = W / 2 + offX;
    var cy = H / 2 + offY;

    // Parche PVC: fondo con borde
    if (style === 'pvc') {
      var pw = W * 0.50 * scale, ph = H * 0.62 * scale;
      ctx.save();
      ctx.translate(cx, cy - H * 0.03);
      ctx.shadowColor = 'rgba(0,0,0,.6)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 26);
      ctx.fillStyle = shade(cfg.colors.front, 0.10);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 5;
      ctx.strokeStyle = thread;
      ctx.stroke();
      ctx.restore();
    }

    var emblemSize = H * (hasText ? 0.34 : 0.52) * scale;
    var emblemCy = hasText ? cy - H * 0.16 * scale : cy;

    if (hasEmblem) {
      if (cfg.emblem === 'custom' && logoImage) {
        styled(ctx, style, thread, function (col) {
          var maxW = W * 0.46 * scale;
          var ratio = Math.min(maxW / logoImage.width, (H * 0.42 * scale) / logoImage.height);
          var dw = logoImage.width * ratio, dh = logoImage.height * ratio;
          ctx.save();
          ctx.globalAlpha = 0.98;
          ctx.drawImage(logoImage, cx - dw / 2, emblemCy - dh / 2, dw, dh);
          ctx.restore();
        });
      } else if (cfg.emblem !== 'custom') {
        styled(ctx, style, thread, function (col) {
          drawEmblem(ctx, cfg.emblem, col, emblemSize, cx, emblemCy);
        });
      }
    }

    if (hasText) {
      var txt = cfg.text.trim();
      if (fontUpper(cfg.font)) txt = txt.toUpperCase();
      var px = H * (hasEmblem ? 0.145 : 0.22) * scale;
      var ty = hasEmblem ? cy + H * 0.24 * scale : cy;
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

    c.tex.needsUpdate = true;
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

    var size = H * 0.92;
    var cx = W / 2, cy = H / 2;

    if (style === 'pvc') {
      var pw = W * 0.86, ph = H * 0.86;
      ctx.save();
      ctx.translate(cx, cy);
      roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 34);
      ctx.fillStyle = shade(cfg.colors.front, 0.10);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = cfg.thread;
      ctx.stroke();
      ctx.restore();
    }

    styled(ctx, style, cfg.thread, function (col) {
      drawEmblem(ctx, em, col, size, cx, cy);
    });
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

    d = Math.max(2.0, Math.min(9.0, d * 1.02));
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

  function screenshot() {
    if (!renderer) return '';
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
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
      cameraAnim.t += 0.075;
      var e = 1 - Math.pow(1 - Math.min(1, cameraAnim.t), 3);
      camera.position.lerpVectors(cameraAnim.from, cameraAnim.to, e);
      controls.target.lerpVectors(cameraAnim.tFrom, cameraAnim.tTo, e);
      controls.update();
      if (cameraAnim.t >= 1) cameraAnim = null;
    } else {
      controls.update();
    }
    if (autoRotate && root) root.rotation.y += 0.006;
    if (renderer && scene && camera) renderer.render(scene, camera);
  }

  function setLogo(img) {
    logoImage = img || null;
    redrawArt();
  }

  /* ======================================================================
     API pública
     ====================================================================== */
  global.KM = {
    init: init,
    update: update,
    setView: setView,
    toggleAutoRotate: toggleAutoRotate,
    screenshot: screenshot,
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
        view: currentView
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
