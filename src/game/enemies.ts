import * as THREE from 'three';
import { CreatureType, DifficultyId, GameModeId } from './types';
import { DIFFICULTY_TUNING, MONSTERS } from './storyData';
import { ArticulatedRig, RigAnimationState, animateCharacterRig, createCreatureRig } from './characters';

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

export type EnemyAIState =
  | 'patrol'
  | 'roam'
  | 'investigate'
  | 'search'
  | 'chase'
  | 'roar'
  | 'attack'
  | 'boss_special'
  | 'stagger'
  | 'dead';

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
  state: EnemyAIState;
  homePos: THREE.Vector3;
  patrolTarget: THREE.Vector3;
  investigatePos: THREE.Vector3;
  patrolRadius: number;
  stateTimer: number;
  attackCooldown: number;
  specialCooldown: number;
  attackProgress: number;
  deathProgress: number;
  hasDealtHit: boolean;
  lastScreechTime: number;
  phase: number;
}

const _dir = new THREE.Vector3();
const _steer = new THREE.Vector3();
const _nextPos = new THREE.Vector3();
const _toEnemy = new THREE.Vector3();
const _rightVec = new THREE.Vector3();

const MONSTER_MAP = MONSTERS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<CreatureType, (typeof MONSTERS)[number]>
);

