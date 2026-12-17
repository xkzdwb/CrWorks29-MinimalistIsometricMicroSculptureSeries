/* 松岭木屋 · 极简等距微型立体模型 */
(function () {
  'use strict';

  const CONFIG = {
    cameraZoom: 1,
    subjectPosition: [0, 1.0, 0],
    mainHeight: 0.9,
    paperTextureStrength: 0.55,
    accentColor: '#6E7F68',
    shadowStrength: 0.55,
    autoRotate: false,
    azimuth: Math.PI / 4,
    elevation: 35 * Math.PI / 180,
    viewHeight: 12.0,
    minZoom: 0.65,
    maxZoom: 2.4
  };

  const COLORS = {
    paper: '#F4F1E8',
    stone: '#8A8F8C',
    sand: '#D8CBB8',
    blue: '#1F3A4D',
    ink: '#2B2B2B',
    moss: '#76866A',
    grass: '#8E9A7A',
    wood: '#CDB79A',
    woodDark: '#BCA181',
    earth: '#8B7D69'
  };

  const stage = document.getElementById('stage');
  const errBox = document.getElementById('err');

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smoothstep(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function rand(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function fail(error) {
    const msg = error && error.message ? error.message : String(error);
    document.body.dataset.error = msg;
    if (errBox) { errBox.style.display = 'block'; errBox.textContent = msg; }
  }

  window.addEventListener('error', function (e) { fail(e.error || e.message); });
  window.addEventListener('unhandledrejection', function (e) { fail(e.reason); });

  function canvasTexture(size, draw) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makePaperTexture() {
    const tex = canvasTexture(256, function (ctx, s) {
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(0, 0, s, s);
      const img = ctx.getImageData(0, 0, s, s);
      const d = img.data;
      let seed = 19;
      const rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      for (let i = 0; i < d.length; i += 4) {
        const n = (rnd() - 0.5) * 16 * CONFIG.paperTextureStrength;
        d[i] = clamp(d[i] + n, 0, 255);
        d[i + 1] = clamp(d[i + 1] + n, 0, 255);
        d[i + 2] = clamp(d[i + 2] + n * 0.92, 0, 255);
      }
      ctx.putImageData(img, 0, 0);
      ctx.globalAlpha = 0.045;
      ctx.strokeStyle = '#8A7D68';
      for (let i = 0; i < 110; i++) {
        const x = rnd() * s, y = rnd() * s, len = 6 + rnd() * 26;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (rnd() - 0.5) * 3); ctx.stroke();
      }
      ctx.globalAlpha = 0.035;
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 380; i++) ctx.fillRect(rnd() * s, rnd() * s, 1, 1);
    });
    tex.repeat.set(16, 16);
    return tex;
  }

  function makeSoilTexture() {
    const tex = canvasTexture(512, function (ctx, s) {
      const bands = [
        [0.00, '#7A8468'], [0.12, '#8E816D'], [0.26, '#A8957E'],
        [0.46, '#BEAE96'], [0.64, '#CBBBA2'], [0.82, '#A79A86'], [1.00, '#938A7C']
      ];
      for (let i = 0; i < bands.length - 1; i++) {
        ctx.fillStyle = bands[i + 1][1];
        ctx.fillRect(0, s * bands[i][0], s, s * (bands[i + 1][0] - bands[i][0]) + 1);
      }
      let seed = 5;
      const rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      for (let i = 0; i < 900; i++) {
        const y = rnd() * s;
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(70,64,54,0.10)' : 'rgba(240,232,214,0.08)';
        ctx.beginPath();
        ctx.ellipse(rnd() * s, y, 1 + rnd() * 4, 0.6 + rnd() * 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = 'rgba(90,84,74,0.18)';
        ctx.beginPath();
        ctx.ellipse(rnd() * s, s * (0.35 + rnd() * 0.6), 2 + rnd() * 5, 1 + rnd() * 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    tex.repeat.set(1.7, 1);
    return tex;
  }

  function makeMossTexture() {
    const tex = canvasTexture(256, function (ctx, s) {
      ctx.fillStyle = COLORS.grass;
      ctx.fillRect(0, 0, s, s);
      let seed = 23;
      const rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      for (let i = 0; i < 2400; i++) {
        ctx.fillStyle = rnd() > 0.55 ? 'rgba(96,112,82,0.14)' : 'rgba(168,178,144,0.13)';
        const r = 0.5 + rnd() * 1.8;
        ctx.beginPath(); ctx.arc(rnd() * s, rnd() * s, r, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 300; i++) {
        ctx.fillStyle = 'rgba(60,74,48,0.10)';
        ctx.fillRect(rnd() * s, rnd() * s, 1, 1 + rnd() * 2);
      }
    });
    tex.repeat.set(7, 7);
    return tex;
  }

  function outline(mesh, opacity) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 30);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
      color: COLORS.ink, transparent: true, opacity: opacity === undefined ? 0.3 : opacity, depthWrite: false
    }));
    line.renderOrder = 3;
    mesh.add(line);
    return line;
  }

  function solid(geometry, color, opts) {
    const material = new THREE.MeshStandardMaterial(Object.assign({
      color: color, roughness: 0.94, metalness: 0.0, flatShading: false
    }, opts || {}));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const mats = {};
  let scene, camera, renderer, dirLight, hemiLight;
  let theta, phi, thetaTarget, phiTarget, zoom, zoomTarget;
  const target = new THREE.Vector3();
  let running = false;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function terrainHeight(x, z) {
    let h = 0.72 * smoothstep(2.9, -2.5, z);
    h *= 0.84 + 0.16 * clamp((x + 2.6) / 5.2, 0, 1);
    h += 0.025 * Math.sin(x * 2.1) * Math.cos(z * 1.8);
    const dx = x + 0.25, dz = z + 1.25;
    const d = Math.sqrt(dx * dx + dz * dz);
    const flat = 1 - smoothstep(0.55, 1.3, d);
    h = h * (1 - flat * 0.92) + 0.66 * flat * 0.92;
    return Math.max(0, h);
  }

  function groundY(x, z) { return CONFIG.mainHeight + terrainHeight(x, z); }

  function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.paper);

    camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 120);
    theta = thetaTarget = CONFIG.azimuth;
    phi = phiTarget = CONFIG.elevation;
    zoom = zoomTarget = CONFIG.cameraZoom;
    target.set(CONFIG.subjectPosition[0], CONFIG.subjectPosition[1], CONFIG.subjectPosition[2]);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-label', '松岭木屋：纸面上的等距微型立体模型，可拖拽旋转、滚轮缩放');
    renderer.domElement.setAttribute('role', 'img');
    stage.appendChild(renderer.domElement);

    hemiLight = new THREE.HemisphereLight(0xfff7e8, 0xb7ad9c, 0.72);
    scene.add(hemiLight);

    const ambient = new THREE.AmbientLight(0xfff9ee, 0.18);
    scene.add(ambient);

    dirLight = new THREE.DirectionalLight(0xfff5e4, 1.0 + 0.7 * CONFIG.shadowStrength);
    dirLight.position.set(-6.5, 11.5, 6.5);
    dirLight.target.position.set(0, 0.8, 0);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.left = -8;
    dirLight.shadow.camera.right = 8;
    dirLight.shadow.camera.top = 8;
    dirLight.shadow.camera.bottom = -8;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 34;
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.normalBias = 0.02;
    dirLight.shadow.radius = 4;
    dirLight.shadow.camera.updateProjectionMatrix();
    scene.add(dirLight);
    scene.add(dirLight.target);

    mats.paper = new THREE.MeshBasicMaterial({ color: 0xffffff, map: makePaperTexture(), toneMapped: false });
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mats.paper);
    paper.rotation.x = -Math.PI / 2;
    paper.position.y = -0.002;
    scene.add(paper);

    mats.shadow = new THREE.ShadowMaterial({ color: 0x2B2B2B, opacity: 0.16, transparent: true });
    const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mats.shadow);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.001;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    mats.stone = new THREE.MeshStandardMaterial({ color: COLORS.stone, roughness: 0.96, metalness: 0 });
    mats.sand = new THREE.MeshStandardMaterial({ color: COLORS.sand, roughness: 0.96, metalness: 0 });
    mats.blue = new THREE.MeshStandardMaterial({ color: COLORS.blue, roughness: 0.82, metalness: 0 });
    mats.wood = new THREE.MeshStandardMaterial({ color: COLORS.wood, roughness: 0.92, metalness: 0 });
    mats.woodDark = new THREE.MeshStandardMaterial({ color: COLORS.woodDark, roughness: 0.94, metalness: 0 });
    mats.moss = new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeMossTexture(), roughness: 1, metalness: 0 });
    mats.soil = new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeSoilTexture(), roughness: 1, metalness: 0 });

    buildBase();
    buildTerrain();
    buildCabin();
    buildStairs();
    buildTrees();
    buildRocks();
    buildGrass();

    resize();
    updateCamera();
    bindControls();
    running = true;
    animate();
  }

  function buildBase() {
    const topMat = new THREE.MeshStandardMaterial({ color: '#8E9A7A', roughness: 1 });
    const bottomMat = new THREE.MeshStandardMaterial({ color: '#6B6257', roughness: 1 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(7, CONFIG.mainHeight, 7), [mats.soil, mats.soil, topMat, bottomMat, mats.soil, mats.soil]);
    base.position.y = CONFIG.mainHeight / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    scene.add(base);
    outline(base, 0.2);
  }

  function buildTerrain() {
    const seg = 40, size = 7;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, groundY(pos.getX(i), pos.getZ(i)) + 0.006);
    }
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, mats.moss);
    terrain.castShadow = true;
    terrain.receiveShadow = true;
    scene.add(terrain);

    const N = 40;
    const loop = [];
    for (let i = 0; i <= N; i++) loop.push([-3.5 + 7 * i / N, 3.5]);
    for (let i = 1; i <= N; i++) loop.push([3.5, 3.5 - 7 * i / N]);
    for (let i = 1; i <= N; i++) loop.push([3.5 - 7 * i / N, -3.5]);
    for (let i = 1; i <= N; i++) loop.push([-3.5, -3.5 + 7 * i / N]);
    const verts = [], idx = [];
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      const base = verts.length / 3;
      verts.push(a[0], CONFIG.mainHeight - 0.01, a[1]);
      verts.push(b[0], CONFIG.mainHeight - 0.01, b[1]);
      verts.push(b[0], groundY(b[0], b[1]) + 0.006, b[1]);
      verts.push(a[0], groundY(a[0], a[1]) + 0.006, a[1]);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    skirtGeo.setIndex(idx);
    skirtGeo.computeVertexNormals();
    const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshStandardMaterial({ color: COLORS.earth, roughness: 1, side: THREE.DoubleSide }));
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    scene.add(skirt);
  }

  function buildCabin() {
    const cabin = new THREE.Group();
    cabin.position.set(-0.25, CONFIG.mainHeight + 0.66, -1.25);
    scene.add(cabin);

    const foundation = solid(new THREE.BoxGeometry(1.62, 0.12, 1.28), COLORS.stone);
    foundation.position.y = 0.02;
    cabin.add(foundation);
    outline(foundation, 0.24);

    const logGeoX = new THREE.CylinderGeometry(0.075, 0.075, 1.66, 7);
    const logGeoZ = new THREE.CylinderGeometry(0.075, 0.075, 1.3, 7);
    for (let i = 0; i < 5; i++) {
      const y = 0.1 + i * 0.155;
      const mat = i % 2 === 0 ? mats.wood : mats.woodDark;
      for (const z of [0.6, -0.6]) {
        const log = new THREE.Mesh(logGeoX, mat);
        log.rotation.z = Math.PI / 2;
        log.position.set(0, y, z);
        log.castShadow = true; log.receiveShadow = true;
        cabin.add(log);
        outline(log, 0.18);
      }
      for (const x of [0.81, -0.81]) {
        const log = new THREE.Mesh(logGeoZ, mat);
        log.rotation.x = Math.PI / 2;
        log.position.set(x, y, 0);
        log.castShadow = true; log.receiveShadow = true;
        cabin.add(log);
        outline(log, 0.18);
      }
    }

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.78, 0);
    gableShape.lineTo(0.78, 0);
    gableShape.lineTo(0, 0.33);
    gableShape.closePath();
    const gableGeo = new THREE.ShapeGeometry(gableShape);
    for (const z of [0.61, -0.61]) {
      const gable = new THREE.Mesh(gableGeo, mats.woodDark);
      gable.position.set(0, 0.79, z);
      gable.rotation.y = z > 0 ? 0 : Math.PI;
      gable.castShadow = true; gable.receiveShadow = true;
      cabin.add(gable);
      outline(gable, 0.25);
    }

    const roofGeo = new THREE.BoxGeometry(0.96, 0.055, 1.52);
    for (const side of [1, -1]) {
      const roof = new THREE.Mesh(roofGeo, mats.blue);
      roof.position.set(side * 0.44, 1.02, 0);
      roof.rotation.z = -side * 0.33;
      roof.castShadow = true; roof.receiveShadow = true;
      cabin.add(roof);
      outline(roof, 0.3);
    }
    const ridge = solid(new THREE.BoxGeometry(0.075, 0.06, 1.56), COLORS.blue);
    ridge.position.set(0, 1.2, 0);
    cabin.add(ridge);
    outline(ridge, 0.25);

    const chimney = solid(new THREE.BoxGeometry(0.16, 0.48, 0.16), COLORS.stone);
    chimney.position.set(-0.32, 1.28, -0.18);
    cabin.add(chimney);
    outline(chimney, 0.28);
    const chimneyCap = solid(new THREE.BoxGeometry(0.21, 0.05, 0.21), COLORS.stone);
    chimneyCap.position.set(-0.32, 1.53, -0.18);
    cabin.add(chimneyCap);

    const doorFrame = solid(new THREE.BoxGeometry(0.3, 0.56, 0.05), COLORS.sand);
    doorFrame.position.set(0.1, 0.34, 0.63);
    cabin.add(doorFrame);
    outline(doorFrame, 0.28);
    const door = solid(new THREE.BoxGeometry(0.22, 0.48, 0.045), COLORS.blue);
    door.position.set(0.1, 0.33, 0.67);
    cabin.add(door);
    outline(door, 0.32);
    const knob = solid(new THREE.SphereGeometry(0.018, 8, 6), COLORS.ink);
    knob.position.set(0.19, 0.32, 0.696);
    cabin.add(knob);

    const winFrame = solid(new THREE.BoxGeometry(0.26, 0.24, 0.05), COLORS.sand);
    winFrame.position.set(-0.44, 0.47, 0.63);
    cabin.add(winFrame);
    outline(winFrame, 0.28);
    const glass = solid(new THREE.BoxGeometry(0.18, 0.16, 0.045), COLORS.blue);
    glass.position.set(-0.44, 0.47, 0.67);
    cabin.add(glass);
    outline(glass, 0.3);
    const mullionV = solid(new THREE.BoxGeometry(0.014, 0.16, 0.02), COLORS.sand);
    mullionV.position.set(-0.44, 0.47, 0.697);
    cabin.add(mullionV);
    const mullionH = solid(new THREE.BoxGeometry(0.18, 0.014, 0.02), COLORS.sand);
    mullionH.position.set(-0.44, 0.47, 0.697);
    cabin.add(mullionH);

    const deck = solid(new THREE.BoxGeometry(0.8, 0.06, 0.34), COLORS.woodDark);
    deck.position.set(0.02, 0.04, 0.79);
    cabin.add(deck);
    outline(deck, 0.22);
    for (const x of [-0.3, 0.34]) {
      const post = solid(new THREE.BoxGeometry(0.04, 0.52, 0.04), COLORS.woodDark);
      post.position.set(x, 0.31, 0.93);
      cabin.add(post);
    }
    const awning = solid(new THREE.BoxGeometry(0.84, 0.045, 0.42), COLORS.wood);
    awning.position.set(0.02, 0.58, 0.86);
    cabin.add(awning);
    outline(awning, 0.25);
  }

  function buildStairs() {
    const path = [[1.55, 2.85], [0.75, 1.95], [1.05, 1.0], [0.05, 0.05], [-0.28, -0.62]];
    for (let s = 0; s < path.length - 1; s++) {
      const a = path[s], b = path[s + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.sqrt(dx * dx + dz * dz);
      const count = Math.max(1, Math.round(len / 0.31));
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const x = a[0] + dx * t, z = a[1] + dz * t;
        const y = groundY(x, z) + 0.035;
        const step = solid(new THREE.BoxGeometry(0.48, 0.1, 0.32), COLORS.sand);
        step.position.set(x, y, z);
        step.rotation.y = Math.atan2(dx, dz);
        scene.add(step);
        outline(step, 0.22);
      }
    }
    const landing = solid(new THREE.BoxGeometry(0.7, 0.1, 0.72), COLORS.sand);
    landing.position.set(1.05, groundY(1.05, 1.0) + 0.04, 1.0);
    landing.rotation.y = 0.3;
    scene.add(landing);
    outline(landing, 0.22);
  }

  function buildTrees() {
    const trees = [
      [-2.55, 1.35, 1.05], [-2.25, -0.7, 1.2], [-1.45, -2.5, 0.95],
      [2.4, -1.75, 1.1], [2.65, 0.35, 0.9], [0.95, -2.7, 1.0]
    ];
    trees.forEach(function (t, i) {
      const group = new THREE.Group();
      group.position.set(t[0], groundY(t[0], t[1]) - 0.03, t[1]);
      scene.add(group);
      const s = t[2];
      const trunk = solid(new THREE.CylinderGeometry(0.045 * s, 0.06 * s, 0.34 * s, 6), COLORS.woodDark);
      trunk.position.y = 0.17 * s;
      group.add(trunk);
      outline(trunk, 0.22);
      const layers = [[0.4, 0.55, 0.46], [0.3, 0.5, 0.75], [0.2, 0.45, 1.005]];
      const foliage = i % 2 === 0 ? '#53695B' : '#5D7262';
      layers.forEach(function (l) {
        const cone = solid(new THREE.ConeGeometry(l[0] * s, l[1] * s, 7), foliage, { flatShading: true });
        cone.position.y = l[2] * s;
        cone.rotation.y = rand(i * 3 + 1) * 0.8;
        group.add(cone);
        outline(cone, 0.26);
      });
    });
  }

  function buildRocks() {
    const rocks = [[1.85, 1.85, 0.27], [0.2, 1.25, 0.2], [-1.95, 0.2, 0.24], [1.35, -2.45, 0.28], [-2.95, -1.8, 0.2]];
    rocks.forEach(function (r, i) {
      const geo = new THREE.DodecahedronGeometry(r[2], 0);
      const rock = solid(geo, COLORS.stone, { flatShading: true });
      rock.position.set(r[0], groundY(r[0], r[1]) + r[2] * 0.28, r[1]);
      rock.scale.set(1.2, 0.72, 1);
      rock.rotation.set(rand(i + 4) * 1.2, rand(i + 9) * 2.4, rand(i + 2) * 0.8);
      scene.add(rock);
      outline(rock, 0.26);
    });
  }

  function buildGrass() {
    const clusters = [[-1.6, 1.9], [0.55, 1.7], [-2.3, -0.1], [1.5, -1.9], [2.1, -0.2], [-0.8, -2.9], [1.4, 0.55]];
    clusters.forEach(function (c, ci) {
      for (let i = 0; i < 4; i++) {
        const x = c[0] + (rand(ci * 11 + i) - 0.5) * 0.24;
        const z = c[1] + (rand(ci * 17 + i + 3) - 0.5) * 0.24;
        const blade = solid(new THREE.ConeGeometry(0.026, 0.13 + rand(i + ci) * 0.08, 4), COLORS.moss);
        blade.position.set(x, groundY(x, z) + 0.06, z);
        blade.rotation.z = (rand(ci + i * 2) - 0.5) * 0.35;
        scene.add(blade);
      }
    });
  }

  function updateCamera() {
    const r = 18;
    const cp = Math.cos(phi);
    camera.position.set(
      target.x + Math.sin(theta) * cp * r,
      target.y + Math.sin(phi) * r,
      target.z + Math.cos(theta) * cp * r
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const shift = new THREE.Vector3().addScaledVector(right, 0.75).addScaledVector(up, 0.35);
    camera.position.add(shift);
    camera.lookAt(target.clone().add(shift));
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const aspect = w / Math.max(1, h);
    const viewH = Math.max(CONFIG.viewHeight, 13.2 / aspect);
    camera.left = -viewH * aspect / 2;
    camera.right = viewH * aspect / 2;
    camera.top = viewH / 2;
    camera.bottom = -viewH / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
  }

  function bindControls() {
    const el = renderer.domElement;
    let dragging = false, px = 0, py = 0;
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; px = e.clientX; py = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      thetaTarget -= (e.clientX - px) * 0.006;
      phiTarget = clamp(phiTarget + (e.clientY - py) * 0.006, 0.17, 1.16);
      px = e.clientX; py = e.clientY;
    });
    function endDrag() { dragging = false; el.style.cursor = 'grab'; }
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoomTarget = clamp(zoomTarget * Math.exp(-e.deltaY * 0.0012), CONFIG.minZoom, CONFIG.maxZoom);
    }, { passive: false });
    el.addEventListener('dblclick', function () {
      thetaTarget = CONFIG.azimuth; phiTarget = CONFIG.elevation; zoomTarget = CONFIG.cameraZoom;
    });
    window.addEventListener('resize', resize);
  }

  let lastTime = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    if (!running) return;
    const t = (now || 0) * 0.001;
    const dt = Math.min(0.05, lastTime ? t - lastTime : 0.016);
    lastTime = t;
    if (CONFIG.autoRotate) thetaTarget += dt * 0.06;
    theta += (thetaTarget - theta) * 0.11;
    phi += (phiTarget - phi) * 0.11;
    zoom += (zoomTarget - zoom) * 0.12;
    updateCamera();
    if (!reduceMotion) {
      const pulse = Math.sin(t * 0.55) * 0.018;
      hemiLight.intensity = 0.72 + pulse;
      dirLight.intensity = 1.0 + 0.7 * CONFIG.shadowStrength + pulse * 0.6;
    }
    renderer.render(scene, camera);
    if (document.body.dataset.ready !== '1') document.body.dataset.ready = '1';
  }

  try { init(); } catch (e) { fail(e); }
})();