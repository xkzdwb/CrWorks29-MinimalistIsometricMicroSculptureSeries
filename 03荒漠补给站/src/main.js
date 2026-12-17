/* 荒漠补给站 · 极简等距微型立体模型 03 */
(function () {
  'use strict';

  // ---------------- CONFIG ----------------
  const CONFIG = {
    cameraZoom: 1.0,
    subjectPosition: new THREE.Vector3(0, 0, 0),
    mainHeight: 2.6,
    paperTextureStrength: 1.0,
    accentColor: '#A66B52',
    shadowStrength: 0.16,
    autoRotate: false,
    viewHeight: 17.2,
    theta: Math.PI / 4,
    phi: THREE.MathUtils.degToRad(55),
    minPhi: 0.72,
    maxPhi: 1.2,
    minZoom: 0.65,
    maxZoom: 2.2,
    target: new THREE.Vector3(1.15, 0.55, -1.15)
  };

  const COLORS = {
    paper: '#F4F1E8',
    ink: '#2B2B2B',
    stone: '#8A8F8C',
    sand: '#D8CBB8',
    deepBlue: '#1F3A4D',
    accent: '#A66B52',
    wall: '#F3EEE2',
    trim: '#EFE9DB',
    roof: '#AEB4AF',
    roofDark: '#8E948F',
    tower: '#85979A',
    towerDark: '#6E8084',
    vehicle: '#7A8D92',
    tire: '#3A3B38',
    hub: '#C9C2B2',
    wood: '#B08D66',
    woodDark: '#8C6E50',
    dry: '#A2967B',
    dryDark: '#857A63',
    sandDark: '#B9A78D'
  };

  const M = {};
  const inkMat = new THREE.LineBasicMaterial({
    color: COLORS.ink, transparent: true, opacity: 0.3, toneMapped: false
  });
  const roofLineMat = new THREE.LineBasicMaterial({
    color: '#4A4A45', transparent: true, opacity: 0.26, toneMapped: false
  });

  let renderer, scene, camera, keyLight, hemiLight;
  let paperTexture, sandTexture;
  let clock;

  // ---------------- UTILS ----------------
  function std(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: color, roughness: 0.94, metalness: 0.0
    }, opts || {}));
  }

  function addBox(parent, w, h, d, material, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addCylinder(parent, rTop, rBottom, h, seg, material, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function outline(mesh, threshold) {
    const line = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry, threshold === undefined ? 28 : threshold),
      inkMat
    );
    line.renderOrder = 2;
    mesh.add(line);
    return mesh;
  }

  function beamBetween(parent, a, b, radius, material) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---------------- PAPER / SAND TEXTURES ----------------
  function makePaperTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, size, size);

    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    const amp = 6.5 * CONFIG.paperTextureStrength;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * amp;
      data[i] += n; data[i + 1] += n; data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);

    for (let i = 0; i < 1100; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 2 + Math.random() * 11;
      const a = Math.random() * Math.PI;
      ctx.strokeStyle = Math.random() < 0.5
        ? 'rgba(188,178,158,' + (0.12 * CONFIG.paperTextureStrength) + ')'
        : 'rgba(255,255,250,' + (0.14 * CONFIG.paperTextureStrength) + ')';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }

    for (let i = 0; i < 7; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 40 + Math.random() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(210,199,180,0.06)');
      g.addColorStop(1, 'rgba(210,199,180,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeSandTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = COLORS.sand;
    ctx.fillRect(0, 0, size, size);

    const rand = mulberry32(7123);
    for (let i = 0; i < 5200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.5 + rand() * 1.3;
      const pick = rand();
      ctx.fillStyle = pick < 0.36 ? 'rgba(170,150,122,0.20)'
        : pick < 0.7 ? 'rgba(240,230,210,0.25)'
        : 'rgba(140,124,102,0.14)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 90; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.4 + rand() * 2.4;
      ctx.fillStyle = 'rgba(120,110,92,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const y = rand() * size;
      ctx.strokeStyle = 'rgba(195,178,152,0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + 6, size * 0.7, y - 7, size, y + 2);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeSignTexture(main, sub) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 170;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#E8DCC4';
    ctx.fillRect(0, 0, 512, 170);
    ctx.strokeStyle = '#7A664C';
    ctx.lineWidth = 8;
    ctx.strokeRect(7, 7, 498, 156);
    ctx.fillStyle = '#2B2B2B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 82px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText(main, 256, sub ? 72 : 88);
    if (sub) {
      ctx.font = '500 28px Georgia, serif';
      ctx.fillText(sub, 256, 134);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeRoadSignTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 300;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#E5D8BE';
    ctx.fillRect(0, 0, 512, 300);
    ctx.strokeStyle = '#6E5A44';
    ctx.lineWidth = 10;
    ctx.strokeRect(9, 9, 494, 282);
    ctx.fillStyle = '#2B2B2B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 74px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('补给站', 250, 116);
    ctx.font = '600 62px Georgia, serif';
    ctx.fillText('→', 250, 214);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // ---------------- SCENE ----------------
  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.paper);

    scene.add(new THREE.AmbientLight(0xfff8ee, 0.28));
    hemiLight = new THREE.HemisphereLight(0xfff6e8, 0xb9ad98, 0.95);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(-8, 12, 8);
    keyLight.target.position.set(0, 0.6, 0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 35;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 2.5;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fill = new THREE.DirectionalLight(0xfff8ef, 0.42);
    fill.position.set(7, 6, -6);
    scene.add(fill);

    // 纸面与柔和落影
    const paperMat = new THREE.MeshBasicMaterial({ map: paperTexture, toneMapped: false });
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), paperMat);
    paper.rotation.x = -Math.PI / 2;
    paper.position.y = -0.93;
    paper.receiveShadow = false;
    scene.add(paper);

    const shadowMat = new THREE.ShadowMaterial({ opacity: CONFIG.shadowStrength });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.915;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    M.wall = std(COLORS.wall);
    M.trim = std(COLORS.trim);
    M.stone = std(COLORS.stone);
    M.stoneDark = std('#747873');
    M.roof = std(COLORS.roof, { roughness: 0.86 });
    M.roofDark = std(COLORS.roofDark);
    M.tower = std(COLORS.tower, { roughness: 0.88 });
    M.towerDark = std(COLORS.towerDark);
    M.glass = std(COLORS.deepBlue, { roughness: 0.4 });
    M.accent = std(COLORS.accent, { roughness: 0.9 });
    M.vehicle = std(COLORS.vehicle, { roughness: 0.8 });
    M.tire = std(COLORS.tire, { roughness: 1 });
    M.hub = std(COLORS.hub, { roughness: 0.9 });
    M.wood = std(COLORS.wood, { roughness: 0.95 });
    M.woodDark = std(COLORS.woodDark);
    M.dry = std(COLORS.dry, { roughness: 1, flatShading: true });
    M.dryDark = std(COLORS.dryDark, { roughness: 1, flatShading: true });
    M.metal = std('#6B6F6C', { roughness: 0.7 });

    const model = new THREE.Group();
    model.position.copy(CONFIG.subjectPosition);
    scene.add(model);
    buildBase(model);
    buildHouse(model);
    buildWaterTower(model);
    buildVehicle(model);
    buildDetails(model);
  }

  // ---------------- BASE ----------------
  function buildBase(parent) {
    const base = new THREE.Group();

    const topMat = std('#FFFFFF', { map: sandTexture, roughness: 0.98 });
    const sideMat = std('#D2C4AE');
    const midMat = std('#C6B49D');
    const rockMat = std('#92948D');
    const materials = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];

    const top = new THREE.Mesh(new THREE.BoxGeometry(7, 0.32, 7), materials);
    top.position.y = -0.16;
    top.castShadow = true;
    top.receiveShadow = true;
    base.add(top);
    outline(top, 24);

    const mid = addBox(base, 7, 0.24, 7, midMat, 0, -0.44, 0);
    outline(mid, 24);

    const bottom = addBox(base, 7, 0.32, 7, rockMat, 0, -0.72, 0);
    outline(bottom, 24);

    // 层间细线，强调沙层切面
    const seamMat = new THREE.LineBasicMaterial({
      color: '#8F806A', transparent: true, opacity: 0.42, toneMapped: false
    });
    [ -0.31, -0.56 ].forEach(function (y) {
      const pts = [
        new THREE.Vector3(-3.501, y, -3.501), new THREE.Vector3(3.501, y, -3.501),
        new THREE.Vector3(3.501, y, 3.501), new THREE.Vector3(-3.501, y, 3.501)
      ];
      const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), seamMat);
      base.add(loop);
    });

    parent.add(base);
  }

  // ---------------- HOUSE ----------------
  function buildHouse(parent) {
    const house = new THREE.Group();
    house.position.set(-0.55, 0, 0.05);

    const foundation = addBox(house, 2.72, 0.14, 1.92, M.stone, 0, 0.07, 0);
    outline(foundation, 28);

    const walls = addBox(house, 2.5, 1.38, 1.7, M.wall, 0, 0.82, 0);
    outline(walls, 28);

    // 屋顶两坡
    const roofAngle = Math.atan2(0.34, 0.99);
    const roofGeo = new THREE.BoxGeometry(2.82, 0.07, 1.05);
    const roofFront = new THREE.Mesh(roofGeo, M.roof);
    roofFront.position.set(0, 1.69, 0.495);
    roofFront.rotation.x = roofAngle;
    roofFront.castShadow = true; roofFront.receiveShadow = true;
    house.add(roofFront); outline(roofFront, 28);

    const roofBack = new THREE.Mesh(roofGeo.clone(), M.roof);
    roofBack.position.set(0, 1.69, -0.495);
    roofBack.rotation.x = -roofAngle;
    roofBack.castShadow = true; roofBack.receiveShadow = true;
    house.add(roofBack); outline(roofBack, 28);

    const ridge = addBox(house, 2.86, 0.055, 0.1, M.roofDark, 0, 1.865, 0);
    outline(ridge, 28);

    // 山墙三角
    const triShape = new THREE.Shape();
    triShape.moveTo(-0.85, 0);
    triShape.lineTo(0.85, 0);
    triShape.lineTo(0, 0.34);
    triShape.lineTo(-0.85, 0);
    const triGeo = new THREE.ShapeGeometry(triShape);
    [1.245, -1.245].forEach(function (x) {
      const tri = new THREE.Mesh(triGeo, new THREE.MeshStandardMaterial({
        color: COLORS.wall, roughness: 0.94, metalness: 0, side: THREE.DoubleSide
      }));
      tri.rotation.y = Math.PI / 2;
      tri.position.set(x, 1.52, 0);
      tri.castShadow = true;
      house.add(tri);
      const line = new THREE.LineSegments(new THREE.EdgesGeometry(triGeo), inkMat);
      tri.add(line);
    });

    // 瓦楞细线
    [roofFront, roofBack].forEach(function (panel) {
      const positions = [];
      const count = 9;
      for (let i = 0; i < count; i++) {
        const x = -1.32 + (2.64 * i) / (count - 1);
        positions.push(x, 0.041, -0.49, x, 0.041, 0.49);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      panel.add(new THREE.LineSegments(geo, roofLineMat));
    });

    const chimney = addBox(house, 0.24, 0.56, 0.24, M.stone, 0.92, 1.97, -0.23);
    outline(chimney, 28);
    const chimneyCap = addBox(house, 0.32, 0.05, 0.32, M.stoneDark, 0.92, 2.275, -0.23);
    outline(chimneyCap, 28);

    // 门廊平台
    const porch = addBox(house, 2.8, 0.1, 0.92, M.wood, 0, 0.17, 1.26);
    outline(porch, 24);
    const step = addBox(house, 0.82, 0.08, 0.25, M.woodDark, -0.38, 0.12, 1.78);
    outline(step, 24);

    // 门廊柱
    [-1.2, 1.2].forEach(function (x) {
      const post = addBox(house, 0.065, 1.12, 0.065, M.trim, x, 0.78, 1.6);
      outline(post, 24);
    });

    // 门廊顶
    const porchRoof = addBox(house, 2.9, 0.055, 1.02, M.roof, 0, 1.4, 1.2);
    porchRoof.rotation.x = 0.11;
    outline(porchRoof, 24);
    const fascia = addBox(house, 2.9, 0.09, 0.045, M.trim, 0, 1.365, 1.7);
    outline(fascia, 24);

    // 门与门框
    const doorFrame = addBox(house, 0.52, 1.03, 0.03, M.trim, -0.36, 0.73, 0.858);
    outline(doorFrame, 24);
    const door = addBox(house, 0.44, 0.95, 0.04, M.accent, -0.36, 0.72, 0.878);
    outline(door, 24);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), M.hub);
    knob.position.set(-0.2, 0.71, 0.905);
    house.add(knob);

    // 窗
    const frontWin = makeWindow(0.58, 0.46);
    frontWin.position.set(0.38, 0.98, 0.868);
    house.add(frontWin);

    const sideWin = makeWindow(0.55, 0.44);
    sideWin.position.set(1.256, 0.98, -0.06);
    sideWin.rotation.y = Math.PI / 2;
    house.add(sideWin);

    // 门廊木椅
    house.add(makeChair());
    // 小水桶
    const bucket = addCylinder(house, 0.085, 0.075, 0.18, 12, M.metal, -1.35, 0.32, 1.28);
    outline(bucket, 28);
    const bucketHandle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 4, 10, Math.PI), M.metal);
    bucketHandle.position.set(-1.35, 0.41, 1.28);
    house.add(bucketHandle);

    // 门廊招牌
    const signTex = makeSignTexture('补给站', 'SUPPLY');
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.28),
      new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
    signBoard.position.set(0, 1.51, 1.735);
    house.add(signBoard);
    const signBack = addBox(house, 1.06, 0.34, 0.025, M.woodDark, 0, 1.51, 1.705);
    outline(signBack, 24);

    parent.add(house);
  }

  function makeWindow(w, h) {
    const g = new THREE.Group();
    const frame = addBox(g, w + 0.08, h + 0.08, 0.035, M.trim, 0, 0, 0);
    frame.castShadow = false;
    const glass = addBox(g, w, h, 0.02, M.glass, 0, 0, 0.025);
    glass.castShadow = false;
    const mv = addBox(g, 0.018, h, 0.012, M.trim, 0, 0, 0.039);
    mv.castShadow = false;
    const mh = addBox(g, w, 0.018, 0.012, M.trim, 0, 0, 0.039);
    mh.castShadow = false;
    return g;
  }

  function makeChair() {
    const g = new THREE.Group();
    const wood = M.woodDark;
    const seat = addBox(g, 0.3, 0.035, 0.28, wood, 0, 0.4, 0);
    seat.castShadow = true;
    [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]].forEach(function (p) {
      addBox(g, 0.025, 0.36, 0.025, wood, p[0], 0.22, p[1]);
    });
    addBox(g, 0.3, 0.28, 0.025, wood, 0, 0.54, -0.13);
    addBox(g, 0.025, 0.22, 0.025, wood, -0.12, 0.5, -0.13);
    addBox(g, 0.025, 0.22, 0.025, wood, 0.12, 0.5, -0.13);
    g.position.set(0.62, 0.18, 1.28);
    g.rotation.y = -0.35;
    return g;
  }

  // ---------------- WATER TOWER ----------------
  function buildWaterTower(parent) {
    const tower = new THREE.Group();
    tower.position.set(-2.8, 0, 0.2);

    const legMat = M.stoneDark;
    const legs = [[-0.62, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62]];
    const topPoints = legs.map(function (p) {
      return new THREE.Vector3(p[0] * 0.66, 1.66, p[1] * 0.66);
    });
    legs.forEach(function (p, i) {
      beamBetween(tower, new THREE.Vector3(p[0], 0.02, p[1]), topPoints[i], 0.034, legMat);
    });

    // 交叉支撑
    const heights = [0.55, 1.15];
    heights.forEach(function (y) {
      for (let i = 0; i < 4; i++) {
        const a = legs[i];
        const b = legs[(i + 1) % 4];
        const t = y / 1.66;
        const pa = new THREE.Vector3(a[0] * (1 - 0.34 * t), y, a[1] * (1 - 0.34 * t));
        const pb = new THREE.Vector3(b[0] * (1 - 0.34 * t), y, b[1] * (1 - 0.34 * t));
        beamBetween(tower, pa, pb, 0.018, legMat);
      }
    });

    const platform = addBox(tower, 1.12, 0.07, 1.12, M.stone, 0, 1.68, 0);
    outline(platform, 28);

    const tank = addCylinder(tower, 0.58, 0.58, 0.78, 24, M.tower, 0, 2.12, 0);
    outline(tank, 30);
    const band = addCylinder(tower, 0.585, 0.585, 0.075, 24, M.towerDark, 0, 2.16, 0);
    band.castShadow = false;
    const tankTop = addCylinder(tower, 0.61, 0.61, 0.06, 24, M.towerDark, 0, 2.53, 0);
    outline(tankTop, 30);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.61, 0.18, 24), M.towerDark);
    cap.position.set(0, 2.65, 0);
    cap.castShadow = true;
    tower.add(cap); outline(cap, 30);
    const vent = addCylinder(tower, 0.035, 0.035, 0.16, 8, M.metal, 0.15, 2.8, 0);

    // 细梯
    const ladderMat = M.metal;
    [-0.2, 0.2].forEach(function (x) {
      const rail = addBox(tower, 0.026, 1.95, 0.026, ladderMat, x, 1.0, 0.66);
      rail.castShadow = true;
    });
    for (let i = 0; i < 9; i++) {
      addBox(tower, 0.4, 0.018, 0.018, ladderMat, 0, 0.15 + i * 0.21, 0.66);
    }

    // 管道与出水口
    const pipe = addCylinder(tower, 0.033, 0.033, 1.55, 8, M.metal, 0.56, 0.94, 0.3);
    const elbow = addBox(tower, 0.07, 0.07, 0.3, M.metal, 0.56, 0.18, 0.44);
    const tap = addBox(tower, 0.07, 0.1, 0.07, M.towerDark, 0.56, 0.13, 0.62);

    parent.add(tower);
  }

  // ---------------- VEHICLE ----------------
  function buildVehicle(parent) {
    const car = new THREE.Group();
    car.position.set(2.0, 0, 0.7);
    car.rotation.y = -0.16;

    const body = addBox(car, 0.9, 0.38, 1.85, M.vehicle, 0, 0.51, 0);
    outline(body, 24);

    const hood = addBox(car, 0.86, 0.1, 0.56, M.vehicle, 0, 0.73, 0.62);
    outline(hood, 24);

    const cabin = addBox(car, 0.84, 0.42, 1.02, M.vehicle, 0, 0.9, -0.2);
    outline(cabin, 24);

    const roof = addBox(car, 0.88, 0.055, 1.04, M.trim, 0, 1.13, -0.2);
    outline(roof, 24);

    // 车窗
    const windshield = addBox(car, 0.66, 0.27, 0.02, M.glass, 0, 0.93, 0.318);
    windshield.castShadow = false;
    [-0.431, 0.431].forEach(function (x) {
      const side = addBox(car, 0.018, 0.25, 0.6, M.glass, x, 0.94, -0.22);
      side.castShadow = false;
    });

    // 前格栅与车灯
    const grille = addBox(car, 0.56, 0.16, 0.02, M.tire, 0, 0.53, 0.932);
    grille.castShadow = false;
    [-0.29, 0.29].forEach(function (x) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12), M.hub);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(x, 0.65, 0.94);
      car.add(lamp);
    });

    // 车轮
    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16);
    const hubGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.145, 12);
    [[-0.47, 0.62], [0.47, 0.62], [-0.47, -0.62], [0.47, -0.62]].forEach(function (p) {
      const wheel = new THREE.Mesh(wheelGeo, M.tire);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(p[0], 0.23, p[1]);
      wheel.castShadow = true;
      car.add(wheel); outline(wheel, 30);
      const hub = new THREE.Mesh(hubGeo, M.hub);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(p[0], 0.23, p[1]);
      hub.castShadow = false;
      car.add(hub);
    });

    // 备胎
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16), M.tire);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 0.62, -0.96);
    spare.castShadow = true;
    car.add(spare); outline(spare, 30);

    // 车顶行李架
    const rackMat = M.metal;
    [-0.34, 0.34].forEach(function (x) {
      addBox(car, 0.045, 0.03, 0.9, rackMat, x, 1.17, -0.2);
    });
    for (let i = 0; i < 3; i++) {
      addBox(car, 0.72, 0.022, 0.035, rackMat, 0, 1.175, -0.55 + i * 0.35);
    }

    // 保险杠
    const bumper = addBox(car, 0.94, 0.08, 0.08, M.metal, 0, 0.35, 0.93);
    outline(bumper, 24);

    parent.add(car);
  }

  // ---------------- DETAILS ----------------
  function buildDetails(parent) {
    // 木箱
    const crate = new THREE.Group();
    crate.position.set(1.22, 0, 0.5);
    const c1 = addBox(crate, 0.34, 0.3, 0.34, M.wood, 0, 0.15, 0);
    outline(c1, 24);
    const c2 = addBox(crate, 0.28, 0.26, 0.28, M.woodDark, 0.05, 0.43, 0.02);
    outline(c2, 24);
    const c3 = addBox(crate, 0.26, 0.22, 0.26, M.wood, -0.04, 0.11, 0.33);
    c3.rotation.y = 0.18;
    outline(c3, 24);
    parent.add(crate);

    // 路牌
    const sign = new THREE.Group();
    sign.position.set(2.55, 0, -1.75);
    sign.rotation.y = 0.55;
    const post = addBox(sign, 0.06, 1.2, 0.06, M.woodDark, 0, 0.6, 0);
    outline(post, 24);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.4),
      new THREE.MeshBasicMaterial({ map: makeRoadSignTexture(), toneMapped: false, side: THREE.DoubleSide }));
    board.position.set(0, 1.14, 0.04);
    sign.add(board);
    const boardBack = addBox(sign, 0.72, 0.44, 0.025, M.woodDark, 0, 1.14, -0.008);
    outline(boardBack, 24);
    parent.add(sign);

    // 干枯灌木
    addShrub(parent, -2.7, 2.0, 1.0);
    addShrub(parent, 0.9, 2.55, 0.85);
    addShrub(parent, 2.7, 1.45, 0.9);
    addShrub(parent, -3.0, -1.55, 0.72);

    // 碎石
    const rockMat = std('#9C988A', { roughness: 1, flatShading: true });
    const rockMat2 = std('#B5A88F', { roughness: 1, flatShading: true });
    const rand = mulberry32(20241217);
    const spots = [
      [-3.18, -2.75], [-2.75, 2.72], [-1.85, 2.95], [0.15, 3.05], [3.05, 0.55],
      [2.92, -0.85], [1.35, -2.95], [-0.8, -2.9], [2.6, 2.85], [-3.2, 0.15],
      [1.85, 2.2], [-1.5, 2.2], [3.0, 1.9], [-2.2, -2.2]
    ];
    spots.forEach(function (p, i) {
      const r = 0.045 + rand() * 0.11;
      const geo = new THREE.DodecahedronGeometry(r, 0);
      const m = new THREE.Mesh(geo, i % 3 === 0 ? rockMat2 : rockMat);
      m.position.set(p[0], r * 0.55, p[1]);
      m.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      m.scale.y = 0.6 + rand() * 0.4;
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
    });

    // 两块稍大的石头
    [[-2.95, 2.55, 0.2], [2.8, -2.2, 0.16]].forEach(function (p) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(p[2], 0), rockMat);
      rock.position.set(p[0], p[2] * 0.55, p[1]);
      rock.rotation.set(0.4, 0.8, 0.2);
      rock.scale.set(1.2, 0.65, 1.0);
      rock.castShadow = true;
      parent.add(rock);
      outline(rock, 24);
    });

    // 车辙
    addTrack(parent, 0.3);
    addTrack(parent, -0.3);

    // 沙面细纹
    const rippleMat = new THREE.LineBasicMaterial({
      color: COLORS.sandDark, transparent: true, opacity: 0.32, toneMapped: false
    });
    for (let k = 0; k < 3; k++) {
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const x = -3.0 + i * 0.27;
        const z = 2.55 + k * 0.14 + Math.sin(i * 0.55 + k) * 0.035;
        pts.push(new THREE.Vector3(x, 0.006, z));
      }
      parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), rippleMat));
    }
  }

  function addShrub(parent, x, z, scale) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const rand = mulberry32(9001 + Math.floor(x * 10 + z * 3));
    const count = 7;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + rand() * 0.6;
      const tilt = 0.3 + rand() * 0.42;
      const len = 0.32 + rand() * 0.28;
      const dir = new THREE.Vector3(Math.cos(ang) * Math.sin(tilt), Math.cos(tilt), Math.sin(ang) * Math.sin(tilt)).normalize();
      const a = new THREE.Vector3(0, 0.02, 0);
      const b = dir.clone().multiplyScalar(len);
      beamBetween(g, a, b, 0.012, M.dryDark);
      if (i % 2 === 0) {
        const twig = new THREE.Vector3(b.x * 0.55, b.y * 0.72, b.z * 0.55);
        beamBetween(g, b.clone().multiplyScalar(0.55), twig.clone().add(new THREE.Vector3(0.06, 0.12, -0.03)), 0.008, M.dryDark);
      }
    }
    for (let i = 0; i < 4; i++) {
      const clump = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.08 + rand() * 0.06, 0),
        i % 2 === 0 ? M.dry : M.dryDark
      );
      const ang = rand() * Math.PI * 2;
      const rad = 0.05 + rand() * 0.16;
      clump.position.set(Math.cos(ang) * rad, 0.2 + rand() * 0.2, Math.sin(ang) * rad);
      clump.scale.y = 0.65;
      clump.rotation.set(rand() * 2, rand() * 2, rand() * 2);
      clump.castShadow = true;
      g.add(clump);
    }
    parent.add(g);
  }

  function addTrack(parent, offset) {
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const z = -0.35 - i * 0.115;
      const x = 2.0 + offset + Math.sin(i * 0.28) * 0.03;
      pts.push(new THREE.Vector3(x, 0.008, z));
    }
    const mat = new THREE.LineBasicMaterial({
      color: '#B3A188', transparent: true, opacity: 0.4, toneMapped: false
    });
    parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  }

  // ---------------- CAMERA ----------------
  function buildCamera() {
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
    camera.zoom = CONFIG.cameraZoom;
    updateCamera(true);
  }

  const view = { theta: CONFIG.theta, phi: CONFIG.phi, zoom: CONFIG.cameraZoom };
  const targetView = { theta: CONFIG.theta, phi: CONFIG.phi, zoom: CONFIG.cameraZoom };

  function cameraTarget() {
    const landscape = window.innerWidth / window.innerHeight >= 0.9;
    const t = CONFIG.target;
    return landscape
      ? new THREE.Vector3(t.x, t.y, t.z)
      : new THREE.Vector3(0.3, 1.1, -0.3);
  }

  function updateCamera(snap) {
    if (snap) {
      view.theta = targetView.theta;
      view.phi = targetView.phi;
      view.zoom = targetView.zoom;
    }
    const target = cameraTarget();
    const dist = 30;
    const sinPhi = Math.sin(view.phi);
    camera.position.set(
      target.x + dist * sinPhi * Math.sin(view.theta),
      target.y + dist * Math.cos(view.phi),
      target.z + dist * sinPhi * Math.cos(view.theta)
    );
    camera.lookAt(target);
    camera.zoom = view.zoom;
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    let viewH = CONFIG.viewHeight;
    if (aspect < 0.9) {
      viewH = 25.5;
    } else {
      viewH = CONFIG.viewHeight * Math.min(1.4, Math.max(1, 1.6 / aspect));
    }
    camera.left = -viewH * aspect / 2;
    camera.right = viewH * aspect / 2;
    camera.top = viewH / 2;
    camera.bottom = -viewH / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    updateCamera(false);
  }

  // ---------------- CONTROLS ----------------
  function setupControls(dom) {
    let dragging = false;
    let lastX = 0, lastY = 0;
    let moved = false;

    dom.addEventListener('pointerdown', function (e) {
      dragging = true; moved = false;
      lastX = e.clientX; lastY = e.clientY;
      dom.setPointerCapture(e.pointerId);
      dom.classList.add('grabbing');
    });

    dom.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
      targetView.theta -= dx * 0.0055;
      targetView.phi = THREE.MathUtils.clamp(targetView.phi - dy * 0.0045, CONFIG.minPhi, CONFIG.maxPhi);
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      dom.classList.remove('grabbing');
      if (e && e.pointerId !== undefined) {
        try { dom.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    dom.addEventListener('pointerup', endDrag);
    dom.addEventListener('pointercancel', endDrag);

    dom.addEventListener('wheel', function (e) {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.00115);
      targetView.zoom = THREE.MathUtils.clamp(targetView.zoom * factor, CONFIG.minZoom, CONFIG.maxZoom);
    }, { passive: false });

    dom.addEventListener('dblclick', function () {
      targetView.theta = CONFIG.theta;
      targetView.phi = CONFIG.phi;
      targetView.zoom = CONFIG.cameraZoom;
    });

    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
  }

  // ---------------- BOOT ----------------
  function showError(message) {
    const box = document.getElementById('err');
    if (box) {
      box.textContent = message;
      box.style.display = 'block';
    }
    document.body.dataset.error = String(message);
  }

  function init() {
    try {
      paperTexture = makePaperTexture();
      sandTexture = makeSandTexture();

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.95;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.setAttribute('aria-label', '荒漠补给站：纸面上的等距微型立体模型，可拖拽旋转、滚轮缩放');
      renderer.domElement.setAttribute('role', 'img');
      document.getElementById('stage').appendChild(renderer.domElement);

      buildScene();
      buildCamera();
      resize();
      setupControls(renderer.domElement);

      clock = new THREE.Clock();
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      function animate() {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        if (!reduced) {
          const breathe = 1 + Math.sin(t * 0.32) * 0.028;
          keyLight.intensity = 2.35 * breathe;
          hemiLight.intensity = 0.95 * (1 + Math.sin(t * 0.32 + 0.7) * 0.012);
        }
        if (CONFIG.autoRotate) targetView.theta += 0.0015;
        view.theta += (targetView.theta - view.theta) * 0.12;
        view.phi += (targetView.phi - view.phi) * 0.12;
        view.zoom += (targetView.zoom - view.zoom) * 0.14;
        updateCamera(false);
        renderer.render(scene, camera);
      }

      renderer.render(scene, camera);
      document.body.dataset.ready = '1';
      animate();
    } catch (err) {
      showError(err && err.message ? err.message : String(err));
    }
  }

  window.addEventListener('error', function (e) {
    showError(e.message || '脚本运行出错');
  });
  window.addEventListener('unhandledrejection', function (e) {
    showError(String(e.reason || '异步任务出错'));
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
