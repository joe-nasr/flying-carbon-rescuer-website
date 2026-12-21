/* ==========================================================================
   The Flying Carbon Rescuer — drone3d.js
   Procedural Three.js concept model · 10 inspectable subsystems
   Requires the import map defined in index.html (three@0.160.0).
   ========================================================================== */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const PART_IDS = [
  "frame",
  "mof",
  "fan",
  "coil",
  "water",
  "reactor",
  "agriculture",
  "control",
  "solar",
  "soil",
];

const HIGHLIGHT_GREEN = new THREE.Color(0x3F8F45);
const HIGHLIGHT_SKY = new THREE.Color(0x7CB8E4);
const SKY_PARTS = new Set(["mof", "fan", "coil", "water", "reactor"]);

/* Default hero framing + one camera preset per subsystem. Offsets are relative
   to the look-at target and multiplied by a responsive fit factor at runtime. */
const DEFAULT_VIEW = {
  target: new THREE.Vector3(0, 1.16, 0.02),
  offset: new THREE.Vector3(4.85, 2.45, 6.35),
};

const PART_VIEWS = {
  frame: { target: new THREE.Vector3(0, 1.34, 0.02), offset: new THREE.Vector3(4.75, 2.2, 6.15) },
  mof: { target: new THREE.Vector3(-0.28, 1.16, 0.12), offset: new THREE.Vector3(2.95, 1.35, 4.35) },
  fan: { target: new THREE.Vector3(-0.42, 1.55, 0.74), offset: new THREE.Vector3(2.5, 0.85, 3.95) },
  coil: { target: new THREE.Vector3(-0.28, 1.16, 0.12), offset: new THREE.Vector3(3.55, 1.35, 3.55) },
  water: { target: new THREE.Vector3(-0.95, 1.35, 0.25), offset: new THREE.Vector3(-2.45, 1.2, 4.25) },
  reactor: { target: new THREE.Vector3(0.8, 1.12, 0.25), offset: new THREE.Vector3(2.95, 1.35, 4.05) },
  agriculture: { target: new THREE.Vector3(0.8, 0.72, 0.62), offset: new THREE.Vector3(2.65, 1.15, 3.95) },
  control: { target: new THREE.Vector3(1.02, 1.35, -0.2), offset: new THREE.Vector3(3.45, 0.95, 1.55) },
  solar: { target: new THREE.Vector3(0.02, 1.98, 0.3), offset: new THREE.Vector3(2.7, 2.85, 4.55) },
  soil: { target: new THREE.Vector3(0.02, 0.4, 0.58), offset: new THREE.Vector3(2.55, 1.1, 4.15) },
};

const CHAMBER = Object.freeze({ x: -0.28, z: 0.12, radius: 0.46, centerY: 1.205 });
const FAN_CENTER = Object.freeze({ x: -0.28, y: 1.57, z: 0.775 });

/* ---------- Deterministic RNG so the model looks identical each visit ---------- */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Geometry helpers ---------- */

function addMesh(parent, geometry, material, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (opts.rotation) mesh.rotation.set(opts.rotation[0], opts.rotation[1], opts.rotation[2]);
  if (opts.scale) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  if (opts.quaternion) mesh.quaternion.copy(opts.quaternion);
  mesh.castShadow = opts.castShadow !== undefined ? opts.castShadow : true;
  mesh.receiveShadow = opts.receiveShadow !== undefined ? opts.receiveShadow : true;
  if (opts.renderOrder !== undefined) mesh.renderOrder = opts.renderOrder;
  if (opts.name) mesh.name = opts.name;
  parent.add(mesh);
  return mesh;
}

function addRBox(parent, width, height, depth, radius, material, x, y, z, opts = {}) {
  const geometry = new RoundedBoxGeometry(width, height, depth, opts.segments || 2, radius);
  return addMesh(parent, geometry, material, x, y, z, opts);
}

function addGlass(parent, geometry, material, x = 0, y = 0, z = 0, opts = {}) {
  return addMesh(parent, geometry, material, x, y, z, {
    ...opts,
    castShadow: false,
    receiveShadow: false,
    renderOrder: opts.renderOrder !== undefined ? opts.renderOrder : 3,
  });
}

function addCylinder(parent, radiusTop, radiusBottom, height, material, x, y, z, opts = {}) {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, opts.radialSegments || 24, 1, Boolean(opts.openEnded));
  return addMesh(parent, geometry, material, x, y, z, opts);
}

function addTube(parent, points, radius, material, opts = {}) {
  const vectors = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const closed = Boolean(opts.closed);
  const curve = new THREE.CatmullRomCurve3(vectors, closed, opts.curveType || "centripetal", 0.5);
  const geometry = new THREE.TubeGeometry(curve, opts.segments || 48, radius, opts.radialSegments || 8, closed);
  return addMesh(parent, geometry, material, 0, 0, 0, {
    castShadow: opts.castShadow !== undefined ? opts.castShadow : true,
    receiveShadow: opts.receiveShadow !== undefined ? opts.receiveShadow : true,
    renderOrder: opts.renderOrder,
  });
}

function makeRng(seed) {
  return mulberry32(seed);
}

/* ---------- Shared procedural materials ---------- */

function makeCarbonTexture(renderer) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1a201d";
  ctx.fillRect(0, 0, 128, 128);
  const cell = 16;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const horizontal = (row + col) % 4 < 2;
      const grad = horizontal
        ? ctx.createLinearGradient(col * cell, row * cell, (col + 1) * cell, row * cell)
        : ctx.createLinearGradient(col * cell, row * cell, col * cell, (row + 1) * cell);
      grad.addColorStop(0, "#222a26");
      grad.addColorStop(0.5, "#2d3732");
      grad.addColorStop(1, "#1b221f");
      ctx.fillStyle = grad;
      ctx.fillRect(col * cell, row * cell, cell, cell);
      ctx.fillStyle = "rgba(255,255,255,.045)";
      if (horizontal) ctx.fillRect(col * cell, row * cell, cell, 2);
      else ctx.fillRect(col * cell, row * cell, 2, cell);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.6, 2.6);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function makeGlassMaterial(color, opacity, extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity,
    roughness: 0.08,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35,
    depthWrite: false,
    ...extra,
  });
}

function createResources(renderer) {
  const carbonTexture = makeCarbonTexture(renderer);
  const m = {
    carbon: new THREE.MeshPhysicalMaterial({
      map: carbonTexture,
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.32,
      clearcoat: 0.45,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.8,
    }),
    carbonPlain: new THREE.MeshStandardMaterial({ color: 0x181e1b, roughness: 0.42, metalness: 0.34 }),
    matteBlack: new THREE.MeshStandardMaterial({ color: 0x111614, roughness: 0.62, metalness: 0.24 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0c100e, roughness: 0.95, metalness: 0.02 }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x2b322f, roughness: 0.38, metalness: 0.6 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x3a423f, roughness: 0.3, metalness: 0.86, envMapIntensity: 1.1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xaeb8b6, roughness: 0.26, metalness: 0.92, envMapIntensity: 1.25 }),
    aluminum: new THREE.MeshStandardMaterial({ color: 0xd8dedc, roughness: 0.24, metalness: 0.9, envMapIntensity: 1.25 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc87533, roughness: 0.24, metalness: 0.95, envMapIntensity: 1.4 }),
    copperDark: new THREE.MeshStandardMaterial({ color: 0x9a5626, roughness: 0.32, metalness: 0.9, envMapIntensity: 1.2 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8a33f, roughness: 0.28, metalness: 0.9, envMapIntensity: 1.25 }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x1c6a45, roughness: 0.46, metalness: 0.16 }),
    pcbDark: new THREE.MeshStandardMaterial({ color: 0x113d2a, roughness: 0.5, metalness: 0.2 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf0f1ea, roughness: 0.42, metalness: 0.04 }),
    whitePlastic: new THREE.MeshStandardMaterial({ color: 0xe7eae3, roughness: 0.55, metalness: 0.04 }),
    blackPlastic: new THREE.MeshStandardMaterial({ color: 0x1a1f1d, roughness: 0.58, metalness: 0.12 }),
    sensorBlue: new THREE.MeshStandardMaterial({ color: 0x286c9d, roughness: 0.42, metalness: 0.25 }),
    glassBlue: makeGlassMaterial(0x86bde6, 0.2),
    glassClear: makeGlassMaterial(0xdcf0f6, 0.2),
    glassSeed: makeGlassMaterial(0xe4f2f4, 0.2),
    water: makeGlassMaterial(0x4f9fda, 0.52, { roughness: 0.12, clearcoat: 1, envMapIntensity: 1.1 }),
    acid: makeGlassMaterial(0x5eb4e6, 0.5, { roughness: 0.12, clearcoat: 1, envMapIntensity: 1.1 }),
    acidTank: makeGlassMaterial(0x6ba9dc, 0.22),
    silicone: makeGlassMaterial(0xd9edf4, 0.36, { roughness: 0.3, clearcoat: 0.4 }),
    siliconeBlue: makeGlassMaterial(0x8fc6e9, 0.48, { roughness: 0.28, clearcoat: 0.4 }),
    siliconeWarm: makeGlassMaterial(0xe9c9a4, 0.42, { roughness: 0.34, clearcoat: 0.3 }),
    granuleBlue: new THREE.MeshStandardMaterial({ color: 0x4b98d4, roughness: 0.62, metalness: 0.1 }),
    granuleDeep: new THREE.MeshStandardMaterial({ color: 0x2f79b6, roughness: 0.62, metalness: 0.1 }),
    granulePale: new THREE.MeshStandardMaterial({ color: 0xd5dfd8, roughness: 0.7, metalness: 0.04 }),
    seed: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.02 }),
    ledGreen: new THREE.MeshStandardMaterial({
      color: 0x49e07b,
      emissive: 0x37d96b,
      emissiveIntensity: 2.4,
      roughness: 0.4,
      metalness: 0.1,
    }),
    ledAmber: new THREE.MeshStandardMaterial({
      color: 0xf2b56e,
      emissive: 0xe3933e,
      emissiveIntensity: 1.2,
      roughness: 0.4,
      metalness: 0.1,
    }),
    wireRed: new THREE.MeshStandardMaterial({ color: 0xc94a3d, roughness: 0.55, metalness: 0.15 }),
    wireYellow: new THREE.MeshStandardMaterial({ color: 0xdfae3f, roughness: 0.55, metalness: 0.15 }),
    wireBlue: new THREE.MeshStandardMaterial({ color: 0x3f82c4, roughness: 0.55, metalness: 0.15 }),
    wireWhite: new THREE.MeshStandardMaterial({ color: 0xe4e9e3, roughness: 0.55, metalness: 0.1 }),
    wireGreen: new THREE.MeshStandardMaterial({ color: 0x4a9a55, roughness: 0.55, metalness: 0.15 }),
    wireBlack: new THREE.MeshStandardMaterial({ color: 0x151a18, roughness: 0.6, metalness: 0.15 }),
  };
  m.ledGreen.userData.skipHighlight = true;
  m.ledAmber.userData.skipHighlight = true;
  return { m, textures: { carbonTexture } };
}

/* ---------- PCB artwork texture ---------- */

