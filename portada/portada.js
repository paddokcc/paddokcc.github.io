// Paddok: portada. Una cortina de acero que se levanta y tres boxes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const raiz = document.documentElement, caja = document.getElementById('escena'), velo = document.getElementById('velo'), nav = [...document.querySelectorAll('#boxes a')], boton = document.getElementById('levanta');
const mezcla = (a, b, t) => a + (b - a) * t, tope = (x, a, b) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = tope((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const guarda = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }, lee = (d, k) => { try { return window[d].getItem(k); } catch (e) { return null; } };
let quieto = matchMedia('(prefers-reduced-motion: reduce)').matches && lee('localStorage', 'paddok-mov') !== '1';
raiz.classList.toggle('quieto', quieto);
let alPedirMovimiento = null;
document.getElementById('mover').addEventListener('click', () => { quieto = false; raiz.classList.remove('quieto'); try { localStorage.setItem('paddok-mov', '1'); } catch (e) {} if (alPedirMovimiento) alPedirMovimiento(); });

iniciar().catch((e) => { window.MAL = String(e && e.stack || e); raiz.classList.add('sin3d', 'abierta'); console.warn('Sin 3D', e); });

async function iniciar() {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const gl = R.getContext(), inf = gl.getExtension('WEBGL_debug_renderer_info'), ligera = innerWidth > 760 && /intel|uhd|iris|vega|swiftshader|basic render/i.test(inf ? gl.getParameter(inf.UNMASKED_RENDERER_WEBGL) : '');
  let dpr = Math.min(devicePixelRatio || 1, 2); if (ligera) dpr = Math.min(dpr, Math.max(.65, Math.sqrt(1.2e6 / (innerWidth * innerHeight))));
  R.setPixelRatio(dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.autoClear = false; caja.appendChild(R.domElement);
  const S = new THREE.Scene(); S.fog = new THREE.Fog('#07080a', 26, 70); const C = new THREE.PerspectiveCamera(35, 1, .1, 120), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mundo = new THREE.Group(); S.add(mundo);

  // ---------- texturas ----------
  const lienzo = (w, h, f, rgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (rgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  await Promise.race([Promise.all([document.fonts.load('800 extra-condensed 100px "Saira"'), document.fonts.load('600 40px "Saira"')]), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  const foto = async (n) => { const t = await new THREE.TextureLoader().loadAsync('portada/' + n + '.webp?v=1224e'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const [logo, tMuro, tTa, tAu, tFr, tRe, tMe, bAuto] = await Promise.all([fetch('portada/logo.json').then((r) => r.json()), foto('muro'), foto('taller-fondo'), foto('taller-auto'), foto('taller-freno'), foto('resta-fondo'), foto('resta-mesa'), fetch('portada/auto.bin').then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(() => null)]);

  // luz de estudio para el metal
  { const e = new THREE.Scene(), caj = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = new THREE.Color('#050608');
    caj('#dfe8f2', 7, 12, 1.6, 0, 8, 5); caj('#aebccb', 2.2, 2, 9, -9, 1, 4); caj('#ff8a3a', 3.2, 1.6, 8, 9, 0, 3); caj('#8ea0b5', .9, 16, 2.4, 0, -6, 8); caj('#ffffff', 2.4, 5, .7, 3, 3.5, 9);
    const P = new THREE.PMREMGenerator(R); S.environment = P.fromScene(e, .035).texture; P.dispose(); }

  // ---------- laminas ----------
  // una lamina real: panza curva y canal donde se engancha con la siguiente
  const geoLamina = (paso) => { const per = [[0, -.02], [.05, .0], [.09, .035]]; for (let i = 0; i <= 8; i++) { const t = i / 8; per.push([mezcla(.12, .94, t), .045 + Math.sin(t * Math.PI) * .085]); } per.push([.97, .03], [1, -.02]);
    const po = [], uv = [], ix = []; per.forEach(([y, z], i) => { for (const x of [-.5, .5]) { po.push(x, y * paso, z * paso * 2.1); uv.push(x + .5, y); } if (i) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(po, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const tRaya = lienzo(1024, 256, (x, w, h) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const c = 90 + az() * 130 | 0; x.fillStyle = `rgba(${c},${c},${c},.16)`; x.fillRect(az() * w, az() * h, 40 + az() * 380, 1); } for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(235,235,235,${.05 + az() * .16})`; x.beginPath(); x.ellipse(az() * w, az() * h, 5 + az() * 60, 2 + az() * 14, 0, 0, 7); x.fill(); } }, false); tRaya.wrapS = tRaya.wrapT = THREE.RepeatWrapping;
  const tMugre = lienzo(1024, 1024, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const a = az() * w, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,60,64,0)'); g.addColorStop(1, `rgba(60,58,56,${.05 + az() * .16})`); x.fillStyle = g; x.fillRect(a, az() * h * .7, 2 + az() * 26, h); } const g = x.createLinearGradient(0, h * .8, 0, h); g.addColorStop(0, 'rgba(30,28,26,0)'); g.addColorStop(1, 'rgba(30,28,26,.55)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  // el acero lee una textura continua de toda la cortina, no una repetida por lamina
  const acero = (color, alto, paso, esc) => { const m = new THREE.MeshStandardMaterial({ color, metalness: .82, roughness: .52, roughnessMap: tRaya, map: tMugre, envMapIntensity: .85 }); m.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nfloat fy=(float(gl_InstanceID)+uv.y)*${(paso / alto).toFixed(5)};vMapUv=vec2(uv.x,fy);vRoughnessMapUv=vec2(uv.x*${esc.toFixed(2)}+float(gl_InstanceID)*.37,fy*6.);`); }; return m; };
  const cortina = (ancho, alto, paso, color, esc) => { const n = Math.ceil(alto / paso), g = new THREE.Group(), m = new THREE.InstancedMesh(geoLamina(paso), acero(color, alto, paso, esc), n); m.frustumCulled = false; g.add(m); g.n = n; g.paso = paso; g.lam = m; g.alto = alto; g.ancho = ancho; const o = new THREE.Object3D(); g.mueve = (v, t) => { for (let i = 0; i < n; i++) { const w = tope(v, -1.6, 1.6) * .05 * Math.sin(i * 1.9 + t * 46); o.position.set(0, i * paso, Math.abs(w) * .3); o.rotation.x = w; o.scale.set(g.ancho, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }; g.mueve(0, 0);
    const b = new THREE.Mesh(new RoundedBoxGeometry(1, paso * .62, .2, 3, .03), new THREE.MeshStandardMaterial({ color: '#17191c', metalness: .5, roughness: .45 })); b.position.y = paso * .02; g.add(b); g.barra = b; const h = new THREE.Mesh(new THREE.BoxGeometry(1, .08, .22), new THREE.MeshStandardMaterial({ color: '#08080a', roughness: .95 })); h.position.y = -paso * .33; g.add(h); g.hule = h; g.mide = (w) => { g.ancho = w; b.scale.x = h.scale.x = w; g.mueve(0, 0); }; g.mide(ancho); return g; };

  // ---------- fachada ----------
  const ALTO = 9.6, PASO = .32, gran = cortina(16, ALTO + .4, PASO, '#474c54', 5); mundo.add(gran);
  const mPilar = new THREE.MeshStandardMaterial({ color: '#16181c', metalness: .35, roughness: .6 }), mRiel = new THREE.MeshStandardMaterial({ color: '#33373d', metalness: .85, roughness: .38 });
  const pilares = [-1, 1].map((s) => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(8, 14, 1.2), mPilar); p.position.set(s * 4.16, 7, 0); const r = new THREE.Mesh(new RoundedBoxGeometry(.32, 14, .62, 2, .04), mRiel); r.position.set(0, 7, .28); g.add(p, r); g.s = s; mundo.add(g); return g; });
  const dintel = new THREE.Mesh(new RoundedBoxGeometry(40, 5, 1.7, 3, .12), mPilar); dintel.position.set(0, ALTO + 2.05, .2); mundo.add(dintel);

  // ---------- logo: letras de acero montadas en las laminas, cortadas donde dobla cada una ----------
  const placaLogo = new THREE.Group(); gran.add(placaLogo); const uL = { value: 0 }, uY = { value: new THREE.Vector2(0, 1) };
  const forma = (f) => { const p = (a) => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new THREE.Vector2(a[i], a[i + 1])); return r; }; const s = new THREE.Shape(p(f[0])); f.slice(1).forEach((h) => s.holes.push(new THREE.Path(p(h)))); return s; };
  const corta = (m) => { m.onBeforeCompile = (h) => { h.uniforms.uY = uY; h.vertexShader = 'varying float vC;uniform vec2 uY;\n' + h.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvC=(position.y*uY.y+uY.x)/${PASO.toFixed(3)};`); h.fragmentShader = 'varying float vC;\n' + h.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(fract(vC)<.075)discard;\n#include <clipping_planes_fragment>'); }; return m; };
  const mLetra = corta(new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: .25, roughness: .32, emissive: '#ffffff', emissiveIntensity: 0, envMapIntensity: 1.4 })), mCC = corta(new THREE.MeshStandardMaterial({ color: '#f25c05', metalness: .1, roughness: .45, emissive: '#ff6a18', emissiveIntensity: .5 })), mLema = corta(new THREE.MeshStandardMaterial({ color: '#c3c8cf', metalness: .4, roughness: .45 }));
  const saca = (fs, d, b) => new THREE.ExtrudeGeometry(fs.map(forma), { depth: d, bevelEnabled: b > 0, bevelSize: b * .7, bevelThickness: b, bevelOffset: -b * .25, bevelSegments: 3, curveSegments: 1 });
  const gL = new THREE.Mesh(saca(logo.letras, 17, 2.2), mLetra), gC = new THREE.Mesh(saca(logo.cc, 8, .5), mCC), gT = new THREE.Mesh(saca(logo.lema, 5, 0), mLema); placaLogo.add(gL, gC, gT);
  const mRaya = new THREE.MeshBasicMaterial({ color: '#ff7a1a', toneMapped: false }), raya = new THREE.Mesh(new RoundedBoxGeometry(1, 5, 9, 2, 2), mRaya); raya.position.set(.4, 70, 9); placaLogo.add(raya);
  const tHalo = lienzo(256, 256, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); [[0, 1], [.2, .55], [.45, .2], [.7, .06], [1, 0]].forEach(([a, b]) => g.addColorStop(a, `rgba(255,255,255,${b})`)); x.fillStyle = g; x.fillRect(0, 0, n, n); });
  const suma = (map, color, op = 1) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const haloR = new THREE.Mesh(new THREE.PlaneGeometry(420, 120), suma(tHalo, '#ff5a0a', .5)); haloR.position.set(0, 66, 16); placaLogo.add(haloR);

  // ---------- la calle de boxes ----------
  const MURO = -22, SEP = 7, AB = 5.8, AL = 5.4, FON = 6, X = [-SEP, 0, SEP];
  // el muro, los letreros y el interior de cada box son renders fotograficos proyectados sobre volumen real
  const uM = { m: { value: tMuro }, luz: { value: 0 }, fo: { value: new THREE.Vector3(1, 1, .5) } };
  const mMuro = new THREE.ShaderMaterial({ uniforms: uM, side: 2, vertexShader: 'varying vec3 w0;varying vec3 n;void main(){vec4 q=modelMatrix*vec4(position,1.);w0=q.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform sampler2D m;uniform float luz;uniform vec3 fo;varying vec3 w0;varying vec3 n;void main(){vec3 w=vec3(w0.x,abs(w0.y),w0.z);vec2 u;float k=1.;if(abs(n.z)>.6)u=vec2(w.x/24.+.5,w.y/12.);else if(abs(n.x)>.6&&abs(w.x)>11.){u=vec2(fract(-w.z/21.)*.875+.0625,mix(.62,.98,clamp(w.y/12.,0.,1.)));k=.55;}else{u=vec2(.5,.7);k=.1;}
    vec3 c=texture2D(m,u).rgb;if(abs(n.z)>.6&&w.y>5.55&&w.y<6.8){float x=w.x/7.,k2=abs(x)<.5?fo.y:x<0.?fo.x:fo.z;float l=max(c.r,max(c.g,c.b)),h=smoothstep(.03,.13,l);vec3 t=abs(x)<.5?vec3(1.,.03,.015):x<0.?vec3(1.,.24,.01):vec3(.05,.36,1.);vec3 ne=mix(t*l*2.1,(abs(x)<.5?vec3(1.,.25,.17):mix(t,vec3(1.),.52))*1.35,smoothstep(.5,.72,l));c=mix(c,ne,h)*mix(1.,k2,smoothstep(.05,.3,l));}
    if(abs(n.z)>.6){float q=floor(w.x/7.+.5);vec2 d=(w.xy-vec2(q*7.,6.15))*vec2(.42,.95);vec3 t=abs(q)<.5?vec3(1.,.05,.03):q<0.?vec3(1.,.30,.02):vec3(.06,.42,1.);float k2=abs(q)<.5?fo.y:q<0.?fo.x:fo.z;c+=t*exp(-dot(d,d)*1.5)*.085*k2*step(-1.5,q)*step(q,1.5);}{float x=abs(fract((w.x+3.5)/7.+.5)-.5)*7.;if(abs(n.z)>.6&&w.y<5.4&&x<.2){float l=c.r;c=mix(c,vec3(1.,.27,.03)*l*1.25,.75);}}gl_FragColor=vec4(c*k*luz,1.);\n#include <colorspace_fragment>\n}` });
  { const s = new THREE.Shape(); s.moveTo(-12, 0); s.lineTo(12, 0); s.lineTo(12, 12); s.lineTo(-12, 12); X.forEach((x) => { const h = new THREE.Path(); h.moveTo(x - AB / 2, 0); h.lineTo(x - AB / 2, AL); h.lineTo(x + AB / 2, AL); h.lineTo(x + AB / 2, 0); h.closePath(); s.holes.push(h); }); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }), mMuro); m.position.z = MURO - .5; mundo.add(m); }
  [-1, 1].forEach((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 12), mMuro); m.rotation.y = -s * Math.PI / 2; m.position.set(s * 12, 6, -11); mundo.add(m); });
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshBasicMaterial({ color: '#1b1f25', toneMapped: false })); techo.rotation.x = Math.PI / 2; techo.position.set(0, 10.4, -12); mundo.add(techo);
  const tubos = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .1, 4.4), new THREE.MeshBasicMaterial({ toneMapped: false }), 16), oT = new THREE.Object3D(); { let k = 0; for (const x of [-10.5, -3.5, 3.5, 10.5]) for (let z = 0; z < 4; z++) { oT.position.set(x, 10.2, -2.6 - z * 5.2); oT.updateMatrix(); tubos.setMatrixAt(k++, oT.matrix); } } tubos.frustumCulled = false; mundo.add(tubos);
  const colT = new THREE.Color(); let tubAnt = -1; const prende = (k) => { const q = tope(k * 7 - 3.4, 0, 1); uM.luz.value = .05 + .95 * (q > 0 && q < 1 ? (Math.sin(k * 260) > 0 ? 1 : .3) : q); if (Math.abs(k - tubAnt) < .002) return; tubAnt = k; for (let i = 0; i < 16; i++) { const b = tope(k * 7 - i % 4, 0, 1), f = b > 0 && b < 1 ? (Math.sin(k * 260 + i) > 0 ? 1 : .15) : b; colT.set('#e9f1ff').multiplyScalar(.03 + f * 1.5); tubos.setColorAt(i, colT); } tubos.instanceColor.needsUpdate = true; };

  const DI = 19.5, OJ = 3.5, AN = 6.4, LA = 6.2, FO = 12;
  const proy = (x, m, m2, op = {}) => new THREE.ShaderMaterial(Object.assign({ uniforms: { m: { value: m }, m2: { value: m2 || m }, x: { value: x }, luz: { value: 1 }, ex: { value: 0 } }, side: 2, vertexShader: 'varying vec3 w0;void main(){vec4 q=modelMatrix*vec4(position,1.);w0=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform sampler2D m,m2;uniform float x,luz,ex;varying vec3 w0;void main(){vec3 w=vec3(w0.x,abs(w0.y),w0.z);float t=${DI.toFixed(1)}/(${DI.toFixed(1)}+max(0.,${MURO.toFixed(1)}-w.z));vec2 u=vec2(.5+(w.x-x)*t/${AN.toFixed(2)},(${OJ.toFixed(1)}+(w.y-${OJ.toFixed(1)})*t)/${LA.toFixed(2)});if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)discard;vec4 c=texture2D(m,u);if(c.a<.02)discard;c.rgb*=luz;if(ex>0.)c.rgb+=texture2D(m2,u).rgb*ex;gl_FragColor=c;\n#include <colorspace_fragment>\n}` }, op));
  const box = (i, tf, to, zo, te) => { const g = new THREE.BoxGeometry(AN - .01, LA - .01, FO); const c = new THREE.Mesh(g, proy(X[i], tf, null)); c.material.side = THREE.BackSide; c.position.set(X[i], LA / 2, MURO - FO / 2 - .02); mundo.add(c); let o = null; if (to) { o = new THREE.Mesh(new THREE.PlaneGeometry(AN + 6, LA + 2), proy(X[i], to, te, { transparent: true, depthWrite: false })); o.position.set(X[i], LA / 2, MURO - zo); o.renderOrder = 3; mundo.add(o); } return { c, o }; };
  const cajas = [box(0, tTa, bAuto ? null : tAu, 2.0, tFr), box(1, tRe, tMe, 3.0)];
  // el auto se proyecta sobre su propia forma: las llantas tocan el piso desde cualquier angulo
  if (bAuto) { const [n, k] = new Uint32Array(bAuto, 0, 2), g = new THREE.BufferGeometry(), v = Float32Array.from(new Int16Array(bAuto, 8, n * 3), (x) => x / 2500); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bAuto, Math.ceil((8 + n * 6) / 4) * 4, k), 1)); const o = new THREE.Mesh(g, proy(X[0], tAu, tFr, { transparent: true, depthWrite: true })); o.position.set(X[0], 0, MURO); o.renderOrder = 3; mundo.add(o); cajas[0].o = o; }
  const obra = new THREE.Mesh(new THREE.PlaneGeometry(AN + .5, LA), new THREE.ShaderMaterial({ uniforms: { s: { value: 0 }, x: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=vec2(position.x,position.y+3.1);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float s,x;varying vec2 q;void main(){float d=length((q-vec2(x,.25))*vec2(1.,1.25)),t=length((q-vec2(-2.1,.9))*vec2(.55,1.));vec3 c=vec3(1.,.33,.05)*(.05+.5*exp(-t*1.5))*(1.-.35*s);c+=vec3(.42,.62,1.)*s*(.75*exp(-d*1.7)+.05)+vec3(1.,.97,.92)*s*1.6*exp(-d*d*16.);c*=.85*smoothstep(0.,.16,q.y)+.12;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); obra.position.set(X[2], LA / 2, MURO - .95); mundo.add(obra);
  const cort = X.map((x) => { const g = cortina(AB, AL + .3, .27, '#5d636b', 2); g.position.set(x, 0, MURO - .22); mundo.add(g); return g; });
  const tapa = X.map((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(AB + .3, 6, .5), mMuro); m.position.set(x, AL + 3, MURO - .35); m.visible = false; mundo.add(m); return m; });

  const pronto = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .66), new THREE.MeshBasicMaterial({ transparent: true, map: lienzo(768, 140, (x, w, h) => { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 124; do { x.font = `800 extra-condensed ${f}px Saira, sans-serif`; f -= 4; } while (x.measureText('Próximamente').width > w * .96); x.fillText('Próximamente', w / 2, h / 2 + 6); }), color: '#c9cdd2', fog: false })); pronto.position.set(X[2], 2.55, MURO + .02); mundo.add(pronto);

  // ---------- piso pulido: refleja el mundo de verdad ----------
  const tPiso = lienzo(1024, 1024, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const r = 20 + az() * 130, a = az() * w, b = az() * h, g = x.createRadialGradient(a, b, 0, a, b, r), c = az() > .5 ? 255 : 0; g.addColorStop(0, `rgba(${c},${c},${c},.12)`); g.addColorStop(1, `rgba(${c},${c},${c},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); } }, false); tPiso.wrapS = tPiso.wrapT = THREE.RepeatWrapping;
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const uP = { m: { value: tPiso }, r: { value: rt.texture }, res: { value: new THREE.Vector2(1, 1) }, luz: { value: 0 }, ab: { value: 8 }, abB: { value: new THREE.Vector3(.5, .5, .06) } };
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uP, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform sampler2D m,r;uniform vec2 res;uniform float luz,ab;uniform vec3 abB;varying vec3 w;
    float caja(float x,float a,float s){return smoothstep(a+s,a-s,abs(x));}
    void main(){float n=texture2D(m,w.xz*.09).r,n2=texture2D(m,w.zx*.37+.3).r;vec3 v=normalize(cameraPosition-w);float f=.1+.72*pow(1.-max(v.y,0.),2.2);
    vec3 c=vec3(.017,.0185,.0215)*(.4+n*1.1)*(.7+n2*.6);
    // reflejo: nitido donde toca la pared, borroso conforme se aleja, y corrido hacia abajo como en concreto pulido
    vec2 u=gl_FragCoord.xy/res;u.x+=(n2-.5)*.006;float d=max(0.,w.z+22.),b=clamp(.4+d*.3+(n-.5)*3.,0.,5.);vec3 k=vec3(0.);float q=0.;for(int i=0;i<7;i++){float t=float(i)/6.-.5,p=1.-abs(t)*1.3;k+=textureLod(r,u+vec2(0.,t*(.004+d*.0042)),b).rgb*p;q+=p;}k/=q;
    float man=smoothstep(.2,.75,n*.6+n2*.45);c+=min(k,vec3(3.))*f*mix(.35,1.05,man);
    if(w.z>0.){float s=.25+w.z*.22;c+=vec3(1.,.36,.07)*luz*caja(w.x,ab,s+.2)*exp(-w.z*mix(1.5,.22,luz))*(.2+.6*n);}
    if(d>0.)for(int i=0;i<2;i++){float x=w.x-(float(i)-1.)*7.;vec3 g=i==0?vec3(.62,.78,.95):vec3(1.,.5,.2);float a=i==0?abB.x:abB.y;c+=g*a*caja(x,2.7,.2+d*.32)*exp(-d*.4/(a+.12))*(.05+.13*n);}
    gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); piso.position.y = .001; S.add(piso);

  // resplandor de adentro
  const tGrad = lienzo(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const rendija = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), suma(tGrad, '#ff7a22', .9)); mundo.add(rendija);

  // ---------- el box en obra: soldadura y chispas que salen por debajo de la cortina ----------
  const NC = ligera ? 120 : 190, chP = new Float32Array(NC * 3), chV = new Float32Array(NC * 3), chH = new Float32Array(NC), ch = Array.from({ length: NC }, () => ({ k: 0 }));
  const gCh = new THREE.InstancedBufferGeometry(); gCh.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 0, 1, 0, 1, 1, 0, 1, -1, 0]), 3)); gCh.setIndex([0, 2, 1, 0, 3, 2]); [['p', chP, 3], ['v', chV, 3], ['h', chH, 1]].forEach(([n, a, k]) => { const b = new THREE.InstancedBufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); gCh.setAttribute(n, b); }); gCh.instanceCount = NC;
  const chispas = new THREE.Mesh(gCh, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { as: { value: 1 }, g: { value: .004 } },
    vertexShader: 'attribute vec3 p,v;attribute float h;uniform float as,g;varying float k;varying vec2 u;void main(){vec4 a=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.),b=projectionMatrix*viewMatrix*modelMatrix*vec4(p-v*.055,1.);vec2 d=(b.xy/b.w-a.xy/a.w)*vec2(as,1.);float l=length(d);d=l>1e-4?d/l:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);vec4 q=mix(a,b,position.x);q.xy+=(n*position.y+d*(position.x*2.-1.)*.6)*g*(1.-.55*position.x)*vec2(1./as,1.)*q.w*step(.001,h);k=h;u=position.xy;gl_Position=h>0.?q:vec4(9.,9.,9.,1.);}',
    fragmentShader: 'varying float k;varying vec2 u;void main(){float f=1.-abs(u.y);f*=1.-u.x*.9;vec3 c=mix(vec3(1.,.16,.02),mix(vec3(1.,.55,.14),vec3(1.,.93,.75),smoothstep(.55,1.,k)),smoothstep(0.,.5,k));gl_FragColor=vec4(c*f*smoothstep(0.,.18,k)*2.2,1.);\n#include <colorspace_fragment>\n}' })); chispas.frustumCulled = false; chispas.position.set(X[2], 0, MURO); chispas.renderOrder = 6; mundo.add(chispas);
  const arco = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.5), suma(tHalo, '#bcd8ff', 0)); arco.renderOrder = 5; mundo.add(arco); const arcoP = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5).rotateX(-Math.PI / 2), suma(tHalo, '#8fb6ff', 0)); arcoP.position.y = .02; arcoP.renderOrder = 5; S.add(arcoP);
  let sol = 0, solT = .4, solOn = false, solX = 0, solM = 0, debe = 0;
  const suelda = (dt, t, hay) => {
    solT -= dt; if (solT <= 0) { solOn = !solOn; solT = solOn ? 2.4 + az() * 2.8 : .5 + az() * .9; if (solOn) solM = (az() - .5) * 3.4; } solX += (solM - solX) * (1 - Math.exp(-3 * dt));
    // el brillo respira, no parpadea: comodo para quien es sensible a los destellos
    const v = solOn && hay ? .78 + .13 * Math.sin(t * 9.1) + .09 * Math.sin(t * 14.7 + 1.3) : 0; sol += (v - sol) * (1 - Math.exp(-(v > sol ? 14 : 7) * dt)); debe = hay && solOn ? Math.min(9, debe + dt * (ligera ? 105 : 170)) : 0; const hueco = ab[2] * AL - .1;
    for (let i = 0; i < NC; i++) { const c = ch[i], j = i * 3; if (c.k <= 0) { if (debe < 1) { chH[i] = 0; continue; } debe--; const an = (az() - .5) * 2.3, f = 2 + az() * az() * 7.5; c.k = c.t = .6 + az() * 1.1; c.f = 0; c.x = solX + (az() - .5) * .2; c.y = .1 + az() * .15; c.z = -.7; c.vx = Math.sin(an) * f; c.vz = Math.cos(an) * f; c.vy = .4 + az() * 2.6; }
      c.k -= dt; c.vy -= 7.5 * dt; const fr = Math.exp(-.9 * dt); c.vx *= fr; c.vz *= fr; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      if (c.y < .025) { c.y = .025; c.vy = Math.abs(c.vy) * (.28 + az() * .25); c.vx = c.vx * .72 + (az() - .5) * .8; c.vz *= .72; }
      if (c.z < -.02 && c.z > -.5 && c.y > hueco) { c.y = Math.max(.03, hueco); c.vy = -Math.abs(c.vy) * .2; } if (c.z > .05 && !c.f) { c.f = 1; if (az() < .6) c.vy = 1.4 + az() * 3.6; } if (c.z < .1 && Math.abs(c.x) > AB / 2 - .1) { c.x = Math.sign(c.x) * (AB / 2 - .1); c.vx *= -.4; }
      chP[j] = c.x; chP[j + 1] = c.y; chP[j + 2] = c.z; chV[j] = c.vx; chV[j + 1] = c.vy; chV[j + 2] = c.vz; chH[i] = Math.max(0, c.k / c.t); }
    ['p', 'v', 'h'].forEach((n) => { gCh.attributes[n].needsUpdate = true; });
  };

  // ---------- luces ----------
  const farol = new THREE.SpotLight('#eaf2ff', 0, 40, .62, .9, 1.6); farol.position.set(-7, 9, 9); S.add(farol, farol.target); const ras = new THREE.SpotLight('#ff8a40', 0, 30, .7, 1, 1.7); ras.position.set(9, 1.2, 4.5); ras.target.position.set(-2, 5, 0); S.add(ras, ras.target); const hemi = new THREE.HemisphereLight('#9fb0c4', '#1a1410', .35); S.add(hemi); const dirB = new THREE.DirectionalLight('#e6efff', 0); dirB.position.set(-3, 9, -8); dirB.target.position.set(0, 0, MURO); S.add(dirB, dirB.target);

  // ---------- medidas ----------
  let W = 1, H = 1, asp = 1, movil = false, zA = 15, zB = -4, AWC = 16;
  const TAN = Math.tan(17.5 * Math.PI / 180);
  const medir = () => { W = caja.clientWidth; H = caja.clientHeight; asp = W / H; movil = W < 761 && asp < 1.15; raiz.classList.toggle('movil', movil); R.setSize(W, H, false); C.aspect = asp; { const x = W * R.getPixelRatio(), y = H * R.getPixelRatio(); uP.res.value.set(x, y); rt.setSize(Math.round(x * .5), Math.round(y * .5)); } zA = 9.7 / 2 / TAN; const vw = 9.7 * asp; AWC = Math.max(3.6, vw - (movil ? .42 : 1.5)); gran.mide(AWC); pilares.forEach((g) => { g.position.x = g.s * (AWC / 2 + .12); }); uP.ab.value = AWC / 2;
    const an = movil ? AWC * .88 : Math.min(AWC * .7, 12), e = an / 632; placaLogo.scale.setScalar(e); placaLogo.position.set(-12 * e, movil ? 5.35 : 5.0, .07); raya.scale.x = 136; uY.value.set(placaLogo.position.y, e);
    const altoV = movil ? Math.max(6.9 / asp, 13.4) : Math.max(21.6 / asp, 11.6); zB = MURO + altoV / 2 / TAN; raiz.style.setProperty('--ancho-box', (6.6 / (altoV * asp) * 100).toFixed(2) + 'vw'); };
  addEventListener('resize', medir); medir();

  // ---------- estado ----------
  const yaVio = lee('sessionStorage', 'paddok-cortina') === '1';
  let a = 0, va = 0, modo = 'cerrada', meta = 0, e = 0, ve = 0, foco = movil ? 1 : -1, hx = 0, vhx = 0, entra = -1, te = 0, luzL = 0, t0 = performance.now(), listo = 0, mx = 0, my = 0, tx = 0, ty = 0, tocado = false; const ab = [.62, .62, 0], vab = [0, 0, 0];
  const FINAL = 1.02;
  const abre = () => { if (modo === 'abierta' || modo === 'motor') return; tocado = true; if (quieto) { a = FINAL; modo = 'abierta'; e = 1; llega(); return; } modo = 'motor'; };
  const llega = () => { modo = 'abierta'; guarda('paddok-cortina', '1'); raiz.classList.add('abierta'); };
  if (yaVio || quieto || location.hash === '#boxes') { a = FINAL; e = 1; luzL = 1; llega(); }
  boton.addEventListener('click', abre);
  const bajala = () => { if (quieto || modo === 'baja') return; if (movil && foco < 0) elige(1); modo = 'baja'; raiz.classList.remove('abierta'); try { sessionStorage.removeItem('paddok-cortina'); } catch (x) {} }; document.getElementById('bajar').addEventListener('click', bajala);
  alPedirMovimiento = () => { a = 0; va = 0; e = 0; luzL = 0; t0 = performance.now(); tocado = false; modo = 'cerrada'; raiz.classList.remove('abierta'); };
  const elige = (i) => { foco = i; nav.forEach((n, k) => n.classList.toggle('foco', k === i)); }; elige(foco);
  const va_a = (i, url) => { if (entra >= 0) return; if (i === 2) { elige(2); vab[2] = 1.6; return; } if (quieto) { location.href = url; return; } entra = i; te = 0; elige(i); velo.style.background = i === 1 ? '#0d0b0b' : '#0b0c0e'; raiz.classList.add('entrando'); setTimeout(() => { location.href = url; }, 1230); };
  nav.forEach((n, i) => { n.addEventListener('click', (x) => { if (x.metaKey || x.ctrlKey || x.shiftKey || x.button) return; x.preventDefault(); va_a(i, n.href); }); n.addEventListener('pointerenter', (x) => { if (x.pointerType === 'mouse') elige(i); }); n.addEventListener('focus', () => elige(i)); });
  addEventListener('pageshow', (x) => { if (x.persisted) { entra = -1; te = 0; velo.style.opacity = 0; raiz.classList.remove('entrando'); } });

  // jalar la cortina, o pasar de box con el dedo
  let ded = null; const rayo = new THREE.Raycaster(), punto = new THREE.Vector2(), plano = new THREE.Plane(V(0, 0, 1), -MURO), pega = V();
  const cual = (x, y) => { punto.set(x / W * 2 - 1, 1 - y / H * 2); rayo.setFromCamera(punto, C); if (!rayo.ray.intersectPlane(plano, pega) || pega.y > AL + 1.6 || pega.y < -.5) return -1; const i = Math.round(pega.x / SEP) + 1; return i >= 0 && i < 3 && Math.abs(pega.x - X[i]) < AB / 2 + .3 ? i : -1; };
  caja.addEventListener('pointerdown', (x) => { if (entra >= 0) return; ded = { id: x.pointerId, x: x.clientX, y: x.clientY, a, hx, m: 0, u: [[x.timeStamp, x.clientX, x.clientY]] }; try { caja.setPointerCapture(x.pointerId); } catch (y) {} if (modo === 'cerrada' || modo === 'cae') { modo = 'mano'; meta = a; tocado = true; } raiz.classList.add('jala'); });
  addEventListener('pointermove', (x) => { tx = x.clientX / W * 2 - 1; ty = x.clientY / H * 2 - 1; if (!ded) { if (modo === 'abierta' && x.pointerType === 'mouse' && x.target.closest && x.target.closest('#escena')) { const i = cual(x.clientX, x.clientY); if (i >= 0 && i !== foco) elige(i); caja.style.cursor = i >= 0 && i < 2 ? 'pointer' : ''; } return; } if (x.pointerId !== ded.id) return; const dx = x.clientX - ded.x, dy = x.clientY - ded.y; ded.m = Math.max(ded.m, Math.hypot(dx, dy)); ded.u.push([x.timeStamp, x.clientX, x.clientY]); if (ded.u.length > 6) ded.u.shift(); if (modo === 'mano') { const d = ded.a - dy / (H * .86); meta = d < 0 ? d * .18 : d; } });
  const suelta = (x) => { if (!ded || x.pointerId !== ded.id) return; const u = ded.u[0], dt = Math.max(16, x.timeStamp - u[0]), vy = -(x.clientY - u[2]) / dt, vx = (x.clientX - u[1]) / dt, dx = x.clientX - ded.x, toque = ded.m < 9, y0 = ded.y; ded = null; raiz.classList.remove('jala'); if (modo === 'mano') { modo = toque || a > .2 || vy > .35 ? 'motor' : 'cae'; if (modo === 'motor') va = Math.max(va, .25); return; } if (modo !== 'abierta') return; if (!toque && x.type === 'pointerup' && x.pointerType !== 'mouse' && x.clientY - y0 > H * .22 && x.clientY - y0 > Math.abs(dx) * 1.6) { bajala(); return; } if (toque) { const i = cual(x.clientX, x.clientY); if (i < 0) return; if (movil && i !== foco) elige(i); else va_a(i, nav[i].href); } else if (movil) { const j = tope((foco < 0 ? 0 : foco) + (dx + vx * 180 < -W * .22 ? 1 : dx + vx * 180 > W * .22 ? -1 : 0), 0, 2); elige(j); } };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  addEventListener('wheel', (x) => { if (modo === 'cerrada' && x.deltaY > 4) abre(); }, { passive: true }); addEventListener('keydown', (x) => { if (modo === 'cerrada' && /^(ArrowUp|ArrowDown|PageDown| )$/.test(x.key) && document.activeElement === document.body) abre(); });

  // ---------- cuadro ----------
  const P1 = V(), T1 = V(), PA = V(), TA = V(); let golpe = 0, luz7 = 0;
  function paso(dt, t) {
    const seg = (performance.now() - t0) / 1000; if (modo === 'cerrada' && !tocado && !quieto && listo && seg > 5.2 && !document.hidden) abre();
    if (modo === 'mano') { const w = 13; va += (w * w * (meta - a) - 2 * w * va) * dt; a += va * dt; if (a > .97) modo = 'motor'; }
    else if (modo === 'cae') { va -= 3.4 * dt; a += va * dt; if (a < 0) { a = 0; if (va < -.25) { golpe = Math.min(1, -va); va *= -.24; } else { va = 0; modo = 'cerrada'; tocado = false; t0 = performance.now(); } } }
    else if (modo === 'motor') { const lim = mezcla(.42, 1.05, suave(0, .4, a)) * (1 - .72 * suave(.86, 1, a)); va += (lim - va) * (1 - Math.exp(-5 * dt)); a += va * dt; if (a > .8) llega(), modo = 'motor'; if (a >= FINAL) { a = FINAL; golpe = .5; modo = 'abierta'; va = 0; } }
    else if (modo === 'baja') { va += (-1.0 - va) * (1 - Math.exp(-3 * dt)); a += va * dt; if (a <= 0) { a = 0; golpe = .8; va = 0; modo = 'cerrada'; tocado = true; } }
    golpe *= Math.exp(-7 * dt); const te_ = a > .42 && modo !== 'baja' ? 1 : modo === 'baja' ? tope((a - .75) * 4, 0, 1) : tope((a - .2) * .15, 0, .1), we = 2.5; if (!quieto) { ve += (we * we * (te_ - e) - 2 * we * ve) * dt; e += ve * dt; } else e = te_;
    const ob = movil ? (foco < 0 ? 0 : X[foco]) : foco < 0 ? 0 : X[foco] * .05, arr = movil && ded && modo === 'abierta' ? -(ded.u[ded.u.length - 1][1] - ded.x) / W * 7.4 : 0; { const w = arr ? 22 : 8; vhx += (w * w * (tope(ob + arr, -8.4, 8.4) - hx) - 2 * w * vhx) * dt; hx += vhx * dt; } if (quieto) hx = ob;
    [.62, .62, .12].forEach((b, i) => { const m = entra === i ? 1.05 : foco === i ? (i === 2 ? .2 : .9) : b, w = entra === i ? 8 : 6.5; vab[i] += (w * w * (m * suave(.25, .8, e) + (1 - suave(.25, .8, e)) * .01 - ab[i]) - 2 * w * (i === 2 ? .45 : .8) * vab[i]) * dt; ab[i] = Math.max(0, ab[i] + vab[i] * dt); if (quieto) ab[i] = m; });
    luzL += (Math.min(1, a * 1.7) - luzL) * (1 - Math.exp(-6 * dt)); mx += (tx - mx) * (1 - Math.exp(-5 * dt)); my += (ty - my) * (1 - Math.exp(-5 * dt)); if (entra >= 0) te = Math.min(1, te + dt / 1.25);
    const verObra = e > .3 && !quieto && (!movil || Math.abs(hx - X[2]) < 6.5); chispas.visible = verObra; if (verObra) suelda(dt, t, true); else sol = 0;
  }
  function pintar(t, nace) {
    const y = a * ALTO; gran.position.y = y; gran.visible = pilares[0].visible = pilares[1].visible = dintel.visible = C.position.z > -.3; if (Math.abs(va) > .001 || golpe > .004 || gran.s) { gran.mueve(va + golpe * Math.sin(t * 60), t); gran.s = Math.abs(va) > .001 || golpe > .004; }
    cort.forEach((g, i) => { g.position.y = ab[i] * AL; if (Math.abs(vab[i]) > .01 || g.s) { g.mueve(vab[i] * .7, t); g.s = Math.abs(vab[i]) > .01; } });
    // arranque: primero la raya naranja, luego el farol barre el logo
    const n1 = nace < .06 ? 0 : nace < .1 ? .8 : nace < .15 ? .1 : suave(.15, .24, nace), n2 = suave(.2, .75, nace); mRaya.color.setRGB(1, .2, .012).multiplyScalar(.04 + n1 * .96); haloR.material.opacity = .5 * n1; const cer = 1 - suave(.3, .9, e);
    farol.intensity = 520 * n2 * cer; farol.position.set(mezcla(-15, -5, n2) + mx * 6, 9.5 - my * 2.5, 10); farol.target.position.set(mezcla(-9, 0, n2) + mx * AWC * .34, 4.7 - my * 2.2, 0); ras.intensity = 170 * n2 * cer * (movil ? .8 : 1); S.environmentIntensity = mezcla(.06, .62, n2) * mezcla(1, .8, e); S.environmentRotation.set(my * .22, mx * .3, 0); mCC.emissiveIntensity = .35 * n1; mLetra.emissiveIntensity = .32 * n2; hemi.intensity = .35 * n2; dirB.intensity = 1.5 * suave(.15, .9, e);
    prende(a); uP.luz.value = luzL * (1 - .55 * suave(.5, 1, e)) + .05 * n1; uP.abB.value.set(ab[0], ab[1], Math.max(.05, ab[2] * 1.2)); rendija.visible = C.position.z > .2; { const al = Math.min(3.4, .1 + y * .5 + .16 * n1); rendija.scale.set(AWC, al, 1); rendija.position.set(0, y + al / 2 - .12, .34); rendija.material.opacity = (.12 + .5 * luzL) * n2 * (1 - suave(.35, .8, a)); }
    uM.fo.value.set(foco < 0 || foco === 0 ? 1 : .42, foco < 0 || foco === 1 ? 1 : .42, foco === 2 ? 1 : foco < 0 ? .85 : .42); luz7 += ((entra === 0 ? 1.6 : foco === 0 ? 1 : .0) - luz7) * .09; cajas[0].o.material.uniforms.ex.value = luz7; [0, 1].forEach((i) => { const l = foco < 0 || foco === i ? 1 : .72, u = cajas[i].c.material.uniforms.luz; u.value += (l - u.value) * .08; cajas[i].o.material.uniforms.luz.value = u.value; }); pronto.position.y = 2.55 + ab[2] * AL - .27; pronto.material.opacity = suave(.4, .9, e);
    obra.material.uniforms.s.value = sol; obra.material.uniforms.x.value = solX; { const x = X[2] + solX, y = ab[2] * AL; arco.position.set(x, Math.max(.12, y * .5), MURO + .06); arco.scale.y = .35 + y * .5; arco.material.opacity = sol * .34; arcoP.position.set(x, .02, MURO + 1.1); arcoP.material.opacity = sol * .2; }
    { const u = chispas.material.uniforms; u.as.value = asp; u.g.value = Math.max(movil ? .0034 : .0036, 2.6 / (H * dpr)); }
    // camara
    const cx = quieto ? 0 : mx, cy = quieto ? 0 : my; PA.set(cx * .35, 4.35 - cy * .2, zA - y * .03); TA.set(0, 4.62, 0); P1.set(hx + cx * .5, 3.5 - cy * .25, zB); T1.set(hx, 3.5, MURO); const k = e * e * (3 - 2 * e); PA.lerp(P1, k); TA.lerp(T1, Math.min(1, k * 1.6)); PA.y -= Math.sin(k * Math.PI) * .9;
    if (entra >= 0) { const q = te * te * te * (te * (6 * te - 15) + 10), o = X[entra]; T1.set(o + (entra ? .05 : -.3), entra ? 1.75 : 1.35, MURO - 3.4); P1.set(o + (entra ? .05 : -.5), entra ? 2.0 : 1.7, MURO + (entra ? .1 : 1.2)); TA.lerp(T1, Math.min(1, q * 1.5)); PA.lerp(P1, q); velo.style.opacity = suave(.6, .92, te); }
    PA.y += golpe * .05 * Math.sin(t * 70); C.position.copy(PA); C.lookAt(TA); const dv = (movil ? .078 : -.035) * k * (entra >= 0 ? 1 - te : 1); C.setViewOffset(W, H, 0, dv * H, W, H); C.updateMatrixWorld();
    // reflejo: el mismo mundo de cabeza, y encima el piso a medio transparentar
piso.visible = false; mundo.scale.y = -1; const op = [farol, ras, dirB]; op.forEach((l) => { l.position.y *= -1; l.target.position.y *= -1; }); R.setClearColor('#07080a', 1); R.setRenderTarget(rt); R.clear(); R.render(S, C); R.setRenderTarget(null); mundo.scale.y = 1; op.forEach((l) => { l.position.y *= -1; l.target.position.y *= -1; }); piso.visible = true; R.clear(); R.render(S, C);
  }
  let ant = performance.now(), suma_ = 0, cu = 0, nivel = 0, antes = 0, medidor = null; if (location.hash.includes('medir')) { medidor = document.createElement('div'); medidor.style.cssText = 'position:fixed;z-index:9;left:12px;top:84px;padding:8px 12px;border-radius:8px;background:#000c;color:#fff;font-size:15px'; document.body.appendChild(medidor); }
  const pon = (x) => { dpr = x; R.setPixelRatio(x); medir(); };
  function cuadro(ah) { const real = ah - ant, dt = Math.min(.04, Math.max(.001, real / 1000)); ant = ah; if (!document.hidden) { paso(dt / 2, ah / 1000); paso(dt / 2, ah / 1000); pintar(ah / 1000, quieto || yaVio ? 1 : (ah - t0) / 2600); }
    if (real > 0 && real < 200) { suma_ += real; if (++cu === 80) { const med = suma_ / 80; if (medidor) medidor.textContent = Math.round(1000 / med) + ' cuadros por segundo, nitidez ' + dpr.toFixed(2); if (ligera) { if (med > 21 && nivel < 3 && dpr > .6) { nivel++; pon(Math.max(.6, dpr * .84)); } } else if (nivel === 0 && med > 21 && dpr > 1.25) { antes = med; nivel = 1; pon(Math.max(1.25, dpr * .72)); } else if (nivel === 1) { nivel = 2; if (med > antes * .88) pon(Math.min(devicePixelRatio || 1, 2)); } cu = 0; suma_ = 0; } }
    requestAnimationFrame(cuadro); }
  // calentar todo antes de mostrar
  const e0 = e, a0 = a; e = 1; a = 1; pintar(0, 1); e = .5; a = .5; pintar(0, 1); e = e0; a = a0; pintar(0, yaVio || quieto ? 1 : 0); await new Promise((r) => setTimeout(r, 60)); raiz.classList.add('lista'); listo = 1; t0 = ant = performance.now();
  if (window.PRUEBA) { window.PINTA = (o) => { a = o.a ?? a; e = o.e ?? e; foco = o.foco ?? foco; hx = movil ? X[Math.max(0, foco)] : 0; luzL = Math.min(1, a * 1.7); [0, 1, 2].forEach((i) => { ab[i] = o.ab ? o.ab[i] : foco === i ? (i === 2 ? .2 : .9) : [.62, .62, .12][i]; cort[i].s = true; }); gran.s = true; va = o.va || 0; mx = o.mx || 0; my = 0; entra = o.entra ?? -1; te = o.te || 0; golpe = 0; raiz.classList.toggle('abierta', a > .8); raiz.classList.toggle('entrando', entra >= 0); velo.style.opacity = 0; velo.style.background = entra === 1 ? '#0d0b0b' : '#0b0c0e'; elige(foco); chispas.visible = true; for (let i = 0; i < (o.sol || 0) * 60; i++) { solOn = true; solT = 9; suelda(1 / 60, i / 60, true); } pintar(1.2, o.nace ?? 1); pintar(1.2, o.nace ?? 1); }; } else requestAnimationFrame(cuadro);
}

