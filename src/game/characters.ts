import * as THREE from 'three';
import { CreatureType, SurvivorCustomization, SurvivorId, WeaponId } from './types';
import { SURVIVOR_MAP } from './storyData';

export interface ArticulatedRig {
  root: THREE.Group;
  body: THREE.Object3D;
  head: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  auraOrHalo?: THREE.Object3D;
  weaponGroup?: THREE.Group;
  spiderLegs?: THREE.Object3D[];
  hitMeshes: THREE.Mesh[];
}

export interface ViewModelRig {
  root: THREE.Group;
  rightHand: THREE.Group;
  leftHand: THREE.Group;
  knifeMesh: THREE.Group;
  revolverMesh: THREE.Group;
  shotgunMesh: THREE.Group;
  carbineMesh: THREE.Group;
  flashlightMesh: THREE.Group;
  flashlightLensMat: THREE.MeshBasicMaterial;
  muzzleFlash: THREE.Mesh;
}

export type RigAnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'crouch'
  | 'sneak'
  | 'jump'
  | 'roam'
  | 'patrol'
  | 'search'
  | 'detect'
  | 'chase'
  | 'attack'
  | 'roar'
  | 'interact'
  | 'stagger'
  | 'hurt'
  | 'dead'
  | 'respawn'
  | 'boss_special';

export function getLanternHex(color: SurvivorCustomization['lanternColor']): number {
  switch (color) {
    case 'crimson':
      return 0xff6b6b;
    case 'ghost_blue':
      return 0x7dd3fc;
    case 'emerald':
      return 0x6ee7b7;
    default:
      return 0xfff1d6;
  }
}

