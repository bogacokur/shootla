import {T, toon, outline} from './toon.js';
const {PI, sin, cos, abs, min, max, hypot, random, exp} = Math, $ = i => document.getElementById(i), V = (x, y, z = 0) => new T.Vector3(x, y, z);
const cl = (x, a, b) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + random() * (b - a);
const GR = 17, TOP = .3, CEM = .6, HIZMAX = 18.5, SURE = 25;            // yerçekimi, top yarıçapı, çember yarıçapı, en çok atış hızı, başlangıç süresi
const kayit = {al() { try { return +localStorage.getItem('sonsaniye') || 0; } catch { return 0; } }, yaz(v) { try { localStorage.setItem('sonsaniye', v); } catch {} }};

/* ---------- ses ---------- */
let ac = null, sesAcik = true, gur = null;
const sesBaslat = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state == 'suspended') ac.resume(); if (!gur) { gur = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = gur.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; } } catch {} };
function ton(f, f2, s, g, tip = 'sine', gec = 0) { if (!ac || !sesAcik) return; const t = ac.currentTime + gec, o = ac.createOscillator(), a = ac.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(max(20, f2), t + s); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + s); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + s + .02); }
function hisir(f, q, s, g, f2 = f, gec = 0) { if (!ac || !sesAcik) return; const t = ac.currentTime + gec, b = ac.createBufferSource(), k = ac.createBiquadFilter(), a = ac.createGain(); b.buffer = gur; k.type = 'bandpass'; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(f2, t + s); a.gain.setValueAtTime(.0008, t); a.gain.linearRampToValueAtTime(g, t + s * .15); a.gain.exponentialRampToValueAtTime(.0008, t + s); b.connect(k).connect(a).connect(ac.destination); b.start(t, random() * .3, s + .05); }
const ses = {yer: g => { ton(150, 62, .13, .5 * g); hisir(420, 1, .05, .16 * g); }, cember: g => { ton(520, 470, .28, .16 * g, 'triangle'); ton(1310, 1240, .2, .07 * g); }, pano: g => { ton(210, 120, .1, .4 * g, 'triangle'); hisir(900, 1, .05, .2 * g); },
  file: () => hisir(2600, .8, .3, .5, 900), at: () => hisir(700, .8, .16, .16, 1700), blok: () => { ton(120, 50, .18, .6, 'triangle'); hisir(600, 1, .09, .4); },
  basket: n => { const b = 392 * 2 ** (min(n, 9) / 12 * 1.5); ton(b, b, .2, .12, 'triangle'); ton(b * 1.5, b * 1.5, .3, .11, 'triangle', .07); }, tik: () => ton(980, 900, .06, .13, 'square'), duduk: () => { for (const f of [196, 247, 294]) ton(f, f * .98, .95, .1, 'sawtooth'); }, son: () => { for (const [i, f] of [523, 659, 784, 1047].entries()) ton(f, f, .32, .14, 'triangle', i * .08); hisir(1100, .5, 1.4, .3, 1700); }};

