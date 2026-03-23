/* ================================================================
   WINGS OF BHARAT — 3D IAF Encyclopedia
   script.js
   Three.js globe · 3D card tilt · scroll reveal · modal · filter
   ================================================================ */

'use strict';

/* ══════════════════════════════════════════════════════════════
   0.  SOUND ENGINE  (Web Audio API — zero external files)
   All sounds are synthesized procedurally.
   Triggered only after first user interaction (browser rule).
══════════════════════════════════════════════════════════════ */
const SoundEngine = (() => {
  let ctx = null;         /* AudioContext — created on first interaction  */
  let masterGain = null;  /* Master volume node                           */
  let muted = false;      /* Toggle state                                 */
  let unlocked = false;   /* Has user interacted yet?                     */
  let radarInterval = null;

  /* ── Create context on first gesture ── */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.55;
    masterGain.connect(ctx.destination);

    /* Start ambient radar loop */
    startRadarLoop();
  }

  /* ── Internal: route a node through master gain ── */
  function out(node) {
    node.connect(masterGain);
  }

  /* ── Internal: create gain node ── */
  function gain(val) {
    const g = ctx.createGain();
    g.gain.value = val;
    return g;
  }

  /* ── Internal: create oscillator ── */
  function osc(type, freq) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    return o;
  }

  /* ── Internal: apply reverb-like tail via convolver ── */
  function reverb(duration = 0.4, decay = 2) {
    const len = ctx.sampleRate * duration;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  /* ════════════════════════════════════════
     SOUND DEFINITIONS
  ════════════════════════════════════════ */

  /* 1. Card hover — soft electronic tick + tiny pitch rise */
  function cardHover() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const g   = gain(0);
    out(g);

    const o = osc('sine', 1200);
    o.frequency.linearRampToValueAtTime(1600, now + 0.04);
    o.connect(g);

    g.gain.linearRampToValueAtTime(0.12, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    o.start(now);
    o.stop(now + 0.08);
  }

  /* 2. Card click — deep thud + metallic ring */
  function cardClick() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    /* Thud */
    const gThud = gain(0);
    out(gThud);
    const thud = osc('sine', 120);
    thud.frequency.exponentialRampToValueAtTime(40, now + 0.18);
    thud.connect(gThud);
    gThud.gain.linearRampToValueAtTime(0.5, now + 0.005);
    gThud.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.start(now); thud.stop(now + 0.2);

    /* Metallic ring */
    const gRing = gain(0);
    out(gRing);
    const ring1 = osc('triangle', 2400);
    ring1.connect(gRing);
    gRing.gain.linearRampToValueAtTime(0.09, now + 0.003);
    gRing.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    ring1.start(now); ring1.stop(now + 0.26);
  }

  /* 3. Modal open — cinematic power-up sweep + chord */
  function modalOpen() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    /* Whoosh sweep */
    const gSweep = gain(0);
    out(gSweep);
    const sweep = osc('sawtooth', 80);
    sweep.frequency.exponentialRampToValueAtTime(800, now + 0.35);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;
    filter.frequency.exponentialRampToValueAtTime(4000, now + 0.35);
    sweep.connect(filter); filter.connect(gSweep);
    gSweep.gain.linearRampToValueAtTime(0.28, now + 0.05);
    gSweep.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sweep.start(now); sweep.stop(now + 0.42);

    /* Chord: root + fifth + octave */
    [[220, 0.06], [330, 0.07], [440, 0.07]].forEach(([freq, vol], i) => {
      const gChord = gain(0);
      out(gChord);
      const o = osc('triangle', freq);
      o.connect(gChord);
      const t = now + 0.22 + i * 0.04;
      gChord.gain.linearRampToValueAtTime(vol, t + 0.03);
      gChord.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.start(t); o.stop(t + 0.55);
    });

    /* High shimmer */
    const gShim = gain(0);
    out(gShim);
    const shim = osc('sine', 3200);
    shim.connect(gShim);
    gShim.gain.linearRampToValueAtTime(0.05, now + 0.3);
    gShim.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    shim.start(now + 0.28); shim.stop(now + 0.85);
  }

  /* 4. Modal close — descending sweep + soft click */
  function modalClose() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    const gDown = gain(0);
    out(gDown);
    const down = osc('sine', 600);
    down.frequency.exponentialRampToValueAtTime(80, now + 0.22);
    down.connect(gDown);
    gDown.gain.linearRampToValueAtTime(0.2, now + 0.01);
    gDown.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    down.start(now); down.stop(now + 0.26);

    const gClick = gain(0);
    out(gClick);
    const click = osc('square', 900);
    click.connect(gClick);
    gClick.gain.linearRampToValueAtTime(0.07, now + 0.003);
    gClick.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    click.start(now); click.stop(now + 0.07);
  }

  /* 5. Filter button — short interface beep */
  function filterBeep() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    const g = gain(0);
    out(g);
    const o = osc('square', 880);
    o.connect(g);
    g.gain.linearRampToValueAtTime(0.08, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    o.start(now); o.stop(now + 0.11);

    const g2 = gain(0);
    out(g2);
    const o2 = osc('square', 1100);
    o2.connect(g2);
    g2.gain.linearRampToValueAtTime(0.06, now + 0.04);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    o2.start(now + 0.04); o2.stop(now + 0.14);
  }

  /* 6. Scroll card reveal — soft data-in tick */
  function cardReveal() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const g = gain(0);
    out(g);
    const o = osc('sine', 1800);
    o.frequency.linearRampToValueAtTime(2200, now + 0.04);
    o.connect(g);
    g.gain.linearRampToValueAtTime(0.06, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    o.start(now); o.stop(now + 0.07);
  }

  /* 7. Hero CTA button — launch rumble + jet whoosh */
  function ctaLaunch() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    /* Low rumble */
    const gRumble = gain(0);
    out(gRumble);
    const rumble = ctx.createOscillator();
    rumble.type = 'sawtooth';
    rumble.frequency.value = 60;
    rumble.frequency.linearRampToValueAtTime(30, now + 0.4);
    const dist = ctx.createWaveShaper();
    dist.curve = makeDistCurve(80);
    rumble.connect(dist); dist.connect(gRumble);
    gRumble.gain.linearRampToValueAtTime(0.35, now + 0.05);
    gRumble.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    rumble.start(now); rumble.stop(now + 0.55);

    /* High jet whoosh */
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 400;
    bpf.frequency.exponentialRampToValueAtTime(8000, now + 0.4);
    bpf.Q.value = 0.6;
    src.connect(bpf);
    const gWhoosh = gain(0);
    out(gWhoosh);
    bpf.connect(gWhoosh);
    gWhoosh.gain.linearRampToValueAtTime(0.22, now + 0.05);
    gWhoosh.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    src.start(now); src.stop(now + 0.55);
  }

  /* 8. Ambient radar ping — periodic beep in background */
  function radarPing() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;

    const g = gain(0);
    out(g);
    const o = osc('sine', 880);
    o.connect(g);
    g.gain.linearRampToValueAtTime(0.04, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    o.start(now); o.stop(now + 0.65);

    /* Faint echo */
    const g2 = gain(0);
    out(g2);
    const o2 = osc('sine', 880);
    o2.connect(g2);
    g2.gain.linearRampToValueAtTime(0.015, now + 0.18);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    o2.start(now + 0.18); o2.stop(now + 0.8);
  }

  /* 9. Nav link hover — short tick */
  function navTick() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const g = gain(0);
    out(g);
    const o = osc('square', 1400);
    o.connect(g);
    g.gain.linearRampToValueAtTime(0.055, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    o.start(now); o.stop(now + 0.06);
  }

  /* 10. Keyboard Escape close — soft dismiss */
  function escDismiss() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const g = gain(0);
    out(g);
    const o = osc('sine', 440);
    o.frequency.linearRampToValueAtTime(220, now + 0.15);
    o.connect(g);
    g.gain.linearRampToValueAtTime(0.12, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    o.start(now); o.stop(now + 0.2);
  }

  /* ── Distortion curve helper ── */
  function makeDistCurve(amount) {
    const samples = 256;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  /* ── Radar loop ── */
  function startRadarLoop() {
    if (radarInterval) return;
    radarInterval = setInterval(() => {
      /* Only ping when user is near the top (hero visible) */
      if (window.scrollY < window.innerHeight * 1.2) radarPing();
    }, 4200);
  }

  /* ── Mute toggle ── */
  function toggleMute() {
    muted = !muted;
    if (masterGain) masterGain.gain.value = muted ? 0 : 0.55;
    return muted;
  }

  /* ── Public API ── */
  return {
    unlock,
    cardHover,
    cardClick,
    modalOpen,
    modalClose,
    filterBeep,
    cardReveal,
    ctaLaunch,
    navTick,
    escDismiss,
    toggleMute,
    isMuted: () => muted,
  };
})();