export function createSurvivorRig(
  survivorId: SurvivorId = 'aarav',
  customization: SurvivorCustomization = {
    outfitVariant: 'classic',
    headgear: 'default',
    lanternColor: 'amber',
  }
): ArticulatedRig {
  const def = SURVIVOR_MAP[survivorId] || SURVIVOR_MAP.aarav;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.88;
  root.add(body);

  let jacketHex = def.outfitColor;
  let accentHex = def.accentColor;
  if (customization.outfitVariant === 'tactical') {
    jacketHex = 0x1d262b;
    accentHex = 0x4b5563;
  } else if (customization.outfitVariant === 'ritual') {
    jacketHex = 0x451218;
    accentHex = 0xb45309;
  } else if (customization.outfitVariant === 'stealth') {
    jacketHex = 0x101116;
    accentHex = 0x27272a;
  }

  const skinMat = new THREE.MeshStandardMaterial({ color: def.skinColor, roughness: 0.65, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: def.hairColor, roughness: 0.85, metalness: 0.05 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: jacketHex, roughness: 0.7, metalness: 0.12 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.85, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.8, metalness: 0.05 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x15110d, roughness: 0.55, metalness: 0.22 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x3b2f23, roughness: 0.78, metalness: 0.08 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.2 });

  // Torso
  const torsoWidth = def.isFemale ? 0.36 : 0.43;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoWidth, 0.56, 0.23), jacketMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  body.add(torso);

  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.245), shirtMat);
  innerShirt.position.set(0, 0.28, 0.01);
  body.add(innerShirt);

  if (def.hasCoat) {
    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(torsoWidth * 0.55, torsoWidth * 0.72, 0.36, 10), jacketMat);
    coatSkirt.position.y = -0.05;
    coatSkirt.castShadow = true;
    body.add(coatSkirt);
  }

  // Backpack or lantern pouch
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.14), packMat);
  backpack.position.set(0, 0.3, -0.17);
  backpack.castShadow = true;
  body.add(backpack);

  // Waist lantern prop
  const lanternHex = getLanternHex(customization.lanternColor);
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.05, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: lanternHex, emissive: lanternHex, emissiveIntensity: 1.5, roughness: 0.2 })
  );
  lantern.position.set(-torsoWidth * 0.56, 0.06, 0.08);
  body.add(lantern);

  // Head + Facial details + Headgear
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), skinMat);
  cranium.position.y = 0.12;
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hair.position.set(0, 0.135, -0.015);
  hair.rotation.x = -0.25;
  head.add(hair);

  if (def.isFemale) {
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.24, 10), hairMat);
    hairBack.position.set(0, 0.02, -0.08);
    head.add(hairBack);
  }

  const useTurban = customization.headgear === 'turban' || (customization.headgear === 'default' && def.hasTurban);
  if (useTurban) {
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.055, 8, 16), shirtMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.set(0, 0.18, 0);
    head.add(turban);
  } else if (customization.headgear === 'cap') {
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.09, 12), jacketMat);
    capCrown.position.set(0, 0.19, 0);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.12), jacketMat);
    brim.position.set(0, 0.16, 0.11);
    head.add(capCrown, brim);
  } else if (customization.headgear === 'hood') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.7), jacketMat);
    hood.position.set(0, 0.13, -0.02);
    head.add(hood);
  }

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.048, 0.04), skinMat);
  nose.position.set(0, 0.11, 0.122);
  head.add(nose);

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), eyeMat);
  leftEye.position.set(-0.044, 0.135, 0.114);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.044;
  head.add(leftEye, rightEye);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-torsoWidth * 0.64, 0.52, 0);
  body.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.5, 10), jacketMat);
  lUpper.position.y = -0.22;
  lUpper.castShadow = true;
  leftArm.add(lUpper);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
  lHand.position.y = -0.49;
  leftArm.add(lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(torsoWidth * 0.64, 0.52, 0);
  body.add(rightArm);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.5, 10), jacketMat);
  rUpper.position.y = -0.22;
  rUpper.castShadow = true;
  rightArm.add(rUpper);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
  rHand.position.y = -0.49;
  rightArm.add(rHand);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.48, 0.12);
  const gunBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.08, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.3, metalness: 0.85 })
  );
  weaponGroup.add(gunBody);
  rightArm.add(weaponGroup);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-torsoWidth * 0.28, 0, 0);
  body.add(leftLeg);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.78, 10), pantsMat);
  lLegMesh.position.y = -0.39;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.1, 0.21), bootMat);
  lBoot.position.set(0, -0.82, 0.04);
  leftLeg.add(lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(torsoWidth * 0.28, 0, 0);
  body.add(rightLeg);
  const rLegMesh = lLegMesh.clone();
  const rBoot = lBoot.clone();
  rightLeg.add(rLegMesh, rBoot);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponGroup,
    hitMeshes: [],
  };
}

export function createAaravCharacter(): ArticulatedRig {
  return createSurvivorRig('aarav');
}

