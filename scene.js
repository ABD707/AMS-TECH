/* ═══════════════════════════════════════
   AMS TECH — المشهد ثلاثي الأبعاد (Three.js)
   نواة "ذكاء" متموجة + غلاف شبكي + حلقات مدارية + حقل نجوم
   تتحرك النواة وتتغير ألوانها مع التمرير والمؤشر
═══════════════════════════════════════ */
(async () => {
const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');

const canvas = document.getElementById('scene');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = () => window.innerWidth < 900;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  canvas.remove();
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 8);

const C_MINT = new THREE.Color('#C9A15A');
const C_SKY = new THREE.Color('#F2DCA8');
const C_VIOLET = new THREE.Color('#7A5A26');

/* ── ضوضاء Simplex (Ashima) ── */
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

/* ── المجموعة الرئيسية ── */
const rig = new THREE.Group();
scene.add(rig);

/* ── النواة ── */
const coreUniforms = {
  uTime: { value: 0 },
  uAmp: { value: 0.28 },
  uFreq: { value: 1.35 },
  uC1: { value: C_MINT.clone() },
  uC2: { value: C_SKY.clone() },
  uC3: { value: C_VIOLET.clone() },
  uShift: { value: 0 },
  uHover: { value: 0 },
};
const coreMat = new THREE.ShaderMaterial({
  uniforms: coreUniforms,
  vertexShader: /* glsl */`
    uniform float uTime, uAmp, uFreq, uHover;
    varying vec3 vN; varying vec3 vView; varying float vNoise; varying vec3 vPos;
    ${NOISE}
    float field(vec3 p){
      return snoise(p*uFreq + uTime*.22) + .35*snoise(p*uFreq*2.4 - uTime*.17);
    }
    void main(){
      vec3 n = normalize(position);
      float d = field(n);
      float amp = uAmp * (1. + uHover*.6);
      vec3 p = n * (1.5 + d*amp);
      // تقدير الناظم بعد الإزاحة
      vec3 t = normalize(cross(n, vec3(0.,1.,0.) + vec3(.0001)));
      vec3 b = normalize(cross(n, t));
      float e = .015;
      vec3 n1 = normalize(n + t*e); vec3 n2 = normalize(n + b*e);
      vec3 p1 = n1 * (1.5 + field(n1)*amp);
      vec3 p2 = n2 * (1.5 + field(n2)*amp);
      vec3 nn = normalize(cross(p1-p, p2-p));
      if (dot(nn, n) < 0.) nn = -nn;
      vNoise = d; vPos = p;
      vec4 mv = modelViewMatrix * vec4(p,1.);
      vView = normalize(-mv.xyz);
      vN = normalize(normalMatrix * nn);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uC1, uC2, uC3; uniform float uTime, uShift;
    varying vec3 vN; varying vec3 vView; varying float vNoise; varying vec3 vPos;
    void main(){
      float fres = pow(1. - max(dot(vN, vView), 0.), 2.4);
      float k = smoothstep(-.7, .9, vNoise + vPos.y*.25);
      vec3 a = mix(uC1, uC3, uShift);
      vec3 col = mix(a, uC2, k);
      col = mix(col, uC3, smoothstep(.3, 1., -vPos.x*.5 + .2) * .55);
      float bands = smoothstep(.86, 1., sin(vNoise*26. + uTime*.8)) * .5;
      float spec = pow(max(dot(reflect(-vView, vN), normalize(vec3(-.4,.8,.6))), 0.), 24.);
      vec3 base = vec3(.035,.028,.02) + col * .08 * (vNoise*.5+.6);
      vec3 c = base + col * fres * 1.7 + col * bands * (.35 + fres) + vec3(spec*.55);
      gl_FragColor = vec4(c, 1.);
    }`,
});
const detail = isSmall() ? 48 : 96;
const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, detail), coreMat);
rig.add(core);