/* ──────────────────────────────────────────────────────────────
   1.  THREE.JS — SCENE SETUP
────────────────────────────────────────────────────────────── */
function initThree() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  /* Renderer */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  /* Scene & Camera */
  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(0, 0, 4.5);

  /* ── STARS ── */
  const starPos = [];
  for (let i = 0; i < 3200; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi   = Math.acos(2 * Math.random() - 1);
    const r     = 40 + Math.random() * 80;
    starPos.push(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.sin(phi) * Math.sin(theta),
      r * Math.cos(phi)
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(starPos), 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x99bbdd, size: 0.07, transparent: true, opacity: .75 })));

  /* ── EARTH GROUP (right side) ── */
  const earthGroup = new THREE.Group();
  earthGroup.position.set(2.6, -0.1, -0.5);
  scene.add(earthGroup);

  /* Core sphere */
  const coreGeo = new THREE.SphereGeometry(1.2, 64, 64);
  const coreMat = new THREE.MeshPhongMaterial({
    color:    0x001840,
    emissive: 0x000d20,
    specular: 0x003388,
    shininess: 25,
  });
  earthGroup.add(new THREE.Mesh(coreGeo, coreMat));

  /* Longitude / latitude wireframe */
  const wireGeo = new THREE.SphereGeometry(1.22, 20, 20);
  earthGroup.add(new THREE.Mesh(wireGeo, new THREE.MeshBasicMaterial({
    color: 0x00e5ff, wireframe: true, transparent: true, opacity: .055,
  })));

  /* Atmosphere glow (back-face) */
  const atmGeo = new THREE.SphereGeometry(1.38, 32, 32);
  earthGroup.add(new THREE.Mesh(atmGeo, new THREE.MeshBasicMaterial({
    color: 0x0055cc, transparent: true, opacity: .07, side: THREE.BackSide,
  })));

  /* Outer atmosphere haze */
  const hazeGeo = new THREE.SphereGeometry(1.5, 32, 32);
  earthGroup.add(new THREE.Mesh(hazeGeo, new THREE.MeshBasicMaterial({
    color: 0x003399, transparent: true, opacity: .03, side: THREE.BackSide,
  })));

  /* Orbit rings */
  function orbitRing(radius, rotX, rotY, color, opacity) {
    const geo = new THREE.TorusGeometry(radius, 0.006, 4, 128);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
    const torus = new THREE.Mesh(geo, mat);
    torus.rotation.x = rotX;
    torus.rotation.y = rotY;
    earthGroup.add(torus);
    return torus;
  }
  const ring1 = orbitRing(1.7,  Math.PI / 2,       0,                0x00e5ff, 0.35);
  const ring2 = orbitRing(2.0,  Math.PI / 3,       Math.PI / 5,      0xff8c00, 0.18);
  const ring3 = orbitRing(2.3,  Math.PI / 2.2,     Math.PI / 3,      0x00ff88, 0.1);
  const rings = [ring1, ring2, ring3];

  /* India marker — lat 20°N, lng 78°E */
  function latLng3D(lat, lng, r) {
    const phi   = (90 - lat) * Math.PI / 180;
    const theta = (lng + 180) * Math.PI / 180;
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
       r * Math.cos(phi),
       r * Math.sin(phi) * Math.sin(theta)
    );
  }
  const indiaPos = latLng3D(20, 78, 1.25);

  const markerMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8c00 })
  );
  markerMesh.position.copy(indiaPos);
  earthGroup.add(markerMesh);

  /* Pulsing glow ring around India */
  const glowMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8c00, transparent: true, opacity: .3 })
  );
  glowMesh.position.copy(indiaPos);
  earthGroup.add(glowMesh);

  /* A few additional country dots */
  const dotColors = [0x00e5ff, 0x00ff88, 0x00e5ff, 0xff8c00];
  [[35, 105], [52, 15], [37, -95], [-10, 135]].forEach(([lat, lng], i) => {
    const pos = latLng3D(lat, lng, 1.24);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 6, 6),
      new THREE.MeshBasicMaterial({ color: dotColors[i], transparent: true, opacity: .6 })
    );
    dot.position.copy(pos);
    earthGroup.add(dot);
  });

  /* Orbiting aircraft dots on each ring */
  const orbitDots = [];
  const orbitData = [
    { radius: 1.7,  rotX: Math.PI/2,   color: 0x00e5ff, speed: 0.007, y: 0 },
    { radius: 2.0,  rotX: Math.PI/3,   color: 0xff8c00, speed: 0.005, y: Math.PI/5 },
    { radius: 2.3,  rotX: Math.PI/2.2, color: 0x00ff88, speed: 0.004, y: Math.PI/3 },
    { radius: 1.85, rotX: Math.PI/2,   color: 0x00e5ff, speed: 0.009, y: Math.PI/6 },
    { radius: 2.15, rotX: Math.PI/2.5, color: 0xff8c00, speed: 0.006, y: Math.PI/4 },
  ];
  orbitData.forEach((od, i) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 6, 6),
      new THREE.MeshBasicMaterial({ color: od.color })
    );
    const trail = new THREE.Mesh(
      new THREE.SphereGeometry(0.01, 5, 5),
      new THREE.MeshBasicMaterial({ color: od.color, transparent: true, opacity: .4 })
    );
    earthGroup.add(mesh, trail);
    orbitDots.push({ mesh, trail, angle: (i / orbitData.length) * Math.PI * 2, ...od });
  });

  /* Floating cyan particles in scene */
  const fPos = [];
  for (let i = 0; i < 280; i++) {
    fPos.push((Math.random()-.5)*10, (Math.random()-.5)*10, (Math.random()-.5)*6);
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fPos), 3));
  scene.add(new THREE.Points(fGeo, new THREE.PointsMaterial({
    color: 0x00e5ff, size: 0.05, transparent: true, opacity: .3
  })));

  /* Lights */
  scene.add(new THREE.AmbientLight(0x112244, 1.8));
  const sun = new THREE.DirectionalLight(0x4488ff, 3.5);
  sun.position.set(5, 3, 5);
  scene.add(sun);
  const warmLight = new THREE.DirectionalLight(0xff6600, 0.6);
  warmLight.position.set(-5, -2, -4);
  scene.add(warmLight);
  const rimLight = new THREE.DirectionalLight(0x00e5ff, 0.4);
  rimLight.position.set(-3, 4, -3);
  scene.add(rimLight);

  /* ── RESIZE ── */
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ── MOUSE / SCROLL STATE ── */
  let mouseX = 0, mouseY = 0, scrollY = 0;

  document.addEventListener('mousemove', e => {
    mouseX = (e.clientX / window.innerWidth  - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  });
  window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

  /* ── ANIMATION LOOP ── */
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    /* Earth rotation */
    earthGroup.rotation.y += 0.0008;

    /* India glow pulse */
    const pulse = .2 + .18 * Math.sin(t * 2.5);
    glowMesh.material.opacity = pulse;
    glowMesh.scale.setScalar(1 + .35 * Math.sin(t * 2));

    /* Orbit dots */
    orbitDots.forEach(d => {
      d.angle += d.speed;
      const cosX = Math.cos(d.rotX), sinX = Math.sin(d.rotX);
      const cosA = Math.cos(d.angle), sinA = Math.sin(d.angle);
      const cosY = Math.cos(d.y),    sinY = Math.sin(d.y);

      /* Rotate orbit plane */
      const x0 = d.radius * cosA;
      const z0 = d.radius * sinA;
      /* tilt by rotX */
      const y1 = -z0 * sinX;
      const z1 =  z0 * cosX;
      /* rotate by y */
      const x2 = x0 * cosY + z1 * sinY;
      const z2 = -x0 * sinY + z1 * cosY;

      d.mesh.position.set(x2, y1, z2);

      /* Trail slightly behind */
      const ta = d.angle - 0.18;
      const tx0 = d.radius * Math.cos(ta);
      const tz0 = d.radius * Math.sin(ta);
      const ty1 = -tz0 * sinX;
      const tz1 =  tz0 * cosX;
      const tx2 = tx0 * cosY + tz1 * sinY;
      const tz2 = -tx0 * sinY + tz1 * cosY;
      d.trail.position.set(tx2, ty1, tz2);
    });

    /* Camera parallax */
    camera.position.x += (mouseX * 0.35 - camera.position.x) * 0.025;
    camera.position.y += (-mouseY * 0.25 - camera.position.y) * 0.025;
    camera.lookAt(0.8, 0, 0);

    /* Scroll parallax — move globe down as user scrolls */
    earthGroup.position.y = -0.1 - scrollY * 0.0012;

    renderer.render(scene, camera);
  }
  animate();
}