export function createFirstPersonViewModel(): ViewModelRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xbf8c6a, roughness: 0.65 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.75 });
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.28, metalness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.18, metalness: 0.94 });
  const woodGrip = new THREE.MeshStandardMaterial({ color: 0x452616, roughness: 0.65, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xa17d35, roughness: 0.35, metalness: 0.85 });

  // Left hand + Tactical Flashlight
  const leftHand = new THREE.Group();
  leftHand.position.set(-0.28, -0.24, -0.45);
  root.add(leftHand);

  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.34, 10), sleeveMat);
  lSleeve.rotation.x = Math.PI / 2.2;
  lSleeve.position.set(0, -0.04, 0.18);
  leftHand.add(lSleeve);

  const flashlightMesh = new THREE.Group();
  const fTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.22, 12), gunMetal);
  fTube.rotation.x = Math.PI / 2;
  const fBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.045, 12), brassMat);
  fBezel.rotation.x = Math.PI / 2;
  fBezel.position.z = -0.11;
  const flashlightLensMat = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });
  const fLens = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), flashlightLensMat);
  fLens.position.z = -0.134;
  fLens.rotation.y = Math.PI;
  flashlightMesh.add(fTube, fBezel, fLens);
  leftHand.add(flashlightMesh);

  // Right hand + Weapons
  const rightHand = new THREE.Group();
  rightHand.position.set(0.27, -0.22, -0.44);
  root.add(rightHand);

  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.34, 10), sleeveMat);
  rSleeve.rotation.x = Math.PI / 2.1;
  rSleeve.position.set(0.03, -0.06, 0.18);
  rightHand.add(rSleeve);

  const rPalm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), skinMat);
  rPalm.position.set(0, -0.02, 0.02);
  rightHand.add(rPalm);

  // 1. Combat Knife
  const knifeMesh = new THREE.Group();
  const kGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.12, 8), woodGrip);
  kGrip.rotation.x = Math.PI / 2;
  const kGuard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.016), brassMat);
  kGuard.position.z = -0.06;
  const kBlade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.032, 0.2), steelMat);
  kBlade.position.set(0, 0.008, -0.16);
  knifeMesh.add(kGrip, kGuard, kBlade);
  knifeMesh.visible = false;
  rightHand.add(knifeMesh);

  // 2. Revolver
  const revolverMesh = new THREE.Group();
  const revFrame = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.065, 0.14), gunMetal);
  const revBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.15, 10), gunMetal);
  revBarrel.rotation.x = Math.PI / 2;
  revBarrel.position.set(0, 0.018, -0.13);
  const revCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.055, 10), brassMat);
  revCylinder.rotation.x = Math.PI / 2;
  revCylinder.position.set(0, 0.01, -0.01);
  const revGrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.045), woodGrip);
  revGrip.position.set(0, -0.06, 0.045);
  revGrip.rotation.x = 0.25;
  revolverMesh.add(revFrame, revBarrel, revCylinder, revGrip);
  rightHand.add(revolverMesh);

  // 3. Ritual Shotgun
  const shotgunMesh = new THREE.Group();
  const sgStock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.075, 0.24), woodGrip);
  sgStock.position.set(0, -0.02, 0.08);
  const sgReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.065, 0.16), gunMetal);
  sgReceiver.position.set(0, 0.01, -0.06);
  const sgBarrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.42, 10), gunMetal);
  sgBarrel1.rotation.x = Math.PI / 2;
  sgBarrel1.position.set(-0.013, 0.025, -0.31);
  const sgBarrel2 = sgBarrel1.clone();
  sgBarrel2.position.x = 0.013;
  const sgPump = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.16), woodGrip);
  sgPump.position.set(0, -0.005, -0.25);
  shotgunMesh.add(sgStock, sgReceiver, sgBarrel1, sgBarrel2, sgPump);
  shotgunMesh.visible = false;
  rightHand.add(shotgunMesh);

  // 4. Tactical Carbine
  const carbineMesh = new THREE.Group();
  const cbBody = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.075, 0.28), gunMetal);
  cbBody.position.set(0, 0.005, -0.06);
  const cbBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.34, 10), gunMetal);
  cbBarrel.rotation.x = Math.PI / 2;
  cbBarrel.position.set(0, 0.018, -0.34);
  const cbMag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.13, 0.045), brassMat);
  cbMag.position.set(0, -0.08, -0.1);
  cbMag.rotation.x = -0.18;
  const cbScope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 8), gunMetal);
  cbScope.rotation.x = Math.PI / 2;
  cbScope.position.set(0, 0.062, -0.04);
  carbineMesh.add(cbBody, cbBarrel, cbMag, cbScope);
  carbineMesh.visible = false;
  rightHand.add(carbineMesh);

  // Muzzle flash
  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9 })
  );
  muzzleFlash.position.set(0, 0.02, -0.28);
  muzzleFlash.visible = false;
  rightHand.add(muzzleFlash);

  return {
    root,
    rightHand,
    leftHand,
    knifeMesh,
    revolverMesh,
    shotgunMesh,
    carbineMesh,
    flashlightMesh,
    flashlightLensMat,
    muzzleFlash,
  };
}

export function switchViewModelWeapon(vm: ViewModelRig, weaponId: WeaponId): void {
  vm.knifeMesh.visible = weaponId === 'knife';
  vm.revolverMesh.visible = weaponId === 'revolver';
  vm.shotgunMesh.visible = weaponId === 'shotgun';
  vm.carbineMesh.visible = weaponId === 'carbine';
}