function makePcbTexture(renderer) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 704;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#145236";
  ctx.fillRect(0, 0, 512, 704);
  const rng = mulberry32(4411);

  // Ground-plane hatching.
  ctx.strokeStyle = "rgba(94, 190, 132, .18)";
  ctx.lineWidth = 2;
  for (let i = -704; i < 512; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 704, 704);
    ctx.stroke();
  }

  // Traces.
  for (let i = 0; i < 34; i += 1) {
    const horizontalFirst = rng() > 0.45;
    let x = 34 + Math.floor(rng() * 14) * 32;
    let y = 38 + Math.floor(rng() * 19) * 32;
    ctx.strokeStyle = rng() > 0.2 ? "rgba(126, 214, 154, .7)" : "rgba(214, 183, 96, .62)";
    ctx.lineWidth = rng() > 0.78 ? 5 : 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (horizontalFirst) {
      const nx = x + (rng() > 0.5 ? 1 : -1) * (48 + Math.floor(rng() * 3) * 32);
      ctx.lineTo(nx, y);
      ctx.lineTo(nx, y + (rng() > 0.5 ? 1 : -1) * (32 + Math.floor(rng() * 2) * 32));
    } else {
      const ny = y + (rng() > 0.5 ? 1 : -1) * (48 + Math.floor(rng() * 3) * 32);
      ctx.lineTo(x, ny);
      ctx.lineTo(x + (rng() > 0.5 ? 1 : -1) * (32 + Math.floor(rng() * 2) * 32), ny);
    }
    ctx.stroke();
  }

  // Pads and vias.
  for (let i = 0; i < 70; i += 1) {
    const x = 22 + Math.floor(rng() * 28) * 17;
    const y = 24 + Math.floor(rng() * 38) * 17;
    ctx.beginPath();
    ctx.arc(x, y, rng() > 0.8 ? 5.5 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = "#d7b356";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = "#12442d";
    ctx.fill();
  }

  // Edge connector fingers along the bottom.
  for (let i = 0; i < 13; i += 1) {
    ctx.fillStyle = i % 2 ? "#d8b458" : "#c69e42";
    ctx.fillRect(56 + i * 31, 664, 19, 28);
  }

  // Silkscreen labels.
  ctx.fillStyle = "rgba(240, 246, 240, .88)";
  ctx.font = "700 19px Inter, Arial, sans-serif";
  ctx.fillText("ESP32 · FLIGHT LOGGER", 78, 52);
  ctx.font = "600 15px Inter, Arial, sans-serif";
  ctx.fillStyle = "rgba(240, 246, 240, .7)";
  ctx.fillText("CO₂  /  DHT22  /  pH  /  AIRFLOW", 78, 76);
  ctx.fillText("REV 01 · ISEF 2027", 34, 626);
  ctx.fillText("PWR 3V3", 372, 626);
  ctx.fillText("J1", 30, 304);
  ctx.fillText("J2", 474, 304);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function addStrut(parent, a, b, radius, material, opts = {}) {
  const start = new THREE.Vector3(a[0], a[1], a[2]);
  const end = new THREE.Vector3(b[0], b[1], b[2]);
  const delta = end.clone().sub(start);
  const length = delta.length();
  const geometry = new THREE.CylinderGeometry(radius, radius, length, opts.radialSegments || 12);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(start).addScaledVector(delta, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = opts.castShadow !== undefined ? opts.castShadow : true;
  mesh.receiveShadow = opts.receiveShadow !== undefined ? opts.receiveShadow : true;
  parent.add(mesh);
  return mesh;
}

function makeLabelTexture(lines, { width = 512, height = 224, bg = "#F5F7F1", ink = "#142019", accent = "#3F8F45" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 18, height);
  ctx.fillStyle = ink;
  ctx.textBaseline = "middle";
  lines.forEach((line, index) => {
    const size = index === 0 ? Math.round(height * 0.19) : Math.round(height * 0.13);
    ctx.font = `${index === 0 ? 800 : 600} ${size}px Inter, Arial, sans-serif`;
    ctx.fillText(line, 46, height * (index === 0 ? 0.34 : 0.34 + index * 0.27));
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/* ==========================================================================
   01 · Frame & Propulsion
   ========================================================================== */

function buildFrame(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "frame";
  const propRotors = [];
  const motorPositions = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];

  // Chamfered carbon top deck.
  const deckShape = new THREE.Shape();
  const deckPts = [
    [-0.6, 0.62], [0.6, 0.62], [0.89, 0.34], [0.89, -0.34],
    [0.6, -0.62], [-0.6, -0.62], [-0.89, -0.34], [-0.89, 0.34],
  ];
  deckShape.moveTo(deckPts[0][0], deckPts[0][1]);
  for (let i = 1; i < deckPts.length; i += 1) deckShape.lineTo(deckPts[i][0], deckPts[i][1]);
  deckShape.closePath();
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 4,
  });
  deckGeo.translate(0, 0, -0.0375);
  deckGeo.rotateX(-Math.PI / 2);
  addMesh(g, deckGeo, m.carbon, 0, 1.9, 0, { name: "carbon-deck" });

  // Under-deck spine, payload tray and carbon cage posts.
  addRBox(g, 1.36, 0.055, 0.94, 0.04, m.carbonPlain, 0, 1.845, 0.02);
  addRBox(g, 2.16, 0.055, 1.28, 0.055, m.carbon, 0, 0.7, 0.03);
  addRBox(g, 0.16, 0.08, 1.18, 0.035, m.carbonPlain, 0, 0.665, 0.03);
  const postPositions = [
    [1.055, 0.585], [-1.055, 0.585], [1.055, -0.555], [-1.055, -0.555],
  ];
  postPositions.forEach(([px, pz]) => {
    addCylinder(g, 0.04, 0.04, 1.16, m.carbonPlain, px, 1.285, pz, { radialSegments: 14 });
    addCylinder(g, 0.055, 0.055, 0.055, m.graphite, px, 1.845, pz, { radialSegments: 14 });
    addCylinder(g, 0.055, 0.055, 0.055, m.graphite, px, 0.745, pz, { radialSegments: 14 });
  });

  // Tapered X arms.
  motorPositions.forEach(([sx, sz]) => {
    const start = new THREE.Vector3(sx * 0.32, 1.9, sz * 0.24);
    const motor = new THREE.Vector3(sx * 2.06, 1.9, sz * 1.52);
    const delta = motor.clone().sub(start);
    const length = delta.length() + 0.16;
    const arm = addRBox(g, 0.165, 0.08, length, 0.032, m.carbon, 0, 0, 0, {
      rotation: [0, Math.atan2(delta.x, delta.z), 0],
    });
    arm.position.copy(start).addScaledVector(delta, 0.5);
    arm.position.y = 1.895;

    // Arm root reinforcement + motor mount.
    addRBox(g, 0.24, 0.095, 0.3, 0.04, m.carbonPlain, sx * 0.72, 1.895, sz * 0.54, {
      rotation: [0, Math.atan2(delta.x, delta.z), 0],
    });
    const mx = sx * 2.06;
    const mz = sz * 1.52;
    addCylinder(g, 0.215, 0.24, 0.08, m.graphite, mx, 1.95, mz, { radialSegments: 28 });
    addCylinder(g, 0.16, 0.16, 0.045, m.darkMetal, mx, 1.995, mz, { radialSegments: 24 });

    // Brushless motor bell.
    addCylinder(g, 0.155, 0.168, 0.2, m.matteBlack, mx, 2.105, mz, { radialSegments: 28 });
    addCylinder(g, 0.171, 0.171, 0.032, m.copper, mx, 2.075, mz, { radialSegments: 28 });
    addCylinder(g, 0.152, 0.152, 0.028, m.graphite, mx, 2.18, mz, { radialSegments: 28 });
    addCylinder(g, 0.034, 0.034, 0.12, m.steel, mx, 2.235, mz, { radialSegments: 16 });

    // Propeller assembly.
    const rotor = new THREE.Group();
    rotor.position.set(mx, 2.285, mz);
    rotor.rotation.y = (sx + sz) * 0.62 + (sx > 0 ? 0.3 : 1.1);
    g.add(rotor);

    addCylinder(rotor, 0.082, 0.072, 0.07, m.matteBlack, 0, 0.012, 0, { radialSegments: 22 });
    addCylinder(rotor, 0.03, 0.04, 0.04, m.steel, 0, 0.065, 0, { radialSegments: 16 });

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.07, -0.045);
    bladeShape.bezierCurveTo(0.26, -0.118, 0.58, -0.112, 0.94, -0.03);
    bladeShape.bezierCurveTo(1.015, 0.004, 0.995, 0.058, 0.9, 0.07);
    bladeShape.bezierCurveTo(0.6, 0.096, 0.28, 0.086, 0.07, 0.052);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 1,
      curveSegments: 10,
    });
    bladeGeo.translate(0, 0, -0.009);
    bladeGeo.rotateX(-Math.PI / 2);

    for (let b = 0; b < 2; b += 1) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = b * Math.PI;
      rotor.add(bladePivot);
      const blade = addMesh(bladePivot, bladeGeo, m.carbonPlain, 0, 0, 0);
      blade.rotation.x = (sx * sz > 0 ? 1 : -1) * 0.17;
      // Rounded tip marker to catch light and make the spin readable.
      addRBox(bladePivot, 0.075, 0.022, 0.13, 0.01, m.graphite, 0.925, 0.006, 0, { rotation: [0.17, 0, 0] });
    }

    propRotors.push({ group: rotor, direction: sx * sz > 0 ? 1 : -1 });

    // Small under-arm navigation marker light.
    const nav = addMesh(g, new THREE.SphereGeometry(0.03, 12, 10), m.ledAmber, mx - sx * 0.19, 1.9, mz + sz * 0.05);
    nav.castShadow = false;
  });

  // Fixed carbon landing skids with rubber tips and grip bands.
  [-1.12, 1.12].forEach((x) => {
    addCylinder(g, 0.064, 0.064, 2.62, m.carbonPlain, x, 0.115, 0.045, {
      radialSegments: 18,
      rotation: [Math.PI / 2, 0, 0],
    });
    [-1.27, 1.36].forEach((z) => {
      addMesh(g, new THREE.SphereGeometry(0.08, 18, 12), m.rubber, x, 0.115, z, { scale: [1, 1, 0.9] });
    });
    [-0.95, -0.78, -0.61, 0.64, 0.81, 0.98].forEach((z) => {
      addMesh(g, new THREE.TorusGeometry(0.067, 0.014, 8, 18), m.rubber, x, 0.115, z);
    });
    [-0.64, 0.62].forEach((z) => {
      addCylinder(g, 0.072, 0.072, 0.075, m.graphite, x, 0.115, z, {
        radialSegments: 16,
        rotation: [Math.PI / 2, 0, 0],
      });
      const towardCenter = -Math.sign(x) * 0.24;
      addStrut(g, [x, 0.13, z], [x + towardCenter, 0.67, z * 0.64], 0.038, m.carbonPlain);
      addStrut(g, [x, 0.13, z], [x + towardCenter, 0.67, z * 0.64 + 0.001], 0.02, m.graphite);
    });
    // Angled skid braces toward front / rear tray.
    addStrut(g, [x, 0.13, 1.0], [x * 0.78, 0.66, 0.57], 0.032, m.carbonPlain);
    addStrut(g, [x, 0.13, -0.92], [x * 0.78, 0.66, -0.52], 0.032, m.carbonPlain);
  });

  // Li-Po pack + BMS under the rear deck.
  const battery = new THREE.Group();
  battery.position.set(0.24, 1.615, -0.62);
  g.add(battery);
  addRBox(battery, 0.74, 0.24, 0.3, 0.065, m.matteBlack, 0, 0, 0);
  addRBox(battery, 0.035, 0.248, 0.306, 0.025, m.sensorBlue, -0.3, 0, 0);
  addRBox(battery, 0.035, 0.248, 0.306, 0.025, m.sensorBlue, 0.3, 0, 0);
  addRBox(battery, 0.44, 0.008, 0.2, 0.004, m.ceramic, 0.01, 0.123, 0.0);
  addRBox(battery, 0.33, 0.02, 0.21, 0.02, m.pcb, 0.1, 0.145, -0.02);
  addRBox(battery, 0.085, 0.03, 0.085, 0.012, m.matteBlack, 0.03, 0.165, 0.0);
  addRBox(battery, 0.038, 0.016, 0.07, 0.008, m.steel, 0.035, 0.186, 0.0);
  addRBox(battery, 0.07, 0.018, 0.055, 0.008, m.whitePlastic, -0.08, 0.162, 0.02);
  const bmsLed = addMesh(battery, new THREE.SphereGeometry(0.014, 10, 8), m.ledGreen, 0.22, 0.168, 0.055);
  bmsLed.castShadow = false;
  // Battery balance leads.
  addTube(battery, [[-0.28, 0.12, 0.02], [-0.38, 0.18, 0.12], [-0.42, 0.5, 0.25], [-0.38, 0.82, 0.38]], 0.012, m.wireRed || m.copper, { segments: 26, radialSegments: 6 });
  addTube(battery, [[-0.26, 0.12, -0.02], [-0.37, 0.19, 0.09], [-0.42, 0.5, 0.22], [-0.39, 0.82, 0.35]], 0.012, m.matteBlack, { segments: 26, radialSegments: 6 });

  g.userData.propRotors = propRotors;
  return g;
}

/* ==========================================================================
   02 · MOF CO₂ Capture Bed (HKUST-1 / ZIF-8)
   ========================================================================== */

function buildMof(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "mof";
  const { x: cx, z: cz, radius: r, centerY: cy } = CHAMBER;
  const shellH = 0.79;

  // Brushed aluminium end caps + dark retaining rings.
  addCylinder(g, 0.505, 0.505, 0.075, m.aluminum, cx, 0.77, cz, { radialSegments: 40 });
  addCylinder(g, 0.505, 0.505, 0.075, m.aluminum, cx, 1.64, cz, { radialSegments: 40 });
  addCylinder(g, 0.514, 0.514, 0.028, m.graphite, cx, 0.818, cz, { radialSegments: 40 });
  addCylinder(g, 0.514, 0.514, 0.028, m.graphite, cx, 1.592, cz, { radialSegments: 40 });
  addCylinder(g, 0.36, 0.36, 0.035, m.darkMetal, cx, 1.695, cz, { radialSegments: 32 });
  addCylinder(g, 0.2, 0.2, 0.025, m.graphite, cx, 1.722, cz, { radialSegments: 28 });
  addCylinder(g, 0.58, 0.58, 0.022, m.graphite, cx, 0.722, cz, { radialSegments: 40 });

  // Translucent blue-tinted pressure shell.
  const shell = addGlass(
    g,
    new THREE.CylinderGeometry(r, r, shellH, 44, 1, true),
    m.glassBlue,
    cx,
    cy,
    cz,
    { renderOrder: 5 }
  );
  shell.name = "mof-glass-shell";

  // Inner perforated core tube.
  addCylinder(g, 0.052, 0.052, 0.74, m.steel, cx, cy, cz, { radialSegments: 20 });
  addCylinder(g, 0.09, 0.09, 0.035, m.graphite, cx, 0.86, cz, { radialSegments: 20 });
  addCylinder(g, 0.09, 0.09, 0.035, m.graphite, cx, 1.552, cz, { radialSegments: 20 });
  for (let i = 0; i < 5; i += 1) {
    addMesh(g, new THREE.TorusGeometry(0.056, 0.012, 8, 18), m.graphite, cx, 0.94 + i * 0.115, cz, {
      rotation: [Math.PI / 2, 0, 0],
    });
  }

  // Porous MOF granule bed (instanced so the payload stays light on mobile).
  const rng = mulberry32(2701);
  const count = 360;
  const granuleGeo = new THREE.IcosahedronGeometry(0.045, 1);
  const granuleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.66, metalness: 0.08, envMapIntensity: 0.65 });
  const granules = new THREE.InstancedMesh(granuleGeo, granuleMat, count);
  granules.castShadow = true;
  granules.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const paletteLow = [new THREE.Color(0x3f8ed0), new THREE.Color(0x2d75b1), new THREE.Color(0x65a9dc)];
  const paletteMid = [new THREE.Color(0x4d9ad4), new THREE.Color(0x84b8dd), new THREE.Color(0xb9d2df)];
  const paletteHigh = [new THREE.Color(0xcbd7d1), new THREE.Color(0xe1e6df), new THREE.Color(0x80aed2)];
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 12) {
    guard += 1;
    const rr = 0.1 + Math.sqrt(rng()) * (0.385 - 0.1);
    const angle = rng() * Math.PI * 2;
    const yy = 0.87 + rng() * 0.665;
    const px = Math.cos(angle) * rr;
    const pz = Math.sin(angle) * rr;
    dummy.position.set(cx + px, yy, cz + pz);
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    const s = 0.82 + rng() * 0.42;
    dummy.scale.set(s, s * (0.85 + rng() * 0.35), s);
    dummy.updateMatrix();
    granules.setMatrixAt(placed, dummy.matrix);
    const level = (yy - 0.87) / 0.665;
    const pal = level < 0.34 ? paletteLow : level < 0.7 ? paletteMid : paletteHigh;
    color.copy(pal[Math.floor(rng() * pal.length)]).offsetHSL(0, 0, (rng() - 0.5) * 0.05);
    granules.setColorAt(placed, color);
    placed += 1;
  }
  granules.count = placed;
  granules.instanceMatrix.needsUpdate = true;
  if (granules.instanceColor) granules.instanceColor.needsUpdate = true;
  g.add(granules);

  // Top retaining mesh ring + bottom support grate.
  [-0.12, -0.04, 0.04, 0.12].forEach((offset) => {
    addMesh(g, new THREE.TorusGeometry(0.31 + offset * 0.25, 0.011, 6, 36), m.darkMetal, cx, 1.552, cz, {
      rotation: [Math.PI / 2, 0, 0],
    });
  });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    addStrut(
      g,
      [cx + Math.cos(a) * 0.08, 1.553, cz + Math.sin(a) * 0.08],
      [cx + Math.cos(a) * 0.4, 1.553, cz + Math.sin(a) * 0.4],
      0.008,
      m.darkMetal,
      { radialSegments: 6 }
    );
  }

  // Thin fill-level tick marks on the glass (front-facing).
  for (let i = 0; i < 5; i += 1) {
    addRBox(g, 0.012, 0.012, 0.045, 0.005, m.whitePlastic, cx + 0.33, 0.92 + i * 0.12, cz + 0.34, {
      rotation: [0, -0.65, 0],
      castShadow: false,
    });
  }

  return g;
}

