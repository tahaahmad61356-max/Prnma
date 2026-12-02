import * as THREE from 'three';
import { CreatureType } from './types';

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
  hitMeshes: THREE.Mesh[];
}

export interface ViewModelRig {
  root: THREE.Group;
  rightHand: THREE.Group;
  leftHand: THREE.Group;
  revolverMesh: THREE.Group;
  shotgunMesh: THREE.Group;
  flashlightMesh: THREE.Group;
  muzzleFlash: THREE.Mesh;
}

export function createAaravCharacter(): ArticulatedRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.88;
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc69472, roughness: 0.65, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181618, roughness: 0.85, metalness: 0.05 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.72, metalness: 0.12 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x736b5f, roughness: 0.88, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.8, metalness: 0.05 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x18120e, roughness: 0.55, metalness: 0.2 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x3b2f23, roughness: 0.78, metalness: 0.08 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.2 });

  // Torso (jacket + inner shirt + collar + backpack)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), jacketMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  body.add(torso);

  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.25), shirtMat);
  innerShirt.position.set(0, 0.28, 0.01);
  body.add(innerShirt);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.15), packMat);
  backpack.position.set(0, 0.3, -0.18);
  backpack.castShadow = true;
  body.add(backpack);

  // Head + Hair + Facial features
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), skinMat);
  cranium.position.y = 0.12;
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.set(0, 0.135, -0.015);
  hair.rotation.x = -0.25;
  head.add(hair);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.05, 0.04), skinMat);
  nose.position.set(0, 0.11, 0.125);
  head.add(nose);

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), eyeMat);
  leftEye.position.set(-0.045, 0.135, 0.115);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.045;
  head.add(leftEye, rightEye);

  // Left Arm (holding flashlight)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 0.52, 0);
  body.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.5, 10), jacketMat);
  lUpper.position.y = -0.22;
  lUpper.castShadow = true;
  leftArm.add(lUpper);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), skinMat);
  lHand.position.y = -0.49;
  leftArm.add(lHand);

  // Right Arm (holding weapon)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 0.52, 0);
  body.add(rightArm);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.5, 10), jacketMat);
  rUpper.position.y = -0.22;
  rUpper.castShadow = true;
  rightArm.add(rUpper);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), skinMat);
  rHand.position.y = -0.49;
  rightArm.add(rHand);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.48, 0.12);
  const gunBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.3, metalness: 0.85 })
  );
  weaponGroup.add(gunBody);
  rightArm.add(weaponGroup);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0, 0);
  body.add(leftLeg);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.78, 10), pantsMat);
  lLegMesh.position.y = -0.39;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.22), bootMat);
  lBoot.position.set(0, -0.82, 0.04);
  leftLeg.add(lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0, 0);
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