export function spawnEnemy(
  spawn: EnemySpawn,
  parent: THREE.Group,
  difficulty: DifficultyId = 'normal',
  mode: GameModeId = 'story',
  waveScale = 1.0
): EnemyInstance {
  const rig = createCreatureRig(spawn.type);
  rig.root.position.set(spawn.position[0], spawn.position[1], spawn.position[2]);
  rig.root.userData.enemyId = spawn.id;
  rig.hitMeshes.forEach((m) => {
    m.userData.enemyId = spawn.id;
  });
  parent.add(rig.root);

  const def = MONSTER_MAP[spawn.type] || MONSTERS[0];
  const tune = DIFFICULTY_TUNING[difficulty] || DIFFICULTY_TUNING.normal;
  const nightmareBoost = mode === 'nightmare' ? 1.35 : 1.0;

  const hp = Math.round(def.hp * tune.hpMult * nightmareBoost * waveScale);
  const speed = def.speed * tune.speedMult * (mode === 'nightmare' ? 1.18 : 1.0);
  const damage = Math.round(def.damage * tune.dmgMult * nightmareBoost);
  const isBoss = !!spawn.isBoss || def.category === 'Boss';

  return {
    id: spawn.id,
    type: spawn.type,
    name: spawn.name || def.name,
    isBoss,
    rig,
    hp,
    maxHp: hp,
    speed,
    detectRange: isBoss ? 34 : def.threat === 'Extreme' ? 23 : 18,
    attackRange: isBoss ? 2.8 : spawn.type === 'giant_spider' ? 2.0 : 2.15,
    damage,
    state: 'patrol',
    homePos: new THREE.Vector3(...spawn.position),
    patrolTarget: new THREE.Vector3(...spawn.position),
    investigatePos: new THREE.Vector3(...spawn.position),
    patrolRadius: spawn.patrolRadius ?? 6,
    stateTimer: Math.random() * 2,
    attackCooldown: 0,
    specialCooldown: 6,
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

const STEER_ANGLES = [0, 0.65, -0.65, 1.3, -1.3];

export function updateEnemies(
  enemies: EnemyInstance[],
  playerPos: THREE.Vector3,
  playerYaw: number,
  flashlightOn: boolean,
  playerNoise: number,
  isCrouching: boolean,
  peacefulMode: boolean,
  colliders: AABB[],
  dt: number,
  elapsed: number,
  onPlayerDamaged: (dmg: number, isJumpScare?: boolean) => void,
  onCreatureSound: (dist: number, isBoss: boolean, pan: number) => void
): { nearestDanger: number; activeBoss: EnemyInstance | null } {
  let nearestDanger = 0;
  let activeBoss: EnemyInstance | null = null;
  _rightVec.set(Math.cos(playerYaw), 0, -Math.sin(playerYaw));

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
        e.speed *= 1.2;
        e.state = 'roar';
        e.stateTimer = 1.1;
        onCreatureSound(4, true, 0);
      }
    }

    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    e.specialCooldown = Math.max(0, e.specialCooldown - dt);
    const pos = e.rig.root.position;
    const dist = pos.distanceTo(playerPos);
    const verticalGap = Math.abs(pos.y - playerPos.y);

    _toEnemy.subVectors(pos, playerPos);
    _toEnemy.y = 0;
    const len2d = Math.max(0.1, _toEnemy.length());
    const pan = (_toEnemy.x * _rightVec.x + _toEnemy.z * _rightVec.z) / len2d;

    // Peaceful Exploration Mode: roam gently without attacking
    if (peacefulMode) {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0 || pos.distanceTo(e.patrolTarget) < 1.0) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * e.patrolRadius;
        e.patrolTarget.set(e.homePos.x + Math.cos(ang) * r, e.homePos.y, e.homePos.z + Math.sin(ang) * r);
        e.stateTimer = 3 + Math.random() * 3;
      }
      _dir.subVectors(e.patrolTarget, pos);
      _dir.y = 0;
      const len = _dir.length();
      if (len > 0.25) {
        _dir.divideScalar(len);
        e.rig.root.rotation.y = Math.atan2(_dir.x, _dir.z);
        const step = e.speed * 0.35 * dt;
        if (!collidesWithWalls(pos.x + _dir.x * step, pos.y, pos.z + _dir.z * step, 0.42, colliders)) {
          pos.x += _dir.x * step;
          pos.z += _dir.z * step;
        }
        animateCharacterRig(e.rig, 'roam', elapsed + i * 0.5);
      } else {
        animateCharacterRig(e.rig, 'idle', elapsed + i * 0.5);
      }
      continue;
    }

    // Detection radius influenced by stealth crouch, flashlight, and noise
    const crouchStealthFactor = isCrouching ? 0.65 : 1.0;
    const effectiveDetect =
      e.detectRange * crouchStealthFactor + (flashlightOn ? 4.2 : 0) + playerNoise * 8.5;

    if (e.state === 'stagger') {
      e.stateTimer -= dt;
      animateCharacterRig(e.rig, 'stagger', elapsed);
      if (e.stateTimer <= 0) {
        e.state = 'chase';
      }
      continue;
    }

    if (e.state === 'roar' || e.state === 'boss_special') {
      e.stateTimer -= dt;
      animateCharacterRig(e.rig, e.state === 'boss_special' ? 'boss_special' : 'roar', elapsed);
      if (e.state === 'boss_special' && e.stateTimer <= 0.35 && !e.hasDealtHit) {
        e.hasDealtHit = true;
        if (dist <= e.attackRange * 2.1 && verticalGap < 2.5) {
          onPlayerDamaged(Math.round(e.damage * 1.15), true);
        }
      }
      if (e.stateTimer <= 0) {
        e.state = 'chase';
      }
      continue;
    }

    if (e.state === 'attack') {
      e.attackProgress += dt * 1.95;
      animateCharacterRig(e.rig, 'attack', elapsed, e.attackProgress);
      if (e.attackProgress >= 0.44 && !e.hasDealtHit) {
        e.hasDealtHit = true;
        if (dist <= e.attackRange + 0.65 && verticalGap < 2.3) {
          onPlayerDamaged(e.damage, dist < 1.8 && Math.random() < 0.35);
        }
      }
      if (e.attackProgress >= 1) {
        e.state = 'chase';
        e.attackCooldown = e.isBoss ? 0.95 : 1.3;
        e.attackProgress = 0;
        e.hasDealtHit = false;
      }
      continue;
    }

    // Sensory & Sound AI transitions
    if (dist < effectiveDetect && verticalGap < 3.6) {
      if (e.state === 'patrol' || e.state === 'roam' || e.state === 'search') {
        if (dist < effectiveDetect * 0.62 || flashlightOn) {
          e.state = 'chase';
          if (elapsed - e.lastScreechTime > 6) {
            e.lastScreechTime = elapsed;
            onCreatureSound(dist, e.isBoss, pan);
          }
        } else {
          e.state = 'investigate';
          e.investigatePos.copy(playerPos);
          e.stateTimer = 4.0;
        }
      } else if (e.state === 'investigate' && (dist < 10.5 || flashlightOn || playerNoise > 0.4)) {
        e.state = 'chase';
      }
    } else if (e.state === 'chase' && dist > effectiveDetect * 1.45) {
      e.state = 'search';
      e.investigatePos.copy(playerPos);
      e.stateTimer = 4.5;
    }

    // Gunfire alerts nearby patrol/search enemies
    if (playerNoise >= 0.9 && dist < 26 && (e.state === 'patrol' || e.state === 'roam')) {
      e.state = 'investigate';
      e.investigatePos.copy(playerPos);
      e.stateTimer = 5.0;
    }

    if (dist < 17 && verticalGap < 3.5) {
      const d = Math.max(0, 1 - dist / 17);
      if (d > nearestDanger) nearestDanger = d;
    }

    let target = playerPos;
    let moveSpeed = e.speed;
    let animMode: RigAnimationState = 'walk';

    if (e.state === 'patrol' || e.state === 'roam') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0 || pos.distanceTo(e.patrolTarget) < 0.9) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * e.patrolRadius;
        e.patrolTarget.set(e.homePos.x + Math.cos(ang) * r, e.homePos.y, e.homePos.z + Math.sin(ang) * r);
        e.stateTimer = 2.5 + Math.random() * 3.0;
      }
      target = e.patrolTarget;
      moveSpeed = e.speed * 0.42;
      animMode = pos.distanceTo(e.patrolTarget) < 0.9 ? 'idle' : 'patrol';
    } else if (e.state === 'investigate' || e.state === 'search') {
      e.stateTimer -= dt;
      target = e.investigatePos;
      moveSpeed = e.speed * 0.65;
      animMode = pos.distanceTo(e.investigatePos) < 1.2 ? 'search' : 'walk';
      if (e.stateTimer <= 0) {
        e.state = 'patrol';
      }
    } else if (e.state === 'chase') {
      moveSpeed = e.speed * (e.phase > 1 ? 1.12 : 1.0);
      animMode = 'chase';

      // Boss special shockwave attack
      if (e.isBoss && e.specialCooldown <= 0 && dist <= e.attackRange * 1.9 && verticalGap < 2.4) {
        e.state = 'boss_special';
        e.stateTimer = 1.1;
        e.specialCooldown = 8.5;
        e.hasDealtHit = false;
        onCreatureSound(dist, true, pan);
        continue;
      }

      if (dist <= e.attackRange && verticalGap < 2.2 && e.attackCooldown <= 0) {
        e.state = 'attack';
        e.attackProgress = 0;
        e.hasDealtHit = false;
        onCreatureSound(dist, e.isBoss, pan);
        continue;
      }
    }

    // Steering with multi-angle obstacle avoidance
    _dir.subVectors(target, pos);
    _dir.y = 0;
    const len = _dir.length();
    if (len > 0.18) {
      _dir.divideScalar(len);
      const step = moveSpeed * dt;
      let moved = false;

      for (let a = 0; a < STEER_ANGLES.length; a++) {
        const ang = STEER_ANGLES[a];
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        _steer.set(_dir.x * cosA - _dir.z * sinA, 0, _dir.x * sinA + _dir.z * cosA);

        const tryX = pos.x + _steer.x * step;
        const tryZ = pos.z + _steer.z * step;
        if (!collidesWithWalls(tryX, pos.y, tryZ, 0.42, colliders)) {
          pos.x = tryX;
          pos.z = tryZ;
          e.rig.root.rotation.y = Math.atan2(_steer.x, _steer.z);
          moved = true;
          break;
        }
      }

      if (!moved) {
        _nextPos.copy(pos);
        const tryX = pos.x + _dir.x * step;
        const tryZ = pos.z + _dir.z * step;
        if (!collidesWithWalls(tryX, pos.y, pos.z, 0.42, colliders)) _nextPos.x = tryX;
        if (!collidesWithWalls(_nextPos.x, pos.y, tryZ, 0.42, colliders)) _nextPos.z = tryZ;
        pos.copy(_nextPos);
        e.rig.root.rotation.y = Math.atan2(_dir.x, _dir.z);
      }
    }

    animateCharacterRig(e.rig, animMode, elapsed + i * 0.7);
  }

  return { nearestDanger, activeBoss };
}