/* ==========================================================================
   03 · Air Intake Fan & Filter
   ========================================================================== */

function makeFilterTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = "rgba(206, 219, 214, .9)";
  ctx.lineWidth = 2.2;
  for (let i = -128; i < 256; i += 13) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 128);
    ctx.lineTo(i + 128, 0);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.4, 1.4);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildFan(res) {
  const { m, renderer } = res;
  const g = new THREE.Group();
  g.name = "fan";
  const { x, y, z } = FAN_CENTER;

  const casingMat = new THREE.MeshStandardMaterial({
    color: 0xb8c2c0,
    roughness: 0.28,
    metalness: 0.9,
    side: THREE.DoubleSide,
    envMapIntensity: 1.2,
  });

  // Cylindrical intake duct, axis along Z toward the viewer.
  addMesh(g, new THREE.CylinderGeometry(0.232, 0.25, 0.27, 40, 1, true), casingMat, x, y, z, {
    rotation: [Math.PI / 2, 0, 0],
  });
  addMesh(g, new THREE.TorusGeometry(0.222, 0.03, 12, 40), m.aluminum, x, y, z + 0.135);
  addMesh(g, new THREE.TorusGeometry(0.245, 0.022, 10, 40), m.graphite, x, y, z - 0.135);
  addMesh(g, new THREE.TorusGeometry(0.228, 0.016, 10, 40), m.copper, x, y, z - 0.06);

  // Mounting cradle back to the chamber cap.
  addRBox(g, 0.46, 0.07, 0.16, 0.03, m.graphite, x, y - 0.245, z - 0.14);
  addStrut(g, [x - 0.14, y - 0.16, z - 0.13], [x - 0.14, y + 0.16, z - 0.05], 0.022, m.darkMetal, { radialSegments: 8 });
  addStrut(g, [x + 0.14, y - 0.16, z - 0.13], [x + 0.14, y + 0.16, z - 0.05], 0.022, m.darkMetal, { radialSegments: 8 });

  // Dark back plate so the fan reads clearly.
  addMesh(g, new THREE.CircleGeometry(0.212, 36), m.matteBlack, x, y, z - 0.09);

  // Rotating 7-blade impeller.
  const spinner = new THREE.Group();
  spinner.position.set(x, y, z + 0.005);
  g.add(spinner);
  addCylinder(spinner, 0.062, 0.074, 0.12, m.graphite, 0, 0, -0.01, { rotation: [Math.PI / 2, 0, 0], radialSegments: 22 });
  addCylinder(spinner, 0.036, 0.036, 0.03, m.aluminum, 0, 0, 0.06, { rotation: [Math.PI / 2, 0, 0], radialSegments: 18 });
  addMesh(spinner, new THREE.SphereGeometry(0.038, 16, 12), m.darkMetal, 0, 0, 0.078, { scale: [1, 1, 0.55] });
  for (let i = 0; i < 7; i += 1) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / 7) * Math.PI * 2;
    spinner.add(pivot);
    addRBox(pivot, 0.175, 0.075, 0.015, 0.022, m.graphite, 0.118, 0, 0.008, { rotation: [0.5, 0.08, 0] });
  }
  g.userData.fanSpinner = spinner;

  // Protective grille + filter mesh in front of the impeller.
  const meshMat = new THREE.MeshStandardMaterial({
    map: makeFilterTexture(),
    color: 0xdce4df,
    transparent: true,
    alphaTest: 0.22,
    roughness: 0.45,
    metalness: 0.55,
    side: THREE.DoubleSide,
  });
  addMesh(g, new THREE.CircleGeometry(0.215, 36), meshMat, x, y, z + 0.082, { castShadow: false });
  [0.065, 0.13, 0.2].forEach((radius) => {
    addMesh(g, new THREE.TorusGeometry(radius, 0.0085, 8, 36), m.darkMetal, x, y, z + 0.122);
  });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    addStrut(
      g,
      [x, y, z + 0.125],
      [x + Math.cos(a) * 0.222, y + Math.sin(a) * 0.222, z + 0.125],
      0.007,
      m.darkMetal,
      { radialSegments: 6 }
    );
  }
  addMesh(g, new THREE.TorusGeometry(0.21, 0.022, 10, 40), m.aluminum, x, y, z + 0.14);

  // Tiny airflow sensor vane on the side of the duct.
  addRBox(g, 0.07, 0.11, 0.09, 0.022, m.sensorBlue, x - 0.265, y + 0.01, z + 0.01);
  addCylinder(g, 0.018, 0.018, 0.06, m.steel, x - 0.31, y + 0.01, z + 0.01, { rotation: [0, 0, Math.PI / 2], radialSegments: 12 });
  addTube(g, [[x - 0.29, y + 0.015, z - 0.02], [x - 0.34, y + 0.06, z - 0.1], [x - 0.3, y + 0.02, z - 0.24]], 0.011, m.wireBlack, {
    segments: 20,
    radialSegments: 6,
  });

  return g;
}

/* ==========================================================================
   04 · Thermal Desorption Heating Coil (NiCr)
   ========================================================================== */

function buildCoil(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "coil";
  const { x: cx, z: cz } = CHAMBER;
  const helixRadius = 0.545;
  const startAngle = Math.PI * 0.94;
  const turns = 5.1;
  const yStart = 0.868;
  const yEnd = 1.475;
  const samples = 150;

  const helixPoint = (t) => {
    const angle = startAngle + t * turns * Math.PI * 2;
    return new THREE.Vector3(
      cx + Math.cos(angle) * helixRadius,
      yStart + (yEnd - yStart) * t,
      cz + Math.sin(angle) * helixRadius
    );
  };

  const points = [];
  for (let i = 0; i <= samples; i += 1) points.push(helixPoint(i / samples));
  const helixCurve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.5);
  addMesh(g, new THREE.TubeGeometry(helixCurve, 360, 0.029, 9, false), m.copper, 0, 0, 0, {
    name: "nicr-helix",
  });

  // Second thin return winding gives the coil a tightly wound, engineered read.
  const innerPoints = [];
  for (let i = 0; i <= 110; i += 1) {
    const t = i / 110;
    const angle = startAngle + 0.42 + t * (turns - 0.35) * Math.PI * 2;
    innerPoints.push(new THREE.Vector3(cx + Math.cos(angle) * (helixRadius - 0.062), yStart + 0.035 + (yEnd - yStart - 0.06) * t, cz + Math.sin(angle) * (helixRadius - 0.062)));
  }
  const innerCurve = new THREE.CatmullRomCurve3(innerPoints, false, "centripetal", 0.5);
  addMesh(g, new THREE.TubeGeometry(innerCurve, 280, 0.019, 8, false), m.copperDark, 0, 0, 0);

  // Ceramic terminal block mounted on the rear-right payload tray.
  const bx = 0.42;
  const by = 1.2;
  const bz = -0.44;
  addRBox(g, 0.11, 0.42, 0.18, 0.03, m.ceramic, bx, by, bz);
  addRBox(g, 0.14, 0.035, 0.21, 0.012, m.copper, bx, by + 0.19, bz);
  addRBox(g, 0.14, 0.035, 0.21, 0.012, m.copper, bx, by - 0.19, bz);
  [-1, 1].forEach((side) => {
    addCylinder(g, 0.03, 0.03, 0.06, m.steel, bx + 0.085, by + side * 0.19, bz, {
      rotation: [0, 0, Math.PI / 2],
      radialSegments: 14,
    });
    addCylinder(g, 0.014, 0.014, 0.018, m.graphite, bx + 0.12, by + side * 0.19, bz, {
      rotation: [0, 0, Math.PI / 2],
      radialSegments: 10,
    });
  });
  // Terminal block stand-off to the carbon tray.
  addStrut(g, [bx, by - 0.21, bz], [bx, 0.725, bz], 0.026, m.graphite, { radialSegments: 12 });
  addRBox(g, 0.15, 0.03, 0.2, 0.012, m.graphite, bx, 0.735, bz);

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  // Upper lead: helix end arcs over the rear of the chamber to the top lug.
  addTube(
    g,
    [
      [lastPoint.x, lastPoint.y, lastPoint.z],
      [lastPoint.x + 0.05, lastPoint.y + 0.075, lastPoint.z - 0.2],
      [-0.35, 1.6, -0.45],
      [0.05, 1.555, -0.455],
      [0.34, 1.47, -0.46],
      [bx, by + 0.235, bz],
    ],
    0.025,
    m.copper,
    { segments: 60, radialSegments: 8 }
  );
  // Lower lead: helix start drops and runs along the rear tray to the bottom lug.
  addTube(
    g,
    [
      [firstPoint.x, firstPoint.y, firstPoint.z],
      [firstPoint.x - 0.05, firstPoint.y - 0.035, firstPoint.z - 0.16],
      [-0.86, 0.83, 0.03],
      [-0.8, 0.785, -0.25],
      [-0.52, 0.755, -0.43],
      [-0.15, 0.75, -0.46],
      [0.2, 0.795, -0.46],
      [0.38, 0.9, -0.46],
      [bx, by - 0.235, bz],
    ],
    0.025,
    m.copper,
    { segments: 68, radialSegments: 8 }
  );

  // Temperature sensor probe (mineral-insulated RTD) entering the chamber
  // on the rear-left shoulder, clear of the coil winding.
  const rt = (radius) => [
    cx + Math.cos(Math.PI * 1.14) * radius,
    1.525,
    cz + Math.sin(Math.PI * 1.14) * radius,
  ];
  addStrut(g, rt(0.41), rt(0.74), 0.024, m.steel, { radialSegments: 14 });
  addStrut(g, rt(0.7), rt(0.81), 0.036, m.ceramic, { radialSegments: 14 });
  addStrut(g, rt(0.79), rt(0.87), 0.042, m.copper, { radialSegments: 14 });
  addStrut(g, rt(0.455), rt(0.475), 0.03, m.copper, { radialSegments: 14 });
  const ferrule = rt(0.88);
  addTube(
    g,
    [
      [ferrule[0], ferrule[1], ferrule[2]],
      [-1.075, 1.44, -0.3],
      [-1.0, 1.27, -0.46],
      [-0.78, 1.12, -0.535],
      [-0.3, 1.08, -0.545],
      [0.12, 1.1, -0.545],
      [0.37, 1.13, -0.535],
    ],
    0.012,
    m.wireRed,
    { segments: 56, radialSegments: 6, castShadow: false }
  );
  addTube(
    g,
    [
      [ferrule[0] + 0.01, ferrule[1] - 0.015, ferrule[2] - 0.01],
      [-1.06, 1.41, -0.32],
      [-0.985, 1.25, -0.475],
      [-0.78, 1.1, -0.55],
      [-0.3, 1.06, -0.56],
      [0.12, 1.08, -0.56],
      [0.44, 1.1, -0.545],
    ],
    0.011,
    m.wireYellow,
    { segments: 56, radialSegments: 6, castShadow: false }
  );

  // Three inconel stand-off clips holding the winding to the chamber.
  [0.985, 1.17, 1.36].forEach((yy, index) => {
    const angle = startAngle + (index * 1.7 + 0.8);
    const px = cx + Math.cos(angle) * 0.582;
    const pz = cz + Math.sin(angle) * 0.582;
    addRBox(g, 0.035, 0.05, 0.11, 0.014, m.graphite, px, yy, pz, { rotation: [0, -angle, 0] });
  });

  return g;
}

/* ==========================================================================
   05 · Peltier Condenser & Water Reservoir
   ========================================================================== */

