import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import * as CANNON from "cannon-es";
import { GameIntro, LoadingScreen, NormalPortfolio, PauseMenu, WelcomeScreen } from "./ExperienceScreens.jsx";

const DISTRICTS = [
  { id: "story", name: "Story Grove", short: "Story", position: [-19, -19], color: "#f1a365", symbol: "01" },
  { id: "projects", name: "Project Harbor", short: "Projects", position: [19, -19], color: "#70c6d3", symbol: "02" },
  { id: "skills", name: "Skill Park", short: "Skills", position: [-19, 19], color: "#a8cc72", symbol: "03" },
  { id: "contact", name: "Contact Plaza", short: "Contact", position: [19, 19], color: "#eb8670", symbol: "04" },
];

const REGIONS = [
  { id: "downtown", name: "Downtown", short: "Downtown", position: [0, 0], color: "#f1a365", kind: "city" },
  { id: "oldtown", name: "Old Town", short: "Old Town", position: [115, 8], color: "#e4ad70", kind: "village" },
  { id: "pinevale", name: "Pinevale Forest", short: "Pinevale", position: [-4, -125], color: "#9ccc83", kind: "forest" },
  { id: "bluecoast", name: "Blue Coast", short: "Coast", position: [10, 155], color: "#78ced4", kind: "coast" },
  { id: "ironworks", name: "Ironworks", short: "Ironworks", position: [-122, -6], color: "#e78264", kind: "industrial" },
  { id: "highlands", name: "Highlands", short: "Highlands", position: [120, -118], color: "#a6c4df", kind: "mountain" },
  { id: "sunfield", name: "Sunfield Farms", short: "Sunfield", position: [-124, 116], color: "#d8c46c", kind: "farmland" },
  { id: "buildsite", name: "The Build Site", short: "Build Site", position: [118, 116], color: "#e6985d", kind: "construction" },
];

const COLLECTIBLES = [
  [-113, -25], [132, 26], [-22, -139], [27, 164], [-142, 105], [138, 126], [82, -145], [-151, 34],
];

const PROJECTS = [
  { name: "Nivaas", type: "PROPERTY MARKETPLACE", image: "/images/portfolio/Nivaas.png", href: "https://nivaas-lac.vercel.app/listings", note: "A home discovery experience with listing search." },
  { name: "CineScope", type: "MOVIE DISCOVERY", image: "/images/portfolio/CineScope.png", href: "https://cine-scop.netlify.app/", note: "Explore films through a focused, cinematic interface." },
  { name: "Tulasi Wear", type: "COMMERCE", image: "/images/portfolio/TulasiWear.png", href: "https://tulasi-wear.netlify.app/", note: "A modern storefront for a clothing brand." },
];

const STACK = ["React", "JavaScript", "Node.js", "Express", "MongoDB", "HTML & CSS", "Python", "AI / ML"];

const COPY = {
  story: { eyebrow: "ORIGIN STORY", title: "A builder, always learning.", text: "I'm Swastisunder Badatya, a full-stack developer who enjoys turning ideas into clean, responsive web experiences. I work across React, Node.js, Express, and MongoDB, and lately I've been exploring Python and AI/ML.", detail: "Based in Surat, India", link: "images/Swastisunder Badatya - Resume.pdf", linkText: "VIEW RESUME" },
  projects: { eyebrow: "BUILT & SHIPPED", title: "A few things from the workshop.", text: "Small collection of products and experiments I've brought to life. Pick one to open the live build." },
  skills: { eyebrow: "CURRENT LOADOUT", title: "Tools I reach for.", text: "Comfortable moving between interface, server, and data. Always adding a few new tools to the belt." },
  contact: { eyebrow: "OPEN CHANNEL", title: "Let's build something good.", text: "Have a thoughtful project, a role, or just want to say hello? I'm easy to reach." },
};

const SKY_STOPS = [
  [0, "#172a39"], [0.18, "#3f596d"], [0.24, "#efa37d"], [0.31, "#a6d9d4"],
  [0.57, "#8ecbd4"], [0.68, "#f0a070"], [0.76, "#886d80"], [0.84, "#29354d"], [1, "#172a39"],
];

function skyAt(phase) {
  for (let index = 0; index < SKY_STOPS.length - 1; index += 1) {
    const [start, startColor] = SKY_STOPS[index];
    const [end, endColor] = SKY_STOPS[index + 1];
    if (phase <= end) return new THREE.Color(startColor).lerp(new THREE.Color(endColor), (phase - start) / (end - start));
  }
  return new THREE.Color(SKY_STOPS[0][1]);
}

function makeLabel(text, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const context = canvas.getContext("2d");
  context.fillStyle = "#19312d";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = color;
  context.fillRect(7, 7, canvas.width - 14, canvas.height - 14);
  context.fillStyle = "#142622";
  context.font = "700 28px monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(7.2, 1.58, 1);
  return sprite;
}

