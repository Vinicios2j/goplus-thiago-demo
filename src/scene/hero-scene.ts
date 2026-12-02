import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Shape,
  SpotLight,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createCar, createMaterials, type CarQuality } from './car';

export interface SceneOptions {
  /** Renderiza só a pose final, sem animação (usado para gerar o pôster estático). */
  static?: boolean;
  quality?: 'high' | 'low';
}

const ORANGE = new Color(0xff7000);
const SHIELD_S = 0.86;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 4);
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

function radialTexture(stops: [number, string][], w = 256, h = 256): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const t = new CanvasTexture(c);
  return t;
}

/** Contorno de escudo abstrato: parte da ponta, sobe pela direita, cruza o topo e para antes de fechar. */
function shieldCurve(): CatmullRomCurve3 {
  const s = new Shape();
  s.moveTo(0, -1.6);
  s.bezierCurveTo(1.0, -0.95, 1.3, -0.1, 1.3, 1.3);
  s.bezierCurveTo(0.8, 1.32, 0.35, 1.4, 0, 1.55);
  s.bezierCurveTo(-0.35, 1.4, -0.8, 1.32, -1.3, 1.3);
  s.bezierCurveTo(-1.3, -0.1, -1.0, -0.95, 0, -1.6);
  const pts = s.getSpacedPoints(240);
  const keep = pts.slice(0, Math.floor(pts.length * 0.86)).map((p) => new Vector3(p.x, p.y, 0));
  return new CatmullRomCurve3(keep, false, 'centripetal');
}

/** Cede a thread principal entre as etapas pesadas (evita uma tarefa longa única). */
const yieldMain = () => new Promise<void>((r) => setTimeout(r, 0));