function buildWater(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "water";

  const tx = -0.975;
  const tz = 0.36;

  // Clean-water reservoir: translucent tank + visible water volume.
  addGlass(g, new RoundedBoxGeometry(0.245, 0.58, 0.34, 3, 0.045), m.glassBlue, tx, 1.06, tz, { renderOrder: 6 });
  addRBox(g, 0.195, 0.49, 0.29, 0.032, m.water, tx, 0.99, tz, { castShadow: false, renderOrder: 2 });
  addRBox(g, 0.275, 0.055, 0.37, 0.03, m.aluminum, tx, 1.385, tz);
  addRBox(g, 0.275, 0.045, 0.37, 0.025, m.graphite, tx, 0.745, tz);
  addCylinder(g, 0.038, 0.038, 0.035, m.sensorBlue, tx - 0.06, 1.428, tz - 0.08, { radialSegments: 18 });
  addCylinder(g, 0.052, 0.052, 0.012, m.darkMetal, tx - 0.06, 1.451, tz - 0.08, { radialSegments: 18 });
  // Vertical retaining rails on the tank corners.
  [-1, 1].forEach((side) => {
    addRBox(g, 0.022, 0.6, 0.03, 0.01, m.graphite, tx + side * 0.125, 1.06, tz + 0.155);
  });
  // Sight-glass level marks.
  [1.18, 1.08, 0.98, 0.88].forEach((yy) => {
    addRBox(g, 0.07, 0.012, 0.012, 0.005, m.whitePlastic, tx - 0.035, yy, tz + 0.174, { castShadow: false });
  });

  // Peltier condenser stack above / behind the tank.
  const px = -0.975;
  const pz = 0.2;
  addRBox(g, 0.3, 0.03, 0.3, 0.028, m.ceramic, px, 1.585, pz);
  addRBox(g, 0.25, 0.075, 0.25, 0.03, m.aluminum, px, 1.54, pz);
  addRBox(g, 0.322, 0.022, 0.322, 0.02, m.copper, px, 1.605, pz);
  addRBox(g, 0.332, 0.03, 0.332, 0.02, m.darkMetal, px, 1.635, pz);
  for (let i = 0; i < 7; i += 1) {
    addRBox(g, 0.023, 0.135, 0.31, 0.008, m.graphite, px - 0.135 + i * 0.045, 1.705, pz);
  }

  // 40 mm-class axial fan mounted on the front of the heat sink.
  const fanZ = pz + 0.2;
  addRBox(g, 0.21, 0.024, 0.04, 0.01, m.darkMetal, px, 1.705 + 0.098, fanZ);
  addRBox(g, 0.21, 0.024, 0.04, 0.01, m.darkMetal, px, 1.705 - 0.098, fanZ);
  addRBox(g, 0.024, 0.2, 0.04, 0.01, m.darkMetal, px - 0.098, 1.705, fanZ);
  addRBox(g, 0.024, 0.2, 0.04, 0.01, m.darkMetal, px + 0.098, 1.705, fanZ);
  addMesh(g, new THREE.TorusGeometry(0.082, 0.012, 8, 28), m.graphite, px, 1.705, fanZ + 0.018);
  const waterFan = new THREE.Group();
  waterFan.position.set(px, 1.705, fanZ + 0.016);
  g.add(waterFan);
  addCylinder(waterFan, 0.03, 0.036, 0.04, m.graphite, 0, 0, 0, { rotation: [Math.PI / 2, 0, 0], radialSegments: 16 });
  for (let i = 0; i < 5; i += 1) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / 5) * Math.PI * 2;
    waterFan.add(pivot);
    addRBox(pivot, 0.082, 0.036, 0.01, 0.014, m.graphite, 0.055, 0, 0, { rotation: [0.45, 0, 0] });
  }
  g.userData.waterFan = waterFan;

  // Peltier power leads.
  addTube(g, [[px + 0.1, 1.585, pz - 0.12], [px + 0.2, 1.6, pz - 0.3], [px + 0.27, 1.52, pz - 0.48]], 0.011, m.wireRed, {
    segments: 22,
    radialSegments: 6,
    castShadow: false,
  });
  addTube(g, [[px + 0.07, 1.585, pz - 0.12], [px + 0.18, 1.58, pz - 0.3], [px + 0.25, 1.5, pz - 0.48]], 0.011, m.wireBlack, {
    segments: 22,
    radialSegments: 6,
    castShadow: false,
  });

  // Condensate feed to tank + reservoir outlet toward the pump.
  addTube(
    g,
    [
      [px, 1.505, pz + 0.02],
      [px + 0.01, 1.475, pz + 0.1],
      [tx + 0.02, 1.44, tz - 0.06],
      [tx - 0.05, 1.415, tz - 0.075],
    ],
    0.02,
    m.siliconeBlue,
    { segments: 28, radialSegments: 8, castShadow: false }
  );
  addCylinder(g, 0.03, 0.03, 0.045, m.darkMetal, tx - 0.05, 1.424, tz - 0.085, { radialSegments: 14 });
  addTube(
    g,
    [
      [tx + 0.125, 0.86, tz - 0.03],
      [tx + 0.22, 0.8, tz - 0.02],
      [-0.69, 0.77, 0.46],
      [-0.42, 0.75, 0.56],
      [-0.2, 0.77, 0.6],
    ],
    0.021,
    m.silicone,
    { segments: 44, radialSegments: 8, castShadow: false }
  );
  addCylinder(g, 0.033, 0.033, 0.06, m.graphite, tx + 0.128, 0.86, tz - 0.03, { rotation: [0, 0, Math.PI / 2], radialSegments: 14 });

  return g;
}

/* ==========================================================================
   06 · Micro-Reactor & Carbonic Acid Tank
   ========================================================================== */

function buildReactor(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "reactor";

  const rx = 0.62;
  const rz = 0.48;

  // Gas-liquid mixing chamber.
  addGlass(g, new THREE.CylinderGeometry(0.155, 0.155, 0.44, 30, 1, true), m.glassClear, rx, 1.08, rz, { renderOrder: 6 });
  addGlass(g, new THREE.CylinderGeometry(0.128, 0.128, 0.27, 26), m.acid, rx, 0.995, rz, { renderOrder: 2, castShadow: false });
  addCylinder(g, 0.185, 0.185, 0.065, m.aluminum, rx, 1.335, rz, { radialSegments: 32 });
  addCylinder(g, 0.185, 0.185, 0.055, m.graphite, rx, 0.835, rz, { radialSegments: 32 });
  addMesh(g, new THREE.TorusGeometry(0.161, 0.014, 10, 34), m.copper, rx, 1.13, rz, { rotation: [Math.PI / 2, 0, 0] });
  addMesh(g, new THREE.TorusGeometry(0.161, 0.014, 10, 34), m.copper, rx, 1.21, rz, { rotation: [Math.PI / 2, 0, 0] });
  // Guard cage rods around the glass.
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addStrut(
      g,
      [rx + Math.cos(a) * 0.173, 0.86, rz + Math.sin(a) * 0.173],
      [rx + Math.cos(a) * 0.173, 1.31, rz + Math.sin(a) * 0.173],
      0.012,
      m.graphite,
      { radialSegments: 8 }
    );
  }

  // pH probe entering the liquid from the top cap.
  addCylinder(g, 0.025, 0.025, 0.33, m.steel, rx + 0.075, 1.235, rz - 0.03, { rotation: [0, 0, -0.12], radialSegments: 14 });
  addCylinder(g, 0.042, 0.042, 0.06, m.sensorBlue, rx + 0.095, 1.393, rz - 0.03, { rotation: [0, 0, -0.12], radialSegments: 18 });
  addCylinder(g, 0.033, 0.033, 0.05, m.ceramic, rx + 0.061, 1.165, rz - 0.03, { rotation: [0, 0, -0.12], radialSegments: 14 });
  addTube(
    g,
    [
      [rx + 0.11, 1.41, rz - 0.03],
      [rx + 0.2, 1.52, rz - 0.08],
      [rx + 0.28, 1.6, rz - 0.24],
      [rx + 0.36, 1.64, rz - 0.46],
    ],
    0.012,
    m.wireBlack,
    { segments: 26, radialSegments: 6, castShadow: false }
  );

  // Gas inlet line from capture chamber to the mixing cell.
  addCylinder(g, 0.045, 0.045, 0.06, m.darkMetal, rx - 0.025, 1.378, rz + 0.05, { radialSegments: 16 });
  addTube(
    g,
    [
      [CHAMBER.x + 0.27, 1.53, CHAMBER.z + 0.4],
      [CHAMBER.x + 0.55, 1.53, CHAMBER.z + 0.52],
      [0.18, 1.52, 0.62],
      [0.42, 1.45, 0.57],
      [rx - 0.02, 1.39, rz + 0.04],
    ],
    0.026,
    m.silicone,
    { segments: 46, radialSegments: 9, castShadow: false }
  );
  addCylinder(g, 0.04, 0.04, 0.07, m.graphite, CHAMBER.x + 0.27, 1.53, CHAMBER.z + 0.4, { rotation: [0.25, 0.2, Math.PI / 2], radialSegments: 14 });

  // Carbonic-acid storage tank at the right front corner.
  const ax = 0.955;
  const az = 0.06;
  addGlass(g, new RoundedBoxGeometry(0.31, 0.64, 0.31, 3, 0.055), m.acidTank, ax, 1.08, az, { renderOrder: 6 });
  addRBox(g, 0.25, 0.5, 0.25, 0.045, m.acid, ax, 0.99, az, { castShadow: false, renderOrder: 2 });
  addRBox(g, 0.34, 0.055, 0.34, 0.035, m.aluminum, ax, 1.415, az);
  addRBox(g, 0.34, 0.05, 0.34, 0.03, m.graphite, ax, 0.735, az);
  addCylinder(g, 0.045, 0.035, 0.045, m.sensorBlue, ax, 1.462, az);
  addMesh(g, new THREE.TorusGeometry(0.048, 0.011, 8, 22), m.copper, ax, 1.433, az, { rotation: [Math.PI / 2, 0, 0] });
  // Vertical corner rails on the acid tank.
  [-1, 1].forEach((side) => {
    addRBox(g, 0.026, 0.66, 0.032, 0.012, m.graphite, ax + side * 0.155, 1.08, az + side * 0.145);
  });

  // Tank label.
  const labelTex = makeLabelTexture(["H₂CO₃ · pH 5–6", "CARBONIC-ACID TANK"], {
    width: 512,
    height: 180,
    bg: "#F7F9F4",
    ink: "#12251A",
    accent: "#3F8F45",
  });
  const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, toneMapped: false });
  addMesh(g, new THREE.PlaneGeometry(0.21, 0.077), labelMat, ax - 0.005, 1.085, az + 0.157, { castShadow: false, receiveShadow: false });

  // Reactor outlet to storage tank.
  addCylinder(g, 0.036, 0.036, 0.06, m.graphite, rx + 0.16, 1.105, rz + 0.015, { rotation: [0, 0, Math.PI / 2], radialSegments: 14 });
  addTube(
    g,
    [
      [rx + 0.17, 1.105, rz + 0.01],
      [rx + 0.25, 1.1, rz + 0.05],
      [ax - 0.13, 1.16, az + 0.09],
      [ax - 0.06, 1.32, az + 0.07],
      [ax - 0.02, 1.4, az + 0.045],
    ],
    0.023,
    m.siliconeBlue,
    { segments: 36, radialSegments: 9, castShadow: false }
  );
  addCylinder(g, 0.038, 0.038, 0.035, m.graphite, ax - 0.07, 1.405, az + 0.065, { radialSegments: 14 });

  // Rising CO₂ bubbles inside the mixing cell.
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0xb6e3ff,
    emissive: 0x4aa8de,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const bubbleGeo = new THREE.SphereGeometry(1, 10, 8);
  const bubbles = [];
  const bubbleCount = 9;
  for (let i = 0; i < bubbleCount; i += 1) {
    const radius = 0.014 + (i % 3) * 0.006;
    const mesh = addMesh(g, bubbleGeo, bubbleMat, rx, 0.9, rz, {
      castShadow: false,
      receiveShadow: false,
      renderOrder: 4,
      scale: [radius, radius, radius],
    });
    bubbles.push({
      mesh,
      baseX: rx + (Math.sin(i * 12.3) * 0.075),
      baseZ: rz + (Math.cos(i * 7.7) * 0.075),
      phase: i / bubbleCount,
      speed: 0.11 + (i % 4) * 0.025,
      radius,
      tilt: i * 0.8,
    });
  }
  g.userData.bubbles = bubbles;

  return g;
}

/* ==========================================================================
   07 · Micro-Pump, Spray Nozzle & Seed Dispenser
   ========================================================================== */