/* ---------- sahne ---------- */
const R = new T.WebGLRenderer({canvas: $('c'), antialias: true, powerPreference: 'high-performance'}); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 120), D = {yari: 7, boy: 9, oran: 1.6};
scene.fog = new T.Fog(0xf59a7c, 34, 95);
scene.add(new T.HemisphereLight(0xffd9c4, 0x6a3f7e, 1.35)); const gunes = new T.DirectionalLight(0xfff0d4, 2.5); gunes.position.set(-7, 15, 10); gunes.castShadow = true; gunes.shadow.mapSize.set(1024, 1024); Object.assign(gunes.shadow.camera, {left: -13, right: 13, top: 15, bottom: -6, near: 1, far: 45}); gunes.shadow.normalBias = .04; gunes.shadow.bias = -.001; scene.add(gunes);
const doku = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
let tohum = 7; const r1 = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
const parca = (g, m, w = 4, golge = true) => { const o = new T.Mesh(g, m.isMaterial ? m : toon(m)); if (w) outline(o, w); o.castShadow = golge; return o; };
{ // gökyüzü ve şehir
  const gok = doku(1024, 1024, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); [[0, '#2b2a6e'], [.3, '#6a3d94'], [.55, '#d95f86'], [.75, '#ff9e70'], [.9, '#ffd08a']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffe9b8'; x.beginPath(); x.arc(w * .33, h * .66, 74, 0, 7); x.fill(); x.fillStyle = '#ffe9b833'; x.beginPath(); x.arc(w * .33, h * .66, 112, 0, 7); x.fill();
    x.fillStyle = '#ffffffb0'; for (let i = 0; i < 70; i++) x.fillRect(r1() * w, r1() * h * .32, 2, 2);
    const bulut = (cx, cy, s, c) => { x.fillStyle = c; x.beginPath(); for (let i = -3; i <= 3; i++) x.ellipse(cx + i * 30 * s, cy - (3 - abs(i)) * 7 * s, 34 * s, (18 - abs(i) * 3) * s, 0, 0, 7); x.fill(); };
    bulut(760, 470, 1.3, '#f58a90'); bulut(740, 482, 1.1, '#ffb59a'); bulut(170, 380, 1, '#c25f95'); bulut(560, 330, .8, '#a9549a'); bulut(930, 610, .9, '#ffc09a');
    const sira = (taban, renk, isik, mn, mx, bw) => { let p = -20; while (p < w) { const b = bw * (.6 + r1() * .9), y = taban - mn - r1() * (mx - mn); x.fillStyle = renk; x.fillRect(p, y, b, h); if (r1() < .35) x.fillRect(p + b * .45, y - 26, 4, 26); if (r1() < .3) x.fillRect(p + b * .2, y - 12, b * .5, 14); x.fillStyle = isik; for (let j = y + 12; j < h; j += 17) for (let i = p + 8; i < p + b - 9; i += 14) if (r1() < .36) x.fillRect(i, j, 6, 8); p += b + (r1() < .3 ? 8 : 0); } };
    sira(h * .9, '#b0527f', '#ffc68c66', 60, 190, 70); sira(h * .95, '#6d3578', '#ffd98ccc', 40, 170, 80);
  }); const m = new T.Mesh(new T.PlaneGeometry(74, 74), new T.MeshBasicMaterial({map: gok, fog: false})); m.position.set(0, 25, -40); scene.add(m);
}
{ // zemin
  const z = doku(2048, 1024, (x, w, h) => { x.fillStyle = '#e8674f'; x.fillRect(0, 0, w, h); x.fillStyle = '#23a39b'; x.beginPath(); x.arc(w * .5, h * .62, 330, 0, 7); x.fill(); x.fillStyle = '#ffc44d'; x.beginPath(); x.arc(w * .5, h * .62, 170, 0, 7); x.fill(); x.fillStyle = '#7a3f98'; x.beginPath(); x.moveTo(0, 0); x.lineTo(520, 0); x.lineTo(130, h); x.lineTo(0, h); x.fill(); x.beginPath(); x.moveTo(w, 0); x.lineTo(w - 420, 0); x.lineTo(w - 190, h); x.lineTo(w, h); x.fill();
    x.strokeStyle = '#fff3dc'; x.lineWidth = 12; x.beginPath(); x.arc(w * .5, h * .62, 330, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, h * .2); x.lineTo(w, h * .2); x.stroke(); x.beginPath(); x.moveTo(w * .5, h * .2); x.lineTo(w * .5, h); x.stroke();
    for (let i = 0; i < 2600; i++) { x.fillStyle = r1() < .5 ? '#ffffff12' : '#2a103014'; x.fillRect(r1() * w, r1() * h, 2 + r1() * 5, 2 + r1() * 3); } });
  const m = new T.Mesh(new T.PlaneGeometry(32, 16), toon(0xffffff, {map: z, rimAmt: 0})); m.rotation.x = -PI / 2; m.position.z = .5; m.receiveShadow = true; scene.add(m);
  const k = new T.Mesh(new T.PlaneGeometry(140, 60), toon(0x7d4a78, {rimAmt: 0})); k.rotation.x = -PI / 2; k.position.set(0, -.04, -10); scene.add(k);
  const on = parca(new T.BoxGeometry(60, 6, 1), 0x4a2560, 0, false); on.position.set(0, -3.06, 9); scene.add(on);
  // tel örgü
  const tel = doku(128, 128, x => { x.clearRect(0, 0, 128, 128); x.strokeStyle = '#3b1f58'; x.lineWidth = 7; for (let i = -128; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); } }); tel.wrapS = tel.wrapT = T.RepeatWrapping; tel.repeat.set(34, 4);
  const f = new T.Mesh(new T.PlaneGeometry(44, 5), new T.MeshBasicMaterial({map: tel, transparent: true, opacity: .55})); f.position.set(0, 2.5, -7.4); scene.add(f);
  for (let i = -4; i <= 4; i++) { const d = parca(new T.CylinderGeometry(.09, .09, 5.2, 8), 0x3b1f58, 0); d.position.set(i * 5.5, 2.6, -7.4); scene.add(d); } const u = parca(new T.CylinderGeometry(.08, .08, 44, 8), 0x3b1f58, 0); u.rotation.z = PI / 2; u.position.set(0, 5.1, -7.4); scene.add(u);
  const amp = new T.InstancedMesh(new T.SphereGeometry(.13, 10, 8), new T.MeshBasicMaterial({color: 0xffe9a0, fog: false}), 45), M = new T.Matrix4(); for (let i = 0; i < 45; i++) { const x = (i - 22) * .95, s = ((i % 9) / 8 - .5) * 2; amp.setMatrixAt(i, M.makeTranslation(x, 5.9 + s * s * .9, -7)); } scene.add(amp);
  for (const [x, c, y] of [[-9, 0x22a6a1, .5], [-7.9, 0xffc44d, .5], [8.6, 0x4f97ea, .5], [-8.5, 0xff6f8f, 1.45]]) { const b = parca(new T.BoxGeometry(1, .95, 1), c, 4); b.position.set(x, y, -5.8); b.rotation.y = x; scene.add(b); }
}

/* ---------- top ---------- */
const topDoku = doku(512, 256, (x, w, h) => { x.fillStyle = '#ff7a2c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4a1a2c'; x.lineWidth = 9; const c = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.stroke(); }; c(0, h / 2, w, h / 2); for (const i of [0, .5, 1]) c(w * i, 0, w * i, h); for (const i of [.25, .75]) { x.beginPath(); x.ellipse(w * i, h / 2, w * .11, h * .36, 0, 0, 7); x.stroke(); } });
const topG = new T.SphereGeometry(TOP, 28, 20), topM = toon(0xffffff, {map: topDoku}), toplar = [];
for (let i = 0; i < 7; i++) { const m = parca(topG, topM, 4.5); m.visible = false; scene.add(m); toplar.push({m, canli: false, p: V(0, 0), v: V(0, 0), don: 0, yas: 0}); }