function WorldCanvas({ activeDistrict, waypoint, clockRunning, controlsEnabled, weather, cameraSensitivity, onNearby, onPosition, onWorldTime, onInteract, onPause, onRegion, onVehicle, onCollect }) {
  const canvasRef = useRef(null);
  const callbacks = useRef({});
  callbacks.current = { activeDistrict, waypoint, clockRunning, controlsEnabled, weather, cameraSensitivity, onNearby, onPosition, onWorldTime, onInteract, onPause, onRegion, onVehicle, onCollect };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#a6d9d4");
    scene.fog = new THREE.Fog("#a6d9d4", 34, 86);
    const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 150);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const ambient = new THREE.HemisphereLight("#e8fbeb", "#405a47", 1.45);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight("#fff0ce", 2.5);
    sun.position.set(-20, 32, -15);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.left = -38;
    sun.shadow.camera.right = 38;
    sun.shadow.camera.top = 38;
    sun.shadow.camera.bottom = -38;
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    const moon = new THREE.DirectionalLight("#9cb9ff", 0.1);
    moon.position.set(20, 18, 12);
    scene.add(moon);

    const material = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true, ...options });
    const mats = {
      grass: material("#7fbb83"), grassLight: material("#91c78c"), grassDark: material("#60996f"),
      road: material("#57666a"), roadLine: material("#eee3aa"), curb: material("#c6c7ad"), sand: material("#e5c985"),
      water: material("#4dabb3", { roughness: 0.3, metalness: 0.08 }), industrial: material("#677379"), snow: material("#e4edf0"),
      bark: material("#825a46"), leaf: material("#367e62"), leafLight: material("#62a66f"),
      cream: material("#f4e3bf"), coral: material("#e88966"), blue: material("#70b5c7"), mustard: material("#e8bd62"),
      roof: material("#b85c50"), roofDark: material("#8b504c"), wall: material("#f0d9ae"), glass: material("#8dc6c7", { emissive: "#b0e8df", emissiveIntensity: 0.08 }),
      player: material("#e06c50"), playerDark: material("#ae4f42"), skin: material("#cb9068"), hair: material("#382c2b"), pants: material("#344a58"),
      gold: material("#efc85e", { emissive: "#d8a832", emissiveIntensity: 0.38 }),
    };
    const world = new THREE.Group();
    scene.add(world);
    const physicsWorld = new CANNON.World({ gravity: new CANNON.Vec3(0, -24, 0) });
    physicsWorld.broadphase = new CANNON.SAPBroadphase(physicsWorld);
    physicsWorld.allowSleep = true;
    physicsWorld.defaultContactMaterial.friction = 0.62;
    physicsWorld.defaultContactMaterial.restitution = 0.06;
    const groundBody = new CANNON.Body({ mass: 0, material: new CANNON.Material("city-ground") });
    groundBody.addShape(new CANNON.Plane());
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    groundBody.position.y = -0.15;
    physicsWorld.addBody(groundBody);
    const colliders = [];
    const windows = [];
    const fireflies = [];
    const cars = [];
    const vehicles = [];
    const pedestrians = [];
    const foliage = [];
    const collectibles = [];

    const addBox = (parent, size, position, mat, options = {}) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
      mesh.position.set(...position);
      mesh.castShadow = options.castShadow ?? false;
      mesh.receiveShadow = options.receiveShadow ?? false;
      parent.add(mesh);
      return mesh;
    };
    const addPhysicsObstacle = (x, z, radius, height = 4) => {
      const body = new CANNON.Body({ mass: 0, position: new CANNON.Vec3(x, height / 2, z), material: new CANNON.Material("city-obstacle") });
      body.addShape(new CANNON.Sphere(radius));
      physicsWorld.addBody(body);
    };
    const addTree = (x, z, scale = 1) => {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(scale);
      addBox(tree, [0.55, 1.8, 0.55], [0, 0.9, 0], mats.bark);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 0), Math.random() > 0.5 ? mats.leaf : mats.leafLight);
      crown.position.y = 2.18;
      crown.scale.set(1, 1.08, 1);
      crown.castShadow = true;
      tree.add(crown);
      foliage.push(crown);
      world.add(tree);
      colliders.push({ x, z, radius: 1.1 * scale });
      return tree;
    };
    const addHouse = (x, z, color, roofColor, scale = 1) => {
      const house = new THREE.Group();
      house.position.set(x, 0, z);
      house.scale.setScalar(scale);
      addBox(house, [4.1, 3.2, 3.7], [0, 1.6, 0], color);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.2, 4), roofColor);
      roof.position.set(0, 4.2, 0);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      house.add(roof);
      addBox(house, [0.85, 1.55, 0.18], [0, 0.8, 1.94], mats.bark);
      const leftWindow = addBox(house, [0.75, 0.75, 0.16], [-1.22, 2.02, 1.91], mats.glass);
      const rightWindow = addBox(house, [0.75, 0.75, 0.16], [1.22, 2.02, 1.91], mats.glass);
      windows.push(leftWindow.material, rightWindow.material);
      world.add(house);
      colliders.push({ x, z, radius: 3.2 * scale });
      addPhysicsObstacle(x, z, 3.2 * scale, 5 * scale);
      return house;
    };
    const addTower = (x, z, color, height = 8) => {
      const tower = new THREE.Group();
      tower.position.set(x, 0, z);
      addBox(tower, [4.4, height, 4.4], [0, height / 2, 0], color);
      addBox(tower, [4.9, 0.65, 4.9], [0, height + 0.3, 0], mats.cream);
      for (let level = 0; level < Math.floor(height / 1.8); level += 1) {
        const window = addBox(tower, [2.8, 0.7, 0.1], [0, 1.1 + level * 1.65, 2.22], mats.glass);
        windows.push(window.material);
      }
      world.add(tower);
      colliders.push({ x, z, radius: 3.6 });
      addPhysicsObstacle(x, z, 3.6, height + 1);
    };

    addBox(world, [420, 0.5, 420], [0, -0.38, 0], mats.grass, { castShadow: false });
    const grassPatches = new THREE.InstancedMesh(new THREE.BoxGeometry(19, 0.04, 19), mats.grassLight, 400);
    const patchTransform = new THREE.Object3D();
    let patchCount = 0;
    for (let x = -190; x <= 190; x += 20) {
      for (let z = -190; z <= 190; z += 20) {
        if (Math.random() > 0.74) {
          patchTransform.position.set(x, -0.1, z);
          patchTransform.updateMatrix();
          grassPatches.setMatrixAt(patchCount, patchTransform.matrix);
          grassPatches.setColorAt(patchCount, new THREE.Color(Math.random() > 0.5 ? "#91c78c" : "#60996f"));
          patchCount += 1;
        }
      }
    }
    grassPatches.count = patchCount;
    grassPatches.instanceMatrix.needsUpdate = true;
    world.add(grassPatches);
    addBox(world, [11, 0.08, 370], [0, -0.05, 0], mats.road, { castShadow: false });
    addBox(world, [370, 0.08, 11], [0, -0.04, 0], mats.road, { castShadow: false });
    addBox(world, [13, 0.12, 370], [-6.1, 0, 0], mats.curb, { castShadow: false });
    addBox(world, [13, 0.12, 370], [6.1, 0, 0], mats.curb, { castShadow: false });
    addBox(world, [370, 0.12, 13], [0, 0, -6.1], mats.curb, { castShadow: false });
    addBox(world, [370, 0.12, 13], [0, 0, 6.1], mats.curb, { castShadow: false });
    for (let position = -176; position <= 176; position += 12) {
      addBox(world, [0.3, 0.025, 5], [0, 0.08, position], mats.roadLine, { castShadow: false });
      addBox(world, [5, 0.025, 0.3], [position, 0.08, 0], mats.roadLine, { castShadow: false });
    }

    addBox(world, [380, 0.12, 19], [0, -0.04, 72], mats.water, { castShadow: false });
    addBox(world, [16, 0.55, 24], [0, 0.16, 72], mats.road, { castShadow: false });
    for (let plank = -6; plank <= 6; plank += 2) addBox(world, [1.7, 0.1, 23], [plank, 0.5, 72], mats.curb, { castShadow: false });
    addBox(world, [230, 0.12, 38], [12, -0.03, 157], mats.water, { castShadow: false });
    addBox(world, [235, 0.14, 17], [12, 0.01, 130], mats.sand, { castShadow: false });
    addBox(world, [235, 0.14, 13], [12, 0.01, 183], mats.sand, { castShadow: false });

    const regionBeacons = new Map();
    REGIONS.forEach((region, index) => {
      const [x, z] = region.position;
      if (region.kind !== "city") {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(23, 26, 0.24, 8), material(region.kind === "coast" ? "#75bdb7" : region.kind === "mountain" ? "#8199a6" : region.kind === "industrial" || region.kind === "construction" ? "#8e9284" : "#8eaa6b"));
        pad.position.set(x, -0.05, z);
        world.add(pad);
      }
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.05), new THREE.MeshStandardMaterial({ color: region.color, emissive: region.color, emissiveIntensity: 0.55 }));
      beacon.position.set(x, 4.1, z);
      world.add(beacon);
      regionBeacons.set(region.id, beacon);
      const label = makeLabel(`${String(index + 1).padStart(2, "0")}  ${region.name}`, region.color);
      label.scale.set(12, 2.6, 1);
      label.position.set(x, 7, z);
      world.add(label);

      if (region.kind === "village") {
        for (let house = 0; house < 8; house += 1) {
          const angle = house * Math.PI / 4;
          addHouse(x + Math.cos(angle) * 17, z + Math.sin(angle) * 17, [mats.cream, mats.mustard, mats.coral][house % 3], [mats.roof, mats.roofDark, mats.blue][house % 3], 0.8 + (house % 2) * 0.12);
          if (house % 2 === 0) addTree(x + Math.cos(angle + 0.5) * 24, z + Math.sin(angle + 0.5) * 24, 0.9);
        }
        addBox(world, [7, 4, 5], [x, 2, z - 11], mats.blue);
      } else if (region.kind === "forest") {
        for (let tree = 0; tree < 48; tree += 1) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 12 + Math.random() * 32;
          if (Math.hypot(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius) < 70) addTree(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius, 0.8 + Math.random() * 0.65);
        }
        for (let rock = 0; rock < 8; rock += 1) {
          const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + Math.random() * 2, 0), mats.industrial);
          stone.position.set(x + (Math.random() - 0.5) * 48, 0.8, z + (Math.random() - 0.5) * 48);
          world.add(stone);
        }
      } else if (region.kind === "industrial") {
        for (let building = 0; building < 7; building += 1) {
          const bx = x + (building % 3) * 18 - 17;
          const bz = z + Math.floor(building / 3) * 17 - 11;
          addBox(world, [13, 8 + (building % 3) * 2, 11], [bx, 4, bz], mats.industrial);
          addBox(world, [13.5, 0.5, 11.5], [bx, 8.3 + (building % 3) * 2, bz], mats.road);
          colliders.push({ x: bx, z: bz, radius: 8 });
        }
        for (let stack = 0; stack < 4; stack += 1) addBox(world, [2.2, 15 + stack * 2, 2.2], [x - 17 + stack * 10, 8, z + 25], mats.road);
      } else if (region.kind === "mountain") {
        for (let peak = 0; peak < 7; peak += 1) {
          const px = x + (peak % 3) * 25 - 25;
          const pz = z + Math.floor(peak / 3) * 19 - 15;
          const height = 20 + (peak % 4) * 8;
          const mountain = new THREE.Mesh(new THREE.ConeGeometry(18 + (peak % 3) * 3, height, 5), mats.grassDark);
          mountain.position.set(px, height / 2 - 0.4, pz);
          mountain.rotation.y = Math.PI / 5;
          mountain.castShadow = true;
          world.add(mountain);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(8, height * 0.31, 5), mats.snow);
          cap.position.set(px, height * 0.82, pz);
          cap.rotation.y = Math.PI / 5;
          world.add(cap);
          colliders.push({ x: px, z: pz, radius: 10 });
        }
      } else if (region.kind === "farmland") {
        for (let field = 0; field < 8; field += 1) {
          addBox(world, [12, 0.16, 19], [x - 24 + (field % 4) * 16, 0.05, z - 15 + Math.floor(field / 4) * 21], material(field % 2 ? "#b3b76d" : "#c2aa63"), { castShadow: false });
          for (let row = 0; row < 5; row += 1) addBox(world, [0.22, 0.32, 17], [x - 29 + (field % 4) * 16 + row * 2.5, 0.25, z - 15 + Math.floor(field / 4) * 21], mats.grassDark, { castShadow: false });
        }
        for (let tree = 0; tree < 7; tree += 1) addTree(x - 34 + tree * 11, z + 32, 0.9);
      } else if (region.kind === "construction") {
        addBox(world, [33, 1, 28], [x, 0.25, z], mats.road);
        for (let tower = 0; tower < 3; tower += 1) {
          addBox(world, [8, 9 + tower * 5, 8], [x - 11 + tower * 11, 4.5 + tower * 2.5, z + 3], mats.cream);
          addBox(world, [8.4, 0.45, 8.4], [x - 11 + tower * 11, 9 + tower * 5, z + 3], mats.coral);
        }
        addBox(world, [0.4, 28, 0.4], [x + 19, 14, z - 8], mats.mustard);
        const craneArm = addBox(world, [17, 0.45, 0.45], [x + 11, 26, z - 8], mats.mustard);
        craneArm.rotation.z = Math.PI / 2;
      }
    });

    const districtRings = new Map();
    DISTRICTS.forEach((district, index) => {
      const [x, z] = district.position;
      const island = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 0.24, 8), material(index === 0 ? "#9fcb91" : index === 1 ? "#86c7c0" : index === 2 ? "#a9cf88" : "#d1b998"));
      island.position.set(x, 0.02, z);
      island.receiveShadow = true;
      world.add(island);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.12, 6, 20), new THREE.MeshStandardMaterial({ color: district.color, emissive: district.color, emissiveIntensity: 0.35, roughness: 0.35 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.28, z);
      world.add(ring);
      const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 2.8, 7), new THREE.MeshStandardMaterial({ color: district.color, emissive: district.color, emissiveIntensity: 0.65 }));
      marker.position.set(x, 1.8, z);
      world.add(marker);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.48), mats.gold);
      orb.position.set(x, 3.4, z);
      world.add(orb);
      const label = makeLabel(`${district.symbol}  ${district.name}`, district.color);
      label.position.set(x, 5.2, z);
      world.add(label);
      districtRings.set(district.id, { ring, marker, orb });

      if (district.id === "story") {
        addHouse(x - 6, z + 5, mats.cream, mats.roof, 0.95);
        addHouse(x + 5, z - 6, mats.mustard, mats.roofDark, 0.82);
        addTree(x + 7, z - 5, 0.9);
        addTree(x - 6, z - 6, 0.84);
      } else if (district.id === "projects") {
        addTower(x - 6, z - 5, mats.blue, 8.5);
        addTower(x + 6, z + 5, mats.coral, 6.2);
        addBox(world, [5.2, 0.8, 3.5], [x + 6, 0.45, z - 5], mats.mustard);
        addBox(world, [4.8, 0.1, 3.1], [x + 6, 0.9, z - 5], mats.roadLine);
      } else if (district.id === "skills") {
        addTree(x - 6, z + 5, 1.1);
        addTree(x + 6, z + 5, 1.15);
        addTree(x - 6, z - 5, 0.88);
        addTower(x - 5, z - 5, mats.mustard, 4.8);
      } else {
        addTower(x - 5, z + 6, mats.coral, 10.5);
        addHouse(x + 6, z - 6, mats.cream, mats.blue, 0.85);
        addBox(world, [0.5, 13, 0.5], [x + 4, 6.5, z - 6], mats.cream);
        const beacon = new THREE.PointLight(district.color, 8, 16, 2);
        beacon.position.set(x + 4, 13.5, z - 6);
        world.add(beacon);
      }
    });

    for (let edge = -34; edge <= 34; edge += 16) {
      if (Math.abs(edge) < 10) continue;
      addTree(edge, -35, 0.8);
      addTree(edge, 35, 0.8);
      addTree(-35, edge, 0.8);
      addTree(35, edge, 0.8);
    }

    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.3, 8), mats.curb);
    plaza.position.set(0, 0.1, 0);
    world.add(plaza);
    const fountain = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.9, 0.75, 8), mats.blue);
    fountain.position.set(0, 0.57, 0);
    world.add(fountain);
    const fountainTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.2, 8), mats.cream);
    fountainTop.position.set(0, 1.4, 0);
    world.add(fountainTop);

    for (let index = 0; index < 3; index += 1) {
      const car = new THREE.Group();
      const body = addBox(car, [2.5, 0.85, 1.5], [0, 0.8, 0], [mats.coral, mats.blue, mats.mustard][index]);
      addBox(car, [1.35, 0.75, 1.25], [0.1, 1.52, 0], mats.glass);
      for (const wheelX of [-0.75, 0.75]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 8), mats.road);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wheelX, 0.38, 0.61);
        car.add(wheel);
        const wheelBack = wheel.clone();
        wheelBack.position.z = -0.61;
        car.add(wheelBack);
      }
      car.position.set(-26 + index * 19, 0, index % 2 ? 0.8 : -0.8);
      car.userData.speed = index % 2 ? -3.2 : 2.4;
      car.userData.axis = "x";
      car.userData.home = car.position.x;
      world.add(car);
      cars.push(car);
      body.castShadow = true;
    }

    const addVehicle = ({ x, z, color, name, kind, scale = 1, acceleration, maxSpeed, handling }) => {
      const vehicle = new THREE.Group();
      const paint = material(color, { metalness: 0.12, roughness: 0.54 });
      if (kind === "motorcycle") {
        for (const wheelZ of [-1.05, 0.95]) {
          const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.13, 6, 10), mats.road);
          wheel.rotation.y = Math.PI / 2;
          wheel.position.set(0, 0.55, wheelZ);
          vehicle.add(wheel);
        }
        addBox(vehicle, [0.48, 0.6, 1.25], [0, 1.15, 0], paint);
        addBox(vehicle, [0.65, 0.2, 0.85], [0, 1.45, -0.15], mats.hair);
        addBox(vehicle, [0.25, 0.78, 0.25], [0, 1.85, 0.38], mats.glass);
      } else {
        const width = kind === "truck" ? 2.8 : kind === "suv" ? 2.5 : 2.2;
        const length = kind === "truck" ? 5.2 : kind === "sport" ? 4.1 : 4.4;
        addBox(vehicle, [width, 0.9, length], [0, 0.85, 0], paint);
        addBox(vehicle, [width * 0.74, kind === "truck" ? 1.15 : 0.88, length * 0.42], [0, kind === "truck" ? 1.85 : 1.6, -0.18], mats.glass);
        if (kind === "truck") addBox(vehicle, [width * 0.86, 0.6, 2.1], [0, 1.2, -1.65], mats.industrial);
        if (kind === "sport") addBox(vehicle, [width * 0.82, 0.25, 1.8], [0, 1.28, 0.55], paint);
        for (const wheelX of [-width * 0.4, width * 0.4]) {
          for (const wheelZ of [-length * 0.32, length * 0.32]) {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.24, 9), mats.road);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(wheelX, 0.42, wheelZ);
            vehicle.add(wheel);
          }
        }
      }
      vehicle.position.set(x, 0, z);
      vehicle.scale.setScalar(scale);
      const physicsBody = new CANNON.Body({ mass: kind === "motorcycle" ? 260 : kind === "truck" ? 2400 : 1250, position: new CANNON.Vec3(x, 0.88, z), material: new CANNON.Material("vehicle-tire") });
      physicsBody.addShape(new CANNON.Box(new CANNON.Vec3(kind === "motorcycle" ? 0.48 : kind === "truck" ? 1.45 : 1.25, 0.72, kind === "truck" ? 2.7 : kind === "sport" ? 2.1 : 2.35)));
      physicsBody.linearDamping = 0.42;
      physicsBody.angularDamping = 0.78;
      physicsBody.angularFactor.set(0, 1, 0);
      physicsBody.allowSleep = true;
      physicsWorld.addBody(physicsBody);
      vehicle.userData = { name, kind, acceleration, maxSpeed, handling, driveable: true, driveSpeed: 0, physicsBody };
      vehicle.traverse((part) => { if (part.isMesh) { part.castShadow = false; part.receiveShadow = false; } });
      world.add(vehicle);
      vehicles.push(vehicle);
      return vehicle;
    };

    addVehicle({ x: 5, z: -4, color: "#d76f58", name: "City Hatch", kind: "car", acceleration: 16, maxSpeed: 27, handling: 2.6 });
    addVehicle({ x: -11, z: 8, color: "#51aab0", name: "Sundown Sport", kind: "sport", acceleration: 24, maxSpeed: 39, handling: 3.2 });
    addVehicle({ x: 11, z: 4, color: "#e4be63", name: "Trail Scooter", kind: "motorcycle", scale: 0.72, acceleration: 13, maxSpeed: 24, handling: 3.7 });
    addVehicle({ x: -122, z: 10, color: "#c06d53", name: "Ironworks Truck", kind: "truck", acceleration: 9, maxSpeed: 21, handling: 1.7 });
    addVehicle({ x: 108, z: 1, color: "#829970", name: "Old Town SUV", kind: "suv", acceleration: 12, maxSpeed: 25, handling: 2 });

    const addPedestrian = (x, z, color, role = "walker") => {
      const pedestrian = new THREE.Group();
      const shirt = material(color);
      addBox(pedestrian, [0.74, 1.05, 0.43], [0, 1.45, 0], shirt);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 7, 6), mats.skin);
      head.position.y = 2.25;
      pedestrian.add(head);
      addBox(pedestrian, [0.74, 0.2, 0.52], [0, 0.83, 0], mats.pants);
      const legs = [];
      for (const legX of [-0.2, 0.2]) {
        const leg = new THREE.Group();
        leg.position.set(legX, 0.82, 0);
        addBox(leg, [0.25, 0.75, 0.28], [0, -0.36, 0], mats.pants);
        pedestrian.add(leg);
        legs.push(leg);
      }
      pedestrian.position.set(x, 0, z);
      const physicsBody = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, position: new CANNON.Vec3(x, 1.3, z) });
      physicsBody.addShape(new CANNON.Sphere(0.52));
      physicsWorld.addBody(physicsBody);
      pedestrian.userData = { role, legs, physicsBody, homeX: x, homeZ: z, targetX: x + (Math.random() - 0.5) * 15, targetZ: z + (Math.random() - 0.5) * 15, walkSpeed: 0.7 + Math.random() * 0.5, phase: Math.random() * Math.PI * 2 };
      world.add(pedestrian);
      pedestrians.push(pedestrian);
    };
    for (let index = 0; index < 14; index += 1) {
      const angle = index * 2.399;
      const radius = 23 + Math.random() * 11;
      addPedestrian(Math.cos(angle) * radius, Math.sin(angle) * radius, ["#d98869", "#527d79", "#bdad63", "#718eaf", "#ba8170"][index % 5], index % 8 === 0 ? "vendor" : "pedestrian");
    }
    for (let index = 0; index < 6; index += 1) {
      const angle = index * 0.628;
      addPedestrian(115 + Math.cos(angle) * 22, 8 + Math.sin(angle) * 21, ["#d98869", "#527d79", "#bdad63", "#718eaf"][index % 4], index % 3 === 0 ? "shopkeeper" : "villager");
    }

    const animals = [];
    const addSmallAnimal = (x, z, color, feline = false) => {
      const creature = new THREE.Group();
      const coat = material(color);
      addBox(creature, [feline ? 0.62 : 0.75, 0.48, feline ? 0.9 : 1.15], [0, 0.55, 0], coat);
      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(feline ? 0.32 : 0.36, 0), coat);
      head.position.set(0, 0.8, 0.62);
      creature.add(head);
      if (feline) {
        for (const earX of [-0.18, 0.18]) {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 4), coat);
          ear.position.set(earX, 1.12, 0.7);
          creature.add(ear);
        }
      } else {
        addBox(creature, [0.2, 0.18, 0.48], [0, 0.6, 1], mats.road);
      }
      for (const legX of [-0.22, 0.22]) for (const legZ of [-0.32, 0.32]) addBox(creature, [0.13, 0.46, 0.14], [legX, 0.23, legZ], mats.bark);
      creature.position.set(x, 0, z);
      creature.userData.phase = Math.random() * 5;
      world.add(creature);
      animals.push(creature);
    };
    const addCow = (x, z) => {
      const cow = new THREE.Group();
      addBox(cow, [1.8, 1.3, 2.5], [0, 1.1, 0], mats.cream);
      addBox(cow, [0.95, 0.95, 0.9], [0, 1.43, 1.43], mats.cream);
      addBox(cow, [0.98, 0.22, 0.18], [0, 1.12, 1.9], mats.coral);
      for (const legX of [-0.55, 0.55]) for (const legZ of [-0.78, 0.78]) addBox(cow, [0.25, 0.78, 0.25], [legX, 0.39, legZ], mats.road);
      addBox(cow, [0.55, 0.35, 0.55], [-0.48, 1.55, 0.5], mats.road);
      cow.position.set(x, 0, z);
      cow.userData.phase = Math.random() * 4;
      world.add(cow);
      animals.push(cow);
    };
    for (let index = 0; index < 5; index += 1) addCow(-124 + (index % 3) * 8, 115 + Math.floor(index / 3) * 8);
    for (let index = 0; index < 4; index += 1) addSmallAnimal(111 + (index - 2) * 3.2, 24 + index * 2, ["#b58262", "#d6c6a2", "#6e746b", "#d39b66"][index]);
    for (let index = 0; index < 3; index += 1) addSmallAnimal(-14 + index * 4, -131 + index * 2, ["#6f7d70", "#c7b790", "#8c8a83"][index], true);
    const birds = [];
    for (let index = 0; index < 7; index += 1) {
      const bird = new THREE.Group();
      const wingMaterial = material(index % 2 ? "#425a58" : "#e4e0c9");
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), wingMaterial);
      bird.add(body);
      const leftWing = addBox(bird, [1.1, 0.12, 0.38], [-0.62, 0.03, 0], wingMaterial);
      const rightWing = addBox(bird, [1.1, 0.12, 0.38], [0.62, 0.03, 0], wingMaterial);
      bird.position.set((Math.random() - 0.5) * 190, 18 + Math.random() * 22, (Math.random() - 0.5) * 190);
      bird.userData = { leftWing, rightWing, phase: Math.random() * 6, speed: 4 + Math.random() * 3 };
      world.add(bird);
      birds.push(bird);
    }

    COLLECTIBLES.forEach(([x, z], index) => {
      const token = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: "#f4d36c", emissive: "#e2a72c", emissiveIntensity: 0.72, metalness: 0.2, roughness: 0.3 }));
      token.position.set(x, 1.65, z);
      token.userData.index = index;
      world.add(token);
      collectibles.push(token);
    });

    const player = new THREE.Group();
    const body = addBox(player, [0.9, 1.2, 0.58], [0, 1.55, 0], mats.player);
    body.castShadow = true;
    addBox(player, [0.95, 0.19, 0.61], [0, 0.94, 0], mats.playerDark);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.72), mats.skin);
    head.position.set(0, 2.57, 0);
    head.castShadow = true;
    player.add(head);
    addBox(player, [0.82, 0.28, 0.76], [0, 2.95, -0.02], mats.hair);
    addBox(player, [0.23, 0.14, 0.08], [-0.18, 2.62, 0.38], mats.hair);
    addBox(player, [0.1, 0.09, 0.06], [-0.17, 2.59, 0.37], mats.road);
    addBox(player, [0.1, 0.09, 0.06], [0.17, 2.59, 0.37], mats.road);
    const legs = [];
    const arms = [];
    for (const armX of [-0.58, 0.58]) {
      const arm = new THREE.Group();
      arm.position.set(armX, 2.05, 0);
      addBox(arm, [0.32, 0.72, 0.34], [0, -0.34, 0], mats.player);
      addBox(arm, [0.3, 0.28, 0.3], [0, -0.82, 0.02], mats.skin);
      player.add(arm);
      arms.push(arm);
    }
    for (const x of [-0.24, 0.24]) {
      const leg = new THREE.Group();
      leg.position.set(x, 0.95, 0);
      addBox(leg, [0.3, 0.82, 0.34], [0, -0.4, 0], mats.pants);
      addBox(leg, [0.34, 0.18, 0.48], [0, -0.82, 0.06], mats.road);
      player.add(leg);
      legs.push(leg);
    }
    player.position.set(0, 0, 0);
    world.add(player);

    const dustCount = 330;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let index = 0; index < dustCount; index += 1) {
      dustPositions[index * 3] = (Math.random() - 0.5) * 62;
      dustPositions[index * 3 + 1] = Math.random() * 8 + 0.5;
      dustPositions[index * 3 + 2] = (Math.random() - 0.5) * 62;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({ color: "#fff4c9", size: 0.12, transparent: true, opacity: 0.28, sizeAttenuation: true, depthWrite: false });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    world.add(dust);

    const starCount = 240;
    const starPositions = new Float32Array(starCount * 3);
    for (let index = 0; index < starCount; index += 1) {
      starPositions[index * 3] = (Math.random() - 0.5) * 112;
      starPositions[index * 3 + 1] = Math.random() * 30 + 24;
      starPositions[index * 3 + 2] = (Math.random() - 0.5) * 112;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({ color: "#fff2c4", size: 0.3, transparent: true, opacity: 0, sizeAttenuation: false, depthWrite: false });
    scene.add(new THREE.Points(starGeometry, starMaterial));

    const weatherCount = 720;
    const weatherPositions = new Float32Array(weatherCount * 3);
    for (let index = 0; index < weatherCount; index += 1) {
      weatherPositions[index * 3] = (Math.random() - 0.5) * 55;
      weatherPositions[index * 3 + 1] = Math.random() * 32;
      weatherPositions[index * 3 + 2] = (Math.random() - 0.5) * 55;
    }
    const weatherGeometry = new THREE.BufferGeometry();
    weatherGeometry.setAttribute("position", new THREE.BufferAttribute(weatherPositions, 3));
    const weatherMaterial = new THREE.PointsMaterial({ color: "#cfe8f3", size: 0.15, transparent: true, opacity: 0, sizeAttenuation: true, depthWrite: false });
    const weatherParticles = new THREE.Points(weatherGeometry, weatherMaterial);
    scene.add(weatherParticles);
    const clouds = [];
    const cloudMaterial = new THREE.MeshStandardMaterial({ color: "#edf1e8", roughness: 1, transparent: true, opacity: 0.75, flatShading: true });
    for (let index = 0; index < 7; index += 1) {
      const cloud = new THREE.Group();
      for (let puff = 0; puff < 4; puff += 1) {
        const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4 + (puff % 3) * 0.45, 0), cloudMaterial);
        mesh.position.set(puff * 2.6 - 4.8, (puff % 2) * 0.7, (puff % 3) * 0.3);
        cloud.add(mesh);
      }
      cloud.position.set((Math.random() - 0.5) * 220, 37 + Math.random() * 8, (Math.random() - 0.5) * 220);
      cloud.scale.setScalar(1.25 + Math.random());
      scene.add(cloud);
      clouds.push(cloud);
    }
    const lightning = new THREE.PointLight("#d9e8ff", 0, 250, 1.4);
    lightning.position.set(0, 55, 0);
    scene.add(lightning);

    for (let index = 0; index < 48; index += 1) {
      const firefly = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), new THREE.MeshBasicMaterial({ color: index % 3 ? "#f7d879" : "#adf09d", transparent: true, opacity: 0.8 }));
      firefly.position.set((Math.random() - 0.5) * 50, Math.random() * 3 + 0.6, (Math.random() - 0.5) * 50);
      world.add(firefly);
      fireflies.push(firefly);
    }

    const keys = new Set();
    const playerPosition = new THREE.Vector3();
    const cameraOffset = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    let frameId = 0;
    let lastFrame = 0;
    let simulatedMinutes = 7 * 60 + 10;
    let stateUpdateAt = 0;
    let lastNearby = "";
    let lastRegion = "";
    let activeVehicle = null;
    let moveAmount = 0;
    let jumpVelocity = 0;
    let isGrounded = true;
    let cameraYaw = 0;
    let cameraPitch = 0.3;
    let cameraDistance = 19;
    let pointerDown = false;
    let lastWeather = "";
    let lightningUntil = 0;
    let nextLightning = performance.now() + 7000;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const keyToMove = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
    const toggleVehicle = () => {
      if (activeVehicle) {
        const vehicle = activeVehicle;
        activeVehicle = null;
        player.visible = true;
        player.position.set(vehicle.position.x + Math.cos(vehicle.rotation.y) * 2.2, 0, vehicle.position.z - Math.sin(vehicle.rotation.y) * 2.2);
        vehicle.userData.physicsBody.type = CANNON.Body.DYNAMIC;
        vehicle.userData.physicsBody.updateMassProperties();
        vehicle.userData.physicsBody.velocity.scale(0.35, vehicle.userData.physicsBody.velocity);
        vehicle.userData.driveSpeed = 0;
        callbacks.current.onVehicle({ active: false, name: "", speed: 0 });
        return;
      }
      const nearest = vehicles.map((vehicle) => ({ vehicle, distance: Math.hypot(vehicle.position.x - player.position.x, vehicle.position.z - player.position.z) })).sort((a, b) => a.distance - b.distance)[0];
      if (nearest?.distance < 7) {
        activeVehicle = nearest.vehicle;
        const body = activeVehicle.userData.physicsBody;
        body.wakeUp();
        // The body is used for world collision, but a controlled vehicle is
        // kinematic so it cannot get pinned in the ground by the solver.
        body.type = CANNON.Body.KINEMATIC;
        body.updateMassProperties();
        activeVehicle.userData.driveSpeed = 0;
        player.visible = false;
        callbacks.current.onVehicle({ active: true, name: activeVehicle.userData.name, kind: activeVehicle.userData.kind, speed: 0 });
      }
    };
    const handleKeyDown = (event) => {
      const code = event.code;
      if (code === "Escape") {
        if (callbacks.current.activeDistrict) callbacks.current.onInteract("close");
        else callbacks.current.onPause();
        return;
      }
      if (!callbacks.current.controlsEnabled) return;
      if (keyToMove[code] || code === "ShiftLeft" || code === "ShiftRight") {
        if (keyToMove[code]) event.preventDefault();
        keys.add(code);
      } else if (code === "Space") {
        event.preventDefault();
        if (activeVehicle) keys.add(code);
        else if (isGrounded && !event.repeat) { jumpVelocity = 8.5; isGrounded = false; }
      } else if (code === "KeyF" && !event.repeat) {
        event.preventDefault();
        toggleVehicle();
      } else if (code === "KeyE" && !event.repeat) {
        callbacks.current.onInteract(lastNearby);
      }
    };
    const handleKeyUp = (event) => keys.delete(event.code);
    const handleBlur = () => keys.clear();
    const handlePointerDown = (event) => {
      if (!callbacks.current.controlsEnabled || event.button !== 0) return;
      pointerDown = true;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(event.pointerId);
    };
    const handlePointerMove = (event) => {
      // Mouse look is always active while playing. Touch still uses drag so it
      // does not steal the movement-pad gestures on phones.
      if (!callbacks.current.controlsEnabled || (event.pointerType !== "mouse" && !pointerDown)) return;
      const deltaX = event.pointerType === "mouse" ? event.movementX : event.clientX - lastPointerX;
      const deltaY = event.pointerType === "mouse" ? event.movementY : event.clientY - lastPointerY;
      cameraYaw -= deltaX * 0.004 * callbacks.current.cameraSensitivity;
      cameraPitch = THREE.MathUtils.clamp(cameraPitch + deltaY * 0.0025 * callbacks.current.cameraSensitivity, 0.12, 0.68);
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
    };
    const handlePointerUp = () => { pointerDown = false; canvas.style.cursor = "crosshair"; };
    const handleWheel = (event) => {
      if (!callbacks.current.controlsEnabled) return;
      cameraDistance = THREE.MathUtils.clamp(cameraDistance + event.deltaY * 0.012, 10, 32);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);
    canvas.addEventListener("wheel", handleWheel, { passive: true });
    canvas.style.cursor = "crosshair";

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = width < 700 ? 48 : 43;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    const clockColor = new THREE.Color();
    const animate = (now) => {
      frameId = requestAnimationFrame(animate);
      const delta = Math.min((now - (lastFrame || now)) / 1000, 0.05);
      lastFrame = now;
      if (callbacks.current.clockRunning) simulatedMinutes = (simulatedMinutes + delta * 8) % 1440;
      physicsWorld.gravity.set(0, -24, 0);
      const phase = simulatedMinutes / 1440;
      const daylight = THREE.MathUtils.clamp(Math.sin((phase - 0.25) * Math.PI * 2) * 1.2 + 0.12, 0.06, 1);
      const darkness = 1 - daylight;
      const weatherMode = callbacks.current.weather;
      if (weatherMode !== lastWeather) {
        lastWeather = weatherMode;
        const isWet = weatherMode === "rain" || weatherMode === "thunderstorm";
        mats.road.roughness = isWet ? 0.27 : weatherMode === "snow" ? 0.68 : 0.88;
        mats.road.metalness = isWet ? 0.2 : 0.02;
        physicsWorld.defaultContactMaterial.friction = weatherMode === "snow" ? 0.16 : isWet ? 0.4 : 0.72;
        weatherMaterial.color.set(weatherMode === "snow" ? "#f2f7ff" : "#cfe8f3");
        weatherMaterial.size = weatherMode === "snow" ? 0.24 : 0.13;
        weatherMaterial.opacity = weatherMode === "rain" || weatherMode === "snow" ? 0.78 : weatherMode === "thunderstorm" ? 0.92 : 0;
        scene.fog.near = weatherMode === "fog" ? 5 : weatherMode === "thunderstorm" ? 12 : weatherMode === "rain" || weatherMode === "snow" ? 22 : 34;
        scene.fog.far = weatherMode === "fog" ? 58 : weatherMode === "thunderstorm" ? 92 : weatherMode === "rain" || weatherMode === "snow" ? 145 : 420;
        cloudMaterial.color.set(weatherMode === "thunderstorm" || weatherMode === "rain" ? "#677783" : weatherMode === "snow" || weatherMode === "fog" ? "#d8e0de" : "#edf1e8");
      }
      clockColor.copy(skyAt(phase));
      scene.background.copy(clockColor);
      scene.fog.color.copy(clockColor);
      if (weatherMode === "fog" || weatherMode === "snow") scene.fog.color.lerp(new THREE.Color(weatherMode === "snow" ? "#dbe8ed" : "#b3c2c2"), 0.38);
      if (weatherMode === "thunderstorm") scene.fog.color.lerp(new THREE.Color("#485b6c"), 0.36);
      ambient.intensity = 0.38 + daylight * 1.08;
      ambient.color.set(daylight > 0.35 ? "#e8fbeb" : "#94a9e8");
      sun.intensity = 0.12 + daylight * 2.45;
      sun.color.set(phase > 0.19 && phase < 0.3 || phase > 0.66 && phase < 0.78 ? "#ffc28a" : "#fff0ce");
      sun.position.set(Math.cos(phase * Math.PI * 2) * 35, Math.max(-6, Math.sin(phase * Math.PI * 2) * 38), -Math.sin(phase * Math.PI * 2) * 30);
      moon.intensity = 0.08 + darkness * 0.35;
      starMaterial.opacity = Math.pow(darkness, 1.7) * 0.9;
      dustMaterial.opacity = 0.08 + daylight * 0.24;
      dustMaterial.color.set(daylight > 0.4 ? "#fff4c9" : "#d8e5ff");
      windows.forEach((windowMaterial) => { windowMaterial.emissiveIntensity = 0.04 + darkness * 1.25; });
      fireflies.forEach((firefly, index) => {
        firefly.visible = darkness > 0.42;
        firefly.position.y = 1.4 + Math.sin(now * 0.0014 + index) * 0.8;
        firefly.material.opacity = darkness * (0.45 + Math.sin(now * 0.004 + index) * 0.3);
      });
      const isPrecipitating = weatherMode === "rain" || weatherMode === "thunderstorm" || weatherMode === "snow";
      weatherParticles.visible = isPrecipitating;
      const precipitation = weatherGeometry.attributes.position;
      if (isPrecipitating) {
        const fallSpeed = weatherMode === "snow" ? 5 : weatherMode === "thunderstorm" ? 48 : 34;
        for (let index = 0; index < weatherCount; index += 1) {
          let y = precipitation.getY(index) - delta * fallSpeed;
          if (y < 0) {
            y = 24 + Math.random() * 12;
            precipitation.setX(index, player.position.x + (Math.random() - 0.5) * 48);
            precipitation.setZ(index, player.position.z + (Math.random() - 0.5) * 48);
          }
          precipitation.setY(index, y);
          if (weatherMode === "snow") precipitation.setX(index, precipitation.getX(index) + Math.sin(now * 0.0007 + index) * delta * 0.8);
          else precipitation.setX(index, precipitation.getX(index) + delta * (weatherMode === "thunderstorm" ? 4 : 1.6));
        }
        precipitation.needsUpdate = true;
      }
      clouds.forEach((cloud, index) => {
        cloud.position.x += delta * (weatherMode === "windy" ? 2.4 : 0.55);
        cloud.visible = weatherMode !== "clear" || index < 5;
        cloud.position.y = 37 + Math.sin(now * 0.0002 + index) * 1.2;
        if (cloud.position.x > player.position.x + 145) cloud.position.x = player.position.x - 145;
        if (cloud.position.x < player.position.x - 145) cloud.position.x = player.position.x + 145;
        cloud.position.z += Math.sin(now * 0.00012 + index) * delta * (weatherMode === "windy" ? 1.3 : 0.2);
      });
      foliage.forEach((leaf, index) => { leaf.rotation.z = Math.sin(now * (weatherMode === "windy" ? 0.0024 : 0.0007) + index) * (weatherMode === "windy" ? 0.12 : 0.035); });
      if (weatherMode === "thunderstorm" && now > nextLightning) {
        lightningUntil = now + 130;
        nextLightning = now + 6500 + Math.random() * 9000;
      }
      lightning.intensity = now < lightningUntil ? 48 : 0;
      lightning.position.set(player.position.x + 40, 45, player.position.z - 38);
      districtRings.forEach(({ ring, orb }, id) => {
        const selected = callbacks.current.waypoint === id || lastNearby === id;
        ring.material.emissiveIntensity = selected ? 1.2 + Math.sin(now * 0.006) * 0.4 : 0.25 + darkness * 0.5;
        orb.position.y = 3.25 + Math.sin(now * 0.0017 + ring.position.x) * 0.35;
        orb.rotation.y += delta * 0.8;
      });
      regionBeacons.forEach((beacon, id) => {
        beacon.position.y = 4.1 + Math.sin(now * 0.0015 + beacon.position.x) * 0.34;
        beacon.rotation.y += delta * 0.45;
        beacon.material.emissiveIntensity = callbacks.current.waypoint === id ? 1.3 + Math.sin(now * 0.006) * 0.35 : 0.4 + darkness * 0.4;
      });

      let forwardInput = 0;
      let sideInput = 0;
      if (callbacks.current.controlsEnabled) {
        keys.forEach((key) => {
          const direction = keyToMove[key];
          if (direction) { sideInput += direction[0]; forwardInput += direction[1]; }
        });
      }
      const inputLength = Math.hypot(forwardInput, sideInput) || 1;
      forwardInput /= inputLength;
      sideInput /= inputLength;
      // Derive movement from the direction the camera is looking. This keeps
      // A on the visual left and D on the visual right at every camera angle.
      const moveX = -Math.sin(cameraYaw) * forwardInput - Math.cos(cameraYaw) * sideInput;
      const moveZ = Math.cos(cameraYaw) * forwardInput - Math.sin(cameraYaw) * sideInput;
      const collides = (x, z, padding = 0.8) => colliders.some((obstacle) => Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius + padding);

      if (activeVehicle && callbacks.current.controlsEnabled) {
        const body = activeVehicle.userData.physicsBody;
        const yaw = activeVehicle.rotation.y;
        let nextSpeed = activeVehicle.userData.driveSpeed || 0;
        if (keys.has("KeyW")) nextSpeed += activeVehicle.userData.acceleration * delta;
        if (keys.has("KeyS")) {
          nextSpeed -= activeVehicle.userData.acceleration * delta;
        }
        if (keys.has("Space")) {
          const brakeForce = activeVehicle.userData.acceleration * 3.4 * delta;
          nextSpeed = Math.abs(nextSpeed) <= brakeForce ? 0 : nextSpeed - Math.sign(nextSpeed) * brakeForce;
        }
        if (!keys.has("KeyW") && !keys.has("KeyS") && !keys.has("Space")) nextSpeed *= Math.max(0, 1 - delta * 0.48);
        nextSpeed = THREE.MathUtils.clamp(nextSpeed, -activeVehicle.userData.maxSpeed * 0.42, activeVehicle.userData.maxSpeed);
        const steering = (keys.has("KeyA") ? 1 : 0) - (keys.has("KeyD") ? 1 : 0);
        const nextYaw = yaw + steering * activeVehicle.userData.handling * Math.min(Math.abs(nextSpeed) / 5, 1) * (nextSpeed < 0 ? -1 : 1) * delta;
        const nextX = body.position.x + Math.sin(nextYaw) * nextSpeed * delta;
        const nextZ = body.position.z + Math.cos(nextYaw) * nextSpeed * delta;
        if (collides(nextX, nextZ, activeVehicle.userData.kind === "motorcycle" ? 0.8 : 1.55)) {
          nextSpeed *= 0.15;
        } else {
          body.position.set(nextX, 0.88, nextZ);
          activeVehicle.rotation.y = nextYaw;
          body.quaternion.setFromEuler(0, nextYaw, 0);
        }
        body.velocity.set(0, 0, 0);
        body.angularVelocity.set(0, 0, 0);
        activeVehicle.userData.driveSpeed = nextSpeed;
      } else if (callbacks.current.controlsEnabled) {
        const sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
        const walkSpeed = sprinting ? 13 : 8.5;
        const nextX = THREE.MathUtils.clamp(player.position.x + moveX * walkSpeed * delta, -188, 188);
        const nextZ = THREE.MathUtils.clamp(player.position.z + moveZ * walkSpeed * delta, -188, 188);
        if (!collides(nextX, player.position.z)) player.position.x = nextX;
        if (!collides(player.position.x, nextZ)) player.position.z = nextZ;
        if (!isGrounded) {
          jumpVelocity -= 24 * delta;
          player.position.y += jumpVelocity * delta;
          if (player.position.y <= 0) { player.position.y = 0; jumpVelocity = 0; isGrounded = true; }
        }
        moveAmount = moveX || moveZ ? moveAmount + delta * (sprinting ? 17 : 12) : 0;
        legs.forEach((leg, index) => { leg.rotation.x = Math.sin(moveAmount + index * Math.PI) * (moveX || moveZ ? 0.48 : 0.035); });
        arms.forEach((arm, index) => { arm.rotation.x = Math.sin(moveAmount + index * Math.PI + Math.PI) * (moveX || moveZ ? 0.3 : 0.025); });
        if (moveX || moveZ) player.rotation.y = Math.atan2(moveX, moveZ);
      }

      pedestrians.forEach((pedestrian) => {
        const data = pedestrian.userData;
        const targetX = data.targetX - pedestrian.position.x;
        const targetZ = data.targetZ - pedestrian.position.z;
        const targetDistance = Math.hypot(targetX, targetZ);
        if (targetDistance < 1.1) {
          data.targetX = data.homeX + (Math.random() - 0.5) * 22;
          data.targetZ = data.homeZ + (Math.random() - 0.5) * 22;
        } else {
          const nextX = pedestrian.position.x + targetX / targetDistance * data.walkSpeed * delta;
          const nextZ = pedestrian.position.z + targetZ / targetDistance * data.walkSpeed * delta;
          if (!collides(nextX, nextZ, 0.75)) {
            pedestrian.position.x = nextX;
            pedestrian.position.z = nextZ;
            pedestrian.rotation.y = Math.atan2(targetX, targetZ);
          } else {
            data.targetX = data.homeX + (Math.random() - 0.5) * 18;
            data.targetZ = data.homeZ + (Math.random() - 0.5) * 18;
          }
        }
        data.phase += delta * 6;
        data.legs.forEach((leg, index) => { leg.rotation.x = Math.sin(data.phase + index * Math.PI) * 0.28; });
        data.physicsBody.position.set(pedestrian.position.x, 1.3, pedestrian.position.z);
        data.physicsBody.aabbNeedsUpdate = true;
      });
      animals.forEach((animal) => { animal.position.y = Math.abs(Math.sin(now * 0.001 + animal.userData.phase)) * 0.04; });
      birds.forEach((bird) => {
        bird.userData.phase += delta * 11;
        bird.userData.leftWing.rotation.z = Math.sin(bird.userData.phase) * 0.5;
        bird.userData.rightWing.rotation.z = -Math.sin(bird.userData.phase) * 0.5;
        bird.position.x += bird.userData.speed * delta;
        if (bird.position.x > player.position.x + 200) bird.position.x = player.position.x - 200;
      });

      if (callbacks.current.controlsEnabled) physicsWorld.step(1 / 60, delta, 3);
      vehicles.forEach((vehicle) => {
        const body = vehicle.userData.physicsBody;
        if (Math.abs(body.position.x) > 190 || Math.abs(body.position.z) > 190) body.velocity.scale(0, body.velocity);
        vehicle.position.set(body.position.x, body.position.y - 0.78, body.position.z);
        vehicle.quaternion.copy(body.quaternion);
      });
      if (activeVehicle) {
        player.position.set(activeVehicle.position.x, 0, activeVehicle.position.z);
        const body = activeVehicle.userData.physicsBody;
        const forward = new CANNON.Vec3(Math.sin(activeVehicle.rotation.y), 0, Math.cos(activeVehicle.rotation.y));
        if (now - stateUpdateAt > 180) callbacks.current.onVehicle({ active: true, name: activeVehicle.userData.name, kind: activeVehicle.userData.kind, speed: Math.round(Math.abs(body.velocity.dot(forward)) * 3.6) });
      }
      playerPosition.set(player.position.x, 0, player.position.z);
      const horizontalCameraDistance = cameraDistance * (activeVehicle ? 1.35 : 1);
      cameraOffset.set(Math.sin(cameraYaw) * horizontalCameraDistance, 5 + cameraPitch * 13, -Math.cos(cameraYaw) * horizontalCameraDistance);
      cameraTarget.copy(playerPosition).add(cameraOffset);
      let cameraClearance = 1;
      colliders.forEach((obstacle) => {
        if (Math.hypot(obstacle.x - player.position.x, obstacle.z - player.position.z) > horizontalCameraDistance) return;
        const rayX = cameraTarget.x - player.position.x;
        const rayZ = cameraTarget.z - player.position.z;
        const rayLengthSquared = rayX * rayX + rayZ * rayZ || 1;
        const projection = THREE.MathUtils.clamp(((obstacle.x - player.position.x) * rayX + (obstacle.z - player.position.z) * rayZ) / rayLengthSquared, 0, 1);
        if (Math.hypot(player.position.x + rayX * projection - obstacle.x, player.position.z + rayZ * projection - obstacle.z) < obstacle.radius + 0.6) cameraClearance = Math.min(cameraClearance, Math.max(0.28, projection - 0.08));
      });
      cameraTarget.copy(playerPosition).addScaledVector(cameraOffset, cameraClearance);
      camera.position.lerp(cameraTarget, 1 - Math.exp(-delta * 4));
      lookTarget.set(player.position.x, player.position.y + 1.1, player.position.z);
      camera.lookAt(lookTarget);
      cars.forEach((car) => {
        car.position.x += car.userData.speed * delta;
        if (car.position.x > 180) car.position.x = -180;
        if (car.position.x < -180) car.position.x = 180;
      });
      dust.rotation.y = now * 0.000012;
      const target = DISTRICTS.find((district) => Math.hypot(player.position.x - district.position[0], player.position.z - district.position[1]) < 4.5);
      const nearbyId = target?.id || "";
      if (nearbyId !== lastNearby) {
        lastNearby = nearbyId;
        callbacks.current.onNearby(nearbyId);
      }
      const activeRegion = REGIONS.find((region) => Math.hypot(player.position.x - region.position[0], player.position.z - region.position[1]) < (region.id === "downtown" ? 39 : 30));
      const activeRegionId = activeRegion?.id || "";
      if (activeRegionId !== lastRegion) {
        lastRegion = activeRegionId;
        callbacks.current.onRegion(activeRegionId);
      }
      collectibles.forEach((token) => {
        token.rotation.y += delta * 1.5;
        token.position.y = 1.55 + Math.sin(now * 0.002 + token.userData.index) * 0.25;
        if (token.visible && Math.hypot(player.position.x - token.position.x, player.position.z - token.position.z) < 2.4) {
          token.visible = false;
          callbacks.current.onCollect(token.userData.index);
        }
      });
      if (now - stateUpdateAt > 180) {
        stateUpdateAt = now;
        callbacks.current.onPosition({ x: player.position.x, z: player.position.z });
        callbacks.current.onWorldTime({ minutes: Math.floor(simulatedMinutes), daylight });
        if (activeVehicle) {
          const body = activeVehicle.userData.physicsBody;
          callbacks.current.onVehicle({ active: true, name: activeVehicle.userData.name, kind: activeVehicle.userData.kind, speed: Math.round(body.velocity.length() * 3.6) });
        }
      }
      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      canvas.removeEventListener("wheel", handleWheel);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((item) => { item.map?.dispose(); item.dispose(); });
        }
      });
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="world-canvas" aria-label="Three dimensional playable city. Use WASD or arrow keys to explore." />;
}