function buildAgriculture(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "agriculture";

  /* ---- Transparent legume seed hopper ---- */
  const hx = 0.94;
  const hy = 1.0;
  const hz = 0.565;
  addGlass(g, new RoundedBoxGeometry(0.31, 0.48, 0.4, 3, 0.055), m.glassSeed, hx, hy, hz, { renderOrder: 7 });
  addRBox(g, 0.345, 0.04, 0.44, 0.03, m.graphite, hx, 1.255, hz);
  addRBox(g, 0.33, 0.032, 0.42, 0.025, m.aluminum, hx, 0.75, hz);
  // Corner metal edge strips.
  [-1, 1].forEach((sx) => {
    addRBox(g, 0.022, 0.49, 0.028, 0.01, m.graphite, hx + sx * 0.155, hy, hz + 0.2);
  });

  // Funnel + dispenser below the hopper.
  addCylinder(g, 0.135, 0.065, 0.145, m.graphite, hx, 0.665, hz, { radialSegments: 26 });
  addCylinder(g, 0.045, 0.045, 0.11, m.darkMetal, hx, 0.565, hz, { radialSegments: 18 });
  addRBox(g, 0.16, 0.13, 0.15, 0.03, m.sensorBlue, hx, 0.475, hz);
  addRBox(g, 0.11, 0.045, 0.05, 0.015, m.whitePlastic, hx, 0.475, hz + 0.085);
  addCylinder(g, 0.03, 0.03, 0.09, m.steel, hx + 0.095, 0.475, hz, { rotation: [0, 0, Math.PI / 2], radialSegments: 14 });
  // Seed drop tube curving forward to the right skid line.
  addTube(
    g,
    [
      [hx, 0.44, hz + 0.04],
      [hx + 0.03, 0.39, hz + 0.13],
      [hx + 0.1, 0.34, hz + 0.24],
      [hx + 0.14, 0.29, hz + 0.3],
    ],
    0.03,
    m.siliconeWarm,
    { segments: 26, radialSegments: 10, castShadow: false }
  );
  addCylinder(g, 0.043, 0.037, 0.06, m.darkMetal, hx + 0.15, 0.28, hz + 0.305, { rotation: [0.95, 0, -0.25], radialSegments: 18 });
  addMesh(g, new THREE.TorusGeometry(0.039, 0.011, 8, 22), m.sensorBlue, hx + 0.15, 0.28, hz + 0.305, { rotation: [0.95, 0, -0.25] });

  // Legume seed fill (beans / lentils).
  const rng = mulberry32(8127);
  const seedCount = 78;
  const seedGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const seedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.02 });
  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
  seeds.castShadow = true;
  seeds.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const seedColor = new THREE.Color();
  const seedPalette = [0xd9b98a, 0xe3c89f, 0xcfae7f, 0xe8d4ae, 0xc69d6d, 0xb98e5e];
  let placed = 0;
  let guard = 0;
  while (placed < seedCount && guard < seedCount * 16) {
    guard += 1;
    const yy = 0.775 + Math.pow(rng(), 1.35) * 0.255;
    const fillRatio = (yy - 0.775) / 0.255;
    const maxSpanX = 0.125 - fillRatio * 0.018;
    const maxSpanZ = 0.17 - fillRatio * 0.02;
    const px = hx + (rng() * 2 - 1) * maxSpanX;
    const pz = hz + (rng() * 2 - 1) * maxSpanZ;
    dummy.position.set(px, yy, pz);
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    dummy.scale.set(0.9 + rng() * 0.35, 0.6 + rng() * 0.22, 0.65 + rng() * 0.25);
    dummy.updateMatrix();
    seeds.setMatrixAt(placed, dummy.matrix);
    seedColor.setHex(seedPalette[Math.floor(rng() * seedPalette.length)]).offsetHSL(0, 0, (rng() - 0.5) * 0.06);
    seeds.setColorAt(placed, seedColor);
    placed += 1;
  }
  seeds.count = placed;
  seeds.instanceMatrix.needsUpdate = true;
  if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
  g.add(seeds);

  // Hopper label.
  const hopperLabel = makeLabelTexture(["LEGUME SEEDS", "BEANS · LENTILS"], {
    width: 512,
    height: 172,
    bg: "#F6F8F2",
    ink: "#13231A",
    accent: "#C87533",
  });
  addMesh(g, new THREE.PlaneGeometry(0.22, 0.074), new THREE.MeshBasicMaterial({ map: hopperLabel, toneMapped: false }), hx, 1.155, hz + 0.2005, {
    castShadow: false,
    receiveShadow: false,
  });

  /* ---- Peristaltic micro-pump ---- */
  const px = 0.37;
  const py = 0.85;
  const pz = 0.58;
  addRBox(g, 0.19, 0.19, 0.13, 0.035, m.graphite, px, py - 0.005, pz - 0.075);
  addRBox(g, 0.15, 0.15, 0.012, 0.02, m.carbonPlain, px, py - 0.005, pz - 0.146);
  addCylinder(g, 0.103, 0.103, 0.085, m.whitePlastic, px, py, pz + 0.015, { rotation: [Math.PI / 2, 0, 0], radialSegments: 30 });
  addMesh(g, new THREE.TorusGeometry(0.104, 0.025, 12, 32), m.glassClear, px, py, pz + 0.045);
  addCylinder(g, 0.035, 0.039, 0.085, m.copper, px, py, pz + 0.05, { rotation: [Math.PI / 2, 0, 0], radialSegments: 20 });
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    addCylinder(g, 0.018, 0.018, 0.06, m.graphite, px + Math.cos(a) * 0.055, py + Math.sin(a) * 0.055, pz + 0.058, {
      rotation: [Math.PI / 2, 0, 0],
      radialSegments: 12,
    });
  }
  addMesh(g, new THREE.CircleGeometry(0.097, 30), m.glassClear, px, py, pz + 0.09, { castShadow: false, renderOrder: 6 });
  addCylinder(g, 0.022, 0.022, 0.075, m.aluminum, px + 0.085, py + 0.075, pz + 0.02, { rotation: [0, 0, Math.PI / 2], radialSegments: 14 });

  // Pump inlet / outlet tubes.
  addTube(
    g,
    [
      [-0.2, 0.77, 0.6],
      [0.0, 0.81, 0.64],
      [0.19, 0.825, 0.63],
      [px - 0.1, py + 0.01, pz + 0.04],
      [px - 0.055, py + 0.02, pz + 0.06],
    ],
    0.02,
    m.siliconeBlue,
    { segments: 34, radialSegments: 8, castShadow: false }
  );
  addTube(
    g,
    [
      [px + 0.04, py - 0.075, pz + 0.07],
      [px + 0.09, py - 0.16, pz + 0.15],
      [px + 0.15, 0.54, 0.78],
      [px + 0.24, 0.4, 0.8],
      [0.58, 0.37, 0.8],
    ],
    0.02,
    m.siliconeBlue,
    { segments: 40, radialSegments: 8, castShadow: false }
  );

  /* ---- Spray manifold + three nozzles under the payload ---- */
  addCylinder(g, 0.027, 0.027, 1.14, m.siliconeBlue, -0.01, 0.37, 0.8, { rotation: [0, 0, Math.PI / 2], radialSegments: 16 });
  addCylinder(g, 0.034, 0.034, 0.045, m.graphite, -0.585, 0.37, 0.8, { rotation: [0, 0, Math.PI / 2], radialSegments: 16 });
  addCylinder(g, 0.034, 0.034, 0.045, m.graphite, 0.575, 0.37, 0.8, { rotation: [0, 0, Math.PI / 2], radialSegments: 16 });
  // Manifold brackets tying it back to the payload tray.
  [-0.34, 0.34].forEach((bx) => {
    addStrut(g, [bx, 0.385, 0.79], [bx, 0.68, 0.615], 0.023, m.graphite, { radialSegments: 10 });
    addRBox(g, 0.07, 0.05, 0.11, 0.018, m.darkMetal, bx, 0.685, 0.61);
    addCylinder(g, 0.034, 0.034, 0.055, m.graphite, bx, 0.37, 0.8, { rotation: [0, 0, Math.PI / 2], radialSegments: 14 });
  });

  [-0.5, 0.0, 0.5].forEach((nx) => {
    addCylinder(g, 0.023, 0.023, 0.075, m.graphite, nx, 0.335, 0.8, { radialSegments: 16 });
    addCylinder(g, 0.038, 0.038, 0.05, m.darkMetal, nx, 0.305, 0.8, { radialSegments: 18 });
    addCylinder(g, 0.034, 0.014, 0.055, m.graphite, nx, 0.27, 0.8, { radialSegments: 18 });
    addMesh(g, new THREE.TorusGeometry(0.032, 0.01, 8, 20), m.sensorBlue, nx, 0.325, 0.8, { rotation: [Math.PI / 2, 0, 0] });
    addCylinder(g, 0.011, 0.011, 0.018, m.whitePlastic, nx, 0.242, 0.8, { radialSegments: 12 });
  });

  return g;
}

/* ==========================================================================
   08 · ESP32 / Arduino Control Board & Sensors
   ========================================================================== */

function buildControl(res) {
  const { m, renderer } = res;
  const g = new THREE.Group();
  g.name = "control";

  const bx = 1.08;
  const by = 1.36;
  const bz = -0.22;
  const ez = bz;

  /* ---------- PCB facing +X ---------- */
  const pcbFaceMat = new THREE.MeshStandardMaterial({
    map: makePcbTexture(renderer),
    roughness: 0.46,
    metalness: 0.18,
    envMapIntensity: 0.9,
  });
  addMesh(
    g,
    new THREE.BoxGeometry(0.62, 0.86, 0.032),
    [m.pcbDark, m.pcbDark, m.pcbDark, m.pcbDark, pcbFaceMat, m.pcbDark],
    bx, by, bz,
    { rotation: [0, Math.PI / 2, 0], name: "pcb" }
  );

  // Mounting: hangers from the under-deck + lower tray braces (behind board).
  [-0.45, 0.01].forEach((mz) => {
    addRBox(g, 0.17, 0.045, 0.075, 0.02, m.carbonPlain, 0.985, 1.885, mz);
    addStrut(g, [1.035, 1.87, mz], [1.035, 1.72, mz], 0.024, m.graphite, { radialSegments: 10 });
    addCylinder(g, 0.03, 0.03, 0.065, m.graphite, 1.04, 1.72, mz, { rotation: [0, 0, Math.PI / 2], radialSegments: 14 });
    addCylinder(g, 0.02, 0.02, 0.012, m.steel, 1.1, 1.72, mz, { rotation: [0, 0, Math.PI / 2], radialSegments: 12 });
    addStrut(g, [1.0, 0.735, mz], [1.035, 0.985, mz], 0.022, m.carbonPlain, { radialSegments: 10 });
    addRBox(g, 0.11, 0.028, 0.075, 0.012, m.graphite, 1.0, 0.741, mz);
  });

  /* ---------- ESP32-WROOM dev board ---------- */
  addRBox(g, 0.24, 0.46, 0.036, 0.018, m.matteBlack, 1.115, 1.5, ez);
  addRBox(g, 0.2, 0.1, 0.022, 0.012, m.pcbDark, 1.12, 1.705, ez);
  [-0.06, -0.03, 0, 0.03, 0.06].forEach((dz, index) => {
    addRBox(g, 0.012, index % 2 === 0 ? 0.082 : 0.066, 0.014, 0.004, m.gold, 1.133, 1.705, ez + dz);
    if (index < 4) addRBox(g, 0.012, 0.014, 0.03, 0.004, m.gold, 1.133, index % 2 === 0 ? 1.746 : 1.738, ez + dz + 0.015);
  });
  addRBox(g, 0.195, 0.26, 0.058, 0.02, m.steel, 1.137, 1.468, ez);
  const shieldLabel = makeLabelTexture(["ESP32", "WROOM-32E"], {
    width: 320, height: 170, bg: "#C8D0CC", ink: "#1D2822", accent: "#3F8F45",
  });
  addMesh(g, new THREE.PlaneGeometry(0.15, 0.08), new THREE.MeshBasicMaterial({ map: shieldLabel, toneMapped: false }), 1.1675, 1.472, ez, {
    rotation: [0, Math.PI / 2, 0], castShadow: false, receiveShadow: false,
  });
  // Pin headers along both long sides.
  [-1, 1].forEach((side) => {
    const hz = ez + side * 0.132;
    addRBox(g, 0.034, 0.42, 0.026, 0.008, m.matteBlack, 1.12, 1.47, hz);
    addRBox(g, 0.012, 0.38, 0.009, 0.003, m.gold, 1.139, 1.47, hz);
  });
  // USB connector + EN / BOOT buttons.
  addRBox(g, 0.075, 0.055, 0.1, 0.015, m.steel, 1.138, 1.25, ez);
  addRBox(g, 0.012, 0.022, 0.074, 0.004, m.matteBlack, 1.177, 1.25, ez);
  addRBox(g, 0.05, 0.044, 0.054, 0.012, m.whitePlastic, 1.155, 1.31, ez - 0.045);
  addRBox(g, 0.05, 0.044, 0.054, 0.012, m.graphite, 1.155, 1.31, ez + 0.045);
  addCylinder(g, 0.013, 0.013, 0.008, m.matteBlack, 1.181, 1.31, ez - 0.045, { rotation: [0, 0, Math.PI / 2], radialSegments: 12 });
  addCylinder(g, 0.013, 0.013, 0.008, m.matteBlack, 1.181, 1.31, ez + 0.045, { rotation: [0, 0, Math.PI / 2], radialSegments: 12 });

  /* ---------- Support circuitry ---------- */
  // 3V3 regulator + tab.
  addRBox(g, 0.045, 0.062, 0.052, 0.01, m.matteBlack, 1.121, 1.185, -0.25);
  addRBox(g, 0.014, 0.032, 0.042, 0.004, m.steel, 1.147, 1.202, -0.25);
  // Electrolytic capacitors (axis along X).
  [
    [1.158, 1.16, -0.34],
    [1.158, 1.16, -0.16],
  ].forEach(([cx, cy, cz]) => {
    addCylinder(g, 0.032, 0.032, 0.062, m.graphite, cx, cy, cz, { rotation: [0, 0, Math.PI / 2], radialSegments: 20 });
    addCylinder(g, 0.03, 0.03, 0.008, m.steel, cx + 0.034, cy, cz, { rotation: [0, 0, Math.PI / 2], radialSegments: 20 });
  });
  // SMD passives + secondary IC near the bottom edge.
  addRBox(g, 0.03, 0.09, 0.07, 0.008, m.matteBlack, 1.112, 0.985, -0.3);
  for (let i = 0; i < 5; i += 1) {
    addRBox(g, 0.022, 0.028, 0.052, 0.006, m.ceramic, 1.108, 0.975, -0.2 + i * 0.062);
    addRBox(g, 0.024, 0.03, 0.01, 0.004, m.steel, 1.108, 0.975, -0.222 + i * 0.062);
    addRBox(g, 0.024, 0.03, 0.01, 0.004, m.steel, 1.108, 0.975, -0.178 + i * 0.062);
  }
  // Pin headers for the wire harness.
  addRBox(g, 0.055, 0.052, 0.32, 0.012, m.matteBlack, 1.122, 1.045, -0.32);
  addRBox(g, 0.055, 0.052, 0.15, 0.012, m.matteBlack, 1.122, 1.045, -0.05);
  addRBox(g, 0.014, 0.02, 0.29, 0.004, m.gold, 1.153, 1.06, -0.32);
  addRBox(g, 0.014, 0.02, 0.12, 0.004, m.gold, 1.153, 1.06, -0.05);
  // Top debug header.
  addRBox(g, 0.05, 0.05, 0.2, 0.012, m.matteBlack, 1.122, 1.762, -0.42);
  addRBox(g, 0.013, 0.018, 0.17, 0.004, m.gold, 1.149, 1.775, -0.42);

  /* ---------- Status LEDs (blink in the render loop) ---------- */
  const ledGreenMesh = addMesh(g, new THREE.SphereGeometry(0.013, 12, 10), m.ledGreen, 1.105, 1.215, -0.01, { castShadow: false });
  const ledAmberMesh = addMesh(g, new THREE.SphereGeometry(0.013, 12, 10), m.ledAmber, 1.105, 1.175, -0.01, { castShadow: false });
  addRBox(g, 0.016, 0.024, 0.04, 0.005, m.ceramic, 1.104, 1.215, -0.05);
  addRBox(g, 0.016, 0.024, 0.04, 0.005, m.ceramic, 1.104, 1.175, -0.05);
  g.userData.leds = [
    { mesh: ledGreenMesh, speed: 2.7, phase: 0.4 },
    { mesh: ledAmberMesh, speed: 1.5, phase: 1.9 },
  ];

  /* ---------- CO₂ sensor node (rear edge of the board) ---------- */
  const co2z = -0.45;
  addRBox(g, 0.085, 0.13, 0.1, 0.02, m.matteBlack, 1.142, 1.66, co2z);
  addCylinder(g, 0.041, 0.041, 0.045, m.steel, 1.205, 1.66, co2z, { rotation: [0, 0, Math.PI / 2], radialSegments: 22 });
  addMesh(g, new THREE.CircleGeometry(0.033, 22), m.graphite, 1.2285, 1.66, co2z, { rotation: [0, Math.PI / 2, 0], castShadow: false });
  addMesh(g, new THREE.TorusGeometry(0.041, 0.007, 8, 24), m.copper, 1.207, 1.66, co2z, { rotation: [0, Math.PI / 2, 0] });
  [-0.03, 0.0, 0.03].forEach((dz) => {
    addRBox(g, 0.05, 0.035, 0.012, 0.003, m.gold, 1.122, 1.588, co2z + dz);
  });
  const co2Label = makeLabelTexture(["CO₂ SENSOR"], {
    width: 300, height: 112, bg: "#123B29", ink: "#F2F7F0", accent: "#C87533",
  });
  addMesh(g, new THREE.PlaneGeometry(0.094, 0.035), new THREE.MeshBasicMaterial({ map: co2Label, toneMapped: false }), 1.098, 1.555, co2z, {
    rotation: [0, Math.PI / 2, 0], castShadow: false, receiveShadow: false,
  });

  /* ---------- DHT22 temperature / humidity node ---------- */
  const dhtz = 0.03;
  addRBox(g, 0.07, 0.13, 0.085, 0.024, m.whitePlastic, 1.132, 1.68, dhtz);
  [-0.02, 0, 0.02].forEach((dy) => {
    addRBox(g, 0.008, 0.018, 0.056, 0.003, m.graphite, 1.168, 1.68 + dy, dhtz);
  });
  [-0.025, 0, 0.025].forEach((dz) => {
    addRBox(g, 0.05, 0.045, 0.011, 0.003, m.gold, 1.122, 1.595, dhtz + dz);
  });
  const dhtLabel = makeLabelTexture(["DHT22"], {
    width: 250, height: 100, bg: "#123B29", ink: "#F2F7F0", accent: "#7CB8E4",
  });
  addMesh(g, new THREE.PlaneGeometry(0.078, 0.032), new THREE.MeshBasicMaterial({ map: dhtLabel, toneMapped: false }), 1.098, 1.562, dhtz, {
    rotation: [0, Math.PI / 2, 0], castShadow: false, receiveShadow: false,
  });

  // Corner mounting holes.
  [
    [1.757, -0.497], [1.757, 0.055], [0.955, -0.497], [0.955, 0.055],
  ].forEach(([py, pz]) => {
    addMesh(g, new THREE.TorusGeometry(0.02, 0.007, 8, 20), m.steel, 1.098, py, pz, { rotation: [0, Math.PI / 2, 0], castShadow: false });
  });

  /* ---------- Colour-coded wire harness ---------- */
  const wires = [
    {
      mat: m.wireRed, radius: 0.016,
      pts: [[1.158, 1.07, -0.4], [1.12, 0.88, -0.48], [0.92, 0.78, -0.535], [0.68, 0.76, -0.52], [0.55, 0.8, -0.47], [0.47, 0.92, -0.445], [0.44, 1.0, -0.44]],
    },
    {
      mat: m.wireYellow, radius: 0.014,
      pts: [[1.158, 1.07, -0.36], [1.1, 0.86, -0.44], [0.9, 0.755, -0.49], [0.66, 0.745, -0.48], [0.535, 0.78, -0.44], [0.465, 0.9, -0.425], [0.445, 0.985, -0.43]],
    },
    {
      mat: m.wireBlack, radius: 0.016,
      pts: [[1.158, 1.07, -0.28], [1.12, 0.88, -0.36], [0.96, 0.79, -0.46], [0.5, 0.755, -0.48], [-0.1, 0.75, -0.48], [-0.6, 0.755, -0.48], [-0.86, 0.82, -0.39], [-0.95, 0.95, -0.2], [-0.88, 1.25, -0.31], [-0.76, 1.47, -0.29]],
    },
    {
      mat: m.wireBlue, radius: 0.018,
      pts: [[1.158, 1.07, -0.08], [1.11, 0.86, 0.02], [1.0, 0.768, 0.28], [0.77, 0.75, 0.45], [0.55, 0.8, 0.56], [0.485, 0.85, 0.575]],
    },
    {
      mat: m.wireGreen, radius: 0.014,
      pts: [[1.1, 1.28, 0.03], [1.125, 1.4, 0.058], [1.1, 1.49, 0.085], [1.04, 1.52, 0.09], [0.985, 1.5, 0.068]],
    },
    {
      mat: m.wireWhite, radius: 0.013,
      pts: [[1.158, 1.775, -0.34], [1.16, 1.85, -0.3], [1.13, 1.9, -0.08], [1.06, 1.885, 0.2], [0.92, 1.825, 0.55], [0.62, 1.835, 0.72], [0.2, 1.865, 0.78], [-0.25, 1.865, 0.78], [-0.58, 1.835, 0.8], [-0.665, 1.725, 0.83], [-0.625, 1.625, 0.81], [-0.585, 1.592, 0.8]],
    },
  ];
  wires.forEach((wire) => {
    addTube(g, wire.pts, wire.radius, wire.mat, { segments: 64, radialSegments: 7, castShadow: false });
  });

  return g;
}

