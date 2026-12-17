/* 塔台27 · 极简等距微型立体模型
   暖白纸面上的混凝土停机坪、控制塔与入口房。 */
(function () {
  'use strict';

  var CONFIG = {
    cameraZoom: 1,
    cameraFrustumHeight: 16.5,
    cameraAzimuth: 45,
    cameraElevation: 35,
    subjectPosition: { x: -0.8, y: 0, z: 0.8 },
    mainHeight: 2.5,
    paperTextureStrength: 0.72,
    accentColor: '#70806A',
    shadowStrength: 0.38,
    autoRotate: false
  };

  var COLORS = {
    paper: 0xF4F1E8,
    stone: 0x8A8F8C,
    sand: 0xD8CBB8,
    blue: 0x1F3A4D,
    ink: 0x2B2B2B,
    concrete: 0xCDCCC3,
    tower: 0xE1D8C5,
    glass: 0x93AAB2,
    accent: 0x70806A
  };

  var errEl = document.getElementById('err');
  var scene, camera, renderer, model, beaconMat;
  var orbitUpdate, clock;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var firstFrame = true;

  function reportError(error) {
    var text = error && error.stack ? error.stack : String(error);
    if (errEl) {
      errEl.style.display = 'block';
      errEl.textContent = text;
    }
    document.body.dataset.error = text;
  }

  window.addEventListener('error', function (event) {
    reportError(event.error || event.message);
  });
  window.addEventListener('unhandledrejection', function (event) {
    reportError(event.reason);
  });

  try {
    init();
  } catch (error) {
    reportError(error);
  }

  function init() {
    var stage = document.getElementById('stage');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.paper);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', '塔台27：暖白纸面上的等距微型控制塔模型');
    renderer.domElement.setAttribute('role', 'img');
    stage.appendChild(renderer.domElement);

    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);

    scene.add(makePaper());
    addLights();

    model = new THREE.Group();
    model.position.set(CONFIG.subjectPosition.x, CONFIG.subjectPosition.y, CONFIG.subjectPosition.z);
    scene.add(model);
    buildBase();
    buildTower();
    buildEntrance();
    buildWalkway();
    buildDetails();

    setupControls();
    resize();
    window.addEventListener('resize', resize);
    clock = new THREE.Clock();
    animate();
  }

  function standard(color, options) {
    options = options || {};
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: options.roughness == null ? 0.92 : options.roughness,
      metalness: options.metalness == null ? 0 : options.metalness,
      transparent: !!options.transparent,
      opacity: options.opacity == null ? 1 : options.opacity,
      flatShading: !!options.flatShading,
      side: options.side == null ? THREE.FrontSide : options.side,
      emissive: options.emissive == null ? 0x000000 : options.emissive,
      emissiveIntensity: options.emissiveIntensity == null ? 0 : options.emissiveIntensity
    });
  }

  var edgeMaterial = new THREE.LineBasicMaterial({
    color: COLORS.ink,
    transparent: true,
    opacity: 0.4,
    depthWrite: false
  });

  function addOutline(mesh) {
    var edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), edgeMaterial);
    edges.renderOrder = 1;
    mesh.add(edges);
  }

  function addBox(parent, width, height, depth, material, x, y, z, outline) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (outline !== false) addOutline(mesh);
    parent.add(mesh);
    return mesh;
  }

  function makePaper() {
    var size = 512;
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#F4F1E8';
    ctx.fillRect(0, 0, size, size);
    var image = ctx.getImageData(0, 0, size, size);
    var data = image.data;
    var strength = CONFIG.paperTextureStrength;
    for (var i = 0; i < data.length; i += 4) {
      var n = (Math.random() - 0.5) * 12 * strength;
      data[i] = Math.max(0, Math.min(255, data[i] + n));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n * 0.7));
    }
    ctx.putImageData(image, 0, 0);
    ctx.globalAlpha = 0.07;
    for (var f = 0; f < 1100; f++) {
      var x = Math.random() * size;
      var y = Math.random() * size;
      var length = 2 + Math.random() * 9;
      var angle = Math.random() * Math.PI;
      ctx.strokeStyle = Math.random() < 0.55 ? '#8a8272' : '#ffffff';
      ctx.lineWidth = 0.5 + Math.random() * 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      ctx.stroke();
    }
    var texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(9, 9);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    var paper = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF, map: texture, toneMapped: false })
    );
    paper.rotation.x = -Math.PI / 2;
    paper.position.y = -0.9;
    paper.receiveShadow = false;
    var catcher = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.ShadowMaterial({ color: COLORS.ink, opacity: 0.08 + CONFIG.shadowStrength * 0.22, transparent: true, depthWrite: false })
    );
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = -0.898;
    catcher.receiveShadow = true;
    var group = new THREE.Group();
    group.add(paper);
    group.add(catcher);
    return group;
  }

  function addLights() {
    var hemi = new THREE.HemisphereLight(0xFFFDF5, COLORS.sand, 0.8 + (1 - CONFIG.shadowStrength) * 0.2);
    scene.add(hemi);
    var ambient = new THREE.AmbientLight(0xFFFDF5, 0.2);
    scene.add(ambient);
    var sun = new THREE.DirectionalLight(0xFFF8EC, 0.95 + CONFIG.shadowStrength * 0.65);
    sun.position.set(6.5, 8.5, 4.2);
    sun.castShadow = true;
    var shadowSize = window.innerWidth < 700 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.left = -8;
    sun.shadow.camera.right = 8;
    sun.shadow.camera.top = 8;
    sun.shadow.camera.bottom = -8;
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 30;
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    sun.target.position.set(0, 0, 0);
    scene.add(sun);
    scene.add(sun.target);
  }

  function buildBase() {
    addBox(model, 7, 0.58, 7, standard(0x9C9D96), 0, -0.61, 0);
    addBox(model, 7.02, 0.32, 7, standard(0xD8CBB8), 0, -0.16, 0);
    addBox(model, 6.4, 0.08, 6.4, standard(COLORS.concrete, { roughness: 0.98 }), 0, 0.04, 0);
    addApronSeams();
  }

  function addApronSeams() {
    var y = 0.081;
    var b = 2.96;
    var p = [];
    function line(x1, z1, x2, z2) { p.push(x1, y, z1, x2, y, z2); }
    line(-b, -b, b, -b);
    line(b, -b, b, b);
    line(b, b, -b, b);
    line(-b, b, -b, -b);
    var joints = [-1.6, 0, 1.6];
    for (var j = 0; j < joints.length; j++) {
      var v = joints[j];
      line(-b, v, b, v);
      line(v, -b, v, b);
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    model.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
      color: COLORS.ink, transparent: true, opacity: 0.11, depthWrite: false
    })));
  }

  function buildTower() {
    var tx = -0.45;
    var tz = -0.2;
    var baseY = 0.08;
    var h = CONFIG.mainHeight;
    var tower = new THREE.Group();
    tower.scale.y = 1.2;
    tower.position.y = -baseY * 0.2;
    model.add(tower);
    addBox(tower, 1.18, 0.05, 1.12, standard(COLORS.stone, { roughness: 0.95 }), tx, baseY + 0.025, tz, false);
    addBox(tower, 1.0, h, 0.95, standard(COLORS.tower, { roughness: 0.95 }), tx, baseY + h / 2, tz);
    addBox(tower, 0.17, 1.72, 0.035, standard(COLORS.blue, { roughness: 0.3, metalness: 0.06 }), tx, 1.36, tz + 0.492, false);
    addBox(tower, 1.02, 0.035, 0.97, standard(COLORS.stone, { roughness: 0.9 }), tx, 2.46, tz, false);

    var floorY = baseY + h + 0.07;
    addBox(tower, 1.84, 0.14, 1.78, standard(COLORS.tower), tx, floorY, tz);
    var glassY = floorY + 0.27;
    addBox(tower, 1.56, 0.4, 1.5, standard(COLORS.glass, {
      roughness: 0.32, metalness: 0.04
    }), tx, glassY, tz);
    var mullion = standard(COLORS.tower, { roughness: 0.9 });
    var posts = [[-0.78, -0.75], [0, -0.75], [0.78, -0.75], [0.78, 0], [0.78, 0.75], [0, 0.75], [-0.78, 0.75], [-0.78, 0]];
    for (var i = 0; i < posts.length; i++) {
      addBox(tower, 0.04, 0.42, 0.04, mullion, tx + posts[i][0], glassY, tz + posts[i][1], false);
    }
    var roofY = glassY + 0.2 + 0.065;
    addBox(tower, 1.98, 0.13, 1.92, standard(COLORS.tower), tx, roofY, tz);
    addRailing(tower, tx, tz, 0.94, 0.9, 3.25, 0.3);

    addAntenna(tower, tx - 0.55, tz - 0.55, 0.52, true);
    addAntenna(tower, tx + 0.52, tz - 0.5, 0.34, false);
    addAntenna(tower, tx + 0.58, tz + 0.42, 0.22, false);
    addDish(tower, tx - 0.58, tz + 0.55);
    addBox(tower, 0.28, 0.12, 0.2, standard(COLORS.stone, { roughness: 0.85 }), tx + 0.55, 3.31, tz - 0.55, false);
  }
  function addRailing(parent, cx, cz, hw, hd, baseY, height) {
    var p = [];
    var top = baseY + height;
    var mid = baseY + height * 0.55;
    function seg(x1, y1, z1, x2, y2, z2) { p.push(x1, y1, z1, x2, y2, z2); }
    seg(cx - hw, top, cz - hd, cx + hw, top, cz - hd);
    seg(cx + hw, top, cz - hd, cx + hw, top, cz + hd);
    seg(cx + hw, top, cz + hd, cx - hw, top, cz + hd);
    seg(cx - hw, top, cz + hd, cx - hw, top, cz - hd);
    seg(cx - hw, mid, cz - hd, cx + hw, mid, cz - hd);
    seg(cx + hw, mid, cz - hd, cx + hw, mid, cz + hd);
    seg(cx + hw, mid, cz + hd, cx - hw, mid, cz + hd);
    seg(cx - hw, mid, cz + hd, cx - hw, mid, cz - hd);
    for (var i = 0; i <= 4; i++) {
      var fx = cx - hw + (2 * hw) * i / 4;
      var fz = cz - hd + (2 * hd) * i / 4;
      seg(fx, baseY, cz - hd, fx, top, cz - hd);
      seg(fx, baseY, cz + hd, fx, top, cz + hd);
      seg(cx - hw, baseY, fz, cx - hw, top, fz);
      seg(cx + hw, baseY, fz, cx + hw, top, fz);
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    parent.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
      color: COLORS.ink, transparent: true, opacity: 0.52, depthWrite: false
    })));
  }

  function addAntenna(parent, x, z, h, beacon) {
    var pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.02, h, 6),
      standard(COLORS.ink, { roughness: 0.7 })
    );
    pole.position.set(x, 3.25 + h / 2, z);
    pole.castShadow = true;
    parent.add(pole);
    if (beacon) {
      beaconMat = new THREE.MeshStandardMaterial({
        color: 0xFFEFCB, emissive: 0xFFE3B0, emissiveIntensity: 0.5, roughness: 0.55
      });
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), beaconMat);
      bulb.position.set(x, 3.25 + h, z);
      parent.add(bulb);
    } else {
      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), standard(COLORS.stone));
      tip.position.set(x, 3.25 + h, z);
      parent.add(tip);
    }
  }

  function addDish(parent, x, z) {
    var points = [];
    for (var i = 0; i <= 8; i++) {
      points.push(new THREE.Vector2(0.02 + (i / 8) * 0.18, (i / 8) * 0.05));
    }
    var dish = new THREE.Mesh(
      new THREE.LatheGeometry(points, 24),
      standard(COLORS.stone, { roughness: 0.85, side: THREE.DoubleSide })
    );
    dish.position.set(x, 3.38, z);
    dish.rotation.set(-0.42, 0.5, 0.1);
    dish.castShadow = true;
    parent.add(dish);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.2, 6), standard(COLORS.stone));
    stem.position.set(x, 3.3, z);
    stem.castShadow = true;
    parent.add(stem);
  }

  function buildEntrance() {
    var hx = -0.45;
    var hz = 0.585;
    addBox(model, 0.95, 0.5, 0.62, standard(COLORS.tower, { roughness: 0.95 }), hx, 0.33, hz);
    addBox(model, 1.03, 0.06, 0.7, standard(COLORS.stone, { roughness: 0.9 }), hx, 0.61, hz, false);
    addBox(model, 0.26, 0.34, 0.03, standard(COLORS.blue, { roughness: 0.35 }), hx - 0.2, 0.25, hz + 0.32, false);
    var texture = makeNumberTexture();
    var plane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.15),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
    );
    plane.position.set(hx + 0.2, 0.4, hz + 0.316);
    plane.renderOrder = 2;
    model.add(plane);
  }

  function makeNumberTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = '#1F3A4D';
    ctx.font = '600 90px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('27', 128, 68);
    var texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  function buildWalkway() {
    var hx = -0.45;
    var endZ = 0.895;
    var startZ = 3.19;
    var length = startZ - endZ;
    addBox(model, 0.3, 0.022, length, standard(COLORS.blue, { roughness: 0.78 }), hx, 0.091, (startZ + endZ) / 2);
    for (var i = 1; i <= 3; i++) {
      addBox(model, 0.3, 0.004, 0.018, standard(COLORS.paper), hx, 0.103, endZ + length * i / 4, false);
    }
    var bollardMat = standard(COLORS.stone, { roughness: 0.85 });
    var spots = [[-0.28, 1.15], [0.28, 1.15], [-0.28, 2.0], [0.28, 2.0]];
    for (var b = 0; b < spots.length; b++) {
      var x = hx + spots[b][0];
      var z = spots[b][1];
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.16, 10), bollardMat);
      post.position.set(x, 0.16, z);
      post.castShadow = true;
      post.receiveShadow = true;
      model.add(post);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), bollardMat);
      cap.position.set(x, 0.245, z);
      model.add(cap);
    }
  }

  function buildDetails() {
    var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.09, 10), standard(COLORS.sand));
    pot.position.set(-1.17, 0.125, 0.95);
    pot.castShadow = true;
    model.add(pot);
    var leafMat = standard(COLORS.accent, { roughness: 0.95, flatShading: true });
    var leaves = [[0, 0.205, 0, 0.075], [-0.045, 0.175, 0.02, 0.055], [0.04, 0.18, -0.015, 0.052]];
    for (var i = 0; i < leaves.length; i++) {
      var leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(leaves[i][3], 0), leafMat);
      leaf.position.set(-1.17 + leaves[i][0], leaves[i][1], 0.95 + leaves[i][2]);
      leaf.castShadow = true;
      model.add(leaf);
    }
  }

  function setupControls() {
    var orbit = {
      theta: THREE.MathUtils.degToRad(CONFIG.cameraAzimuth),
      phi: THREE.MathUtils.degToRad(90 - CONFIG.cameraElevation),
      thetaTarget: THREE.MathUtils.degToRad(CONFIG.cameraAzimuth),
      phiTarget: THREE.MathUtils.degToRad(90 - CONFIG.cameraElevation),
      zoom: CONFIG.cameraZoom,
      zoomTarget: CONFIG.cameraZoom
    };
    var pivot = new THREE.Vector3(0, 0.9, 0);
    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    function applyCamera() {
      var radius = 32;
      var sinPhi = Math.sin(orbit.phi);
      camera.position.set(
        pivot.x + radius * sinPhi * Math.sin(orbit.theta),
        pivot.y + radius * Math.cos(orbit.phi),
        pivot.z + radius * sinPhi * Math.cos(orbit.theta)
      );
      camera.lookAt(pivot);
      camera.zoom = orbit.zoom;
      camera.updateProjectionMatrix();
    }

    applyCamera();

    function onPointerDown(event) {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
    }
    function onPointerMove(event) {
      if (!dragging) return;
      orbit.thetaTarget -= (event.clientX - lastX) * 0.005;
      orbit.phiTarget = Math.max(0.5, Math.min(1.32, orbit.phiTarget - (event.clientY - lastY) * 0.005));
      lastX = event.clientX;
      lastY = event.clientY;
    }
    function onPointerUp(event) {
      dragging = false;
      if (renderer.domElement.hasPointerCapture && renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', function (event) {
      event.preventDefault();
      orbit.zoomTarget = Math.max(0.68, Math.min(1.7, orbit.zoomTarget * Math.exp(-event.deltaY * 0.0012)));
    }, { passive: false });
    renderer.domElement.addEventListener('dblclick', function () {
      orbit.thetaTarget = THREE.MathUtils.degToRad(CONFIG.cameraAzimuth);
      orbit.phiTarget = THREE.MathUtils.degToRad(90 - CONFIG.cameraElevation);
      orbit.zoomTarget = CONFIG.cameraZoom;
    });

    orbitUpdate = function (dt) {
      var ease = 1 - Math.exp(-9 * dt);
      orbit.theta += (orbit.thetaTarget - orbit.theta) * ease;
      orbit.phi += (orbit.phiTarget - orbit.phi) * ease;
      orbit.zoom += (orbit.zoomTarget - orbit.zoom) * ease;
      if (CONFIG.autoRotate && !dragging) orbit.thetaTarget += dt * 0.08;
      applyCamera();
    };
  }

  function resize() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    var aspect = width / height;
    var viewHeight = CONFIG.cameraFrustumHeight;
    if (aspect < 1) viewHeight = Math.max(viewHeight, 12.6 / aspect);
    var viewWidth = viewHeight * aspect;
    camera.left = -viewWidth / 2;
    camera.right = viewWidth / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
  }

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    orbitUpdate(dt);
    if (beaconMat && !reduceMotion) {
      var t = performance.now() * 0.001;
      beaconMat.emissiveIntensity = 0.35 + 0.25 * (0.5 + 0.5 * Math.sin(t * 1.1));
    }
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      document.body.dataset.ready = '1';
    }
  }

})();