export function createFirstPersonViewModel(): ViewModelRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xbf8c6a, roughness: 0.65 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.75 });
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.28, metalness: 0.88 });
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
  const fLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.026, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3d1 })
  );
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

  // Revolver model (6-part composite)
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

  // Ritual Double-Barrel Shotgun model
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

  // Muzzle flash
  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9 })
  );
  muzzleFlash.position.set(0, 0.02, -0.26);
  muzzleFlash.visible = false;
  rightHand.add(muzzleFlash);

  return {
    root,
    rightHand,
    leftHand,
    revolverMesh,
    shotgunMesh,
    flashlightMesh,
    muzzleFlash,
  };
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

  let heightScale = 1.0;
  let bodyColor = 0x16151a;
  let eyeColor = 0xef4444;
  let skinRough = 0.78;
  let metal = 0.1;

  switch (type) {
    case 'shadow_entity':
      heightScale = 1.15;
      bodyColor = 0x0b0b10;
      eyeColor = 0xf8fafc;
      skinRough = 0.92;
      break;
    case 'cursed_resident':
      heightScale = 0.98;
      bodyColor = 0x4d463c;
      eyeColor = 0xfbbf24;
      skinRough = 0.85;
      break;
    case 'hospital_experiment':
      heightScale = 1.1;
      bodyColor = 0x6b6058;
      eyeColor = 0xdc2626;
      skinRough = 0.55;
      metal = 0.3;
      break;
    case 'temple_guardian':
      heightScale = 1.32;
      bodyColor = 0x474139;
      eyeColor = 0xf97316;
      skinRough = 0.72;
      metal = 0.45;
      break;
    case 'purnima_demon':
      heightScale = 1.25;
      bodyColor = 0x2b1218;
      eyeColor = 0xff2a2a;
      skinRough = 0.45;
      metal = 0.25;
      break;
    case 'mahapurnima_boss':
      heightScale = 1.75;
      bodyColor = 0x1a0b16;
      eyeColor = 0xff3b3b;
      skinRough = 0.35;
      metal = 0.55;
      break;
  }

  body.position.y = 0.95 * heightScale;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: skinRough,
    metalness: metal,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: type === 'temple_guardian' ? 0x85642d : type === 'hospital_experiment' ? 0x5c1818 : 0x1e1824,
    roughness: Math.max(0.2, skinRough - 0.3),
    metalness: Math.min(0.85, metal + 0.3),
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 2.8,
    roughness: 0.2,
  });

  // Torso
  const torsoW = type === 'mahapurnima_boss' || type === 'temple_guardian' ? 0.62 : 0.42;
  const torso = registerHit(
    new THREE.Mesh(new THREE.CylinderGeometry(torsoW * 0.55, torsoW * 0.4, 0.7 * heightScale, 10), primaryMat)
  );
  torso.position.y = 0.32 * heightScale;
  body.add(torso);

  // Chest detail / Rib / Armor / Lunar Core
  const chestPlate = registerHit(
    new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18 * heightScale, 0),
      type === 'mahapurnima_boss' || type === 'temple_guardian' || type === 'purnima_demon' ? eyeMat : accentMat
    )
  );
  chestPlate.position.set(0, 0.38 * heightScale, 0.14 * heightScale);
  chestPlate.scale.set(1.1, 1.0, 0.5);
  body.add(chestPlate);

  // Shoulder pauldrons / spikes / shrouds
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
    new THREE.Mesh(new THREE.SphereGeometry(0.16 * heightScale, 12, 12), primaryMat),
    true
  );
  cranium.position.y = 0.14 * heightScale;
  cranium.scale.set(0.9, 1.2, 1.0);
  head.add(cranium);

  // Glowing Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025 * heightScale, 8, 8), eyeMat);
  eyeL.position.set(-0.055 * heightScale, 0.15 * heightScale, 0.135 * heightScale);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.055 * heightScale;
  head.add(eyeL, eyeR);

  // Horns / Crown / Bandage / Third eye
  if (type === 'purnima_demon' || type === 'mahapurnima_boss') {
    const hornGeo = new THREE.ConeGeometry(0.04 * heightScale, 0.34 * heightScale, 7);
    const hornL = new THREE.Mesh(hornGeo, accentMat);
    hornL.position.set(-0.11 * heightScale, 0.28 * heightScale, -0.02);
    hornL.rotation.z = 0.45;
    const hornR = hornL.clone();
    hornR.position.x = 0.11 * heightScale;
    hornR.rotation.z = -0.45;
    head.add(hornL, hornR);
  }

  // Arms with clawed tips
  const armLen = (type === 'shadow_entity' || type === 'hospital_experiment' ? 0.85 : 0.65) * heightScale;
  const leftArm = new THREE.Group();
  leftArm.position.set(-torsoW * 0.64, 0.58 * heightScale, 0);
  body.add(leftArm);
  const lArmMesh = registerHit(new THREE.Mesh(new THREE.CylinderGeometry(0.065 * heightScale, 0.04 * heightScale, armLen, 8), primaryMat));
  lArmMesh.position.y = -armLen * 0.5;
  leftArm.add(lArmMesh);
  const lClaw = new THREE.Mesh(new THREE.ConeGeometry(0.045 * heightScale, 0.2 * heightScale, 6), accentMat);
  lClaw.position.y = -armLen - 0.06 * heightScale;
  lClaw.rotation.x = Math.PI;
  leftArm.add(lClaw);

  const rightArm = new THREE.Group();
  rightArm.position.set(torsoW * 0.64, 0.58 * heightScale, 0);
  body.add(rightArm);
  const rArmScale = type === 'hospital_experiment' ? 1.35 : 1.0;
  const rArmMesh = registerHit(
    new THREE.Mesh(new THREE.CylinderGeometry(0.065 * heightScale * rArmScale, 0.04 * heightScale, armLen * rArmScale, 8), primaryMat)
  );
  rArmMesh.position.y = -(armLen * rArmScale) * 0.5;
  rightArm.add(rArmMesh);
  const rClaw = new THREE.Mesh(new THREE.ConeGeometry(0.055 * heightScale * rArmScale, 0.26 * heightScale, 6), accentMat);
  rClaw.position.y = -(armLen * rArmScale) - 0.08 * heightScale;
  rClaw.rotation.x = Math.PI;
  rightArm.add(rClaw);

  // Legs
  const legLen = 0.88 * heightScale;
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-torsoW * 0.28, 0, 0);
  body.add(leftLeg);
  const lLegMesh = registerHit(new THREE.Mesh(new THREE.CylinderGeometry(0.08 * heightScale, 0.05 * heightScale, legLen, 8), primaryMat));
  lLegMesh.position.y = -legLen * 0.5;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(torsoW * 0.28, 0, 0);
  body.add(rightLeg);
  const rLegMesh = registerHit(new THREE.Mesh(new THREE.CylinderGeometry(0.08 * heightScale, 0.05 * heightScale, legLen, 8), primaryMat));
  rLegMesh.position.y = -legLen * 0.5;
  rightLeg.add(rLegMesh);

  // Orbiting Halo / Shadow Shroud
  let auraOrHalo: THREE.Object3D | undefined;
  if (type === 'shadow_entity' || type === 'purnima_demon' || type === 'mahapurnima_boss') {
    const haloGroup = new THREE.Group();
    haloGroup.position.y = 0.5 * heightScale;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55 * heightScale, 0.025 * heightScale, 8, 24),
      type === 'shadow_entity' ? accentMat : eyeMat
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
  state: 'idle' | 'walk' | 'run' | 'attack' | 'stagger' | 'dead',
  t: number,
  attackProgress = 0,
  deathProgress = 0
): void {
  if (state === 'dead') {
    const p = Math.min(1, deathProgress);
    rig.root.rotation.x = -p * (Math.PI / 2);
    rig.root.position.y = THREE.MathUtils.lerp(0, 0.16, p);
    return;
  }

  rig.root.rotation.x = 0;

  if (state === 'idle') {
    const breath = Math.sin(t * 2.2) * 0.03;
    rig.body.position.y = rig.body.userData.baseY ?? (rig.body.userData.baseY = rig.body.position.y);
    rig.body.position.y += breath;
    rig.leftArm.rotation.x = Math.sin(t * 1.8) * 0.08 - 0.15;
    rig.rightArm.rotation.x = Math.cos(t * 1.8) * 0.08 - 0.15;
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.head.rotation.y = Math.sin(t * 1.1) * 0.12;
    rig.head.rotation.z = Math.sin(t * 0.7) * 0.06;
  } else if (state === 'walk' || state === 'run') {
    const speed = state === 'run' ? 11 : 6.2;
    const amp = state === 'run' ? 0.75 : 0.45;
    const baseY = rig.body.userData.baseY ?? (rig.body.userData.baseY = rig.body.position.y);
    rig.body.position.y = baseY + Math.abs(Math.sin(t * speed)) * 0.06;
    rig.leftLeg.rotation.x = Math.sin(t * speed) * amp;
    rig.rightLeg.rotation.x = -Math.sin(t * speed) * amp;
    rig.leftArm.rotation.x = -Math.sin(t * speed) * amp * 0.85 - (state === 'run' ? 0.5 : 0.25);
    rig.rightArm.rotation.x = Math.sin(t * speed) * amp * 0.85 - (state === 'run' ? 0.5 : 0.25);
    rig.head.rotation.z = Math.sin(t * speed * 0.5) * 0.1;
  } else if (state === 'attack') {
    const swing = Math.sin(attackProgress * Math.PI);
    rig.rightArm.rotation.x = -1.6 * swing - 0.3;
    rig.leftArm.rotation.x = -1.2 * swing - 0.2;
    rig.body.rotation.x = 0.25 * swing;
  } else if (state === 'stagger') {
    rig.body.rotation.x = -0.35;
    rig.head.rotation.x = -0.3;
  }

  if (rig.auraOrHalo) {
    rig.auraOrHalo.rotation.y = t * 1.4;
    rig.auraOrHalo.rotation.z = Math.sin(t * 1.2) * 0.25;
  }
}