/* ── هالة توهج خلف النواة ── */
const glowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  uniforms: { uC: { value: C_SKY.clone() }, uI: { value: 0.55 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 uC; uniform float uI; varying vec2 vUv;
    void main(){ float d=length(vUv-.5)*2.; float g=pow(max(1.-d,0.),2.6); gl_FragColor=vec4(uC, g*uI*.6); }`,
});
const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), glowMat);
glow.position.z = -1.2;
rig.add(glow);

/* ── غلاف شبكي ── */
const shell = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.25, 1)),
  new THREE.LineBasicMaterial({ color: new THREE.Color('#A37A32'), transparent: true, opacity: 0.32 })
);
rig.add(shell);
const shellNodes = new THREE.Points(
  new THREE.IcosahedronGeometry(2.25, 1),
  new THREE.PointsMaterial({ color: C_MINT, size: 0.05, transparent: true, opacity: 0.8, blending: THREE.NormalBlending, depthWrite: false })
);
shell.add(shellNodes);

/* ── حلقات مدارية من الجسيمات ── */
const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

function makeRing(radius, count, color, tilt, size) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = radius + (Math.random() - 0.5) * 0.18;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 0.06;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, map: dotTex, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.NormalBlending,
  }));
  const holder = new THREE.Group();
  holder.rotation.set(tilt[0], tilt[1], tilt[2]);
  holder.add(pts);
  rig.add(holder);
  return pts;
}
const ring1 = makeRing(2.9, 420, C_MINT, [1.25, 0.2, 0.3], 0.05);
const ring2 = makeRing(3.4, 520, C_VIOLET, [1.0, -0.5, -0.4], 0.04);

/* ── أقمار صغيرة تدور ── */
const moons = [];
[[C_MINT, 2.9, 1.25, 0.2, 0.3, 0.6], [C_VIOLET, 3.4, 1.0, -0.5, -0.4, -0.45], [C_SKY, 2.6, -0.6, 0.8, 0.2, 0.8]].forEach(([c, r, rx, ry, rz, sp]) => {
  const holder = new THREE.Group(); holder.rotation.set(rx, ry, rz);
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshBasicMaterial({ color: c }));
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: c, transparent: true, blending: THREE.NormalBlending, depthWrite: false }));
  h.scale.setScalar(0.6); m.add(h);
  holder.add(m); rig.add(holder);
  moons.push({ m, r, sp, a: Math.random() * 6 });
});

/* ── حقل النجوم ── */
const STAR_N = isSmall() ? 900 : 2200;
const sPos = new Float32Array(STAR_N * 3), sCol = new Float32Array(STAR_N * 3), sSeed = new Float32Array(STAR_N);
const palette = [new THREE.Color('#B88A3E'), new THREE.Color('#C9A462'), new THREE.Color('#6E4E1C'), new THREE.Color('#2A241B')];
for (let i = 0; i < STAR_N; i++) {
  sPos[i * 3] = (Math.random() - 0.5) * 34;
  sPos[i * 3 + 1] = (Math.random() - 0.5) * 22;
  sPos[i * 3 + 2] = -Math.random() * 18 + 2;
  const c = palette[(Math.random() * palette.length) | 0];
  sCol[i * 3] = c.r; sCol[i * 3 + 1] = c.g; sCol[i * 3 + 2] = c.b;
  sSeed[i] = Math.random() * 100;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
starGeo.setAttribute('seed', new THREE.BufferAttribute(sSeed, 1));
const starMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
  vertexShader: `attribute vec3 color; attribute float seed; uniform float uTime, uPR; varying vec3 vC; varying float vA;
    void main(){ vC=color; vec3 p=position; p.y+=sin(uTime*.15+seed)*.15;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
      vA=.35+.65*(.5+.5*sin(uTime*1.3+seed*7.));
      gl_PointSize=(1.2+fract(seed)*2.2)*uPR*(9./-mv.z); }`,
  fragmentShader: `varying vec3 vC; varying float vA;
    void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; float a=smoothstep(.5,0.,d); gl_FragColor=vec4(vC, a*vA*.55); }`,
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

/* ── مسار النواة عبر الصفحة (حسب نسبة التمرير) ── */
// [التقدم، x، y، مقياس، إزاحة اللون نحو البنفسجي، شدة التوهج]
const pathDesk = [
  [0.00, -2.55, 0.05, 1.00, 0.0, 0.55],
  [0.08, -4.75, 1.00, 0.55, 0.1, 0.40],
  [0.30, -4.75, -0.70, 0.60, 1.0, 0.50],
  [0.52, -4.75, 0.90, 0.55, 0.3, 0.40],
  [0.76, -4.75, -0.90, 0.55, 0.5, 0.40],
  [1.00, -4.75, 0.00, 0.60, 0.2, 0.45],
];
const pathMob = [
  [0.00, 1.55, 2.45, 0.55, 0.0, 0.40],
  [0.12, 1.70, 2.20, 0.45, 0.2, 0.30],
  [0.40, -1.60, -2.20, 0.45, 1.0, 0.35],
  [0.75, 1.60, 2.40, 0.40, 0.5, 0.30],
  [1.00, 0.00, -2.40, 0.50, 0.2, 0.35],
];
function sample(path, t) {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    if (t <= b[0]) {
      let k = (t - a[0]) / (b[0] - a[0] || 1);
      k = k * k * (3 - 2 * k);
      return a.map((v, j) => v + (b[j] - v) * k);
    }
  }
  return path[path.length - 1];
}

/* ── التفاعل ── */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.ty = -((e.clientY / window.innerHeight) * 2 - 1);
}, { passive: true });

let scrollP = 0, scrollV = 0, lastY = window.scrollY;
const readScroll = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollP = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
};
window.addEventListener('scroll', readScroll, { passive: true });
readScroll();

const state = { x: 0, y: 0, s: 1, shift: 0, glow: 0.5 };
const init = sample(isSmall() ? pathMob : pathDesk, scrollP);
[state.x, state.y, state.s, state.shift, state.glow] = init.slice(1);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

/* ── الحلقة ── */
const clock = new THREE.Clock();
const speed = reduce ? 0.25 : 1;
let introK = 0;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime * speed;
  introK = Math.min(introK + dt * 0.6, 1);
  const ease = 1 - Math.pow(1 - introK, 3);

  mouse.x += (mouse.tx - mouse.x) * 0.05;
  mouse.y += (mouse.ty - mouse.y) * 0.05;

  const y = window.scrollY;
  scrollV += ((y - lastY) - scrollV) * 0.1;
  lastY = y;

  const target = sample(isSmall() ? pathMob : pathDesk, scrollP);
  const L = 0.06;
  state.x += (target[1] - state.x) * L;
  state.y += (target[2] - state.y) * L;
  state.s += (target[3] - state.s) * L;
  state.shift += (target[4] - state.shift) * L;
  state.glow += (target[5] - state.glow) * L;

  rig.position.set(state.x + mouse.x * 0.25, state.y + mouse.y * 0.2, 0);
  rig.scale.setScalar(state.s * (0.6 + 0.4 * ease));

  coreUniforms.uTime.value = t;
  coreUniforms.uShift.value = state.shift;
  coreUniforms.uHover.value += (Math.min(Math.abs(scrollV) / 40, 1) - coreUniforms.uHover.value) * 0.08;
  glowMat.uniforms.uI.value = state.glow * ease;
  glowMat.uniforms.uC.value.copy(C_SKY).lerp(C_VIOLET, state.shift);

  core.rotation.y = t * 0.12 + mouse.x * 0.5;
  core.rotation.x = mouse.y * -0.35;
  shell.rotation.y = -t * 0.08 + mouse.x * 0.3;
  shell.rotation.x = t * 0.05;
  ring1.rotation.y = t * 0.18;
  ring2.rotation.y = -t * 0.12;
  moons.forEach((o) => {
    o.a += dt * o.sp * speed;
    o.m.position.set(Math.cos(o.a) * o.r, 0, Math.sin(o.a) * o.r);
  });

  starMat.uniforms.uTime.value = t;
  stars.position.y = scrollP * 6;
  stars.rotation.y = mouse.x * 0.04;

  camera.position.x = mouse.x * 0.35;
  camera.position.y = mouse.y * 0.25;
  camera.lookAt(0, 0, 0);

  const fade = Math.min(Math.max(y / window.innerHeight, 0), 1);
  canvas.style.opacity = (1 - fade * fade * (3 - 2 * fade) * 0.4).toFixed(3);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})().catch(() => { const c = document.getElementById('scene'); if (c) c.remove(); });