/* ──────────────────────────────────────────────────────────────
   2.  CUSTOM CURSOR
────────────────────────────────────────────────────────────── */
function initCursor() {
  const dot  = document.getElementById('c-dot');
  const ring = document.getElementById('c-ring');
  if (!dot || !ring) return;

  let rx = 0, ry = 0;

  document.addEventListener('mousemove', e => {
    dot.style.left  = e.clientX + 'px';
    dot.style.top   = e.clientY + 'px';
    /* Ring follows with spring lag */
    rx += (e.clientX - rx) * 0.18;
    ry += (e.clientY - ry) * 0.18;
    ring.style.left = rx + 'px';
    ring.style.top  = ry + 'px';
  });

  /* Smooth ring tracking */
  let cx = 0, cy = 0;
  (function trackRing() {
    requestAnimationFrame(trackRing);
    const dot  = document.getElementById('c-dot');
    if (!dot) return;
    const tx = parseFloat(dot.style.left) || 0;
    const ty = parseFloat(dot.style.top)  || 0;
    cx += (tx - cx) * 0.14;
    cy += (ty - cy) * 0.14;
    ring.style.left = cx + 'px';
    ring.style.top  = cy + 'px';
  })();

  /* Expand ring on card hover */
  document.addEventListener('mouseover', e => {
    if (e.target.closest('.card')) {
      ring.style.width  = '52px';
      ring.style.height = '52px';
      ring.style.borderColor = 'var(--orange)';
      ring.style.opacity = '0.85';
    } else if (e.target.closest('button, a, .hnav-link')) {
      ring.style.width  = '44px';
      ring.style.height = '44px';
      ring.style.borderColor = 'var(--cyan)';
      ring.style.opacity = '0.9';
    } else {
      ring.style.width  = '32px';
      ring.style.height = '32px';
      ring.style.borderColor = 'var(--cyan)';
      ring.style.opacity = '0.55';
    }
  });
}

