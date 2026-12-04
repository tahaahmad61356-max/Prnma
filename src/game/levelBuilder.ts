import * as THREE from 'three';
import { GameModeId, LevelId, QualityPreset, WeaponId } from './types';
import { MaterialLibrary } from './textures';
import { AABB, EnemySpawn } from './enemies';
import { ThemeConfig } from './themes';

export interface WalkSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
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
  type:
    | 'pickup_key'
    | 'pickup_medkit'
    | 'pickup_ammo'
    | 'pickup_battery'
    | 'pickup_weapon'
    | 'document'
    | 'puzzle'
    | 'door'
    | 'switch'
    | 'chapter_exit'
    | 'final_altar';
  label: string;
  worldPos: THREE.Vector3;
  mesh: THREE.Object3D;
  collected: boolean;
  payload?: {
    itemId?: string;
    itemName?: string;
    docId?: string;
    puzzleId?: string;
    puzzleType?:
      | 'lunar_dial'
      | 'keypad'
      | 'nakshatra_pillars'
      | 'resonance_nodes'
      | 'lab_fuses'
      | 'final_gateway'
      | 'cemetery_sigils'
      | 'school_lockers';
    weaponId?: WeaponId;
    ammoType?: Exclude<WeaponId, 'knife'>;
    amount?: number;
    doorId?: string;
    switchId?: string;
    nextChapter?: LevelId;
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
  waveSpawnPoints: [number, number, number][];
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
  levelId: LevelId,
  mats: MaterialLibrary,
  quality: QualityPreset,
  particleQuality: QualityPreset,
  isSoftwareGl: boolean,
  theme: ThemeConfig,
  mode: GameModeId
): BuiltLevel {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const walkSurfaces: WalkSurface[] = [];
  const doors: DoorEntity[] = [];
  const interactables: InteractableEntity[] = [];
  const enemySpawns: EnemySpawn[] = [];
  const waveSpawnPoints: [number, number, number][] = [];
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

  let skyColor = theme.fogTintHex;
  let fogDensity = 0.032;
  let spawnPos = new THREE.Vector3(0, 0, 26);
  let spawnYaw = 0;
  const powerRestored = levelId !== 2;

  const puzzleProgress: Record<string, number> = {
    nakshatra_0: 0,
    nakshatra_1: 0,
    nakshatra_2: 0,
    cemetery_sigils: 0,
    resonance_count: 0,
    fuses_collected: 0,
  };

  // --- Shared Geometric Builders ---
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
    const actualMat = theme.id === 'frozen_horror' && mat === mats.mudGround ? mats.snowGround : mat;
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.24, d)), actualMat);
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

  const addLanternLight = (
    x: number,
    y: number,
    z: number,
    color = 0xff9b44,
    intensity = 3.2,
    distance = 14,
    flicker = true,
    powerLinked = false
  ) => {
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(x, y, z);
    const frame = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 8)), mats.rustedMetal);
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

  // Purnima Full Moon
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(5.8, 24, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: theme.moonTintHex, fog: false }))
  );
  moonMesh.position.set(-22, 48, -95);
  group.add(moonMesh);

  // =========================================================================
  // LEVEL 1 — HAUNTED MANSION (DEVGARH HAVELI)
  // =========================================================================
  if (levelId === 1) {
    fogDensity = 0.03;
    spawnPos = new THREE.Vector3(0, 0, 36);
    spawnYaw = 0;

    addFloor(0, 0, 12, 160, 160, mats.mudGround, true);
    addFloor(0, 0.02, 24, 4.4, 34, mats.cobblePath, false);
    addForestPerimeter(28, 72, quality === 'LOW' ? 45 : 90);

    // Colonial Jeep
    const jeep = new THREE.Group();
    jeep.position.set(-3.6, 0, 29);
    jeep.rotation.y = 0.35;
    const jBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.85, 3.8)), mats.rustedMetal);
    jBody.position.y = 0.72;
    const jCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.75, 1.8)), mats.rustedMetal);
    jCab.position.set(0, 1.45, -0.35);
    jeep.add(jBody, jCab);
    group.add(jeep);
    colliders.push({ minX: -5.0, maxX: -2.2, minY: 0, maxY: 2.2, minZ: 26.8, maxZ: 31.2 });

    // Courtyard Cottage (Haveli Gate Key)
    addFloor(-9, 0.03, 21, 7, 7, mats.darkWood, true);
    addBox(-9, 1.6, 17.5, 7, 3.2, 0.3, mats.brickWall);
    addBox(-9, 1.6, 24.5, 7, 3.2, 0.3, mats.brickWall);
    addBox(-12.5, 1.6, 21, 0.3, 3.2, 7, mats.brickWall);
    addBox(-5.5, 1.6, 18.6, 0.3, 3.2, 2.2, mats.brickWall);
    addBox(-5.5, 1.6, 23.4, 0.3, 3.2, 2.2, mats.brickWall);
    addBox(-9, 3.3, 21, 7.4, 0.25, 7.4, mats.darkWood, false);
    addTable(-10.2, 0, 21, 1.6, 1.0);
    addLanternLight(-10.2, 1.4, 21, 0xffaa44, 3.2, 12, true);
    addPickup('key_haveli_gate', 'pickup_key', 'Take Iron Haveli Gate Key', -10.2, 0.8, 21, 0xf59e0b, {
      itemId: 'key_haveli_gate',
      itemName: 'Iron Haveli Gate Key',
    });

    // Gate Wall & Front Door
    addBox(-11, 2.0, 9, 18, 4.0, 0.6, mats.brickWall);
    addBox(11, 2.0, 9, 18, 4.0, 0.6, mats.brickWall);
    addDoor('door_haveli_gate', 0, 0, 9, 'z', 'Unlock Haveli Main Gate', 'key_haveli_gate');
    addLanternLight(-2.4, 2.8, 9.6, 0xff9b44, 3.8, 16, true);
    addLanternLight(2.4, 2.8, 9.6, 0xff9b44, 3.8, 16, true);

    // Grand Hall
    addFloor(0, 0.04, 0, 18, 16, mats.haveliMarble, true);
    addBox(0, 8.4, 0, 18.6, 0.4, 16.6, mats.darkWood, false);
    addBox(-5.4, 4.2, 8, 7.2, 8.4, 0.5, mats.plasterWall);
    addBox(5.4, 4.2, 8, 7.2, 8.4, 0.5, mats.plasterWall);
    addBox(0, 5.6, 8, 3.6, 5.6, 0.5, mats.plasterWall);
    addDoor('door_haveli_front', 0, 0, 8, 'z', 'Open Zamindar Haveli Doors');
    addLanternLight(0, 5.8, 0, 0xffa952, 5.5, 22, true);

    addStairRamp(0, 0, -7, 3.6, 0, 4.2, 14, mats.darkWood);
    addBox(-1.9, 2.5, -3.5, 0.25, 4.6, 7.2, mats.darkWood, true);
    addBox(1.9, 2.5, -3.5, 0.25, 4.6, 7.2, mats.darkWood, true);

    // Upper Gallery + Master Bedroom
    addFloor(0, 4.2, -11.5, 24, 9, mats.darkWood, true);
    addBox(-12, 6.2, -11.5, 0.4, 4.0, 9, mats.plasterWall);
    addBox(12, 6.2, -11.5, 0.4, 4.0, 9, mats.plasterWall);
    addBox(0, 6.2, -16, 24, 4.0, 0.4, mats.plasterWall);
    addBox(4, 6.2, -11.5, 0.4, 4.0, 5.4, mats.plasterWall);
    addDoor('door_master_bedroom', 4, 4.2, -14.2, 'x', 'Unlock Master Bedroom', 'key_master_bedroom');
    addTable(8.5, 4.2, -12, 2.2, 1.6);
    addPickup('key_basement', 'pickup_key', 'Take Basement Iron Key', 8.5, 5.0, -12, 0xf59e0b, {
      itemId: 'key_basement',
      itemName: 'Basement Iron Key',
    });

    // Dining West
    addBox(-9, 2.1, 4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addBox(-9, 2.1, -4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addDoor('door_dining_hall', -9, 0, 0, 'x', 'Open Dining Hall Door');
    addFloor(-14.5, 0.04, 0, 11, 16, mats.darkWood, true);
    addBox(-20, 2.1, 0, 0.4, 4.2, 16, mats.plasterWall);
    addBox(-14.5, 2.1, 8, 11, 4.2, 0.4, mats.plasterWall);
    addBox(-14.5, 2.1, -8, 11, 4.2, 0.4, mats.plasterWall);
    addTable(-14.5, 0, 2.2, 2.0, 4.4);
    addPickup('doc_ledger', 'document', 'Read Zamindar Kitchen Ledger', -14.5, 0.8, 2.2, 0xe5e7eb, {
      docId: 'doc_haveli_ledger',
    });

    // Library East + Dial
    addBox(9, 2.1, 4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addBox(9, 2.1, -4.5, 0.4, 4.2, 7.0, mats.plasterWall);
    addDoor('door_library', 9, 0, 0, 'x', 'Open Haveli Library Door');
    addFloor(14.5, 0.04, 0, 11, 16, mats.darkWood, true);
    addBox(20, 2.1, 0, 0.4, 4.2, 16, mats.plasterWall);
    addBox(14.5, 2.1, 8, 11, 4.2, 0.4, mats.plasterWall);
    addLanternLight(14.5, 3.3, 0, 0xf59e0b, 3.5, 14, true);

    const dialPedestal = addBox(14.5, 0.7, 0, 1.0, 1.4, 1.0, mats.templeCarvedPillar, true);
    interactables.push({
      id: 'puzzle_lunar_dial',
      type: 'puzzle',
      label: 'Inspect Lunar Dial Mechanism (3-1-4)',
      worldPos: new THREE.Vector3(14.5, 1.5, 0),
      mesh: dialPedestal,
      collected: false,
      payload: { puzzleId: 'puzzle_lunar_dial', puzzleType: 'lunar_dial' },
    });

    addBox(11.6, 2.1, -8, 5.2, 4.2, 0.4, mats.plasterWall);
    addBox(17.8, 2.1, -8, 4.4, 4.2, 0.4, mats.plasterWall);
    addDoor('door_secret_study', 14.5, 0, -8, 'z', 'Secret Library Passage', undefined, 'puzzle_lunar_dial');
    addFloor(14.5, 0.04, -11.5, 7, 7, mats.templeStone, true);
    addBox(11, 2.1, -11.5, 0.4, 4.2, 7, mats.brickWall);
    addBox(18, 2.1, -11.5, 0.4, 4.2, 7, mats.brickWall);
    addBox(14.5, 2.1, -15, 7, 4.2, 0.4, mats.brickWall);
    addPickup('key_master_bedroom', 'pickup_key', 'Take Brass Master Bedroom Key', 14.5, 0.1, -12, 0xfbbf24, {
      itemId: 'key_master_bedroom',
      itemName: 'Brass Master Bedroom Key',
    });
    addPickup('ch1_shotgun_treasure', 'pickup_weapon', 'Take Ritual Shotgun', 16.0, 0.1, -12, 0xef4444, {
      weaponId: 'shotgun',
    });

    // Cellar + Exit
    addBox(-5.4, 2.1, -8, 7.2, 4.2, 0.5, mats.plasterWall);
    addBox(5.4, 2.1, -8, 7.2, 4.2, 0.5, mats.plasterWall);
    addDoor('door_basement', 0, 0, -8, 'z', 'Unlock Basement Descent', 'key_basement');
    addStairRamp(0, -8, -18, 3.2, 0, -3.6, 12, mats.templeStone);
    addFloor(0, -3.6, -26, 8, 16, mats.templeStone, true);
    addBox(-4, -1.8, -26, 0.4, 3.6, 16, mats.brickWall);
    addBox(4, -1.8, -26, 0.4, 3.6, 16, mats.brickWall);
    addBox(0, -1.8, -34, 8, 3.6, 0.4, mats.brickWall);
    const ch1Exit = addBox(0, -2.3, -33.2, 2.2, 2.6, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch1',
      type: 'chapter_exit',
      label: 'Enter Sanatorium Tunnel (Level 2)',
      worldPos: new THREE.Vector3(0, -2.2, -32.8),
      mesh: ch1Exit,
      collected: false,
      payload: { nextChapter: 2 },
    });

    waveSpawnPoints.push([-14, 0, 2], [14, 0, 3], [0, 0, 20], [-8, 0, 15], [8, 0, 15]);
    enemySpawns.push(
      { id: 'c1_e1', type: 'zombie', name: 'Haveli Caretaker', position: [-14, 0, -2], patrolRadius: 3.5 },
      { id: 'c1_e2', type: 'ghost_woman', name: 'Weeping Churel', position: [14, 0, 3], patrolRadius: 3.5 },
      { id: 'c1_e3', type: 'shadow_creature', name: 'Shadow Stalker', position: [0, 4.2, -12], patrolRadius: 4.5 },
      { id: 'c1_e4', type: 'ghost_girl', name: 'Cellar Bhootni', position: [0, -3.6, -27], patrolRadius: 3.0 }
    );
  }

  // =========================================================================
  // LEVEL 2 — ABANDONED HOSPITAL
  // =========================================================================
  else if (levelId === 2) {
    fogDensity = 0.04;
    spawnPos = new THREE.Vector3(0, 0, 14);
    spawnYaw = 0;

    addFloor(0, 0, -3, 8, 38, mats.hospitalTile, true);
    addBox(0, 3.8, -3, 8.4, 0.3, 38, mats.labConcrete, false);
    addBox(0, 1.9, 16, 8, 3.8, 0.4, mats.plasterWall);
    addBox(0, 1.9, -22, 8, 3.8, 0.4, mats.plasterWall);
    addBox(-4, 1.9, 9, 0.4, 3.8, 14, mats.plasterWall);
    addBox(-4, 1.9, -11, 0.4, 3.8, 18, mats.plasterWall);
    addBox(4, 1.9, 9, 0.4, 3.8, 14, mats.plasterWall);
    addBox(4, 1.9, -11, 0.4, 3.8, 18, mats.plasterWall);

    addLanternLight(0, 3.3, 10, 0x93c5fd, 2.5, 13, true, false);
    addLanternLight(0, 3.3, 0, 0xbae6fd, 3.4, 15, true, true);
    addLanternLight(0, 3.3, -12, 0xbae6fd, 3.4, 15, true, true);
    addTable(1.8, 0, 4, 1.0, 2.2);
    addTable(-1.8, 0, -8, 1.0, 2.2);

    // East ER + Power Switch
    addFloor(10, 0, 0, 12, 12, mats.hospitalTile, true);
    addBox(16, 1.9, 0, 0.4, 3.8, 12, mats.plasterWall);
    addBox(10, 1.9, 6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(10, 1.9, -6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(10, 3.8, 0, 12, 0.3, 12, mats.labConcrete, false);
    addDoor('door_er', 4, 0, 0, 'x', 'Open Emergency Room');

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

    // West OT (Keypad 1984)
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
      label: 'Enter Operation Theatre Passcode (1984)',
      worldPos: new THREE.Vector3(-4.0, 1.4, 1.6),
      mesh: keypadBox,
      collected: false,
      payload: { puzzleId: 'puzzle_hospital_keypad', puzzleType: 'keypad' },
    });

    addTable(-10.5, 0, 0, 1.4, 2.6);
    addLanternLight(-10.5, 3.2, 0, 0xf87171, 3.6, 14, true, true);
    addPickup('key_morgue', 'pickup_key', 'Take Morgue Keycard', -10.5, 0.8, 0, 0x38bdf8, {
      itemId: 'key_morgue',
      itemName: 'Morgue Keycard',
    });

    addDoor('door_morgue_exit', 0, 0, -21.8, 'z', 'Unlock Morgue Exit', 'key_morgue');
    addFloor(0, 0, -27, 8, 10, mats.templeStone, true);
    const ch2Exit = addBox(0, 1.3, -31.4, 2.2, 2.6, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch2',
      type: 'chapter_exit',
      label: 'Enter Dark Forest Trail (Level 3)',
      worldPos: new THREE.Vector3(0, 1.3, -31.0),
      mesh: ch2Exit,
      collected: false,
      payload: { nextChapter: 3 },
    });

    waveSpawnPoints.push([0, 0, -14], [11, 0, 0], [-11, 0, 0], [0, 0, 10]);
    enemySpawns.push(
      { id: 'l2_e1', type: 'haunted_nurse', name: 'Haunted Ward Nurse', position: [0, 0, -4], patrolRadius: 4 },
      { id: 'l2_e2', type: 'mutated_creature', name: 'Subject-09', position: [-11, 0, -2], patrolRadius: 3.5 },
      { id: 'l2_e3', type: 'ghost_girl', name: 'Pediatric Ghost Girl', position: [10, 0, 2], patrolRadius: 3.5 }
    );
  }

  // =========================================================================
  // LEVEL 3 — DARK FOREST
  // =========================================================================
  else if (levelId === 3) {
    fogDensity = 0.036;
    spawnPos = new THREE.Vector3(0, 0, 32);
    spawnYaw = 0;

    addFloor(0, 0, 0, 150, 150, mats.mudGround, true);
    addFloor(0, 0.02, 4, 4.5, 58, mats.cobblePath, false);
    addForestPerimeter(22, 68, quality === 'LOW' ? 70 : 140);

    // Inner scattered pines for moody forest canopy
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tx = side * (6 + (i % 5) * 3.2);
      const tz = -22 + i * 2.8;
      addBox(tx, 2.5, tz, 0.6, 5, 0.6, mats.foliageBark, true);
    }

    // Campfire Clearing
    addLanternLight(0, 1.2, 8, 0xf97316, 4.2, 16, true);
    addPickup('l3_ammo', 'pickup_ammo', 'Take Shotgun Shells (6)', 1.8, 0.1, 8, 0xef4444, {
      ammoType: 'shotgun',
      amount: 6,
    });

    // Abandoned Ranger Cabin (West, x=-11, z=-4)
    addFloor(-11, 0.03, -4, 7, 7, mats.darkWood, true);
    addBox(-11, 1.6, -7.5, 7, 3.2, 0.3, mats.darkWood);
    addBox(-11, 1.6, -0.5, 7, 3.2, 0.3, mats.darkWood);
    addBox(-14.5, 1.6, -4, 0.3, 3.2, 7, mats.darkWood);
    addBox(-11, 3.3, -4, 7.4, 0.25, 7.4, mats.darkWood, false);
    addTable(-11.5, 0, -4, 1.8, 1.0);
    addLanternLight(-11.5, 1.8, -4, 0xfbbf24, 3.2, 12, true);

    addPickup('key_forest_gate', 'pickup_key', 'Take Iron Trail Gate Key', -11.5, 0.8, -4, 0xf59e0b, {
      itemId: 'key_forest_gate',
      itemName: 'Iron Trail Gate Key',
    });
    addPickup('doc_forest', 'document', 'Read Forest Ranger Patrol Log', -12.5, 0.1, -6, 0xe5e7eb, {
      docId: 'doc_forest_log',
    });

    // North Pine Checkpoint Wall & Exit
    addBox(-10, 2.0, -24, 18, 4, 0.6, mats.brickWall);
    addBox(10, 2.0, -24, 18, 4, 0.6, mats.brickWall);
    addDoor('door_forest_gate', 0, 0, -24, 'z', 'Unlock North Pine Gate', 'key_forest_gate');
    const l3Exit = addBox(0, 1.4, -29, 2.5, 2.8, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch3',
      type: 'chapter_exit',
      label: 'Enter Haunted Cemetery (Level 4)',
      worldPos: new THREE.Vector3(0, 1.4, -28.5),
      mesh: l3Exit,
      collected: false,
      payload: { nextChapter: 4 },
    });

    waveSpawnPoints.push([-14, 0, 12], [14, 0, 10], [-12, 0, -14], [12, 0, -16]);
    enemySpawns.push(
      { id: 'l3_e1', type: 'giant_spider', name: 'Forest Aranea', position: [-6, 0, 14], patrolRadius: 5 },
      { id: 'l3_e2', type: 'giant_spider', name: 'Canopy Weaver', position: [8, 0, 2], patrolRadius: 5 },
      { id: 'l3_e3', type: 'werewolf', name: 'Blood-Moon Werewolf', position: [0, 0, -16], patrolRadius: 6, isBoss: mode === 'boss_challenge' }
    );
  }

  // =========================================================================
  // LEVEL 4 — HAUNTED CEMETERY
  // =========================================================================
  else if (levelId === 4) {
    fogDensity = 0.032;
    spawnPos = new THREE.Vector3(0, 0, 28);
    spawnYaw = 0;

    addFloor(0, 0, 0, 140, 140, mats.mudGround, true);
    addFloor(0, 0.02, 0, 4.2, 56, mats.cemeterySlate, false);
    addForestPerimeter(26, 65, quality === 'LOW' ? 45 : 85);

    // Grid of Gravestones
    [-12, -6, 6, 12].forEach((gx) => {
      [-12, -4, 4, 12, 20].forEach((gz) => {
        addBox(gx, 0.75, gz, 0.75, 1.5, 0.35, mats.cemeterySlate, true, true, true);
      });
    });

    // Glowing Stone Well Center
    const well = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.3, 1.4, 1.0, 14)), mats.cemeterySlate);
    well.position.set(0, 0.5, 6);
    group.add(well);
    colliders.push({ minX: -1.4, maxX: 1.4, minY: 0, maxY: 1.4, minZ: 4.6, maxZ: 7.4 });
    addLanternLight(0, 1.6, 6, 0x38bdf8, 3.6, 16, true);

    // 3 Cemetery Sigil Pedestals
    [
      { id: 'sigil_0', x: -10, z: 10, label: 'Activate West Tomb Sigil' },
      { id: 'sigil_1', x: 10, z: 10, label: 'Activate East Tomb Sigil' },
      { id: 'sigil_2', x: 0, z: -8, label: 'Activate Ossuary Sigil' },
    ].forEach((s) => {
      const stone = addBox(s.x, 1.0, s.z, 1.0, 2.0, 0.8, mats.crimsonRune, true);
      addLanternLight(s.x, 2.3, s.z, 0xf43f5e, 2.6, 10, true);
      interactables.push({
        id: `puzzle_${s.id}`,
        type: 'puzzle',
        label: s.label,
        worldPos: new THREE.Vector3(s.x, 1.4, s.z),
        mesh: stone,
        collected: false,
        payload: { puzzleId: s.id, puzzleType: 'cemetery_sigils' },
      });
    });

    addPickup('doc_cem', 'document', 'Read Tomb of the First Warden', -2, 0.1, 14, 0xe5e7eb, {
      docId: 'doc_cemetery_epitaph',
    });
    addPickup('l4_ammo', 'pickup_ammo', 'Take Carbine Magazine (24)', 10, 0.1, -2, 0x38bdf8, {
      ammoType: 'carbine',
      amount: 24,
    });

    // Mausoleum Crypt Wall & Exit
    addBox(-9, 2.2, -18, 16, 4.4, 0.6, mats.cemeterySlate);
    addBox(9, 2.2, -18, 16, 4.4, 0.6, mats.cemeterySlate);
    addDoor('door_crypt_gate', 0, 0, -18, 'z', 'Unseal Mausoleum Crypt', undefined, 'puzzle_cemetery_sigils');
    const l4Exit = addBox(0, 1.4, -23, 2.6, 2.8, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch4',
      type: 'chapter_exit',
      label: 'Proceed to Abandoned Village (Level 5)',
      worldPos: new THREE.Vector3(0, 1.4, -22.5),
      mesh: l4Exit,
      collected: false,
      payload: { nextChapter: 5 },
    });

    waveSpawnPoints.push([-15, 0, 16], [15, 0, 16], [-15, 0, -10], [15, 0, -10]);
    enemySpawns.push(
      { id: 'l4_e1', type: 'ghost_woman', name: 'Mausoleum Banshee', position: [-10, 0, 2], patrolRadius: 4 },
      { id: 'l4_e2', type: 'zombie', name: 'Risen Corpse', position: [10, 0, 2], patrolRadius: 4 },
      { id: 'l4_boss', type: 'reaper', name: 'Kala-Doot (The Reaper)', position: [0, 0, -12], patrolRadius: 5, isBoss: true }
    );
  }

  // =========================================================================
  // LEVEL 5 — ABANDONED VILLAGE
  // =========================================================================
  else if (levelId === 5) {
    fogDensity = 0.03;
    spawnPos = new THREE.Vector3(0, 0, 32);
    spawnYaw = 0;

    addFloor(0, 0, 0, 150, 150, mats.mudGround, true);
    addFloor(0, 0.02, 4, 5.2, 62, mats.cobblePath, false);
    addForestPerimeter(30, 70, quality === 'LOW' ? 45 : 85);

    // Left & Right Village Cottages lining narrow street
    [-12, 6].forEach((cz, idx) => {
      addFloor(-10, 0.03, cz, 8, 8, mats.darkWood, true);
      addBox(-10, 1.6, cz - 4, 8, 3.2, 0.35, mats.brickWall);
      addBox(-10, 1.6, cz + 4, 8, 3.2, 0.35, mats.brickWall);
      addBox(-14, 1.6, cz, 0.35, 3.2, 8, mats.brickWall);
      addBox(-10, 3.3, cz, 8.4, 0.3, 8.4, mats.darkWood, false);
      addLanternLight(-10, 2.2, cz, 0xff9b44, 3.2, 13, true);

      if (idx === 0) {
        // Panchayat Hall North-West holds Panchayat Key
        addPickup('key_panchayat', 'pickup_key', 'Take Panchayat Iron Key', -10, 0.1, cz, 0xf59e0b, {
          itemId: 'key_panchayat',
          itemName: 'Panchayat Iron Key',
        });
      } else {
        addPickup('doc_vill', 'document', 'Read Torn Panchayat Notice', -10, 0.1, cz, 0xe5e7eb, {
          docId: 'doc_village_chronicle',
        });
      }

      addFloor(10, 0.03, cz, 8, 8, mats.darkWood, true);
      addBox(10, 1.6, cz - 4, 8, 3.2, 0.35, mats.plasterWall);
      addBox(10, 1.6, cz + 4, 8, 3.2, 0.35, mats.plasterWall);
      addBox(14, 1.6, cz, 0.35, 3.2, 8, mats.plasterWall);
      addBox(10, 3.3, cz, 8.4, 0.3, 8.4, mats.darkWood, false);
      addLanternLight(10, 2.2, cz, 0xffaa44, 2.9, 13, true);
    });

    addPickup('l5_medkit', 'pickup_medkit', 'Take Herbal First-Aid Kit', 10, 0.1, 6, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    // North Quarantine Barrier & Bunker Lift
    addBox(-10, 2.0, -24, 18, 4.0, 0.6, mats.rustedMetal);
    addBox(10, 2.0, -24, 18, 4.0, 0.6, mats.rustedMetal);
    addDoor('door_village_barrier', 0, 0, -24, 'z', 'Unlock Quarantine Barrier', 'key_panchayat');
    const l5Exit = addBox(0, 1.4, -29, 2.6, 2.8, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch5',
      type: 'chapter_exit',
      label: 'Descend to Underground Laboratory (Level 6)',
      worldPos: new THREE.Vector3(0, 1.4, -28.5),
      mesh: l5Exit,
      collected: false,
      payload: { nextChapter: 6 },
    });

    waveSpawnPoints.push([-12, 0, 18], [12, 0, 18], [-12, 0, -4], [12, 0, -4]);
    enemySpawns.push(
      { id: 'l5_e1', type: 'possessed_character', name: 'Possessed Elder', position: [0, 0, 8], patrolRadius: 5 },
      { id: 'l5_e2', type: 'zombie', name: 'Devgarh Undead', position: [8, 0, -10], patrolRadius: 5 },
      { id: 'l5_e3', type: 'werewolf', name: 'Panchayat Alpha', position: [-6, 0, -16], patrolRadius: 5, isBoss: mode === 'boss_challenge' }
    );
  }

  // =========================================================================
  // LEVEL 6 — UNDERGROUND LABORATORY
  // =========================================================================
  else if (levelId === 6) {
    fogDensity = 0.036;
    spawnPos = new THREE.Vector3(0, 0, 18);
    spawnYaw = 0;

    addFloor(0, 0, 0, 32, 40, mats.labConcrete, true);
    addBox(0, 4.5, 0, 32, 0.3, 40, mats.labSteel, false);
    addBox(-16, 2.25, 0, 0.5, 4.5, 40, mats.labConcrete);
    addBox(16, 2.25, 0, 0.5, 4.5, 40, mats.labConcrete);
    addBox(0, 2.25, 20, 32, 4.5, 0.5, mats.labConcrete);
    addBox(-9.5, 2.25, -20, 13, 4.5, 0.5, mats.labConcrete);
    addBox(9.5, 2.25, -20, 13, 4.5, 0.5, mats.labConcrete);

    [-8, 0, 8].forEach((cz) => {
      [-5.5, 5.5].forEach((cx) => {
        const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.2, 0.5, 16)), mats.labSteel);
        base.position.set(cx, 0.25, cz);
        const vat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.92, 0.92, 3.2, 16)), mats.amberGlass);
        vat.position.set(cx, 2.1, cz);
        group.add(base, vat);
        colliders.push({ minX: cx - 1.1, maxX: cx + 1.1, minY: 0, maxY: 4.2, minZ: cz - 1.1, maxZ: cz + 1.1 });
        addLanternLight(cx, 2.5, cz, 0xf59e0b, 2.2, 10, true);
      });
    });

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

    const reactorConsole = addBox(4.2, 1.0, -17.5, 1.8, 2.0, 1.0, mats.labSteel, true);
    interactables.push({
      id: 'puzzle_lab_fuses',
      type: 'puzzle',
      label: 'Insert 3 Fuses at Reactor Console',
      worldPos: new THREE.Vector3(4.2, 1.4, -17.0),
      mesh: reactorConsole,
      collected: false,
      payload: { puzzleId: 'puzzle_lab_fuses', puzzleType: 'lab_fuses' },
    });

    addPickup('doc_soma', 'document', 'Read PROJECT SOMA Dossier', -2.5, 0.8, -12, 0xe5e7eb, {
      docId: 'doc_project_soma',
    });
    addTable(-2.5, 0, -12, 1.8, 1.0);
    addPickup('l6_carbine', 'pickup_weapon', 'Acquire Project Soma Carbine', 12, 0.8, -14, 0x38bdf8, {
      weaponId: 'carbine',
    });
    addTable(12, 0, -14, 1.8, 1.0);

    addDoor('door_lab_exit', 0, 0, -20, 'z', 'Bio-Containment Gate B', undefined, 'puzzle_lab_fuses');
    const l6Exit = addBox(0, 1.5, -23, 2.6, 3.0, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch6',
      type: 'chapter_exit',
      label: 'Ascend to Ancient Castle (Level 7)',
      worldPos: new THREE.Vector3(0, 1.5, -22.5),
      mesh: l6Exit,
      collected: false,
      payload: { nextChapter: 7 },
    });

    waveSpawnPoints.push([-12, 0, 12], [12, 0, 12], [-12, 0, -12], [12, 0, -12]);
    enemySpawns.push(
      { id: 'l6_e1', type: 'mutated_creature', name: 'Specimen Gamma', position: [-11, 0, 0], patrolRadius: 4 },
      { id: 'l6_e2', type: 'demonic_monster', name: 'Rift Abomination', position: [10, 0, -8], patrolRadius: 4 },
      { id: 'l6_boss', type: 'zombie_boss', name: 'Blighted Juggernaut', position: [0, 0, -14], patrolRadius: 4, isBoss: true }
    );
  }

  // =========================================================================
  // LEVEL 7 — ANCIENT CASTLE (CHANDRIKA MANDAPAM)
  // =========================================================================
  else if (levelId === 7) {
    fogDensity = 0.028;
    spawnPos = new THREE.Vector3(0, 0, 26);
    spawnYaw = 0;

    addFloor(0, 0, 0, 140, 140, mats.mudGround, true);
    addFloor(0, 0.25, -2, 28, 32, mats.castleStone, true);
    addStairRamp(0, 18, 14, 6, 0, 0.25, 4, mats.castleStone);

    [-9, 9].forEach((px) => {
      [-12, -4, 4, 12].forEach((pz) => {
        addBox(px, 3.4, pz, 1.4, 6.4, 1.4, mats.templeCarvedPillar, true, true, true);
      });
    });

    addLanternLight(0, 5.2, -2, 0xfbbf24, 4.2, 22, true);
    addLanternLight(0, 4.0, -14, 0xef4444, 4.0, 18, true);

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

    addBox(-7.5, 3.0, -18, 13, 6, 0.6, mats.castleStone);
    addBox(7.5, 3.0, -18, 13, 6, 0.6, mats.castleStone);
    addDoor('door_temple_sanctum', 0, 0.25, -18, 'z', 'Unseal Chaya-Dwar Gate', undefined, 'puzzle_nakshatra_all');

    const l7Exit = addBox(0, 1.5, -23, 2.6, 3.0, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch7',
      type: 'chapter_exit',
      label: 'Descend to Underground Tunnels (Level 8)',
      worldPos: new THREE.Vector3(0, 1.5, -22.5),
      mesh: l7Exit,
      collected: false,
      payload: { nextChapter: 8 },
    });

    waveSpawnPoints.push([-8, 0.25, 10], [8, 0.25, 10], [-8, 0.25, -10], [8, 0.25, -10]);
    enemySpawns.push(
      { id: 'l7_e1', type: 'dark_phantom', name: 'Castle Phantom', position: [-7, 0.25, -5], patrolRadius: 4 },
      { id: 'l7_boss', type: 'horned_demon', name: 'Fortress Horned Warlord', position: [0, 0.25, -12], patrolRadius: 4, isBoss: true }
    );
  }

  // =========================================================================
  // LEVEL 8 — UNDERGROUND TUNNELS
  // =========================================================================
  else if (levelId === 8) {
    fogDensity = 0.044;
    spawnPos = new THREE.Vector3(0, 0, 24);
    spawnYaw = 0;

    // Cross-shaped Wet Brick Mine Catacombs
    addFloor(0, 0, 0, 8, 56, mats.wetTunnelBrick, true);
    addFloor(0, 0, 0, 42, 8, mats.wetTunnelBrick, true);
    addBox(0, 3.6, 0, 42, 0.3, 56, mats.castleStone, false);

    // North-South Corridor Walls leaving East/West branch openings
    addBox(-4, 1.8, 16, 0.4, 3.6, 24, mats.wetTunnelBrick);
    addBox(4, 1.8, 16, 0.4, 3.6, 24, mats.wetTunnelBrick);
    addBox(-4, 1.8, -16, 0.4, 3.6, 24, mats.wetTunnelBrick);
    addBox(4, 1.8, -16, 0.4, 3.6, 24, mats.wetTunnelBrick);

    // East/West Wing Walls
    addBox(-12.5, 1.8, 4, 17, 3.6, 0.4, mats.wetTunnelBrick);
    addBox(-12.5, 1.8, -4, 17, 3.6, 0.4, mats.wetTunnelBrick);
    addBox(12.5, 1.8, 4, 17, 3.6, 0.4, mats.wetTunnelBrick);
    addBox(12.5, 1.8, -4, 17, 3.6, 0.4, mats.wetTunnelBrick);
    addBox(-21, 1.8, 0, 0.4, 3.6, 8, mats.wetTunnelBrick);
    addBox(21, 1.8, 0, 0.4, 3.6, 8, mats.wetTunnelBrick);
    addBox(0, 1.8, 28, 8, 3.6, 0.4, mats.wetTunnelBrick);
    addBox(0, 1.8, -28, 8, 3.6, 0.4, mats.wetTunnelBrick);

    addLanternLight(0, 2.8, 16, 0xfbbf24, 2.6, 12, true);
    addLanternLight(-14, 2.8, 0, 0x38bdf8, 2.8, 12, true);
    addLanternLight(14, 2.8, 0, 0xef4444, 2.8, 12, true);
    addLanternLight(0, 2.8, -16, 0xfbbf24, 2.6, 12, true);

    addPickup('key_tunnel_valve', 'pickup_key', 'Take Subterranean Valve Key', 18, 0.1, 0, 0xf59e0b, {
      itemId: 'key_tunnel_valve',
      itemName: 'Subterranean Valve Key',
    });
    addPickup('doc_tun', 'document', 'Read Mining Foreman’s Note', -17, 0.1, 0, 0xe5e7eb, {
      docId: 'doc_tunnel_survey',
    });
    addPickup('l8_ammo', 'pickup_ammo', 'Take Shotgun Shells (6)', 0, 0.1, 0, 0xef4444, {
      ammoType: 'shotgun',
      amount: 6,
    });

    addDoor('door_tunnel_exit', 0, 0, -24, 'z', 'Unlock Catacomb Bulkhead', 'key_tunnel_valve');
    const l8Exit = addBox(0, 1.4, -27, 2.4, 2.8, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch8',
      type: 'chapter_exit',
      label: 'Climb to Haunted School (Level 9)',
      worldPos: new THREE.Vector3(0, 1.4, -26.5),
      mesh: l8Exit,
      collected: false,
      payload: { nextChapter: 9 },
    });

    waveSpawnPoints.push([-16, 0, 0], [16, 0, 0], [0, 0, -14], [0, 0, 14]);
    enemySpawns.push(
      { id: 'l8_e1', type: 'giant_spider', name: 'Tunnel Weaver', position: [14, 0, 0], patrolRadius: 4 },
      { id: 'l8_e2', type: 'dark_phantom', name: 'Mine Phantom', position: [-14, 0, 0], patrolRadius: 4 },
      { id: 'l8_e3', type: 'shadow_creature', name: 'Shaft Stalker', position: [0, 0, -16], patrolRadius: 3.5, isBoss: mode === 'boss_challenge' }
    );
  }

  // =========================================================================
  // LEVEL 9 — HAUNTED SCHOOL
  // =========================================================================
  else if (levelId === 9) {
    fogDensity = 0.036;
    spawnPos = new THREE.Vector3(0, 0, 16);
    spawnYaw = 0;

    // School Hallway + 2 Classrooms
    addFloor(0, 0, -2, 8, 40, mats.schoolTile, true);
    addBox(0, 3.8, -2, 36, 0.3, 40, mats.labConcrete, false);
    addBox(0, 1.9, 18, 8, 3.8, 0.4, mats.plasterWall);
    addBox(-4, 1.9, 10, 0.4, 3.8, 16, mats.plasterWall);
    addBox(-4, 1.9, -12, 0.4, 3.8, 18, mats.plasterWall);
    addBox(4, 1.9, 10, 0.4, 3.8, 16, mats.plasterWall);
    addBox(4, 1.9, -12, 0.4, 3.8, 18, mats.plasterWall);

    // West Classroom with Chalkboard & Desks
    addFloor(-10, 0, 0, 12, 12, mats.darkWood, true);
    addBox(-16, 1.9, 0, 0.4, 3.8, 12, mats.plasterWall);
    addBox(-10, 1.9, 6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(-10, 1.9, -6, 12, 3.8, 0.4, mats.plasterWall);
    addDoor('door_class_west', -4, 0, 0, 'x', 'Open Classroom 2');
    addBox(-15.6, 2.0, 0, 0.15, 1.8, 4.4, mats.schoolChalkboard, false);
    addTable(-10, 0, 2.2, 1.2, 0.8);
    addTable(-10, 0, -2.2, 1.2, 0.8);
    addPickup('doc_school', 'document', 'Read Principal’s Attendance Book', -10, 0.8, 2.2, 0xe5e7eb, {
      docId: 'doc_school_chalkboard',
    });

    // East Auditorium / Infirmary
    addFloor(10, 0, 0, 12, 12, mats.schoolTile, true);
    addBox(16, 1.9, 0, 0.4, 3.8, 12, mats.plasterWall);
    addBox(10, 1.9, 6, 12, 3.8, 0.4, mats.plasterWall);
    addBox(10, 1.9, -6, 12, 3.8, 0.4, mats.plasterWall);
    addDoor('door_auditorium', 4, 0, 0, 'x', 'Open School Infirmary');
    addPickup('l9_medkit', 'pickup_medkit', 'Take School Nurse Medkit', 11, 0.1, 0, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    addLanternLight(0, 3.2, 10, 0xfef08a, 3.0, 15, true);
    addLanternLight(-10, 3.2, 0, 0x93c5fd, 3.2, 14, true);
    addLanternLight(10, 3.2, 0, 0xf87171, 3.2, 14, true);

    // Metal Lockers + Locker Combination (6-2-9)
    const lockerBank = addBox(-3.2, 1.1, -16, 1.2, 2.2, 1.8, mats.labSteel, true);
    interactables.push({
      id: 'puzzle_school_lockers',
      type: 'puzzle',
      label: 'Unlock Principal Locker (Code: 6-2-9)',
      worldPos: new THREE.Vector3(-2.4, 1.2, -16),
      mesh: lockerBank,
      collected: false,
      payload: { puzzleId: 'puzzle_school_lockers', puzzleType: 'school_lockers' },
    });

    addDoor('door_school_exit', 0, 0, -22, 'z', 'Principal Security Door', undefined, 'puzzle_school_lockers');
    const l9Exit = addBox(0, 1.4, -25, 2.5, 2.8, 0.4, mats.crimsonRune, true);
    interactables.push({
      id: 'exit_ch9',
      type: 'chapter_exit',
      label: 'Enter Demonic Realm Rift (Final Level 10)',
      worldPos: new THREE.Vector3(0, 1.4, -24.5),
      mesh: l9Exit,
      collected: false,
      payload: { nextChapter: 10 },
    });

    waveSpawnPoints.push([-10, 0, 0], [10, 0, 0], [0, 0, -12], [0, 0, 10]);
    enemySpawns.push(
      { id: 'l9_e1', type: 'ghost_girl', name: 'Hallway Bhootni', position: [-10, 0, -1], patrolRadius: 3.5 },
      { id: 'l9_e2', type: 'haunted_nurse', name: 'Infirmary Nurse', position: [10, 0, -2], patrolRadius: 3.5 },
      { id: 'l9_boss', type: 'clown_monster', name: 'Nightmare Jester', position: [0, 0, -14], patrolRadius: 4, isBoss: true }
    );
  }

  // =========================================================================
  // LEVEL 10 — DEMONIC REALM (FINAL GATEWAY)
  // =========================================================================
  else {
    fogDensity = 0.022;
    spawnPos = new THREE.Vector3(0, 0, 26);
    spawnYaw = 0;

    addFloor(0, 0, 18, 8, 22, mats.templeStone, true);
    addFloor(0, 0, -4, 34, 34, mats.voidObsidian, true);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const mx = Math.cos(ang) * 15;
      const mz = -4 + Math.sin(ang) * 15;
      addBox(mx, 4.5, mz, 1.8, 9.0, 1.8, mats.templeCarvedPillar, true, true, true);
      addLanternLight(mx * 0.85, 3.2, mz, 0xef4444, 3.5, 16, true);
    }

    // Floating distorted monoliths
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const r = 24 + (i % 3) * 6;
      const shard = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.4, 0)), mats.voidObsidian);
      const by = 2 + (i % 4) * 2.2;
      shard.position.set(Math.cos(ang) * r, by, Math.sin(ang) * r);
      group.add(shard);
      floatingObjects.push({ mesh: shard, baseY: by, amp: 0.75, speed: 0.9, rotSpeed: 0.25 });
    }

    // 3 Obsidian Resonance Crystals
    [
      { id: 'res_0', x: -11, z: 2, label: 'Attune West Resonance Crystal' },
      { id: 'res_1', x: 11, z: 2, label: 'Attune East Resonance Crystal' },
      { id: 'res_2', x: 0, z: -10, label: 'Attune Core Resonance Crystal' },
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

    // Portal Ring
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

    addPickup('doc_father_final', 'document', 'Read Vikramaditya’s Final Log', 3, 0.1, 14, 0xe5e7eb, {
      docId: 'doc_father_final_log',
    });
    addPickup('ch10_ammo', 'pickup_ammo', 'Take Tactical Carbine Rounds (24)', -10, 0.1, -6, 0x38bdf8, {
      ammoType: 'carbine',
      amount: 24,
    });
    addPickup('ch10_medkit', 'pickup_medkit', 'Take Herbal First-Aid Kit', 10, 0.1, -6, 0x22c55e, {
      itemId: 'medkit',
      itemName: 'Herbal First-Aid Kit',
      amount: 1,
    });

    waveSpawnPoints.push([-11, 0, 2], [11, 0, 2], [-10, 0, -10], [10, 0, -10]);
    enemySpawns.push(
      { id: 'l10_boss', type: 'mahapurnima_boss', name: 'MAHAPURNIMA AVATAR', position: [0, 0, -6], patrolRadius: 6, isBoss: true },
      { id: 'l10_add1', type: 'demonic_monster', name: 'Eclipse Herald', position: [-9, 0, -6], patrolRadius: 5 }
    );
  }

  // Boss Challenge mode guarantees an epic boss presence on ANY level if none spawned
  if (mode === 'boss_challenge' && !enemySpawns.some((e) => e.isBoss)) {
    enemySpawns.push({
      id: `boss_challenge_${levelId}`,
      type: levelId >= 7 ? 'mahapurnima_boss' : levelId >= 4 ? 'horned_demon' : 'zombie_boss',
      name: levelId >= 7 ? 'MAHAPURNIMA AVATAR' : 'Apex Guardian Boss',
      position: [0, 0, spawnPos.z - 16],
      patrolRadius: 6,
      isBoss: true,
    });
  }

  // --- Particle Systems scaled by particleQuality & active Theme ---
  let rainSystem: THREE.Points | null = null;
  let dustSystem: THREE.Points | null = null;
  const pScale = particleQuality === 'LOW' ? 0.35 : particleQuality === 'MEDIUM' ? 0.65 : particleQuality === 'HIGH' ? 1.0 : 1.4;

  const isOutdoorWeather = levelId === 1 || levelId === 3 || levelId === 4 || levelId === 5 || theme.id === 'frozen_horror';
  if (particleQuality !== 'LOW' && isOutdoorWeather) {
    const rainCount = Math.round(700 * pScale);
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
      trackMat(
        new THREE.PointsMaterial({
          color: theme.id === 'frozen_horror' ? 0xe0f2fe : 0x9fb8d4,
          size: theme.id === 'frozen_horror' ? 0.14 : 0.08,
          transparent: true,
          opacity: 0.45,
        })
      )
    );
    group.add(rainSystem);
  }

  const dustCount = Math.round(280 * pScale);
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
        color: theme.particleHex,
        size: 0.06,
        transparent: true,
        opacity: 0.42,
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
    waveSpawnPoints,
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
      for (let i = 0; i < flickerLights.length; i++) {
        const f = flickerLights[i];
        if (f.powerLinked && !built.powerRestored) {
          f.light.intensity = 0.08;
          continue;
        }
        const n = Math.sin(elapsed * f.speed + f.phase) * 0.18 + Math.sin(elapsed * 19 + f.phase) * 0.08;
        f.light.intensity = Math.max(0.4, f.baseIntensity + n);
      }

      for (let i = 0; i < doors.length; i++) {
        const d = doors[i];
        d.currentAngle = THREE.MathUtils.damp(d.currentAngle, d.targetAngle, 7, dt);
        d.pivot.rotation.y = d.currentAngle;
      }

      for (let i = 0; i < floatingObjects.length; i++) {
        const fo = floatingObjects[i];
        if (fo.amp > 0) {
          fo.mesh.position.y = fo.baseY + Math.sin(elapsed * fo.speed + i) * fo.amp;
        }
        fo.mesh.rotation.y += fo.rotSpeed * dt;
      }

      if (rainSystem) {
        const fallSpeed = theme.id === 'frozen_horror' ? 6.5 : 22;
        const attr = rainSystem.geometry.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 1; i < arr.length; i += 3) {
          arr[i] -= fallSpeed * dt;
          if (arr[i] < 0) arr[i] = 24;
        }
        attr.needsUpdate = true;
      }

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
