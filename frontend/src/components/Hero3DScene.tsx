import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import toast from 'react-hot-toast';
import { Sparkles, ShoppingCart, Zap } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';

interface HotspotMeta {
  key: string;
  label: string;
  productId?: string;
  subtitle: string;
  badge: string;
  camPos: [number, number, number];
  target: [number, number, number];
}

const HOTSPOTS: Record<string, HotspotMeta> = {
  cement: {
    key: 'cement',
    label: 'OPC 53 Grade Cement',
    productId: 'p1',
    subtitle: 'UltraTech • ₹380 / bag (50kg)',
    badge: '30-45 min dispatch',
    camPos: [-0.4, 2.7, 7.6],
    target: [1.5, 0.8, 0.9],
  },
  bricks: {
    key: 'bricks',
    label: 'Red Clay Bricks',
    productId: 'p7',
    subtitle: 'First-class IS 1077 • ₹8 / piece',
    badge: '30-60 min dispatch',
    camPos: [1.4, 2.8, 7.8],
    target: [2.9, 0.7, 0.9],
  },
  aac: {
    key: 'aac',
    label: 'AAC Lightweight Blocks',
    productId: 'p8',
    subtitle: 'Siporex 200mm • ₹55 / piece',
    badge: '45-60 min dispatch',
    camPos: [2.8, 2.8, 8.0],
    target: [4.1, 0.7, 0.9],
  },
  steel: {
    key: 'steel',
    label: 'TMT Steel Bar 10mm',
    productId: 'p4',
    subtitle: 'TATA Tiscon Fe500D • ₹72 / kg',
    badge: '45-60 min dispatch',
    camPos: [4.2, 2.6, 8.2],
    target: [4.7, 0.5, 1.0],
  },
  pipes: {
    key: 'pipes',
    label: 'CPVC Pipe 1 inch (3m)',
    productId: 'p13',
    subtitle: 'Astral Hot & Cold • ₹420 / piece',
    badge: '30-45 min dispatch',
    camPos: [-1.4, 2.5, 7.2],
    target: [0.6, 0.6, 0.7],
  },
  sand: {
    key: 'sand',
    label: 'River Sand (Fine)',
    productId: 'p10',
    subtitle: 'Clean Mortar Sand • ₹1,800 / ton',
    badge: '45-60 min dispatch',
    camPos: [0.3, 2.8, 7.8],
    target: [1.9, 0.7, -0.3],
  },
  truck: {
    key: 'truck',
    label: 'Express 1-Hr Flatbed Fleet',
    subtitle: 'GPS-tracked dispatch • Free site delivery',
    badge: 'Live Moving',
    camPos: [2.4, 2.8, 9.2],
    target: [3.8, 0.8, 2.1],
  },
  crane: {
    key: 'crane',
    label: 'Tower Crane & Structural Frame',
    productId: 'p3',
    subtitle: 'M20 Ready Mix Concrete • ₹5,500 / m³',
    badge: 'Active Hoist',
    camPos: [-0.8, 4.9, 13.8],
    target: [2.6, 2.6, -0.8],
  },
};

interface Hero3DSceneProps {
  products: Product[];
}