/* ==========================================================================
   09 · Mini Solar Panels & Auxiliary Energy
   ========================================================================== */

function makeSolarTexture(seed, cols, rows) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rng = mulberry32(seed);
  const pad = 12;
  const cellW = (size - pad * 2) / cols;
  const cellH = (size - pad * 2) / rows;

  ctx.fillStyle = "#0d2947";
  ctx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = pad + c * cellW;
      const y = pad + r * cellH;
      const grad = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
      const shift = Math.floor(rng() * 3);
      grad.addColorStop(0, ["#245a95", "#1d4c84", "#2a63a1"][shift]);
      grad.addColorStop(0.5, ["#153a69", "#102f59", "#1a4277"][shift]);
      grad.addColorStop(1, ["#0f2c53", "#0c2547", "#123060"][shift]);
      ctx.fillStyle = grad;
      ctx.fillRect(x + 3, y + 3, cellW - 6, cellH - 6);

      // Fine busbars.
      ctx.fillStyle = "rgba(160, 196, 224, .34)";
      for (let b = 1; b <= 3; b += 1) {
        ctx.fillRect(x + 3, y + (cellH * b) / 4 - 1.2, cellW - 6, 2.4);
      }
      // Subtle cell sheen.
      const sheen = ctx.createLinearGradient(x, y, x + cellW * 0.7, y + cellH * 0.7);
      sheen.addColorStop(0, "rgba(255, 255, 255, .11)");
      sheen.addColorStop(0.45, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(x + 3, y + 3, cellW - 6, cellH - 6);
    }
  }

  // Silver cell grid.
  ctx.strokeStyle = "rgba(205, 220, 232, .82)";
  ctx.lineWidth = 3;
  for (let c = 0; c <= cols; c += 1) {
    const x = pad + c * cellW;
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, size - pad);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r += 1) {
    const y = pad + r * cellH;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(size - pad, y);
    ctx.stroke();
  }
  // Bright cell corners.
  ctx.fillStyle = "rgba(226, 240, 250, .85)";
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = pad + c * cellW;
      const y = pad + r * cellH;
      ctx.beginPath();
      ctx.moveTo(x, y + 15);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 15, y);
      ctx.lineTo(x + 15, y + 3);
      ctx.lineTo(x + 3, y + 3);
      ctx.lineTo(x + 3, y + 15);
      ctx.closePath();
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createSolarPanel(res, { width, depth, cols, rows, seed }) {
  const { m, renderer } = res;
  const g = new THREE.Group();

  // Backing sheet.
  addRBox(g, width, 0.028, depth, 0.012, m.graphite, 0, 0, 0);

  // Textured PV face.
  const texture = makeSolarTexture(seed, cols, rows);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const faceMat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.2,
    metalness: 0.42,
    envMapIntensity: 1.3,
    emissive: 0x06101c,
    emissiveIntensity: 0.4,
  });
  addMesh(g, new THREE.PlaneGeometry(width - 0.04, depth - 0.04), faceMat, 0, 0.0165, 0, {
    rotation: [-Math.PI / 2, 0, 0],
    castShadow: false,
    receiveShadow: true,
    name: "pv-cells",
  });

  // Anodised aluminium frame.
  [-1, 1].forEach((side) => {
    addRBox(g, width, 0.036, 0.03, 0.01, m.aluminum, 0, 0.008, side * (depth / 2 - 0.015));
    addRBox(g, 0.03, 0.036, depth - 0.06, 0.01, m.aluminum, side * (width / 2 - 0.015), 0.008, 0);
    addMesh(g, new THREE.SphereGeometry(0.017, 10, 8), m.steel, side * (width / 2 - 0.015), 0.022, (depth / 2 - 0.015) * side * -1);
  });

  // Rear junction box.
  addRBox(g, 0.11, 0.036, 0.085, 0.012, m.matteBlack, 0, -0.026, -depth * 0.22);
  addCylinder(g, 0.014, 0.014, 0.03, m.graphite, 0.03, -0.03, -depth * 0.22 + 0.05, { rotation: [Math.PI / 2, 0, 0], radialSegments: 10 });
  addCylinder(g, 0.014, 0.014, 0.03, m.graphite, -0.03, -0.03, -depth * 0.22 + 0.05, { rotation: [Math.PI / 2, 0, 0], radialSegments: 10 });

  return g;
}

function buildSolar(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "solar";

  /* ---- Centre panel on the rear deck ---- */
  const centre = createSolarPanel(res, { width: 0.56, depth: 0.46, cols: 5, rows: 4, seed: 912 });
  centre.position.set(0, 2.045, -0.32);
  centre.rotation.order = "YXZ";
  centre.rotation.set(0.13, 0, 0);
  // Mounting rails as children so they follow the tilt.
  [-0.18, 0.18].forEach((rx) => {
    addRBox(centre, 0.05, 0.085, 0.36, 0.015, m.graphite, rx, -0.075, 0.01);
  });
  addCylinder(centre, 0.032, 0.036, 0.09, m.aluminum, 0.18, -0.14, -0.1, { radialSegments: 14 });
  addCylinder(centre, 0.032, 0.036, 0.09, m.aluminum, -0.18, -0.14, -0.1, { radialSegments: 14 });
  addCylinder(centre, 0.032, 0.036, 0.085, m.aluminum, 0.18, -0.135, 0.13, { radialSegments: 14 });
  addCylinder(centre, 0.032, 0.036, 0.085, m.aluminum, -0.18, -0.135, 0.13, { radialSegments: 14 });
  g.add(centre);

  /* ---- Two arm-mounted panels over the front arms ---- */
  [-1, 1].forEach((sx, index) => {
    const panel = createSolarPanel(res, { width: 0.31, depth: 0.43, cols: 2, rows: 3, seed: 300 + index * 37 });
    panel.position.set(sx * 1.16, 2.03, 0.87);
    panel.rotation.order = "YXZ";
    panel.rotation.set(0.17, sx * 0.94, 0);
    [-0.09, 0.09].forEach((fx) => {
      [-0.13, 0.13].forEach((fz) => {
        addRBox(panel, 0.038, 0.13, 0.06, 0.014, m.graphite, fx, -0.095, fz);
      });
    });
    addRBox(panel, 0.26, 0.03, 0.045, 0.012, m.darkMetal, 0, -0.04, 0, { rotation: [0, Math.PI / 2, 0] });
    g.add(panel);
  });

  /* ---- Feeder cables to the avionics board ---- */
  addTube(g, [[-0.04, 1.995, -0.46], [-0.1, 1.965, -0.51], [-0.2, 1.935, -0.53]], 0.016, m.wireBlack, {
    segments: 18, radialSegments: 6, castShadow: false,
  });
  addTube(g, [[-1.24, 2.0, 0.72], [-1.06, 1.955, 0.6], [-0.86, 1.935, 0.47]], 0.014, m.wireBlack, {
    segments: 20, radialSegments: 6, castShadow: false,
  });
  addTube(g, [[1.24, 2.0, 0.72], [1.06, 1.955, 0.6], [0.9, 1.935, 0.46]], 0.014, m.wireBlack, {
    segments: 20, radialSegments: 6, castShadow: false,
  });

  return g;
}

/* ==========================================================================
   10 · Soil Sensor & Camera Pod
   ========================================================================== */