export function createCreatureRig(type: CreatureType): ArticulatedRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hitMeshes: THREE.Mesh[] = [];

  const registerHit = <T extends THREE.Mesh>(m: T, isHead = false): T => {
    m.userData.isEnemyHit = true;
    m.userData.isHead = isHead;
    m.castShadow = true;
    hitMeshes.push(m);
    return m;
  };

  // Special Eight-Legged Arachnid Rig for Giant Spider
  if (type === 'giant_spider') {
    body.position.y = 0.55;
    const chitinMat = new THREE.MeshStandardMaterial({ color: 0x1b1521, roughness: 0.45, metalness: 0.35 });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xff2b4f,
      emissive: 0xff1e42,
      emissiveIntensity: 3.0,
    });

    const thorax = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), chitinMat));
    thorax.scale.set(1.0, 0.72, 1.3);
    body.add(thorax);

    const abdomen = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), chitinMat));
    abdomen.position.set(0, 0.1, -0.68);
    abdomen.scale.set(1.05, 0.85, 1.35);
    body.add(abdomen);

    const head = new THREE.Group();
    head.position.set(0, 0.02, 0.38);
    body.add(head);
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), eyeMat);
    fangL.position.set(-0.1, -0.1, 0.14);
    fangL.rotation.x = Math.PI * 0.85;
    const fangR = fangL.clone();
    fangR.position.x = 0.1;
    head.add(fangL, fangR);

    for (let e = -1.5; e <= 1.5; e += 1) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
      eye.position.set(e * 0.075, 0.08, 0.14);
      head.add(eye);
    }

    const spiderLegs: THREE.Object3D[] = [];
    for (let side = -1; side <= 1; side += 2) {
      for (let k = 0; k < 4; k++) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.26, 0, (1.5 - k) * 0.22);
        const legSeg1 = registerHit(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.65, 6), chitinMat));
        legSeg1.position.set(side * 0.28, 0.12, 0);
        legSeg1.rotation.z = side * -0.95;
        const legSeg2 = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.68, 6), chitinMat);
        legSeg2.position.set(side * 0.64, -0.22, 0);
        legSeg2.rotation.z = side * 0.2 + Math.PI;
        legPivot.add(legSeg1, legSeg2);
        body.add(legPivot);
        spiderLegs.push(legPivot);
      }
    }

    const dummyLeft = new THREE.Group();
    const dummyRight = new THREE.Group();
    const dummyLegL = new THREE.Group();
    const dummyLegR = new THREE.Group();
    body.add(dummyLeft, dummyRight, dummyLegL, dummyLegR);

    return {
      root,
      body,
      head,
      leftArm: dummyLeft,
      rightArm: dummyRight,
      leftLeg: dummyLegL,
      rightLeg: dummyLegR,
      spiderLegs,
      hitMeshes,
    };
  }

  // Humanoid / Supernatural / Boss Profiles across all remaining 15 creature types
  let heightScale = 1.0;
  let bodyColor = 0x222026;
  let accentColor = 0x1e1824;
  let eyeColor = 0xef4444;
  let skinRough = 0.78;
  let metal = 0.12;
  let hasHorns = false;
  let hasScythe = false;
  let hasClownRuff = false;
  let hasHalo = false;
  let isGhost = false;
  let isWerewolf = false;

  switch (type) {
    case 'ghost_girl':
      heightScale = 0.86;
      bodyColor = 0xcad4e0;
      accentColor = 0x94a3b8;
      eyeColor = 0x7dd3fc;
      isGhost = true;
      hasHalo = true;
      break;
    case 'ghost_woman':
      heightScale = 1.05;
      bodyColor = 0x9eaaba;
      accentColor = 0x3b495e;
      eyeColor = 0x60a5fa;
      isGhost = true;
      hasHalo = true;
      break;
    case 'dark_phantom':
      heightScale = 1.2;
      bodyColor = 0x0d0d14;
      accentColor = 0x312e81;
      eyeColor = 0xa855f7;
      isGhost = true;
      hasHalo = true;
      break;
    case 'reaper':
      heightScale = 1.32;
      bodyColor = 0x14131a;
      accentColor = 0x9ca3af;
      eyeColor = 0xfef08a;
      hasScythe = true;
      hasHalo = true;
      metal = 0.55;
      break;
    case 'shadow_creature':
      heightScale = 1.16;
      bodyColor = 0x0a0a0f;
      accentColor = 0x1f2937;
      eyeColor = 0xf8fafc;
      hasHalo = true;
      break;
    case 'possessed_character':
      heightScale = 1.0;
      bodyColor = 0x45353a;
      accentColor = 0x7f1d1d;
      eyeColor = 0xff2a2a;
      break;
    case 'zombie':
      heightScale = 0.98;
      bodyColor = 0x4e5444;
      accentColor = 0x6e2020;
      eyeColor = 0xfbbf24;
      break;
    case 'zombie_boss':
      heightScale = 1.48;
      bodyColor = 0x3e4736;
      accentColor = 0x881337;
      eyeColor = 0x84cc16;
      metal = 0.25;
      break;
    case 'demonic_monster':
      heightScale = 1.24;
      bodyColor = 0x3b1216;
      accentColor = 0xd97706;
      eyeColor = 0xff4500;
      hasHorns = true;
      hasHalo = true;
      break;
    case 'werewolf':
      heightScale = 1.28;
      bodyColor = 0x2d241f;
      accentColor = 0x5c1916;
      eyeColor = 0xff2b2b;
      isWerewolf = true;
      break;
    case 'clown_monster':
      heightScale = 1.12;
      bodyColor = 0x991b1b;
      accentColor = 0xe5e7eb;
      eyeColor = 0xfef08a;
      hasClownRuff = true;
      break;
    case 'horned_demon':
      heightScale = 1.38;
      bodyColor = 0x26090e;
      accentColor = 0x991b1b;
      eyeColor = 0xff1e1e;
      hasHorns = true;
      metal = 0.48;
      break;
    case 'mutated_creature':
      heightScale = 1.14;
      bodyColor = 0x665e56;
      accentColor = 0x6b1414;
      eyeColor = 0xdc2626;
      metal = 0.28;
      break;
    case 'haunted_nurse':
      heightScale = 1.02;
      bodyColor = 0xcbd5e1;
      accentColor = 0x991b1b;
      eyeColor = 0xef4444;
      break;
    case 'mahapurnima_boss':
      heightScale = 1.82;
      bodyColor = 0x1a0b16;
      accentColor = 0xdc2626;
      eyeColor = 0xff3b3b;
      hasHorns = true;
      hasHalo = true;
      skinRough = 0.35;
      metal = 0.55;
      break;
  }

  body.position.y = 0.94 * heightScale;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: skinRough,
    metalness: metal,
    transparent: isGhost,
    opacity: isGhost ? 0.88 : 1.0,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: Math.max(0.2, skinRough - 0.25),
    metalness: Math.min(0.85, metal + 0.25),
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 2.8,
    roughness: 0.2,
  });

  // Torso
  const torsoW = type === 'mahapurnima_boss' || type === 'zombie_boss' || type === 'horned_demon' ? 0.64 : 0.43;
  const torso = registerHit(
    new THREE.Mesh(new THREE.CylinderGeometry(torsoW * 0.56, torsoW * 0.4, 0.72 * heightScale, 10), primaryMat)
  );
  torso.position.y = 0.32 * heightScale;
  body.add(torso);

  if (isGhost) {
    const shroud = new THREE.Mesh(new THREE.ConeGeometry(torsoW * 0.78, 0.95 * heightScale, 12, 1, true), primaryMat);
    shroud.position.y = -0.1 * heightScale;
    body.add(shroud);
  }

  // Chest / Core / Ruff
  const chestPlate = registerHit(
    new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18 * heightScale, 0),
      type === 'mahapurnima_boss' || type === 'horned_demon' || type === 'demonic_monster' ? eyeMat : accentMat
    )
  );
  chestPlate.position.set(0, 0.38 * heightScale, 0.14 * heightScale);
  chestPlate.scale.set(1.1, 1.0, 0.5);
  body.add(chestPlate);

  if (hasClownRuff) {
    const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16), accentMat);
    ruff.rotation.x = Math.PI / 2;
    ruff.position.set(0, 0.66 * heightScale, 0.02);
    body.add(ruff);
  }

  // Shoulder pauldrons
  const lShoulder = registerHit(new THREE.Mesh(new THREE.OctahedronGeometry(0.14 * heightScale, 0), accentMat));
  lShoulder.position.set(-torsoW * 0.62, 0.58 * heightScale, 0);
  const rShoulder = lShoulder.clone();
  rShoulder.position.x = torsoW * 0.62;
  body.add(lShoulder, rShoulder);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.72 * heightScale, 0.04);
  body.add(head);

  const cranium = registerHit(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.16 * heightScale, 12, 12),
      type === 'clown_monster' ? accentMat : primaryMat
    ),
    true
  );
  cranium.position.y = 0.14 * heightScale;
  cranium.scale.set(0.9, 1.18, 1.0);
  head.add(cranium);

  if (isWerewolf) {
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.12 * heightScale, 0.1 * heightScale, 0.22 * heightScale), primaryMat);
    snout.position.set(0, 0.1 * heightScale, 0.18 * heightScale);
    const earGeo = new THREE.ConeGeometry(0.05 * heightScale, 0.18 * heightScale, 5);
    const earL = new THREE.Mesh(earGeo, primaryMat);
    earL.position.set(-0.1 * heightScale, 0.3 * heightScale, 0);
    const earR = earL.clone();
    earR.position.x = 0.1 * heightScale;
    head.add(snout, earL, earR);
  }

  if (type === 'haunted_nurse') {
    const nurseCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.12), primaryMat);
    nurseCap.position.set(0, 0.28, -0.02);
    head.add(nurseCap);
  }

  if (type === 'clown_monster') {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    nose.position.set(0, 0.12, 0.17);
    head.add(nose);
  }

  // Glowing Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026 * heightScale, 8, 8), eyeMat);
  eyeL.position.set(-0.055 * heightScale, 0.15 * heightScale, 0.138 * heightScale);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.055 * heightScale;
  head.add(eyeL, eyeR);

  if (hasHorns) {
    const hornGeo = new THREE.ConeGeometry(0.045 * heightScale, 0.38 * heightScale, 7);
    const hornL = new THREE.Mesh(hornGeo, accentMat);
    hornL.position.set(-0.12 * heightScale, 0.29 * heightScale, -0.02);
    hornL.rotation.z = 0.45;
    const hornR = hornL.clone();
    hornR.position.x = 0.12 * heightScale;
    hornR.rotation.z = -0.45;
    head.add(hornL, hornR);
  }

  // Arms
  const armLen = (type === 'shadow_creature' || type === 'mutated_creature' ? 0.85 : 0.65) * heightScale;
  const leftArm = new THREE.Group();
  leftArm.position.set(-torsoW * 0.64, 0.58 * heightScale, 0);
  body.add(leftArm);
  const lArmMesh = registerHit(
    new THREE.Mesh(new THREE.CylinderGeometry(0.065 * heightScale, 0.04 * heightScale, armLen, 8), primaryMat)
  );
  lArmMesh.position.y = -armLen * 0.5;
  leftArm.add(lArmMesh);
  const lClaw = new THREE.Mesh(new THREE.ConeGeometry(0.045 * heightScale, 0.22 * heightScale, 6), accentMat);
  lClaw.position.y = -armLen - 0.06 * heightScale;
  lClaw.rotation.x = Math.PI;
  leftArm.add(lClaw);

  const rightArm = new THREE.Group();
  rightArm.position.set(torsoW * 0.64, 0.58 * heightScale, 0);
  body.add(rightArm);
  const rArmScale = type === 'mutated_creature' ? 1.38 : 1.0;
  const rArmMesh = registerHit(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.065 * heightScale * rArmScale, 0.04 * heightScale, armLen * rArmScale, 8),
      primaryMat
    )
  );
  rArmMesh.position.y = -(armLen * rArmScale) * 0.5;
  rightArm.add(rArmMesh);
  const rClaw = new THREE.Mesh(
    new THREE.ConeGeometry(0.055 * heightScale * rArmScale, 0.26 * heightScale, 6),
    accentMat
  );
  rClaw.position.y = -(armLen * rArmScale) - 0.08 * heightScale;
  rClaw.rotation.x = Math.PI;
  rightArm.add(rClaw);

  // Scythe for Reaper
  if (hasScythe) {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.9, 8), accentMat);
    staff.position.set(0, -armLen * 0.6, 0.25);
    staff.rotation.x = Math.PI / 2.3;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.65), accentMat);
    blade.position.set(0, 0.2, 0.9);
    blade.rotation.x = 0.35;
    rightArm.add(staff, blade);
  }

  // Legs
  const legLen = 0.88 * heightScale;
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-torsoW * 0.28, 0, 0);
  body.add(leftLeg);
  const lLegMesh = registerHit(
    new THREE.Mesh(new THREE.CylinderGeometry(0.08 * heightScale, 0.05 * heightScale, legLen, 8), primaryMat)
  );
  lLegMesh.position.y = -legLen * 0.5;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(torsoW * 0.28, 0, 0);
  body.add(rightLeg);
  const rLegMesh = registerHit(
    new THREE.Mesh(new THREE.CylinderGeometry(0.08 * heightScale, 0.05 * heightScale, legLen, 8), primaryMat)
  );
  rLegMesh.position.y = -legLen * 0.5;
  rightLeg.add(rLegMesh);

  // Orbiting Halo / Shadow Shroud
  let auraOrHalo: THREE.Object3D | undefined;
  if (hasHalo) {
    const haloGroup = new THREE.Group();
    haloGroup.position.y = 0.5 * heightScale;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55 * heightScale, 0.024 * heightScale, 8, 22),
      type === 'shadow_creature' || isGhost ? accentMat : eyeMat
    );
    ring.rotation.x = Math.PI / 2.6;
    haloGroup.add(ring);
    if (type === 'mahapurnima_boss') {
      for (let i = 0; i < 6; i++) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), eyeMat);
        const ang = (i / 6) * Math.PI * 2;
        shard.position.set(Math.cos(ang) * 1.15, Math.sin(ang * 2) * 0.35, Math.sin(ang) * 1.15);
        haloGroup.add(shard);
      }
    }
    body.add(haloGroup);
    auraOrHalo = haloGroup;
  }

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraOrHalo,
    hitMeshes,
  };
}