/* ---------- pota ---------- */
const pota = {g: new T.Group(), x: 4, y: 4, hx: 4, hy: 4, yon: 1, sal: 0, vur: 0, t: 0, fil: 0, vx: 0, vy: 0}; scene.add(pota.g);
const don = new T.Group(); pota.g.add(don); const cemM = toon(0xff4b2e, {emissive: 0x3a0800});
const cember = parca(new T.TorusGeometry(CEM, .055, 10, 36), cemM, 3.5); cember.rotation.x = PI / 2; pota.g.add(cember);
const panoD = doku(256, 192, (x, w, h) => { x.fillStyle = '#fff6e6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ff4b2e'; x.lineWidth = 11; x.strokeRect(7, 7, w - 14, h - 14); x.strokeRect(w * .32, h * .4, w * .36, h * .42); });
const panoM = toon(0xffffff, {rimAmt: 0}), pano = parca(new T.BoxGeometry(.12, 1.7, 2.3), panoM, 4); const PX = CEM + .26; pano.position.set(PX, .72, 0); don.add(pano);
const panoY = new T.Mesh(new T.PlaneGeometry(2.24, 1.64), toon(0xffffff, {map: panoD, rimAmt: 0})); panoY.rotation.y = -PI / 2; panoY.position.set(PX - .066, .72, 0); don.add(panoY);
const kol = parca(new T.BoxGeometry(.3, .1, .3), 0xff4b2e, 3); kol.position.set(CEM + .12, 0, 0); don.add(kol);
const lambaM = new T.MeshBasicMaterial({color: 0x5a2440}), lamba = parca(new T.BoxGeometry(.14, .12, 2.3), lambaM, 3); lamba.position.set(PX, 1.66, 0); don.add(lamba);
const kol2 = parca(new T.BoxGeometry(.8, .16, .16), 0x3b1f58, 3); kol2.position.set(PX + .42, .5, 0); don.add(kol2);
const direk = parca(new T.CylinderGeometry(.13, .13, 1, 12), 0x3b1f58, 3.5); scene.add(direk); const ayak = parca(new T.CylinderGeometry(.5, .62, .28, 18), 0xffc44d, 4); scene.add(ayak);
const fileD = doku(256, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#fffaf0'; x.lineWidth = 9; for (let i = -4; i <= 12; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 128, h); x.moveTo(i * 32, 0); x.lineTo(i * 32 - 128, h); x.stroke(); } x.fillStyle = '#fffaf0'; x.fillRect(0, h - 7, w, 7); });
const fileG = new T.CylinderGeometry(CEM, CEM * .62, .95, 20, 6, true), file0 = fileG.attributes.position.array.slice(), fileO = new T.Mesh(fileG, new T.MeshBasicMaterial({map: fileD, alphaTest: .4, side: T.DoubleSide})); fileO.position.y = -.49; fileO.castShadow = true; pota.g.add(fileO);
function fileKur() { const a = fileG.attributes.position, k = pota.fil; for (let i = 0; i < a.count; i++) { const x = file0[i * 3], y = file0[i * 3 + 1], z = file0[i * 3 + 2], u = .5 - y / .95, w = sin(pota.t * 17 - u * 4) * k; a.setXYZ(i, x * (1 + k * .3 * sin(u * PI)) + pota.sal * u * u, y + w * .28 * u, z * (1 + k * .3 * sin(u * PI))); } a.needsUpdate = true; }

/* ---------- oyuncular: lastik kollu çizgi film ---------- */
const yukari = V(0, 1), tv = V(0, 0), kapsul = new T.CapsuleGeometry(1, 1, 5, 12);
function kisi(forma, sort, ten, sac, no) {
  const g = new T.Group(); scene.add(g); const uz = (r, c, w = 4) => { const m = parca(new T.CapsuleGeometry(r, 1, 5, 12), c, w); m.userData.r = r; g.add(m); return m; }, kur = (m, a, b) => { tv.subVectors(b, a); const l = max(.02, tv.length()); m.position.addVectors(a, b).multiplyScalar(.5); m.scale.y = l; m.quaternion.setFromUnitVectors(yukari, tv.multiplyScalar(1 / l)); };
  const tM = toon(ten), fM = toon(forma), sM = toon(sort), aM = toon(0xfff3dc), P = {};
  for (const s of ['L', 'R']) { P['ust' + s] = uz(.1, tM); P['alt' + s] = uz(.09, tM); P['but' + s] = uz(.17, sM); P['bal' + s] = uz(.1, tM); P['el' + s] = parca(new T.SphereGeometry(.15, 14, 10), tM, 4); g.add(P['el' + s]); const a = P['ay' + s] = parca(new T.SphereGeometry(.2, 14, 10), aM, 4); a.scale.set(1.45, .72, .9); g.add(a); }
  const gov = new T.Group(); g.add(gov); const b = parca(new T.SphereGeometry(.42, 22, 16), fM, 4.5); b.scale.set(.88, 1.08, .82); gov.add(b); const k = parca(new T.SphereGeometry(.4, 20, 14), sM, 4); k.scale.set(.9, .62, .84); k.position.y = -.36; gov.add(k);
  const noD = doku(128, 128, x => { x.font = '92px Titan'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff3dc'; x.fillText(no, 64, 70); }), n = new T.Mesh(new T.PlaneGeometry(.5, .5), new T.MeshBasicMaterial({map: noD, transparent: true})); n.position.set(.03, .08, .37); n.rotation.y = .1; gov.add(n);
  const bas = new T.Group(); g.add(bas); const kafa = parca(new T.SphereGeometry(.37, 24, 18), tM, 4.5); kafa.scale.set(1, .98, .94); bas.add(kafa); const band = parca(new T.TorusGeometry(.345, .055, 8, 28), aM, 3); band.rotation.x = PI / 2 - .1; band.position.y = .14; bas.add(band);
  const scM = toon(sac), sa = parca(new T.SphereGeometry(.375, 20, 12, 0, 7, 0, 1.12), scM, 4); sa.position.y = .04; bas.add(sa); for (let i = 0; i < 4; i++) { const t = parca(new T.SphereGeometry(.14, 10, 8), scM, 3.5); t.position.set(-.2 + i * .13, .36 + .05 * sin(i * 2), 0); bas.add(t); }
  const bey = new T.MeshBasicMaterial({color: 0xffffff}), kara = new T.MeshBasicMaterial({color: 0x1b0f2b}), goz = []; for (const s of [-1, 1]) { const e = parca(new T.SphereGeometry(.095, 14, 10), bey, 3, false); e.position.set(.17 + s * .1, .0, .3 - (s > 0 ? .07 : 0)); e.scale.set(.85, 1.15, .6); bas.add(e); const q = new T.Mesh(new T.SphereGeometry(.05, 10, 8), kara); q.position.set(e.position.x + .02, 0, e.position.z + .045); bas.add(q); goz.push(e, q); }
  const bur = parca(new T.SphereGeometry(.065, 10, 8), tM, 3, false); bur.position.set(.3, -.09, .22); bas.add(bur);
  const K = {g, x: 0, y: 0, com: 0, yon: 1, kos: 0, faz: 0, blk: 0, elL: V(0, 0), elR: V(0, 0),
    kur(yuz) { // yerel uzay: +x yüzünün baktığı yer; aynalama ölçekle
      g.position.set(K.x, 0, 0); g.rotation.y = K.yon > 0 ? -.12 : PI + .12; const zz = K.yon > 0 ? 1 : -1; // sırtı görünmesin diye yüz ve numara öne alınır
      const h = .98 - K.com * .42 + K.y, hav = cl(K.y * 2, 0, 1), eg = K.com * .16 + K.kos * .16, om = V(eg * .8, h + .72 - K.com * .06); gov.position.set(eg * .4, h + .34, 0); gov.rotation.z = -eg * .7; gov.scale.set(1 + K.com * .08, 1 - K.com * .1 + hav * .05, 1); n.position.z = .37 * zz; n.rotation.y = zz > 0 ? .1 : PI - .1;
      bas.position.set(eg + .04, h + 1.18 - K.com * .1, 0); bas.rotation.z = yuz; bas.scale.z = zz;
      for (const s of ['L', 'R']) { const z = s == 'L' ? .2 : -.2, f = K.faz + (s == 'L' ? 0 : PI), ax = K.kos * sin(f) * .5 + (s == 'L' ? -.14 : .16) * (1 - K.kos) - hav * .12, ay = .15 + K.kos * max(0, cos(f)) * .34 + max(0, K.y - .05) * (s == 'L' ? .92 : 1.06), kal = V(0, h - .06, z * .8), ayk = V(ax, ay, z), diz = V((kal.x + ayk.x) / 2 + .1 + K.com * .3 + K.kos * .1, (kal.y + ayk.y) / 2 + .02, z * 1.1); kur(P['but' + s], kal, diz); kur(P['bal' + s], diz, ayk); P['ay' + s].position.set(ax + .09, ay, z); P['ay' + s].rotation.z = -hav * .5;
        const el = K['el' + s], omz = V(om.x, om.y, z * 1.7), dir = V((omz.x + el.x) / 2 + .2 - K.com * .05, (omz.y + el.y) / 2 - .24, (omz.z + el.z) / 2 + z * .9); kur(P['ust' + s], omz, dir); kur(P['alt' + s], dir, el); P['el' + s].position.copy(el); }
    }}; return K;
}
let ben, sav = [];

/* ---------- parçacıklar ---------- */
const PN = 170, pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({fog: false}), PN), ps = Array.from({length: PN}, () => ({o: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0, b: 1})), pM = new T.Matrix4(), pC = new T.Color(); pm.frustumCulled = false; scene.add(pm); let pi = 0;
for (let i = 0; i < PN; i++) { pm.setMatrixAt(i, pM.makeScale(0, 0, 0)); pm.setColorAt(i, pC); }
const tane = (x, y, z, vx, vy, vz, s, b, g, renk) => { const p = ps[pi]; Object.assign(p, {x, y, z, vx, vy, vz, s, b, g, o: b}); pm.setColorAt(pi, pC.set(renk)); pm.instanceColor.needsUpdate = true; pi = (pi + 1) % PN; };
function tanelerKur(dt) { for (let i = 0; i < PN; i++) { const p = ps[i]; if (p.o <= 0) { if (p.o > -9) { pm.setMatrixAt(i, pM.makeScale(0, 0, 0)); p.o = -9; } continue; } p.o -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.g > 0) { p.y = .05; p.vy *= -.4; p.vx *= .7; } const s = p.s * max(0, min(1, p.o / p.b * 1.6)); pM.makeScale(s, s, s).setPosition(p.x, p.y, p.z); pm.setMatrixAt(i, pM); } pm.instanceMatrix.needsUpdate = true; }

/* ---------- nişan ---------- */
const NN = 16, nis = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({color: 0xfff6d8, fog: false}), NN); nis.frustumCulled = false; nis.visible = false; scene.add(nis);

