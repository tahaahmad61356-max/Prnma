import * as THREE from 'three';
import { CreatureType } from './types';
import { ArticulatedRig, animateCharacterRig, createCreatureRig } from './characters';

export interface EnemySpawn {
  id: string;
  type: CreatureType;
  name: string;
  position: [number, number, number];
  patrolRadius?: number;
  isBoss?: boolean;
}

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface EnemyInstance {
  id: string;
  type: CreatureType;
  name: string;
  isBoss: boolean;
  rig: ArticulatedRig;
  hp: number;
  maxHp: number;
  speed: number;
  detectRange: number;
  attackRange: number;
  damage: number;
  state: 'patrol' | 'stalk' | 'chase' | 'attack' | 'stagger' | 'dead';
  homePos: THREE.Vector3;
  patrolTarget: THREE.Vector3;
  patrolRadius: number;
  stateTimer: number;
  attackCooldown: number;
  attackProgress: number;
  deathProgress: number;
  hasDealtHit: boolean;
  lastScreechTime: number;
  phase: number;
}

const _dir = new THREE.Vector3();
const _nextPos = new THREE.Vector3();

function getCreatureStats(type: CreatureType) {
  switch (type) {
    case 'shadow_entity':
      return { hp: 70, speed: 4.1, detectRange: 17, attackRange: 1.85, damage: 18 };
    case 'cursed_resident':
      return { hp: 55, speed: 3.1, detectRange: 15, attackRange: 1.75, damage: 15 };
    case 'hospital_experiment':
      return { hp: 110, speed: 4.5, detectRange: 18, attackRange: 2.0, damage: 22 };
    case 'temple_guardian':
      return { hp: 220, speed: 3.3, detectRange: 20, attackRange: 2.4, damage: 26 };
    case 'purnima_demon':
      return { hp: 150, speed: 4.8, detectRange: 22, attackRange: 2.2, damage: 24 };
    case 'mahapurnima_boss':
      return { hp: 460, speed: 4.2, detectRange: 34, attackRange: 2.9, damage: 30 };
  }
}

export function spawnEnemy(spawn: EnemySpawn, parent: THREE.Group): EnemyInstance {
  const rig = createCreatureRig(spawn.type);
  rig.root.position.set(spawn.position[0], spawn.position[1], spawn.position[2]);
  rig.root.userData.enemyId = spawn.id;
  rig.hitMeshes.forEach((m) => {
    m.userData.enemyId = spawn.id;
  });
  parent.add(rig.root);

  const stats = getCreatureStats(spawn.type);
  return {
    id: spawn.id,
    type: spawn.type,
    name: spawn.name,
    isBoss: !!spawn.isBoss,
    rig,
    hp: stats.hp,
    maxHp: stats.hp,
    speed: stats.speed,
    detectRange: stats.detectRange,
    attackRange: stats.attackRange,
    damage: stats.damage,
    state: 'patrol',
    homePos: new THREE.Vector3(...spawn.position),
    patrolTarget: new THREE.Vector3(...spawn.position),
    patrolRadius: spawn.patrolRadius ?? 5,
    stateTimer: Math.random() * 2,
    attackCooldown: 0,
    attackProgress: 0,
    deathProgress: 0,
    hasDealtHit: false,
    lastScreechTime: -10,
    phase: 1,
  };
}

function collidesWithWalls(x: number, y: number, z: number, radius: number, colliders: AABB[]): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    if (y + 1.8 < b.minY || y > b.maxY) continue;
    if (x + radius > b.minX && x - radius < b.maxX && z + radius > b.minZ && z - radius < b.maxZ) {
      return true;
    }
  }
  return false;
}