function buildSoil(res) {
  const { m } = res;
  const g = new THREE.Group();
  g.name = "soil";

  /* ---- Gimbal camera pod under the front payload tray ---- */
  const cx = 0.06;
  const cz = 0.6;
  // Underslung mount plate + rubber dampers up into the tray.
  addRBox(g, 0.34, 0.036, 0.24, 0.016, m.graphite, cx, 0.652, 0.555);
  [
    [-0.13, -0.08], [0.13, -0.08], [-0.13, 0.08], [0.13, 0.08],
  ].forEach(([dx, dz]) => {
    addCylinder(g, 0.022, 0.022, 0.036, m.rubber, cx + dx, 0.665, 0.555 + dz, { radialSegments: 12 });
    addCylinder(g, 0.012, 0.012, 0.014, m.steel, cx + dx, 0.648, 0.555 + dz, { radialSegments: 10 });
  });

  // Yoke arms and pivot hubs.
  [-1, 1].forEach((side) => {
    addStrut(g, [cx + side * 0.16, 0.645, 0.56], [cx + side * 0.16, 0.385, 0.6], 0.027, m.carbonPlain, { radialSegments: 12 });
    addRBox(g, 0.052, 0.05, 0.08, 0.016, m.graphite, cx + side * 0.16, 0.642, 0.56);
    addCylinder(g, 0.05, 0.05, 0.045, m.graphite, cx + side * 0.145, 0.36, 0.612, { rotation: [0, 0, Math.PI / 2], radialSegments: 22 });
    addCylinder(g, 0.022, 0.022, 0.02, m.steel, cx + side * 0.17, 0.36, 0.612, { rotation: [0, 0, Math.PI / 2], radialSegments: 14 });
  });

  // Camera body (ball-style housing).
  addRBox(g, 0.21, 0.19, 0.2, 0.06, m.matteBlack, cx, 0.362, 0.61);
  addRBox(g, 0.15, 0.036, 0.14, 0.016, m.graphite, cx, 0.462, 0.61);
  [-1, 1].forEach((side) => {
    addRBox(g, 0.012, 0.05, 0.16, 0.005, m.darkMetal, cx + side * 0.103, 0.39, 0.61);
  });

  // Lens assembly pointing forward and slightly down.
  const lens = new THREE.Group();
  lens.position.set(cx, 0.36, 0.708);
  lens.rotation.x = 0.42;
  g.add(lens);
  addMesh(lens, new THREE.CylinderGeometry(0.076, 0.09, 0.115, 34), m.matteBlack, 0, 0, 0.018, { rotation: [Math.PI / 2, 0, 0] });
  addMesh(lens, new THREE.TorusGeometry(0.09, 0.012, 10, 36), m.aluminum, 0, 0, 0.024);
  addMesh(lens, new THREE.TorusGeometry(0.08, 0.008, 8, 36), m.copper, 0, 0, 0.068);
  addMesh(lens, new THREE.TorusGeometry(0.066, 0.01, 8, 34), m.steel, 0, 0, 0.079);
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c2236,
    roughness: 0.04,
    metalness: 0.65,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.2,
    emissive: 0x0a2136,
    emissiveIntensity: 0.35,
  });
  addMesh(lens, new THREE.CircleGeometry(0.062, 34), lensMat, 0, 0, 0.0775, { castShadow: false, receiveShadow: false });
  addMesh(lens, new THREE.TorusGeometry(0.042, 0.006, 8, 28), m.graphite, 0, 0, 0.0785, { castShadow: false });
  addMesh(lens, new THREE.CircleGeometry(0.032, 26), m.darkMetal, 0, 0, 0.079, { castShadow: false, receiveShadow: false });
  addMesh(lens, new THREE.CircleGeometry(0.011, 16), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, toneMapped: false }), -0.016, 0.016, 0.0805, {
    castShadow: false, receiveShadow: false,
  });
  // Knurled focus ring ribs.
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    addRBox(lens, 0.012, 0.024, 0.036, 0.005, m.graphite, Math.cos(a) * 0.089, Math.sin(a) * 0.089, 0.024, { rotation: [0, 0, a] });
  }

  // Camera data cable looping back into the tray.
  addTube(g, [[cx, 0.43, 0.53], [cx + 0.025, 0.55, 0.47], [cx + 0.07, 0.655, 0.455]], 0.014, m.wireBlack, {
    segments: 20, radialSegments: 6, castShadow: false,
  });

  /* ---- Hanging soil probe ---- */
  const sx = -0.3;
  const sz = 0.565;
  addRBox(g, 0.12, 0.036, 0.12, 0.014, m.graphite, sx, 0.652, 0.555);
  addCylinder(g, 0.02, 0.02, 0.03, m.steel, sx, 0.64, sz, { radialSegments: 12 });
  addTube(
    g,
    [[sx, 0.635, sz], [sx + 0.01, 0.565, sz], [sx + 0.022, 0.51, sz + 0.004], [sx + 0.02, 0.478, sz]],
    0.016,
    m.wireBlack,
    { segments: 22, radialSegments: 8, castShadow: false }
  );
  addMesh(g, new THREE.TorusGeometry(0.02, 0.008, 8, 18), m.gold, sx + 0.006, 0.555, sz, { rotation: [Math.PI / 2, 0, 0], castShadow: false });
  // Probe cap + sensor head.
  addCylinder(g, 0.06, 0.06, 0.05, m.graphite, sx + 0.02, 0.455, sz, { radialSegments: 26 });
  addCylinder(g, 0.052, 0.052, 0.155, m.sensorBlue, sx + 0.02, 0.36, sz, { radialSegments: 26 });
  addCylinder(g, 0.055, 0.055, 0.026, m.whitePlastic, sx + 0.02, 0.388, sz, { radialSegments: 26 });
  addCylinder(g, 0.054, 0.054, 0.028, m.graphite, sx + 0.02, 0.27, sz, { radialSegments: 26 });
  addMesh(g, new THREE.TorusGeometry(0.053, 0.007, 8, 26), m.steel, sx + 0.02, 0.432, sz, { rotation: [Math.PI / 2, 0, 0] });
  // Tapered stainless measurement spikes.
  [-1, 1].forEach((side) => {
    addCylinder(g, 0.013, 0.003, 0.2, m.steel, sx + 0.02 + side * 0.025, 0.16, sz, { radialSegments: 12 });
    addCylinder(g, 0.017, 0.017, 0.016, m.copper, sx + 0.02 + side * 0.025, 0.258, sz, { radialSegments: 12 });
  });
  const probeLabel = makeLabelTexture(["SOIL PROBE", "pH · moisture"], {
    width: 300, height: 120, bg: "#F5F8F2", ink: "#12251A", accent: "#3F8F45",
  });
  addMesh(g, new THREE.PlaneGeometry(0.092, 0.037), new THREE.MeshBasicMaterial({ map: probeLabel, toneMapped: false }), sx + 0.02, 0.335, sz + 0.0525, {
    castShadow: false, receiveShadow: false,
  });

  return g;
}

/* ==========================================================================
   Scene assembly + interaction
   ========================================================================== */