/* ---------- oyun durumu ---------- */
const G = {hal: 'hazir', kalan: SURE, puan: 0, seri: 0, basket: 0, top: null, bekle: 0, sars: 0, zaman: 0, cek: null, enSeri: 0, sonTik: 9, bitis: 0, son: 0};
const elde = V(0, 0), hedefX = {v: -4};
const kat = () => G.seri >= 9 ? 4 : G.seri >= 6 ? 3 : G.seri >= 3 ? 2 : 1;
function boyut() { const w = innerWidth, h = innerHeight, a = w / h; R.setPixelRatio(min(devicePixelRatio || 1, G.oran || 1.75)); R.setSize(w, h, false); cam.aspect = a; D.oran = a; D.yari = cl(a * 4.75, 3.95, 8); D.boy = D.yari * 2 / a; const th = Math.tan(cam.fov * PI / 360); D.uz = D.boy / 2 / th; D.taban = a < 1 ? D.boy * .13 : .95; cam.updateProjectionMatrix(); if (G.kurulu) yerles(false, true); }
/** Yeni yerler. ilk: açılıştaki kolay atış */
function yerles(ilk, sabit) {
  const n = G.basket, Y = D.yari, ust = min(D.boy - D.taban - 3.1, 3.5 + n * .14, D.oran < 1 ? 7.2 : 5.1); if (!sabit) { if (!ilk && n > 3 && random() < .45) pota.yon *= -1; if (ilk) pota.yon = 1; }
  const s = pota.yon, pay = PX + .55; pota.hx = s * (ilk || sabit ? Y - pay - .3 : rnd(Y * .42, Y - pay)); pota.hy = ilk ? 3.7 : sabit ? cl(pota.hy, 3, max(3.1, ust)) : rnd(3, max(3.2, ust)); hedefX.v = -s * (ilk ? Y * .28 : sabit ? Y * .5 : rnd(Y * .15, Y - .9)); if (abs(hedefX.v - pota.hx) < 3.2) hedefX.v = -s * (Y - .9);
  pota.mx = n >= 10 ? min(.35 + n * .02, .9) * (D.oran < 1 ? .5 : 1) : 0; pota.my = n >= 4 ? min(.25 + n * .035, 1) : 0; pota.hz = 1 + min(n * .03, 1);
  const sayi = n >= 18 && D.oran > 1 ? 2 : n >= 6 ? 1 : 0; sav.forEach((d, i) => { d.hedef = i < sayi ? mix(hedefX.v, pota.hx, sayi == 2 ? (i ? .62 : .32) : rnd(.38, .52)) : (i ? 1 : -1) * (Y + 3); d.acik = i < sayi; });
}
function yeniTop() { const t = toplar.find(t => !t.canli) || toplar.reduce((a, b) => a.yas > b.yas ? a : b); Object.assign(t, {canli: true, elde: true, yas: 0, sayi: false, degdi: 0, alt: false, olu: false, y0: 9}); t.m.visible = true; t.m.scale.setScalar(.01); t.b = 0; G.top = t; }
function basla() { G.hal = 'hazir'; G.kalan = SURE; G.puan = G.seri = G.basket = G.enSeri = 0; G.sonTik = 9; G.duduk = false; G.cek = null; for (const t of toplar) { t.canli = false; t.m.visible = false; } yerles(true); yeniTop(); $('son').hidden = true; $('ipucu').hidden = false; yaz(); }
const NOKTA = V(0, 0); function hiz(cek) { const o = min(D.w0 = min(innerWidth, innerHeight * .8) * .42, 260), l = hypot(cek.dx, cek.dy), k = cl(l / o, 0, 1); if (l < 16) return null; const v = 4.5 + (HIZMAX - 4.5) * k; return NOKTA.set(-cek.dx / l * v, cek.dy / l * v, k); }
function at(vx, vy) { const t = G.top; if (!t || G.hal == 'bitti' || G.duduk) return false; t.elde = false; t.v.set(vx, vy, 0); t.don = -vx * .9; t.uzak = abs(t.p.x - pota.x); t.m.scale.setScalar(1); G.top = null; G.bekle = .28; if (G.hal == 'hazir') { G.hal = 'oyun'; $('ipucu').hidden = true; } ben.zip = 1; ben.vz = 3.6; ses.at(); return true; }

