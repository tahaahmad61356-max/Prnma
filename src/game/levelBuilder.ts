import * as THREE from 'three';
import { ChapterId, QualityPreset } from './types';
import { MaterialLibrary } from './textures';
import { AABB, EnemySpawn } from './enemies';

export interface WalkSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  // Linear ramp height interpolation along Z or X, or flat y
  y0: number;
  y1: number;
  axis?: 'z' | 'x';
}

export interface DoorEntity {
  id: string;
  pivot: THREE.Group;
  colliderIndex: number;
  isOpen: boolean;
  targetAngle: number;
  currentAngle: number;
  requiredKey?: string;
  requiredPuzzle?: string;
  label: string;
  worldPos: THREE.Vector3;
}

export interface InteractableEntity {
  id: string;
  type: 'pickup_key' | 'pickup_medkit' | 'pickup_ammo' | 'pickup_battery' | 'pickup_weapon' | 'document' | 'puzzle' | 'door' | 'switch' | 'chapter_exit' | 'final_altar';
  label: string;
  worldPos: THREE.Vector3;
  mesh: THREE.Object3D;
  collected: boolean;
  payload?: {
    itemId?: string;
    itemName?: string;
    docId?: string;
    puzzleId?: string;
    puzzleType?: 'lunar_dial' | 'keypad' | 'nakshatra_pillars' | 'resonance_nodes' | 'lab_fuses' | 'final_gateway';
    weaponId?: 'revolver' | 'shotgun';
    ammoType?: 'revolver' | 'shotgun';
    amount?: number;
    doorId?: string;
    switchId?: string;
    nextChapter?: ChapterId;
  };
}

export interface FlickerLight {
  light: THREE.PointLight;
  baseIntensity: number;
  speed: number;
  phase: number;
  powerLinked?: boolean;
}

export interface FloatingObject {
  mesh: THREE.Object3D;
  baseY: number;
  amp: number;
  speed: number;
  rotSpeed: number;
}

export interface BuiltLevel {
  group: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  colliders: AABB[];
  walkSurfaces: WalkSurface[];
  doors: DoorEntity[];
  interactables: InteractableEntity[];
  enemySpawns: EnemySpawn[];
  flickerLights: FlickerLight[];
  floatingObjects: FloatingObject[];
  rainSystem: THREE.Points | null;
  dustSystem: THREE.Points | null;
  skyColor: number;
  fogDensity: number;
  moonMesh: THREE.Mesh;
  powerRestored: boolean;
  puzzleProgress: Record<string, number>;
  updateDynamic: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

export function buildChapterLevel(
  chapter: ChapterId,
  mats: MaterialLibrary,
  quality: QualityPreset,
  isSoftwareGl: boolean
): BuiltLevel {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const walkSurfaces: WalkSurface[] = [];
  const doors: DoorEntity[] = [];
  const interactables: InteractableEntity[] = [];
  const enemySpawns: EnemySpawn[] = [];
  const flickerLights: FlickerLight[] = [];
  const floatingObjects: FloatingObject[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  let skyColor = 0x070910;
  let fogDensity = 0.032;
  let spawnPos = new THREE.Vector3(0, 0, 32);
  let spawnYaw = 0;
  let powerRestored = chapter !== 2;

  const puzzleProgress: Record<string, number> = {
    nakshatra_0: 0,
    nakshatra_1: 0,
    nakshatra_2: 0,
    resonance_count: 0,
    fuses_collected: 0,
  };

  // --- Helper builders ---
  const addBox = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collide = true,
    castShadow = false,
    receiveShadow = true
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow && !isSoftwareGl;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);
    if (collide) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return mesh;
  };