/* ──────────────────────────────────────────────────────────────
   3.  HEADER SCROLL EFFECT
────────────────────────────────────────────────────────────── */
function initHeader() {
  const hdr = document.getElementById('site-header');
  if (!hdr) return;
  window.addEventListener('scroll', () => {
    hdr.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });
}

/* ──────────────────────────────────────────────────────────────
   4.  SMOOTH SCROLL
────────────────────────────────────────────────────────────── */
function smoothScroll(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ──────────────────────────────────────────────────────────────
   5.  FETCH DATA → RENDER GRIDS
────────────────────────────────────────────────────────────── */
let aircraftData = [];

async function init() {
  try {
    const res = await fetch('aircraft-data.json');
    aircraftData = await res.json();
  } catch (e) {
    console.error('Failed to load aircraft-data.json', e);
    return;
  }

  renderGrid('active',  'grid-active');
  renderGrid('retired', 'grid-retired');
  renderGrid('future',  'grid-future');

  initCardTilt();
  initScrollReveal();
}

function renderGrid(category, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const planes = aircraftData.filter(a => a.category === category);
  container.innerHTML = planes.map((plane, i) => {
    const globalIdx = aircraftData.indexOf(plane);
    return buildCard(plane, globalIdx, i + 1);
  }).join('');
}

/* ──────────────────────────────────────────────────────────────
   6.  BUILD CARD HTML
────────────────────────────────────────────────────────────── */
function buildCard(plane, gIdx, displayNum) {
  const num      = String(displayNum).padStart(2, '0');
  const badge    = statusBadge(plane.category);
  const imgBlock = plane.img
    ? `<img class="card-img" src="${esc(plane.img)}" alt="${esc(plane.name)}"
           onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
       <div class="card-img-placeholder" style="display:none">
         ${placeholderSVG()} <span>${escHTML(plane.name)}</span>
       </div>`
    : `<div class="card-img-placeholder" style="display:flex">
         ${placeholderSVG()} <span>${escHTML(plane.name)}</span>
       </div>`;

  const specs = plane.specs.slice(0, 4).map(s => `
    <div class="spec">
      <div class="spec-val">${escHTML(s.value)}</div>
      <div class="spec-key">${escHTML(s.key)}</div>
    </div>`).join('');

  return `
    <div class="card" data-cat="${plane.category}" onclick="openModal(${gIdx})">
      <div class="card-shimmer"></div>
      <div class="card-img-wrap">
        ${imgBlock}
        <div class="card-status ${statusClass(plane.category)}">${badge}</div>
        <div class="card-num">${num}</div>
      </div>
      <div class="card-body">
        <div class="card-origin">🏭 ${escHTML(plane.origin)} · ${escHTML(plane.manufacturer)}</div>
        <div class="card-name">${escHTML(plane.name)}</div>
        <div class="card-role">${escHTML(plane.role)}</div>
        <div class="card-desc">${escHTML(plane.description)}</div>
        <div class="card-specs">${specs}</div>
        <div class="card-cta">
          View Details
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </div>
      </div>
    </div>`;
}

/* ──────────────────────────────────────────────────────────────
   7.  3D CARD TILT EFFECT  (mouse-tracking perspective tilt)
       Disabled automatically on touch devices.
────────────────────────────────────────────────────────────── */
function initCardTilt() {
  if (isTouchDevice()) return;   /* no tilt on phones / tablets */
  document.addEventListener('mousemove', onTiltMove);
  document.addEventListener('mouseleave', onTiltReset);
}

function onTiltMove(e) {
  SoundEngine.unlock();  /* unlock AudioContext on first mouse movement */
  const card = e.target.closest('.card');
  /* Reset all non-hovered cards */
  document.querySelectorAll('.card.tilting').forEach(c => {
    if (c !== card) resetCardTransform(c);
  });
  if (!card) return;

  /* Play hover sound only when newly entering a card */
  if (!card.classList.contains('tilting')) {
    SoundEngine.cardHover();
  }

  card.classList.add('tilting');
  const rect    = card.getBoundingClientRect();
  const x       = e.clientX - rect.left;
  const y       = e.clientY - rect.top;
  const cx      = rect.width  / 2;
  const cy      = rect.height / 2;
  const rotX    = ((cy - y) / cy) * 9;
  const rotY    = ((x - cx) / cx) * 9;
  const tz      = 18;

  card.style.transform    = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(${tz}px)`;
  card.style.transition   = 'box-shadow .3s, border-color .3s';

  const shimmer = card.querySelector('.card-shimmer');
  if (shimmer) {
    shimmer.style.background =
      `radial-gradient(circle at ${x}px ${y}px, rgba(0,229,255,0.15) 0%, transparent 62%)`;
  }
}

function onTiltReset(e) {
  const card = e.target.closest('.card');
  if (card) resetCardTransform(card);
}

function resetCardTransform(card) {
  card.classList.remove('tilting');
  card.style.transform  = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
  card.style.transition = 'transform .5s cubic-bezier(.22,.61,.36,1), box-shadow .3s, border-color .3s';
  const shimmer = card.querySelector('.card-shimmer');
  if (shimmer) shimmer.style.background = '';
}

/* Also reset on mouseleave of the card itself */
document.addEventListener('mouseover', e => {
  if (!e.target.closest('.card')) {
    document.querySelectorAll('.card.tilting').forEach(resetCardTransform);
  }
});

/* ──────────────────────────────────────────────────────────────
   8.  SCROLL REVEAL  (Intersection Observer)
────────────────────────────────────────────────────────────── */
function initScrollReveal() {
  const io = new IntersectionObserver(entries => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        const card = entry.target;
        const siblings = Array.from(card.parentElement.children);
        const idx = siblings.indexOf(card);
        card.style.animationDelay = `${(idx % 3) * 0.08}s`;
        card.classList.add('revealed');

        /* Soft tick for each revealed card (staggered) */
        setTimeout(() => SoundEngine.cardReveal(), (idx % 3) * 80);

        io.unobserve(card);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.card').forEach(c => io.observe(c));
}

/* ──────────────────────────────────────────────────────────────
   9.  MODAL  (open / close / populate)
────────────────────────────────────────────────────────────── */
function openModal(gIdx) {
  const plane = aircraftData[gIdx];
  if (!plane) return;

  SoundEngine.unlock();
  SoundEngine.cardClick();
  setTimeout(() => SoundEngine.modalOpen(), 80);  /* slight delay after click thud */

  /* Hero image */
  const img = document.getElementById('m-img');
  img.src   = plane.img || '';
  img.style.display = plane.img ? '' : 'none';

  /* Text */
  document.getElementById('m-name').textContent = plane.name;
  document.getElementById('m-role').textContent = plane.role;
  document.getElementById('m-desc').textContent = plane.description;

  /* Status badge */
  document.getElementById('m-status').innerHTML =
    `<div class="card-status ${statusClass(plane.category)}">${statusBadge(plane.category)}</div>`;

  /* Specs */
  document.getElementById('m-specs').innerHTML = plane.specs.map(s => `
    <div class="m-spec">
      <div class="m-spec-val">${escHTML(s.value)}</div>
      <div class="m-spec-key">${escHTML(s.key)}</div>
    </div>`).join('');

  /* Gallery */
  const gallEl = document.getElementById('m-gallery');
  gallEl.innerHTML = (plane.gallery && plane.gallery.length)
    ? plane.gallery.map(src =>
        `<img class="m-gallery-img" src="${esc(src)}" alt="${esc(plane.name)}" onerror="this.style.display='none'">`
      ).join('')
    : `<div class="m-gallery-placeholder">No gallery images</div>
       <div class="m-gallery-placeholder">Coming soon</div>`;

  document.getElementById('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  SoundEngine.modalClose();
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

function closeModalOverlay(e) {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    SoundEngine.escDismiss();
    closeModal();
  }
});

/* ──────────────────────────────────────────────────────────────
   10.  FILTER
────────────────────────────────────────────────────────────── */
function filterCards(cat, btn) {
  SoundEngine.unlock();
  SoundEngine.filterBeep();
  /* Reset all button classes */
  document.querySelectorAll('.fbtn').forEach(b => {
    b.className = 'fbtn';
    b.querySelector('.fbdot').style.background = '';
  });

  /* Set active class */
  const activeClass = {
    all:     'f-active-all',
    active:  'f-act-active',
    retired: 'f-act-retired',
    future:  'f-act-future',
  }[cat] || 'f-active-all';
  btn.classList.add(activeClass);

  /* Show/hide cards */
  document.querySelectorAll('.card').forEach(card => {
    const show = cat === 'all' || card.dataset.cat === cat;
    card.classList.toggle('hidden', !show);
  });

  /* Show/hide section labels */
  document.querySelectorAll('.sec-label').forEach(sec => {
    if (cat === 'all') {
      sec.style.display = '';
    } else {
      sec.style.display = sec.dataset.section === cat ? '' : 'none';
    }
  });
}

/* ──────────────────────────────────────────────────────────────
   11.  HELPERS
────────────────────────────────────────────────────────────── */
function statusClass(cat) {
  if (cat === 'active')  return 's-active';
  if (cat === 'retired') return 's-retired';
  return 's-future';
}

function statusBadge(cat) {
  if (cat === 'active')  return '<span class="pulse"></span>Active';
  if (cat === 'retired') return 'Retired';
  return '<span class="pulse"></span>In Dev';
}

function placeholderSVG() {
  return `<svg width="64" height="64" viewBox="0 0 64 64" fill="white">
    <path d="M32 6L58 36H44v14H20V36H6L32 6z"/>
  </svg>`;
}

function escHTML(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(str)));
  return d.innerHTML;
}

function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

/* ──────────────────────────────────────────────────────────────
   12.  TOUCH DEVICE DETECTION
────────────────────────────────────────────────────────────── */
const isTouchDevice = () =>
  window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0;

/* ──────────────────────────────────────────────────────────────
   13.  MUTE TOGGLE (called from HTML)
────────────────────────────────────────────────────────────── */
function toggleSound() {
  const muted = SoundEngine.toggleMute();
  document.getElementById('mute-icon-on').style.display  = muted ? 'none'  : '';
  document.getElementById('mute-icon-off').style.display = muted ? ''      : 'none';
  const btn = document.getElementById('mute-btn');
  btn.style.opacity = muted ? '0.4' : '1';
  /* Play a small beep when unmuting to confirm sound is back */
  if (!muted) setTimeout(() => SoundEngine.filterBeep(), 50);
}

/* ──────────────────────────────────────────────────────────────
   14.  BOOTSTRAP
────────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const touch = isTouchDevice();

  initThree();

  if (!touch) {
    initCursor();
    /* Unlock audio context on first mouse move (desktop) */
    document.addEventListener('mousemove', () => SoundEngine.unlock(), { once: true });
  } else {
    const dot  = document.getElementById('c-dot');
    const ring = document.getElementById('c-ring');
    if (dot)  dot.style.display  = 'none';
    if (ring) ring.style.display = 'none';
    document.body.style.cursor = 'auto';

    /* Touch — unlock audio and play card sound on tap */
    document.addEventListener('touchstart', () => SoundEngine.unlock(), { once: true });
    document.addEventListener('touchstart', e => {
      const card = e.target.closest('.card');
      if (card) SoundEngine.cardHover();
    }, { passive: true });
  }

  initHeader();
  init();
});