export async function mountHeroScene(stage: HTMLElement, hero: HTMLElement, opts: SceneOptions = {}, signal?: { aborted: boolean }) {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const low = opts.quality ? opts.quality === 'low' : coarse || window.innerWidth < 768 || mem <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  const q: CarQuality = low ? { curve: 28, bevel: 4, wheel: 40 } : { curve: 64, bevel: 7, wheel: 72 };
  let dprCap = low ? 1.5 : 2;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.static });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = 'hero__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);

  const scene = new Scene();
  await yieldMain();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTex = pmrem.fromScene(room, 0.04).texture;
  room.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as Material).dispose(); } });
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;

  const textures: Texture[] = [];
  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];

  await yieldMain();
  /* ---------- Carro + reflexo espelhado sob o piso semitransparente ---------- */
  const mats = createMaterials(low);
  materials.push(...mats.all);
  const car = createCar(q, mats);
  const world = new Group();
  world.add(car);
  const mirror = car.clone();
  mirror.scale.y = -1;
  world.add(mirror);
  scene.add(world);
  car.traverse((o) => { const m = o as Mesh; if (m.isMesh) geometries.push(m.geometry); });

  await yieldMain();
  /* ---------- Piso ---------- */
  const floorAlpha = radialTexture([[0, '#ececec'], [0.2, '#f2f2f2'], [0.32, '#a0a0a0'], [0.44, '#303030'], [0.54, '#000000'], [1, '#000000']], 512, 512);
  textures.push(floorAlpha);
  const floorMat = new MeshStandardMaterial({ color: 0x050a14, roughness: 0.55, metalness: 0.0, transparent: true, alphaMap: floorAlpha, depthWrite: false, envMapIntensity: 0.06 });
  const floor = new Mesh(new CircleGeometry(9, 96), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 1;
  scene.add(floor);

  // Sombra de contato sob o carro.
  const shadowTex = radialTexture([[0, 'rgba(0,0,0,0.92)'], [0.55, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]);
  textures.push(shadowTex);
  const shadowMat = new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadow = new Mesh(new PlaneGeometry(5.6, 2.7), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  shadow.renderOrder = 2;
  scene.add(shadow);

  // Poça de luz laranja no piso, atrás do carro.
  const glowTex = radialTexture([[0, 'rgba(255,112,0,0.32)'], [0.4, 'rgba(255,112,0,0.1)'], [1, 'rgba(255,112,0,0)']]);
  textures.push(glowTex);
  const glowMat = new MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 });
  const glow = new Mesh(new PlaneGeometry(7.5, 7.5), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.006;
  glow.renderOrder = 3;
  scene.add(glow);

  /* ---------- Escudo abstrato ---------- */
  const shield = new Group();
  const curve = shieldCurve();
  const lineGeo = new TubeGeometry(curve, 480, 0.014, 6, false);
  const lineMat = new MeshBasicMaterial({ color: ORANGE.clone().multiplyScalar(1.6), toneMapped: false });
  const line = new Mesh(lineGeo, lineMat);
  const haloGeo = new TubeGeometry(curve, 240, 0.05, 8, false);
  const haloMat = new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.09, blending: AdditiveBlending, depthWrite: false });
  const halo = new Mesh(haloGeo, haloMat);
  shield.add(line, halo);
  shield.scale.setScalar(SHIELD_S);
  scene.add(shield);
  geometries.push(lineGeo, haloGeo, floor.geometry, shadow.geometry, glow.geometry);
  materials.push(lineMat, haloMat, floorMat, shadowMat, glowMat);
  const lineCount = lineGeo.index!.count;
  const haloCount = haloGeo.index!.count;

  /* ---------- Luzes ---------- */
  const key = new DirectionalLight(0xffffff, 0);
  key.position.set(4, 7, 5);
  const rim = new SpotLight(0xff7000, 0, 14, 0.5, 0.9, 1.4);
  rim.position.set(-3.6, 1.7, -1.2);
  rim.target.position.set(0, 0.9, 0);
  const low1 = new PointLight(0xff7000, 0, 6, 1.6);
  low1.position.set(-1.6, 0.5, -1.6);
  const cool = new DirectionalLight(0x9fbfff, 0);
  cool.position.set(-5, 2.5, 4);
  scene.add(key, rim, rim.target, low1, cool);

  /* ---------- Câmera e enquadramento ---------- */
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  const AZ = 0.92; // ~53°: três quartos de frente
  const target = new Vector3(0.05, 0.62, 0);
  let baseDist = 10;
  const SHIELD_D = 3.3;

  function placeShield() {
    const a = AZ + Math.PI; // oposto à câmera
    const x = Math.sin(a) * SHIELD_D;
    const z = Math.cos(a) * SHIELD_D;
    shield.position.set(x, 1.6 * SHIELD_S + 0.02, z);
    shield.rotation.y = AZ;
    glow.position.set(x * 0.55, 0.006, z * 0.55);
  }
  placeShield();

  function resize() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Cabe o carro (raio ~2.6) na menor dimensão do quadro, com folga.
    const vf = (camera.fov * Math.PI) / 180;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    // Enquadra o carro (meia extensão ~2,45 na horizontal, ~1,6 na vertical) com folga.
    baseDist = Math.max(2.8 / Math.tan(hf / 2), 2.05 / Math.tan(vf / 2));
    camera.updateProjectionMatrix();
    dirty = true;
  }

  /* ---------- Estado de animação ---------- */
  let t0 = -1; // começa no primeiro quadro visível (a entrada não se perde se a cena estiver fora da tela)
  const INTRO = 2800;
  let intro = opts.static ? 1 : 0;
  let scrollP = 0;
  let px = 0, py = 0, cx = 0, cy = 0;
  let dirty = true;
  let raf = 0;
  let visible = true;
  let frames = 0;
  let slowFrames = 0;
  let last = performance.now();

  function apply() {
    const e = easeOut(intro);
    const az = AZ + (1 - e) * 0.55 + scrollP * 0.5 + cx * 0.14;
    const dist = baseDist * (1 + (1 - e) * 0.32 + scrollP * 0.18);
    const camY = 1.25 + (1 - e) * -0.55 + scrollP * 0.9 - cy * 0.35;
    camera.position.set(target.x + Math.sin(az) * dist, camY, target.z + Math.cos(az) * dist);
    camera.lookAt(target.x, target.y + scrollP * 0.15, target.z);

    const light = easeOut(span(intro, 0, 0.7));
    key.intensity = 2.0 * light;
    cool.intensity = 0.7 * light;
    rim.intensity = 20 * easeOut(span(intro, 0.15, 0.85));
    low1.intensity = 1.6 * easeOut(span(intro, 0.3, 0.9));
    glowMat.opacity = easeOut(span(intro, 0.3, 1));
    mats.head.emissiveIntensity = 3.2 * easeOut(span(intro, 0.45, 0.62));
    mats.tail.emissiveIntensity = 2.6 * easeOut(span(intro, 0.5, 0.68));

    const draw = easeOut(span(intro, 0.1, 0.75));
    const tri = (n: number) => Math.floor((n * draw) / 3) * 3;
    lineGeo.setDrawRange(0, tri(lineCount));
    haloGeo.setDrawRange(0, tri(haloCount));
    world.position.y = (1 - e) * 0.0;
  }

  function frame(now: number) {
    raf = 0;
    if (!visible) return;
    const dt = now - last;
    last = now;
    if (t0 < 0) t0 = now;
    if (!opts.static) intro = clamp((now - t0) / INTRO);
    cx += (px - cx) * 0.06;
    cy += (py - cy) * 0.06;
    apply();
    renderer.render(scene, camera);
    frames++;
    if (frames === 1) stage.dataset.scene = 'live';
    // Proteção de desempenho: quadros lentos seguidos reduzem a resolução uma vez.
    if (frames > 20 && dt > 45) slowFrames++;
    if (slowFrames > 12 && dprCap > 1) {
      dprCap = 1;
      renderer.setPixelRatio(1);
      resize();
    }
    const settling = intro < 1 || Math.abs(px - cx) > 0.0015 || Math.abs(py - cy) > 0.0015;
    if (settling || dirty) {
      dirty = false;
      if (!opts.static) raf = requestAnimationFrame(frame);
    }
  }
  const kick = () => {
    dirty = true;
    if (!raf && visible && !opts.static) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  /* ---------- Interação ---------- */
  const onScroll = () => {
    const h = hero.offsetHeight || window.innerHeight;
    const p = clamp(window.scrollY / h);
    if (Math.abs(p - scrollP) > 0.0005) {
      scrollP = p;
      kick();
    }
  };
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const onPointer = (e: PointerEvent) => {
    px = e.clientX / window.innerWidth - 0.5;
    py = e.clientY / window.innerHeight - 0.5;
    kick();
  };
  const onLeave = () => { px = 0; py = 0; kick(); };
  const ro = new ResizeObserver(() => { resize(); kick(); });
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && document.visibilityState === 'visible';
    if (visible) kick();
  });
  const onVis = () => { visible = document.visibilityState === 'visible'; if (visible) kick(); };
  const onLost = (e: Event) => {
    e.preventDefault();
    stage.dataset.scene = 'fallback';
    dispose();
  };

  if (!opts.static) {
    window.addEventListener('scroll', onScroll, { passive: true });
    if (fine) {
      hero.addEventListener('pointermove', onPointer, { passive: true });
      hero.addEventListener('pointerleave', onLeave);
    }
    ro.observe(stage);
    io.observe(stage);
    document.addEventListener('visibilitychange', onVis);
  }
  canvas.addEventListener('webglcontextlost', onLost);

  resize();
  onScroll();
  apply();
  // Compila os shaders sem travar a página (KHR_parallel_shader_compile quando disponível).
  await yieldMain();
  try { await renderer.compileAsync(scene, camera); } catch { /* segue com compilação síncrona */ }
  if (signal?.aborted) { dispose(); return { dispose, renderer }; }
  if (opts.static) {
    apply();
    renderer.render(scene, camera);
    stage.dataset.scene = 'live';
  } else {
    kick();
  }

  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('scroll', onScroll);
    hero.removeEventListener('pointermove', onPointer);
    hero.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', onVis);
    canvas.removeEventListener('webglcontextlost', onLost);
    ro.disconnect();
    io.disconnect();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
    canvas.remove();
    if (stage.dataset.scene === 'live') stage.dataset.scene = 'poster';
  }

  return { dispose, renderer };
}
