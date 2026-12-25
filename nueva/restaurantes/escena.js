// Paddok Restaurante: una sola toma, de la placa de la mesa 7 a todo el salon.
// Unidades: 1 = 10 cm. La escena completa depende de un numero, p (0 a 5), que sale de cuanto se ha deslizado.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// equipo con las animaciones apagadas: arranca tranquilo y se ofrece un boton para verla con movimiento
let quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, mover = null;
try { if (localStorage.getItem('paddok-mov') === '1') quieto = false; } catch (e) {}
document.documentElement.classList.toggle('quieto', quieto);
document.getElementById('mover').addEventListener('click', () => { quieto = false; document.documentElement.classList.remove('quieto'); try { localStorage.setItem('paddok-mov', '1'); } catch (e) {} if (mover) mover(); });
const caja = document.getElementById('escena'), main = document.querySelector('main');
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
const mezcla = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

iniciar().catch((e) => { window.MAL = String(e && e.stack || e); caja.style.background = '#0d0b0b url(assets/foto.webp) center / cover no-repeat'; console.warn('Sin 3D', e); });

async function iniciar() {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  // graficas integradas de computadora: materiales baratos y menos pixeles (las letras son HTML, no pierden nitidez)
  const gl = R.getContext(), inf = gl.getExtension('WEBGL_debug_renderer_info'), ligera = innerWidth > 760 && /intel|uhd|iris|vega|radeon\(tm\) graphics|swiftshader|basic render/i.test(inf ? gl.getParameter(inf.UNMASKED_RENDERER_WEBGL) : '');
  const tope = () => { const d = Math.min(devicePixelRatio || 1, 2); return ligera ? Math.min(d, Math.max(.6, Math.sqrt(1.15e6 / (innerWidth * innerHeight)))) : d; };
  const barato = (o) => { if (!ligera) return new THREE.MeshStandardMaterial(o); const { roughness, metalness, ...x } = o; return new THREE.MeshLambertMaterial(x); };
  let dpr = tope(); R.setPixelRatio(dpr);
  caja.appendChild(R.domElement);
  const S = new THREE.Scene(); S.background = new THREE.Color('#0b0908'); S.fog = new THREE.Fog('#0b0908', 30, 120);
  const C = new THREE.PerspectiveCamera(32, 1, .1, 400);

  // ---------- Archivos ----------
  const cargaT = new THREE.TextureLoader();
  const tex = async (u, rep) => { const t = await cargaT.loadAsync('assets/' + u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const [cem, cemN] = await Promise.all([tex('cem.webp', true), tex('cem-n.webp', true)]); cemN.colorSpace = THREE.NoColorSpace; [cem, cemN].forEach((t) => { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; });
  const [bin, madera, p1, p2, p3, glb] = await Promise.all([fetch('assets/piezas.bin').then((r) => r.arrayBuffer()), tex('madera.webp', true), tex('pantalla-1.webp'), tex('pantalla-2.webp'), tex('pantalla-3.webp'), new GLTFLoader().loadAsync('assets/mesa.glb')]);
  const piezas = {}; { // posiciones int16, normales int8, indices uint16
    const n = new DataView(bin).getUint32(0, true), ind = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))), base = 4 + n;
    for (const k in ind) { let [o, v, i, cen] = ind[k]; o += base; const g = new THREE.BufferGeometry(), a4 = (x) => x + (4 - x % 4) % 4;
      const pos = new Int16Array(bin, o, v * 3), f = new Float32Array(v * 3); for (let j = 0; j < f.length; j++) f[j] = pos[j] / 20000;
      g.setAttribute('position', new THREE.BufferAttribute(f, 3)); o = a4(o + v * 6);
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, o, v * 4), 4, true)); o += v * 4;
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, o, i), 1)); piezas[k] = g;
      if (cen) { // cada letra sabe su centro y su propio azar, para poder volar suelta
        const id = new Uint8Array(bin, a4(o + i * 2), v), aC = new Float32Array(v * 3), aR = new Float32Array(v * 4), z = (n) => { const x = Math.sin(n * 127.1 + k.length * 311.7) * 43758.5453; return x - Math.floor(x); };
        for (let j = 0; j < v; j++) { const n = id[j]; aC.set(cen[n], j * 3); aR.set([z(n + 1), z(n + 40), z(n + 90), z(n + 150)], j * 4); }
        g.setAttribute('aC', new THREE.BufferAttribute(aC, 3)); g.setAttribute('aR', new THREE.BufferAttribute(aR, 4)); } }
  }

 
  // ---------- Reflejos: un cuarto oscuro con dos ventanas de luz calida ----------
  { const e = new THREE.Scene(), pl = (w, h, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new THREE.Color('#0b0a0a'); pl(5, 3, '#fff0e2', 7, -5, 6, 4); pl(1.6, 7, '#ff2a10', 26, 6.5, 2, -2.2); pl(12, 1.6, '#ff2410', 13, 0, 1.2, -7); pl(1.2, 6, '#f2f4f7', 9, -7, 2, -2.4);
    const g = new THREE.PMREMGenerator(R); S.environment = g.fromScene(e, .04).texture; S.environmentIntensity = .55; g.dispose(); }

  // ---------- Texturas dibujadas ----------
  const lienzo = (n, f, m) => { const c = document.createElement('canvas'); c.width = n; c.height = m || n; f(c.getContext('2d'), n, m || n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const radial = (pasos) => lienzo(256, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); pasos.forEach((p) => g.addColorStop(p[0], 'rgba(255,255,255,' + p[1] + ')')); x.fillStyle = g; x.fillRect(0, 0, n, n); });
  const halo = radial([[0, 1], [.12, .55], [.35, .16], [.7, .03], [1, 0]]), charco = radial([[0, .85], [.3, .5], [.62, .14], [1, 0]]);
  const bola = radial([[0, .8], [.78, .92], [.9, 1], [.97, .25], [1, 0]]);
  const aro = radial([[0, 0], [.72, 0], [.88, .35], [.95, 1], [.985, .3], [1, 0]]);
  const cubierta = lienzo(512, (x, n) => { x.drawImage(madera.image, 0, 0, n, n); const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * .72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,.93)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });

 
  // ---------- Mundo naranja: un ciclorama que se borra (o regresa) en circulo desde la placa ----------
  const U = { uC: { value: new THREE.Vector2() }, uR: { value: 0 }, uM: { value: 1 }, uE: { value: 40 }, uK: { value: 0 }, uT: { value: 0 }, uD: { value: 0 } };
  const corte = 'uniform vec2 uC;uniform float uR,uM,uE;float dentro(){return (length(gl_FragCoord.xy-uC)-uR)*uM;}\n';
  const O = (o, n) => { o.renderOrder = n; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.transparent = true; }); return o; }; // todo lo de enfrente se dibuja despues del ciclorama
  const ciclo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, blending: THREE.NoBlending, uniforms: Object.assign({ res: { value: new THREE.Vector2(1, 1) }, cO: { value: new THREE.Vector2() } }, U), vertexShader: 'void main(){gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader: corte + 'uniform vec2 res,cO;void main(){float d=dentro();if(d<0.)discard;float b=exp(-d/uE)*step(.5,uR);gl_FragColor=vec4(mix(vec3(1.,.13,.05),vec3(1.,.82,.7),b*b)*b,b);}' }));
  ciclo.frustumCulled = false; ciclo.renderOrder = 10; ciclo.onBeforeRender = () => { R.state.buffers.depth.setMask(true); R.clearDepth(); }; S.add(ciclo);
  const recorta = (m) => { m.onBeforeCompile = (h) => { Object.assign(h.uniforms, U); h.fragmentShader = corte + h.fragmentShader.replace('void main() {', 'void main() { if(dentro()<0.)discard;'); }; return m; };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), recorta(new THREE.ShadowMaterial({ color: '#5a0e00', opacity: .5 }))); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; suelo.renderOrder = 11;
  const barraC = new THREE.Mesh(new RoundedBoxGeometry(44, 6, 5.4, 3, .035), recorta(new THREE.MeshStandardMaterial({ map: cem, normalMap: cemN, normalScale: new THREE.Vector2(.4, .4), roughness: .9, envMapIntensity: .12, color: '#55524f', transparent: true }))); barraC.position.set(0, -3, -1.25); barraC.receiveShadow = true; barraC.renderOrder = 11; S.add(barraC);
  { const g = barraC.geometry, P = g.attributes.position, Nn = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < P.count; i++) { const f = Math.abs(Nn.getY(i)) > .7; u.setXY(i, P.getX(i) / 7.5 + .31, (f ? -P.getZ(i) : P.getY(i) + .15) / 4.7 + .12); } }
  const rasC = new THREE.PointLight('#ff1c06', 0, 5, 1.7); rasC.position.set(.7, .5, -2.3); S.add(rasC);

  // ---------- Mesa 7 ----------
  const mesa = new THREE.Group(); S.add(mesa);
  const mMad = new THREE.MeshStandardMaterial({ map: madera, ...(innerWidth > 760 ? { bumpMap: madera, bumpScale: 1.2 } : {}), roughness: .5, metalness: 0 });
  const tabla = new THREE.Mesh(new RoundedBoxGeometry(9, .36, 9, 4, .1), mMad); tabla.position.y = -.18; tabla.receiveShadow = true; mesa.add(tabla);
  { const p = tabla.geometry.attributes.position, u = tabla.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 9 + .5, p.getZ(i) / 9 + .5); }

  // ---------- Servilletero: las piezas que se imprimen ----------
  const pieza = new THREE.Group(); S.add(pieza);
  const negro = new THREE.MeshStandardMaterial({ color: '#131314', roughness: .46 }), negroP = new THREE.MeshStandardMaterial({ color: '#0c0c0e', roughness: .42 });
  const rojo = new THREE.MeshStandardMaterial({ color: '#c8130f', roughness: .38, emissive: '#ff2a12', emissiveIntensity: 0 }), blanco = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: .42, emissive: '#fff1df', emissiveIntensity: .04 });
  [['cuerpo', negro], ['placa', negroP], ['rojo', rojo], ['blanco', blanco]].forEach(([k, m]) => { const o = new THREE.Mesh(piezas[k], m); o.castShadow = k === 'cuerpo' || k === 'placa'; o.receiveShadow = true; pieza.add(o); });
  const [, oPlaca] = pieza.children;
  // el cuerpo es una pieza impresa: se le ven las capas
  const capas = (m, paso, eje) => { m.onBeforeCompile = (h) => { h.vertexShader = 'varying vec3 vL;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;'); h.fragmentShader = 'varying vec3 vL;\n' + h.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float q=' + eje + '/' + paso + ';float w=fwidth(q);float o=1.-smoothstep(.18,.6,w);normal=normalize(normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*cos(q*6.2832)*.16*o);}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor+=(fract(sin(dot(floor(vL.xy*260.),vec2(12.9,78.2)))*43758.5)-.5)*.1;'); }; };
  capas(negro, '.0125', 'vL.y');
  // las letras vuelan sueltas: uK = 1 regadas, 0 en su lugar
  [rojo, blanco].forEach((m) => { m.side = 2; m.onBeforeCompile = (h) => { h.uniforms.uK = U.uK; h.uniforms.uT = U.uT; h.vertexShader = 'attribute vec3 aC;attribute vec4 aR;uniform float uK,uT;\nvec3 gira(vec3 v,vec3 e,float a){return v*cos(a)+cross(e,v)*sin(a)+e*dot(e,v)*(1.-cos(a));}\nfloat kk(){float x=clamp(uK*1.55-aR.w*.55,0.,1.);return x*x*(3.-2.*x);}\nvec3 ej(){return normalize(aR.xyz-.5+.001);}\n' + h.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=gira(objectNormal,ej(),kk()*7.);').replace('#include <begin_vertex>', 'float k_=kk();vec3 transformed=aC+gira(position-aC,ej(),k_*7.)*(1.+k_*.5)+k_*vec3((aR.x-.5)*3.6+aC.x*2.,(aR.y-.12)*1.9+sin(uT*1.1+aR.z*9.)*.05,(aR.z-.25)*2.2);'); }; });
  const tPapel = lienzo(512, (x, n) => { x.fillStyle = '#ece4d8'; x.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { x.fillStyle = 'rgba(120,95,70,' + Math.random() * .07 + ')'; x.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 5, 1); } x.lineCap = 'round'; [22, 34].forEach((m, k) => { x.setLineDash(k ? [1, 9] : [7, 7]); x.lineWidth = k ? 5 : 2.5; x.strokeStyle = 'rgba(140,115,88,.34)'; x.strokeRect(m, m, n - 2 * m, n - 2 * m); }); x.setLineDash([]); x.strokeStyle = 'rgba(120,95,70,.16)'; x.lineWidth = 2; x.beginPath(); x.moveTo(n / 2, 0); x.lineTo(n / 2, n); x.stroke(); });
  const papel = new THREE.MeshStandardMaterial({ map: tPapel, roughness: .96 });
  papel.onBeforeCompile = (h) => { h.uniforms.uD = U.uD; h.uniforms.uT = U.uT; h.vertexShader = 'uniform float uD,uT;\n' + h.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat fz=float(gl_InstanceID)*1.7;float ar=position.y+.625;float dob=(.5+.5*sin(fz*3.1))*uD;float cz=dob*(sin(position.x*2.6+fz+uT*2.4)*.16*ar+.22*ar*ar*sin(fz*2.3+uT*1.7));objectNormal.xy-=vec2(cos(position.x*2.6+fz+uT*2.4)*.42*ar*dob,.44*ar*sin(fz*2.3+uT*1.7)*dob)*sign(objectNormal.z+.001);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=cz;'); };
  let servs; const nS = 17; { const n = nS, m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 1.25, .0165, 10, 10, 1), papel, n), q = new THREE.Object3D();
    const az = (i) => { const a = Math.sin(i * 12.9898) * 43758.5453; return a - Math.floor(a); };
    servs = (k) => { for (let i = 0; i < n; i++) { const r = az(i), r2 = az(i + 31), u = Math.min(1, Math.max(0, k * 1.7 - (i / n) * .7)), e = u * u * (3 - 2 * u); q.position.set((r - .5) * .018 + e * (r - .5) * 3.4, .675 + (r - .5) * .022 + e * (1.1 + r2 * 1.5), .03 - i * .0215 - e * (r2 * 1.6 - .3)); q.rotation.set(e * (r2 - .3) * 4, e * (r - .5) * 5, (r - .5) * .012 + e * (r2 - .5) * 3); q.updateMatrix(); m.setMatrixAt(i, q.matrix); } m.instanceMatrix.needsUpdate = true; }; servs(0); m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true; pieza.add(m); }
  pieza.children.forEach((o) => O(o, 13));
  const PLACA = V(0, .455, .222), NORMAL = V(0, .3746, .9272); // centro y frente de la placa

  // ---------- Celular ----------
  const cel = new THREE.Group(); S.add(cel); const LA = .74, AL = 1.56, GR = .078;
  const forma = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const plano = (w, h, r) => { const g = new THREE.ShapeGeometry(forma(w, h, r), 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
  { const g = new THREE.ExtrudeGeometry(forma(LA - .02, AL - .02, .105), { depth: GR - .02, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -GR / 2 + .01);
    const o = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: '#17171a', roughness: .26, metalness: .3 }), new THREE.MeshStandardMaterial({ color: '#8d8983', roughness: .28, metalness: 1 })]); o.castShadow = true; cel.add(o);
    const isla = new THREE.Mesh(new RoundedBoxGeometry(.3, .32, .03, 5, .014), new THREE.MeshStandardMaterial({ color: '#1f1f23', roughness: .3, metalness: .4 })); isla.position.set(.18, .57, -GR / 2 - .01); cel.add(isla);
    [[.12, .64], [.12, .5], [.245, .57]].forEach(([x, y]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.052, .052, .022, 28), new THREE.MeshStandardMaterial({ color: '#050507', roughness: .08, metalness: .6 })); l.rotation.x = Math.PI / 2; l.position.set(x, y, -GR / 2 - .03); cel.add(l); });
    const vid = new THREE.Mesh(plano(LA - .016, AL - .016, .1), new THREE.MeshStandardMaterial({ color: '#060607', roughness: .12, metalness: .2 })); vid.position.z = GR / 2 + .0008; cel.add(vid); }
  // pantalla: funde entre capturas reales de la app
  const pan = new THREE.ShaderMaterial({ uniforms: { a: { value: p1 }, b: { value: p2 }, c: { value: p3 }, f: { value: 0 }, on: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D a,b,c;uniform float f,on;varying vec2 u;void main(){vec2 v=u;float k=clamp(f,0.,1.);k=k*k*(3.-2.*k);vec3 A=texture2D(a,v+vec2(0.,-k*.18)).rgb,B=texture2D(b,v+vec2(0.,(1.-k)*.18)).rgb;vec3 m=mix(mix(A,B,k),texture2D(c,v).rgb,clamp(f-1.,0.,1.));gl_FragColor=vec4(m*on,1.);\n#include <colorspace_fragment>\n}' });
  const cara = new THREE.Mesh(plano(LA - .046, AL - .046, .085), pan); cara.position.z = GR / 2 + .0016; cel.add(cara);
  cel.children.forEach((o) => O(o, 13.5));

  // ---------- Toque: aros de luz que salen de la placa ----------
  const suma = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const aros = [0, 1, 2].map(() => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), suma(aro, '#ff2c12')); o.rotation.x = -Math.PI / 2; o.position.set(0, .014, .2); o.renderOrder = 12; S.add(o); return o; });
  const arosP = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), suma(aro, '#ff3a1c')); o.position.copy(PLACA).addScaledVector(NORMAL, .03); o.lookAt(o.position.clone().add(NORMAL)); o.material.depthTest = false; o.renderOrder = 13.2; pieza.add(o); return o; });
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ff2a12', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })); brillo.position.copy(PLACA).addScaledVector(NORMAL, .12); brillo.renderOrder = 15; pieza.add(brillo);
  const luzToque = new THREE.PointLight('#ff2a10', 0, 7, 1.8); luzToque.position.copy(PLACA).addScaledVector(NORMAL, .5); if (!ligera) S.add(luzToque);

  // ---------- Salon ----------
  const Sa = new THREE.Group(); S.add(Sa);
  const ME = []; { let n = 1; for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) ME.push({ n: n++, x: (c - 2) * 19 + (f % 2 ? 0 : -6), z: (f - 1) * 19 }); }
  const N = ME.length, otras = ME.filter((m) => m.n !== 7), i7 = ME.findIndex((m) => m.n === 7), q = new THREE.Object3D();
  const cemP = cem.clone(); cemP.repeat.set(7, 11); cemP.needsUpdate = true; const piso = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: cemP, color: '#8d8683' })); piso.rotation.x = -Math.PI / 2; piso.position.y = -7.4; Sa.add(piso);
  [[0, -50, 0], [66, 0, -Math.PI / 2]].forEach(([x, z, r], j) => { const g = new THREE.PlaneGeometry(190, 62, 76, 26), P = g.attributes.position, u = g.attributes.uv, K = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i) + 31, d = (X - (j ? -20 : 14)) / 34, a = Math.exp(-d * d) * Math.exp(-Y / 12) * 1.05; K.set([a + .02, a * .035 + a * a * .02 + .013, a * .008 + .013], i * 3); u.setXY(i, X / 46, Y / 29); } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: cem, fog: false, vertexColors: true })); o.position.set(x, 23.4, z); o.rotation.y = r; Sa.add(o); });
  const rojoP = new THREE.Mesh(new THREE.PlaneGeometry(150, 110).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: charco, color: '#4a0a04' })); rojoP.position.set(44, -7.34, -34); Sa.add(rojoP);
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; Sa.add(o); return o; };
  const mLado = barato({ color: '#3a2417', roughness: .7 }), red = (i) => i % 3 === 1, lados = inst(new RoundedBoxGeometry(9, .36, 9, 2, .1), mLado, otras.length), ladosR = inst(new THREE.CylinderGeometry(4.7, 4.7, .36, 48), mLado, otras.length);
  const canto = inst(new RoundedBoxGeometry(9.62, .24, 9.62, 3, .1), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), N), cantoR = inst(new THREE.CylinderGeometry(5.02, 5.02, .24, 56), canto.material, N), cNe = new THREE.Color(0, 0, 0);
  const mTapa = new THREE.MeshBasicMaterial({ map: cubierta }), tapas = inst(new THREE.PlaneGeometry(8.86, 8.86).rotateX(-Math.PI / 2), mTapa, otras.length), tapasR = inst(new THREE.CircleGeometry(4.62, 48).rotateX(-Math.PI / 2), mTapa, otras.length);
  const patas = inst(new THREE.CylinderGeometry(.28, .28, 7, 10), new THREE.MeshStandardMaterial({ color: '#141110', roughness: .5, metalness: .4 }), N), bases = inst(new THREE.CylinderGeometry(2.2, 2.4, .2, 24), patas.material, N);
  const charcos = inst(new THREE.PlaneGeometry(27, 27).rotateX(-Math.PI / 2), suma(charco, '#ffffff'), N); charcos.material.opacity = .95;
  // muebles y vajilla modelados: cada pieza sale de assets/mesa.glb (decimetros)
  const G = {}; glb.scene.updateMatrixWorld(true); glb.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); G[o.name] = g; } }); ['silla_silla_tela', 'silla_silla_pata'].forEach((k) => G[k].scale(.53, .92, .68));
  // las piezas de las otras mesas se tiñen con el estado: sombreado barato, como si la lampara estuviera justo arriba
  const tinta = (o, br = 0, op = 1) => { const m = new THREE.MeshBasicMaterial(Object.assign({ color: o }, op < 1 ? { transparent: true, opacity: op, depthWrite: false } : {})); m.onBeforeCompile = (h) => { h.vertexShader = 'varying vec3 nQ;varying vec3 vQ;\n' + h.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec3 nn=normal;\n#ifdef USE_INSTANCING\nnn=mat3(instanceMatrix)*nn;\n#endif\nnQ=normalize(mat3(modelMatrix)*nn);vQ=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);'); h.fragmentShader = 'varying vec3 nQ;varying vec3 vQ;\n' + h.fragmentShader.replace('#include <opaque_fragment>', 'vec3 nq=normalize(nQ);float lz=clamp(nq.y,0.,1.);outgoingLight*=.16+.84*lz*lz+' + br.toFixed(2) + '*pow(lz,24.);' + (op < 1 ? 'diffuseColor.a=.05+.55*pow(1.-abs(dot(nq,normalize(vQ))),2.6);' : '') + '\n#include <opaque_fragment>'); }; return m; };
  const mTela = barato({ color: '#6a2418', roughness: .9 }), mPata = barato({ color: '#1c1614', roughness: .6 });
  const As = inst(G.silla_silla_tela, mTela, N * 4), Re = inst(G.silla_silla_pata, mPata, N * 4);
  const NP = otras.length * 3, vaj = { piedra: inst(G.puesto_piedra, tinta('#3a3532', .5), NP), porcelana: inst(G.puesto_porcelana, tinta('#b4aca4', .5), NP), lino: inst(G.puesto_lino, tinta('#6d1510'), NP), acero: inst(G.puesto_acero, tinta('#d8d2c8', 1.4), NP), vidrio: inst(G.puesto_vidrio, tinta('#ffffff', 1, .5), NP), vela: inst(G.vela_vidrio, tinta('#ffe0b8', 1, .5), otras.length), cera: inst(G.vela_cera, new THREE.MeshBasicMaterial({ color: '#ffb060' }), otras.length), flama: inst(G.vela_flama, new THREE.MeshBasicMaterial({ color: '#fff0c8', toneMapped: false }), otras.length) }; vaj.vidrio.renderOrder = vaj.vela.renderOrder = 4;
  const _v = ['vidrio', 'vela', 'cera', 'flama'].forEach((k) => { vaj[k].visible = false; }), sombraP = inst(new THREE.PlaneGeometry(4.6, 4.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo, color: '#000', transparent: true, opacity: .55, depthWrite: false }), NP + otras.length), serv = inst(new RoundedBoxGeometry(1.3, .8, .7, 2, .08), new THREE.MeshBasicMaterial({ color: '#3b332d' }), otras.length);
  const panta = inst(new THREE.CylinderGeometry(.35, 1.7, 1.25, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#15110f', roughness: .4, metalness: .5, side: 2 }), N), foco = inst(new THREE.SphereGeometry(.62, 20, 14), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), N), cable = inst(new THREE.CylinderGeometry(.03, .03, 40, 5), patas.material, N);
  const bolas0 = () => ME.forEach((m, j) => { charcos.setColorAt(j, cal0); foco.setColorAt(j, cal0); }), cal0 = new THREE.Color('#ffc489');
  const LY = 11.5; let k = 0, kp = 0, ka = 0, kb = 0;
  const pon = (o, i, x, y, z, ry = 0, rx = 0) => { q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.updateMatrix(); o.setMatrixAt(i, q.matrix); };
  ME.forEach((m, i) => {
    pon(patas, i, m.x, -3.9, m.z); pon(bases, i, m.x, -7.3, m.z); pon(charcos, i, m.x, -7.36, m.z); pon(panta, i, m.x, LY, m.z); pon(foco, i, m.x, LY - .5, m.z); pon(cable, i, m.x, LY + 20.6, m.z);
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, r = i === i7 && s === 0 ? 8.2 : 6.1 + ((i * 7 + s * 3) % 5) * .24, g = a + (((i + s * 5) % 7) - 3) * .04, x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r; pon(As, k, x, -7.4, z, g + Math.PI); pon(Re, k, x, -7.4, z, g + Math.PI); k++;
      } });
  ME.forEach((m, i) => { const w = otras.indexOf(m), R_ = w >= 0 && red(w); pon(canto, i, R_ ? 0 : m.x, R_ ? -900 : -.2, m.z); pon(cantoR, i, R_ ? m.x : 0, R_ ? -.2 : -900, m.z); canto.setColorAt(i, cNe); cantoR.setColorAt(i, cNe); }); panta.visible = foco.visible = cable.visible = false;
  bolas0(); otras.forEach((m, i) => { m.w = i; const R_ = red(i); pon(R_ ? ladosR : lados, i, m.x, -.18, m.z); pon(R_ ? tapasR : tapas, i, m.x, .012, m.z); pon(R_ ? lados : ladosR, i, 0, -900, 0); pon(R_ ? tapas : tapasR, i, 0, -900, 0); pon(serv, i, m.x + .1, .42, m.z - .2, .2 * (i % 3 - 1)); { const q = i * 1.7, x = m.x + Math.sin(q) * 1.5 + .2, z = m.z + Math.cos(q) * 1.2; for (const k of ['vela', 'cera', 'flama']) pon(vaj[k], i, x, .02, z); pon(sombraP, NP + i, m.x, .02, m.z, 0); } for (let s = 0; s < 3; s++) { const a = s * Math.PI / 2 + (i % 4) * Math.PI / 2, x = m.x + Math.sin(a) * 2.75, z = m.z + Math.cos(a) * 2.75; for (const k of ['piedra', 'porcelana', 'lino', 'acero', 'vidrio']) pon(vaj[k], ka, x, .02, z, a); pon(sombraP, ka++, x + .2, .03, z, a); } });
  // la mesa 7 ya tiene comida servida
  { const st = (o) => new THREE.MeshStandardMaterial(o), vid = (() => { const m = st({ color: '#000000', roughness: .03, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 3.2, blending: THREE.AdditiveBlending }); m.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <opaque_fragment>', 'float fz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));outgoingLight+=vec3(1.,.8,.58)*(pow(fz,3.5)*.5+.006);diffuseColor.a=1.;\n#include <opaque_fragment>'); }; return m; })(), M7 = { puesto_piedra: st({ color: '#24211f', roughness: .55 }), puesto_porcelana: st({ color: '#f1ece2', roughness: .22 }), puesto_lino: st({ color: '#7a1712', roughness: .95 }), puesto_acero: st({ color: '#cfc9bf', roughness: .2, metalness: 1 }), puesto_vidrio: vid, vela_vidrio: vid, vela_cera: st({ color: '#f0c48a', roughness: .6, emissive: '#ff7a20', emissiveIntensity: .55 }), vela_flama: new THREE.MeshBasicMaterial({ color: '#fff2cc', toneMapped: false }) };
    const pn = (k, x, z, a) => { const o = new THREE.Mesh(G[k], M7[k]); o.position.set(x, .012, z); o.rotation.y = a; o.castShadow = M7[k] !== vid && k !== 'vela_flama'; o.receiveShadow = true; if (M7[k] === vid) o.renderOrder = 4; mesa.add(o); };
    [Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a) => ['piedra', 'porcelana', 'lino', 'acero', 'vidrio'].forEach((k) => k === 'vidrio' || pn('puesto_' + k, Math.sin(a) * 2.95, Math.cos(a) * 2.95, a)));  }

  // numeros sobre las mesas, legibles desde arriba
  await Promise.race([document.fonts.load('800 120px Saira', '0123456789'), new Promise((ok) => setTimeout(ok, 1500))]).catch(() => {});
  const nums = ME.map((m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, opacity: 0, map: lienzo(256, (x, n) => { x.fillStyle = '#fff6ec'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 16; x.font = '800 extra-condensed 190px Saira, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m.n, n / 2, n / 2 + 6); }) })); o.rotation.x = -Math.PI / 2; o.position.set(m.x, m.n === 7 ? .3 : .3, m.z + (m.n === 7 ? 2.7 : 0)); o.renderOrder = 5; Sa.add(o); return o; });
  const bolas = ME.map((m, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: bola, color: '#ffc489', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); o.scale.setScalar(4.6); o.position.set(m.x, LY - .4, m.z); o.visible = i !== i7; Sa.add(o); return o; });
  const halos = ME.map((m) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); o.position.set(m.x, LY - .5, m.z); Sa.add(o); return o; });
  // el mesero: una luz que sale de la barra y llega a la mesa 7
  const barra = ME.reduce((a, m) => Math.max(a, m.x), 0) + 13, ruta = new THREE.CatmullRomCurve3([V(barra, -6.9, -24), V(barra - 6, -6.9, -9.5), V(16, -6.9, -9.3), V(8.8, -6.9, -8), V(7.6, -6.9, 1.5)]);
  const mBar = new THREE.Mesh(new RoundedBoxGeometry(5, 5, 26, 2, .2), new THREE.MeshStandardMaterial({ color: '#2b1a11', roughness: .5 })); mBar.position.set(barra + 4, -4.9, -20); Sa.add(mBar);
  const mesero = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); Sa.add(mesero);
  const estela = new THREE.Mesh(new THREE.TubeGeometry(ruta, 90, .16, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, o: { value: 0 } }, vertexShader: 'varying float s;void main(){s=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,o;varying float s;void main(){float a=step(s,t)*mix(.18,1.,smoothstep(t-.35,t,s));gl_FragColor=vec4(vec3(1.,.93,.84)*a*o,1.);}' })); estela.renderOrder = 4; mesero.renderOrder = 6; Sa.add(estela);

  // ---------- Luz de la mesa 7 ----------
  const lam = new THREE.SpotLight('#ffcf9a', 950, 40, .62, .75, 2); lam.position.set(-1.4, LY, 2.6); lam.target.position.set(0, 0, 0); lam.castShadow = true; lam.shadow.mapSize.setScalar(innerWidth > 760 ? 1024 : 768); lam.shadow.camera.near = 5; lam.shadow.camera.far = 16; lam.shadow.bias = -.0006; lam.shadow.normalBias = .02; lam.shadow.radius = 5; S.add(lam, lam.target);
  const contra = new THREE.SpotLight('#ff2a10', 45, 30, .5, 1, 2); contra.position.set(6, 5, -8); if (!ligera) S.add(contra, contra.target); const hemi = new THREE.HemisphereLight('#8d8885', '#1a0f0d', .5); S.add(hemi); const llave = new THREE.DirectionalLight('#fff4e6', 0); llave.position.set(-4, 5, 7); S.add(llave);

 
  // ---------- Camara: una toma en 6 marcas. [posicion, mira, lente, corrimiento en compu, corrimiento en celular] ----------
  const marcas = [
    [V(-.75, 1.05, 4.5), V(0, .52, 0), 30, [-.27, -.1], [0, -.17]],
    [V(-2.7, .95, 1.75), V(0, .6, .32), 34, [-.24, -.04], [-.03, -.06]],
    [V(-.25, 1.62, 3.95), V(.05, 1.26, .6), 33, [-.2, 0], [0, .1]],
    [V(-4, 74, 62), V(-4, -3, 7), 34, [-.17, 0], [0, .17]],
    [V(16, 40, 40), V(6, -3, -2), 36, [-.17, 0], [0, .17]],
    [V(.2, 1.15, 5.5), V(.3, .68, 0), 30, [-.2, -.1], [0, -.075]]
  ];
  // La toma no frena entre marcas: cada valor pasa por ellas con velocidad continua (curva monotona, no se pasa de largo).
  // La distancia va en logaritmo: alejarse 10 veces se siente a velocidad pareja.
  let curvas = null;
  const armaToma = () => {
    const k = movil ? [1.74, 1.42, 1.42, 1.5, 1.5, 1.98] : [1, 1, 1, 1, 1, 1], f = marcas.map((m, i) => { const d = m[0].clone().sub(m[1]), ra = d.length(), o = m[movil ? 4 : 3]; return [Math.log(ra * k[i]), Math.atan2(d.x, d.z), Math.acos(d.y / ra), m[1].x, m[1].y, m[1].z, m[2], o[0], o[1]]; });
    f[0][1] = -.42;
    curvas = f[0].map((_, c) => { const y = f.map((x) => x[c]), d = y.slice(1).map((x, i) => x - y[i]), t = y.map((_, i) => i === 0 || i === y.length - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return { y, t }; });
  };
  const sal = new Float64Array(9);
  function toma(p) {
    const i = Math.min(4, Math.floor(p)), x = p - i, u = mezcla(x, x * x * (3 - 2 * x), .45), u2 = u * u, u3 = u2 * u;
    curvas.forEach((c, n) => { sal[n] = (2 * u3 - 3 * u2 + 1) * c.y[i] + (u3 - 2 * u2 + u) * c.t[i] + (3 * u2 - 2 * u3) * c.y[i + 1] + (u3 - u2) * c.t[i + 1]; });
    // al subir (2 a 3) y al bajar (4 a 5) la mirada se mueve al ritmo del tamano, asi el centro no se escapa
    if (i === 2 || i === 4) { const a = Math.exp(curvas[0].y[i]), b = Math.exp(curvas[0].y[i + 1]), w = Math.min(1, Math.max(0, (Math.exp(sal[0]) - a) / (b - a))); for (let n = 3; n < 6; n++) sal[n] = mezcla(curvas[n].y[i], curvas[n].y[i + 1], w); }
    return sal;
  }
  // Celular: [posicion, inclinacion]. En la marca 1 la punta toca la placa
  const toque = PLACA.clone().addScaledVector(NORMAL, .1).add(V(0, -.36, .15));
  const celFin = [V(1.02, .8, .5), [-.04, -.3, -.02]], cels = [[V(1.9, 2.6, 3.4), [-.5, -.7, .5]], [toque, [-.385, 0, 0]], [V(.12, 1.33, .72), [-.05, .16, -.02]], [V(.1, 1.0, .9), [-.5, .1, 0]]];
  const cal = new THREE.Color('#ffd9b4'), cVer = new THREE.Color('#35d39a'), cRoj = new THREE.Color('#ff2a14'), cAmb = new THREE.Color('#ffa62b'), tc = new THREE.Color(), t2 = new THREE.Color(), t3 = new THREE.Color(), t4 = new THREE.Color(), cDia = new THREE.Color('#fff3e6'), tv = V(0, 0, 0), tm = V(0, 0, 0), e1 = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  let W = 1, H = 1, movil = false;
  const medir = () => { W = caja.clientWidth; H = caja.clientHeight; movil = W < 761; R.setSize(W, H, false); C.aspect = W / H; armaToma(); };
  let sombra = -1;

  // ---------- Girar con el dedo (conserva el vuelo al soltar) ----------
  let gir = 0, vel = 0, dedo = null;
  main.addEventListener('pointerdown', (e) => { if (e.target.closest('a')) return; dedo = { x: e.clientX, y: e.clientY, u: e.clientX, t: e.timeStamp, id: e.pointerId, va: e.pointerType === 'mouse' }; vel = 0; if (dedo.va) main.classList.add('gira'); });
  addEventListener('pointermove', (e) => { if (!dedo || e.pointerId !== dedo.id) return; if (!dedo.va) { if (Math.abs(e.clientX - dedo.x) < 9) return; dedo.va = true; dedo.u = e.clientX; } const d = (e.clientX - dedo.u) * .0085, dt = Math.max(1, e.timeStamp - dedo.t); gir += d; vel = mezcla(vel, d / dt * 1000, .5); dedo.u = e.clientX; dedo.t = e.timeStamp; });
  const suelta = (e) => { if (!dedo || (e.pointerId !== undefined && e.pointerId !== dedo.id)) return; if (e.timeStamp - dedo.t > 90) vel = 0; dedo = null; main.classList.remove('gira'); };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);

  // ---------- Dibujar un instante ----------
  let brisa = 0, vp_ = 0, mx = 0, my = 0, tx_ = 0, ty_ = 0; addEventListener('pointermove', (e) => { tx_ = e.clientX / W * 2 - 1; ty_ = e.clientY / H * 2 - 1; }, { passive: true });
  let calienta = false; const textos = [...main.querySelectorAll('.frente')].map((n) => ({ n, i: [...main.children].indexOf(n.parentNode), x: -1 })), gran = [...main.querySelectorAll('.atras')].map((n) => ({ n, i: [...main.children].indexOf(n.parentNode), l: [...n.querySelectorAll('i')], x: -1 })), reloj = document.getElementById('reloj'), rn = reloj.firstElementChild, rt = reloj.lastElementChild, junto = true; document.documentElement.classList.add('junto');
  function pintar(p, t, arma = 0) {
    // camara
    const v = toma(p); tm.set(v[3], v[4], v[5]); mx += (tx_ - mx) * .05; my += (ty_ - my) * .05; if (!quieto) { v[1] -= mx * .09; v[2] = Math.min(1.53, v[2] + my * .035); }
    { const ra = Math.exp(v[0]), se = Math.sin(v[2]) * ra; C.position.set(tm.x + Math.sin(v[1]) * se, tm.y + Math.cos(v[2]) * ra, tm.z + Math.cos(v[1]) * se); }
    const lejos = suave(2.2, 3, p); 
    C.lookAt(tm); C.updateMatrixWorld(); const corto = movil ? Math.min(1.3, Math.max(0, (780 - H) / 110)) * Math.max(1 - suave(.2, .8, p), suave(4.8, 5, p)) : 0; C.fov = v[6] * (1 + .15 * corto); const dx = v[7], dy = v[8] - (p < 2 ? quieto ? -.012 : .035 : 0) * corto; C.setViewOffset(W, H, dx * W, dy * H, W, H); C.updateProjectionMatrix();

    // servilletero
    const vuelta = suave(4.72, 5, p), K = Math.max(arma, vuelta > 0 ? (1 - vuelta) * .6 : 0), giro = p < 2.5 ? gir * (1 - suave(.25, .7, p)) : gir * suave(4.95, 5, p) + (p > 4.6 ? .4 - (1 - vuelta) * 2.8 : 0);
    pieza.rotation.y = giro - arma * 1.1; U.uK.value = Math.min(1, K + Math.exp(-Math.pow((p - 1.05) / .07, 2)) * .07 + Math.min(.42, Math.abs(vel) * .03) * (p < .5 || p > 4.95 ? 1 : 0)); U.uT.value = t; brisa = mezcla(brisa, Math.min(.5, Math.abs(vel) * .05 + Math.abs(vp_) * .16), .12); U.uD.value = Math.min(1, K * 1.6 + brisa * (p < 1.6 || p > 4.8 ? 1 : 0)) + (quieto ? 0 : .012); if (servs.k !== K) { servs(K); servs.k = K; R.shadowMap.needsUpdate = true; }
    oPlaca.position.copy(NORMAL).multiplyScalar(K * K * .9); 
    // mundo: naranja hasta el toque, de noche en medio, naranja otra vez al final
    const noche = suave(1.02, 1.34, p) * (1 - suave(4.62, 4.86, p)); tv.copy(PLACA).project(C); const px = R.getPixelRatio(), cx = (tv.x + 1) / 2 * W * px, cy = (tv.y + 1) / 2 * H * px, dia = Math.hypot(Math.max(cx, W * px - cx), Math.max(cy, H * px - cy)) + 260 * px;
    U.uC.value.set(cx, cy); U.uE.value = 26 * px; if (p < 3) { U.uM.value = 1; U.uR.value = p < 1 ? 0 : Math.pow(suave(.98, 1.42, p), 1.6) * dia; } else { U.uM.value = -1; U.uR.value = Math.pow(suave(4.56, 4.86, p), 1.8) * dia; }
    const hayN = (p < 1.42) || (p > 4.56); ciclo.visible = barraC.visible = hayN; rasC.intensity = hayN ? 15 * (1 - noche) : 0; ciclo.material.uniforms.res.value.set(W * px, H * px); ciclo.material.uniforms.cO.value.set(cx, cy);
    const borde = (movil ? H * (p < 3 ? .46 : .66) : Math.max(60, cx / px - W * .3)) * px; document.documentElement.classList.toggle('noche', p < 3 ? U.uR.value > borde : U.uR.value < borde);
    S.environmentIntensity = mezcla(.5, .5, noche); llave.intensity = mezcla(.95, 0, noche); hemi.intensity = mezcla(.22, mezcla(.35, 1.5, lejos), noche);

    // celular
    const ce = p < 1 ? [cels[0], cels[1], suave(.22, 1, p)] : p < 2 ? [cels[1], cels[2], suave(.18, 1, p - 1)] : [cels[2], cels[3], suave(0, .6, p - 2)];
    cel.position.lerpVectors(ce[0][0], ce[1][0], ce[2]); if (p > 1 && p < 2) cel.position.z += Math.sin(ce[2] * Math.PI) * .35; qa.setFromEuler(e1.set(...ce[0][1])); qb.setFromEuler(e1.set(...ce[1][1])); cel.quaternion.slerpQuaternions(qa, qb, ce[2]);
    cel.visible = p > .28 && p < 2.55; if (p > 4.7) { cel.visible = true; const x = suave(4.78, 5, p); cel.position.copy(celFin[0]); cel.position.y += (1 - x) * 2.2; cel.position.x += (1 - x) * .8; cel.quaternion.setFromEuler(e1.set(celFin[1][0] + (1 - x) * 1.6, celFin[1][1] - (1 - x) * 4, celFin[1][2])); } if (!quieto) cel.position.y += Math.sin(t * 1.3) * .008 * suave(1.6, 2, p);
    pan.uniforms.on.value = suave(1.02, 1.3, p) * (1 - suave(2.5, 2.56, p)) + suave(4.8, 4.98, p); pan.uniforms.f.value = p > 4 ? 0 : suave(1.75, 1.98, p) + suave(2.08, 2.2, p);

    // toque
    const g = Math.min(1, Math.max(0, (p - .9) / .75)), pul = Math.exp(-Math.pow((p - 1.02) / .16, 2)); rojo.emissiveIntensity = pul * 1.5 + suave(.9, 1, p) * .12 * (1 - lejos); blanco.emissiveIntensity = .04 + pul * .5; luzToque.intensity = pul * 1.3; brillo.material.opacity = pul * .13; brillo.scale.setScalar(2.2 + pul); brillo.visible = pul > .01;
    aros.forEach((o, j) => { const x = Math.min(1, Math.max(0, g * 1.5 - j * .2)); o.scale.setScalar(.8 + x * 8.2); o.material.opacity = Math.sin(Math.min(1, x) * Math.PI) * .75; o.visible = x > 0 && x < 1; });
    arosP.forEach((o, j) => { const x = Math.min(1, Math.max(0, (p - .88 - j * .07) / .28)); o.scale.setScalar(.25 + x * 1.5); o.material.opacity = (1 - x) * .9 * (x > 0 ? 1 : 0); o.visible = x > 0 && x < 1; });

    // salon
    const est = suave(2.55, 2.95, p), listo = suave(4.38, 4.52, p), prim = suave(2.5, 2.9, p) * (1 - suave(4.25, 4.45, p)), late = quieto ? 1 : .82 + .18 * Math.sin(t * 5);
    Sa.visible = (p > .97 && p < 4.9) || calienta; mesa.visible = Sa.visible;
    const firma = est + listo * 3 + (est > 0 && listo < 1 ? late : 0) * 7 + prim * 11 + suave(2.05, 2.5, p) * 17;
    if (Sa.visible && firma !== pintar.f) { pintar.f = firma;
      const cambia = est + listo * 3 !== pintar.e, bo = .3 * (1 - suave(2.05, 2.5, p)); pintar.e = est + listo * 3;
      for (let j = 0; j < N; j++) { const es7 = j === i7, m = ME[j];
        if (cambia || es7) {
          tc.copy(cal).lerp(es7 ? cRoj : m.n === 12 ? cAmb : cVer, est); if (es7 || m.n === 12) tc.lerp(cVer, listo);
          const pot = es7 ? mezcla(1, mezcla(1.5 * late, 1, listo), est) : mezcla(.42, .8, est); tc.multiplyScalar(pot);
          charcos.setColorAt(j, t2.copy(tc).multiplyScalar(est * (es7 ? 1.5 : .62))); canto.setColorAt(j, t2.copy(tc).multiplyScalar(est * 1.25)); cantoR.setColorAt(j, t2); foco.setColorAt(j, t2.copy(tc).multiplyScalar(2.4));
          halos[j].material.color.copy(tc); halos[j].material.opacity = 0; halos[j].visible = false; halos[j].scale.setScalar(mezcla(5, es7 ? 20 : 13, est));
          if (!es7) { const w = m.w; tapas.setColorAt(w, t4.setRGB(1, .86, .74).multiplyScalar(mezcla(.5, 2.9, est))); tapasR.setColorAt(w, t4); serv.setColorAt(w, tc); t2.setRGB(1, .93, .86).multiplyScalar(mezcla(.3, 1.15, est)); for (const k of ['piedra', 'porcelana', 'lino', 'acero', 'vidrio']) for (let z = 0; z < 3; z++) vaj[k].setColorAt(w * 3 + z, t2); vaj.vela.setColorAt(w, t2); }
        }
        nums[j].material.opacity = prim * .95; nums[j].visible = prim > .01; bolas[j].material.opacity = bo; bolas[j].visible = false; }
      canto.instanceColor.needsUpdate = cantoR.instanceColor.needsUpdate = charcos.instanceColor.needsUpdate = foco.instanceColor.needsUpdate = true; if (cambia) tapas.instanceColor.needsUpdate = tapasR.instanceColor.needsUpdate = serv.instanceColor.needsUpdate = true, vaj.vela.instanceColor.needsUpdate = true, ['piedra', 'porcelana', 'lino', 'acero', 'vidrio'].forEach((k) => { vaj[k].instanceColor.needsUpdate = true; }); }
    lam.color.copy(cal); lam.intensity = mezcla(mezcla(300, 520, noche), 900 * mezcla(late, 1, listo), est * noche); lam.color.lerp(cDia, 1 - noche); lam.position.set(mezcla(-2.6, 0, lejos * noche), LY, mezcla(3.2, .3, lejos * noche));
    S.fog.near = mezcla(16, 110, suave(2.1, 2.8, p)); S.fog.far = mezcla(75, 260, suave(2.1, 2.8, p));
    const va = suave(3.55, 4.38, p); mesero.visible = estela.visible = va > .002 && p < 4.7; ruta.getPointAt(Math.min(1, va), mesero.position); mesero.scale.setScalar(6.5); estela.material.uniforms.t.value = va; const ap = 1 - suave(4.5, 4.66, p); estela.material.uniforms.o.value = ap; mesero.material.opacity = ap;
    caja.style.setProperty('--velo', document.documentElement.classList.contains('noche') ? noche.toFixed(3) : 0);

    // los textos viajan con la camara, no con la pagina
    if (junto) textos.forEach((o) => { const i = o.i, d = p - i, e = i === 5 ? suave(-.3, -.06, d) : suave(-.36, -.08, d) * (1 - suave(.36, .62, d)), x = i === 0 && d < 0 ? 1 : e; if (Math.abs(x - o.x) > .002 || x === 0 || x === 1) { if (o.x !== x) { o.n.style.opacity = x; o.n.style.transform = quieto ? '' : 'translate3d(0,' + ((d < 0 ? 1 : -1) * (1 - x) * 34).toFixed(1) + 'px,0)'; o.n.style.visibility = x < .01 ? 'hidden' : 'visible'; o.x = x; } } });

    if (junto) gran.forEach((o) => { const d = p - o.i, a = o.i === 0 ? mezcla(1, 0, suave(0, .55, arma)) : o.i === 5 ? suave(-.62, -.3, d) : suave(-.42, -.02, d), b = o.i === 5 ? 0 : suave(.3, .72, d) * 1, x = d > .9 ? -1 : a - b; if (x === o.x) return; o.x = x; o.n.style.visibility = a < .001 || b > .999 || d > .9 ? 'hidden' : 'visible';
      o.l.forEach((n, k) => { const y = quieto ? 0 : b > 0 ? -150 * suave(k * .1, 1 - (o.l.length - 1 - k) * .1, b) : 150 * (1 - suave(k * .13, 1 - (o.l.length - 1 - k) * .13, a)); n.style.transform = 'translate3d(0,' + y.toFixed(2) + '%,0)'; }); });
    // el reloj de la mesa 7: lo que cuesta no enterarse
    { const vis = suave(2.72, 2.95, p) * (1 - suave(4.52, 4.62, p)); reloj.style.opacity = vis; reloj.style.visibility = vis < .01 ? 'hidden' : 'visible'; if (vis > 0) { const ok = p > 4.4, seg = 192 + Math.round(suave(2.95, 4.4, p) * 48), h = Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0'), r_ = ok ? 'Atendida en' : p > 3.55 ? 'Beto ya va a la mesa 7' : 'La mesa 7 lleva esperando'; if (rn.textContent !== r_) rn.textContent = r_; if (rt.textContent !== h) rt.textContent = h; reloj.className = ok ? 'ok' : ''; } }

    const so = cel.visible ? cel.position.x + cel.position.y * 3 + cel.position.z * 7 + pieza.rotation.y * 11 : pieza.rotation.y * 11 + lejos; if (Math.abs(so - sombra) > (ligera ? .03 : .006)) { R.shadowMap.needsUpdate = true; sombra = so; }
    R.render(S, C);
  }

  // ---------- Reloj: el valor sigue al dedo como un resorte sin rebote ----------
  const meta = () => { const secs = main.children; let v = 0; const y = scrollY; for (let i = 0; i < secs.length - 1; i++) { const h = secs[i].offsetHeight; if (y >= secs[i].offsetTop) v = i + Math.min(1, (y - secs[i].offsetTop) / h); } return Math.min(5, v); };
  let p = 0, vp = 0, nace = quieto ? 1 : 0, ant = performance.now(), cuadros = 0, suma_ = 0, nivel = 0, antes = 0;
  mover = () => { nace = 0; };
  const cambiaDpr = (x) => { dpr = x; R.setPixelRatio(x); medir(); };
  let medidor = null; if (location.hash === '#medir') { medidor = document.createElement('div'); medidor.style.cssText = 'position:fixed;z-index:9;left:12px;top:84px;padding:8px 12px;border-radius:8px;background:#000c;color:#fff;font-size:15px'; medidor.textContent = 'Midiendo...'; document.body.appendChild(medidor); }
  function cuadro(ah) {
    const dt = Math.min(.05, (ah - ant) / 1000); ant = ah; let m = meta(); if (quieto) m = Math.round(m);
    const w = 10, ac = w * w * (m - p) - 2 * w * vp; vp += ac * dt; p += vp * dt; if (quieto) { p = m; vp = 0; } if (Math.abs(m - p) < .0002 && Math.abs(vp) < .0005) { p = m; vp = 0; }
    if (!dedo) { gir += vel * dt; vel *= Math.exp(-2.6 * dt); if (Math.abs(vel) < .5) { const r = Math.round(gir / (2 * Math.PI)) * 2 * Math.PI; gir += (r - gir) * (1 - Math.exp(-1.5 * dt)); } }
    if (nace < 1) nace = Math.min(1, nace + dt / (p > .4 ? .5 : 2.3));
    const reposo = !quieto && !dedo && p < .3 ? Math.sin(ah / 2600) * .05 : 0; gir += reposo - (cuadro.r || 0); cuadro.r = reposo;
    if (!document.hidden && scrollY < main.offsetHeight + 40) pintar(p, ah / 1000, Math.pow(1 - nace, 1.7));
    // si el celular batalla, baja la nitidez una vez; si no ayudo (modo de bajo consumo), la regresa y ya no la toca
    const real = ah - (cuadro.u || ah); cuadro.u = ah; if (real > 0 && real < 200) { suma_ += real; if (++cuadros === 90) { const med = suma_ / 90; if (medidor) medidor.textContent = Math.round(1000 / med) + ' cuadros por segundo, nitidez ' + dpr.toFixed(2);
      if (ligera) { if (med > 21 && nivel < 3 && dpr > .6) { nivel++; cambiaDpr(Math.max(.6, dpr * .84)); } } else if (nivel === 0 && med > 21 && dpr > 1.25) { antes = med; nivel = 1; cambiaDpr(Math.max(1.25, dpr * .72)); } else if (nivel === 1) { nivel = 2; if (med > antes * .88) cambiaDpr(Math.min(devicePixelRatio || 1, 2)); } cuadros = 0; suma_ = 0; } }
    vp_ = vp; requestAnimationFrame(cuadro);
  }
 
  new ResizeObserver(medir).observe(caja); medir();
  p = meta(); if (window.PRUEBA) { window.INFO = R.info; window.PINTA = (x, g = 0, k = 0) => { gir = g; pintar(x, 1, k); }; pintar(p, 1); document.documentElement.classList.add('lista'); return; }
  calienta = true; [madera, p1, p2, p3, cubierta].forEach((x) => R.initTexture(x)); await R.compileAsync(S, C); for (const x of [1.15, 2, 3.2, 4.4, 4.75]) { pintar(x, 0); await new Promise((ok) => setTimeout(ok, 0)); } calienta = false; ant = performance.now(); p = meta(); pintar(p, 0, 1); document.documentElement.classList.add('lista'); requestAnimationFrame(cuadro);
}