const PART_BUILDERS = {
  frame: buildFrame,
  mof: buildMof,
  fan: buildFan,
  coil: buildCoil,
  water: buildWater,
  reactor: buildReactor,
  agriculture: buildAgriculture,
  control: buildControl,
  solar: buildSolar,
  soil: buildSoil,
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Create the procedural 3D inspector.
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {(partId: string, meta?: {source?: string, lockedId?: string}) => void} [options.onSelect]
 * @param {(enabled: boolean) => void} [options.onAutoRotateChange]
 * @returns {{ selectPart(id: string): void, setAutoRotate(enabled: boolean): void, resetView(): void, getState(): object, dispose(): void }}
 */
export function initDrone3D(options = {}) {
  const { canvas, onSelect, onAutoRotateChange } = options;
  if (!canvas || typeof canvas.getContext !== "function") {
    throw new Error("initDrone3D: a canvas element is required.");
  }

  const emitSelect = (partId, meta) => {
    if (typeof onSelect === "function") onSelect(partId, meta);
  };
  const emitAutoRotate = (enabled) => {
    if (typeof onAutoRotateChange === "function") onAutoRotateChange(Boolean(enabled));
  };

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = motionQuery.matches;

  /* ---------- Renderer ---------- */

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (error) {
    throw new Error(`WebGL renderer could not be created: ${error && error.message ? error.message : error}`);
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /* ---------- Scene, environment and lights ---------- */

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTarget = null;
  try {
    const room = new RoomEnvironment();
    envTarget = pmrem.fromScene(room, 0.04);
    scene.environment = envTarget.texture;
    room.traverse((child) => {
      if (!child.isMesh) return;
      if (child.geometry) child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (mat) mat.dispose();
      });
    });
  } catch (error) {
    console.warn("[The Flying Carbon Rescuer] Environment map skipped:", error);
  }

  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x8ea38c, 0.55));

  const keyLight = new THREE.DirectionalLight(0xfff3df, 2.35);
  keyLight.position.set(5.2, 8.6, 6.4);
  keyLight.castShadow = true;
  const shadowSize = Math.min(window.innerWidth || 1280, window.innerHeight || 800) < 720 ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -3.8;
  keyLight.shadow.camera.right = 3.8;
  keyLight.shadow.camera.top = 3.8;
  keyLight.shadow.camera.bottom = -3.8;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 5;
  keyLight.target.position.set(0, 0.8, 0);
  scene.add(keyLight, keyLight.target);

  const rimLight = new THREE.DirectionalLight(0xb9d8ff, 1.15);
  rimLight.position.set(-6.2, 4.6, -5.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xdfeee2, 0.42);
  fillLight.position.set(-4.5, 2.2, 6.5);
  scene.add(fillLight);

  /* ---------- Ground: real shadow catcher + soft contact blob ---------- */

  const ground = new THREE.Group();
  ground.name = "ground";
  scene.add(ground);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.ShadowMaterial({ color: 0x11251a, opacity: 0.2, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0;
  shadowPlane.receiveShadow = true;
  ground.add(shadowPlane);

  const blobCanvas = document.createElement("canvas");
  blobCanvas.width = 256;
  blobCanvas.height = 256;
  const blobCtx = blobCanvas.getContext("2d");
  const blobGradient = blobCtx.createRadialGradient(128, 128, 6, 128, 128, 126);
  blobGradient.addColorStop(0, "rgba(16, 34, 22, 0.46)");
  blobGradient.addColorStop(0.42, "rgba(16, 34, 22, 0.2)");
  blobGradient.addColorStop(1, "rgba(16, 34, 22, 0)");
  blobCtx.fillStyle = blobGradient;
  blobCtx.fillRect(0, 0, 256, 256);
  const blobTexture = new THREE.CanvasTexture(blobCanvas);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 5.2),
    new THREE.MeshBasicMaterial({ map: blobTexture, transparent: true, depthWrite: false, toneMapped: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0, 0.004, 0.06);
  ground.add(blob);

  /* ---------- Build the 10 subsystem groups ---------- */

  const res = { ...createResources(renderer), renderer };
  const drone = new THREE.Group();
  drone.name = "drone";
  scene.add(drone);

  const partGroups = new Map();
  PART_IDS.forEach((id) => {
    const group = PART_BUILDERS[id](res);
    group.userData.partId = id;
    partGroups.set(id, group);
    drone.add(group);
  });

  // Assign ownership, clone materials (so each part glows independently) and
  // collect raycast targets + highlight-able materials.
  const pickables = [];
  const highlightEntries = [];
  PART_IDS.forEach((id) => {
    const group = partGroups.get(id);
    const glowColor = SKY_PARTS.has(id) ? HIGHLIGHT_SKY : HIGHLIGHT_GREEN;
    group.traverse((object) => {
      if (!object.isMesh) return;
      object.userData.partId = id;
      const source = object.material;
      const cloneOne = (material) => {
        const cloned = material.clone();
        if (material.userData && material.userData.skipHighlight) cloned.userData.skipHighlight = true;
        return cloned;
      };
      object.material = Array.isArray(source) ? source.map(cloneOne) : cloneOne(source);
      pickables.push(object);
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      mats.forEach((material) => {
        if (!material || material.userData.skipHighlight || !material.emissive) return;
        highlightEntries.push({
          material,
          partId: id,
          glowColor,
          baseEmissive: material.emissive.clone(),
          baseIntensity: material.emissiveIntensity,
          weight: -1,
        });
      });
    });
  });

  /* ---------- Camera + orbit controls ---------- */

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 90);
  const homeTarget = DEFAULT_VIEW.target.clone();
  const homePos = new THREE.Vector3();
  let lastFit = 1;

  function measureCanvas() {
    const parent = canvas.parentElement;
    const width = canvas.clientWidth || (parent ? parent.clientWidth : 0) || 1;
    const height = canvas.clientHeight || (parent ? parent.clientHeight : 0) || 1;
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
  }
  const fitFactor = () => Math.max(1, 1.45 / (camera.aspect || 1));

  const initialSize = measureCanvas();
  camera.aspect = initialSize.width / initialSize.height;
  camera.updateProjectionMatrix();
  lastFit = fitFactor();
  homePos.copy(homeTarget).addScaledVector(DEFAULT_VIEW.offset, lastFit);
  camera.position.copy(homePos);
  camera.lookAt(homeTarget);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.8;
  controls.minDistance = 2.2;
  controls.maxDistance = 26;
  controls.minPolarAngle = Math.PI * 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotateSpeed = 0.6;
  controls.autoRotate = false;
  controls.target.copy(homeTarget);
  controls.update();

  /* ---------- Resize handling ---------- */

  let viewportW = 0;
  let viewportH = 0;
  let viewportDpr = 0;
  const viewTween = {
    active: false,
    elapsed: 0,
    duration: 0.85,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    view: null,
  };

  function handleResize() {
    const { width, height } = measureCanvas();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width === viewportW && height === viewportH && dpr === viewportDpr) return;
    viewportW = width;
    viewportH = height;
    viewportDpr = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const newFit = fitFactor();
    if (Math.abs(newFit - lastFit) > 0.001) {
      const ratio = newFit / lastFit;
      lastFit = newFit;
      homePos.copy(homeTarget).addScaledVector(DEFAULT_VIEW.offset, newFit);
      if (viewTween.active) {
        const view = viewTween.view || DEFAULT_VIEW;
        viewTween.toTarget.copy(view.target);
        viewTween.toPos.copy(view.target).addScaledVector(view.offset, newFit);
      } else {
        const offset = camera.position.clone().sub(controls.target).multiplyScalar(ratio);
        camera.position.copy(controls.target).add(offset);
        controls.update();
      }
    }
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", handleResize);
  }
  handleResize();

  /* ---------- Interaction state ---------- */

  const state = {
    lockedId: "mof",
    hoverId: null,
    autoRotate: !reduceMotion,
    dragging: false,
  };

  const partHighlight = {};
  PART_IDS.forEach((id) => {
    partHighlight[id] = { current: 0, target: 0 };
  });

  // Animated sub-assemblies collected from builder metadata.
  const propRotors = (partGroups.get("frame").userData.propRotors || []).map((rotor) => ({
    group: rotor.group,
    dir: rotor.direction,
    base: rotor.group.rotation.y,
  }));
  const fanSpinner = partGroups.get("fan").userData.fanSpinner || null;
  const waterFan = partGroups.get("water").userData.waterFan || null;
  const bubbles = partGroups.get("reactor").userData.bubbles || [];
  const leds = (partGroups.get("control").userData.leds || []).map((led) => ({
    mesh: led.mesh,
    base: led.mesh.material.emissiveIntensity,
    speed: led.speed,
    phase: led.phase,
  }));

  /* ---------- Selection glow ---------- */

  function applyHighlightEntries() {
    for (let i = 0; i < highlightEntries.length; i += 1) {
      const entry = highlightEntries[i];
      const weight = partHighlight[entry.partId].current;
      if (Math.abs(weight - entry.weight) < 0.0015) continue;
      entry.weight = weight;
      entry.material.emissive.copy(entry.baseEmissive).lerp(entry.glowColor, weight * 0.88);
      entry.material.emissiveIntensity = entry.baseIntensity * (1 - weight) + weight * 1.05;
    }
  }

  function setHighlightTargets(snap = false) {
    PART_IDS.forEach((id) => {
      const entry = partHighlight[id];
      entry.target = id === state.hoverId ? 0.45 : id === state.lockedId ? 0.8 : 0;
      if (snap) entry.current = entry.target;
    });
    if (snap) applyHighlightEntries();
  }

  function stepHighlights(dt) {
    let changed = false;
    PART_IDS.forEach((id) => {
      const entry = partHighlight[id];
      if (entry.current === entry.target) return;
      if (reduceMotion) {
        entry.current = entry.target;
      } else {
        entry.current += (entry.target - entry.current) * (1 - Math.exp(-dt * 9));
        if (Math.abs(entry.target - entry.current) < 0.002) entry.current = entry.target;
      }
      changed = true;
    });
    if (changed) applyHighlightEntries();
  }

  function updateCursor() {
    canvas.style.cursor = state.dragging ? "grabbing" : state.hoverId ? "pointer" : "grab";
  }

  /* ---------- Auto-rotate control ---------- */

  function applyAutoRotate() {
    controls.autoRotate = state.autoRotate && !reduceMotion && !state.dragging && !state.hoverId && !viewTween.active;
    controls.autoRotateSpeed = 0.6;
  }

  function setAutoRotate(enabled, notify = true) {
    const next = Boolean(enabled) && !reduceMotion;
    const changed = next !== state.autoRotate;
    state.autoRotate = next;
    applyAutoRotate();
    if (notify && changed) emitAutoRotate(next);
  }

  /* ---------- Camera framing ---------- */

  function moveCameraTo(view, immediate = false) {
    const fit = fitFactor();
    const toTarget = view.target.clone();
    const toPos = view.target.clone().addScaledVector(view.offset, fit);
    viewTween.view = view;
    if (immediate || reduceMotion) {
      viewTween.active = false;
      camera.position.copy(toPos);
      controls.target.copy(toTarget);
      controls.enabled = true;
      controls.update();
      applyAutoRotate();
      return;
    }
    viewTween.fromPos.copy(camera.position);
    viewTween.fromTarget.copy(controls.target);
    viewTween.toPos.copy(toPos);
    viewTween.toTarget.copy(toTarget);
    viewTween.elapsed = 0;
    viewTween.duration = clamp(camera.position.distanceTo(toPos) / 9.5, 0.55, 1.05);
    viewTween.active = true;
    controls.enabled = false;
    applyAutoRotate();
  }

  function cancelViewTween() {
    if (!viewTween.active) return;
    viewTween.active = false;
    controls.enabled = true;
    controls.update();
    applyAutoRotate();
  }

  function stepViewTween(dt) {
    if (!viewTween.active) return;
    viewTween.elapsed = Math.min(viewTween.duration, viewTween.elapsed + dt);
    const t = easeInOutCubic(viewTween.elapsed / viewTween.duration);
    camera.position.lerpVectors(viewTween.fromPos, viewTween.toPos, t);
    controls.target.lerpVectors(viewTween.fromTarget, viewTween.toTarget, t);
    camera.lookAt(controls.target);
    if (viewTween.elapsed >= viewTween.duration) {
      viewTween.active = false;
      controls.enabled = true;
      controls.update();
      applyAutoRotate();
    }
  }

  /* ---------- Hover preview + selection ---------- */

  function setHover(partId) {
    if (partId && PART_IDS.indexOf(partId) === -1) partId = null;
    if (partId === state.hoverId) return;
    state.hoverId = partId;
    applyAutoRotate();
    setHighlightTargets(false);
    updateCursor();
    if (state.hoverId) {
      emitSelect(state.hoverId, { source: "hover", lockedId: state.lockedId });
    } else {
      emitSelect(state.lockedId, { source: "hover-end", lockedId: state.lockedId });
    }
  }

  function selectPart(partId) {
    if (!partId || PART_IDS.indexOf(partId) === -1) return;
    state.lockedId = partId;
    state.hoverId = null;
    if (state.autoRotate) {
      state.autoRotate = false;
      emitAutoRotate(false);
    }
    applyAutoRotate();
    setHighlightTargets(false);
    updateCursor();
    emitSelect(partId, { source: "click", lockedId: partId });
    moveCameraTo(PART_VIEWS[partId] || DEFAULT_VIEW);
  }

  function resetView() {
    moveCameraTo(DEFAULT_VIEW);
  }

  /* ---------- Pointer picking ---------- */

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function pickPart(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    for (let i = 0; i < hits.length; i += 1) {
      const partId = hits[i].object.userData.partId;
      if (partId) return partId;
    }
    return null;
  }

  const pointers = new Set();
  const pointer = { down: false, pointerId: null, downX: 0, downY: 0, moved: false };

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.add(event.pointerId);
    pointer.down = true;
    pointer.pointerId = event.pointerId;
    pointer.downX = event.clientX;
    pointer.downY = event.clientY;
    pointer.moved = pointers.size > 1;
    state.dragging = true;
    if (state.hoverId) setHover(null);
    cancelViewTween();
    setAutoRotate(false);
    updateCursor();
  }

  function onPointerMove(event) {
    if (pointer.down && pointer.pointerId === event.pointerId) {
      const dx = event.clientX - pointer.downX;
      const dy = event.clientY - pointer.downY;
      if (dx * dx + dy * dy > 36) pointer.moved = true;
      if (pointer.moved) return;
    }
    if (event.pointerType === "touch" || state.dragging) return;
    setHover(pickPart(event.clientX, event.clientY));
  }

  function onPointerUp(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (pointer.pointerId !== event.pointerId) return;
    const wasTap = pointer.down && !pointer.moved && pointers.size === 0;
    pointer.down = false;
    pointer.pointerId = null;
    state.dragging = pointers.size > 0;
    if (state.dragging) return;
    if (wasTap) {
      const partId = pickPart(event.clientX, event.clientY);
      if (partId) selectPart(partId);
      else applyAutoRotate();
    }
    if (event.pointerType !== "touch") setHover(pickPart(event.clientX, event.clientY));
    updateCursor();
  }

  function onPointerCancel(event) {
    pointers.delete(event.pointerId);
    if (pointer.pointerId === event.pointerId) {
      pointer.down = false;
      pointer.pointerId = null;
    }
    state.dragging = pointers.size > 0;
    if (!state.dragging) {
      applyAutoRotate();
      updateCursor();
    }
  }

  function onPointerLeave(event) {
    if (event.pointerType === "touch" || state.dragging) return;
    setHover(null);
  }

  function onWheel() {
    cancelViewTween();
    setAutoRotate(false);
  }

  canvas.addEventListener("pointerdown", onPointerDown, true);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("wheel", onWheel, { capture: true, passive: true });

  /* ---------- Reduced-motion preference changes ---------- */

  function handleMotionPreference() {
    reduceMotion = motionQuery.matches;
    if (reduceMotion) {
      if (state.autoRotate) {
        state.autoRotate = false;
        emitAutoRotate(false);
      }
      if (viewTween.active) {
        camera.position.copy(viewTween.toPos);
        controls.target.copy(viewTween.toTarget);
        camera.lookAt(controls.target);
        viewTween.active = false;
        controls.enabled = true;
        controls.update();
      }
    }
    applyAutoRotate();
  }
  if (typeof motionQuery.addEventListener === "function") motionQuery.addEventListener("change", handleMotionPreference);
  else if (typeof motionQuery.addListener === "function") motionQuery.addListener(handleMotionPreference);

  /* ---------- Render loop ---------- */

  let rafId = 0;
  let running = false;
  let disposed = false;
  let contextLost = false;
  let inView = true;
  let pageVisible = !document.hidden;
  let lastTime = 0;
  let spinTime = 0;

  function stepMechanisms(dt, moving) {
    if (moving) {
      spinTime += dt;
      for (let i = 0; i < propRotors.length; i += 1) {
        const rotor = propRotors[i];
        rotor.group.rotation.y = rotor.base + spinTime * 17 * rotor.dir;
      }
      if (fanSpinner) fanSpinner.rotation.z = -spinTime * 21;
      if (waterFan) waterFan.rotation.z = -spinTime * 9;
    }
    for (let i = 0; i < bubbles.length; i += 1) {
      const b = bubbles[i];
      const f = (spinTime * b.speed + b.phase) % 1;
      const swell = 0.5 + 0.5 * Math.sin(Math.PI * f);
      b.mesh.position.set(
        b.baseX + Math.sin(spinTime * 1.3 + b.tilt) * 0.014,
        0.878 + f * 0.24,
        b.baseZ + Math.cos(spinTime * 1.1 + b.tilt) * 0.014
      );
      b.mesh.scale.setScalar(b.radius * (0.5 + 0.75 * swell));
    }
    for (let i = 0; i < leds.length; i += 1) {
      const led = leds[i];
      const pulse = 0.5 + 0.5 * Math.sin(spinTime * led.speed + led.phase);
      led.mesh.material.emissiveIntensity = led.base * (0.4 + 0.6 * pulse);
    }
  }

  function renderFrame(now) {
    if (!running || disposed) return;
    rafId = window.requestAnimationFrame(renderFrame);
    const dt = Math.min(0.05, Math.max(0.0001, (now - lastTime) / 1000));
    lastTime = now;
    if (contextLost) return;
    stepViewTween(dt);
    if (!viewTween.active) controls.update(dt);
    stepMechanisms(dt, !reduceMotion);
    stepHighlights(dt);
    renderer.render(scene, camera);
  }

  function syncRunning() {
    const shouldRun = !disposed && inView && pageVisible;
    if (shouldRun === running) return;
    running = shouldRun;
    if (running) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function onVisibilityChange() {
    pageVisible = !document.hidden;
    syncRunning();
  }
  document.addEventListener("visibilitychange", onVisibilityChange);

  let intersectionObserver = null;
  if (typeof IntersectionObserver !== "undefined") {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          inView = entry.isIntersecting || entry.intersectionRatio > 0;
        });
        syncRunning();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(canvas);
  }

  function onContextLost(event) {
    event.preventDefault();
    contextLost = true;
  }
  function onContextRestored() {
    contextLost = false;
    lastTime = performance.now();
  }
  canvas.addEventListener("webglcontextlost", onContextLost, false);
  canvas.addEventListener("webglcontextrestored", onContextRestored, false);

  /* ---------- First paint ---------- */

  applyAutoRotate();
  setHighlightTargets(true);
  updateCursor();
  stepMechanisms(0, false);
  emitSelect(state.lockedId, { source: "init", lockedId: state.lockedId });
  emitAutoRotate(state.autoRotate);
  syncRunning();

  /* ---------- Teardown ---------- */

  function dispose() {
    if (disposed) return;
    disposed = true;
    running = false;
    window.cancelAnimationFrame(rafId);
    if (resizeObserver) resizeObserver.disconnect();
    else window.removeEventListener("resize", handleResize);
    if (intersectionObserver) intersectionObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (typeof motionQuery.removeEventListener === "function") motionQuery.removeEventListener("change", handleMotionPreference);
    else if (typeof motionQuery.removeListener === "function") motionQuery.removeListener(handleMotionPreference);
    canvas.removeEventListener("pointerdown", onPointerDown, true);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerCancel);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("wheel", onWheel, true);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    controls.dispose();

    const disposedMaterials = new Set();
    const disposedTextures = new Set();
    const disposeMaterial = (material) => {
      if (!material || disposedMaterials.has(material)) return;
      disposedMaterials.add(material);
      Object.keys(material).forEach((key) => {
        const value = material[key];
        if (value && value.isTexture && !disposedTextures.has(value)) {
          disposedTextures.add(value);
          value.dispose();
        }
      });
      if (typeof material.dispose === "function") material.dispose();
    };
    const disposeTexture = (texture) => {
      if (texture && texture.isTexture && !disposedTextures.has(texture)) {
        disposedTextures.add(texture);
        texture.dispose();
      }
    };
    scene.traverse((object) => {
      if (!object.isMesh) return;
      if (object.geometry) object.geometry.dispose();
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      mats.forEach(disposeMaterial);
    });
    Object.keys(res.m).forEach((key) => disposeMaterial(res.m[key]));
    if (res.textures) Object.keys(res.textures).forEach((key) => disposeTexture(res.textures[key]));
    disposeTexture(blobTexture);
    if (envTarget) envTarget.dispose();
    pmrem.dispose();
    renderer.dispose();
    canvas.style.cursor = "";
  }

  return {
    selectPart,
    setAutoRotate(enabled) {
      setAutoRotate(Boolean(enabled));
    },
    resetView,
    getState() {
      return {
        selectedId: state.lockedId,
        hoveredId: state.hoverId,
        autoRotate: state.autoRotate,
        dragging: state.dragging,
        reducedMotion: reduceMotion,
        running,
      };
    },
    dispose,
  };
}
