import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  Raycaster,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';

/**
 * Automóvel modelado inteiramente em código (geometria própria, sem marca de montadora).
 * Eixos: X = comprimento (frente em +X), Y = altura, Z = largura.
 */

export interface CarQuality { curve: number; bevel: number; wheel: number }

const LENGTH_HALF = 2.27;
const WIDTH = 1.86;
const WHEEL_R = 0.362;
const AXLE_Y = 0.362;
const AXLE_REAR = -1.36;
const AXLE_FRONT = 1.44;
const ARCH_R = 0.41;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/* ---------- Curvas de projeto (vista lateral e planta), interpoladas por Hermite ---------- */
type Pt = [number, number];
function curveFn(pts: Pt[]): (x: number) => number {
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const t = (x - p1[0]) / (p2[0] - p1[0]);
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0])) * (p2[0] - p1[0]);
    const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0])) * (p2[0] - p1[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}

/** Linha superior da carroceria (capô, ombro, tampa traseira). */
export const bodyTop = curveFn([
  [-2.27, 0.66], [-2.22, 0.84], [-2.08, 0.92], [-1.8, 0.955], [-1.2, 0.965], [-0.4, 0.95],
  [0.5, 0.905], [1.1, 0.845], [1.65, 0.775], [2.0, 0.72], [2.18, 0.67], [2.27, 0.56],
]);
/** Linha inferior (soleira e para-choques). */
const bodySill = curveFn([
  [-2.27, 0.44], [-2.18, 0.34], [-1.95, 0.3], [-1.0, 0.285], [1.0, 0.28], [1.98, 0.29], [2.2, 0.33], [2.27, 0.4],
]);
/** Teto e vidros (fastback). */
const roofLine = curveFn([
  [-1.92, 0.93], [-1.72, 1.02], [-1.45, 1.14], [-1.15, 1.26], [-0.8, 1.335], [-0.4, 1.36],
  [-0.05, 1.345], [0.18, 1.27], [0.38, 1.14], [0.56, 1.0], [0.7, 0.9],
]);
const CABIN_X0 = -1.92;
const CABIN_X1 = 0.7;

function archLift(x: number): number {
  let y = 0;
  for (const ax of [AXLE_REAR, AXLE_FRONT]) {
    const d = Math.abs(x - ax);
    if (d < ARCH_R) y = Math.max(y, AXLE_Y + Math.sqrt(ARCH_R * ARCH_R - d * d));
  }
  return y;
}

/** Meia largura em planta, com cantos arredondados na frente e na traseira. */
export function halfWidth(x: number): number {
  const base = WIDTH / 2;
  const front = clamp01((x - 1.72) / (LENGTH_HALF - 1.72));
  const rear = clamp01((-x - 1.85) / (LENGTH_HALF - 1.85));
  const f = Math.sqrt(1 - Math.pow(front, 2.2) * 0.8);
  const r = Math.sqrt(1 - Math.pow(rear, 2.2) * 0.72);
  const flare = Math.max(Math.exp(-Math.pow((x - AXLE_FRONT) / 0.6, 2)), Math.exp(-Math.pow((x - AXLE_REAR) / 0.6, 2)));
  return base * Math.min(f, r) * (0.975 + 0.025 * flare);
}

/**
 * Seção transversal: trapézio de cantos arredondados (lateral inclinada para dentro no topo, topo abaulado).
 * Pontos (y, z>=0) do centro inferior ao centro superior; sempre a mesma quantidade.
 */
function section(yb: number, yt: number, wb: number, wt: number, rb: number, rt: number, crown: number, out: Pt[]): void {
  out.length = 0;
  const h = Math.max(yt - yb, 1e-4);
  rb = Math.max(Math.min(rb, h * 0.35, wb * 0.5), 1e-4);
  rt = Math.max(Math.min(rt, h * 0.6, wt * 0.6), 1e-4);
  const lean = Math.atan2(wb - wt, h);
  for (let i = 0; i <= 2; i++) out.push([yb, ((wb - rb) * i) / 2]);
  for (let i = 1; i <= 4; i++) {
    const a = -Math.PI / 2 + ((Math.PI / 2 - lean) * i) / 4;
    out.push([yb + rb + Math.sin(a) * rb, wb - rb + Math.cos(a) * rb]);
  }
  const y0 = yb + rb + Math.sin(-lean) * rb, y1 = yt - rt + Math.sin(-lean) * rt;
  const z0 = wb - rb + Math.cos(-lean) * rb, z1 = wt - rt + Math.cos(-lean) * rt;
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    out.push([y0 + (y1 - y0) * t, z0 + (z1 - z0) * t]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = -lean + ((Math.PI / 2 + lean) * i) / 8;
    out.push([yt - rt + Math.sin(a) * rt, wt - rt + Math.cos(a) * rt]);
  }
  const zw = Math.max(wt - rt, 1e-4);
  for (let i = 1; i <= 5; i++) {
    const z = zw * (1 - i / 5);
    out.push([yt + crown * (1 - (z / zw) * (z / zw)), z]);
  }
}

/** Superfície "loft": seções ao longo de X, espelhadas em Z, com tampas nas pontas. */
function loft(stations: number[], make: (x: number, out: Pt[]) => void): BufferGeometry {
  const half: Pt[] = [];
  make(stations[0], half);
  const H = half.length;
  const ring = H * 2 - 2;
  const N = stations.length;
  const pos = new Float32Array((N * ring + 2) * 3);
  const idx: number[] = [];
  const centers: Vector3[] = [];
  for (let s = 0; s < N; s++) {
    const x = stations[s];
    make(x, half);
    let k = 0;
    let cy = 0;
    const write = (y: number, z: number) => {
      const o = (s * ring + k++) * 3;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
      cy += y;
    };
    for (let i = 0; i < H; i++) write(half[i][0], half[i][1]);
    for (let i = H - 2; i >= 1; i--) write(half[i][0], -half[i][1]);
    centers.push(new Vector3(x, cy / ring, 0));
  }
  for (let s = 0; s < N - 1; s++) {
    for (let k = 0; k < ring; k++) {
      const a = s * ring + k, b = s * ring + ((k + 1) % ring);
      const c = a + ring, d = b + ring;
      idx.push(a, b, c, b, d, c);
    }
  }
  const capA = N * ring, capB = N * ring + 1;
  pos.set([centers[0].x - 0.003, centers[0].y, 0], capA * 3);
  pos.set([centers[N - 1].x + 0.003, centers[N - 1].y, 0], capB * 3);
  for (let k = 0; k < ring; k++) {
    const k2 = (k + 1) % ring;
    idx.push(capA, k, k2);
    idx.push(capB, (N - 1) * ring + k2, (N - 1) * ring + k);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Garante normais para fora: o centro do topo de uma seção do meio precisa apontar para cima.
  const probe = Math.floor(N / 2) * ring + (H - 1);
  if (g.attributes.normal.getY(probe) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

function stationsBetween(a: number, b: number, n: number): number[] {
  return Array.from({ length: n }, (_, i) => a + (b - a) * (0.5 - 0.5 * Math.cos((Math.PI * i) / (n - 1))));
}

function bodyGeometry(q: CarQuality): BufferGeometry {
  const st = stationsBetween(-LENGTH_HALF, LENGTH_HALF, q.curve * 3);
  for (const ax of [AXLE_REAR, AXLE_FRONT]) for (let i = 0; i <= 28; i++) st.push(ax - ARCH_R - 0.004 + ((2 * ARCH_R + 0.008) * i) / 28);
  st.sort((a, b) => a - b);
  const uniq = st.filter((x, i) => i === 0 || x - st[i - 1] > 1e-4);
  return loft(uniq, (x, out) => {
    const yt = bodyTop(x);
    const yb = Math.max(bodySill(x), archLift(x));
    const w = halfWidth(x);
    const end = clamp01((Math.abs(x) - 1.9) / 0.37);
    section(yb, yt, w * (1 - 0.035 * (1 - end)), w * 0.87, 0.06, 0.2 - 0.06 * end, 0.03, out);
  });
}

export function cabinWidth(x: number): number {
  return halfWidth(x) * 0.86 - 0.02;
}

function cabinGeometry(q: CarQuality): BufferGeometry {
  const st = stationsBetween(CABIN_X0, CABIN_X1, q.curve * 2);
  return loft(st, (x, out) => {
    const yb = bodyTop(x) - 0.03;
    const yt = Math.max(roofLine(x), yb + 0.002);
    const w = cabinWidth(x);
    const h = yt - yb;
    section(yb, yt, w, Math.max(w - 0.17 - h * 0.12, 0.2), 0.0, 0.16, 0.01, out);
  });
}

/** Pneu em torno (perfil arredondado girado), já orientado no eixo Z. */
function tireGeometry(q: CarQuality): BufferGeometry {
  const w = 0.13;
  const pts: Vector2[] = [];
  const r0 = 0.245;
  const steps = 10;
  pts.push(new Vector2(r0, -w));
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * Math.PI;
    pts.push(new Vector2(WHEEL_R - 0.05 + Math.cos(a) * 0.05, Math.sin(a) * w * 0.92));
  }
  pts.push(new Vector2(r0, w));
  const g = new LatheGeometry(pts, q.wheel);
  g.rotateX(Math.PI / 2);
  return g;
}

function wheel(q: CarQuality, m: Record<string, Material>, side: 1 | -1): Group {
  const g = new Group();
  const tire = new Mesh(tireGeometry(q), m.rubber);
  g.add(tire);

  // Disco de freio e pinça laranja (assinatura de cor da marca, discreta).
  const disc = new Mesh(new CylinderGeometry(0.19, 0.19, 0.03, q.wheel), m.disc);
  disc.rotation.x = Math.PI / 2;
  disc.position.z = -0.02 * side;
  g.add(disc);
  const caliper = new Mesh(new BoxGeometry(0.11, 0.16, 0.06), m.caliper);
  caliper.position.set(-0.13, 0.08, 0.0);
  caliper.rotation.z = 0.5;
  g.add(caliper);

  // Aro: tambor escuro + cinco raios duplos usinados + cubo.
  const barrel = new Mesh(new CylinderGeometry(0.248, 0.248, 0.22, q.wheel, 1, true), m.rimDark);
  barrel.rotation.x = Math.PI / 2;
  g.add(barrel);
  const lip = new Mesh(new CylinderGeometry(0.252, 0.252, 0.018, q.wheel, 1, true), m.rim);
  lip.rotation.x = Math.PI / 2;
  lip.position.z = 0.1 * side;
  g.add(lip);
  const spokes = new Group();
  for (let i = 0; i < 5; i++) {
    for (const off of [-0.07, 0.07]) {
      const sp = new Mesh(new BoxGeometry(0.026, 0.215, 0.024), m.rim);
      sp.position.set(0, 0.125, 0);
      const holder = new Group();
      holder.rotation.z = (i / 5) * Math.PI * 2 + off * 1.15;
      holder.add(sp);
      spokes.add(holder);
    }
  }
  spokes.position.z = 0.085 * side;
  g.add(spokes);
  const hub = new Mesh(new CylinderGeometry(0.055, 0.06, 0.04, 24), m.rimDark);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.095 * side;
  g.add(hub);
  return g;
}

export interface CarMaterials {
  paint: MeshPhysicalMaterial;
  glass: MeshPhysicalMaterial;
  head: MeshStandardMaterial;
  tail: MeshStandardMaterial;
  all: Material[];
}

export function createMaterials(lite = false): CarMaterials & { map: Record<string, Material> } {
  // Perfil leve (celulares/GPU modesta): sem verniz (clearcoat), shader bem mais barato.
  const paint = new MeshPhysicalMaterial({
    color: 0x1b2d55,
    metalness: 0.62,
    roughness: 0.32,
    clearcoat: lite ? 0 : 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.1,
  });
  const glass = new MeshPhysicalMaterial({
    color: 0x05080e,
    metalness: 0.2,
    roughness: 0.04,
    clearcoat: lite ? 0 : 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.6,
  });
  const trim = new MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.55, metalness: 0.2 });
  const chrome = new MeshStandardMaterial({ color: 0xc9d1dc, roughness: 0.18, metalness: 1 });
  const rubber = new MeshStandardMaterial({ color: 0x111215, roughness: 0.86, metalness: 0 });
  const rim = new MeshStandardMaterial({ color: 0xaab2bd, roughness: 0.26, metalness: 1 });
  const rimDark = new MeshStandardMaterial({ color: 0x1a1d23, roughness: 0.4, metalness: 0.8 });
  const disc = new MeshStandardMaterial({ color: 0x4a4e55, roughness: 0.35, metalness: 0.9 });
  const caliper = new MeshStandardMaterial({ color: 0xff7000, roughness: 0.35, metalness: 0.2, emissive: 0x401800 });
  const liner = new MeshStandardMaterial({ color: 0x050608, roughness: 1, metalness: 0, side: DoubleSide });
  const head = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xe6f0ff, emissiveIntensity: 0, roughness: 0.2 });
  const tail = new MeshStandardMaterial({ color: 0x400000, emissive: 0xff2414, emissiveIntensity: 0, roughness: 0.3 });
  const map = { paint, glass, trim, chrome, rubber, rim, rimDark, disc, caliper, liner, head, tail };
  return { paint, glass, head, tail, map, all: Object.values(map) };
}

