// 3D 변압기와 현장. 게임 쪽에서는 Stage의 함수만 부른다.
const Stage = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), PX = [-1.75, 0, 1.75];
  const MINT = 0x5fd0ae, CU = 0xe8a33d;
  let el, ren, scn, cam, ok = false, shell = [], inner, core, wind = [], oltc, bushings = [], glass = 0, glassTo = 0, fx = null, leads = null, cart, labels = [];
  const view = { yaw: .55, pitch: .3, dist: 13.5, t: V(0, 2.3, 0) }, goal = { yaw: .55, pitch: .3, dist: 13.5, t: V(0, 2.3, 0) };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let touched = 0, clock = 0, last = 0;

  const std = (color, rough = .6, metal = .3, more = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...more });
  function add(geo, mat, x, y, z, parent = scn, cast = true) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 28) => new T.CylinderGeometry(a, b, h, n);

  function noise(size, base, spread, rep) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), im = g.createImageData(size, size);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < im.data.length; i += 4) { const k = (r() - .5) * spread; im.data[i] = base[0] + k; im.data[i + 1] = base[1] + k; im.data[i + 2] = base[2] + k; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    g.globalAlpha = .5; for (let i = 0; i < 900; i++) { const v = 60 + r() * 90; g.fillStyle = `rgb(${v},${v + 4},${v + 3})`; g.beginPath(); g.ellipse(r() * size, r() * size, 1 + r() * 3, 1 + r() * 2, r() * 3, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = T.SRGBColorSpace; return t;
  }

  function build() {
    scn = new T.Scene(); scn.background = new T.Color(0x0b1519); scn.fog = new T.Fog(0x1b3034, 16, 58);
    // 하늘: 지평선에 남은 빛
    const sky = new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;float h(vec2 v){return fract(sin(dot(v,vec2(12.9,78.2)))*43758.5);}
        void main(){float y=max(p.y,0.);vec3 c=mix(vec3(.10,.23,.25),vec3(.018,.045,.06),smoothstep(0.,.5,y));
        c+=vec3(.42,.24,.09)*exp(-y*13.)*(.35+.65*smoothstep(-.2,-1.,p.z));
        vec2 g=floor(vec2(atan(p.x,p.z)*90.,p.y*110.));float s=step(.9965,h(g))*smoothstep(.12,.5,y);c+=s*vec3(.55,.62,.6)*h(g+3.);
        gl_FragColor=vec4(pow(c,vec3(.75)),1.);}` }));
    scn.add(sky);
    scn.add(new T.HemisphereLight(0x8fc4c4, 0x1a2420, 1.05));
    const key = new T.DirectionalLight(0xffe2b8, 2.5); key.position.set(7, 11, 9); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, far: 32 }); key.shadow.bias = -.0008; key.shadow.normalBias = .03; scn.add(key);
    const rim = new T.DirectionalLight(0x6fe0d0, 1.6); rim.position.set(-9, 6, -8); scn.add(rim);

    const ground = add(new T.CircleGeometry(60, 48), new T.MeshStandardMaterial({ map: noise(256, [74, 82, 80], 46, 26), roughness: 1 }), 0, 0, 0, scn, false); ground.rotation.x = -Math.PI / 2;
    add(box(9.4, .3, 6.2), std(0x7d8784, .95, 0), 0, .15, -.3);
    // 뒤쪽 철구와 담장
    const far = new T.MeshStandardMaterial({ color: 0x24363a, roughness: .9 });
    for (const x of [-13, -4.5, 4.5, 13]) { for (const s of [-.35, .35]) add(box(.14, 9, .14), far, x + s, 4.5, -14, scn, false); for (let y = 1; y < 9; y += 1.15) { const b = add(box(.95, .07, .07), far, x, y, -14, scn, false); b.rotation.z = y % 2 > 1 ? .8 : -.8; } }
    add(box(28, .3, .3), far, 0, 8.9, -14, scn, false); add(box(28, .12, .12), far, 0, 8.1, -14, scn, false);
    for (let x = -11; x <= 11; x += 2.75) { const b = add(cyl(.1, .16, .9, 10), far, x, 8, -14, scn, false); b.castShadow = false; }
    for (let x = -21; x <= 21; x += 2.1) add(box(.07, 2, .07), far, x, 1, -11, scn, false);
    for (const y of [.5, 1.2, 1.9]) add(box(44, .04, .04), far, 0, y, -11, scn, false);

    const paint = std(0x93a19d, .5, .25), dark = std(0x687773, .55, .3), steel = std(0x9fb0ab, .35, .7), por = std(0x7b4a2c, .28, .1);
    shell = [paint, dark];
    // 탱크
    const tank = new T.Group(); scn.add(tank);
    add(box(6.7, 2.75, 2.3), paint, 0, 1.75, 0, tank); add(box(7, .14, 2.6), dark, 0, 3.18, 0, tank); add(box(7, .16, 2.6), dark, 0, .42, 0, tank);
    for (let x = -3; x <= 3.01; x += .75) add(box(.09, 2.5, .12), dark, x, 1.8, 1.2, tank);
    for (const z of [-.6, .6]) for (const x of [-3.4, 3.4]) add(box(.12, 2.5, .09), dark, x, 1.8, z, tank);
    for (let x = -3.35; x <= 3.36; x += .335) for (const z of [-1.2, 1.2]) add(cyl(.035, .035, .1, 6), dark, x, 3.28, z, tank, false);
    // 방열기
    for (let b = 0; b < 4; b++) { const x0 = -2.55 + b * 1.7; for (let i = 0; i < 9; i++) add(box(.045, 2.15, 1), paint, x0 - .6 + i * .15, 1.75, -1.95, tank);
      for (const y of [.72, 2.78]) { const p = add(cyl(.07, .07, 1.3, 12), dark, x0, y, -1.95, tank); p.rotation.z = Math.PI / 2; const q = add(cyl(.07, .07, .5, 12), dark, x0, y, -1.35, tank); q.rotation.x = Math.PI / 2; } }
    // 콘서베이터
    const con = add(cyl(.52, .52, 3.6, 36), paint, 1.2, 4.9, -1.5, tank); con.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const c = add(cyl(.56, .56, .07, 36), dark, 1.2 + s * 1.8, 4.9, -1.5, tank); c.rotation.z = Math.PI / 2; add(box(.12, 1.4, .3), dark, 1.2 + s * 1.2, 3.8, -1.35, tank); }
    add(cyl(.06, .06, 1.35, 10), dark, .3, 3.85, -1.15, tank);
    // 탭절환기 머리와 구동함, 제어함
    add(cyl(.36, .36, .28, 28), dark, -2.95, 3.4, .1, tank); add(box(.42, .8, .7), dark, -3.62, 1.5, .1, tank); add(cyl(.035, .035, 1.9, 8), steel, -3.7, 2.7, .1, tank);
    add(box(1, 1.25, .34), std(0xb7c2be, .5, .2), 2.55, 1.55, 1.4, tank); add(box(.86, 1.1, .02), std(0xc8d2ce, .5, .2), 2.55, 1.55, 1.58, tank);
    // 부싱
    const shed = (h, r, n) => { const p = [new T.Vector2(.001, 0)]; for (let i = 0; i < n; i++) { const y = h * i / n, k = 1 - .3 * i / n; p.push(new T.Vector2(r * .6 * k, y), new T.Vector2(r * k, y + h / n * .3), new T.Vector2(r * .6 * k, y + h / n * .5)); } p.push(new T.Vector2(r * .4, h), new T.Vector2(.001, h)); return new T.LatheGeometry(p, 30); };
    const bush = (name, x, z, h, r, tilt, mat) => {
      const g = new T.Group(); g.position.set(x, 3.24, z); g.rotation.set(tilt, 0, 0); scn.add(g);
      const m = mat.clone(), tur = paint.clone(); shell.push(tur);
      add(cyl(r * 1.35, r * 1.45, r * 2.3), tur, 0, r * 1.1, 0, g); add(cyl(r * 1.7, r * 1.7, .06), dark, 0, r * 2.3, 0, g);
      const s = add(shed(h, r * 1.18, Math.round(h * 8)), m, 0, r * 2.35, 0, g); add(cyl(r * .5, r * .55, r * .8), steel, 0, r * 2.6 + h, 0, g); add(cyl(.045, .045, .3, 12), steel, 0, r * 3.4 + h, 0, g);
      g.updateMatrixWorld(); const b = { name, g, mat: m, shed: s, h, r, tip: g.localToWorld(V(0, r * 3.4 + h + .12, 0)), base: g.localToWorld(V(0, r * 1.2, r * 1.45)) };
      bushings.push(b); return b;
    };
    PX.forEach((x, i) => bush('H' + (i + 1), x, .55, 1.75, .25, .16, por)); bush('H0', 2.85, .45, 1, .2, .12, por);
    PX.forEach((x, i) => bush('X' + (i + 1), x + .15, -.62, .62, .16, -.1, std(0xa9b5b2, .3, .1)));

    // 내부: 철심과 권선
    inner = new T.Group(); scn.add(inner); inner.visible = false;
    core = std(0x54686c, .45, .6, { emissive: 0x000000 });
    PX.forEach(x => add(cyl(.27, .27, 2.1, 24), core, x, 1.78, 0, inner, false)); for (const y of [.68, 2.88]) add(box(4.1, .36, .5), core, 0, y, 0, inner, false);
    const ring = new T.TorusGeometry(.62, .043, 8, 40);
    PX.forEach((x, p) => { const g = new T.Group(); g.position.set(x, 1.78, 0); inner.add(g); add(new T.CylinderGeometry(.43, .43, 1.66, 32, 1, true), std(0xb8743a, .4, .7, { side: T.DoubleSide }), 0, 0, 0, g, false);
      const d = []; for (let i = 0; i < 17; i++) { const m = add(ring, std(0xd98f4a, .35, .75, { emissive: 0x000000 }), 0, -.8 + i * .1, 0, g, false); m.rotation.x = Math.PI / 2; d.push(m); } wind.push({ g, d }); });
    oltc = new T.Group(); oltc.position.set(-2.85, 1.85, .1); inner.add(oltc);
    add(new T.CylinderGeometry(.3, .3, 2, 28, 1, true), std(0x9db7b0, .3, .1, { transparent: true, opacity: .25, side: T.DoubleSide, depthWrite: false }), 0, 0, 0, oltc, false); add(cyl(.05, .05, 2.1, 12), steel, 0, 0, 0, oltc, false);
    oltc.arm = [.6, 0, -.6].map(y => { const g = new T.Group(); g.position.y = y; oltc.add(g); add(cyl(.3, .3, .035, 28), std(0xc9a56a, .6, .1), 0, 0, 0, g, false); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(cyl(.028, .028, .1, 10), steel, Math.cos(a) * .23, .06, Math.sin(a) * .23, g, false); }
      add(box(.24, .035, .06), steel, .12, .1, 0, g, false); const c = add(new T.SphereGeometry(.05, 14, 10), std(0xe0a25a, .3, .8, { emissive: 0 }), .23, .1, 0, g, false); return c; });

    // 시험 장비 수레
    cart = new T.Group(); cart.position.set(-1.2, 0, 4.1); scn.add(cart);
    add(box(1.1, .05, .7), steel, 0, .42, 0, cart); add(box(1.1, .05, .7), steel, 0, .92, 0, cart);
    for (const x of [-.5, .5]) for (const z of [-.3, .3]) { add(box(.04, .95, .04), steel, x, .5, z, cart); const w = add(cyl(.07, .07, .05, 14), std(0x15191a, .9, 0), x, .07, z, cart); w.rotation.z = Math.PI / 2; }
    add(box(.86, .4, .54), std(0x24507a, .5, .2), -.02, 1.15, 0, cart); cart.scr = add(box(.5, .24, .02), std(0x0e2320, .4, 0, { emissive: MINT, emissiveIntensity: .5 }), -.1, 1.17, .28, cart, false);
    for (const [x, z] of [[-4.4, 4.9], [-1.9, 5.7], [1.3, 5.6], [4.3, 4.7]]) { add(new T.ConeGeometry(.17, .55, 20), std(0xf0692a, .6, 0), x, .3, z); add(cyl(.115, .135, .12, 20), std(0xf4f4ee, .5, 0), x, .32, z, scn, false); add(box(.42, .05, .42), std(0x2a2422, .8, 0), x, .03, z); }
    shell.forEach(m => { m.transparent = true; });
    for (const b of bushings) b.mat.transparent = true;
  }

  // ---- 시험선 ----
  const WIRE = { ratio: ['H1', 'H2', 'H3', 'X1', 'X2', 'X3'], exc: ['H1', 'H2', 'H3', 'H0'], imp: ['H1', 'H2', 'H3', 'X1', 'X2', 'X3'], res: ['H1', 'H2', 'H3', 'H0'], ir: ['H2', 'X2', 'gnd'], pf: ['H1', 'X1', 'gnd'], bpf: ['bH1', 'bH2', 'bH3', 'bH0'], bct: ['bH1', 'bH2', 'bH3', 'bH0'], sfra: ['H1', 'H0', 'gnd'], demag: ['H1', 'H2', 'H3'] };
  function wires(k) {
    clearLeads(); leads = new T.Group(); leads.run = []; scn.add(leads);
    const a = V(-1.1, 1.38, 4.1);
    WIRE[k].forEach((n, i) => {
      const lo = n[0] === 'X' || n === 'gnd', b = n === 'gnd' ? V(-3.2, .45, 1.32) : n[0] === 'b' ? bushings.find(q => q.name === n.slice(1)).base : bushings.find(q => q.name === n).tip;
      const mid = a.clone().lerp(b, .5); mid.y += n[0] === 'X' ? 1.9 : n === 'gnd' ? -.7 : .1; mid.z += n[0] === 'X' ? .9 : 1; mid.x += (i - 2) * .1;
      const c = new T.QuadraticBezierCurve3(a.clone().add(V(i * .07 - .15, 0, 0)), mid, b), col = lo ? MINT : CU;
      const m = new T.Mesh(new T.TubeGeometry(c, 40, .022, 6), std(col, .5, 0, { emissive: col, emissiveIntensity: .35 })); m.castShadow = true; leads.add(m); m.geometry.setDrawRange(0, 0);
      const d = new T.Mesh(new T.SphereGeometry(.065, 10, 8), new T.MeshBasicMaterial({ color: 0xfff1cf })); d.visible = false; leads.add(d); leads.run.push({ c, m, d, n: m.geometry.index.count });
    });
    leads.t0 = clock; goal.yaw = k === 'bct' || k === 'bpf' ? .18 : k === 'ir' || k === 'pf' ? -.35 : .3; goal.pitch = k === 'bct' || k === 'bpf' ? .34 : .26; goal.dist = k === 'bct' || k === 'bpf' ? 9.5 : 12.4; goal.t.set(0, 2.8, .4); touched = clock;
  }
  function clearLeads() { if (!leads) return; scn.remove(leads); leads.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); leads = null; }

  // ---- 범인이 드러나는 장면 ----
  const glow = (color, size) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, color); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, depthTest: false })); s.scale.setScalar(size); return s; };
  function arrow(color, r, dir) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color }); g.add(new T.Mesh(new T.TorusGeometry(r, .035, 8, 48, 5.2), m)); const c = new T.Mesh(new T.ConeGeometry(.1, .24, 14), m), a = dir > 0 ? 5.2 : 0; c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); c.rotation.z = dir > 0 ? a : a + Math.PI; g.add(c); g.rotation.x = Math.PI / 2; return g; }

  function reveal(kind, at) {
    clearLeads(); clearFx(); fx = new T.Group(); fx.kind = kind; fx.at = at; fx.t0 = clock; scn.add(fx); touched = clock + 1e6; inner.visible = true; glassTo = 1;
    const x = PX[at] || 0, look = (yaw, pitch, dist, a, b, c) => { goal.yaw = yaw; goal.pitch = pitch; goal.dist = dist; goal.t.set(a, b, c); };
    if (kind === 'turn') { fx.s = glow('#ffb84d', .62); fx.s.position.set(x + .3, 2.03, .56); fx.add(fx.s); fx.l = new T.PointLight(0xffc060, 3, 4); fx.l.position.copy(fx.s.position); fx.add(fx.l);
      fx.line = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(27), 3)), new T.LineBasicMaterial({ color: 0xffffff, depthTest: false })); fx.add(fx.line); look(.42, .16, 4.4, x, 1.9, 0); }
    if (kind === 'shift') { const g = new T.Mesh(new T.CylinderGeometry(.68, .68, 1.72, 32, 8, true), new T.MeshBasicMaterial({ color: MINT, wireframe: true, transparent: true, opacity: .35 })); g.position.set(x, 1.78, 0); fx.add(g); look(-.25, .14, 5, x - .3, 1.8, 0); }
    if (kind === 'tap') { fx.p = oltc.localToWorld(V(.23, [.6, 0, -.6][at] + .1, 0)); fx.s = glow('#ff6a2a', .8); fx.s.position.copy(fx.p); fx.add(fx.s); look(-.5, .3, 3.3, -2.85, fx.p.y - .1, .1); }
    if (kind === 'bush') { const b = bushings[at]; fx.b = b; const g = new T.Group(); g.position.copy(b.g.position); g.rotation.copy(b.g.rotation); fx.add(g); g.add(new T.Mesh(cyl(.035, .035, 2.6, 12), std(0xd98f4a, .3, .8)).translateY(1.3));
      for (let i = 0; i < 6; i++) { const h = 1.9 - i * .2, m = new T.Mesh(new T.CylinderGeometry(.065 + i * .03, .065 + i * .03, h, 30, 1, true, .4, 4.7), new T.MeshStandardMaterial({ color: i === 2 || i === 3 ? 0xff7a35 : 0xd8c9a0, emissive: i === 2 || i === 3 ? 0xff5a1a : 0, emissiveIntensity: .7, side: T.DoubleSide, roughness: .5 })); m.position.y = 1.35; g.add(m); }
      g.updateMatrixWorld(); fx.s = glow('#ffb84d', .5); fx.s.position.copy(g.localToWorld(V(.13, 1.5, .09))); fx.add(fx.s); look(.75, .12, 3.4, b.g.position.x, 4.7, .85); }
    if (kind === 'bct') { fx.r = [0, 1, 2, 3].map(i => { const b = bushings[i], bad = i === at, a = arrow(bad ? 0xff7a35 : MINT, .5, bad ? -1 : 1), h = new T.Group(); h.position.copy(b.g.position); h.rotation.copy(b.g.rotation); a.position.y = .3; a.dir = bad ? 1 : -1; h.add(a); fx.add(h); return a; }); look(.1, .62, 6.6, .4, 3.6, .4); }
    if (kind === 'mag') { fx.d = []; for (let i = 0; i < 44; i++) { const s = glow('#7fe8d0', .2); s.u = i / 44; fx.add(s); fx.d.push(s); } look(.2, .16, 7.4, 0, 1.9, 0); }
  }
  function clearFx() { if (fx) { scn.remove(fx); if (fx.b) fx.b.mat.opacity = 1; } fx = null; wind.forEach(w => w.d.forEach((m, i) => { m.position.set(0, -.8 + i * .1, 0); m.rotation.set(Math.PI / 2, 0, 0); m.material.emissive.setHex(0); })); if (core) core.emissive.setHex(0); if (oltc) oltc.arm.forEach(c => c.material.emissive.setHex(0)); }

  const LOOP = (u, side) => { const w = 1.75, h = 2.2, L = 2 * (w + h); let d = u * L, x, y; if (d < h) { x = 0; y = d; } else if ((d -= h) < w) { x = d; y = h; } else if ((d -= w) < h) { x = w; y = h - d; } else { d -= h; x = w - d; y = 0; } return [x * side, .68 + y]; };
  function animateFx(t) {
    const e = Math.min(1, t / 1.6), ez = e * e * (3 - 2 * e);
    if (fx.kind === 'turn') { const k = .55 + .45 * Math.sin(t * 31) * Math.sin(t * 13); fx.s.material.opacity = k; fx.l.intensity = 3 * k; const a = fx.line.geometry.attributes.position; for (let i = 0; i < 9; i++) a.setXYZ(i, PX[fx.at] + .3 + Math.sin(t * 40 + i * 7) * .03 * (i % 8 ? 1 : 0), 1.98 + i * .0125, .58 + Math.cos(t * 37 + i * 5) * .02); a.needsUpdate = true; [10, 11].forEach(i => wind[fx.at].d[i].material.emissive.setRGB(.9 * k, .25 * k, .04)); }
    if (fx.kind === 'shift') wind[fx.at].d.forEach((m, i) => { const q = Math.max(0, 1 - Math.abs(i - 9) / 7); m.position.x = ez * .2 * q; m.position.y = -.8 + i * .1 - ez * .07 * Math.sin(i / 16 * Math.PI); m.rotation.y = ez * .2 * q; m.material.emissive.setRGB(.42 * q * ez, .16 * q * ez, 0); });
    if (fx.kind === 'tap') { const k = .7 + .3 * Math.sin(t * 3); oltc.arm[fx.at].material.emissive.setRGB(ez * k, ez * .25 * k, 0); fx.s.material.opacity = ez * k * .8; }
    if (fx.kind === 'bush') { fx.b.mat.opacity = 1 - ez * .88; fx.s.material.opacity = .5 + .5 * Math.sin(t * 24) * Math.sin(t * 9); }
    if (fx.kind === 'bct') fx.r.forEach(a => { a.rotation.z = calm ? 0 : t * 1.3 * a.dir; });
    if (fx.kind === 'mag') { const left = 1 - Math.min(1, Math.max(0, (t - 4) / 3)); core.emissive.setRGB(.03 * left, .3 * left, .24 * left); fx.d.forEach((s, i) => { const [x, y] = LOOP((s.u + t * .07) % 1, i % 2 ? 1 : -1); s.position.set(x, y, .3); s.material.opacity = left; }); }
  }

  function setLabels() {
    const w = el.clientWidth, h = el.clientHeight;
    for (const l of labels) { const v = l.p.clone().project(cam); l.e.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; l.e.style.opacity = v.z < 1 && Math.abs(v.x) < .97 && Math.abs(v.y) < .97 ? (fx ? .35 : 1) : 0; }
  }
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt;
    if (!calm && !fx && clock - touched > 4) goal.yaw = .45 + Math.sin(clock * .12) * .4;
    const k = calm ? 1 : 1 - Math.exp(-dt * 2.6); for (const q of ['yaw', 'pitch', 'dist']) view[q] += (goal[q] - view[q]) * k; view.t.lerp(goal.t, k);
    glass += (glassTo - glass) * (calm ? 1 : 1 - Math.exp(-dt * 2.2));
    if (glass < .005 && !glassTo) { glass = 0; inner.visible = false; }
    shell.forEach(m => { m.opacity = 1 - glass * .93; m.depthWrite = glass < .3; });
    if (leads) { const t = clock - leads.t0; leads.run.forEach((r, i) => { const p = calm ? 1 : Math.min(1, Math.max(0, t * 1.8 - i * .1)); r.m.geometry.setDrawRange(0, Math.floor(r.n * p / 36) * 36); r.d.visible = p === 1 && leads.live && !calm; if (r.d.visible) r.d.position.copy(r.c.getPoint((t * .9 + i * .17) % 1)); }); cart.scr.material.emissiveIntensity = leads.live ? .9 + .5 * Math.sin(clock * 9) : .6; }
    if (fx) animateFx(clock - fx.t0);
    draw();
  }
  function draw() {
    const asp = el.clientWidth / el.clientHeight, d = view.dist * Math.max(1, (fx ? 1.15 : 1.6) / asp), cp = Math.cos(view.pitch);
    cam.position.set(view.t.x + Math.sin(view.yaw) * cp * d, Math.max(.35, view.t.y + Math.sin(view.pitch) * d), view.t.z + Math.cos(view.yaw) * cp * d); cam.lookAt(view.t.x, view.t.y - (asp < 1.5 ? d * .012 : 0), view.t.z); cam.updateMatrixWorld(); ren.render(scn, cam); setLabels();
  }
  function size() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  function home() { goal.yaw = .55; goal.pitch = .3; goal.dist = 13.5; goal.t.set(0, 2.3, 0); }

  function init(node) {
    el = node;
    try {
      ren = new T.WebGLRenderer({ canvas: el.querySelector('canvas'), antialias: true }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
      cam = new T.PerspectiveCamera(36, 1, .1, 130); build();
    } catch (e) { el.classList.add('no3d'); return false; }
    ok = true;
    for (const b of bushings) { const e = document.createElement('span'); e.className = 'tag ' + b.name[0]; e.textContent = b.name; el.append(e); labels.push({ e, p: b.tip.clone().add(V(0, .12, 0)) }); }
    size(); const ro = new ResizeObserver(size); ro.observe(el);
    let id = null, px, py; const c = el.querySelector('canvas');
    c.addEventListener('pointerdown', e => { id = e.pointerId; px = e.clientX; py = e.clientY; c.setPointerCapture(id); });
    c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; goal.yaw -= (e.clientX - px) * .008; goal.pitch = Math.min(1.2, Math.max(.02, goal.pitch + (e.clientY - py) * .005)); px = e.clientX; py = e.clientY; if (!fx) touched = clock + 6; });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { id = null; });
    c.addEventListener('wheel', e => { e.preventDefault(); goal.dist = Math.min(19, Math.max(3, goal.dist * (1 + Math.sign(e.deltaY) * .07))); }, { passive: false });
    requestAnimationFrame(frame); return true;
  }
  const guard = fn => (...a) => { if (ok) fn(...a); };
  return { init, run: guard(k => { wires(k); leads.live = true; }), done: guard(() => { if (leads) leads.live = false; }), reveal: guard(reveal), reset: guard(() => { clearLeads(); clearFx(); glassTo = 0; touched = clock; home(); }) };
})();
