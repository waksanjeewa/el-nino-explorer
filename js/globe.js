import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { IMPACTS, TELE_MAP, TELE_CATS } from "./data.js";

const TEX =
  "https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/textures/planets/earth_atmos_2048.jpg";
const TEX_FALLBACK =
  "https://unpkg.com/three-globe@2.31.0/example/img/earth-blue-marble.jpg";

const SST_W = 720;
const SST_H = 360;
const REF_PEAK = 2.6; // strongest modern ONI — used to normalise impact strength

// SST anomaly color ramp (°C): cool blue → white → hot red.
function sstColor(anom) {
  const stops = [
    [-3, [40, 70, 160]], [-1.5, [60, 130, 210]], [-0.4, [120, 190, 220]],
    [0, [255, 255, 255]], [0.5, [255, 235, 140]], [1.5, [255, 165, 60]],
    [2.5, [255, 80, 40]], [4, [180, 20, 50]],
  ];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (anom >= stops[i][0] && anom <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const t = (anom - a[0]) / (b[0] - a[0] || 1);
  return a[1].map((v, i) => Math.round(v + (b[1][i] - v) * t));
}

function lonLatToVec3(lon, lat, r) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

export class Globe {
  constructor(container, opts = {}) {
    this.container = container;
    this.onHover = opts.onHover || (() => {});
    this.scene = new THREE.Scene();

    const w = container.clientWidth || 600;
    const h = container.clientHeight || 600;

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this.camera.position.set(0, 0.6, 3.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.7;
    this.controls.maxDistance = 6;
    this.controls.enablePan = false;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.35;
    // notify app on any camera move (drag, zoom, damping, auto-rotate)
    this.controls.addEventListener("change", () => { this.onViewChange && this.onViewChange(); });

    // ---- Lighting (even, data-viz friendly: zones read on every side) ----
    this.scene.add(new THREE.AmbientLight(0xeaf2ff, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 0.85);
    sun.position.set(-1.2, 1.0, 3);
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xcfe2ff, 1.2);   // lights the far side
    fill.position.set(2.5, -0.5, -2.5);
    this.scene.add(fill);
    const fill2 = new THREE.DirectionalLight(0xbfd6ff, 0.8);
    fill2.position.set(-2.5, 0.5, -1.5);
    this.scene.add(fill2);
    const rim = new THREE.HemisphereLight(0xdcecff, 0x35506e, 0.8);
    this.scene.add(rim);

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._buildEarth();
    this._buildSST();
    this._buildTele();
    this._buildAtmosphere();
    this._buildMarkers();
    this._buildStars();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._hoverId = null;
    this.renderer.domElement.addEventListener("pointermove", (e) => this._onPointerMove(e));
    // tap support (mobile): a tap places the pointer so the next hover-test fires
    this.renderer.domElement.addEventListener("pointerdown", (e) => this._onPointerMove(e));
    this.renderer.domElement.addEventListener("pointerleave", () => { this._hoverId = null; this.onHover(null); });

    this._resize = this._resize.bind(this);
    window.addEventListener("resize", this._resize);
    this._tick = this._tick.bind(this);
    this.renderer.setAnimationLoop(this._tick);
  }

  _buildEarth() {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const geo = new THREE.SphereGeometry(1, 96, 96);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x2a5a86, shininess: 16, specular: 0x335577,
      emissive: 0x0a1a2c, emissiveIntensity: 0.6,
    });
    this.earth = new THREE.Mesh(geo, mat);
    this.group.add(this.earth);
    const apply = (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      mat.map = t; mat.color.set(0xffffff);
      mat.emissive.set(0x16314e); mat.emissiveMap = t; mat.emissiveIntensity = 0.35;
      mat.needsUpdate = true;
    };
    loader.load(TEX, apply, undefined,
      () => loader.load(TEX_FALLBACK, apply));
  }

  _buildSST() {
    this.sstCanvas = document.createElement("canvas");
    this.sstCanvas.width = SST_W; this.sstCanvas.height = SST_H;
    this.sstCtx = this.sstCanvas.getContext("2d");
    this.sstTex = new THREE.CanvasTexture(this.sstCanvas);
    this.sstTex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: this.sstTex, transparent: true, opacity: 0.9, depthWrite: false });
    this.sstMesh = new THREE.Mesh(new THREE.SphereGeometry(1.004, 96, 96), mat);
    this.group.add(this.sstMesh);
    this.sstOpacity = 0.9;
  }

  _buildTele() {
    // patch canvas → sphere overlay
    this.impCanvas = document.createElement("canvas");
    this.impCanvas.width = SST_W; this.impCanvas.height = SST_H;
    this.impCtx = this.impCanvas.getContext("2d");
    this.impTex = new THREE.CanvasTexture(this.impCanvas);
    this.impTex.colorSpace = THREE.SRGBColorSpace;
    this.teleOpacity = 0.92;
    // normal blending: saturated semi-opaque washes tint the (now bright) globe
    // like the reference maps; overlapping zones blend into mixed colors.
    const mat = new THREE.MeshBasicMaterial({ map: this.impTex, transparent: true, opacity: this.teleOpacity, depthWrite: false });
    this.impMesh = new THREE.Mesh(new THREE.SphereGeometry(1.006, 96, 96), mat);
    this.group.add(this.impMesh);
    this.impMesh.visible = true;

    // text labels as camera-facing sprites
    this.labels = new THREE.Group();
    this.group.add(this.labels);
    this.labelData = TELE_MAP.map((r) => {
      const cat = TELE_CATS[r.cat];
      const spr = this._makeLabelSprite(r.label, cat.color);
      spr.position.copy(lonLatToVec3(r.lon, r.lat, 1.045));
      this.labels.add(spr);
      return { spr, r };
    });
    this.labelsVisible = false;   // labels off by default — zones lead
    this.labels.visible = false;
  }

  _makeLabelSprite(text, color) {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    ctx.font = "bold 40px Segoe UI, sans-serif";
    const w = Math.ceil(ctx.measureText(text).width) + 36;
    c.width = w; c.height = 64;
    ctx.font = "bold 40px Segoe UI, sans-serif";
    ctx.textBaseline = "middle"; ctx.textAlign = "center";
    // pill background
    ctx.fillStyle = "rgba(8,12,24,0.72)";
    const r = 16; const x = 2, y = 4, ww = w - 4, hh = 56;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + ww, y, x + ww, y + hh, r);
    ctx.arcTo(x + ww, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r);
    ctx.arcTo(x, y, x + ww, y, r); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, w / 2, 34);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    const hPx = 0.085;                       // label height in world units (small, map-like)
    spr.scale.set(hPx * (w / 64), hPx, 1);
    return spr;
  }

  _buildAtmosphere() {
    const mat = new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      uniforms: { c: { value: new THREE.Color(0x5b9bff) } },
      vertexShader: `varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `varying vec3 vN; uniform vec3 c; void main(){ float i=pow(0.66-dot(vN,vec3(0,0,1.0)),3.0); gl_FragColor=vec4(c,1.0)*i; }`,
    });
    this.group.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 64, 64), mat));
  }

  _buildStars() {
    const g = new THREE.BufferGeometry();
    const n = 1400, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 30 + Math.random() * 30;
      const t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(p) * Math.cos(t);
      pos[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
      pos[i * 3 + 2] = r * Math.cos(p);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xbcd4ff, size: 0.12, sizeAttenuation: true })));
  }

  _buildMarkers() {
    this.markers = new THREE.Group();
    this.group.add(this.markers);
    this.markerData = IMPACTS.map((im) => {
      const color = im.type === "dry" ? 0xff8a3d : 0x35c7ff;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 16, 16),
        new THREE.MeshBasicMaterial({ color }));
      m.position.copy(lonLatToVec3(im.lon, im.lat, 1.03));
      m.userData = im;
      // thin, refined halo ring
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.017, 0.027, 32),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
      ring.position.copy(m.position); ring.lookAt(0, 0, 0);
      // invisible, forgiving hover target
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.copy(m.position); hit.userData = im;
      this.markers.add(m); this.markers.add(ring); this.markers.add(hit);
      return { mesh: m, ring, hit, im, color };
    });
  }

  setMarkersVisible(v) { this.markers.visible = v; }
  setImpactsVisible(v) { this.impMesh.visible = v; this.labels.visible = v && this.labelsVisible; this._teleOn = v; }
  setLabelsVisible(v) { this.labelsVisible = v; this.labels.visible = v && this._teleOn !== false; }
  setTeleOpacity(v) { this.teleOpacity = v; this.impMesh.material.opacity = v; }
  setSSTOpacity(v) { this.sstOpacity = v; this.sstMesh.material.opacity = v; }
  setAutoRotate(v) { this.controls.autoRotate = v; }

  // Paint the SST warm tongue for a given LIVE anomaly (°C, signed) so the
  // pattern grows and fades with the timeline / intensity controls.
  renderSST(anom, warmExtentLon) {
    const ctx = this.sstCtx;
    ctx.clearRect(0, 0, SST_W, SST_H);
    const img = ctx.createImageData(SST_W, SST_H);
    const data = img.data;
    const peak = anom;
    const eastEdge = -82, westEdge = warmExtentLon;
    const lonCenter = (eastEdge + westEdge) / 2;
    const lonSpan = Math.abs(eastEdge - westEdge);

    for (let py = 0; py < SST_H; py++) {
      const lat = 90 - (py / SST_H) * 180;
      for (let px = 0; px < SST_W; px++) {
        const lon = (px / SST_W) * 360 - 180;
        const idx = (py * SST_W + px) * 4;
        let dLon = lon - lonCenter; if (dLon > 180) dLon -= 360; if (dLon < -180) dLon += 360;
        const latFall = Math.exp(-Math.pow((lat - 0) / 11, 2));
        const lonFall = Math.exp(-Math.pow(dLon / (lonSpan * 0.42), 2));
        let a = peak * latFall * lonFall;
        // Peru coastal warm pool
        let dpl = lon + 82; if (dpl > 180) dpl -= 360; if (dpl < -180) dpl += 360;
        a += peak * 0.5 * Math.exp(-(Math.pow((lat + 6) / 8, 2) + Math.pow(dpl / 10, 2)));
        // compensating cool tongue (western Pacific)
        let dcl = lon - 150; if (dcl > 180) dcl -= 360; if (dcl < -180) dcl += 360;
        a -= peak * 0.45 * Math.exp(-(Math.pow(lat / 13, 2) + Math.pow(dcl / 28, 2)));

        let alpha = 0;
        if (Math.abs(a) > 0.1) {
          const [r, g, b] = sstColor(a);
          data[idx] = r; data[idx + 1] = g; data[idx + 2] = b;
          alpha = Math.min(255, Math.abs(a) / 2.6 * 235 + 25);
        }
        data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    this.sstTex.needsUpdate = true;
  }

  // Paint the NOAA "Warm Episode Relationships (DJF)" labeled map. This pattern
  // is the same for every El Niño winter; `factor` (timeline×intensity, 0..1+)
  // controls how strongly it expresses (patch + label opacity).
  hexToRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)].join(","); }
  renderTele(factor) {
    const ctx = this.impCtx;
    ctx.clearRect(0, 0, SST_W, SST_H);
    const f = Math.max(0, Math.min(1, factor));
    const lon2x = (lon) => ((lon + 180) / 360) * SST_W;
    const lat2y = (lat) => ((90 - lat) / 180) * SST_H;
    // Bold, soft, OVERLAPPING washes — overlaps blend (source-over) so e.g.
    // warm+dry mix, conveying that impact is regional, not by country border.
    ctx.globalCompositeOperation = "source-over";
    for (const r of TELE_MAP) {
      const col = this.hexToRgb(TELE_CATS[r.cat].color);
      const cx = lon2x(r.lon), cy = lat2y(r.lat);
      const RAD = 1.22; // enlarge for stronger overlap / feathering
      const rx = (r.lonR / 360) * SST_W * RAD, ry = (r.latR / 180) * SST_H * RAD;
      const R = Math.max(rx, ry);
      for (const ox of [0, r.lon > 0 ? -SST_W : SST_W]) {
        ctx.save();
        ctx.translate(cx + ox, cy); ctx.scale(rx / R, ry / R);
        // gradient defined in LOCAL space (centred at 0,0) so it stays on the blob
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, R);
        g.addColorStop(0, `rgba(${col},${0.74 * f})`);
        g.addColorStop(0.5, `rgba(${col},${0.54 * f})`);
        g.addColorStop(0.82, `rgba(${col},${0.22 * f})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    this.impTex.needsUpdate = true;
    if (this.labelData) for (const ld of this.labelData) ld.spr.material.opacity = f;
  }

  // Per-event impact markers (dots): which appear & how big varies by event.
  updateMarkers(ev, factor, intensity = 1) {
    const scaleOf = (id) => (ev.impactScale && ev.impactScale[id] !== undefined ? ev.impactScale[id] : 1);
    this.markerActive = {}; this.markerStrength = {};
    for (const im of IMPACTS) {
      const sc = scaleOf(im.id);
      const effPeak = ev.peakOni * intensity * sc;
      this.markerActive[im.id] = sc > 0 && effPeak >= im.minOni;
      this.markerStrength[im.id] = Math.max(0, Math.min(1, factor * sc));
    }
    for (const md of this.markerData) {
      const on = this.markerActive[md.im.id] && this.markerStrength[md.im.id] > 0.05;
      md.mesh.visible = on; md.ring.visible = on; md.hit.visible = on;
      md._scale = 0.5 + 0.55 * (this.markerStrength[md.im.id] || 0); // smaller, refined
    }
  }

  // ---- camera sync (for compare mode) ----
  getView() { return { p: this.camera.position.clone(), t: this.controls.target.clone() }; }
  setView(v) { this.camera.position.copy(v.p); this.controls.target.copy(v.t); this.controls.update(); }
  setMirror(other) {
    this._mirror = other || null;
    this.controls.enabled = !other;          // disable direct control while mirrored
    if (other) this.controls.autoRotate = false;
  }

  focus(lon, lat) { this._focusTarget = lonLatToVec3(lon, lat, 3.2); }

  _onPointerMove(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this._pointerPx = { x: e.clientX, y: e.clientY };
  }

  _hoverTest() {
    if (!this._pointerPx) return;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = this.markerData.filter((m) => m.hit.visible).map((m) => m.hit);
    const hits = this.raycaster.intersectObjects(meshes, false);
    const id = hits.length ? hits[0].object.userData.id : null;
    if (id !== this._hoverId) {
      this._hoverId = id;
      const im = id ? hits[0].object.userData : null;
      this.onHover(im, this._pointerPx);
      this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
    }
  }

  _tick() {
    if (this._mirror) {
      this.camera.position.copy(this._mirror.camera.position);
      this.controls.target.copy(this._mirror.controls.target);
      this.camera.lookAt(this.controls.target);
    } else {
      this.controls.update();
    }
    this._hoverTest();
    const t = performance.now() * 0.003;
    if (this.markerData) {
      for (const md of this.markerData) {
        if (!md.mesh.visible) continue;
        const base = md._scale || 1;
        const s = base * (1 + 0.16 * (0.5 + 0.5 * Math.sin(t + md.im.lon))); // gentler pulse
        md.ring.scale.setScalar(s);
        md.mesh.scale.setScalar(this._hoverId === md.im.id ? base * 1.5 : base);
        md.ring.material.opacity = 0.34 * (1 - (s - base) / (base * 0.16 + 1e-3)) + 0.1;
      }
    }
    // hide labels on the far side of the globe
    if (this.labels && this.labels.visible && this.labelData) {
      const camDir = this.camera.position.clone().normalize();
      for (const ld of this.labelData) {
        const n = ld.spr.position.clone().normalize();
        ld.spr.visible = n.dot(camDir) > 0.15;
      }
    }
    if (this._focusTarget) {
      this.camera.position.lerp(this._focusTarget, 0.06);
      if (this.camera.position.distanceTo(this._focusTarget) < 0.05) this._focusTarget = null;
    }
    this.renderer.render(this.scene, this.camera);
  }

  _resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose() {
    window.removeEventListener("resize", this._resize);
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode)
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
  }
}