export function animateCharacterRig(
  rig: ArticulatedRig,
  state: RigAnimationState,
  t: number,
  attackProgress = 0,
  deathProgress = 0
): void {
  if (state === 'dead') {
    const p = Math.min(1, deathProgress);
    rig.root.rotation.x = -p * (Math.PI / 2);
    rig.root.position.y = THREE.MathUtils.lerp(rig.root.position.y, 0.16, p);
    return;
  }

  rig.root.rotation.x = 0;
  const baseY = rig.body.userData.baseY ?? (rig.body.userData.baseY = rig.body.position.y);

  // Eight-leg arachnid gait
  if (rig.spiderLegs && rig.spiderLegs.length > 0) {
    const legSpeed = state === 'chase' || state === 'attack' || state === 'run' ? 14 : state === 'idle' ? 2 : 8;
    const amp = state === 'idle' ? 0.06 : 0.35;
    rig.spiderLegs.forEach((leg, idx) => {
      const phase = idx % 2 === 0 ? 0 : Math.PI;
      leg.rotation.y = Math.sin(t * legSpeed + phase + idx * 0.4) * amp;
    });
    rig.body.position.y = baseY + (state === 'attack' ? Math.sin(attackProgress * Math.PI) * 0.3 : Math.sin(t * 4) * 0.04);
    return;
  }

  if (state === 'idle' || state === 'respawn') {
    const breath = Math.sin(t * 2.2) * 0.03;
    rig.body.position.y = baseY + breath;
    rig.body.rotation.x = 0;
    rig.leftArm.rotation.x = Math.sin(t * 1.8) * 0.08 - 0.15;
    rig.rightArm.rotation.x = Math.cos(t * 1.8) * 0.08 - 0.15;
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.head.rotation.y = Math.sin(t * 1.1) * 0.14;
    rig.head.rotation.z = Math.sin(t * 0.7) * 0.06;
  } else if (state === 'crouch' || state === 'sneak') {
    const moving = state === 'sneak';
    rig.body.position.y = baseY * 0.78 + (moving ? Math.abs(Math.sin(t * 5)) * 0.03 : 0);
    rig.body.rotation.x = 0.25;
    rig.leftLeg.rotation.x = moving ? Math.sin(t * 5) * 0.35 : -0.45;
    rig.rightLeg.rotation.x = moving ? -Math.sin(t * 5) * 0.35 : 0.45;
    rig.leftArm.rotation.x = -0.35;
    rig.rightArm.rotation.x = -0.45;
  } else if (state === 'jump') {
    rig.body.position.y = baseY + 0.08;
    rig.leftLeg.rotation.x = -0.35;
    rig.rightLeg.rotation.x = 0.35;
    rig.leftArm.rotation.x = -0.9;
    rig.rightArm.rotation.x = -0.7;
  } else if (state === 'search' || state === 'detect') {
    rig.body.position.y = baseY + Math.sin(t * 3) * 0.025;
    rig.body.rotation.x = 0.08;
    rig.head.rotation.y = Math.sin(t * 3.5) * 0.45;
    rig.leftArm.rotation.x = -0.3;
    rig.rightArm.rotation.x = -0.3;
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
  } else if (state === 'roar' || state === 'boss_special') {
    rig.body.position.y = baseY + 0.08;
    rig.body.rotation.x = -0.25;
    rig.head.rotation.x = -0.45;
    rig.leftArm.rotation.x = -1.6;
    rig.rightArm.rotation.x = -1.6;
  } else if (state === 'walk' || state === 'roam' || state === 'patrol' || state === 'run' || state === 'sprint' || state === 'chase') {
    const fast = state === 'run' || state === 'sprint' || state === 'chase';
    const speed = state === 'sprint' ? 13 : fast ? 11 : 6.2;
    const amp = state === 'sprint' ? 0.85 : fast ? 0.72 : 0.45;
    rig.body.position.y = baseY + Math.abs(Math.sin(t * speed)) * 0.06;
    rig.body.rotation.x = fast ? 0.16 : 0.05;
    rig.leftLeg.rotation.x = Math.sin(t * speed) * amp;
    rig.rightLeg.rotation.x = -Math.sin(t * speed) * amp;
    rig.leftArm.rotation.x = -Math.sin(t * speed) * amp * 0.85 - (fast ? 0.5 : 0.25);
    rig.rightArm.rotation.x = Math.sin(t * speed) * amp * 0.85 - (fast ? 0.5 : 0.25);
    rig.head.rotation.z = Math.sin(t * speed * 0.5) * 0.1;
  } else if (state === 'attack' || state === 'interact') {
    const swing = Math.sin(attackProgress * Math.PI);
    rig.rightArm.rotation.x = -1.65 * swing - 0.3;
    rig.leftArm.rotation.x = -1.2 * swing - 0.2;
    rig.body.rotation.x = 0.28 * swing;
  } else if (state === 'stagger' || state === 'hurt') {
    rig.body.rotation.x = -0.35;
    rig.head.rotation.x = -0.3;
  }

  if (rig.auraOrHalo) {
    rig.auraOrHalo.rotation.y = t * 1.4;
    rig.auraOrHalo.rotation.z = Math.sin(t * 1.2) * 0.25;
  }
}
