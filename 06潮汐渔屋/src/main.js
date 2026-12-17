/* ============================================================
   潮汐渔屋 · Tidal Fisher's Hut
   极简等距微型立体模型 — Three.js r159 / 单文件离线
   ============================================================ */
(function () {
  'use strict';

  // ---------- CONFIG ----------
  const CONFIG = {
    cameraZoom: 1.0,
    subjectPosition: new THREE.Vector3(0, 0, 0),
    mainHeight: 1.5,
    paperTextureStrength: 0.055,
    accentColor: '#A4674F',
    shadowStrength: 1.0,
    autoRotate: false,

    viewHeight: 18.0,
    minViewWidth: 25.0,
    framingX: 1.05,
    framingY: 0.62,
    theta: Math.PI / 4,
    phi: THREE.MathUtils.degToRad(55),
    phiMin: THREE.MathUtils.degToRad(33),
    phiMax: THREE.MathUtils.degToRad(74),
    zoomMin: 0.72,
    zoomMax: 2.0,
    exposure: 1.0
  };

  const COLOR = {
    paper: 0xF4F1E8,
    stone: 0x8A8F8C,
    sand: 0xD8CBB8,
    deepBlue: 0x1F3A4D,
    ink: 0x2B2B2B,
    accent: 0xA4674F,
    wood: 0xB4A68E,
    woodDark: 0x746857,
    woodPale: 0xC9BCA6,
    roof: 0x3C4548,
    offWhite: 0xEFE8D8,
    baseMid: 0xE3DAC8,
    sandWet: 0xC7B7A0,
    grass: 0x7E8473
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- error surface ----------
  function showError(message) {
    const el = document.getElementById('err');
    if (el) {
      el.style.display = 'block';
      el.textContent = '场景加载失败：' + message;
    }
    document.body.dataset.error = '1';
    if (location.search.indexOf('check=1') !== -1) document.title = 'ERROR:' + message;
  }

  window.addEventListener('error', function (e) {
    showError(e.message || 'Unknown error');
  });
  window.addEventListener('unhandledrejection', function (e) {
    showError(e.reason && e.reason.message ? e.reason.message : String(e.reason));
  });

  // ---------- renderer / scene / camera ----------
  const host = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = CONFIG.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label', '潮汐渔屋：半沙半水方形底座上的木板渔屋、木栈桥与小木船的等距微型立体模型');
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.cursor = 'grab';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLOR.paper);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const cameraTarget = new THREE.Vector3(0, 0.55, 0);
  const orbit = {
    theta: CONFIG.theta,
    phi: CONFIG.phi,
    zoom: CONFIG.cameraZoom,
    thetaT: CONFIG.theta,
    phiT: CONFIG.phi,
    zoomT: CONFIG.cameraZoom
  };

  // ---------- CanvasTexture ----------
  function makeCanvas(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  function makePaperTexture() {
    const size = 512;
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#F4F1E8';
    ctx.fillRect(0, 0, size, size);

    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    const amp = CONFIG.paperTextureStrength * 255;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * amp;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);

    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = '#8B8068';
    ctx.lineWidth = 0.6;
    for (let i = 0; i < 620; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 2 + Math.random() * 13;
      const a = (Math.random() - 0.5) * 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(120,108,88,0.08)';
    for (let i = 0; i < 220; i++) {
      const r = Math.random() < 0.85 ? 0.6 : 1.1;
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  function makeWoodTexture() {
    const w = 256;
    const h = 256;
    const c = makeCanvas(256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#C2B49C';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = Math.floor(x / 32) % 2 === 0 ? 'rgba(255,248,235,0.045)' : 'rgba(70,58,42,0.035)';
      ctx.fillRect(x, 0, 32, h);
      ctx.strokeStyle = 'rgba(72,60,44,0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.strokeStyle = '#5E5140';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 460; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 2, y + 8, x - 2, y + 18, x + 1, y + 30);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = '#4D4232';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 9; i++) {
      const y = 24 + Math.random() * (h - 48);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (Math.random() - 0.5) * 4);
      ctx.stroke();
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  const paperTex = makePaperTexture();
  const woodTex = makeWoodTexture();

  // ---------- materials ----------
  const MAT = {
    paper: new THREE.MeshBasicMaterial({ map: paperTex, toneMapped: false }),
    shadow: new THREE.ShadowMaterial({ color: COLOR.ink, opacity: 0.10 }),
    sand: new THREE.MeshStandardMaterial({ color: COLOR.sand, roughness: 1, metalness: 0 }),
    sandWet: new THREE.MeshStandardMaterial({ color: COLOR.sandWet, roughness: 1, metalness: 0 }),
    stone: new THREE.MeshStandardMaterial({ color: COLOR.stone, roughness: 0.95, metalness: 0, flatShading: true }),
    stoneLight: new THREE.MeshStandardMaterial({ color: 0x969B95, roughness: 0.95, metalness: 0, flatShading: true }),
    base: new THREE.MeshStandardMaterial({ color: COLOR.baseMid, roughness: 1, metalness: 0 }),
    offWhite: new THREE.MeshStandardMaterial({ color: COLOR.offWhite, roughness: 1, metalness: 0 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTex, color: 0xFFFFFF, roughness: 0.92, metalness: 0 }),
    woodPale: new THREE.MeshStandardMaterial({ map: woodTex, color: 0xE8DDCA, roughness: 0.92, metalness: 0 }),
    woodDark: new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8A7C68, roughness: 0.95, metalness: 0 }),
    roof: new THREE.MeshStandardMaterial({ color: COLOR.roof, roughness: 0.88, metalness: 0.02, flatShading: true }),
    accent: new THREE.MeshStandardMaterial({ color: COLOR.accent, roughness: 0.9, metalness: 0 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x3F5A68, roughness: 0.35, metalness: 0.05 }),
    water: new THREE.MeshBasicMaterial({ color: COLOR.deepBlue, toneMapped: false }),
    grass: new THREE.MeshStandardMaterial({ color: COLOR.grass, roughness: 1, metalness: 0, side: THREE.DoubleSide }),
    rope: new THREE.LineBasicMaterial({ color: 0x5D5548, transparent: true, opacity: 0.62 })
  };

  const outlineMat = new THREE.LineBasicMaterial({
    color: COLOR.ink,
    transparent: true,
    opacity: 0.3,
    depthWrite: false
  });

  function addOutline(mesh, opacity) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 32);
    const mat = opacity && opacity !== 0.3
      ? new THREE.LineBasicMaterial({ color: COLOR.ink, transparent: true, opacity: opacity, depthWrite: false })
      : outlineMat;
    const line = new THREE.LineSegments(edges, mat);
    line.renderOrder = 1;
    mesh.add(line);
    return line;
  }

  // ---------- scene graph helpers ----------
  const subject = new THREE.Group();
  subject.position.copy(CONFIG.subjectPosition);
  scene.add(subject);

  function addBox(w, h, d, material, x, y, z, parent, outline) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || subject).add(m);
    if (outline !== false) addOutline(m, 0.28);
    return m;
  }

  function addCylinder(rt, rb, h, material, x, y, z, parent, segments) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments || 8), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || subject).add(m);
    return m;
  }

  function addSphere(r, material, x, y, z, parent, detail) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, detail || 10, detail || 8), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    (parent || subject).add(m);
    return m;
  }

  // ---------- paper ground ----------
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), MAT.paper);
  paper.rotation.x = -Math.PI / 2;
  paper.position.y = -0.035;
  scene.add(paper);

  const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), MAT.shadow);
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = -0.02;
  shadowCatcher.receiveShadow = true;
  scene.add(shadowCatcher);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xF8F2E5, 0x99958B, 1.3);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xFFF6E8, 2.05 * CONFIG.shadowStrength);
  dir.position.set(-9, 15, 8);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  dir.shadow.camera.left = -8;
  dir.shadow.camera.right = 8;
  dir.shadow.camera.top = 8;
  dir.shadow.camera.bottom = -8;
  dir.shadow.camera.near = 2;
  dir.shadow.camera.far = 42;
  dir.shadow.bias = -0.0004;
  dir.shadow.normalBias = 0.02;
  scene.add(dir);
  scene.add(dir.target);

  const baseDir = dir.intensity;
  const baseHemi = hemi.intensity;

  // ---------- base ----------
  const plinth = addBox(7.04, 0.16, 7.04, MAT.stone, 0, 0.08, 0, subject, false);
  const body = addBox(6.96, 0.58, 6.96, MAT.base, 0, 0.45, 0, subject, false);
  const cap = addBox(7.0, 0.16, 7.0, MAT.offWhite, 0, 0.82, 0, subject, false);

  const sand = addBox(6.96, 0.10, 3.50, MAT.sand, 0, 0.93, -1.75, subject, false);
  const dampSand = addBox(6.96, 0.018, 0.34, MAT.sandWet, 0, 0.988, -0.16, subject, false);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(6.96, 3.48), MAT.water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.902, 1.75);
  water.receiveShadow = true;
  subject.add(water);

  // ---------- stone sea wall ----------
  const seam = [0, 0.18, 0.1, 0.24, 0.14, 0.2, 0.08, 0.22, 0.16, 0.12, 0.26, 0.1, 0.2, 0.16, 0.22, 0.12];
  let wx = -3.46;
  for (let i = 0; i < seam.length && wx < 3.40; i++) {
    const bw = 0.34 + seam[i] * 0.55;
    const bh = 0.17 + (seam[(i + 4) % seam.length] || 0.1) * 0.32;
    const bd = 0.32 + seam[(i + 7) % seam.length] * 0.25;
    const block = addBox(bw, bh, bd, i % 2 ? MAT.stone : MAT.stoneLight, wx + bw / 2, 0.97 + bh / 2, 0.015 + (seam[i] - 0.15) * 0.05, subject, false);
    block.rotation.y = (seam[(i + 2) % seam.length] - 0.15) * 0.24;
    addOutline(block, 0.26);
    wx += bw + 0.018;
  }

  // ---------- hut ----------
  function makeGablePrism(width, depth, height) {
    const shape = new THREE.Shape();
    shape.moveTo(-depth / 2, 0);
    shape.lineTo(depth / 2, 0);
    shape.lineTo(0, height);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-width / 2, 0, 0);
    return geo;
  }

  const hut = new THREE.Group();
  hut.position.set(-0.68, 0.98, -1.58);
  subject.add(hut);

  const wallH = CONFIG.mainHeight;
  addBox(2.38, 0.18, 2.02, MAT.stone, 0, 0.09, 0, hut, true);
  addBox(2.28, 0.10, 1.92, MAT.woodDark, 0, 0.23, 0, hut, false);
  addBox(2.16, wallH, 1.80, MAT.wood, 0, 0.28 + wallH / 2, 0, hut, true);

  // corner boards
  [-1.05, 1.05].forEach(function (cx) {
    [-0.87, 0.87].forEach(function (cz) {
      addBox(0.075, wallH, 0.075, MAT.woodDark, cx, 0.28 + wallH / 2, cz, hut, false);
    });
  });

  const gable = new THREE.Mesh(makeGablePrism(2.16, 1.80, 0.55), MAT.wood);
  gable.position.y = 0.28 + wallH;
  gable.castShadow = true;
  gable.receiveShadow = true;
  hut.add(gable);
  addOutline(gable, 0.3);

  const roofRise = 0.55;
  const roofRun = 0.90 + 0.14;
  const roofAngle = Math.atan2(roofRise, roofRun);
  const roofSlope = Math.hypot(roofRise, roofRun);
  const roofGeo = new THREE.BoxGeometry(2.64, 0.09, roofSlope + 0.12);
  const roofFront = new THREE.Mesh(roofGeo, MAT.roof);
  roofFront.rotation.x = roofAngle;
  roofFront.position.set(0, 0.28 + wallH + roofRise / 2 + 0.015, roofRun / 2);
  roofFront.castShadow = true;
  roofFront.receiveShadow = true;
  hut.add(roofFront);
  addOutline(roofFront, 0.32);
  const roofBack = roofFront.clone();
  roofBack.rotation.x = -roofAngle;
  roofBack.position.z = -roofRun / 2;
  hut.add(roofBack);
  addOutline(roofBack, 0.32);
  addBox(2.68, 0.075, 0.16, MAT.roof, 0, 0.28 + wallH + roofRise + 0.025, 0, hut, true);

  // chimney
  addBox(0.34, 0.95, 0.34, MAT.accent, 0.56, 0.28 + wallH + 0.44, -0.30, hut, true);
  addBox(0.40, 0.075, 0.40, MAT.woodDark, 0.56, 0.28 + wallH + 0.93, -0.30, hut, false);
  addBox(0.36, 0.022, 0.36, MAT.woodDark, 0.56, 0.28 + wallH + 0.58, -0.30, hut, false);
  addBox(0.36, 0.022, 0.36, MAT.woodDark, 0.56, 0.28 + wallH + 0.78, -0.30, hut, false);

  // door + step
  addBox(0.56, 1.02, 0.05, MAT.offWhite, -0.42, 0.28 + 0.51, 0.905, hut, false);
  addBox(0.44, 0.90, 0.045, MAT.glass, -0.42, 0.28 + 0.45, 0.934, hut, true);
  addSphere(0.022, MAT.stoneLight, -0.24, 0.28 + 0.42, 0.965, hut, 8);
  addBox(0.62, 0.18, 0.30, MAT.stoneLight, -0.42, 0.09, 1.06, hut, true);

  // small window
  addBox(0.44, 0.44, 0.05, MAT.offWhite, 0.55, 1.42, 0.905, hut, false);
  addBox(0.33, 0.33, 0.025, MAT.glass, 0.55, 1.42, 0.934, hut, false);
  addBox(0.35, 0.026, 0.035, MAT.woodDark, 0.55, 1.42, 0.952, hut, false);
  addBox(0.026, 0.35, 0.035, MAT.woodDark, 0.55, 1.42, 0.952, hut, false);

  // fishing gear under the eave
  const gear = new THREE.Group();
  gear.position.set(0.92, 0.28 + wallH, 0.96);
  hut.add(gear);
  addCylinder(0.012, 0.012, 0.52, MAT.woodDark, 0, -0.26, 0, gear, 5);
  addCylinder(0.009, 0.009, 0.34, MAT.woodDark, -0.10, -0.38, 0.02, gear, 5);
  addCylinder(0.009, 0.009, 0.30, MAT.woodDark, 0.09, -0.35, 0.02, gear, 5);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.011, 5, 16), MAT.woodDark);
  hoop.position.set(0, -0.62, 0);
  hoop.rotation.x = 0.1;
  gear.add(hoop);
  addSphere(0.034, MAT.accent, -0.10, -0.43, 0.02, gear, 8);
  addSphere(0.030, MAT.accent, 0.09, -0.40, 0.02, gear, 8);

  // ---------- pier ----------
  const pier = new THREE.Group();
  pier.position.set(0.78, 0, 0);
  subject.add(pier);
  const deckY = 1.055;
  const pierStart = 0.10;
  const pierEnd = 2.94;
  addBox(0.70, 0.035, pierEnd - pierStart, MAT.woodDark, 0, deckY - 0.055, (pierStart + pierEnd) / 2, pier, false);
  let pz = pierStart;
  while (pz < pierEnd) {
    addBox(0.70, 0.055, 0.175, MAT.woodPale, 0, deckY, pz + 0.0875, pier, false);
    pz += 0.19;
  }
  addBox(0.055, 0.10, pierEnd - pierStart, MAT.woodDark, -0.37, deckY - 0.09, (pierStart + pierEnd) / 2, pier, false);
  addBox(0.055, 0.10, pierEnd - pierStart, MAT.woodDark, 0.37, deckY - 0.09, (pierStart + pierEnd) / 2, pier, false);
  [0.36, 1.15, 1.95, 2.76].forEach(function (z) {
    [-0.28, 0.28].forEach(function (x) {
      addCylinder(0.05, 0.058, 0.78, MAT.woodPale, x, 0.64, z, pier, 7);
    });
  });
  addBox(0.72, 0.045, 0.065, MAT.woodDark, 0, 0.72, 1.15, pier, false);
  addBox(0.72, 0.045, 0.065, MAT.woodDark, 0, 0.72, 2.76, pier, false);
  [[-0.30, 0.36], [0.30, 0.36], [-0.30, 2.68], [0.30, 2.68]].forEach(function (p) {
    addCylinder(0.035, 0.04, 0.34, MAT.woodDark, p[0], 1.11, p[1], pier, 6);
  });
  const pierEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.70, 0.10, pierEnd - pierStart)),
    outlineMat
  );
  pierEdges.position.set(0, deckY - 0.045, (pierStart + pierEnd) / 2);
  pier.add(pierEdges);

  // ---------- boat ----------
  let boat;
  function buildBoat() {
    const g = new THREE.Group();
    g.position.set(2.10, 0.80, 2.02);
    g.scale.setScalar(1.1);
    subject.add(g);
    const s = new THREE.Shape();
    s.moveTo(-0.30, 0.88);
    s.lineTo(0.30, 0.88);
    s.lineTo(0.38, 0.42);
    s.lineTo(0.37, -0.44);
    s.quadraticCurveTo(0.31, -0.84, 0, -0.98);
    s.quadraticCurveTo(-0.31, -0.84, -0.37, -0.44);
    s.lineTo(-0.38, 0.42);
    s.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(s, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      bevelSegments: 1,
      curveSegments: 8
    });
    hullGeo.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, MAT.woodPale);
    hull.castShadow = true;
    hull.receiveShadow = true;
    g.add(hull);
    addOutline(hull, 0.32);
    const innerGeo = new THREE.ShapeGeometry(s, 8);
    innerGeo.scale(0.82, 0.84, 1);
    innerGeo.rotateX(-Math.PI / 2);
    const inner = new THREE.Mesh(innerGeo, MAT.glass);
    inner.position.y = 0.224;
    g.add(inner);
    addBox(0.60, 0.045, 0.12, MAT.woodDark, 0, 0.20, -0.20, g, false);
    addBox(0.60, 0.045, 0.12, MAT.woodDark, 0, 0.20, 0.28, g, false);
    const oar = addCylinder(0.016, 0.016, 0.92, MAT.woodDark, -0.15, 0.24, 0.02, g, 6);
    oar.rotation.x = Math.PI / 2;
    addBox(0.11, 0.015, 0.20, MAT.woodDark, -0.15, 0.24, 0.48, g, false);
    // outboard motor
    addBox(0.20, 0.18, 0.24, MAT.roof, 0, 0.24, -0.90, g, false);
    addBox(0.22, 0.055, 0.26, MAT.accent, 0, 0.355, -0.90, g, false);
    addBox(0.06, 0.10, 0.06, MAT.roof, 0, 0.35, -0.86, g, false);
    addCylinder(0.022, 0.024, 0.40, MAT.roof, 0, 0.02, -1.00, g, 6);
    addBox(0.09, 0.09, 0.16, MAT.roof, 0, -0.18, -1.03, g, false);
    return g;
  }
  boat = buildBoat();

  // mooring line from bow to the pier
  (function () {
    const points = [
      new THREE.Vector3(2.08, 1.02, 2.98),
      new THREE.Vector3(1.65, 0.96, 2.88),
      new THREE.Vector3(1.10, 0.99, 2.76)
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geo, MAT.rope);
    subject.add(line);
  })();

  // ---------- crates, barrels, floats, grass ----------
  function makeCrate(x, z, s, rot) {
    const g = new THREE.Group();
    g.position.set(x, 0.98, z);
    g.rotation.y = rot;
    subject.add(g);
    addBox(s, s, s, MAT.woodPale, 0, s / 2, 0, g, true);
    addBox(s + 0.012, 0.028, s + 0.012, MAT.woodDark, 0, s * 0.26, 0, g, false);
    addBox(s + 0.012, 0.028, s + 0.012, MAT.woodDark, 0, s * 0.74, 0, g, false);
    return g;
  }
  makeCrate(0.52, -0.72, 0.42, 0.18);
  makeCrate(1.02, -0.92, 0.34, -0.22);

  function makeBarrel(x, z, s) {
    const g = new THREE.Group();
    g.position.set(x, 0.98, z);
    subject.add(g);
    const pts = [
      new THREE.Vector2(0.145, 0),
      new THREE.Vector2(0.185, 0.08),
      new THREE.Vector2(0.196, 0.23),
      new THREE.Vector2(0.185, 0.38),
      new THREE.Vector2(0.145, 0.46)
    ];
    const geo = new THREE.LatheGeometry(pts, 10);
    geo.scale(s, s, s);
    const m = new THREE.Mesh(geo, MAT.woodDark);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    addOutline(m, 0.28);
    [0.10, 0.36].forEach(function (h) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.193 * s, 0.010 * s, 4, 16), MAT.stone);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = h * s;
      g.add(hoop);
    });
    return g;
  }
  makeBarrel(1.62, -0.35, 1.0);
  makeBarrel(1.92, -0.62, 0.78);

  (function buildFloatPole() {
    const g = new THREE.Group();
    g.position.set(-2.62, 0.98, 0.02);
    g.rotation.z = 0.035;
    subject.add(g);
    addCylinder(0.028, 0.036, 1.68, MAT.woodDark, 0, 0.84, 0, g, 6);
    addBox(0.62, 0.035, 0.035, MAT.woodDark, 0.20, 1.54, 0, g, false);
    [0.04, 0.26, 0.46].forEach(function (x, i) {
      addCylinder(0.004, 0.004, 0.30 + i * 0.06, MAT.woodDark, x, 1.38 - i * 0.03, 0, g, 4);
      addSphere(0.038, MAT.accent, x, 1.20 - i * 0.08, 0, g, 8);
    });
  })();

  function makeGrass(x, z, s) {
    const g = new THREE.Group();
    g.position.set(x, 0.98, z);
    g.rotation.y = Math.random() * Math.PI;
    subject.add(g);
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.24 + Math.random() * 0.14, 3), MAT.grass);
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.10 * s;
      blade.position.set(Math.cos(a) * r, 0.13 * s, Math.sin(a) * r);
      blade.rotation.z = (Math.random() - 0.5) * 0.42;
      blade.rotation.x = (Math.random() - 0.5) * 0.30;
      blade.scale.setScalar(s);
      g.add(blade);
    }
    return g;
  }
  makeGrass(-2.62, 0.18, 1.0);
  makeGrass(-2.10, -2.55, 0.9);
  makeGrass(2.30, -2.52, 0.85);

  // a few stepping stones from the door toward the pier
  [[-0.72, -0.16], [-0.30, 0.10], [0.12, 0.30]].forEach(function (p) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.035, 7), MAT.stoneLight);
    st.position.set(p[0], 0.995, p[1]);
    st.castShadow = true;
    st.receiveShadow = true;
    subject.add(st);
    addOutline(st, 0.22);
  });

  // scattered pebbles
  [[-1.9, 0.9, 0.10], [-3.1, -1.9, 0.13], [2.75, -1.8, 0.09], [2.55, 0.55, 0.07], [0.1, -2.9, 0.12]].forEach(function (p) {
    const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(p[2], 0), MAT.stone);
    peb.position.set(p[0], 0.99 + p[2] * 0.5, p[1]);
    peb.scale.y = 0.62;
    peb.rotation.y = Math.random() * Math.PI;
    peb.castShadow = true;
    peb.receiveShadow = true;
    subject.add(peb);
  });

  // ---------- ripples ----------
  const ripples = [];
  function addRipple(x, z, rx, rz, opacity, speed) {
    const curve = new THREE.EllipseCurve(0, 0, rx, rz, 0, Math.PI * 2, false, 0);
    const pts = curve.getPoints(64).map(function (p) { return new THREE.Vector3(p.x, 0, p.y); });
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0xDDE7E9,
      transparent: true,
      opacity: opacity,
      depthWrite: false
    });
    const line = new THREE.LineLoop(geo, mat);
    line.position.set(x, 0.906, z);
    line.renderOrder = 2;
    subject.add(line);
    ripples.push({ mesh: line, base: opacity, phase: Math.random() * Math.PI * 2, speed: speed || 0.4 });
  }
  addRipple(0.50, 0.50, 0.22, 0.10, 0.30, 0.32);
  addRipple(1.05, 1.34, 0.30, 0.14, 0.25, 0.26);
  addRipple(0.50, 2.30, 0.28, 0.13, 0.28, 0.30);
  addRipple(1.10, 2.82, 0.20, 0.09, 0.24, 0.35);
  addRipple(2.08, 1.28, 0.34, 0.16, 0.24, 0.22);
  addRipple(2.55, 2.62, 0.50, 0.22, 0.18, 0.18);
  addRipple(-1.20, 1.80, 0.52, 0.24, 0.16, 0.16);

  // long, quiet tide lines
  (function () {
    const mat = new THREE.LineBasicMaterial({ color: 0xC9D7DA, transparent: true, opacity: 0.16, depthWrite: false });
    for (let i = 0; i < 2; i++) {
      const pts = [];
      for (let x = -3.2; x <= 3.2; x += 0.25) {
        pts.push(new THREE.Vector3(x, 0.905, 1.15 + i * 0.72 + Math.sin(x * 1.4 + i) * 0.045));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 2;
      subject.add(line);
    }
  })();

  // ---------- camera controls ----------
  const el = renderer.domElement;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function resetView() {
    orbit.thetaT = CONFIG.theta;
    orbit.phiT = CONFIG.phi;
    orbit.zoomT = CONFIG.cameraZoom;
  }

  el.addEventListener('pointerdown', function (e) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    el.style.cursor = 'grabbing';
    if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
  });

  el.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    orbit.thetaT -= dx * 0.0045;
    orbit.phiT = clamp(orbit.phiT - dy * 0.004, CONFIG.phiMin, CONFIG.phiMax);
  });

  function endDrag(e) {
    dragging = false;
    el.style.cursor = 'grab';
    if (e && el.releasePointerCapture && el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    orbit.zoomT = clamp(orbit.zoomT * Math.exp(-e.deltaY * 0.0012), CONFIG.zoomMin, CONFIG.zoomMax);
  }, { passive: false });

  el.addEventListener('dblclick', resetView);

  // ---------- resize ----------
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    const vh = Math.max(CONFIG.viewHeight, CONFIG.minViewWidth / aspect);
    const vw = vh * aspect;
    camera.left = -vw / 2 + CONFIG.framingX;
    camera.right = vw / 2 + CONFIG.framingX;
    camera.top = vh / 2 + CONFIG.framingY;
    camera.bottom = -vh / 2 + CONFIG.framingY;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- animate ----------
  const clock = new THREE.Clock();
  let firstFrame = true;
  const boatBaseY = boat.position.y;

  function updateCamera() {
    const offset = new THREE.Vector3().setFromSphericalCoords(42, orbit.phi, orbit.theta);
    camera.position.copy(cameraTarget).add(offset);
    camera.lookAt(cameraTarget);
    camera.zoom = orbit.zoom;
    camera.updateProjectionMatrix();
  }
  updateCamera();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (CONFIG.autoRotate) orbit.thetaT += dt * 0.055;
    const damp = Math.min(1, dt * 7.5);
    orbit.theta += (orbit.thetaT - orbit.theta) * damp;
    orbit.phi += (orbit.phiT - orbit.phi) * damp;
    orbit.zoom += (orbit.zoomT - orbit.zoom) * damp;
    updateCamera();

    const motion = reduceMotion ? 0.18 : 1;
    boat.position.y = boatBaseY + Math.sin(t * 0.55) * 0.012 * motion;
    boat.rotation.z = Math.sin(t * 0.62 + 1.1) * 0.008 * motion;
    boat.rotation.x = Math.sin(t * 0.47 + 0.4) * 0.004 * motion;

    for (let i = 0; i < ripples.length; i++) {
      const r = ripples[i];
      const pulse = 1 + Math.sin(t * r.speed + r.phase) * 0.018 * motion;
      r.mesh.scale.set(pulse, 1, pulse);
      r.mesh.material.opacity = r.base * (0.82 + 0.18 * Math.sin(t * r.speed + r.phase));
    }

    if (!reduceMotion) {
      const breath = 0.5 + 0.5 * Math.sin(t * 0.45);
      dir.intensity = baseDir * (0.985 + 0.03 * breath);
      hemi.intensity = baseHemi * (0.99 + 0.015 * breath);
    }

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      document.body.dataset.ready = '1';
      if (location.search.indexOf('check=1') !== -1) {
        document.title = 'READY r=' + document.body.dataset.ready + ' e=' + (document.body.dataset.error || 'none') + ' c=' + renderer.domElement.width + 'x' + renderer.domElement.height + ' res=' + performance.getEntriesByType('resource').length;
      }
    }
  }

  try {
    animate();
  } catch (err) {
    showError(err && err.message ? err.message : String(err));
  }
})();
