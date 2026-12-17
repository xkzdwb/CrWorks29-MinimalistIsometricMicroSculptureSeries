/* 岩岬瞭望塔 · 极简等距微型立体模型 · 场景源码 */
(function () {
  'use strict';

  const CONFIG = {
    cameraZoom: 1,
    subjectPosition: { x: 0, z: 0 },
    towerHeight: 4.7,
    paperTextureStrength: 0.045,
    accentColor: 0x1f3a4d,
    shadowStrength: 0.18,
    autoRotate: false,
    viewSize: 20,
    azimuth: Math.PI / 4,
    elevation: 35 * Math.PI / 180,
    minZoom: 0.72,
    maxZoom: 1.9,
    minPolar: 0.52,
    maxPolar: 1.22
  };

  const COLORS = {
    paper: 0xf4f1e8,
    concrete: 0xd1ccc1,
    concreteBand: 0xc0b9ac,
    stone: 0x8a8f8c,
    stoneDark: 0x6f7471,
    sand: 0xd8cbb8,
    sandDeep: 0xbfb29c,
    blue: 0x1f3a4d,
    ink: 0x2b2b2b,
    glass: 0xa9bec7,
    dryGrass: 0x8c7f66
  };

  const PLATEAU_Y = 1.45;
  const FOCUS = new THREE.Vector3(0, 2.45, 0);
  const STATE = {
    theta: CONFIG.azimuth,
    phi: Math.PI / 2 - CONFIG.elevation,
    zoom: CONFIG.cameraZoom,
    thetaTarget: CONFIG.azimuth,
    phiTarget: Math.PI / 2 - CONFIG.elevation,
    zoomTarget: CONFIG.cameraZoom
  };

  let seed = 20261217;
  function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function range(a, b) { return a + (b - a) * rand(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function superellipse(a, n) {
    return Math.pow(Math.pow(Math.abs(Math.cos(a)), n) + Math.pow(Math.abs(Math.sin(a)), n), -1 / n);
  }
  function standard(color, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.9, metalness: 0 }, extra || {}));
  }

  let scene;
  let camera;
  let renderer;
  let dirLight;
  let glowMaterial;
  let reduceMotion = false;
  let outlineMaterial;
  let railLineMaterial;
  let clock;
  let ready = false;

  /* ---------- 纸纹与石材纹理 ---------- */
  function makePaperTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(0, 0, size, size);
    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    const amp = 255 * CONFIG.paperTextureStrength;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rand() * 2 - 1) * amp;
      d[i] = clamp(d[i] + n * 0.8, 0, 255);
      d[i + 1] = clamp(d[i + 1] + n * 0.72, 0, 255);
      d[i + 2] = clamp(d[i + 2] + n * 0.55, 0, 255);
    }
    ctx.putImageData(img, 0, 0);
    ctx.lineCap = 'round';
    for (let i = 0; i < 190; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = range(8, 42);
      const angle = range(0, Math.PI);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(126,116,96,0.055)' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = range(0.4, 1.1);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(26, 26);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  function makeGroundTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b3b1a7';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 110; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rx = range(18, 90);
      const ry = range(10, 55);
      const tone = rand();
      ctx.fillStyle = tone > 0.62 ? 'rgba(206,197,181,0.28)' : tone > 0.28 ? 'rgba(157,160,153,0.30)' : 'rgba(126,130,124,0.16)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, range(0, Math.PI), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(70,72,68,0.05)';
      ctx.fillRect(rand() * size, rand() * size, 1, 1);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  /* ---------- 轮廓线 ---------- */
  function addOutline(mesh, threshold) {
    const geo = new THREE.EdgesGeometry(mesh.geometry, threshold === undefined ? 26 : threshold);
    const line = new THREE.LineSegments(geo, outlineMaterial);
    line.renderOrder = 3;
    mesh.add(line);
    return line;
  }

  /* ---------- 场景与相机 ---------- */
  function setupScene() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.setAttribute('aria-label', '岩岬瞭望塔：灰白岩岬上的细高瞭望塔立体模型。拖拽旋转，滚轮缩放，双击复位。');
    renderer.domElement.setAttribute('role', 'img');
    document.getElementById('stage').appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.paper);

    camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 120);
    camera.zoom = CONFIG.cameraZoom;

    clock = new THREE.Clock();
    outlineMaterial = new THREE.LineBasicMaterial({ color: COLORS.ink, transparent: true, opacity: 0.3, depthWrite: false });
    railLineMaterial = new THREE.LineBasicMaterial({ color: COLORS.ink, transparent: true, opacity: 0.52, depthWrite: false });

    const hemi = new THREE.HemisphereLight(0xfffdf6, 0xcfc4af, 1.25);
    scene.add(hemi);
    dirLight = new THREE.DirectionalLight(0xfff7e9, 2.25);
    dirLight.position.set(-7.5, 13, 6.5);
    dirLight.target.position.set(0, 1.4, 0);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.left = -8;
    dirLight.shadow.camera.right = 8;
    dirLight.shadow.camera.top = 8;
    dirLight.shadow.camera.bottom = -8;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 40;
    dirLight.shadow.bias = -0.0006;
    dirLight.shadow.normalBias = 0.02;
    dirLight.shadow.radius = 3;
    scene.add(dirLight);
    scene.add(dirLight.target);

    const paperTexture = makePaperTexture();
    const paperPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshBasicMaterial({ map: paperTexture, toneMapped: false })
    );
    paperPlane.rotation.x = -Math.PI / 2;
    paperPlane.position.y = -0.92;
    scene.add(paperPlane);

    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.ShadowMaterial({ color: COLORS.ink, opacity: CONFIG.shadowStrength })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -0.918;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    onResize();
    window.addEventListener('resize', onResize);
  }

  /* ---------- 底座与岩地 ---------- */
  function buildBase(model) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(7, 0.9, 7), standard(COLORS.concrete, { roughness: 0.94 }));
    base.position.y = -0.45;
    base.castShadow = true;
    base.receiveShadow = true;
    model.add(base);
    addOutline(base, 20);

    const bandMat = standard(COLORS.concreteBand, { roughness: 0.92 });
    [-0.24, -0.6].forEach(function (y) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(7.045, 0.032, 7.045), bandMat);
      band.position.y = y;
      band.receiveShadow = true;
      model.add(band);
    });

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(6.96, 6.96),
      new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 1, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.004;
    ground.receiveShadow = true;
    model.add(ground);
  }

  /* ---------- 岩岬 ---------- */
  function buildHeadland(model) {
    const levels = [
      { y: 0.0, r: 3.3 },
      { y: 0.34, r: 3.14 },
      { y: 0.72, r: 2.9 },
      { y: 1.06, r: 2.6 },
      { y: PLATEAU_Y, r: 2.34 }
    ];
    const SEG = 12;
    const cx = -0.08;
    const cz = 0.02;
    const sx = 1;
    const sz = 0.94;
    const rings = levels.map(function (level, li) {
      const ring = [];
      const twist = [0, 0.06, -0.05, 0.09, 0.03][li];
      for (let j = 0; j < SEG; j++) {
        const a = (j / SEG) * Math.PI * 2 + twist;
        const rr = level.r * superellipse(a, 2.2) * (1 + (rand() - 0.5) * 0.11);
        const y = level.y + (li > 0 && li < levels.length - 1 ? (rand() - 0.5) * 0.06 : 0);
        ring.push([cx + Math.cos(a) * rr * sx, y, cz + Math.sin(a) * rr * sz]);
      }
      return ring;
    });

    const positions = [];
    const colors = [];
    const sidePal = [new THREE.Color(0x7f8481), new THREE.Color(0x8d918b), new THREE.Color(0x9d998c), new THREE.Color(0x6b706d), new THREE.Color(0xa8a99f)];
    const topPal = [new THREE.Color(0xb0a693), new THREE.Color(0xbdb19d), new THREE.Color(0x9fa096)];
    function tri(a, b, c, color) {
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      for (let k = 0; k < 3; k++) colors.push(color.r, color.g, color.b);
    }
    for (let i = 0; i < SEG; i++) {
      const next = (i + 1) % SEG;
      for (let l = 0; l < rings.length - 1; l++) {
        const a = rings[l][i];
        const b = rings[l][next];
        const c = rings[l + 1][next];
        const d = rings[l + 1][i];
        const color = sidePal[Math.floor(rand() * sidePal.length)];
        tri(a, c, b, color);
        tri(a, d, c, color);
      }
    }
    const top = rings[rings.length - 1];
    const topCenter = [cx, PLATEAU_Y + 0.005, cz];
    for (let i = 0; i < SEG; i++) {
      const next = (i + 1) % SEG;
      tri(topCenter, top[next], top[i], topPal[Math.floor(rand() * topPal.length)]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.97, metalness: 0 }));
    rock.castShadow = true;
    rock.receiveShadow = true;
    model.add(rock);
    addOutline(rock, 24);
  }

  /* ---------- 栏杆 ---------- */
  function addRingRailing(parent, opts) {
    const count = opts.count;
    const posts = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rr = opts.radius * (opts.shapeN ? superellipse(a, opts.shapeN) : 1);
      const x = opts.cx + Math.cos(a) * rr * (opts.sx || 1);
      const z = opts.cz + Math.sin(a) * rr * (opts.sz || 1);
      let keep = true;
      if (opts.gapCenter !== undefined && opts.gapCenter !== null) {
        const diff = Math.atan2(Math.sin(a - opts.gapCenter), Math.cos(a - opts.gapCenter));
        keep = Math.abs(diff) > opts.gapHalf;
      }
      posts.push(keep ? { x: x, z: z } : null);
    }
    const visible = posts.filter(function (p) { return p !== null; });
    const postGeo = new THREE.BoxGeometry(0.022, opts.height, 0.022);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3c3c39, roughness: 0.62, metalness: 0.16 });
    const inst = new THREE.InstancedMesh(postGeo, postMat, visible.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < visible.length; i++) {
      dummy.position.set(visible[i].x, opts.cy + opts.height / 2, visible[i].z);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = true;
    parent.add(inst);
    const verts = [];
    for (let i = 0; i < count; i++) {
      const a = posts[i];
      const b = posts[(i + 1) % count];
      if (a && b) {
        [opts.height * 0.52, opts.height * 0.94].forEach(function (hy) {
          verts.push(a.x, opts.cy + hy, a.z, b.x, opts.cy + hy, b.z);
        });
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    parent.add(new THREE.LineSegments(lineGeo, railLineMaterial));
  }

  /* ---------- 瞭望塔 ---------- */
  function buildTower(model) {
    const tower = new THREE.Group();
    tower.position.set(-0.2, PLATEAU_Y, -0.3);
    model.add(tower);

    const shaftHeight = CONFIG.towerHeight - 1.95;
    const offWhite = standard(COLORS.paper, { roughness: 0.86 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.73, shaftHeight, 4, 1), offWhite);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = shaftHeight / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    tower.add(shaft);
    addOutline(shaft, 20);

    const bandMat = standard(COLORS.stone, { roughness: 0.9 });
    [0.92, 1.95].forEach(function (y) {
      const t = y / shaftHeight;
      const r = 0.73 + (0.6 - 0.73) * t + 0.012;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.055, 4), bandMat);
      band.rotation.y = Math.PI / 4;
      band.position.y = y;
      tower.add(band);
    });

    const slitMat = standard(CONFIG.accentColor, { roughness: 0.82 });
    const slitGeo = new THREE.BoxGeometry(0.055, 0.62, 0.018);
    const slitY = 1.52;
    const slitT = slitY / shaftHeight;
    const slitHalf = (0.73 + (0.6 - 0.73) * slitT) / Math.SQRT2;
    [-0.13, 0.11].forEach(function (x) {
      const slit = new THREE.Mesh(slitGeo, slitMat);
      slit.position.set(x, slitY, slitHalf + 0.006);
      tower.add(slit);
    });
    const sideSlit = new THREE.Mesh(slitGeo, slitMat);
    sideSlit.rotation.y = Math.PI / 2;
    sideSlit.position.set(slitHalf + 0.006, slitY, 0.06);
    tower.add(sideSlit);

    const deckY = shaftHeight + 0.035;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.07, 8), standard(COLORS.paper, { roughness: 0.9 }));
    deck.rotation.y = Math.PI / 8;
    deck.position.y = deckY;
    deck.castShadow = true;
    tower.add(deck);
    addOutline(deck, 20);

    const lanternBase = shaftHeight + 0.07;
    const lanternHeight = 0.62;
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, lanternHeight, 8, 1),
      new THREE.MeshStandardMaterial({ color: COLORS.glass, emissive: 0xc9d9dd, emissiveIntensity: 0.28, transparent: true, opacity: 0.38, roughness: 0.35, metalness: 0.04, side: THREE.DoubleSide })
    );
    lantern.rotation.y = Math.PI / 8;
    lantern.position.y = lanternBase + lanternHeight / 2;
    tower.add(lantern);
    addOutline(lantern, 20);

    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.28, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff2d2, transparent: true, opacity: 0.82 })
    );
    glow.position.y = lanternBase + lanternHeight / 2;
    tower.add(glow);
    glowMaterial = glow.material;

    const mullionMat = standard(COLORS.ink, { roughness: 0.7 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.02, lanternHeight + 0.02, 0.02), mullionMat);
      mullion.position.set(Math.cos(a) * 0.56, lanternBase + lanternHeight / 2, Math.sin(a) * 0.56);
      tower.add(mullion);
    }

    addRingRailing(tower, {
      cx: 0, cy: lanternBase, cz: 0, radius: 0.83, count: 8, height: 0.32,
      shapeN: null, gapCenter: null, gapHalf: 0
    });

    const roofBase = lanternBase + lanternHeight;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.76, 0.33, 8), standard(COLORS.stone, { roughness: 0.88 }));
    roof.rotation.y = Math.PI / 8;
    roof.position.y = roofBase + 0.165;
    roof.castShadow = true;
    tower.add(roof);
    addOutline(roof, 18);

    const antennaMat = standard(COLORS.ink, { roughness: 0.65 });
    const antennaTop = roofBase + 0.33;
    const antennas = [
      { x: 0, z: 0, h: 0.95, tilt: 0 },
      { x: 0.13, z: 0.05, h: 0.62, tilt: 0.04 },
      { x: -0.1, z: -0.06, h: 0.45, tilt: -0.03 }
    ];
    antennas.forEach(function (item) {
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.013, item.h, 5), antennaMat);
      antenna.position.set(item.x, antennaTop + item.h / 2, item.z);
      antenna.rotation.z = item.tilt;
      tower.add(antenna);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), antennaMat);
      tip.position.set(item.x - item.tilt * item.h, antennaTop + item.h, item.z);
      tower.add(tip);
    });

    const annex = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.75), standard(COLORS.paper, { roughness: 0.88 }));
    annex.position.set(0.63, 0.275, 0.16);
    annex.castShadow = true;
    annex.receiveShadow = true;
    tower.add(annex);
    addOutline(annex, 20);
    const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.055, 0.84), standard(COLORS.stone, { roughness: 0.9 }));
    annexRoof.position.set(0.63, 0.575, 0.16);
    annexRoof.castShadow = true;
    tower.add(annexRoof);
    addOutline(annexRoof, 20);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.02), standard(CONFIG.accentColor, { roughness: 0.8 }));
    door.position.set(0.63, 0.18, 0.545);
    tower.add(door);
  }

  /* ---------- 折线石阶 ---------- */
  function buildStairs(model) {
    const stepMat = standard(COLORS.sand, { roughness: 0.95 });
    const steps = new THREE.Group();
    model.add(steps);
    const addStep = function (x, z, w, d, top) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, top, d), stepMat);
      step.position.set(x, top / 2, z);
      step.castShadow = true;
      step.receiveShadow = true;
      steps.add(step);
      addOutline(step, 20);
    };
    for (let i = 0; i < 9; i++) {
      addStep(2.83, 2.85 - i * 0.19, 0.68, 0.2, 0.08 + i * 0.078);
    }
    addStep(2.62, 1.03, 0.96, 0.56, 0.78);
    for (let i = 0; i < 7; i++) {
      addStep(2.3, 0.86 - i * 0.16, 0.62, 0.17, 0.86 + i * 0.085);
    }

    const pathMat = standard(COLORS.sandDeep, { roughness: 0.96 });
    [[1.95, -0.12], [1.55, 0.12], [1.15, 0.15]].forEach(function (p, i) {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.03, 7), pathMat);
      stone.position.set(p[0], PLATEAU_Y + 0.016, p[1]);
      stone.rotation.y = i * 0.7;
      stone.receiveShadow = true;
      steps.add(stone);
    });
  }

  /* ---------- 小岩石与枯草 ---------- */
  function buildRocks(model) {
    const spots = [
      [1.38, -0.95, 0.21, 0.17],
      [1.02, 0.62, 0.16, 0.13],
      [-1.12, 0.98, 0.19, 0.15],
      [-1.36, -0.78, 0.15, 0.12],
      [0.28, 1.34, 0.13, 0.11],
      [-0.68, -1.32, 0.22, 0.16],
      [1.72, -0.18, 0.14, 0.12]
    ];
    const rockMat = new THREE.MeshStandardMaterial({ color: COLORS.stoneDark, flatShading: true, roughness: 0.98 });
    const rockMatLight = new THREE.MeshStandardMaterial({ color: COLORS.stone, flatShading: true, roughness: 0.98 });
    spots.forEach(function (s, i) {
      const radius = s[2];
      const geo = i % 2 === 0 ? new THREE.IcosahedronGeometry(radius, 0) : new THREE.DodecahedronGeometry(radius, 0);
      const rock = new THREE.Mesh(geo, i % 3 === 0 ? rockMatLight : rockMat);
      rock.scale.set(1, range(0.75, 1.05), range(0.85, 1.15));
      rock.rotation.set(range(0, Math.PI), range(0, Math.PI), range(0, Math.PI));
      rock.position.set(s[0], PLATEAU_Y + radius * 0.55, s[1]);
      rock.castShadow = true;
      rock.receiveShadow = true;
      model.add(rock);
      addOutline(rock, 18);
    });
  }

  function buildGrass(model) {
    const tufts = [
      [0.92, 1.18], [-1.52, 0.34], [-0.52, 1.38], [1.55, -1.02],
      [-1.78, -0.92], [0.08, -1.5], [1.06, 0.16], [-0.62, 0.9]
    ];
    const positions = [];
    tufts.forEach(function (t) {
      const blades = 4;
      for (let i = 0; i < blades; i++) {
        const ox = range(-0.07, 0.07);
        const oz = range(-0.07, 0.07);
        const h = range(0.11, 0.22);
        positions.push(t[0] + ox, PLATEAU_Y + 0.005, t[1] + oz);
        positions.push(t[0] + ox + range(-0.06, 0.06), PLATEAU_Y + h, t[1] + oz + range(-0.06, 0.06));
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const grass = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: COLORS.dryGrass, transparent: true, opacity: 0.62 }));
    model.add(grass);
  }

  /* ---------- 组合场景 ---------- */
  function buildScene() {
    const model = new THREE.Group();
    model.position.set(CONFIG.subjectPosition.x, 0, CONFIG.subjectPosition.z);
    scene.add(model);
    buildBase(model);
    buildHeadland(model);
    addRingRailing(model, {
      cx: -0.08, cy: PLATEAU_Y, cz: 0.02, radius: 1.99, count: 22, height: 0.4,
      shapeN: 2.2, sx: 1, sz: 0.94, gapCenter: -0.05, gapHalf: 0.33
    });
    buildTower(model);
    buildStairs(model);
    buildRocks(model);
    buildGrass(model);
  }

  /* ---------- 相机与交互 ---------- */
  function applyCamera() {
    const sinPhi = Math.sin(STATE.phi);
    const r = 40;
    camera.position.set(
      FOCUS.x + r * sinPhi * Math.sin(STATE.theta),
      FOCUS.y + r * Math.cos(STATE.phi),
      FOCUS.z + r * sinPhi * Math.cos(STATE.theta)
    );
    camera.zoom = STATE.zoom;
    camera.lookAt(FOCUS);
    camera.updateProjectionMatrix();
  }

  function updateControls(dt) {
    const ease = 1 - Math.pow(0.001, dt);
    STATE.theta += (STATE.thetaTarget - STATE.theta) * ease;
    STATE.phi += (STATE.phiTarget - STATE.phi) * ease;
    STATE.zoom += (STATE.zoomTarget - STATE.zoom) * ease;
    if (CONFIG.autoRotate) STATE.thetaTarget += dt * 0.035;
  }

  function bindControls() {
    const canvas = renderer.domElement;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let pointerId = null;

    canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      pointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      STATE.thetaTarget -= dx * 0.0062;
      STATE.phiTarget = clamp(STATE.phiTarget - dy * 0.0044, CONFIG.minPolar, CONFIG.maxPolar);
    });
    function stopDrag(e) {
      if (pointerId !== null && e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      canvas.style.cursor = 'grab';
    }
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);
    canvas.style.cursor = 'grab';
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      STATE.zoomTarget = clamp(STATE.zoomTarget * Math.exp(-e.deltaY * 0.0011), CONFIG.minZoom, CONFIG.maxZoom);
    }, { passive: false });
    canvas.addEventListener('dblclick', function () {
      STATE.thetaTarget = CONFIG.azimuth;
      STATE.phiTarget = Math.PI / 2 - CONFIG.elevation;
      STATE.zoomTarget = CONFIG.cameraZoom;
    });
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    const viewSize = Math.max(CONFIG.viewSize, 10.4 / (0.78 * aspect));
    const halfH = viewSize / 2;
    const halfW = halfH * aspect;
    const shiftX = halfW * (aspect < 0.9 ? 0.02 : 0.06);
    const shiftY = halfH * (aspect < 0.9 ? 0.015 : 0.032);
    camera.left = -halfW + shiftX;
    camera.right = halfW + shiftX;
    camera.top = halfH + shiftY;
    camera.bottom = -halfH + shiftY;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
  }

  /* ---------- 动画 ---------- */
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    updateControls(dt);
    applyCamera();
    if (!reduceMotion) {
      const t = clock.elapsedTime;
      dirLight.intensity = 2.25 + Math.sin(t * 0.42) * 0.04;
      if (glowMaterial) glowMaterial.opacity = 0.78 + Math.sin(t * 0.55) * 0.07;
    }
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      document.body.dataset.ready = '1';
    }
  }

  /* ---------- 启动与错误 ---------- */
  function showError(message) {
    const box = document.getElementById('err');
    if (box) {
      box.textContent = String(message);
      box.style.display = 'block';
    }
    document.body.dataset.error = String(message);
  }

  function boot() {
    window.addEventListener('error', function (e) { showError(e.message || '运行错误'); });
    window.addEventListener('unhandledrejection', function (e) { showError(e.reason && e.reason.message ? e.reason.message : String(e.reason)); });
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotion = mq.matches;
    if (mq.addEventListener) mq.addEventListener('change', function (e) { reduceMotion = e.matches; });
    setupScene();
    buildScene();
    bindControls();
    applyCamera();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  try {
    boot();
  } catch (error) {
    showError(error && error.message ? error.message : error);
  }
})();