function DistrictContent({ id, onClose, onSetWaypoint }) {
  const copy = COPY[id];
  if (!copy) return null;
  return (
    <div className="district-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`district-panel district-${id}`} role="dialog" aria-modal="true" aria-labelledby="district-title">
        <div className="panel-topline"><span><i className="live-dot" /> DISTRICT VISIT / {id.toUpperCase()}</span><button className="icon-button close-button" onClick={onClose} aria-label="Close district">×</button></div>
        <p className="panel-eyebrow">{copy.eyebrow}</p>
        <h2 id="district-title">{copy.title}</h2>
        <p className="panel-copy">{copy.text}</p>
        {id === "story" && <div className="story-details"><div><span>BASED IN</span><strong>{copy.detail}</strong></div><div><span>EDUCATION</span><strong>B.Sc. Computer Science · 2021–2025</strong></div><div><span>HIGHLIGHT</span><strong>3rd Rank · SGPA 8.55</strong></div><a className="text-link" href={copy.link} target="_blank" rel="noreferrer">{copy.linkText} ↗</a></div>}
        {id === "projects" && <div className="project-grid">{PROJECTS.map((project, index) => <a className="project-card" href={project.href} target="_blank" rel="noreferrer" key={project.name}><div className="project-image-wrap"><img src={project.image} alt={`${project.name} project preview`} /><span>0{index + 1}</span></div><div className="project-meta"><span>{project.type}</span><b>↗</b></div><h3>{project.name}</h3><p>{project.note}</p></a>)}</div>}
        {id === "skills" && <><div className="stack-grid">{STACK.map((skill, index) => <div className="stack-item" key={skill}><span className="stack-index">0{index + 1}</span><strong>{skill}</strong><span className="stack-mark">✳</span></div>)}</div><div className="service-line"><span>ALSO INTO</span><p>Web design · Frontend development · APIs · Backend systems · Website care</p></div></>}
        {id === "contact" && <div className="contact-grid"><a href="mailto:swasti2g@gmail.com"><span>EMAIL</span><strong>swasti2g@gmail.com</strong><i>↗</i></a><a href="tel:+917041339725"><span>PHONE</span><strong>+91 70413 39725</strong><i>↗</i></a><a href="https://www.linkedin.com/in/swastisunder/" target="_blank" rel="noreferrer"><span>LINKEDIN</span><strong>/swastisunder</strong><i>↗</i></a><a href="https://github.com/swastisunder" target="_blank" rel="noreferrer"><span>GITHUB</span><strong>/swastisunder</strong><i>↗</i></a><a href="https://www.instagram.com/swasti.305/" target="_blank" rel="noreferrer"><span>INSTAGRAM</span><strong>@swasti.305</strong><i>↗</i></a><a href="https://x.com/swastisundr" target="_blank" rel="noreferrer"><span>X / TWITTER</span><strong>@swastisundr</strong><i>↗</i></a></div>}
        <div className="panel-footer"><button className="waypoint-button" onClick={() => { onSetWaypoint(id); onClose(); }}>SET AS WAYPOINT <span>↗</span></button><span>ESC TO RETURN TO THE CITY</span></div>
      </section>
    </div>
  );
}