  const addFloor = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    mat: THREE.Material,
    registerWalk = true
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.24, d)), mat);
    mesh.position.set(x, y - 0.12, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    if (registerWalk) {
      walkSurfaces.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        y0: y,
        y1: y,
      });
    }
    return mesh;
  };

  const addStairRamp = (
    cx: number,
    czStart: number,
    czEnd: number,
    width: number,
    yStart: number,
    yEnd: number,
    steps: number,
    mat: THREE.Material
  ) => {
    const minZ = Math.min(czStart, czEnd);
    const maxZ = Math.max(czStart, czEnd);
    walkSurfaces.push({
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ,
      maxZ,
      y0: czStart < czEnd ? yStart : yEnd,
      y1: czStart < czEnd ? yEnd : yStart,
      axis: 'z',
    });
    const dz = (czEnd - czStart) / steps;
    const dy = (yEnd - yStart) / steps;
    for (let i = 0; i < steps; i++) {
      const sy = yStart + dy * (i + 0.5);
      const sz = czStart + dz * (i + 0.5);
      addBox(cx, sy - 0.12, sz, width, Math.abs(dy) + 0.24, Math.abs(dz) + 0.06, mat, false, false, true);
    }
  };

  const addDoor = (
    id: string,
    x: number,
    y: number,
    z: number,
    axis: 'z' | 'x',
    label: string,
    requiredKey?: string,
    requiredPuzzle?: string
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(axis === 'z' ? x - 0.9 : x, y, axis === 'x' ? z - 0.9 : z);
    const leaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(axis === 'z' ? 1.8 : 0.14, 2.8, axis === 'z' ? 0.14 : 1.8)),
      mats.carvedDoor
    );
    leaf.position.set(axis === 'z' ? 0.9 : 0, 1.4, axis === 'x' ? 0.9 : 0);
    leaf.castShadow = !isSoftwareGl;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    // Brass handle
    const handle = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.06, 8, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xc29b3f, metalness: 0.85, roughness: 0.25 }))
    );
    handle.position.set(axis === 'z' ? 1.58 : 0.1, 1.25, axis === 'x' ? 1.58 : 0.1);
    pivot.add(handle);
    group.add(pivot);

    const colliderIndex = colliders.length;
    colliders.push({
      minX: x - (axis === 'z' ? 0.95 : 0.15),
      maxX: x + (axis === 'z' ? 0.95 : 0.15),
      minY: y,
      maxY: y + 2.8,
      minZ: z - (axis === 'x' ? 0.95 : 0.15),
      maxZ: z + (axis === 'x' ? 0.95 : 0.15),
    });

    const door: DoorEntity = {
      id,
      pivot,
      colliderIndex,
      isOpen: false,
      targetAngle: 0,
      currentAngle: 0,
      requiredKey,
      requiredPuzzle,
      label,
      worldPos: new THREE.Vector3(x, y + 1.3, z),
    };
    doors.push(door);

    interactables.push({
      id: `interact_${id}`,
      type: 'door',
      label: requiredKey ? `${label} (Locked)` : label,
      worldPos: door.worldPos.clone(),
      mesh: pivot,
      collected: false,
      payload: { doorId: id },
    });
  };

  const addLanternLight = (x: number, y: number, z: number, color = 0xff9b44, intensity = 3.2, distance = 14, flicker = true, powerLinked = false) => {
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(x, y, z);
    const frame = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 8)),
      mats.rustedMetal
    );
    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.08, 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({ color }))
    );
    lanternGroup.add(frame, bulb);
    group.add(lanternGroup);

    const light = new THREE.PointLight(color, intensity, distance, 1.6);
    light.position.set(x, y - 0.1, z);
    group.add(light);
    if (flicker) {
      flickerLights.push({
        light,
        baseIntensity: intensity,
        speed: 4 + Math.random() * 5,
        phase: Math.random() * 10,
        powerLinked,
      });
    }
    return light;
  };

  const addPickup = (
    id: string,
    type: InteractableEntity['type'],
    label: string,
    x: number,
    y: number,
    z: number,
    colorHex: number,
    payload: InteractableEntity['payload']
  ) => {
    const holder = new THREE.Group();
    holder.position.set(x, y + 0.18, z);

    const core = new THREE.Mesh(
      trackGeo(
        type === 'document'
          ? new THREE.BoxGeometry(0.32, 0.04, 0.42)
          : type === 'pickup_key'
          ? new THREE.TorusGeometry(0.12, 0.035, 8, 16)
          : new THREE.BoxGeometry(0.28, 0.2, 0.24)
      ),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.45,
          roughness: 0.35,
          metalness: type === 'pickup_key' || type === 'pickup_weapon' ? 0.75 : 0.15,
        })
      )
    );
    holder.add(core);

    const haloRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.22, 0.26, 20)),
      trackMat(new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }))
    );
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = -0.14;
    holder.add(haloRing);

    group.add(holder);
    floatingObjects.push({ mesh: core, baseY: core.position.y, amp: 0.04, speed: 2.2, rotSpeed: 0.9 });

    interactables.push({
      id,
      type,
      label,
      worldPos: new THREE.Vector3(x, y + 0.35, z),
      mesh: holder,
      collected: false,
      payload,
    });
  };

  const addTable = (x: number, y: number, z: number, w = 1.8, d = 1.0) => {
    addBox(x, y + 0.76, z, w, 0.08, d, mats.darkWood, true, true, true);
    const lx = w / 2 - 0.1;
    const lz = d / 2 - 0.1;
    addBox(x - lx, y + 0.36, z - lz, 0.09, 0.72, 0.09, mats.darkWood, false);
    addBox(x + lx, y + 0.36, z - lz, 0.09, 0.72, 0.09, mats.darkWood, false);
    addBox(x - lx, y + 0.36, z + lz, 0.09, 0.72, 0.09, mats.darkWood, false);
    addBox(x + lx, y + 0.36, z + lz, 0.09, 0.72, 0.09, mats.darkWood, false);
  };

  const addForestPerimeter = (innerR: number, outerR: number, count: number) => {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.38, 5.5, 7));
    const crownGeo = trackGeo(new THREE.ConeGeometry(2.2, 5.5, 7));
    const trunks = new THREE.InstancedMesh(trunkGeo, mats.foliageBark, count);
    const crowns = new THREE.InstancedMesh(crownGeo, mats.foliageLeaves, count);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const r = innerR + Math.random() * (outerR - innerR);
      const tx = Math.cos(ang) * r;
      const tz = Math.sin(ang) * r;
      const s = 0.8 + Math.random() * 0.65;

      dummy.position.set(tx, 2.75 * s, tz);
      dummy.rotation.set(0, Math.random() * Math.PI, (Math.random() - 0.5) * 0.06);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 6.2 * s, tz);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);

      tint.setHSL(0.35 + (Math.random() - 0.5) * 0.04, 0.28, 0.14 + Math.random() * 0.08);
      crowns.setColorAt(i, tint);
    }
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    group.add(trunks, crowns);
  };

  // Purnima Full Moon in sky
  const moonColor = chapter === 4 || chapter === 6 ? 0xff4d3b : 0xf6eed6;
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(5.5, 24, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: moonColor, fog: false }))
  );
  moonMesh.position.set(-22, 48, -95);
  group.add(moonMesh);

  // =========================================================================
  // CHAPTER 1 — DEVGARH FORGOTTEN VILLAGE & ZAMINDAR HAVELI
  // =========================================================================
  if (chapter === 1) {
    skyColor = 0x060911;
    fogDensity = 0.032;
    spawnPos = new THREE.Vector3(0, 0, 38);
    spawnYaw = 0;

    // Vast village & forest earth extending far beyond play area (natural horizon)
    addFloor(0, 0, 12, 160, 160, mats.mudGround, true);
    addFloor(0, 0.02, 24, 4.4, 34, mats.cobblePath, false); // Main village road
    addForestPerimeter(28, 72, quality === 'LOW' ? 50 : 95);

    // Abandoned Colonial Jeep on village road
    const jeep = new THREE.Group();
    jeep.position.set(-3.6, 0, 30);
    jeep.rotation.y = 0.38;
    const jeepBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.85, 3.8)), mats.rustedMetal);
    jeepBody.position.y = 0.72;
    const jeepCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.75, 1.8)), mats.rustedMetal);
    jeepCab.position.set(0, 1.45, -0.35);
    jeep.add(jeepBody, jeepCab);
    [-0.95, 0.95].forEach((wx) => {
      [-1.2, 1.2].forEach((wz) => {
        const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.25, 12)), mats.voidObsidian);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.4, wz);
        jeep.add(wheel);
      });
    });
    group.add(jeep);
    colliders.push({ minX: -5.2, maxX: -2.0, minY: 0, maxY: 2.2, minZ: 27.8, maxZ: 32.2 });

    // Village Well (landmark)
    const well = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.25, 1.0, 14)), mats.templeStone);
    well.position.set(4.5, 0.5, 25);
    group.add(well);
    colliders.push({ minX: 3.3, maxX: 5.7, minY: 0, maxY: 1.5, minZ: 23.8, maxZ: 26.2 });
    addLanternLight(4.5, 1.8, 25, 0xff9a3c, 2.8, 13, true);

    // Abandoned Village Cottage (West side of road, z=21) -> holds Haveli Gate Key!
    addFloor(-9, 0.03, 21, 7, 7, mats.darkWood, true);
    addBox(-9, 1.6, 17.5, 7, 3.2, 0.3, mats.brickWall);
    addBox(-9, 1.6, 24.5, 7, 3.2, 0.3, mats.brickWall);
    addBox(-12.5, 1.6, 21, 0.3, 3.2, 7, mats.brickWall);
    addBox(-5.5, 1.6, 18.6, 0.3, 3.2, 2.2, mats.brickWall);
    addBox(-5.5, 1.6, 23.4, 0.3, 3.2, 2.2, mats.brickWall);
    addBox(-9, 3.3, 21, 7.4, 0.25, 7.4, mats.darkWood, false);
    addTable(-10.2, 0, 21, 1.6, 1.0);
    addLanternLight(-10.2, 1.4, 21, 0xffaa44, 3.2, 11, true);
    addPickup('key_haveli_gate', 'pickup_key', 'Take Iron Haveli Gate Key', -10.2, 0.8, 21, 0xf59e0b, {
      itemId: 'key_haveli_gate',
      itemName: 'Iron Haveli Gate Key',
    });
    addPickup('doc_village', 'document', 'Read Torn Panchayat Notice', -7.2, 0.05, 19.2, 0xe5e7eb, {
      docId: 'doc_village_chronicle',
    });

    // Broken Cottage East (z=18) with Ammo & Medkit
    addFloor(9.5, 0.03, 18, 6, 6, mats.darkWood, true);
    addBox(9.5, 1.5, 15, 6, 3.0, 0.3, mats.brickWall);
    addBox(12.5, 1.5, 18, 0.3, 3.0, 6, mats.brickWall);
    addBox(9.5, 1.5, 21, 6, 3.0, 0.3, mats.brickWall);
    addPickup('ch1_ammo_1', 'pickup_ammo', 'Take .38 Revolver Cartridges (6)', 10.5, 0, 18, 0x38bdf8, {
      ammoType: 'revolver',
      amount: 6,
    });

    // Haveli Perimeter Wall & Wrought-Iron Gate at z = 9
    addBox(-11, 2.0, 9, 18, 4.0, 0.6, mats.brickWall);
    addBox(11, 2.0, 9, 18, 4.0, 0.6, mats.brickWall);
    addDoor('door_haveli_gate', 0, 0, 9, 'z', 'Unlock Haveli Main Gate', 'key_haveli_gate');
    addLanternLight(-2.4, 2.8, 9.6, 0xff9b44, 3.8, 16, true);
    addLanternLight(2.4, 2.8, 9.6, 0xff9b44, 3.8, 16, true);

    // === RESIDENT EVIL-INSPIRED ZAMINDAR HAVELI ===
    // Grand Entrance Hall (x: -9..9, z: -8..8, height 8.4m)
    addFloor(0, 0.04, 0, 18, 16, mats.haveliMarble, true);
    addBox(0, 8.4, 0, 18.6, 0.4, 16.6, mats.darkWood, false); // High roof
    // Front facade walls around main entrance door
    addBox(-5.4, 4.2, 8, 7.2, 8.4, 0.5, mats.plasterWall);
    addBox(5.4, 4.2, 8, 7.2, 8.4, 0.5, mats.plasterWall);
    addBox(0, 5.6, 8, 3.6, 5.6, 0.5, mats.plasterWall);
    addDoor('door_haveli_front', 0, 0, 8, 'z', 'Open Zamindar Haveli Doors');
    addLanternLight(0, 5.8, 0, 0xffa952, 5.5, 22, true); // Grand Chandelier

    // Massive Double Staircase leading from Hall (z=-1) up to Upper Gallery (y=4.2, z=-7)
    addStairRamp(0, 0, -7, 3.6, 0, 4.2, 14, mats.darkWood);
    // Staircase side banisters
    addBox(-1.9, 2.5, -3.5, 0.25, 4.6, 7.2, mats.darkWood, true);
    addBox(1.9, 2.5, -3.5, 0.25, 4.6, 7.2, mats.darkWood, true);

    // Upper Gallery Floor (y=4.2, x:-12..12, z:-16..-7)
    addFloor(0, 4.2, -11.5, 24, 9, mats.darkWood, true);
    addBox(-12, 6.2, -11.5, 0.4, 4.0, 9, mats.plasterWall);
    addBox(12, 6.2, -11.5, 0.4, 4.0, 9, mats.plasterWall);
    addBox(0, 6.2, -16, 24, 4.0, 0.4, mats.plasterWall);
    // Gallery front railing (walk-safe except stair opening)
    addBox(-6.8, 4.75, -7, 10.2, 1.1, 0.25, mats.darkWood, true);
    addBox(6.8, 4.75, -7, 10.2, 1.1, 0.25, mats.darkWood, true);
    addLanternLight(-6, 6.8, -11.5, 0xff9a44, 3.2, 14, true);
    addLanternLight(6, 6.8, -11.5, 0xff9a44, 3.2, 14, true);

    // Locked Master Bedroom (Upper East Wing x: 4..12, z: -16..-7)
    addBox(4, 6.2, -11.5, 0.4, 4.0, 5.4, mats.plasterWall);
    addDoor('door_master_bedroom', 4, 4.2, -14.2, 'x', 'Unlock Master Bedroom', 'key_master_bedroom');
    addTable(8.5, 4.2, -12, 2.2, 1.6); // Antique bed/desk frame
    addPickup('key_basement', 'pickup_key', 'Take Basement Iron Key', 8.5, 5.0, -12, 0xf59e0b, {
      itemId: 'key_basement',
      itemName: 'Basement Iron Key',
    });
    addPickup('ch1_medkit_bed', 'pickup_medkit', 'Take Herbal First-Aid Kit', 10.4, 4.2, -9.2, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    // West Corridor -> Dining Hall & Abandoned Kitchen (x: -20..-9, z: -8..8)
    addBox(-9, 2.1, 4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addBox(-9, 2.1, -4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addDoor('door_dining_hall', -9, 0, 0, 'x', 'Open Dining Hall Door');
    addFloor(-14.5, 0.04, 0, 11, 16, mats.darkWood, true);
    addBox(-20, 2.1, 0, 0.4, 4.2, 16, mats.plasterWall);
    addBox(-14.5, 2.1, 8, 11, 4.2, 0.4, mats.plasterWall);
    addBox(-14.5, 2.1, -8, 11, 4.2, 0.4, mats.plasterWall);
    addBox(-14.5, 4.2, 0, 11, 0.3, 16, mats.darkWood, false);
    addTable(-14.5, 0, 2.2, 2.0, 4.4); // Long Dining Table
    addTable(-16.5, 0, -5.2, 2.4, 1.2); // Kitchen counter
    addLanternLight(-14.5, 3.3, 0, 0xff8c42, 3.4, 14, true);
    addPickup('doc_ledger', 'document', 'Read Zamindar Kitchen Ledger', -14.5, 0.8, 2.2, 0xe5e7eb, {
      docId: 'doc_haveli_ledger',
    });
    addPickup('ch1_battery_kit', 'pickup_battery', 'Take Dry-Cell Battery', -16.5, 0.8, -5.2, 0xfacc15, {
      itemId: 'battery',
      itemName: 'Dry-Cell Battery',
      amount: 1,
    });

    // East Corridor -> Library & Secret Passage (x: 9..20, z: -8..8)
    addBox(9, 2.1, 4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addBox(9, 2.1, -4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addDoor('door_library', 9, 0, 0, 'x', 'Open Haveli Library Door');
    addFloor(14.5, 0.04, 0, 11, 16, mats.darkWood, true);
    addBox(20, 2.1, 0, 0.4, 4.2, 16, mats.plasterWall);
    addBox(14.5, 2.1, 8, 11, 4.2, 0.4, mats.plasterWall);
    addBox(14.5, 4.2, 0, 11, 0.3, 16, mats.darkWood, false);
    // Bookshelves
    addBox(18.8, 1.8, 4.5, 0.8, 3.4, 3.2, mats.darkWood, true);
    addBox(18.8, 1.8, -4.5, 0.8, 3.4, 3.2, mats.darkWood, true);
    addLanternLight(14.5, 3.3, 0, 0xf59e0b, 3.5, 14, true);

    // Library Lunar Dial Puzzle Pedestal (unlocks Secret Treasure Alcove at z=-8)
    const dialPedestal = addBox(14.5, 0.7, 0, 1.0, 1.4, 1.0, mats.templeCarvedPillar, true);
    interactables.push({
      id: 'puzzle_lunar_dial',
      type: 'puzzle',
      label: 'Inspect Lunar Dial Mechanism',
      worldPos: new THREE.Vector3(14.5, 1.5, 0),
      mesh: dialPedestal,
      collected: false,
      payload: { puzzleId: 'puzzle_lunar_dial', puzzleType: 'lunar_dial' },
    });

    // Secret Passage Door behind Library (z = -8) -> Hidden Treasure Room (x: 11..18, z: -15..-8)
    addBox(11.6, 2.1, -8, 5.2, 4.2, 0.4, mats.plasterWall);
    addBox(17.8, 2.1, -8, 4.4, 4.2, 0.4, mats.plasterWall);
    addDoor('door_secret_study', 14.5, 0, -8, 'z', 'Secret Library Passage', undefined, 'puzzle_lunar_dial');
    addFloor(14.5, 0.04, -11.5, 7, 7, mats.templeStone, true);
    addBox(11, 2.1, -11.5, 0.4, 4.2, 7, mats.brickWall);
    addBox(18, 2.1, -11.5, 0.4, 4.2, 7, mats.brickWall);
    addBox(14.5, 2.1, -15, 7, 4.2, 0.4, mats.brickWall);
    addBox(14.5, 4.2, -11.5, 7, 0.3, 7, mats.brickWall, false);
    addPickup('key_master_bedroom', 'pickup_key', 'Take Brass Master Bedroom Key', 14.5, 0.1, -12, 0xfbbf24, {
      itemId: 'key_master_bedroom',
      itemName: 'Brass Master Bedroom Key',
    });
    addPickup('ch1_shotgun_treasure', 'pickup_weapon', 'Take Ritual Double-Barrel Shotgun', 16.0, 0.1, -12, 0xef4444, {
      weaponId: 'shotgun',
    });

    // Back Hall Wall + Basement Entrance (z = -8, x = -9..9)
    addBox(-5.4, 2.1, -8, 7.2, 4.2, 0.5, mats.plasterWall);
    addBox(5.4, 2.1, -8, 7.2, 4.2, 0.5, mats.plasterWall);
    addDoor('door_basement', 0, 0, -8, 'z', 'Unlock Basement Descent', 'key_basement');

    // Basement Stair Descent (z: -8 -> -18, y: 0 -> -3.6) & Underground Tunnel (z: -18 -> -34)
    addStairRamp(0, -8, -18, 3.2, 0, -3.6, 12, mats.templeStone);
    addBox(-1.8, -0.5, -13, 0.4, 6.2, 10, mats.brickWall);
    addBox(1.8, -0.5, -13, 0.4, 6.2, 10, mats.brickWall);
    addFloor(0, -3.6, -26, 8, 16, mats.templeStone, true);
    addBox(-4, -1.8, -26, 0.4, 3.6, 16, mats.brickWall);
    addBox(4, -1.8, -26, 0.4, 3.6, 16, mats.brickWall);
    addBox(0, -1.8, -34, 8, 3.6, 0.4, mats.brickWall);
    addBox(0, 0.1, -26, 8, 0.3, 16, mats.brickWall, false);
    addLanternLight(0, -1.0, -24, 0xdc2626, 3.4, 15, true);

    // Chapter 1 Exit Gate in Underground Tunnel
    const ch1Exit = addBox(0, -2.3, -33.2, 2.2, 2.6, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch1',
      type: 'chapter_exit',
      label: 'Enter Tunnel to Devgarh Sanatorium (Chapter 2)',
      worldPos: new THREE.Vector3(0, -2.2, -32.8),
      mesh: ch1Exit,
      collected: false,
      payload: { nextChapter: 2 },
    });

    // Enemies in Chapter 1
    enemySpawns.push(
      { id: 'c1_e1', type: 'cursed_resident', name: 'Cursed Villager', position: [-14, 0, -2], patrolRadius: 3.5 },
      { id: 'c1_e2', type: 'cursed_resident', name: 'Haveli Stalker', position: [14, 0, 3], patrolRadius: 3.5 },
      { id: 'c1_e3', type: 'shadow_entity', name: 'Shadow Entity', position: [0, 4.2, -12], patrolRadius: 4.5 },
      { id: 'c1_e4', type: 'shadow_entity', name: 'Cellar Wraith', position: [0, -3.6, -27], patrolRadius: 3.0 }
    );
  }

  // =========================================================================
  // CHAPTER 2 — THE SILENT HOSPITAL
  // =========================================================================
  else if (chapter === 2) {
    skyColor = 0x05080a;
    fogDensity = 0.042;
    spawnPos = new THREE.Vector3(0, 0, 14);
    spawnYaw = 0;

    // Reception & Main Long Hospital Corridor (x: -4..4, z: -22..16)
    addFloor(0, 0, -3, 8, 38, mats.hospitalTile, true);
    addBox(0, 3.8, -3, 8.4, 0.3, 38, mats.labConcrete, false);
    addBox(0, 1.9, 16, 8, 3.8, 0.4, mats.plasterWall);
    addBox(0, 1.9, -22, 8, 3.8, 0.4, mats.plasterWall);
    // Corridor side walls with doorways to East Emergency Room & West Operation Theatre
    addBox(-4, 1.9, 9, 0.4, 3.8, 14, mats.plasterWall);
    addBox(-4, 1.9, -11, 0.4, 3.8, 18, mats.plasterWall);
    addBox(4, 1.9, 9, 0.4, 3.8, 14, mats.plasterWall);
    addBox(4, 1.9, -11, 0.4, 3.8, 18, mats.plasterWall);

    addLanternLight(0, 3.3, 10, 0x93c5fd, 2.5, 13, true, false);
    addLanternLight(0, 3.3, 0, 0xbae6fd, 3.4, 15, true, true);
    addLanternLight(0, 3.3, -12, 0xbae6fd, 3.4, 15, true, true);

    // Hospital Gurneys in corridor
    addTable(1.8, 0, 4, 1.0, 2.2);
    addTable(-1.8, 0, -8, 1.0, 2.2);

    // East Emergency Room (x: 4..16, z: -6..6)
    addFloor(10, 0, 0, 12, 12, mats.hospitalTile, true);
    addBox(16, 1.9, 0, 0.4, 3.8, 12, mats.plasterWall);
    addBox(10, 1.9, 6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(10, 1.9, -6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(10, 3.8, 0, 12, 0.3, 12, mats.labConcrete, false);
    addDoor('door_er', 4, 0, 0, 'x', 'Open Emergency Room');

    // Emergency Power Switchboard
    const powerPanel = addBox(14.8, 1.4, -3, 0.4, 1.2, 0.9, mats.labSteel, true);
    interactables.push({
      id: 'switch_hospital_power',
      type: 'switch',
      label: 'Restore Emergency Generator Power',
      worldPos: new THREE.Vector3(14.4, 1.4, -3),
      mesh: powerPanel,
      collected: false,
      payload: { switchId: 'hospital_power' },
    });
    addPickup('doc_hospital_1', 'document', 'Read Quarantine Intake #409', 9.5, 0.8, 2, 0xe5e7eb, {
      docId: 'doc_hospital_intake',
    });
    addTable(9.5, 0, 2, 1.8, 1.0);
    addPickup('ch2_ammo_1', 'pickup_ammo', 'Take Shotgun Shells (4)', 12.5, 0, 4, 0xef4444, {
      ammoType: 'shotgun',
      amount: 4,
    });

    // West Operation Theatre (x: -16..-4, z: -6..6) -> Locked by Keypad 1984
    addFloor(-10, 0, 0, 12, 12, mats.bloodHospitalTile, true);
    addBox(-16, 1.9, 0, 0.4, 3.8, 12, mats.plasterWall);
    addBox(-10, 1.9, 6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(-10, 1.9, -6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(-10, 3.8, 0, 12, 0.3, 12, mats.labConcrete, false);
    addDoor('door_op_theatre', -4, 0, 0, 'x', 'Operation Theatre Keypad', undefined, 'puzzle_hospital_keypad');

    const keypadBox = addBox(-4.3, 1.4, 1.6, 0.25, 0.45, 0.35, mats.crimsonRune, true);
    interactables.push({
      id: 'puzzle_hospital_keypad',
      type: 'puzzle',
      label: 'Enter Operation Theatre Passcode',
      worldPos: new THREE.Vector3(-4.0, 1.4, 1.6),
      mesh: keypadBox,
      collected: false,
      payload: { puzzleId: 'puzzle_hospital_keypad', puzzleType: 'keypad' },
    });

    addTable(-10.5, 0, 0, 1.4, 2.6); // Operating table
    addLanternLight(-10.5, 3.2, 0, 0xf87171, 3.6, 14, true, true);
    addPickup('key_morgue', 'pickup_key', 'Take Underground Morgue Keycard', -10.5, 0.8, 0, 0x38bdf8, {
      itemId: 'key_morgue',
      itemName: 'Morgue Keycard',
    });
    addPickup('doc_nurse', 'document', 'Read Nurse Shalini’s Diary', -13.5, 0, -4, 0xe5e7eb, {
      docId: 'doc_nurse_diary',
    });
    addPickup('ch2_medkit', 'pickup_medkit', 'Take Herbal First-Aid Kit', -14, 0, 4, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    // North Underground Morgue Exit (z = -22)
    addDoor('door_morgue_exit', 0, 0, -21.8, 'z', 'Unlock Underground Morgue Passage', 'key_morgue');
    addFloor(0, 0, -27, 8, 10, mats.templeStone, true);
    addBox(-4, 1.9, -27, 0.4, 3.8, 10, mats.brickWall);
    addBox(4, 1.9, -27, 0.4, 3.8, 10, mats.brickWall);
    addBox(0, 1.9, -32, 8, 3.8, 0.4, mats.brickWall);
    const ch2Exit = addBox(0, 1.3, -31.4, 2.2, 2.6, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch2',
      type: 'chapter_exit',
      label: 'Descend to Temple of Purnima (Chapter 3)',
      worldPos: new THREE.Vector3(0, 1.3, -31.0),
      mesh: ch2Exit,
      collected: false,
      payload: { nextChapter: 3 },
    });

    enemySpawns.push(
      { id: 'c2_e1', type: 'cursed_resident', name: 'Infected Orderly', position: [0, 0, -4], patrolRadius: 4 },
      { id: 'c2_e2', type: 'hospital_experiment', name: 'Subject-09 Experiment', position: [-11, 0, -2], patrolRadius: 3.5 },
      { id: 'c2_e3', type: 'hospital_experiment', name: 'Ward Stalker', position: [10, 0, 2], patrolRadius: 3.5 }
    );
  }

  // =========================================================================
  // CHAPTER 3 — TEMPLE OF PURNIMA
  // =========================================================================
  else if (chapter === 3) {
    skyColor = 0x070a12;
    fogDensity = 0.028;
    spawnPos = new THREE.Vector3(0, 0, 26);
    spawnYaw = 0;

    addFloor(0, 0, 0, 140, 140, mats.mudGround, true);
    addForestPerimeter(26, 65, quality === 'LOW' ? 45 : 85);

    // Temple Stone Platform & Mandapam (x: -14..14, z: -18..14)
    addFloor(0, 0.25, -2, 28, 32, mats.templeStone, true);
    addStairRamp(0, 18, 14, 6, 0, 0.25, 4, mats.templeStone);

    // 8 Carved Temple Pillars
    [-9, 9].forEach((px) => {
      [-12, -4, 4, 12].forEach((pz) => {
        addBox(px, 3.2, pz, 1.3, 6.0, 1.3, mats.templeCarvedPillar, true, true, true);
      });
    });

    // Broken Temple Roof allowing moonlight beams
    addBox(-9.5, 6.3, -2, 7, 0.4, 30, mats.templeStone, false);
    addBox(9.5, 6.3, -2, 7, 0.4, 30, mats.templeStone, false);
    addLanternLight(0, 5.2, -2, 0xfbbf24, 4.2, 22, true);
    addLanternLight(0, 4.0, -14, 0xef4444, 4.0, 18, true);

    // 3 Interactive Nakshatra Alignment Pillars
    [
      { id: 'nakshatra_0', x: -4.5, z: 4, name: 'Rohini Pillar' },
      { id: 'nakshatra_1', x: 0, z: -2, name: 'Ashwini Pillar' },
      { id: 'nakshatra_2', x: 4.5, z: 4, name: 'Krittika Pillar' },
    ].forEach((p) => {
      const pillar = new THREE.Group();
      pillar.position.set(p.x, 0.25, p.z);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.78, 1.8, 8)), mats.templeCarvedPillar);
      base.position.y = 0.9;
      const pointer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.9)), mats.crimsonRune);
      pointer.position.set(0, 1.9, -0.2);
      pillar.add(base, pointer);
      group.add(pillar);
      colliders.push({ minX: p.x - 0.7, maxX: p.x + 0.7, minY: 0, maxY: 2.5, minZ: p.z - 0.7, maxZ: p.z + 0.7 });

      interactables.push({
        id: `puzzle_${p.id}`,
        type: 'puzzle',
        label: `Rotate ${p.name} (Align North)`,
        worldPos: new THREE.Vector3(p.x, 1.6, p.z),
        mesh: pillar,
        collected: false,
        payload: { puzzleId: p.id, puzzleType: 'nakshatra_pillars' },
      });
    });

    addPickup('doc_temple_1', 'document', 'Read Chandrika Copper Plate', -6, 0.3, 10, 0xe5e7eb, {
      docId: 'doc_temple_inscription',
    });
    addPickup('doc_temple_2', 'document', 'Read Vikramaditya’s Field Sketch', 6, 0.3, -10, 0xe5e7eb, {
      docId: 'doc_father_temple_note',
    });
    addPickup('ch3_ammo', 'pickup_ammo', 'Take Revolver & Shotgun Cache', 0, 0.3, 10, 0x38bdf8, {
      ammoType: 'revolver',
      amount: 12,
    });
    addPickup('ch3_medkit', 'pickup_medkit', 'Take Sacred Herb Medkit', -11, 0.3, -8, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    // Subterranean Garbhagriha Sanctum Wall & Chaya-Dwar Gate
    addBox(-7.5, 3.0, -18, 13, 6, 0.6, mats.templeStone);
    addBox(7.5, 3.0, -18, 13, 6, 0.6, mats.templeStone);
    addDoor('door_temple_sanctum', 0, 0.25, -18, 'z', 'Unseal Chaya-Dwar Threshold', undefined, 'puzzle_nakshatra_all');

    const ch3Exit = addBox(0, 1.5, -23, 2.6, 3.0, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch3',
      type: 'chapter_exit',
      label: 'Step into The Other Side (Chapter 4)',
      worldPos: new THREE.Vector3(0, 1.5, -22.5),
      mesh: ch3Exit,
      collected: false,
      payload: { nextChapter: 4 },
    });

    enemySpawns.push(
      { id: 'c3_e1', type: 'shadow_entity', name: 'Sanctum Shadow', position: [-7, 0.25, -5], patrolRadius: 4 },
      { id: 'c3_boss', type: 'temple_guardian', name: 'Chandrika Temple Guardian', position: [0, 0.25, -12], patrolRadius: 3, isBoss: true }
    );
  }

  // =========================================================================
  // CHAPTER 4 — THE OTHER SIDE (PARALLEL ECLIPSE DIMENSION)
  // =========================================================================
  else if (chapter === 4) {
    skyColor = 0x120618;
    fogDensity = 0.026;
    spawnPos = new THREE.Vector3(0, 0, 20);
    spawnYaw = 0;

    // Central Floating Obsidian Island + 3 Satellite Islands
    addFloor(0, 0, 14, 14, 16, mats.voidObsidian, true);
    addFloor(-16, 0, 0, 10, 10, mats.voidObsidian, true);
    addFloor(16, 0, 0, 10, 10, mats.voidObsidian, true);
    addFloor(0, 0, -16, 14, 14, mats.voidObsidian, true);

    // Connecting solid crystal-stone causeways (anchored cleanly so player never falls into softlock)
    addFloor(-8, 0, 4, 8, 3.4, mats.templeStone, true);
    addFloor(8, 0, 4, 8, 3.4, mats.templeStone, true);
    addFloor(0, 0, -2, 4.0, 18, mats.crimsonRune, true);

    // Floating distorted monoliths & inverted colonial arches around the void
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const r = 24 + (i % 3) * 7;
      const shard = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(1.4 + (i % 3) * 0.6, 0)),
        i % 2 === 0 ? mats.voidObsidian : mats.templeStone
      );
      const by = 2 + (i % 4) * 2.2;
      shard.position.set(Math.cos(ang) * r, by, Math.sin(ang) * r);
      group.add(shard);
      floatingObjects.push({ mesh: shard, baseY: by, amp: 0.75, speed: 0.9 + (i % 3) * 0.3, rotSpeed: 0.25 });
    }

    addLanternLight(0, 4, 12, 0xc084fc, 4.0, 22, true);
    addLanternLight(-16, 3.5, 0, 0xf43f5e, 4.0, 18, true);
    addLanternLight(16, 3.5, 0, 0xf43f5e, 4.0, 18, true);
    addLanternLight(0, 4.5, -16, 0xf59e0b, 4.5, 22, true);

    // 3 Resonance Crystals to attune
    [
      { id: 'res_0', x: -16, z: 0, label: 'Attune West Resonance Crystal' },
      { id: 'res_1', x: 16, z: 0, label: 'Attune East Resonance Crystal' },
      { id: 'res_2', x: 0, z: -13, label: 'Attune Eclipse Core Crystal' },
    ].forEach((c) => {
      const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.65, 0)), mats.crimsonRune);
      crystal.position.set(c.x, 1.4, c.z);
      group.add(crystal);
      floatingObjects.push({ mesh: crystal, baseY: 1.4, amp: 0.18, speed: 2.0, rotSpeed: 1.1 });
      interactables.push({
        id: `puzzle_${c.id}`,
        type: 'puzzle',
        label: c.label,
        worldPos: new THREE.Vector3(c.x, 1.4, c.z),
        mesh: crystal,
        collected: false,
        payload: { puzzleId: c.id, puzzleType: 'resonance_nodes' },
      });
    });

    addPickup('doc_dim', 'document', 'Read Crystallized Memory Fragment', 0, 0.1, 10, 0xe5e7eb, {
      docId: 'doc_dimension_echo',
    });
    addPickup('ch4_ammo', 'pickup_ammo', 'Take Shotgun Shells (6)', -15, 0.1, 3, 0xef4444, {
      ammoType: 'shotgun',
      amount: 6,
    });
    addPickup('ch4_medkit', 'pickup_medkit', 'Take Herbal First-Aid Kit', 15, 0.1, -3, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    addDoor('door_other_side_gate', 0, 0, -21, 'z', 'Dimensional Rift Seal', undefined, 'puzzle_resonance_all');
    const ch4Exit = addBox(0, 1.5, -22.5, 2.8, 3.0, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch4',
      type: 'chapter_exit',
      label: 'Descend into Project Soma Bunker (Chapter 5)',
      worldPos: new THREE.Vector3(0, 1.5, -22.0),
      mesh: ch4Exit,
      collected: false,
      payload: { nextChapter: 5 },
    });

    enemySpawns.push(
      { id: 'c4_e1', type: 'shadow_entity', name: 'Void Stalker', position: [-14, 0, -2], patrolRadius: 3 },
      { id: 'c4_e2', type: 'purnima_demon', name: 'Purnima Wraith', position: [14, 0, -2], patrolRadius: 3 },
      { id: 'c4_e3', type: 'purnima_demon', name: 'Eclipse Herald', position: [0, 0, -16], patrolRadius: 4 }
    );
  }

  // =========================================================================
  // CHAPTER 5 — THE FORGOTTEN EXPERIMENT (PROJECT SOMA LAB)
  // =========================================================================
  else if (chapter === 5) {
    skyColor = 0x060a0d;
    fogDensity = 0.036;
    spawnPos = new THREE.Vector3(0, 0, 18);
    spawnYaw = 0;

    // Main Lab Hall + Containment Gallery (x: -16..16, z: -20..20)
    addFloor(0, 0, 0, 32, 40, mats.labConcrete, true);
    addBox(0, 4.5, 0, 32, 0.3, 40, mats.labSteel, false);
    addBox(-16, 2.25, 0, 0.5, 4.5, 40, mats.labConcrete);
    addBox(16, 2.25, 0, 0.5, 4.5, 40, mats.labConcrete);
    addBox(0, 2.25, 20, 32, 4.5, 0.5, mats.labConcrete);
    addBox(-9.5, 2.25, -20, 13, 4.5, 0.5, mats.labConcrete);
    addBox(9.5, 2.25, -20, 13, 4.5, 0.5, mats.labConcrete);

    // Bio-Containment Amber Glass Cylinders along center aisle
    [-8, 0, 8].forEach((cz) => {
      [-5.5, 5.5].forEach((cx) => {
        const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.2, 0.5, 16)), mats.labSteel);
        base.position.set(cx, 0.25, cz);
        const vat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.92, 0.92, 3.2, 16)), mats.amberGlass);
        vat.position.set(cx, 2.1, cz);
        const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 1.1, 0.5, 16)), mats.labSteel);
        cap.position.set(cx, 3.95, cz);
        group.add(base, vat, cap);
        colliders.push({ minX: cx - 1.1, maxX: cx + 1.1, minY: 0, maxY: 4.2, minZ: cz - 1.1, maxZ: cz + 1.1 });
        addLanternLight(cx, 2.5, cz, 0xf59e0b, 2.2, 10, true);
      });
    });

    // Lab partition walls for exploration
    addBox(-9, 2.25, 4, 5, 4.5, 0.4, mats.labSteel);
    addBox(9, 2.25, -4, 5, 4.5, 0.4, mats.labSteel);

    // 3 Power Fuses to collect
    addPickup('fuse_1', 'pickup_key', 'Take Reactor Fuse Alpha', -13, 0.1, 14, 0xf59e0b, {
      itemId: 'fuse_alpha',
      itemName: 'Reactor Fuse',
    });
    addPickup('fuse_2', 'pickup_key', 'Take Reactor Fuse Beta', 13, 0.1, 10, 0xf59e0b, {
      itemId: 'fuse_beta',
      itemName: 'Reactor Fuse',
    });
    addPickup('fuse_3', 'pickup_key', 'Take Reactor Fuse Gamma', -13, 0.1, -14, 0xf59e0b, {
      itemId: 'fuse_gamma',
      itemName: 'Reactor Fuse',
    });

    // Main Reactor Override Console
    const reactorConsole = addBox(4.2, 1.0, -17.5, 1.8, 2.0, 1.0, mats.labSteel, true);
    interactables.push({
      id: 'puzzle_lab_fuses',
      type: 'puzzle',
      label: 'Insert 3 Fuses at Reactor Override Console',
      worldPos: new THREE.Vector3(4.2, 1.4, -17.0),
      mesh: reactorConsole,
      collected: false,
      payload: { puzzleId: 'puzzle_lab_fuses', puzzleType: 'lab_fuses' },
    });

    addPickup('doc_soma', 'document', 'Read Classified PROJECT SOMA Dossier', -2.5, 0.8, -12, 0xe5e7eb, {
      docId: 'doc_project_soma',
    });
    addTable(-2.5, 0, -12, 1.8, 1.0);
    addPickup('doc_father_log', 'document', 'Read Vikramaditya’s Final Transcript', 12, 0.8, -14, 0xe5e7eb, {
      docId: 'doc_father_final_log',
    });
    addTable(12, 0, -14, 1.8, 1.0);

    addPickup('ch5_ammo', 'pickup_ammo', 'Take Ammunition Crate', 0, 0.1, 12, 0x38bdf8, {
      ammoType: 'shotgun',
      amount: 8,
    });
    addPickup('ch5_medkit', 'pickup_medkit', 'Take Trauma Medkit', 13, 0.1, -2, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    addDoor('door_lab_exit', 0, 0, -20, 'z', 'Bio-Containment Gate B', undefined, 'puzzle_lab_fuses');
    const ch5Exit = addBox(0, 1.5, -23, 2.6, 3.0, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch5',
      type: 'chapter_exit',
      label: 'Take Lift to The Final Gateway (Chapter 6)',
      worldPos: new THREE.Vector3(0, 1.5, -22.5),
      mesh: ch5Exit,
      collected: false,
      payload: { nextChapter: 6 },
    });

    enemySpawns.push(
      { id: 'c5_e1', type: 'hospital_experiment', name: 'Specimen Gamma', position: [-11, 0, 0], patrolRadius: 4 },
      { id: 'c5_e2', type: 'purnima_demon', name: 'Containment Fiend', position: [10, 0, -8], patrolRadius: 4 },
      { id: 'c5_e3', type: 'shadow_entity', name: 'Reactor Shadow', position: [0, 0, -14], patrolRadius: 4 }
    );
  }

  // =========================================================================
  // CHAPTER 6 — THE FINAL GATEWAY
  // =========================================================================
  else {
    skyColor = 0x140509;
    fogDensity = 0.022;
    spawnPos = new THREE.Vector3(0, 0, 26);
    spawnYaw = 0;

    // Grand Causeway + Circular Eclipse Arena (radius ~18)
    addFloor(0, 0, 18, 8, 22, mats.templeStone, true);
    addFloor(0, 0, -4, 34, 34, mats.voidObsidian, true);

    // Arena ring of 8 giant lunar monoliths
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const mx = Math.cos(ang) * 15;
      const mz = -4 + Math.sin(ang) * 15;
      addBox(mx, 4.5, mz, 1.8, 9.0, 1.8, mats.templeCarvedPillar, true, true, true);
      addLanternLight(mx * 0.85, 3.2, mz, 0xef4444, 3.5, 16, true);
    }

    // Floating Gateway Portal Ring at North edge (z = -18)
    const portalGroup = new THREE.Group();
    portalGroup.position.set(0, 4.2, -18);
    const portalTorus = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.8, 0.35, 14, 36)), mats.crimsonRune);
    const portalCore = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(3.4, 32)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x7f1d1d, transparent: true, opacity: 0.72, side: THREE.DoubleSide }))
    );
    portalGroup.add(portalTorus, portalCore);
    group.add(portalGroup);
    floatingObjects.push({ mesh: portalTorus, baseY: 0, amp: 0, speed: 1, rotSpeed: 0.45 });

    // Final Gateway Decision Altar
    const altar = addBox(0, 0.7, -14.5, 2.2, 1.4, 1.4, mats.templeCarvedPillar, true);
    interactables.push({
      id: 'final_gateway_altar',
      type: 'final_altar',
      label: 'Approach Final Gateway Altar',
      worldPos: new THREE.Vector3(0, 1.5, -14.5),
      mesh: altar,
      collected: false,
      payload: { puzzleId: 'final_gateway', puzzleType: 'final_gateway' },
    });

    // Combat Supplies on Arena Perimeter
    addPickup('ch6_ammo_1', 'pickup_ammo', 'Take Revolver Ammunition (12)', -10, 0.1, 4, 0x38bdf8, {
      ammoType: 'revolver',
      amount: 12,
    });
    addPickup('ch6_ammo_2', 'pickup_ammo', 'Take Shotgun Shells (8)', 10, 0.1, 4, 0xef4444, {
      ammoType: 'shotgun',
      amount: 8,
    });
    addPickup('ch6_medkit_1', 'pickup_medkit', 'Take Herbal First-Aid Kit', -10, 0.1, -10, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });
    addPickup('ch6_medkit_2', 'pickup_medkit', 'Take Herbal First-Aid Kit', 10, 0.1, -10, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    enemySpawns.push(
      { id: 'c6_boss', type: 'mahapurnima_boss', name: 'MAHAPURNIMA AVATAR', position: [0, 0, -6], patrolRadius: 6, isBoss: true },
      { id: 'c6_add1', type: 'shadow_entity', name: 'Eclipse Shade', position: [-9, 0, -6], patrolRadius: 5 }
    );
  }

  // --- Atmospheric Rain & Dust Particle Systems ---
  let rainSystem: THREE.Points | null = null;
  let dustSystem: THREE.Points | null = null;

  if (quality !== 'LOW' && (chapter === 1 || chapter === 3)) {
    const rainCount = quality === 'ULTRA' ? 1400 : 750;
    const rGeo = trackGeo(new THREE.BufferGeometry());
    const rPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 70;
      rPos[i * 3 + 1] = Math.random() * 24;
      rPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    rainSystem = new THREE.Points(
      rGeo,
      trackMat(new THREE.PointsMaterial({ color: 0x9fb8d4, size: 0.08, transparent: true, opacity: 0.45 }))
    );
    group.add(rainSystem);
  }

  const dustCount = quality === 'LOW' ? 120 : 320;
  const dGeo = trackGeo(new THREE.BufferGeometry());
  const dPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 44;
    dPos[i * 3 + 1] = 0.2 + Math.random() * 5.5;
    dPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dustSystem = new THREE.Points(
    dGeo,
    trackMat(
      new THREE.PointsMaterial({
        color: chapter === 4 || chapter === 6 ? 0xf87171 : 0xd6cfc2,
        size: 0.055,
        transparent: true,
        opacity: 0.4,
      })
    )
  );
  group.add(dustSystem);

  const built: BuiltLevel = {
    group,
    spawnPos,
    spawnYaw,
    colliders,
    walkSurfaces,
    doors,
    interactables,
    enemySpawns,
    flickerLights,
    floatingObjects,
    rainSystem,
    dustSystem,
    skyColor,
    fogDensity,
    moonMesh,
    powerRestored,
    puzzleProgress,
    updateDynamic: (elapsed: number, dt: number) => {
      // Flicker lights
      for (let i = 0; i < flickerLights.length; i++) {
        const f = flickerLights[i];
        if (f.powerLinked && !built.powerRestored) {
          f.light.intensity = 0.08;
          continue;
        }
        const n = Math.sin(elapsed * f.speed + f.phase) * 0.18 + Math.sin(elapsed * 19 + f.phase) * 0.08;
        f.light.intensity = Math.max(0.4, f.baseIntensity + n);
      }

      // Doors smooth swing
      for (let i = 0; i < doors.length; i++) {
        const d = doors[i];
        d.currentAngle = THREE.MathUtils.damp(d.currentAngle, d.targetAngle, 7, dt);
        d.pivot.rotation.y = d.currentAngle;
      }

      // Floating objects & crystals
      for (let i = 0; i < floatingObjects.length; i++) {
        const fo = floatingObjects[i];
        if (fo.amp > 0) {
          fo.mesh.position.y = fo.baseY + Math.sin(elapsed * fo.speed + i) * fo.amp;
        }
        fo.mesh.rotation.y += fo.rotSpeed * dt;
      }

      // Rain fall
      if (rainSystem) {
        const attr = rainSystem.geometry.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 1; i < arr.length; i += 3) {
          arr[i] -= 22 * dt;
          if (arr[i] < 0) arr[i] = 24;
        }
        attr.needsUpdate = true;
      }

      // Dust motes
      if (dustSystem) {
        dustSystem.rotation.y = elapsed * 0.025;
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
    },
  };

  return built;
}