export const Hero3DScene = ({ products }: Hero3DSceneProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { addToCart } = useCart();

  const [webglFallback, setWebglFallback] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string>('cement');
  const [turboMode, setTurboMode] = useState(false);

  const turboRef = useRef(false);
  const cameraTweenRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(-1.3, 4.6, 13.6),
    target: new THREE.Vector3(1.1, 2.35, 0),
    active: false,
  });

  useEffect(() => {
    turboRef.current = turboMode;
  }, [turboMode]);

  const focusView = (key: string) => {
    const meta = HOTSPOTS[key];
    if (!meta) return;
    setSelectedKey(key);
    cameraTweenRef.current = {
      pos: new THREE.Vector3(...meta.camPos),
      target: new THREE.Vector3(...meta.target),
      active: true,
    };
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const scene = new THREE.Scene();

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 560;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(-1.3, 4.6, 13.6);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // --- Fixed Camera Framing (Drag Rotate Disabled) ---
    const camLookAt = new THREE.Vector3(1.1, 2.35, 0);
    camera.lookAt(camLookAt);

    // --- Vibrant Sunlit Studio Lighting ---
    const hemiLight = new THREE.HemisphereLight(0xfffef8, 0xe8b97e, 1.55);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d0, 2.55);
    sunLight.position.set(10, 15, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 36;
    sunLight.shadow.camera.left = -10;
    sunLight.shadow.camera.right = 12;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -6;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Cool sky fill light for crisp 3D depth
    const skyFill = new THREE.DirectionalLight(0xbae6fd, 0.85);
    skyFill.position.set(-10, 8, 6);
    scene.add(skyFill);

    // Warm golden rim light
    const warmRim = new THREE.DirectionalLight(0xfbbf24, 1.15);
    warmRim.position.set(4, 6, -9);
    scene.add(warmRim);

    // --- Vibrant Materials Palette ---
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xf4ede2, roughness: 0.72, metalness: 0.06 });
    const glassWindowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25,
      roughness: 0.1,
      metalness: 0.85,
    });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xd94f2b, roughness: 0.62, metalness: 0.08 });
    const burgundyMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.35, metalness: 0.22 });
    const craneAmberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.45 });
    const safetyOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.15 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.28, metalness: 0.82 });
    const darkTireMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.6, metalness: 0.2 });
    const chromeGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.85 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.7, metalness: 0.05 });
    const cementBagMat = new THREE.MeshStandardMaterial({ color: 0xf5e6cf, roughness: 0.75, metalness: 0.04 });
    const cementStripeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 });
    const aacMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.08 });
    const pipeBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.2 });
    const pipeOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.3, metalness: 0.2 });
    const sandGoldMat = new THREE.MeshStandardMaterial({ color: 0xf4b952, roughness: 0.9, metalness: 0.02 });
    const pearlWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.24, metalness: 0.16 });
    const beaconGlowMat = new THREE.MeshStandardMaterial({
      color: 0xff6b00,
      emissive: 0xff5500,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.8,
    });

    // Ground shadow plane + warm sunlit studio disc
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 50),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 48),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.28 })
    );
    sunHalo.position.set(4.6, 3.6, -4.5);
    scene.add(sunHalo);

    // Track clickable/hoverable interactive groups
    const interactiveGroups: Array<{ key: string; group: THREE.Object3D; baseY: number }> = [];
    const registerInteractive = (key: string, group: THREE.Object3D) => {
      group.traverse((child) => {
        child.userData.hotspotKey = key;
      });
      interactiveGroups.push({ key, group, baseY: group.position.y });
    };

    // --- 1. Multi-Story Modern Architectural Building ---
    const buildingGroup = new THREE.Group();
    buildingGroup.position.set(5.1, 0, -1.35);

    const floorHeight = 1.25;
    const floors = 4;
    const bWidth = 4.2;
    const bDepth = 2.8;

    for (let f = 0; f <= floors; f++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bWidth, 0.16, bDepth), concreteMat);
      slab.position.y = f * floorHeight + 0.08;
      slab.castShadow = true;
      slab.receiveShadow = true;
      buildingGroup.add(slab);

      // Gold edge trim on slabs
      const trim = new THREE.Mesh(new THREE.BoxGeometry(bWidth + 0.04, 0.05, bDepth + 0.04), craneAmberMat);
      trim.position.y = f * floorHeight + 0.03;
      buildingGroup.add(trim);
    }

    const colPositions = [
      [-1.9, -1.2], [-0.65, -1.2], [0.65, -1.2], [1.9, -1.2],
      [-1.9, 1.2], [-0.65, 1.2], [0.65, 1.2], [1.9, 1.2],
    ];
    for (let f = 0; f < floors; f++) {
      colPositions.forEach(([cx, cz]) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, floorHeight, 0.24), concreteMat);
        col.position.set(cx, f * floorHeight + floorHeight / 2, cz);
        col.castShadow = true;
        col.receiveShadow = true;
        buildingGroup.add(col);
      });
    }

    // Vibrant Terracotta + Reflective Blue Glass Bays
    const bays = [
      { x: 1.25, y: 0.62, z: 1.15, w: 1.12, h: 1.06, d: 0.14, mat: terracottaMat },
      { x: 0, y: 0.62, z: 1.15, w: 1.08, h: 1.06, d: 0.12, mat: glassWindowMat },
      { x: -1.25, y: 0.62, z: 1.15, w: 1.08, h: 1.06, d: 0.12, mat: glassWindowMat },
      { x: 1.25, y: 1.87, z: 1.15, w: 1.12, h: 1.06, d: 0.14, mat: terracottaMat },
      { x: 0, y: 1.87, z: 1.15, w: 1.08, h: 1.06, d: 0.12, mat: glassWindowMat },
      { x: -1.25, y: 1.87, z: 1.15, w: 1.08, h: 1.06, d: 0.12, mat: terracottaMat },
      { x: 0, y: 3.12, z: 1.15, w: 1.08, h: 1.06, d: 0.12, mat: glassWindowMat },
      { x: 1.25, y: 3.12, z: 1.15, w: 1.12, h: 1.06, d: 0.12, mat: glassWindowMat },
      { x: 0, y: 0.9, z: -1.12, w: 3.7, h: 1.7, d: 0.16, mat: burgundyMat },
    ];
    bays.forEach((b) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.mat);
      m.position.set(b.x, b.y, b.z);
      m.castShadow = true;
      m.receiveShadow = true;
      buildingGroup.add(m);
    });

    // Warm interior construction work lights on levels 1 & 2
    const workLight = new THREE.PointLight(0xffb74d, 1.8, 5.5);
    workLight.position.set(0, 1.8, 0.3);
    buildingGroup.add(workLight);

    registerInteractive('crane', buildingGroup);
    scene.add(buildingGroup);

    // --- 2. Vibrant Amber & Crimson Tower Crane ---
    const craneBase = new THREE.Group();
    craneBase.position.set(2.35, 0, -0.9);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.28, 1.0), burgundyMat);
    pedestal.position.y = 0.14;
    pedestal.castShadow = true;
    craneBase.add(pedestal);

    const mastHeight = 4.95;
    const mOff = 0.18;
    [[-mOff, -mOff], [mOff, -mOff], [-mOff, mOff], [mOff, mOff]].forEach(([mx, mz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, mastHeight, 0.065), craneAmberMat);
      post.position.set(mx, mastHeight / 2 + 0.2, mz);
      post.castShadow = true;
      craneBase.add(post);
    });

    for (let y = 0.55; y < mastHeight; y += 0.45) {
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.42), craneAmberMat);
      ring.position.y = y;
      craneBase.add(ring);
    }

    const craneHead = new THREE.Group();
    craneHead.position.y = mastHeight + 0.2;
    craneBase.add(craneHead);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.56), burgundyMat);
    cabin.position.set(0.1, -0.1, 0.28);
    cabin.castShadow = true;
    craneHead.add(cabin);

    const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.06), glassWindowMat);
    cabinWin.position.set(0.18, -0.05, 0.56);
    craneHead.add(cabinWin);

    const apex = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 4), craneAmberMat);
    apex.position.y = 0.65;
    apex.rotation.y = Math.PI / 4;
    craneHead.add(apex);

    // Pulsing Beacon on Apex
    const craneBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), beaconGlowMat);
    craneBeacon.position.y = 1.15;
    craneHead.add(craneBeacon);

    const jib = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.22, 0.28), craneAmberMat);
    jib.position.set(1.3, 0.2, 0);
    jib.castShadow = true;
    craneHead.add(jib);

    const cw = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.5), steelMat);
    cw.position.set(-0.98, 0.1, 0);
    cw.castShadow = true;
    craneHead.add(cw);

    const stayMat = new THREE.MeshBasicMaterial({ color: 0x3b2f28 });
    const stayFront = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.75), stayMat);
    stayFront.position.set(1.25, 0.66, 0);
    stayFront.rotation.z = Math.PI / 2 - 0.36;
    craneHead.add(stayFront);

    const stayBack = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.35), stayMat);
    stayBack.position.set(-0.55, 0.68, 0);
    stayBack.rotation.z = -Math.PI / 2 + 0.62;
    craneHead.add(stayBack);

    const trolley = new THREE.Group();
    trolley.position.set(2.1, 0.08, 0);
    craneHead.add(trolley);

    trolley.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.36), burgundyMat));

    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1), steelMat);
    trolley.add(cable);

    const hookGroup = new THREE.Group();
    trolley.add(hookGroup);

    const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), safetyOrangeMat);
    hookBlock.position.y = 0.25;
    hookGroup.add(hookBlock);

    const suspendedPallet = new THREE.Group();
    const spBase = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.65), woodMat);
    spBase.castShadow = true;
    suspendedPallet.add(spBase);
    for (let bx = -0.24; bx <= 0.24; bx += 0.24) {
      for (let by = 0.12; by <= 0.28; by += 0.16) {
        const brick = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.48), terracottaMat);
        brick.position.set(bx, by, 0);
        brick.castShadow = true;
        suspendedPallet.add(brick);
      }
    }
    hookGroup.add(suspendedPallet);
    registerInteractive('crane', craneBase);
    scene.add(craneBase);

    // --- 3. Interactive Foreground 3D Materials ---
    function createWoodenPallet(w = 0.9, d = 0.72) {
      const p = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), woodMat);
      top.position.y = 0.08;
      top.castShadow = true;
      top.receiveShadow = true;
      p.add(top);
      [-w / 2 + 0.08, 0, w / 2 - 0.08].forEach((rx) => {
        const runner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, d), woodMat);
        runner.position.set(rx, 0.03, 0);
        runner.castShadow = true;
        p.add(runner);
      });
      return p;
    }

    // Cement Bags Pallet (with crimson brand stripes!)
    const cementPallet = createWoodenPallet(0.95, 0.76);
    cementPallet.position.set(1.5, 0, 0.85);
    for (let layer = 0; layer < 4; layer++) {
      for (let row = -0.18; row <= 0.18; row += 0.36) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.11, 0.3), cementBagMat);
        bag.position.set(0, 0.16 + layer * 0.12, row);
        bag.castShadow = true;
        cementPallet.add(bag);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.115, 0.31), cementStripeMat);
        stripe.position.set(0, 0.16 + layer * 0.12, row);
        cementPallet.add(stripe);
      }
    }
    registerInteractive('cement', cementPallet);
    scene.add(cementPallet);

    // Terracotta Brick Pallet
    const brickPallet = createWoodenPallet(0.9, 0.74);
    brickPallet.position.set(2.75, 0, 0.88);
    for (let layer = 0; layer < 4; layer++) {
      for (let bx = -0.26; bx <= 0.26; bx += 0.26) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.56), terracottaMat);
        b.position.set(bx, 0.16 + layer * 0.13, 0);
        b.castShadow = true;
        brickPallet.add(b);
      }
    }
    registerInteractive('bricks', brickPallet);
    scene.add(brickPallet);

    // AAC Blocks Pallet
    const aacPallet = createWoodenPallet(0.9, 0.74);
    aacPallet.position.set(3.95, 0, 0.92);
    for (let layer = 0; layer < 2; layer++) {
      for (let ax = -0.2; ax <= 0.2; ax += 0.4) {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.56), aacMat);
        blk.position.set(ax, 0.2 + layer * 0.22, 0);
        blk.castShadow = true;
        aacPallet.add(blk);
      }
    }
    registerInteractive('aac', aacPallet);
    scene.add(aacPallet);

    // Vibrant Blue & Orange CPVC/SWR Pipes
    const pipesGroup = new THREE.Group();
    pipesGroup.position.set(0.45, 0.085, 0.75);
    const pipeCoords = [
      { x: -0.18, y: 0, mat: pipeBlueMat },
      { x: 0, y: 0, mat: pipeOrangeMat },
      { x: 0.18, y: 0, mat: pipeBlueMat },
      { x: -0.09, y: 0.16, mat: pipeOrangeMat },
      { x: 0.09, y: 0.16, mat: pipeBlueMat },
      { x: 0, y: 0.32, mat: pipeOrangeMat },
    ];
    pipeCoords.forEach((p) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.95, 20), p.mat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(p.x, p.y, 0);
      pipe.castShadow = true;
      pipesGroup.add(pipe);
    });
    registerInteractive('pipes', pipesGroup);
    scene.add(pipesGroup);

    // Metallic TMT Steel Rebar Bundle
    const rebarGroup = new THREE.Group();
    rebarGroup.position.set(5.1, 0.06, 1.05);
    for (let rx = -0.14; rx <= 0.14; rx += 0.07) {
      for (let ry = 0; ry <= 0.14; ry += 0.07) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 12), steelMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, ry, rx);
        rod.castShadow = true;
        rebarGroup.add(rod);
      }
    }
    const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.34), craneAmberMat);
    strap1.position.set(-0.4, 0.07, 0);
    rebarGroup.add(strap1);
    const strap2 = strap1.clone();
    strap2.position.x = 0.4;
    rebarGroup.add(strap2);
    registerInteractive('steel', rebarGroup);
    scene.add(rebarGroup);

    // Golden River Sand Cone Mound + Safety Cones
    const sandGroup = new THREE.Group();
    sandGroup.position.set(1.7, 0, -0.15);
    const sandCone = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.65, 24), sandGoldMat);
    sandCone.position.y = 0.325;
    sandCone.castShadow = true;
    sandCone.receiveShadow = true;
    sandGroup.add(sandCone);
    registerInteractive('sand', sandGroup);
    scene.add(sandGroup);

    // Bright Safety Cones
    [
      [0.1, 1.85],
      [6.1, 1.85],
    ].forEach(([cx, cz]) => {
      const coneGrp = new THREE.Group();
      coneGrp.position.set(cx, 0, cz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.28), darkTireMat);
      base.position.y = 0.02;
      coneGrp.add(base);
      const coneBody = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 16), safetyOrangeMat);
      coneBody.position.y = 0.21;
      coneBody.castShadow = true;
      coneGrp.add(coneBody);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.08, 16), pearlWhiteMat);
      stripe.position.y = 0.24;
      coneGrp.add(stripe);
      scene.add(coneGrp);
    });

    // --- 4. Animated Vibrant Express Flatbed Delivery Truck ---
    const truck = new THREE.Group();
    truck.position.set(3.8, 0, 2.05);

    const truckBody = new THREE.Group();
    truck.add(truckBody);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 0.96), steelMat);
    chassis.position.set(-0.1, 0.3, 0);
    chassis.castShadow = true;
    truckBody.add(chassis);

    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 1.1), pearlWhiteMat);
    bedFloor.position.set(-0.55, 0.42, 0);
    bedFloor.castShadow = true;
    truckBody.add(bedFloor);

    const railSide1 = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.28, 0.06), safetyOrangeMat);
    railSide1.position.set(-0.55, 0.6, 0.52);
    railSide1.castShadow = true;
    truckBody.add(railSide1);

    const railSide2 = railSide1.clone();
    railSide2.position.z = -0.52;
    truckBody.add(railSide2);

    const railBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 1.1), safetyOrangeMat);
    railBack.position.set(-1.42, 0.6, 0);
    truckBody.add(railBack);

    const trimStripe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 1.12), burgundyMat);
    trimStripe.position.set(-0.55, 0.44, 0);
    truckBody.add(trimStripe);

    for (let i = 0; i < 3; i++) {
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.72), cementBagMat);
      cargo.position.set(-0.9 + i * 0.42, 0.58, 0);
      cargo.castShadow = true;
      truckBody.add(cargo);
    }

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.86, 1.06), pearlWhiteMat);
    cab.position.set(0.8, 0.82, 0);
    cab.castShadow = true;
    truckBody.add(cab);

    const cabAccent = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 1.08), safetyOrangeMat);
    cabAccent.position.set(0.8, 0.52, 0);
    truckBody.add(cabAccent);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.96), craneAmberMat);
    spoiler.position.set(0.7, 1.36, 0);
    spoiler.rotation.z = -0.2;
    spoiler.castShadow = true;
    truckBody.add(spoiler);

    const truckBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 12), beaconGlowMat);
    truckBeacon.position.set(0.95, 1.3, 0);
    truckBody.add(truckBeacon);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.92), glassWindowMat);
    windshield.position.set(1.25, 0.96, 0);
    truckBody.add(windshield);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 1.08), glassWindowMat);
    sideWin.position.set(0.88, 0.96, 0);
    truckBody.add(sideWin);

    // Headlights
    [-0.36, 0.36].forEach((hz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.16), headlightMat);
      hl.position.set(1.25, 0.5, hz);
      truckBody.add(hl);
    });

    const wheels: THREE.Mesh[] = [];
    [
      [-0.95, 0.23, 0.52], [-0.95, 0.23, -0.52],
      [0.82, 0.23, 0.52], [0.82, 0.23, -0.52],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.15, 24), darkTireMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.16, 16), chromeGoldMat));
      truck.add(w);
      wheels.push(w);
    });

    registerInteractive('truck', truck);
    scene.add(truck);

    // --- 5. Floating Golden Sparkles ---
    const particleCount = 85;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = -0.5 + Math.random() * 8.5;
      pPositions[i * 3 + 1] = 0.4 + Math.random() * 6.2;
      pPositions[i * 3 + 2] = -3 + Math.random() * 6;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xf59e0b,
      size: 0.08,
      transparent: true,
      opacity: 0.72,
    });
    scene.add(new THREE.Points(particleGeo, particleMat));

    // --- Raycasting for Interactive Hover & Click ---
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2();
    let activeHover: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const getHotspotAtEvent = (e: PointerEvent): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);
      const hits = raycaster.intersectObjects(
        interactiveGroups.map((g) => g.group),
        true
      );
      for (const h of hits) {
        if (h.object.userData.hotspotKey) {
          return h.object.userData.hotspotKey as string;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const key = getHotspotAtEvent(e);
      if (key !== activeHover) {
        activeHover = key;
        setHoveredKey(key);
        renderer.domElement.style.cursor = key ? 'pointer' : 'default';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      renderer.domElement.style.cursor = activeHover ? 'pointer' : 'default';
      if (dist < 6) {
        const key = getHotspotAtEvent(e);
        if (key) {
          focusView(key);
        }
      }
    };

    renderer.domElement.style.cursor = 'default';
    renderer.domElement.style.touchAction = 'pan-y';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // --- Resize Handling ---
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // --- Animation Loop ---
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let frameId = 0;
    let simTime = 0;
    let prevTruckX = truck.position.x;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const speedMult = turboRef.current ? 2.4 : 1;
      if (!prefersReducedMotion) simTime += dt * speedMult;

      // 1. Crane & Pallet Hoist
      craneHead.rotation.y = Math.sin(simTime * 0.55) * 0.45 - 0.12;
      trolley.position.x = 2.15 + Math.sin(simTime * 0.72) * 0.6;
      const hoistDrop = 1.6 + Math.sin(simTime * 1.05) * 0.48;
      cable.scale.set(1, hoistDrop, 1);
      cable.position.y = -hoistDrop / 2;
      hookGroup.position.y = -hoistDrop - 0.25;
      suspendedPallet.rotation.y = Math.sin(simTime * 0.85) * 0.14;

      // Pulsing beacons
      const pulse = 1.3 + Math.sin(simTime * 6) * 0.9;
      beaconGlowMat.emissiveIntensity = pulse;

      // 2. Express Flatbed Truck motion
      const nextTruckX = 4.25 + Math.sin(simTime * 0.68) * 1.55;
      const dx = nextTruckX - prevTruckX;
      truck.position.x = nextTruckX;
      truckBody.position.y = Math.abs(Math.sin(simTime * 9)) * 0.014;
      wheels.forEach((w) => {
        w.rotation.z -= dx * 3.8;
      });
      prevTruckX = nextTruckX;

      // 3. Hover bounce highlight for 3D materials
      interactiveGroups.forEach((item) => {
        if (item.key === 'crane' || item.key === 'truck') return;
        const targetY = activeHover === item.key ? item.baseY + 0.12 : item.baseY;
        const targetScale = activeHover === item.key ? 1.08 : 1;
        item.group.position.y += (targetY - item.group.position.y) * 0.15;
        item.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.15);
      });

      // 4. Floating Sparkles
      const attr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let py = attr.getY(i) + 0.005 * speedMult;
        if (py > 6.6) py = 0.4;
        attr.setY(i, py);
      }
      attr.needsUpdate = true;

      // 5. Smooth Camera Focus Tween
      if (cameraTweenRef.current.active) {
        camera.position.lerp(cameraTweenRef.current.pos, 0.07);
        camLookAt.lerp(cameraTweenRef.current.target, 0.07);
        if (camera.position.distanceTo(cameraTweenRef.current.pos) < 0.04) {
          cameraTweenRef.current.active = false;
        }
      }

      camera.lookAt(camLookAt);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      resizeObserver.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  const activeMeta = HOTSPOTS[hoveredKey || selectedKey] || HOTSPOTS.cement;
  const matchedProduct = activeMeta.productId
    ? products.find((p) => p.id === activeMeta.productId)
    : undefined;

  const handleQuickOrder = () => {
    if (matchedProduct) {
      addToCart(matchedProduct, 1);
      toast.success(`Added ${matchedProduct.name} from 3D Scene!`);
    } else {
      setTurboMode((t) => !t);
      toast.success(turboMode ? 'Standard dispatch speed' : 'Turbo 1-Hour dispatch preview!');
    }
  };

  if (webglFallback) {
    return (
      <img
        src="/art/hero-construction-3d.jpg"
        alt="BuildFast 3D Construction Materials & Express Delivery"
        className="h-full w-full object-cover object-[75%_center] lg:object-right"
      />
    );
  }

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        aria-label="Interactive live 3D construction site"
        className="h-full w-full select-none"
      />

      {/* Selected / Hovered 3D Material Quick-Action Card (Right Bottom Corner) */}
      <div className="pointer-events-auto absolute bottom-5 right-4 sm:right-8 z-20 flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-3 rounded-2xl border border-[#e5d8c6] bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-[0_10px_28px_rgba(52,45,40,0.12)] max-w-[330px]">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-[#b88a4e] shrink-0" />
              <span className="truncate text-[10px] font-bold uppercase tracking-wider text-[#987047]">
                {activeMeta.badge}
              </span>
            </div>
            <div className="bf-serif text-sm font-bold text-[#342d28] truncate">
              {activeMeta.label}
            </div>
            <div className="text-[11px] text-[#73685c] truncate">{activeMeta.subtitle}</div>
          </div>

          <button
            type="button"
            onClick={handleQuickOrder}
            className="btn-primary-cta shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#762536] px-3 py-2 text-xs font-semibold text-white hover:bg-[#61202e]"
          >
            {matchedProduct ? (
              <>
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>Add</span>
              </>
            ) : (
              <>
                <Zap className="h-3.5 w-3.5 text-[#fde68a]" />
                <span>{turboMode ? 'Normal' : 'Boost'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
