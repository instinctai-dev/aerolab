import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PARTS, PART_BY_ID } from './parts.js';
import { buildControlSurfaces, setDeflection } from './surfaces.js';

const DEG = Math.PI / 180;
const THEMES = {
  dark:  { exposure: 1.0, hemi: 0.38, key: 2.25, rim: 1.7, fill: 0.3, env: 0.5, ground: 0.45, shadow: 0.5 },
  light: { exposure: 1.06, hemi: 0.95, key: 3.1, rim: 0.55, fill: 0.5, env: 0.95, ground: 0.16, shadow: 0.3 },
  paper: { exposure: 1.15, hemi: 1.15, key: 2.2, rim: 0.25, fill: 0.6, env: 0.35, ground: 0.0, shadow: 0.0 },
};

export class Viewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.parts = new Map();
    this.explode = 0; this.explodeTarget = 0;
    this.selected = null; this.detached = null;
    this.mode = 'explore';
    this.theme = 'dark';
    this.accent = 0x5fd0f5;
    this.labels = [];         // {name, el, anchor}
    this._v = new THREE.Vector3();
    this._ray = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    this.onSelect = () => {};
    this.onExplode = () => {};
    this.onReady = () => {};

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.localClippingEnabled = true;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.4, 2200);
    this.camera.position.set(70, 34, 96);
    this.ortho = new THREE.OrthographicCamera(-60, 60, 40, -40, 0.1, 900);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.9;
    this.controls.panSpeed = 0.9;
    this.controls.screenSpacePanning = true;
    this.controls.enablePan = true;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 900;
    this.controls.minPolarAngle = 0.02;
    this.controls.maxPolarAngle = Math.PI - 0.02;

    this._buildLights();
    this._buildGround();
    this._bindPointers();
    this._resize();
    window.addEventListener('resize', () => this._resize());

    this.clock = new THREE.Clock();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _buildLights() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;

    this.hemi = new THREE.HemisphereLight(0xd6ecff, 0x0a1420, 0.45);
    this.scene.add(this.hemi);

    this.key = new THREE.DirectionalLight(0xfff4e6, 2.6);
    this.key.position.set(46, 62, 38);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    const s = 46;
    this.key.shadow.camera.left = -s; this.key.shadow.camera.right = s;
    this.key.shadow.camera.top = s; this.key.shadow.camera.bottom = -s;
    this.key.shadow.camera.near = 1; this.key.shadow.camera.far = 260;
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.4;
    this.scene.add(this.key);

    this.rim = new THREE.DirectionalLight(0x6fd0ff, 1.5);
    this.rim.position.set(-58, 26, -64);
    this.scene.add(this.rim);

    this.fill = new THREE.DirectionalLight(0xffffff, 0.35);
    this.fill.position.set(-24, -30, 40);
    this.scene.add(this.fill);
  }

  _buildGround() {
    const g = new THREE.Mesh(
      new THREE.CircleGeometry(320, 64),
      new THREE.ShadowMaterial({ opacity: 0.45, transparent: true, depthWrite: false })
    );
    g.rotation.x = -Math.PI / 2;
    g.position.y = 0.01;
    g.receiveShadow = true;
    this.ground = g;
    this.scene.add(g);

    // soft light pool under the aircraft
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const grd = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    grd.addColorStop(0, 'rgba(120,200,240,.30)');
    grd.addColorStop(0.45, 'rgba(90,170,220,.10)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    this.pool = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 150),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })
    );
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.position.y = 0.05;
    this.scene.add(this.pool);
  }

  async load(url, onProgress) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(url, (e) => {
      if (e.total) onProgress && onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    });
    const root = gltf.scene;

    // collect meshes + true bounds
    const meshes = [];
    root.traverse((o) => { if (o.isMesh) meshes.push(o); });
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // recentre horizontally, keep tyres on y = 0
    const group = new THREE.Group();
    group.add(root);
    root.position.x -= center.x;
    root.position.z -= center.z;
    this.group = group;
    this.scene.add(group);

    this.size = size; this.center = center;
    this.L = Math.max(size.x, size.z);            // aircraft length scale
    this.groundY = box.min.y;
    this.focusY = center.y;

    // group meshes by their GLB part node (the 18 top-level nodes under the model root)
    const modelRoot = (() => {
      let found = null;
      root.traverse((o) => { if (!found && o.name && o.name.replace(/_/g, ' ') === 'Wide-body airliner') found = o; });
      return found || root;
    })();
    this.modelRoot = modelRoot;
    // cut flaps, ailerons, elevators and rudder out of the one-piece wing and tail
    try {
      const hosts = {};
      modelRoot.children.forEach((c) => { hosts[c.name.replace(/_/g, ' ')] = c; });
      this.surfaces = buildControlSurfaces(modelRoot, hosts);
    } catch (err) { console.warn('control surfaces', err); this.surfaces = []; }
    const partNodes = modelRoot.children.filter((c) => c.name);
    for (const node of partNodes) {
      const name = node.name.replace(/_/g, ' ');
      const meshes = [];
      node.traverse((o) => { if (o.isMesh) meshes.push(o); });
      const mats = [];
      for (const m of meshes) {
        m.castShadow = true; m.receiveShadow = true;
        m.userData.partName = name;
        m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
        const list = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of list) {
          mat.envMapIntensity = 0.6;
          if (mat.emissive) { mat.userData.baseEmissive = mat.emissive.getHex(); mat.userData.baseEmissiveIntensity = mat.emissiveIntensity; }
          mat.userData.baseColor = mat.color ? mat.color.getHex() : 0xffffff;
          mats.push(mat);
        }
      }
      const pbox = new THREE.Box3().setFromObject(node);
      const pc = pbox.getCenter(new THREE.Vector3());
      const wp = node.getWorldPosition(new THREE.Vector3());
      const meta = PART_BY_ID[name];
      const dir = new THREE.Vector3(...((meta && meta.explode) || [0, 0, 0])).multiplyScalar(this.L);
      this.parts.set(name, {
        name, node, mesh: node, meshes, mats,
        base: node.position.clone(), dir,
        offset: pc.clone().sub(wp),
        centerLocal: pc,
      });
    }

    this._buildSamplePoints();
    this._buildInterior();
    this._applyTheme(this.theme);
    this._fitCamera();
    this.onReady({ size, count: this.parts.size });
    return { size, count: this.parts.size };
  }

  /* ---------- interior ---------- */
  _buildInterior() {
    const fus = this.parts.get('Fuselage');
    const g = new THREE.Group();
    if (fus) {
      const b = new THREE.Box3().setFromObject(fus.mesh);
      const s = b.getSize(new THREE.Vector3());
      const cy = (b.min.y + b.max.y) / 2;
      const r = s.y / 2;
      const cabinLen = s.z * 0.62;
      const cabinZ = (b.min.z + b.max.z) / 2 - s.z * 0.02;
      const halfW = Math.min(s.x / 2 * 0.8, 2.55);
      const floorY = cy - r * 0.34;
      const binY = cy + r * 0.46;

      const floorMat = new THREE.MeshStandardMaterial({ color: 0x8e9aa4, roughness: 0.85, metalness: 0.05 });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.1, cabinLen), floorMat);
      floor.position.set(0, floorY, cabinZ);
      g.add(floor);

      // aisle carpets
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 0.4, 0.02, cabinLen),
        new THREE.MeshStandardMaterial({ color: 0x2c3a49, roughness: 1 }));
      carpet.position.set(0, floorY + 0.06, cabinZ);
      g.add(carpet);

      // seat geometry (cushion + back + headrest merged by hand)
      const seatParts = [
        { w: 0.46, h: 0.11, d: 0.48, y: 0.06, z: 0 },
        { w: 0.46, h: 0.62, d: 0.11, y: 0.36, z: -0.21 },
        { w: 0.34, h: 0.17, d: 0.12, y: 0.72, z: -0.22 },
      ];
      const geos = seatParts.map(p => {
        const geo = new THREE.BoxGeometry(p.w, p.h, p.d);
        geo.translate(0, p.y, p.z);
        return geo;
      });
      const seatGeo = mergeGeos(geos);
      const seatMat = new THREE.MeshStandardMaterial({ color: 0x3a5f86, roughness: 0.85, metalness: 0.02 });
      const cols = [-2.27, -1.75, -1.23, -0.52, 0, 0.52, 1.23, 1.75, 2.27].map(x => x * (halfW / 2.5));
      const pitch = 0.84;
      const rows = Math.max(6, Math.min(26, Math.floor(cabinLen / pitch) - 1));
      const inst = new THREE.InstancedMesh(seatGeo, seatMat, cols.length * rows);
      inst.castShadow = false; inst.receiveShadow = false;
      const m4 = new THREE.Matrix4();
      let i = 0;
      for (let r0 = 0; r0 < rows; r0++) {
        const z = cabinZ + cabinLen / 2 - 0.9 - r0 * pitch;
        for (const x of cols) {
          m4.makeTranslation(x, floorY + 0.06, z);
          inst.setMatrixAt(i++, m4);
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      g.add(inst);

      // overhead bins
      const binMat = new THREE.MeshStandardMaterial({ color: 0xb9c3cb, roughness: 0.7, metalness: 0.05 });
      for (const sgn of [-1, 1]) {
        const bin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.52, cabinLen), binMat);
        bin.position.set(sgn * (halfW * 0.74), binY, cabinZ);
        g.add(bin);
      }
      // ceiling light strips
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xdff4ff });
      for (const sgn of [-1, 1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, cabinLen * 0.96), stripMat);
        strip.position.set(sgn * 0.55, binY + 0.62, cabinZ);
        g.add(strip);
      }
      // cabin fill light
      const cl = new THREE.PointLight(0xdcefff, 90, 60, 1.6);
      cl.position.set(0, cy + 0.4, cabinZ + cabinLen * 0.3);
      g.add(cl);
      const cl2 = new THREE.PointLight(0xdcefff, 80, 60, 1.6);
      cl2.position.set(0, cy + 0.4, cabinZ - cabinLen * 0.3);
      g.add(cl2);

      this.cabinInfo = { floorY, binY, cy, cabinLen, cabinZ, halfW, r };
    }
    g.visible = false;
    this.interior = g;
    this.scene.add(g);

    // clipping plane for cutaway (removes the near half when looking from +X)
    this.clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  }

  /* ---------- camera ---------- */
  _buildSamplePoints() {
    const pts = [];
    for (const p of this.parts.values()) {
      for (const m of p.meshes) {
        const pos = m.geometry.attributes.position;
        if (!pos) continue;
        const step = Math.max(1, Math.floor(pos.count / 90));
        for (let i = 0; i < pos.count; i += step) {
          const v = new THREE.Vector3().fromBufferAttribute(pos, i);
          m.localToWorld(v);
          pts.push(v);
        }
      }
    }
    this.samplePts = pts;
  }

  _fitCamera(animate = false) {
    const { dist, target } = this._stageFit();
    const a = 34 * DEG, e = 11 * DEG;
    const pos = new THREE.Vector3(
      target.x + Math.sin(a) * Math.cos(e) * dist,
      target.y + Math.sin(e) * dist,
      target.z + Math.cos(a) * Math.cos(e) * dist
    );
    this.controls.target.copy(target);
    this.camera.position.copy(pos);
    this.controls.update();
    this.homeCam = { pos: pos.clone(), target: target.clone() };
    return { pos, target };
  }

  // measured fit: project the model bounds and solve for the distance that fills the free stage area
  _stageFit(azDeg = 34, elDeg = 11, fill = 0.94) {
    const W = this.canvas.clientWidth || window.innerWidth;
    const H = this.canvas.clientHeight || window.innerHeight;
    const portrait = H > W;
    const top = portrait ? 100 : 80;
    const bottom = portrait ? H - 300 : H - 84;
    const yTopN = 1 - (2 * top) / H;
    const yBotN = 1 - (2 * bottom) / H;
    const cyN = (yTopN + yBotN) / 2;
    const halfHN = Math.max(0.15, (yTopN - yBotN) / 2);

    const corners = this.samplePts && this.samplePts.length ? this.samplePts : (() => {
      const b = new THREE.Box3().setFromObject(this.modelRoot || this.group);
      const out = [];
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.push(new THREE.Vector3(x, y, z));
      return out;
    })();

    const target = new THREE.Vector3(0, this.focusY, 0);
    const cam = new THREE.PerspectiveCamera(this.camera.fov, W / H, 0.4, 6000);
    const az = azDeg * DEG, el = elDeg * DEG;
    let d = this.L * 2.2;
    for (let pass = 0; pass < 3; pass++) {
      for (let iter = 0; iter < 7; iter++) {
        cam.position.set(
          target.x + Math.sin(az) * Math.cos(el) * d,
          target.y + Math.sin(el) * d,
          target.z + Math.cos(az) * Math.cos(el) * d
        );
        cam.lookAt(target);
        cam.updateMatrixWorld(true);
        cam.updateProjectionMatrix();
        let maxX = 0, minY = 9, maxY = -9;
        for (const c of corners) {
          const v = c.clone().project(cam);
          maxX = Math.max(maxX, Math.abs(v.x));
          minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
        }
        const need = Math.max(maxX / (0.97 * fill), ((maxY - minY) / 2) / (halfHN * fill));
        if (Math.abs(need - 1) < 0.015) break;
        d *= Math.max(0.5, Math.min(2, need));
      }
      cam.position.set(
        target.x + Math.sin(az) * Math.cos(el) * d,
        target.y + Math.sin(el) * d,
        target.z + Math.cos(az) * Math.cos(el) * d
      );
      cam.lookAt(target); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
      let minY = 9, maxY = -9;
      for (const c of corners) { const v = c.clone().project(cam); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); }
      const centerN = (minY + maxY) / 2;
      const worldPerNdc = 2 * d * Math.tan((this.camera.fov * DEG) / 2);
      target.y += (centerN - cyN) * worldPerNdc * 0.5;
    }
    return { dist: d, target };
  }

  fitStage() {
    const { pos, target } = this._fitCamera();
    this._tween = { from: this.camera.position.clone(), to: pos, tf: this.controls.target.clone(), tt: target, t: 0, dur: 0.7 };
  }

  setCamera({ az = 40, el = 12, dist = null, target = null }, animate = true) {
    const base = this._stageFit(az, el);
    const d = dist || base.dist;
    const t = base.target.clone();
    if (target === 'nose') t.set(0, this.focusY * 0.85, this.size.z * 0.33);
    else if (target === 'engine') t.set(this.size.x * 0.16, this.focusY * 0.5, this.size.z * 0.05);
    else if (target === 'tail') t.set(0, this.focusY * 1.05, -this.size.z * 0.36);
    else if (target === 'cabin') t.set(0, (this.cabinInfo ? this.cabinInfo.cy : this.focusY) - (base.target.y ? 0 : 0), this.size.z * 0.05);
    else if (target && target.isVector3) t.copy(target);

    const a = az * DEG, e = el * DEG;
    const pos = new THREE.Vector3(
      t.x + Math.sin(a) * Math.cos(e) * d,
      t.y + Math.sin(e) * d,
      t.z + Math.cos(a) * Math.cos(e) * d
    );
    this._tween = { from: this.camera.position.clone(), to: pos, tf: this.controls.target.clone(), tt: t, t: 0, dur: animate ? 0.85 : 0.01 };
    if (!animate) { this.camera.position.copy(pos); this.controls.target.copy(t); this.controls.update(); this._tween = null; }
  }

  resetCamera() {
    if (!this.homeCam) return;
    this._tween = { from: this.camera.position.clone(), to: this.homeCam.pos.clone(), tf: this.controls.target.clone(), tt: this.homeCam.target.clone(), t: 0, dur: 0.8 };
  }

  /* ---------- theme ---------- */
  setTheme(name) {
    this.theme = name;
    this._applyTheme(name);
  }

  _applyTheme(name) {
    const T = THEMES[name] || THEMES.dark;
    this.renderer.toneMappingExposure = T.exposure;
    this.hemi.intensity = T.hemi;
    this.key.intensity = T.key;
    this.rim.intensity = T.rim;
    this.fill.intensity = T.fill;
    this.ground.material.opacity = T.ground;
    this.pool.visible = name !== 'paper';
    this.pool.material.opacity = name === 'dark' ? 0.85 : 0.35;
    this.rim.color.set(name === 'dark' ? 0x6fd0ff : 0xdfe9f2);
    for (const p of this.parts.values()) p.mats.forEach((m) => { m.envMapIntensity = T.env; });
    if (name === 'paper') { this.scene.background = new THREE.Color(0xeef0ee); this.pool.visible = false; }
    else { this.scene.background = null; }
  }

  /* ---------- control surfaces ---------- */
  setSurface(name, deg) { setDeflection(this.surfaces || [], name, deg); }
  surfaceAngle(name) { const c = (this.surfaces || []).find((x) => x.name === name); return c ? (c.angle || 0) : 0; }

  /* ---------- explode ---------- */
  setExplode(v, instant = false) {
    this.explodeTarget = Math.max(0, Math.min(100, v));
    if (instant) { this.explode = this.explodeTarget; this._applyExplode(); }
  }

  _applyExplode() {
    const t = this.explode / 100;
    for (const p of this.parts.values()) {
      if (p.name === this.detached) continue;
      p.mesh.position.copy(p.base).addScaledVector(p.dir, t);
    }
  }

  /* ---------- selection ---------- */
  select(name) {
    if (this.selected === name) return;
    this._clearHighlight();
    this.selected = name || null;
    if (name && this.parts.has(name)) {
      const p = this.parts.get(name);
      // the wing and tail read as one assembly with the control surfaces cut out of them
      const fam = [p];
      if (name === 'Wings') for (const q of this.parts.values()) { if (/^(Inboard flap|Outboard flap|Aileron)/.test(q.name)) fam.push(q); }
      if (name === 'Tail') for (const q of this.parts.values()) { if (/^(Elevator|Rudder)/.test(q.name)) fam.push(q); }
      fam.forEach((f) => f.mats.forEach((m) => {
        if (m.emissive) { m.emissive.setHex(this.accent); m.emissiveIntensity = 1.1; }
      }));
      for (const q of this.parts.values()) {
        if (fam.includes(q)) continue;
        q.mats.forEach((m) => { if (m.color) m.color.setHex(m.userData.baseColor).multiplyScalar(this.theme === 'dark' ? 0.55 : 0.8); });
      }
      p.outlines = p.meshes.map((mesh) => {
        const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({
          color: this.accent, side: THREE.BackSide, transparent: true, opacity: 0.85,
        }));
        o.scale.setScalar(1.006);
        o.renderOrder = -1;
        o.userData.isOutline = true;
        mesh.add(o);
        return o;
      });
    }
    this.onSelect(this.selected);
  }

  _clearHighlight() {
    if (!this.selected || !this.parts.has(this.selected)) return;
    const p = this.parts.get(this.selected);
    for (const q of this.parts.values()) q.mats.forEach((m) => {
      if (m.emissive) {
        m.emissive.setHex(m.userData.baseEmissive || 0x000000);
        m.emissiveIntensity = m.userData.baseEmissiveIntensity != null ? m.userData.baseEmissiveIntensity : 1;
      }
    });
    if (p.outlines) {
      p.outlines.forEach((o) => { o.parent && o.parent.remove(o); o.material.dispose(); });
      p.outlines = null;
    }
    for (const q of this.parts.values()) q.mats.forEach((m) => { if (m.color) m.color.setHex(m.userData.baseColor); });
  }

  /* ---------- detach / drag ---------- */
  detach(name) {
    if (!this.parts.has(name)) return;
    if (this.detached) this.attach();
    const p = this.parts.get(name);
    this.detached = name;
    const out = p.dir.clone();
    if (out.length() < 0.01) out.set(0, this.size.y * 0.55, this.size.z * 0.25);
    else out.multiplyScalar(1.6);
    this._detachTween = { p, from: p.mesh.position.clone(), to: p.base.clone().add(out), t: 0, dur: 0.7 };
    for (const q of this.parts.values()) {
      if (q.name === name) continue;
      q.mats.forEach(m => { if (m.color) m.color.setHex(m.userData.baseColor).multiplyScalar(this.theme === 'dark' ? 0.5 : 0.72); });
    }
  }

  attach() {
    if (!this.detached) return;
    const p = this.parts.get(this.detached);
    this._detachTween = null;
    this.detached = null;
    p.mesh.position.copy(p.base).addScaledVector(p.dir, this.explode / 100);
    for (const q of this.parts.values()) q.mats.forEach(m => { if (m.color) m.color.setHex(m.userData.baseColor); });
  }

  /* ---------- cabin ---------- */
  setCabin(on, inside = false) {
    this.mode = on ? (inside ? 'inside' : 'cabin') : 'explore';
    if (this.interior) this.interior.visible = on;
    const shellNames = ['Fuselage', 'Cabin windows', 'Door seams', 'Nose shell 22', 'Nose shell 24', 'Nose shell 24', 'Nose livery stripe', 'Cockpit glass'];
    for (const n of shellNames) {
      const p = this.parts.get(n); if (!p) continue;
      p.mats.forEach(m => {
        m.clippingPlanes = on && !inside ? [this.clipPlane] : null;
        m.clipShadows = on && !inside;
        m.needsUpdate = true;
      });
    }
    if (on) {
      this.setExplode(0, true);
      if (inside && this.cabinInfo) {
        const c = this.cabinInfo;
        this.setCamera({ az: 90, el: 2, dist: 26, target: new THREE.Vector3(0, c.cy, c.cabinZ + c.cabinLen * 0.36) }, true);
        // look aft down the aisle
        setTimeout(() => {
          this._tween = { from: this.camera.position.clone(), to: new THREE.Vector3(0, c.cy + 0.1, c.cabinZ + c.cabinLen * 0.34), tf: this.controls.target.clone(), tt: new THREE.Vector3(0, c.cy - 0.05, c.cabinZ - c.cabinLen * 0.5), t: 0, dur: 1.1 };
        }, 30);
      } else {
        this.setCamera({ az: 96, el: 8, target: 'cabin' }, true);
      }
    } else {
      this.fitStage();
    }
  }

  /* ---------- board ---------- */
  setBoard(on) {
    this.board = on;
    if (on) {
      this._prevTheme = this.theme;
      this._applyTheme('paper');
      this.scene.background = new THREE.Color(0xeef0ee);
      this.pool.visible = false;
      this.ground.visible = false;
      if (this.interior) this.interior.visible = false;
      // orthographic side elevation
      const aspect = this.canvas.clientWidth / this.canvas.clientHeight;
      let halfW = this.size.z * 0.55, halfH = halfW / aspect;
      this.ortho.left = -halfW; this.ortho.right = halfW; this.ortho.top = halfH; this.ortho.bottom = -halfH;
      this.ortho.updateProjectionMatrix();
      this.boardTarget = new THREE.Vector3(0, this.focusY * 0.98, 0);
      this.ortho.position.set(300, this.focusY * 0.98, 0);
      this.ortho.up.set(0, 1, 0);
      this.ortho.lookAt(this.boardTarget);
      this._setBoardMaterials(true);
    } else {
      this.ground.visible = true;
      this._setBoardMaterials(false);
      this._applyTheme(this._prevTheme || 'dark');
    }
  }

  _setBoardMaterials(on) {
    for (const p of this.parts.values()) {
      p.mats.forEach((m) => {
        if (on) {
          m.userData.saved = { color: m.color.getHex(), emissive: m.emissive ? m.emissive.getHex() : 0 };
          if (m.color) m.color.setHex(0xd9e2e4);
          if (m.emissive) { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
          m.roughness = 1; m.metalness = 0;
        } else if (m.userData.saved) {
          if (m.color) m.color.setHex(m.userData.saved.color);
          if (m.emissive) m.emissive.setHex(m.userData.saved.emissive);
          m.needsUpdate = true;
        }
      });
    }
  }

  /* ---------- pointer ---------- */
  _bindPointers() {
    const el = this.canvas;
    let down = null, moved = 0, pointers = 0, dragInfo = null;

    const ndc = (ev) => {
      const r = el.getBoundingClientRect();
      return new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    };

    el.addEventListener('pointerdown', (ev) => {
      pointers++;
      if (pointers > 1) { down = null; return; }
      moved = 0;
      down = { x: ev.clientX, y: ev.clientY, t: performance.now(), id: ev.pointerId };
      // start dragging a detached part if the pointer is on it
      if (this.detached) {
        const hit = this.pick(ndc(ev));
        if (hit === this.detached) {
          const p = this.parts.get(this.detached);
          const n = new THREE.Vector3();
          this.camera.getWorldDirection(n);
          const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n.negate(), p.mesh.position.clone());
          const hitPoint = new THREE.Vector3();
          this._ray.setFromCamera(ndc(ev), this.camera);
          this._ray.ray.intersectPlane(plane, hitPoint);
          dragInfo = { name: this.detached, plane, offset: p.mesh.position.clone().sub(hitPoint) };
          this.controls.enabled = false;
          el.setPointerCapture(ev.pointerId);
        }
      }
    });

    el.addEventListener('pointermove', (ev) => {
      if (down) moved = Math.max(moved, Math.hypot(ev.clientX - down.x, ev.clientY - down.y));
      if (dragInfo) {
        const p = this.parts.get(dragInfo.name);
        const pt = new THREE.Vector3();
        this._ray.setFromCamera(ndc(ev), this.camera);
        if (this._ray.ray.intersectPlane(dragInfo.plane, pt)) {
          p.mesh.position.copy(pt.add(dragInfo.offset));
        }
      }
    });

    const up = (ev) => {
      pointers = Math.max(0, pointers - 1);
      if (dragInfo) { dragInfo = null; this.controls.enabled = true; down = null; return; }
      if (!down) return;
      const dt = performance.now() - down.t;
      if (moved < 9 && dt < 600) {
        const hit = this.pick(ndc(ev));
        this.select(hit || null);
      }
      down = null;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', () => { pointers = 0; down = null; if (dragInfo) { dragInfo = null; this.controls.enabled = true; } });

    // double tap -> zoom to part
    let lastTap = 0, lastHit = null;
    el.addEventListener('pointerup', (ev) => {
      const now = performance.now();
      if (moved < 9 && now - lastTap < 320 && lastHit && lastHit === this.selected) this.focusPart(this.selected);
      if (moved < 9) { lastTap = now; lastHit = this.selected; }
    });
  }

  pick(ndcPoint) {
    this._ray.setFromCamera(ndcPoint, this.camera);
    const meshes = [...this.parts.values()].flatMap(p => p.meshes);
    const hits = this._ray.intersectObjects(meshes, false);
    for (const h of hits) {
      if (h.object.visible && h.object.userData.partName) return h.object.userData.partName;
    }
    return null;
  }

  focusPart(name) {
    const p = this.parts.get(name);
    if (!p) return;
    const box = new THREE.Box3().setFromObject(p.mesh);
    const c = box.getCenter(new THREE.Vector3());
    const s = box.getSize(new THREE.Vector3()).length();
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    const pos = c.clone().addScaledVector(dir, Math.max(14, s * 1.5));
    this._tween = { from: this.camera.position.clone(), to: pos, tf: this.controls.target.clone(), tt: c, t: 0, dur: 0.75 };
  }

  /* ---------- labels ---------- */
  project(vec3) {
    const v = vec3.clone();
    v.project(this.camera);
    return { x: (v.x * 0.5 + 0.5), y: (-v.y * 0.5 + 0.5), z: v.z };
  }

  /* ---------- loop ---------- */
  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.board) {
      const aspect = w / h;
      let halfW = this.size.z * 0.55, halfH = halfW / aspect;
      this.ortho.left = -halfW; this.ortho.right = halfW; this.ortho.top = halfH; this.ortho.bottom = -halfH;
      this.ortho.updateProjectionMatrix();
    }
  }

  _animate() {
    requestAnimationFrame(this._animate);
    const dt = Math.min(0.05, this.clock.getDelta());

    // explode easing
    if (Math.abs(this.explode - this.explodeTarget) > 0.05) {
      this.explode += (this.explodeTarget - this.explode) * Math.min(1, dt * 7);
      this._applyExplode();
      this.onExplode(this.explode);
    }

    // detach tween
    if (this._detachTween) {
      const d = this._detachTween;
      d.t = Math.min(1, d.t + dt / d.dur);
      const e = 1 - Math.pow(1 - d.t, 3);
      d.p.mesh.position.lerpVectors(d.from, d.to, e);
      if (d.t >= 1) this._detachTween = null;
    }

    // camera tween
    if (this._tween) {
      const tw = this._tween;
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const e = tw.t < 0.5 ? 4 * tw.t ** 3 : 1 - Math.pow(-2 * tw.t + 2, 3) / 2;
      this.camera.position.lerpVectors(tw.from, tw.to, e);
      this.controls.target.lerpVectors(tw.tf, tw.tt, e);
      if (tw.t >= 1) this._tween = null;
    }

    this.controls.update();

    if (this.board) {
      this.renderer.render(this.scene, this.ortho);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

/* merge simple box geometries without importing utils */
function mergeGeos(geos) {
  let total = 0, idxTotal = 0;
  geos.forEach(g => { total += g.attributes.position.count; idxTotal += g.index ? g.index.count : 0; });
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const idx = new Uint16Array(idxTotal);
  let vo = 0, io = 0;
  geos.forEach(g => {
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    const gi = g.index.array;
    for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo;
    vo += g.attributes.position.count; io += gi.length;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
