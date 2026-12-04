/* =========================================================
   HERO — Three.js « surface d'eau »
   · diaporama automatique avec transition liquide
   · ondulations interactives (souris / toucher)
   · reflets de lumière sur l'eau
   · qualité adaptative pour rester fluide partout
   ========================================================= */
(function () {
  'use strict';

  const SLIDES = [
    { src: 'piscine-clubhouse', water: 1 },
    { src: 'golf-trou', water: 0 },
    { src: 'piscine-courbe', water: 1 },
    { src: 'golf-drapeau', water: 0 }
  ];

  const canvas = document.querySelector('[data-hero-gl]');
  const api = {
    ok: false,
    count: SLIDES.length,
    current: 0,
    uniforms: null,
    ripple: function () {},
    goTo: function () {},
    ready: null
  };
  window.HeroGL = api;

  if (!canvas || typeof THREE === 'undefined' || /[?&]nogl\b/.test(location.search)) {
    api.ready = Promise.resolve(false);
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    api.ready = Promise.resolve(false);
    return;
  }

  const isSmall = window.matchMedia('(max-width: 900px)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let DPR = Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0xf4f1e8, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const MAX_RIPPLES = 16;
  const ripples = [];
  for (let i = 0; i < MAX_RIPPLES; i++) ripples.push(new THREE.Vector4(0, 0, -100, 0));
  let rippleIdx = 0;

  const uniforms = {
    uTex1: { value: null },
    uTex2: { value: null },
    uImg1: { value: new THREE.Vector2(16, 9) },
    uImg2: { value: new THREE.Vector2(16, 9) },
    uWater1: { value: 1 },
    uWater2: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uMix: { value: 0 },
    uZoom: { value: 1.08 },
    uMouse: { value: new THREE.Vector2(0.5, 0.3) },
    uMouseStr: { value: 0 },
    uRipples: { value: ripples }
  };
  api.uniforms = uniforms;

  const vertexShader = /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const fragmentShader = /* glsl */`
    precision highp float;
    uniform sampler2D uTex1;
    uniform sampler2D uTex2;
    uniform vec2 uImg1;
    uniform vec2 uImg2;
    uniform float uWater1;
    uniform float uWater2;
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uMix;
    uniform float uZoom;
    uniform vec2 uMouse;
    uniform float uMouseStr;
    uniform vec4 uRipples[${MAX_RIPPLES}];
    varying vec2 vUv;

    vec2 cover(vec2 uv, vec2 res, vec2 img) {
      float rs = res.x / res.y;
      float ri = img.x / img.y;
      vec2 s = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
      return (uv - 0.5) * s + 0.5;
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float caustic(vec2 p, float t) {
      vec2 i = p;
      float c = 1.0;
      float inten = 0.005;
      for (int n = 0; n < 4; n++) {
        float tt = t * (1.0 - (3.5 / float(n + 1)));
        i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
        c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
      }
      c /= 4.0;
      c = 1.17 - pow(c, 1.4);
      return pow(abs(c), 8.0);
    }

    void main() {
      vec2 asp = vec2(uRes.x / uRes.y, 1.0);
      vec2 uv = (vUv - 0.5) / uZoom + 0.5;

      // ondulations
      vec2 disp = vec2(0.0);
      float light = 0.0;
      for (int k = 0; k < ${MAX_RIPPLES}; k++) {
        vec4 r = uRipples[k];
        float age = uTime - r.z;
        if (r.w <= 0.0 || age < 0.0 || age > 4.5) continue;
        vec2 d = (vUv - r.xy) * asp;
        float dist = length(d);
        float x = dist - age * 0.36;
        float env = exp(-x * x * 70.0) * exp(-age * 1.05) * r.w;
        float w = sin(x * 62.0) * env;
        disp += (d / (dist + 0.0001)) * w * 0.02;
        light += w;
      }

      // loupe sous le pointeur
      vec2 md = (vUv - uMouse) * asp;
      disp -= md * exp(-dot(md, md) * 40.0) * uMouseStr * 0.08;

      // transition liquide entre deux images
      float n = noise(vUv * 3.5 + uTime * 0.15);
      float front = vUv.y + (n - 0.5) * 0.35;
      float m = smoothstep(front - 0.07, front + 0.07, uMix * 1.35 - 0.17);
      float band = m * (1.0 - m) * 4.0;
      vec2 bandOff = vec2((n - 0.5) * 0.06, 0.05) * band;

      // mouvement de l'eau (seulement sur les images de piscine)
      float water = mix(uWater1, uWater2, m);
      float waterMask = smoothstep(0.62, 0.12, vUv.y) * water;
      float t = uTime * 0.32;
      vec2 amb = vec2(noise(vUv * vec2(5.0, 12.0) + vec2(t, -t * 0.6)) - 0.5,
                      noise(vUv * vec2(5.0, 12.0) - vec2(t * 0.8, t) + 7.0) - 0.5) * 0.010 * waterMask;

      vec2 uvA = cover(uv + disp + amb + bandOff, uRes, uImg1);
      vec2 uvB = cover(uv + disp + amb - bandOff, uRes, uImg2);

      float ca = abs(light) * 0.004 + band * 0.006;
      vec3 colA = vec3(texture2D(uTex1, uvA + vec2(ca, 0.0)).r, texture2D(uTex1, uvA).g, texture2D(uTex1, uvA - vec2(ca, 0.0)).b);
      vec3 colB = vec3(texture2D(uTex2, uvB + vec2(ca, 0.0)).r, texture2D(uTex2, uvB).g, texture2D(uTex2, uvB - vec2(ca, 0.0)).b);
      vec3 col = mix(colA, colB, m);

      float cs = clamp(caustic(mod(vUv * asp * 6.2831 * 1.6, 6.2831) - 250.0, uTime * 0.45 + 23.0), 0.0, 1.0);
      col += vec3(0.85, 0.97, 0.92) * cs * 0.10 * waterMask;
      col += vec3(0.92, 1.0, 0.94) * clamp(light, -1.0, 1.0) * 0.10;
      col += vec3(0.96, 0.94, 0.86) * band * 0.18;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  // ---------- textures ----------
  const loader = new THREE.TextureLoader();
  const load = (url) => new Promise((resolve, reject) => {
    loader.load(url, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      resolve(tex);
    }, undefined, reject);
  });
  const suffix = isSmall ? '-sm' : '';

  // ---------- taille ----------
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  resize();

  // ---------- ondulations ----------
  function ripple(x, y, strength) {
    ripples[rippleIdx].set(x, y, uniforms.uTime.value, strength);
    rippleIdx = (rippleIdx + 1) % MAX_RIPPLES;
  }
  api.ripple = ripple;

  let last = { x: -1, y: -1, t: 0 };
  let lastInteract = 0;
  let mouseTarget = 0;
  const hero = canvas.closest('[data-hero]') || canvas.parentElement;

  function toUv(e) {
    const rect = canvas.getBoundingClientRect();
    const win = canvas.parentElement.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    // la fenêtre est découpée (clip-path) : on ne réagit que dans la zone visible
    const cs = getComputedStyle(canvas.parentElement).clipPath;
    let inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    const mm = cs && cs.match(/inset\(([\d.]+)%\s+([\d.]+)%\s+([\d.]+)%\s+([\d.]+)%/);
    if (inside && mm) {
      const top = +mm[1] / 100, right = +mm[2] / 100, bottom = +mm[3] / 100, left = +mm[4] / 100;
      const px = (e.clientX - win.left) / win.width, py = (e.clientY - win.top) / win.height;
      inside = px >= left && px <= 1 - right && py >= top && py <= 1 - bottom;
    }
    return { x, y, inside };
  }
  hero.addEventListener('pointermove', (e) => {
    const p = toUv(e);
    if (!p.inside) { mouseTarget = 0; return; }
    uniforms.uMouse.value.set(p.x, p.y);
    mouseTarget = e.pointerType === 'mouse' ? 1 : 0;
    const now = uniforms.uTime.value;
    if (Math.hypot(p.x - last.x, p.y - last.y) > 0.035 && now - last.t > 0.06) {
      ripple(p.x, p.y, 0.55);
      last = { x: p.x, y: p.y, t: now };
    }
    lastInteract = now;
  }, { passive: true });
  hero.addEventListener('pointerdown', (e) => {
    const p = toUv(e);
    if (!p.inside) return;
    ripple(p.x, p.y, 1.35);
    lastInteract = uniforms.uTime.value;
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { mouseTarget = 0; });

  // ---------- boucle (uniquement quand le hero est visible) ----------
  const clock = new THREE.Clock();
  let visible = true;
  let running = false;
  let nextAuto = 1.2;
  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    running = true;
    const dt = Math.min(clock.getDelta(), 0.05);
    uniforms.uTime.value += reduced ? dt * 0.25 : dt;
    uniforms.uMouseStr.value += (mouseTarget - uniforms.uMouseStr.value) * 0.06;
    const now = uniforms.uTime.value;
    const isWater = uniforms.uMix.value < 0.5 ? uniforms.uWater1.value : uniforms.uWater2.value;
    if (!reduced && isWater && now > nextAuto && now - lastInteract > 2.5) {
      ripple(0.2 + Math.random() * 0.6, 0.12 + Math.random() * 0.35, 0.5 + Math.random() * 0.4);
      nextAuto = now + 1.6 + Math.random() * 1.8;
    }
    renderer.render(scene, camera);
    adapt();
    requestAnimationFrame(frame);
  }
  function start() { if (!running && visible && !document.hidden) { clock.getDelta(); requestAnimationFrame(frame); } }

  // résolution adaptative
  let perfFrames = 0, perfStart = 0, perfChecks = 0;
  function adapt() {
    if (perfChecks > 6) return;
    const now = performance.now();
    if (perfFrames === 0) perfStart = now;
    perfFrames++;
    if (perfFrames < 24) return;
    const avg = (now - perfStart) / (perfFrames - 1);
    perfFrames = 0; perfChecks++;
    if (avg > 22 && DPR > 0.5) {
      DPR = Math.max(0.5, avg > 60 ? 0.5 : DPR * 0.72);
      renderer.setPixelRatio(DPR);
      resize();
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) start();
    }, { rootMargin: '100px' }).observe(hero);
  }
  document.addEventListener('visibilitychange', start);

  // ---------- diaporama ----------
  let textures = [];
  let busy = false;
  api.goTo = function (i, duration) {
    if (!api.ok || busy || i === api.current) return false;
    busy = true;
    const next = textures[i];
    uniforms.uTex2.value = next;
    uniforms.uImg2.value.set(next.image.width, next.image.height);
    uniforms.uWater2.value = SLIDES[i].water;
    const done = () => {
      uniforms.uTex1.value = next;
      uniforms.uImg1.value.set(next.image.width, next.image.height);
      uniforms.uWater1.value = SLIDES[i].water;
      uniforms.uMix.value = 0;
      api.current = i;
      busy = false;
    };
    if (window.gsap) {
      gsap.fromTo(uniforms.uMix, { value: 0 }, { value: 1, duration: duration || 1.8, ease: 'power2.inOut', onComplete: done });
    } else { done(); }
    return true;
  };

  // Ouvert directement depuis le disque (file://), le navigateur refuse
  // d'envoyer les images locales à WebGL : on utilise alors des copies intégrées.
  function sources() {
    if (location.protocol !== 'file:') {
      return Promise.resolve(SLIDES.map((s) => 'assets/img/' + s.src + suffix + '.webp'));
    }
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'assets/js/hero-textures.js';
      s.onload = () => (window.IGC_TEX ? resolve(window.IGC_TEX.slides) : reject());
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  api.ready = sources()
    .then((src) => load(src[0]).then((first) => {
      // la première image suffit pour démarrer, les autres arrivent ensuite
      uniforms.uTex1.value = first;
      uniforms.uTex2.value = first;
      uniforms.uImg1.value.set(first.image.width, first.image.height);
      uniforms.uImg2.value.set(first.image.width, first.image.height);
      textures[0] = first;
      renderer.render(scene, camera);
      canvas.classList.add('is-ready');
      start();
      return Promise.all(src.slice(1).map(load)).then((rest) => {
        textures = [first].concat(rest);
        api.ok = true;
        return true;
      });
    }))
    .catch(() => false);
})();