export function createCar(q: CarQuality, mats: ReturnType<typeof createMaterials>): Group {
  const m = mats.map;
  const car = new Group();
  car.name = 'car';

  const body = new Mesh(bodyGeometry(q), m.paint);
  car.add(body);

  const cabin = new Mesh(cabinGeometry(q), m.glass);
  car.add(cabin);

  // Friso cromado na base dos vidros, dos dois lados.
  for (const side of [1, -1] as const) {
    const pts: Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = CABIN_X1 - 0.06 - ((CABIN_X1 - CABIN_X0 - 0.14) * i) / 24;
      pts.push(new Vector3(x, bodyTop(x) - 0.012, (cabinWidth(x) + 0.004) * side));
    }
    car.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 60, 0.007, 6), m.chrome));
  }

  // Faróis e lanterna: pontos projetados sobre a própria carroceria (raycast), levemente para fora.
  body.updateMatrixWorld(true);
  const ray = new Raycaster();
  const onSurface = (front: boolean, y: number, z: number): Vector3 | null => {
    ray.set(new Vector3(front ? 4 : -4, y, z), new Vector3(front ? -1 : 1, 0, 0));
    const hit = ray.intersectObject(body, false)[0];
    if (!hit || !hit.face) return null;
    return hit.point.clone().addScaledVector(hit.face.normal, 0.006);
  };
  const strip = (front: boolean, zs: number[], ys: number[]) => {
    const pts = zs.map((z, i) => onSurface(front, ys[i], z)).filter((p): p is Vector3 => !!p);
    return pts.length > 2 ? new CatmullRomCurve3(pts) : null;
  };
  for (const side of [1, -1]) {
    const head = strip(true, [0.38, 0.5, 0.6, 0.68, 0.74, 0.78].map((z) => z * side), [0.6, 0.605, 0.61, 0.62, 0.635, 0.65]);
    if (head) car.add(new Mesh(new TubeGeometry(head, 40, 0.014, 8), m.head));
    const drl = strip(true, [0.42, 0.55, 0.65, 0.72].map((z) => z * side), [0.565, 0.57, 0.58, 0.595]);
    if (drl) car.add(new Mesh(new TubeGeometry(drl, 30, 0.006, 6), m.head));
  }
  const tailZ = Array.from({ length: 17 }, (_, i) => -0.76 + (1.52 * i) / 16);
  const tail = strip(false, tailZ, tailZ.map(() => 0.79));
  if (tail) car.add(new Mesh(new TubeGeometry(tail, 90, 0.017, 8), m.tail));

  // Fundo e caixas de roda pretas (impede ver a cor da carroceria por dentro dos arcos).
  const floor = new Mesh(new BoxGeometry(4.0, 0.08, WIDTH * 0.84), m.trim);
  floor.position.set(0.04, 0.3, 0);
  car.add(floor);
  for (const ax of [AXLE_REAR, AXLE_FRONT]) {
    const liner = new Mesh(new CylinderGeometry(ARCH_R - 0.01, ARCH_R - 0.01, WIDTH * 0.9, 32, 1, true, Math.PI - 1.5, 3.0), m.liner);
    liner.rotation.x = Math.PI / 2;
    liner.position.set(ax, AXLE_Y, 0);
    car.add(liner);
  }

  // Rodas.
  const wheels = new Group();
  wheels.name = 'wheels';
  for (const ax of [AXLE_REAR, AXLE_FRONT]) {
    for (const side of [1, -1] as const) {
      const w = wheel(q, m, side);
      w.position.set(ax, AXLE_Y, (WIDTH / 2 - 0.15) * side);
      wheels.add(w);
    }
  }
  car.add(wheels);

  car.traverse((o) => {
    if ((o as Mesh).isMesh) o.castShadow = false;
  });
  return car;
}
