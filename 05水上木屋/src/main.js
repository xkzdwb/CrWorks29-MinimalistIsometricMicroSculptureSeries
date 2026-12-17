(() => {
  'use strict';

  const errBox = document.getElementById('err');
  const fail = (message) => {
    if (errBox) {
      errBox.style.display = 'block';
      errBox.textContent = String(message);
    }
    document.body.dataset.error = String(message);
  };
  window.addEventListener('error', (event) => fail(event.message || 'script error'));
  window.addEventListener('unhandledrejection', (event) => {
    fail(event.reason && event.reason.message ? event.reason.message : event.reason);
  });

  const T = THREE;

  // ---------- config ----------
  const CONFIG = {
    paperColor: '#F4F1E8',
    stoneGray: '#8A8F8C',
    paleSand: '#D8CBB8',
    deepBlue: '#1F3A4D',
    ink: '#2B2B2B',
    accentColor: '#B4694F',
    cameraZoom: 1,
    subjectPosition: { x: 0, y: 0.8, z: 0 },
    mainHeight: 0.9,
    paperTextureStrength: 0.08,
    shadowStrength: 0.22,
    autoRotate: false,
    viewHeight: 19,
    theta: Math.PI / 4,
    phi: T.MathUtils.degToRad(55),
    minPhi: 0.55,
    maxPhi: 1.25,
    minZoom: 0.7,
    maxZoom: 2.4
  };

  const REDUCED = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  // ---------- scene ----------
  const scene = new T.Scene();
  scene.background = new T.Color(CONFIG.paperColor);

  // ---------- renderer ----------
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute(
    'aria-label',
    '极简等距微型立体模型：深蓝水面上的水上木屋，木平台、门廊、救生圈与下水细梯；可拖动旋转、滚轮缩放'
  );
  document.getElementById('stage').appendChild(renderer.domElement);
  const canvas = renderer.domElement;

  // ---------- camera ----------
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 240);
  const camTarget = new T.Vector3(CONFIG.subjectPosition.x, CONFIG.subjectPosition.y, CONFIG.subjectPosition.z);
  let theta = CONFIG.theta;
  let phi = CONFIG.phi;
  let zoomCurrent = CONFIG.cameraZoom;
  let targetTheta = theta;
  let targetPhi = phi;
  let targetZoom = zoomCurrent;
  const CAMERA_RADIUS = 48;

  function applyCamera() {
    const sp = Math.sin(phi);
    camera.position.set(
      camTarget.x + CAMERA_RADIUS * sp * Math.cos(theta),
      camTarget.y + CAMERA_RADIUS * Math.cos(phi),
      camTarget.z + CAMERA_RADIUS * sp * Math.sin(theta)
    );
    camera.lookAt(camTarget);
    if (Math.abs(camera.zoom - zoomCurrent) > 0.0001) {
      camera.zoom = zoomCurrent;
      camera.updateProjectionMatrix();
    }
  }

  // ---------- lights ----------
  const hemi = new T.HemisphereLight(0xfff8ea, 0x8a8f8c, 1.5);
  scene.add(hemi);

  const ambient = new T.AmbientLight(0xffffff, 0.32);
  scene.add(ambient);

  const sun = new T.DirectionalLight(0xfff4e2, 2.35);
  sun.position.set(-7.5, 15, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 45;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.target.position.set(0, 0, 0);
  scene.add(sun);
  scene.add(sun.target);
  const sunBaseIntensity = sun.intensity;

  // ---------- paperTexture ----------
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
    ctx.fillStyle = CONFIG.paperColor;
    ctx.fillRect(0, 0, size, size);
    const image = ctx.getImageData(0, 0, size, size);
    const data = image.data;
    const strength = CONFIG.paperTextureStrength;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 255 * strength * 0.42;
      data[i] = Math.max(0, Math.min(255, data[i] + n));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
    }
    ctx.putImageData(image, 0, 0);
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 2 + Math.random() * 11;
      const a = (Math.random() - 0.5) * 0.6;
      ctx.strokeStyle = 'rgba(120,110,95,' + (0.025 + Math.random() * 0.045).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(18, 18);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  function makeWoodTexture(vertical) {
    const size = 256;
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#D8CBB8';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 150; i++) {
      const p = Math.random() * size;
      const len = 12 + Math.random() * 70;
      ctx.strokeStyle = 'rgba(120,100,78,' + (0.025 + Math.random() * 0.035).toFixed(3) + ')';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(p, Math.random() * size);
        ctx.lineTo(p, Math.random() * size);
      } else {
        ctx.moveTo(Math.random() * size, p);
        ctx.lineTo(Math.random() * size, p);
      }
      ctx.stroke();
    }
    for (let p = 32; p < size; p += 32) {
      ctx.strokeStyle = 'rgba(96,78,60,0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
      } else {
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,240,0.16)';
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(p + 2, 0);
        ctx.lineTo(p + 2, size);
      } else {
        ctx.moveTo(0, p + 2);
        ctx.lineTo(size, p + 2);
      }
      ctx.stroke();
    }
    const tex = new T.CanvasTexture(c);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  const paperTexture = makePaperTexture();
  const baseTexture = paperTexture.clone();
  baseTexture.repeat.set(2.4, 2.4);
  baseTexture.needsUpdate = true;
  const wallTexture = makeWoodTexture(true);
  wallTexture.repeat.set(2, 1);
  const deckTexture = makeWoodTexture(false);
  deckTexture.repeat.set(2, 2);

  // ---------- materials ----------
  const matPaper = new T.MeshBasicMaterial({ map: paperTexture, toneMapped: false });
  const matBase = new T.MeshStandardMaterial({ color: 0xffffff, map: baseTexture, roughness: 0.96, metalness: 0 });
  const matWater = new T.MeshStandardMaterial({ color: CONFIG.deepBlue, roughness: 0.58, metalness: 0 });
  const matWoodWall = new T.MeshStandardMaterial({ color: 0xffffff, map: wallTexture, roughness: 0.92, metalness: 0 });
  const matWoodDeck = new T.MeshStandardMaterial({ color: 0xffffff, map: deckTexture, roughness: 0.94, metalness: 0 });
  const matSand = new T.MeshStandardMaterial({ color: CONFIG.paleSand, roughness: 0.95, metalness: 0 });
  const matPiling = new T.MeshStandardMaterial({ color: 0xc9b79c, roughness: 0.95, metalness: 0 });
  const matStone = new T.MeshStandardMaterial({ color: CONFIG.stoneGray, roughness: 0.82, metalness: 0 });
  const matInk = new T.MeshStandardMaterial({ color: CONFIG.deepBlue, roughness: 0.85, metalness: 0 });
  const matOffWhite = new T.MeshStandardMaterial({ color: CONFIG.paperColor, roughness: 0.92, metalness: 0 });
  const matAccent = new T.MeshStandardMaterial({ color: CONFIG.accentColor, roughness: 0.88, metalness: 0 });

  // ---------- helpers ----------
  function makeMesh(geometry, material, cast, receive) {
    const m = new T.Mesh(geometry, material);
    m.castShadow = cast !== false;
    m.receiveShadow = receive !== false;
    return m;
  }

  function addEdges(mesh, opacity) {
    const geo = new T.EdgesGeometry(mesh.geometry, 28);
    const line = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: CONFIG.ink,
        transparent: true,
        opacity: opacity === undefined ? 0.3 : opacity,
        depthWrite: false
      })
    );
    line.renderOrder = 2;
    line.scale.setScalar(1.0015);
    mesh.add(line);
    return line;
  }

  // ---------- base ----------
  const paper = new T.Mesh(new T.PlaneGeometry(260, 260), matPaper);
  paper.rotation.x = -Math.PI / 2;
  scene.add(paper);

  const shadowCatcher = new T.Mesh(
    new T.PlaneGeometry(260, 260),
    new T.ShadowMaterial({ color: CONFIG.ink, opacity: CONFIG.shadowStrength })
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = 0.002;
  shadowCatcher.receiveShadow = true;
  scene.add(shadowCatcher);

  const plinth = makeMesh(new T.BoxGeometry(7.06, 0.12, 7.06), matStone);
  plinth.position.y = 0.06;
  scene.add(plinth);
  addEdges(plinth, 0.24);

  const baseBody = makeMesh(new T.BoxGeometry(7, CONFIG.mainHeight - 0.12, 7), matBase);
  baseBody.position.y = 0.12 + (CONFIG.mainHeight - 0.12) / 2;
  scene.add(baseBody);
  addEdges(baseBody, 0.32);

  const water = makeMesh(new T.BoxGeometry(6.76, 0.06, 6.76), matWater, false, false);
  water.position.y = CONFIG.mainHeight + 0.03;
  scene.add(water);
  addEdges(water, 0.18);

  // ---------- structures ----------
  const deck = makeMesh(new T.BoxGeometry(4, 0.14, 3.2), matWoodDeck);
  deck.position.set(0, 0.98, -0.25);
  scene.add(deck);
  addEdges(deck, 0.26);

  const cabin = new T.Group();
  cabin.position.set(0, 1.05, -0.6);
  scene.add(cabin);

  const wallBack = makeMesh(new T.BoxGeometry(2.2, 1.35, 0.1), matWoodWall);
  wallBack.position.set(0, 0.675, -0.85);
  cabin.add(wallBack);
  addEdges(wallBack, 0.24);

  const wallLeft = makeMesh(new T.BoxGeometry(0.1, 1.35, 1.7), matWoodWall);
  wallLeft.position.set(-1.05, 0.675, 0);
  cabin.add(wallLeft);
  addEdges(wallLeft, 0.24);

  const wallRight = makeMesh(new T.BoxGeometry(0.1, 1.35, 1.7), matWoodWall);
  wallRight.position.set(1.05, 0.675, 0);
  cabin.add(wallRight);
  addEdges(wallRight, 0.24);

  const wallFront = makeMesh(new T.BoxGeometry(2.2, 1.35, 0.1), matWoodWall);
  wallFront.position.set(0, 0.675, 0.85);
  cabin.add(wallFront);
  addEdges(wallFront, 0.24);

  const gableShape = new T.Shape();
  gableShape.moveTo(-1.05, 0);
  gableShape.lineTo(1.05, 0);
  gableShape.lineTo(0, 0.55);
  gableShape.closePath();
  const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.1, bevelEnabled: false });

  const gableFront = makeMesh(gableGeo, matWoodWall);
  gableFront.position.set(0, 1.35, 0.78);
  cabin.add(gableFront);
  addEdges(gableFront, 0.2);

  const gableBack = makeMesh(gableGeo, matWoodWall);
  gableBack.position.set(0, 1.35, -0.88);
  cabin.add(gableBack);
  addEdges(gableBack, 0.2);

  const roofAngle = Math.atan(0.55 / 1.05);
  const roofLength = Math.sqrt(1.05 * 1.05 + 0.55 * 0.55) + 0.08;
  const roofGeo = new T.BoxGeometry(roofLength, 0.06, 1.94);

  function addCorrugation(panel) {
    const points = [];
    for (let i = -3; i <= 3; i++) {
      const z = (i / 3) * 0.86;
      points.push(new T.Vector3(-roofLength / 2 + 0.06, 0.035, z));
      points.push(new T.Vector3(roofLength / 2 - 0.06, 0.035, z));
    }
    const geo = new T.BufferGeometry().setFromPoints(points);
    const line = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({ color: CONFIG.ink, transparent: true, opacity: 0.12, depthWrite: false })
    );
    line.renderOrder = 3;
    panel.add(line);
  }

  const roofRight = makeMesh(roofGeo, matStone);
  roofRight.position.set(0.525, 1.625, 0);
  roofRight.rotation.z = -roofAngle;
  cabin.add(roofRight);
  addEdges(roofRight, 0.28);
  addCorrugation(roofRight);

  const roofLeft = makeMesh(roofGeo, matStone);
  roofLeft.position.set(-0.525, 1.625, 0);
  roofLeft.rotation.z = roofAngle;
  cabin.add(roofLeft);
  addEdges(roofLeft, 0.28);
  addCorrugation(roofLeft);

  const ridgeCap = makeMesh(new T.BoxGeometry(0.08, 0.06, 1.96), matStone);
  ridgeCap.position.set(0, 1.92, 0);
  cabin.add(ridgeCap);
  addEdges(ridgeCap, 0.26);

  const chimney = new T.Group();
  const stack = makeMesh(new T.BoxGeometry(0.2, 0.85, 0.2), matStone);
  chimney.add(stack);
  addEdges(stack, 0.28);
  const cap = makeMesh(new T.BoxGeometry(0.27, 0.06, 0.27), matStone);
  cap.position.y = 0.45;
  chimney.add(cap);
  addEdges(cap, 0.28);
  chimney.position.set(0.42, 1.93, -0.3);
  chimney.rotation.z = -0.1;
  chimney.rotation.x = 0.04;
  cabin.add(chimney);

  // ---------- details ----------
  const doorFrame = makeMesh(new T.BoxGeometry(0.52, 0.86, 0.035), matOffWhite);
  doorFrame.position.set(-0.42, 0.43, 0.912);
  cabin.add(doorFrame);
  addEdges(doorFrame, 0.18);
  const door = makeMesh(new T.BoxGeometry(0.4, 0.74, 0.03), matInk);
  door.position.set(-0.42, 0.41, 0.932);
  cabin.add(door);
  addEdges(door, 0.2);
  const handle = makeMesh(new T.BoxGeometry(0.035, 0.035, 0.035), matAccent);
  handle.position.set(-0.26, 0.39, 0.955);
  cabin.add(handle);

  const windowFrame = makeMesh(new T.BoxGeometry(0.52, 0.44, 0.035), matOffWhite);
  windowFrame.position.set(0.52, 0.82, 0.912);
  cabin.add(windowFrame);
  addEdges(windowFrame, 0.18);
  const windowGlass = makeMesh(new T.BoxGeometry(0.4, 0.32, 0.03), matInk);
  windowGlass.position.set(0.52, 0.82, 0.932);
  cabin.add(windowGlass);
  addEdges(windowGlass, 0.16);
  const mullionH = makeMesh(new T.BoxGeometry(0.4, 0.02, 0.02), matOffWhite);
  mullionH.position.set(0.52, 0.82, 0.952);
  cabin.add(mullionH);
  const mullionV = makeMesh(new T.BoxGeometry(0.02, 0.32, 0.02), matOffWhite);
  mullionV.position.set(0.52, 0.82, 0.952);
  cabin.add(mullionV);

  const buoy = makeMesh(new T.TorusGeometry(0.17, 0.045, 8, 24), matAccent);
  buoy.position.set(1.12, 0.8, 0.32);
  buoy.rotation.y = Math.PI / 2;
  cabin.add(buoy);

  const porchPostGeo = new T.BoxGeometry(0.07, 1.16, 0.07);
  for (const px of [-1.08, 1.08]) {
    const post = makeMesh(porchPostGeo, matPiling);
    post.position.set(px, 0.58, 1.72);
    cabin.add(post);
    addEdges(post, 0.24);
  }
  const porchBeam = makeMesh(new T.BoxGeometry(2.32, 0.06, 0.06), matPiling);
  porchBeam.position.set(0, 1.16, 1.72);
  cabin.add(porchBeam);
  addEdges(porchBeam, 0.22);

  const ladder = new T.Group();
  const railGeo = new T.BoxGeometry(0.035, 0.7, 0.035);
  for (const rx of [1.45, 1.65]) {
    const rail = makeMesh(railGeo, matPiling);
    rail.position.set(rx, 0.71, 0);
    ladder.add(rail);
    addEdges(rail, 0.2);
  }
  for (let i = 0; i < 3; i++) {
    const rung = makeMesh(new T.BoxGeometry(0.24, 0.03, 0.03), matPiling);
    rung.position.set(1.55, 0.5 + i * 0.18, 0);
    ladder.add(rung);
    addEdges(rung, 0.18);
  }
  ladder.position.set(0, 0, 1.36);
  scene.add(ladder);

  const pilingGeo = new T.BoxGeometry(0.1, 0.75, 0.1);
  const pilingSpots = [
    [-2.03, -1.83], [2.03, -1.83],
    [-2.03, 1.33], [2.03, 1.33],
    [-2.03, -0.25], [2.03, -0.25]
  ];
  for (const spot of pilingSpots) {
    const post = makeMesh(pilingGeo, matPiling);
    post.position.set(spot[0], 0.92, spot[1]);
    scene.add(post);
    addEdges(post, 0.24);
  }

  // ---------- outlines / ripples ----------
  const ripples = [];
  function makeRipple(x, z, radius, phase) {
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(new T.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    const geo = new T.BufferGeometry().setFromPoints(pts);
    const line = new T.LineLoop(
      geo,
      new T.LineBasicMaterial({
        color: CONFIG.paperColor,
        transparent: true,
        opacity: 0.22,
        depthWrite: false
      })
    );
    line.position.set(x, CONFIG.mainHeight + 0.068, z);
    line.userData.phase = phase;
    line.userData.baseOpacity = 0.22;
    ripples.push(line);
    scene.add(line);
  }

  for (let i = 0; i < pilingSpots.length; i++) {
    const spot = pilingSpots[i];
    makeRipple(spot[0], spot[1], 0.3, i * 0.8);
    makeRipple(spot[0], spot[1], 0.5, i * 0.8);
  }
  makeRipple(1.55, 1.36, 0.28, 2.1);
  makeRipple(1.55, 1.36, 0.46, 2.1);
  makeRipple(1.55, 1.36, 0.68, 2.1);

  // ---------- controls ----------
  let drag = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    targetTheta -= dx * 0.0055;
    targetPhi = T.MathUtils.clamp(targetPhi - dy * 0.0045, CONFIG.minPhi, CONFIG.maxPhi);
  });
  function endDrag(event) {
    if (drag && drag.id === event.pointerId) {
      drag = null;
      canvas.style.cursor = 'grab';
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const factor = Math.exp(-event.deltaY * 0.0012);
    targetZoom = T.MathUtils.clamp(targetZoom * factor, CONFIG.minZoom, CONFIG.maxZoom);
  }, { passive: false });
  canvas.addEventListener('dblclick', () => {
    targetTheta = CONFIG.theta;
    targetPhi = CONFIG.phi;
    targetZoom = CONFIG.cameraZoom;
  });
  canvas.style.cursor = 'grab';

  // ---------- resize ----------
  function resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    const viewH = Math.max(CONFIG.viewHeight, 13.2 / aspect);
    camera.top = viewH / 2;
    camera.bottom = -viewH / 2;
    camera.left = (-viewH * aspect) / 2;
    camera.right = (viewH * aspect) / 2;
    const shiftX = aspect > 1 ? 0.045 : 0;
    const shiftY = aspect > 1 ? 0.05 : 0.02;
    camera.setViewOffset(w, h, w * shiftX, -h * shiftY, w, h);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', resize);
  resize();
  applyCamera();

  // ---------- animate ----------
  const clock = new T.Clock();
  let firstFrame = true;

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const damp = REDUCED ? 1 : 0.12;
    theta += (targetTheta - theta) * damp;
    phi += (targetPhi - phi) * damp;
    zoomCurrent += (targetZoom - zoomCurrent) * damp;
    if (CONFIG.autoRotate && !REDUCED && !drag) {
      targetTheta += 0.0008;
    }
    applyCamera();
    if (!REDUCED) {
      for (let i = 0; i < ripples.length; i++) {
        const ripple = ripples[i];
        const phase = ripple.userData.phase;
        const s = 1 + 0.055 * Math.sin(t * 0.55 + phase);
        ripple.scale.set(s, 1, s);
        ripple.material.opacity = ripple.userData.baseOpacity + 0.045 * Math.sin(t * 0.55 + phase + 1.1);
      }
      sun.intensity = sunBaseIntensity * (1 + 0.022 * Math.sin(t * 0.35));
    }
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      document.body.dataset.ready = '1';
    }
  }
  animate();
})();
