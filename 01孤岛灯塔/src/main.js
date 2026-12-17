/* 孤岛灯塔 · 极简等距微型立体模型 */
(function () {
  'use strict';

  // ===== CONFIG =====
  const CONFIG = {
    colors: {
      paper: 0xf4f1e8,
      stone: 0x8a8f8c,
      sand: 0xd8cbb8,
      sea: 0x1f3a4d,
      ink: 0x2b2b2b,
      lamp: 0xe9c9a3
    },
    camera: {
      viewSize: 19,
      minViewWidth: 14,
      theta: Math.PI / 4,
      phi: THREE.MathUtils.degToRad(55),
      phiMin: THREE.MathUtils.degToRad(32),
      phiMax: THREE.MathUtils.degToRad(75),
      zoomMin: 0.72,
      zoomMax: 1.9,
      offsetX: 0.045,
      offsetY: 0.03,
      distance: 30
    },
    base: { size: 7, height: 0.9 },
    island: { radiusLow: 2.95, radiusHigh: 1.8, lowTop: 1.23, highTop: 1.78 },
    lighthouse: { x: -0.28, z: -0.55, bodyHeight: 3.0, radiusBottom: 0.4, radiusTop: 0.255 },
    house: { x: 1.0, z: 0.12 },
    motion: { lampBase: 0.5, lampAmp: 0.12, waterSpeed: 0.0018 },
    autoRotate: false,
    exposure: 0.94
  };

  const PALETTE = CONFIG.colors;
  const UP = new THREE.Vector3(0, 1, 0);
  let renderer, scene, camera;
  let paperTex, waterTex, ringMat, lampMat, lampLight;
  let orbit, goal, viewSize, baseCenter;
  const clock = new THREE.Clock();
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;

  const matWhite = new THREE.MeshStandardMaterial({ color: PALETTE.paper, roughness: 0.88, metalness: 0 });
  const matStone = new THREE.MeshStandardMaterial({ color: PALETTE.stone, roughness: 0.94, metalness: 0 });
  const matSand = new THREE.MeshStandardMaterial({ color: PALETTE.sand, roughness: 0.95, metalness: 0 });
  const matSea = new THREE.MeshStandardMaterial({ color: PALETTE.sea, roughness: 0.82, metalness: 0 });
  const matInk = new THREE.MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.8, metalness: 0 });
  const lineMat = new THREE.LineBasicMaterial({ color: PALETTE.ink, transparent: true, opacity: 0.3, depthWrite: false });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function addOutline(mesh, threshold) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, threshold || 24);
    const line = new THREE.LineSegments(edges, lineMat);
    line.renderOrder = 2;
    mesh.add(line);
  }

  // ===== renderer =====
  function setupRenderer() {
    const stage = document.getElementById('stage');
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = CONFIG.exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', '孤岛灯塔等距微缩模型：深蓝海面上的岩石小岛、白色灯塔、小守屋与折线石阶');
    stage.appendChild(renderer.domElement);
  }

  // ===== scene / camera =====
  function setupScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(PALETTE.paper);
  }

  function setupCamera() {
    camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 80);
    orbit = { theta: CONFIG.camera.theta, phi: CONFIG.camera.phi, zoom: 1 };
    goal = { theta: orbit.theta, phi: orbit.phi, zoom: 1 };
    baseCenter = new THREE.Vector3(0, 2.3, 0);
  }

  // ===== lights =====
  function setupLights() {
    scene.add(new THREE.HemisphereLight(0xfff6e8, PALETTE.sand, 1.05));
    const key = new THREE.DirectionalLight(0xfff2df, 2.2);
    key.position.set(-7.5, 13, 8);
    key.target.position.set(0, 0.8, 0);
    key.castShadow = true;
    const mapSize = window.innerWidth < 760 ? 1024 : 2048;
    key.shadow.mapSize.set(mapSize, mapSize);
    key.shadow.camera.left = -7;
    key.shadow.camera.right = 7;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 35;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    key.shadow.radius = 2.5;
    scene.add(key);
    scene.add(key.target);
  }

  // ===== paperTexture =====
  function makePaperTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#F4F1E8';
    ctx.fillRect(0, 0, size, size);
    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 10;
      const warm = (Math.random() - 0.5) * 2.4;
      data[i] = clamp(data[i] + n + warm, 0, 255);
      data[i + 1] = clamp(data[i + 1] + n, 0, 255);
      data[i + 2] = clamp(data[i + 2] + n - warm, 0, 255);
    }
    ctx.putImageData(img, 0, 0);
    ctx.globalAlpha = 0.07;
    for (let i = 0; i < 230; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 6 + Math.random() * 26;
      const ang = Math.random() * Math.PI;
      ctx.strokeStyle = Math.random() < 0.5 ? '#8A7E6A' : '#FFFFFF';
      ctx.lineWidth = 0.5 + Math.random() * 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = '#6F6555';
    for (let i = 0; i < 90; i++) ctx.fillRect(Math.random() * size, Math.random() * size, 0.8, 0.8);
    ctx.globalAlpha = 1;
    paperTex = new THREE.CanvasTexture(canvas);
    paperTex.wrapS = paperTex.wrapT = THREE.RepeatWrapping;
    paperTex.repeat.set(10, 10);
    paperTex.colorSpace = THREE.SRGBColorSpace;
    paperTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return paperTex;
  }

  function makeWaterTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1F3A4D';
    ctx.fillRect(0, 0, size, size);
    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 4;
      data[i] = clamp(data[i] + n, 0, 255);
      data[i + 1] = clamp(data[i + 1] + n, 0, 255);
      data[i + 2] = clamp(data[i + 2] + n * 1.4, 0, 255);
    }
    ctx.putImageData(img, 0, 0);
    ctx.globalAlpha = 0.045;
    ctx.strokeStyle = '#F4F1E8';
    for (let i = 0; i < 42; i++) {
      const y = Math.random() * size;
      ctx.lineWidth = 0.6 + Math.random();
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + 2, size * 0.7, y - 2, size, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ===== base =====
  function buildBase() {
    const group = new THREE.Group();
    group.name = 'base';
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.16, 0.1, 7.16), matStone);
    plinth.position.y = 0.05;
    const body = new THREE.Mesh(new THREE.BoxGeometry(7, 0.72, 7), matSand);
    body.position.y = 0.46;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(7.04, 0.08, 7.04), matStone);
    rim.position.y = 0.86;
    const groove = new THREE.Mesh(new THREE.BoxGeometry(7.01, 0.018, 7.01), matStone);
    groove.position.y = 0.7;
    [plinth, body, rim, groove].forEach(function (mesh) {
      mesh.castShadow = mesh !== groove;
      mesh.receiveShadow = true;
      group.add(mesh);
      if (mesh !== groove) addOutline(mesh, 20);
    });
    scene.add(group);

    waterTex = makeWaterTexture();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 6.9), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.78, metalness: 0 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.902;
    water.receiveShadow = true;
    scene.add(water);

    ringMat = new THREE.MeshBasicMaterial({ color: PALETTE.sand, transparent: true, opacity: 0.15, depthWrite: false });
    [3.08, 3.36].forEach(function (r) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.014, 64), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0.15, 0.906, 0.05);
      scene.add(ring);
    });
  }

  // ===== island =====
  function irregularShape(radius, segments, seed) {
    const shape = new THREE.Shape();
    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2;
      const n = Math.sin(seed + i * 12.9898) * 43758.5453;
      const jitter = (n - Math.floor(n) - 0.5) * 0.14;
      const r = radius * (1 + jitter);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  function tier(radius, depth, y, seed, segments) {
    const geo = new THREE.ExtrudeGeometry(irregularShape(radius, segments, seed), { depth: depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, [matSand, matStone]);
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addOutline(mesh, 18);
    return mesh;
  }

  function buildIsland() {
    const island = new THREE.Group();
    island.name = 'island';
    island.position.set(0.15, 0, 0.05);
    island.add(tier(CONFIG.island.radiusLow, 0.55, 0.68, 4.2, 10));
    island.add(tier(CONFIG.island.radiusHigh, 0.55, CONFIG.island.lowTop, 9.1, 8));
    buildLighthouse(island);
    buildHouse(island);
    buildStairs(island);
    buildRocks(island);
    scene.add(island);
  }

  // ===== lighthouse =====
  function buildLighthouse(parent) {
    const lh = new THREE.Group();
    lh.name = 'lighthouse';
    lh.position.set(CONFIG.lighthouse.x, CONFIG.island.highTop, CONFIG.lighthouse.z);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.12, 16), matStone);
    pad.position.y = 0.06;
    pad.castShadow = true;
    pad.receiveShadow = true;
    addOutline(pad, 24);
    lh.add(pad);

    const height = CONFIG.lighthouse.bodyHeight;
    const rTop = CONFIG.lighthouse.radiusTop;
    const rBottom = CONFIG.lighthouse.radiusBottom;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, height, 20, 1), matWhite);
    tower.position.y = 0.12 + height / 2;
    tower.castShadow = true;
    tower.receiveShadow = true;
    addOutline(tower, 30);
    lh.add(tower);

    [0.9, 2.0].forEach(function (h) {
      const t = h / height;
      const r = rBottom + (rTop - rBottom) * t;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.045, 20), matStone);
      band.position.y = 0.12 + h;
      band.castShadow = true;
      lh.add(band);
    });

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.4, 0.035), matSea);
    door.position.set(0, 0.32, 0.395);
    lh.add(door);
    const windowHigh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.03), matSea);
    windowHigh.position.set(0, 1.72, 0.345);
    lh.add(windowHigh);

    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.09, 20), matStone);
    gallery.position.y = 0.12 + height + 0.045;
    gallery.castShadow = true;
    addOutline(gallery, 22);
    lh.add(gallery);

    const rail = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.011, 4, 24), matInk);
    rail.rotation.x = -Math.PI / 2;
    rail.position.y = 0.12 + height + 0.3;
    lh.add(rail);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 4), matInk);
      post.position.set(Math.cos(a) * 0.44, 0.12 + height + 0.18, Math.sin(a) * 0.44);
      lh.add(post);
    }

    lampMat = new THREE.MeshStandardMaterial({ color: PALETTE.paper, emissive: PALETTE.lamp, emissiveIntensity: CONFIG.motion.lampBase, roughness: 0.55, metalness: 0 });
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.38, 12), lampMat);
    lantern.position.y = 0.12 + height + 0.28;
    lantern.castShadow = true;
    addOutline(lantern, 30);
    lh.add(lantern);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.42, 10), matStone);
    roof.position.y = 0.12 + height + 0.68;
    roof.castShadow = true;
    addOutline(roof, 30);
    lh.add(roof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), matInk);
    finial.position.y = 0.12 + height + 0.92;
    lh.add(finial);

    lampLight = new THREE.PointLight(PALETTE.lamp, 0.22, 3.2, 2);
    lampLight.position.y = 0.12 + height + 0.28;
    lh.add(lampLight);
    parent.add(lh);
  }

  // ===== keeper house =====
  function buildHouse(parent) {
    const house = new THREE.Group();
    house.name = 'keeper-house';
    house.position.set(CONFIG.house.x, CONFIG.island.highTop, CONFIG.house.z);
    house.rotation.y = 0.12;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.76), matWhite);
    body.position.y = 0.26;
    body.castShadow = true;
    body.receiveShadow = true;
    addOutline(body, 20);
    house.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.38, 4), matStone);
    roof.position.y = 0.71;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.82, 1, 0.68);
    roof.castShadow = true;
    addOutline(roof, 20);
    house.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.03), matSea);
    door.position.set(0, 0.16, 0.395);
    house.add(door);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.025), lampMat || matWhite);
    glow.position.set(-0.27, 0.34, 0.39);
    house.add(glow);
    parent.add(house);
  }

  // ===== stairs =====
  function buildStairs(parent) {
    const path = [{ x: 2.35, z: 1.7 }, { x: 1.75, z: 1.62 }, { x: 1.28, z: 0.92 }, { x: 0.12, z: 0.22 }];
    const lengths = [];
    let total = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const d = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z);
      lengths.push(d);
      total += d;
    }
    const steps = 13;
    const railPoints = [];
    for (let i = 0; i < steps; i++) {
      const dist = (i + 0.5) / steps * total;
      let acc = 0;
      let seg = 0;
      while (seg < lengths.length - 1 && dist > acc + lengths[seg]) { acc += lengths[seg]; seg++; }
      const t = (dist - acc) / lengths[seg];
      const x = path[seg].x + (path[seg + 1].x - path[seg].x) * t;
      const z = path[seg].z + (path[seg + 1].z - path[seg].z) * t;
      const dx = path[seg + 1].x - path[seg].x;
      const dz = path[seg + 1].z - path[seg].z;
      const y = CONFIG.island.lowTop + (CONFIG.island.highTop - CONFIG.island.lowTop) * (i + 1) / steps;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.24), matSand);
      step.position.set(x, y - 0.0375, z);
      step.rotation.y = Math.atan2(dx, dz);
      step.castShadow = true;
      step.receiveShadow = true;
      parent.add(step);
      if (i % 3 === 1) railPoints.push({ x: x + 0.3, z: z + 0.08, y: y });
    }
    railPoints.forEach(function (p) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.18, 0.024), matStone);
      post.position.set(p.x, p.y + 0.09, p.z);
      post.castShadow = true;
      parent.add(post);
    });
    for (let i = 0; i < railPoints.length - 1; i++) {
      const a = railPoints[i];
      const b = railPoints[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, len), matInk);
      bar.position.set((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.18, (a.z + b.z) / 2);
      bar.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      parent.add(bar);
    }
  }

  // ===== rocks =====
  function buildRocks(parent) {
    const rocks = [
      { x: 2.95, z: 1.35, s: 0.24, water: true, sand: false },
      { x: -2.95, z: 2.1, s: 0.3, water: true, sand: true },
      { x: 2.55, z: -2.5, s: 0.2, water: true, sand: false },
      { x: -2.3, z: 1.45, s: 0.26, terrace: true, sand: false },
      { x: 2.45, z: 0.1, s: 0.19, terrace: true, sand: true },
      { x: -1.25, z: 0.9, s: 0.15, high: true, sand: false }
    ];
    rocks.forEach(function (r) {
      const geo = new THREE.IcosahedronGeometry(r.s, 0);
      const mesh = new THREE.Mesh(geo, r.sand ? matSand : matStone);
      mesh.rotation.set(Math.random() * 0.6, Math.random() * Math.PI, Math.random() * 0.5);
      mesh.scale.y = 0.72;
      const baseY = r.water ? 0.9 : (r.high ? CONFIG.island.highTop : CONFIG.island.lowTop);
      mesh.position.set(r.x, baseY + r.s * 0.28, r.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      addOutline(mesh, 12);
      parent.add(mesh);
    });
  }

  // ===== controls =====
  function setupControls() {
    const el = renderer.domElement;
    const pointers = new Map();
    let drag = null;
    let pinch = 0;
    function pinchDistance() {
      const pts = Array.from(pointers.values());
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
    el.addEventListener('pointerdown', function (e) {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY };
      else { drag = null; pinch = pinchDistance(); }
    });
    el.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const d = pinchDistance();
        if (pinch > 0 && d > 0) goal.zoom = clamp(goal.zoom * (d / pinch), CONFIG.camera.zoomMin, CONFIG.camera.zoomMax);
        pinch = d;
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      goal.theta -= dx * 0.005;
      goal.phi = clamp(goal.phi + dy * 0.0035, CONFIG.camera.phiMin, CONFIG.camera.phiMax);
    });
    function endPointer(e) {
      pointers.delete(e.pointerId);
      pinch = 0;
      if (pointers.size === 1) {
        const only = Array.from(pointers.values())[0];
        drag = { x: only.x, y: only.y };
      } else if (pointers.size === 0) {
        drag = null;
      }
    }
    el.addEventListener('pointerup', endPointer);
    el.addEventListener('pointercancel', endPointer);
    el.addEventListener('wheel', function (e) {
      e.preventDefault();
      goal.zoom = clamp(goal.zoom * Math.exp(-e.deltaY * 0.0012), CONFIG.camera.zoomMin, CONFIG.camera.zoomMax);
    }, { passive: false });
    el.addEventListener('dblclick', function () {
      goal.theta = CONFIG.camera.theta;
      goal.phi = CONFIG.camera.phi;
      goal.zoom = 1;
    });
  }

  // ===== resize =====
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    viewSize = Math.max(CONFIG.camera.viewSize, CONFIG.camera.minViewWidth / aspect);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    camera.left = -viewSize * aspect / 2;
    camera.right = viewSize * aspect / 2;
    camera.top = viewSize / 2;
    camera.bottom = -viewSize / 2;
    camera.updateProjectionMatrix();
  }

  function updateCamera(dt) {
    const k = 1 - Math.exp(-dt * 10);
    orbit.theta += (goal.theta - orbit.theta) * k;
    orbit.phi += (goal.phi - orbit.phi) * k;
    orbit.zoom += (goal.zoom - orbit.zoom) * k;
    const sinPhi = Math.sin(orbit.phi);
    const dir = new THREE.Vector3(sinPhi * Math.sin(orbit.theta), Math.cos(orbit.phi), sinPhi * Math.cos(orbit.theta));
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    const aspect = window.innerWidth / window.innerHeight;
    const target = baseCenter.clone()
      .addScaledVector(right, viewSize * aspect * CONFIG.camera.offsetX / orbit.zoom)
      .addScaledVector(up, viewSize * CONFIG.camera.offsetY / orbit.zoom);
    camera.position.copy(target).addScaledVector(dir, CONFIG.camera.distance);
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
    camera.zoom = orbit.zoom;
    camera.updateProjectionMatrix();
  }

  // ===== animate =====
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (CONFIG.autoRotate && !reducedMotion) goal.theta += dt * 0.06;
    updateCamera(dt);
    if (!reducedMotion) {
      waterTex.offset.y = (waterTex.offset.y + dt * CONFIG.motion.waterSpeed) % 1;
      const pulse = Math.sin(t * 0.8);
      lampMat.emissiveIntensity = CONFIG.motion.lampBase + pulse * CONFIG.motion.lampAmp;
      lampLight.intensity = 0.2 + pulse * 0.04;
      ringMat.opacity = 0.14 + Math.sin(t * 0.35) * 0.02;
    } else {
      lampMat.emissiveIntensity = CONFIG.motion.lampBase;
      lampLight.intensity = 0.2;
      ringMat.opacity = 0.14;
    }
    renderer.render(scene, camera);
  }

  // ===== boot =====
  function fail(err) {
    const box = document.getElementById('err');
    if (box) {
      box.style.display = 'block';
      box.textContent = String((err && (err.stack || err.message)) || err);
    }
    document.body.dataset.error = '1';
  }

  window.addEventListener('error', function (event) { fail(event.error || event.message); });
  window.addEventListener('unhandledrejection', function (event) { fail(event.reason); });
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', function (e) { reducedMotion = e.matches; });

  try {
    setupRenderer();
    setupScene();
    setupCamera();
    setupLights();
    makePaperTexture();
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 1, metalness: 0 }));
    paper.rotation.x = -Math.PI / 2;
    paper.position.y = -0.02;
    paper.receiveShadow = true;
    scene.add(paper);
    buildBase();
    buildIsland();
    setupControls();
    window.addEventListener('resize', resize);
    resize();
    updateCamera(0.016);
    renderer.render(scene, camera);
    document.body.dataset.ready = '1';
    clock.start();
    animate();
  } catch (err) {
    fail(err);
  }
})();