export function updateEnemies(
  enemies: EnemyInstance[],
  playerPos: THREE.Vector3,
  flashlightOn: boolean,
  playerNoise: number,
  colliders: AABB[],
  dt: number,
  elapsed: number,
  onPlayerDamaged: (dmg: number) => void,
  onCreatureSound: (dist: number, isBoss: boolean) => void
): { nearestDanger: number; activeBoss: EnemyInstance | null } {
  let nearestDanger = 0;
  let activeBoss: EnemyInstance | null = null;

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.state === 'dead') {
      e.deathProgress = Math.min(1, e.deathProgress + dt * 1.4);
      animateCharacterRig(e.rig, 'dead', elapsed, 0, e.deathProgress);
      if (e.deathProgress >= 1) {
        e.rig.root.position.y = THREE.MathUtils.lerp(e.rig.root.position.y, e.homePos.y - 0.15, dt * 0.6);
      }
      continue;
    }

    if (e.isBoss && e.hp > 0) {
      activeBoss = e;
      if (e.hp < e.maxHp * 0.5 && e.phase === 1) {
        e.phase = 2;
        e.speed *= 1.22;
        onCreatureSound(4, true);
      }
    }

    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    const pos = e.rig.root.position;
    const dist = pos.distanceTo(playerPos);
    const verticalGap = Math.abs(pos.y - playerPos.y);

    // Effective detection radius grows if flashlight is on or player is sprinting/shooting
    const effectiveDetect = e.detectRange + (flashlightOn ? 4 : 0) + playerNoise * 6;

    if (e.state === 'stagger') {
      e.stateTimer -= dt;
      animateCharacterRig(e.rig, 'stagger', elapsed);
      if (e.stateTimer <= 0) {
        e.state = 'chase';
      }
      continue;
    }

    if (e.state === 'attack') {
      e.attackProgress += dt * 1.9;
      animateCharacterRig(e.rig, 'attack', elapsed, e.attackProgress);
      if (e.attackProgress >= 0.45 && !e.hasDealtHit) {
        e.hasDealtHit = true;
        if (dist <= e.attackRange + 0.65 && verticalGap < 2.2) {
          onPlayerDamaged(e.damage);
        }
      }
      if (e.attackProgress >= 1) {
        e.state = 'chase';
        e.attackCooldown = e.isBoss ? 1.0 : 1.35;
        e.attackProgress = 0;
        e.hasDealtHit = false;
      }
      continue;
    }

    // Detection transitions
    if (dist < effectiveDetect && verticalGap < 3.4) {
      if (e.state === 'patrol') {
        e.state = dist < effectiveDetect * 0.65 ? 'chase' : 'stalk';
        if (elapsed - e.lastScreechTime > 6) {
          e.lastScreechTime = elapsed;
          onCreatureSound(dist, e.isBoss);
        }
      } else if (e.state === 'stalk' && (dist < 9.5 || flashlightOn)) {
        e.state = 'chase';
      }
    } else if (dist > effectiveDetect * 1.6) {
      e.state = 'patrol';
    }

    // Danger meter for heartbeat & adaptive audio
    if (dist < 16 && verticalGap < 3.4) {
      const d = Math.max(0, 1 - dist / 16);
      if (d > nearestDanger) nearestDanger = d;
    }

    // Movement
    let target = playerPos;
    let moveSpeed = e.speed;
    let animMode: 'idle' | 'walk' | 'run' = 'walk';

    if (e.state === 'patrol') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0 || pos.distanceTo(e.patrolTarget) < 0.8) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * e.patrolRadius;
        e.patrolTarget.set(e.homePos.x + Math.cos(ang) * r, e.homePos.y, e.homePos.z + Math.sin(ang) * r);
        e.stateTimer = 2.5 + Math.random() * 3;
      }
      target = e.patrolTarget;
      moveSpeed = e.speed * 0.42;
      animMode = pos.distanceTo(e.patrolTarget) < 0.85 ? 'idle' : 'walk';
    } else if (e.state === 'stalk') {
      moveSpeed = e.speed * 0.55;
      animMode = 'walk';
    } else if (e.state === 'chase') {
      moveSpeed = e.speed;
      animMode = 'run';
      if (dist <= e.attackRange && verticalGap < 2.0 && e.attackCooldown <= 0) {
        e.state = 'attack';
        e.attackProgress = 0;
        e.hasDealtHit = false;
        onCreatureSound(dist, e.isBoss);
        continue;
      }
    }

    _dir.subVectors(target, pos);
    _dir.y = 0;
    const len = _dir.length();
    if (len > 0.15) {
      _dir.divideScalar(len);
      // Face movement direction smoothly
      const desiredYaw = Math.atan2(_dir.x, _dir.z);
      e.rig.root.rotation.y = desiredYaw;

      const step = moveSpeed * dt;
      _nextPos.copy(pos);
      const tryX = pos.x + _dir.x * step;
      const tryZ = pos.z + _dir.z * step;
      if (!collidesWithWalls(tryX, pos.y, pos.z, 0.42, colliders)) {
        _nextPos.x = tryX;
      }
      if (!collidesWithWalls(_nextPos.x, pos.y, tryZ, 0.42, colliders)) {
        _nextPos.z = tryZ;
      }
      pos.copy(_nextPos);
    }

    animateCharacterRig(e.rig, animMode, elapsed + i * 0.7);
  }

  return { nearestDanger, activeBoss };
}