/* ---------- fizik ---------- */
function carp(t, x, y, r, e) { const dx = t.p.x - x, dy = t.p.y - y, d = hypot(dx, dy), m = r + TOP; if (d >= m || d < 1e-6) return 0; const nx = dx / d, ny = dy / d; t.p.x = x + nx * m; t.p.y = y + ny * m; const vn = t.v.x * nx + t.v.y * ny; if (vn >= 0) return .01; t.v.x -= (1 + e) * vn * nx; t.v.y -= (1 + e) * vn * ny; t.don += (t.v.x * ny - t.v.y * nx) * -.5; return -vn; }
function kapsulCarp(t, ax, ay, bx, by, r, e) { const dx = bx - ax, dy = by - ay, k = cl(((t.p.x - ax) * dx + (t.p.y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return carp(t, ax + dx * k, ay + dy * k, r, e); }
function topAdim(t, h) {
  const y0 = t.p.y; t.v.y -= GR * h; t.p.x += t.v.x * h; t.p.y += t.v.y * h; t.yas += h;
  if (t.p.y < TOP) { t.p.y = TOP; if (t.v.y < -.6) { ses.yer(cl(-t.v.y / 12, .1, 1)); if (t.v.y < -5) for (let i = 0; i < 4; i++) tane(t.p.x, .1, rnd(-.2, .3), rnd(-1.6, 1.6), rnd(.3, 1), rnd(0, .8), rnd(.06, .13), .35, 0, '#ffe3c4'); } t.v.y *= -.7; t.v.x *= .86; t.don = -t.v.x / TOP; if (!t.sayi && !t.olu) { t.olu = true; kacti(); } }
  if (t.sayi && t.yas - t.sayiT < .12) return; const X = pota.x, Y = pota.y, s = pota.yon;
  const c = max(carp(t, X - CEM, Y, .05, .5), carp(t, X + CEM, Y, .05, .5)); if (c > .5) { t.degdi++; ses.cember(cl(c / 9, .15, 1)); pota.vur = min(.3, c * .025); }
  const px = X + s * PX, on = px - s * .06, pc = kapsulCarp(t, px, Y - .1, px, Y + 1.55, .06, .55); if (pc > .5) { t.pano = true; ses.pano(cl(pc / 10, .2, 1)); pota.vur = min(.25, pc * .02); }
  for (const d of sav) if (d.acik && t.yas < 3) { const by = d.y + .98 - d.com * .4, x = d.x; const a = max(kapsulCarp(t, x, by, x, by + .6, .33, .45), carp(t, x + d.yon * .04, by + 1.18, .35, .6), carp(t, x + d.yon * .3, by + 1.95 - d.com * .4, .2, .35)); if (a > 1 && !t.blok) { t.blok = true; ses.blok(); d.blk = .4; if (!t.sayi && !t.olu) { t.olu = true; soz('Blok!', t.p.x, t.p.y + .5, 'kotu'); kacti(); } } }
  if (y0 <= Y && t.p.y > Y && abs(t.p.x - X) < CEM) t.alt = true; if (t.p.y > Y + .8) t.alt = false;
  if (y0 > Y && t.p.y <= Y && abs(t.p.x - X) < CEM - .08 && !t.alt && !t.sayi) sayi(t);
  if (abs(t.p.x - X) < CEM && t.p.y < Y && t.p.y > Y - .8 && t.sayi) { t.v.x *= exp(-h * 9); t.v.y = max(t.v.y, -6.5); }
}
function kacti() { if (G.seri >= 3) soz('Seri bitti', ben.x, 3.4, 'kotu'); G.seri = 0; yaz(); }
function sayi(t) {
  t.sayi = true; t.sayiT = t.yas; t.olu = false; G.basket++; G.seri++; G.enSeri = max(G.enSeri, G.seri); const temiz = !t.degdi && !t.pano, uc = t.uzak > D.yari * 1.12, k = kat(), p = ((uc ? 3 : 2) + (temiz ? 1 : 0)) * k; G.puan += p; const x = pota.x, y = pota.y; pota.fil = 1; pota.sal = cl(t.v.x * .06, -.3, .3); ses.file(); ses.basket(G.seri);
  const sonS = G.kalan <= 0; if (sonS) { G.kalan = 6; G.duduk = false; G.sonTik = 9; soz('Son saniye!', 0, min(D.boy - D.taban - 2.2, 6), 'son'); soz('+6 sn', x, y - 1.2, 'sure'); ses.son(); G.sars = .25; } else { const ek = max(1.2, 3 - G.basket * .07) + (temiz ? .5 : 0); G.kalan = min(40, G.kalan + ek); soz(`+${ek.toFixed(1).replace('.', ',')} sn`, x, y - 1.2, 'sure'); }
  soz(`+${p}`, x, y + 1.1, 'puan'); if (temiz) soz('Tertemiz!', x - pota.yon * 1.3, y + .35, 'temiz'); if ([3, 6, 9].includes(G.seri)) soz(`Seri ×${k}`, ben.x, 3.6, 'son');
  const R_ = ['#ffc44d', '#23a39b', '#ff6f8f', '#fff3dc', '#4f97ea']; for (let i = 0; i < (sonS ? 60 : 12 + 6 * k); i++) tane(x + rnd(-.4, .4), y - .5, rnd(-.4, .4), rnd(-3, 3), rnd(0, 5), rnd(-1, 2), rnd(.05, .11), rnd(.6, 1.2), 9, R_[i % 5]);
  yerles(false); yaz(); const e = $('puan'); e.classList.remove('z'); void e.offsetWidth; e.classList.add('z');
}

/* ---------- yazılar ---------- */
const pv = V(0, 0), sozler = Array.from({length: 8}, () => { const e = document.createElement('b'); e.className = 'soz'; $('sozler').append(e); return e; }); let si = 0;
function soz(m, x, y, tur) { const e = sozler[si = (si + 1) % 8]; pv.set(x, y, 0).project(cam); e.textContent = m; e.className = 'soz'; const yg = e.offsetWidth * .6 + 6; e.style.left = cl((pv.x * .5 + .5) * innerWidth, yg, innerWidth - yg) + 'px'; e.style.top = cl((.5 - pv.y * .5) * 100, 14, 90) + '%'; void e.offsetWidth; e.classList.add('v', tur); }
function yaz() { $('puan').textContent = G.puan; const k = kat(); $('seri').textContent = k > 1 ? `×${k}` : ''; $('seri').classList.toggle('v', k > 1); }
function bitir() { G.hal = 'bitti'; G.bitis = performance.now(); const en = kayit.al(), yeni = G.puan > en; if (yeni) kayit.yaz(G.puan); $('sp').textContent = G.puan; $('sr').textContent = yeni && G.puan ? 'Yeni rekor!' : `Rekor ${max(en, G.puan)}`; $('sb').textContent = `${G.basket} basket, en uzun seri ${G.enSeri}`; $('son').hidden = false; }

/* ---------- kare ---------- */
let sonS = '';
function adim(dt) {
  G.zaman += dt; pota.t += dt; if (G.hal == 'oyun' && G.kalan > 0) { G.kalan -= dt; const n = Math.ceil(G.kalan); if (n <= 5 && n < G.sonTik && n > 0) { G.sonTik = n; ses.tik(); } if (n > 5) G.sonTik = 9; if (G.kalan <= 0) { G.kalan = 0; G.duduk = true; G.cek = null; ses.duduk(); if (G.top) { G.top.birak = true; } } }
  // pota
  const gx = pota.hx + sin(pota.t * 1.1 * pota.hz) * pota.mx, gy = pota.hy + sin(pota.t * 1.5 * pota.hz) * pota.my * .6, a = 1 - exp(-dt * 9), lim = D.yari - PX - .3; pota.x += (cl(gx, -lim, lim) - pota.x) * a; pota.y += (max(2.9, gy) - pota.y) * a; pota.vur *= exp(-dt * 7); pota.fil *= exp(-dt * 3.2); pota.sal *= exp(-dt * 4);
  pota.g.position.set(pota.x, pota.y, 0); pota.don = mix(pota.don ?? 0, pota.yon > 0 ? .5 : PI - .5, a); don.rotation.y = pota.don; don.rotation.z = -sin(pota.t * 38) * pota.vur * .25; const dx = pota.x + cos(pota.don) * (PX + .8), dz = -sin(pota.don) * (PX + .8); direk.position.set(dx, (pota.y + .6) / 2, dz); direk.scale.y = pota.y + .6; ayak.position.set(dx, .14, dz); fileKur();
  lambaM.color.set(G.duduk ? 0xff2a1a : G.hal == 'oyun' && G.kalan < 5 && sin(G.zaman * 14) > 0 ? 0xff7a4a : 0x5a2440);
  // ben
  const fark = hedefX.v - ben.x, h1 = cl(fark * 9, -11, 11); ben.x += h1 * dt; ben.kos += (cl(abs(h1) / 5, 0, 1) - ben.kos) * (1 - exp(-dt * 14)); ben.faz += abs(h1) * dt * 2.6; ben.yon = pota.x > ben.x ? 1 : -1; const v = G.cek && hiz(G.cek), ck = v ? v.z : 0; ben.com += ((ben.y > 0 ? 0 : ck * .95 + .06) - ben.com) * (1 - exp(-dt * 18)); if (ben.zip) { ben.y += ben.vz * dt; ben.vz -= 15 * dt; if (ben.y <= 0) { ben.y = 0; ben.zip = 0; ben.com = .6; } }
  ben.yuk = mix(ben.yuk ?? 0, G.top ? 0 : 1, 1 - exp(-dt * (G.top ? 12 : 26))); const ny = 2.86 - ben.com * .62 + ben.y, nx = .46 - ck * .2; elde.set(ben.x + ben.yon * nx, ny, 0); const sl = sin(G.zaman * 3) * .02;
  ben.elL.set(mix(nx - .05, .62, ben.yuk), mix(ny - .12 + sl, ny + .28, ben.yuk), .27); ben.elR.set(mix(nx - .02, .5, ben.yuk), mix(ny - .14 + sl, ny + .12, ben.yuk), -.27); ben.kur(.14 + ck * .12);
  // savunma
  for (const d of sav) { const hx = d.hedef + (d.acik ? sin(G.zaman * .9 + d.i * 2) * .35 : 0), hh = cl((hx - d.x) * 6, -9, 9); d.x += hh * dt; d.kos += (cl(abs(hh) / 5, 0, 1) - d.kos) * (1 - exp(-dt * 12)); d.faz += abs(hh) * dt * 2.6; d.yon = ben.x > d.x ? 1 : -1; d.g.visible = abs(d.x) < D.yari + 2.5; d.s = (d.s + dt) % d.per; const u = d.s - d.per + 1.05; let com = .12 + .05 * sin(G.zaman * 5 + d.i), y = 0; if (u > 0 && d.acik) { if (u < .3) com = .12 + u / .3 * .7; else { const q = u - .3; y = max(0, 6.2 * q - 8.4 * q * q); com = 0; } } d.com = com; d.y = y; const e = d.y + .98 - com * .4 + 1.95 - com * .4, w = sin(G.zaman * 9 + d.i) * .1; d.elL.set(.36 + w, e, .3); d.elR.set(.24 - w, e + .04, -.3); if (d.g.visible) d.kur(.1); }
  // toplar
  for (const t of toplar) { if (!t.canli) continue; if (t.elde) { t.b = min(1, t.b + dt * 7); const k = t.b * (2 - t.b); t.m.scale.setScalar(max(.01, k)); t.p.copy(elde); t.m.rotation.set(0, .4, .2); if (t.birak) { t.birak = false; t.elde = false; t.olu = true; t.v.set(ben.yon * .6, 0, 0); G.top = null; t.m.scale.setScalar(1); } } else { t.m.rotation.z += t.don * dt; if (G.seri >= 3 && !t.olu && !t.sayi) { const ks = kat(); for (let i = 0; i < 2; i++) tane(t.p.x + rnd(-.15, .15), t.p.y + rnd(-.15, .15), -.1, -t.v.x * .08, rnd(.3, 1), 0, rnd(.1, .2), .32, 0, [['#ffc93c', '#ff7a1c'], ['#ff6f8f', '#ffc93c'], ['#7ee8ff', '#b28bff']][ks - 2][i]); } const sol = t.yas > (t.sayi || t.olu ? 2.6 : 5) || abs(t.p.x) > D.yari + 3; if (sol) { if (!t.sayi && !t.olu) { t.olu = true; kacti(); } t.canli = false; t.m.visible = false; } } t.m.position.set(t.p.x, t.p.y, 0); }
  if (!G.top && !G.duduk && G.hal != 'bitti' && (G.bekle -= dt) <= 0) yeniTop();
  if (G.duduk && G.hal == 'oyun' && !toplar.some(t => t.canli && !t.elde && !t.olu && !t.sayi)) bitir();
  tanelerKur(dt);
}
let birikim = 0; const H = 1 / 240;
function ilerlet(dt) { const yavas = G.duduk && G.hal == 'oyun' ? .55 : 1; dt *= yavas; birikim += dt; while (birikim >= H) { birikim -= H; for (const t of toplar) if (t.canli && !t.elde) topAdim(t, H); } adim(dt); }
const kp = V(0, 0), kl = V(0, 0);
function ciz(dt) {
  G.sars *= exp(-dt * 6); const y = D.boy / 2 - D.taban, x = G.sars * sin(G.zaman * 70) * .5, s = min(1, dt * 3); kl.x = mix(kl.x, (pota.x + ben.x) * .04, s); cam.position.set(kl.x * 2 + x, y + 1.1, D.uz); cam.lookAt(kl.x + x, y, 0);
  const v = G.cek && G.top && hiz(G.cek); nis.visible = !!v; if (v) { const sn = G.basket < 3 ? .78 : max(.34, .66 - G.basket * .016); for (let i = 0; i < NN; i++) { const t = (i + .6 + (G.zaman * 2 % 1)) / NN * sn, r = (.085 - .05 * i / NN); pM.makeScale(r, r, r).setPosition(elde.x + v.x * t, elde.y + v.y * t - GR * t * t / 2, 0); nis.setMatrixAt(i, pM); } nis.instanceMatrix.needsUpdate = true; }
  const k = G.kalan, m = k < 10 ? k.toFixed(1).replace('.', ',') : String(Math.ceil(k)); if (m != sonS) { $('sure').textContent = sonS = m; $('sure').classList.toggle('az', k < 5); } R.render(scene, cam);
}
/* akıcılık: kare süresinin ortancası yüksekse çözünürlük iner */
const ol = []; function olcum(ms) { if (ms > 200) return; ol.push(ms); if (ol.length < 40) return; const o = ol.sort((a, b) => a - b)[20]; ol.length = 0; if (o > 21 && (G.oran ||= min(devicePixelRatio, 1.75)) > .8) { G.oran = max(.75, G.oran * .78); boyut(); } else if (o > 26 && gunes.shadow.mapSize.x > 512) { gunes.shadow.mapSize.set(512, 512); gunes.shadow.map?.dispose(); gunes.shadow.map = null; } }
let son = 0; function dongu(t) { requestAnimationFrame(dongu); if (G.sabit) { son = t; return; } const ms = son ? t - son : 16; son = t; olcum(ms); const dt = min(ms / 1000, .1); ilerlet(dt); ciz(dt); }

/* ---------- girdi ---------- */
addEventListener('pointerdown', e => { sesBaslat(); if (e.target.closest('button')) return; if (G.hal == 'bitti') { if (performance.now() - G.bitis > 700) basla(); return; } if (G.cek) return; G.cek = {id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0}; });
addEventListener('pointermove', e => { const c = G.cek; if (c?.id == e.pointerId) { c.dx = e.clientX - c.x; c.dy = e.clientY - c.y; } });
addEventListener('pointerup', e => { const c = G.cek; if (c?.id != e.pointerId) return; c.dx = e.clientX - c.x; c.dy = e.clientY - c.y; const v = hiz(c); G.cek = null; if (v) { if (G.top) at(v.x, v.y); } });
addEventListener('pointercancel', e => { if (G.cek?.id == e.pointerId) G.cek = null; }); document.addEventListener('touchmove', e => e.preventDefault(), {passive: false}); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (G.hal == 'bitti' && !e.repeat && (e.key == ' ' || e.key == 'Enter') && e.target.tagName != 'BUTTON' && performance.now() - G.bitis > 700) basla(); });
$('ses').onclick = () => { sesAcik = !sesAcik; $('ses').classList.toggle('k', !sesAcik); $('ses').setAttribute('aria-pressed', !sesAcik); $('ses').blur(); }; $('tekrar').onclick = () => basla(); addEventListener('resize', boyut);

try { await Promise.race([document.fonts.load('40px Titan', '7şğ'), new Promise(r => setTimeout(r, 1500))]); } catch {}
ben = kisi(0xffc44d, 0x7a3f98, 0xc98252, 0x2c1836, '7'); sav = [kisi(0x4f97ea, 0x2f3f8f, 0xffcf9f, 0xb5442e, '13'), kisi(0xff6f8f, 0x8f2f52, 0x8a5236, 0x1f1228, '4')]; sav.forEach((d, i) => Object.assign(d, {i, x: (i ? 1 : -1) * 12, hedef: (i ? 1 : -1) * 12, s: i * .9, per: 2.1 + i * .45}));
boyut(); G.kurulu = true; ben.x = -D.yari * .28; basla(); pota.x = pota.hx; pota.y = pota.hy; ilerlet(1 / 60); for (const d of sav) d.g.visible = true; R.compile(scene, cam); ciz(1 / 60);
window.oyun = {G, D, pota, toplar, sav, get ben() { return ben; }, elde, at, basla, ilerlet, ciz, yerles, GR, R}; $('bekle').remove(); requestAnimationFrame(dongu);