function TouchPad() {
  const controls = [["KeyW", "↑", "Move north"], ["KeyA", "←", "Move west"], ["KeyS", "↓", "Move south"], ["KeyD", "→", "Move east"]];
  const tapAction = (code) => { window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true })); window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true })); };
  return <><div className="touch-pad" aria-label="Touch movement pad">{controls.map(([code, label, description]) => <button key={code} aria-label={description} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true })); }} onPointerUp={() => window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }))} onPointerCancel={() => window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }))} onLostPointerCapture={() => window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }))}>{label}</button>)}</div><div className="mobile-actions"><button onClick={() => tapAction("Space")} aria-label="Jump">JUMP</button><button onClick={() => tapAction("KeyE")} aria-label="Interact">E · USE</button><button onClick={() => tapAction("KeyF")} aria-label="Enter or exit vehicle">F · DRIVE</button></div></>;
}

export default function App() {
  const [screen, setScreen] = useState("welcome");
  const [pauseOpen, setPauseOpen] = useState(false);
  const [activeDistrict, setActiveDistrict] = useState("");
  const [waypoint, setWaypoint] = useState("");
  const [nearby, setNearby] = useState("");
  const [clockRunning, setClockRunning] = useState(true);
  const [worldTime, setWorldTime] = useState({ minutes: 430, daylight: 0.8 });
  const [playerPosition, setPlayerPosition] = useState({ x: 0, z: 0 });
  const [weather, setWeather] = useState("clear");
  const [cameraSensitivity, setCameraSensitivity] = useState(1);
  const [currentRegion, setCurrentRegion] = useState("downtown");
  const [vehicleHud, setVehicleHud] = useState(null);
  const [collectCount, setCollectCount] = useState(0);
  const [discoveredRegions, setDiscoveredRegions] = useState(() => new Set(["downtown"]));
  const discoveredItems = useRef(new Set());

  const formatTime = (minutes) => {
    const hour = Math.floor(minutes / 60) % 24;
    const minute = minutes % 60;
    return `${String(hour % 12 || 12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
  };
  const phaseLabel = worldTime.daylight < 0.28 ? "NIGHT" : worldTime.daylight < 0.65 ? "GOLDEN HOUR" : "DAYLIGHT";
  const waypointData = REGIONS.find((region) => region.id === waypoint);
  const currentDistrict = DISTRICTS.find((district) => district.id === nearby);
  const currentRegionData = REGIONS.find((region) => region.id === currentRegion);
  const mapX = Math.max(4, Math.min(96, 50 + playerPosition.x * 0.245));
  const mapY = Math.max(4, Math.min(96, 50 + playerPosition.z * 0.245));
  const cycleWeather = () => setWeather((current) => ({ clear: "cloudy", cloudy: "rain", rain: "thunderstorm", thunderstorm: "fog", fog: "snow", snow: "windy", windy: "clear" })[current]);
  const startGame = () => {
    setScreen("loading");
    window.setTimeout(() => setScreen("intro"), 1050);
  };
  const startExploring = () => { setPauseOpen(false); setScreen("game"); };
  const returnHome = () => { setPauseOpen(false); setActiveDistrict(""); setScreen("welcome"); };

  return (
    <main className="game-app" id="world">
      {screen !== "portfolio" && <WorldCanvas activeDistrict={activeDistrict} waypoint={waypoint} clockRunning={clockRunning && screen === "game" && !pauseOpen && !activeDistrict} controlsEnabled={screen === "game" && !pauseOpen && !activeDistrict} weather={weather} cameraSensitivity={cameraSensitivity} onNearby={setNearby} onPosition={setPlayerPosition} onWorldTime={setWorldTime} onRegion={(id) => { setCurrentRegion(id); if (id) setDiscoveredRegions((old) => new Set(old).add(id)); }} onVehicle={setVehicleHud} onCollect={(index) => { if (!discoveredItems.current.has(index)) { discoveredItems.current.add(index); setCollectCount(discoveredItems.current.size); } }} onInteract={(id) => { if (id === "close") setActiveDistrict(""); else if (id) setActiveDistrict(id); }} onPause={() => setPauseOpen((open) => !open)} />}
      <div className="game-vignette" />
      {screen === "welcome" && <WelcomeScreen onPortfolio={() => setScreen("portfolio")} onGame={startGame} />}
      {screen === "loading" && <LoadingScreen />}
      {screen === "intro" && <GameIntro onStart={startExploring} onBack={returnHome} />}
      {screen === "portfolio" && <NormalPortfolio onBack={() => setScreen("welcome")} />}
      {screen === "game" && <header className="topbar">
        <a className="brand" href="#world" aria-label="Swastisunder developer world home"><span className="brand-icon">SB</span><span className="brand-copy">SWASTI<span>.WORLD</span></span></a>
        <nav className="district-nav" aria-label="World regions">{REGIONS.map((region) => <button key={region.id} className={waypoint === region.id ? "nav-district selected" : "nav-district"} onClick={() => setWaypoint(region.id)}><i style={{ backgroundColor: region.color }} />{region.short}</button>)}</nav>
        <button className="weather-control" onClick={cycleWeather} title="Change the city weather"><span>{({ clear: "☀", cloudy: "☁", rain: "☂", thunderstorm: "ϟ", fog: "≋", snow: "❄", windy: "↝" })[weather]}</span><small>{weather.toUpperCase()}</small></button>
        <button className="clock-control" onClick={() => setClockRunning((running) => !running)} aria-label={clockRunning ? "Pause day and night cycle" : "Resume day and night cycle"} title="Pause or resume the city clock"><span className="weather-icon">{worldTime.daylight < 0.28 ? "☾" : worldTime.daylight < 0.65 ? "◒" : "☼"}</span><span className="clock-readout"><b>{formatTime(worldTime.minutes)}</b><small>{phaseLabel}</small></span><i className={clockRunning ? "clock-state playing" : "clock-state"} /></button>
        <button className="pause-button" onClick={() => setPauseOpen(true)} aria-label="Pause game">Ⅱ</button>
      </header>}

      {screen === "game" && <><section className="intro-overlay" aria-label="Portfolio introduction"><p className="intro-kicker"><i /> FULL-STACK DEVELOPER <span>·</span> SURAT, INDIA</p><h1>Hi, I’m<br /><em>Swasti.</em></h1><p className="intro-description">I build thoughtful digital things, one curious experiment at a time.</p><div className="intro-links"><button onClick={() => { setWaypoint("projects"); setActiveDistrict("projects"); }}>VIEW MY WORK <span>↗</span></button><a href="https://www.linkedin.com/in/swastisunder/" target="_blank" rel="noreferrer">LET'S CONNECT ↗</a></div></section>

      <div className="district-caption"><span className="caption-icon">{currentDistrict?.symbol || "⌖"}</span><div><small>{currentDistrict ? "PORTFOLIO LANDMARK" : "CURRENT REGION"}</small><b>{currentDistrict?.name || currentRegionData?.name || "Open Country"}</b></div>{nearby && <button onClick={() => setActiveDistrict(nearby)}>EXPLORE <span>↗</span></button>}</div>

      <aside className="minimap" aria-label="World map"><div className="minimap-heading"><span>FIELD MAP</span><small>{discoveredRegions.size}/{REGIONS.length} REGIONS</small></div><div className="map-body">{REGIONS.map((region) => <button key={region.id} className={`map-pin ${waypoint === region.id ? "pin-active" : ""}`} style={{ left: `${50 + region.position[0] * 0.245}%`, top: `${50 + region.position[1] * 0.245}%`, "--pin": region.color }} onClick={() => setWaypoint(region.id)} aria-label={`Set waypoint: ${region.name}`} />)}<span className="map-player" style={{ left: `${mapX}%`, top: `${mapY}%` }} /></div><div className="map-footer"><span><i /> YOU ARE HERE</span><span>{waypointData ? `↗ ${waypointData.short.toUpperCase()}` : `${collectCount}/8 FINDS`}</span></div></aside>

      <div className="game-hud"><div className="quest-line"><span className="quest-mark">✳</span><div><small>{waypointData ? "WAYPOINT SET" : `${discoveredRegions.size}/${REGIONS.length} REGIONS · ${collectCount}/8 FINDS`}</small><strong>{waypointData ? `Find your way to ${waypointData.name}` : currentRegionData?.name || "Open Country"}</strong></div></div>{vehicleHud?.active && <div className="vehicle-readout"><span>{vehicleHud.name}</span><b>{vehicleHud.speed}<small> KM/H</small></b></div>}<div className="control-legend"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><small>{vehicleHud?.active ? "DRIVE / REVERSE" : "MOVE"}</small></span><span><kbd>SHIFT</kbd><small>RUN</small></span><span><kbd>SPACE</kbd><small>{vehicleHud?.active ? "BRAKE" : "JUMP"}</small></span><span><kbd>E</kbd><small>USE</small></span><span><kbd>F</kbd><small>DRIVE</small></span><span><kbd>MOVE</kbd><small>LOOK</small></span><span><kbd>ESC</kbd><small>PAUSE</small></span></div></div>
      <TouchPad />
      <footer className="world-footer"><span>AN INTERACTIVE PORTFOLIO BY SWASTISUNDER BADATYA</span><span>DAY CYCLE · 3 MIN <i>✦</i> BUILT WITH THREE.JS</span></footer></>}
      {screen === "game" && activeDistrict && <DistrictContent id={activeDistrict} onClose={() => setActiveDistrict("")} onSetWaypoint={(id) => setWaypoint(({ story: "downtown", projects: "downtown", skills: "pinevale", contact: "downtown" })[id] || "downtown")} />}
      {screen === "game" && pauseOpen && <PauseMenu onResume={() => setPauseOpen(false)} onHome={returnHome} clockRunning={clockRunning} onClockToggle={() => setClockRunning((running) => !running)} weather={weather} onWeatherToggle={cycleWeather} cameraSensitivity={cameraSensitivity} onSensitivityChange={setCameraSensitivity} />}
    </main>
  );
}
