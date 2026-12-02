import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChapterId,
  CutsceneBanner,
  EndingId,
  GameSettings,
  HudSnapshot,
  InventoryItem,
  PuzzleState,
  SaveData,
  WeaponId,
  WeaponState,
} from './types';
import { CHAPTERS, CHAPTER_OBJECTIVES, LORE_DOCUMENTS } from './storyData';
import { createMaterialLibrary, MaterialLibrary } from './textures';
import { HorrorAudioEngine } from './audio';
import {
  ArticulatedRig,
  ViewModelRig,
  animateCharacterRig,
  createAaravCharacter,
  createFirstPersonViewModel,
} from './characters';
import { AABB, EnemyInstance, spawnEnemy, updateEnemies } from './enemies';
import { BuiltLevel, InteractableEntity, buildChapterLevel } from './levelBuilder';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onOpenDocument: (docId: string) => void;
  onOpenPuzzle: (puzzle: PuzzleState, context: { chapter: ChapterId; evidenceCount: number }) => void;
  onPlayerDeath: () => void;
  onTriggerEnding: (ending: EndingId) => void;
  onToast: (msg: string) => void;
  onRequestPause: () => void;
  onDamageFlash: () => void;
  onOpenInventory: () => void;
}

// Reusable module-scope scratch objects (zero GC in loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class PurnimaGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private settings: GameSettings;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mats: MaterialLibrary;
  public audio: HorrorAudioEngine;

  private moonLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;

  private playerModel: ArticulatedRig;
  private viewModel: ViewModelRig;
  private level: BuiltLevel | null = null;
  private enemyGroup: THREE.Group;
  private enemies: EnemyInstance[] = [];

  // Runtime loop control
  private frameId = 0;
  private destroyed = false;
  private paused = false;
  private clock = new THREE.Clock();
  private lastHudSync = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;

  // Player state
  private chapter: ChapterId = 1;
  private playerPos = new THREE.Vector3(0, 0, 38);
  private velocityY = 0;
  private isGrounded = true;
  private yaw = 0;
  private pitch = 0;
  private headBobPhase = 0;
  private currentEyeHeight = 1.68;
  private recoilPitch = 0;
  private muzzleTimer = 0;

  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private maxStamina = 100;
  private battery = 100;
  private maxBattery = 100;
  private flashlightOn = true;
  private isCrouching = false;
  private isAiming = false;
  private isRunningTouch = false;

  private activeWeapon: WeaponId = 'revolver';
  private weapons: Record<WeaponId, WeaponState>;
  private fireCooldown = 0;
  private reloadTimer = 0;

  private inventory: InventoryItem[] = [];
  private documents: string[] = [];
  private solvedPuzzles: string[] = [];
  private objective = '';
  private subtitle: CutsceneBanner | null = null;
  private subtitleTimer = 0;
  private checkpointTime = 'Not Saved';

  // Input states
  private keys: Record<string, boolean> = {};
  private joyX = 0;
  private joyY = 0;
  private activeInteractable: InteractableEntity | null = null;

  // Horror director timers
  private nextThunderAt = 12;
  private nextWhisperAt = 18;
  private thunderFlash = 0;

  constructor(container: HTMLElement, settings: GameSettings, callbacks: EngineCallbacks) {
    this.container = container;
    this.settings = settings;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.audio = new HorrorAudioEngine(settings);

    // Default weapons
    this.weapons = {
      revolver: {
        id: 'revolver',
        name: '.38 Ancestral Revolver',
        unlocked: true,
        magAmmo: 6,
        magSize: 6,
        reserveAmmo: 12,
        damage: 34,
        fireRate: 0.42,
        range: 45,
        pellets: 1,
        spread: 0.008,
      },
      shotgun: {
        id: 'shotgun',
        name: 'Ritual Double-Barrel',
        unlocked: false,
        magAmmo: 2,
        magSize: 2,
        reserveAmmo: 0,
        damage: 22,
        fireRate: 0.85,
        range: 24,
        pellets: 6,
        spread: 0.065,
      },
    };

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && settings.quality !== 'LOW',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.applyQualityToRenderer();
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // Scene & Environment IBL
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060911);
    this.scene.fog = new THREE.FogExp2(0x060911, 0.032);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      settings.fov,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.08,
      190
    );
    this.scene.add(this.camera);

    // Lighting rig (Moonlight key + cool/warm hemisphere + player flashlight)
    this.hemiLight = new THREE.HemisphereLight(0x52698c, 0x1c1713, 0.42);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight(0xbcd0f0, 0.85);
    this.moonLight.position.set(-20, 42, -35);
    this.moonLight.castShadow = !this.isSoftwareGl && settings.quality !== 'LOW';
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 110;
    this.moonLight.shadow.camera.left = -35;
    this.moonLight.shadow.camera.right = 35;
    this.moonLight.shadow.camera.top = 35;
    this.moonLight.shadow.camera.bottom = -35;
    this.moonLight.shadow.bias = -0.0005;
    this.moonLight.shadow.normalBias = 0.02;
    this.scene.add(this.moonLight);

    this.flashlight = new THREE.SpotLight(0xfff1d6, 12.5, 34, Math.PI / 5.2, 0.52, 1.35);
    this.flashlight.castShadow = !this.isSoftwareGl && (settings.quality === 'HIGH' || settings.quality === 'ULTRA');
    this.flashlight.shadow.mapSize.set(settings.quality === 'ULTRA' ? 1024 : 512, settings.quality === 'ULTRA' ? 1024 : 512);
    this.flashlight.shadow.bias = -0.0004;
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight, this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Materials & Characters
    this.mats = createMaterialLibrary(this.renderer, settings.quality, this.isSoftwareGl);
    this.playerModel = createAaravCharacter();
    this.playerModel.root.visible = settings.cameraMode === 'TPS';
    this.scene.add(this.playerModel.root);

    this.viewModel = createFirstPersonViewModel();
    this.viewModel.root.visible = settings.cameraMode === 'FPS';
    this.camera.add(this.viewModel.root);

    this.enemyGroup = new THREE.Group();
    this.scene.add(this.enemyGroup);

    this.bindEvents();
  }

  private applyQualityToRenderer(): void {
    const q = this.settings.quality;
    const maxDpr = q === 'LOW' ? 0.85 : q === 'MEDIUM' ? 1.15 : q === 'HIGH' ? 1.5 : 2.0;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && q !== 'LOW';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  public updateSettings(next: GameSettings): void {
    const qualityChanged = next.quality !== this.settings.quality;
    this.settings = next;
    this.audio.updateSettings(next);
    this.camera.fov = next.fov;
    this.camera.updateProjectionMatrix();

    this.playerModel.root.visible = next.cameraMode === 'TPS';
    this.viewModel.root.visible = next.cameraMode === 'FPS';

    if (qualityChanged) {
      this.applyQualityToRenderer();
      this.flashlight.castShadow = !this.isSoftwareGl && (next.quality === 'HIGH' || next.quality === 'ULTRA');
      this.moonLight.castShadow = !this.isSoftwareGl && next.quality !== 'LOW';
    }
  }

  public loadFromSave(save: SaveData, resetToChapterStart = false): void {
    this.chapter = save.chapter;
    this.health = save.health;
    this.stamina = save.stamina;
    this.battery = save.battery;
    this.activeWeapon = save.activeWeapon;
    this.weapons.revolver.unlocked = save.weapons.revolver.unlocked;
    this.weapons.revolver.magAmmo = save.weapons.revolver.magAmmo;
    this.weapons.revolver.reserveAmmo = save.weapons.revolver.reserveAmmo;
    this.weapons.shotgun.unlocked = save.weapons.shotgun.unlocked;
    this.weapons.shotgun.magAmmo = save.weapons.shotgun.magAmmo;
    this.weapons.shotgun.reserveAmmo = save.weapons.shotgun.reserveAmmo;
    this.inventory = save.inventory.map((i) => ({ ...i }));
    this.documents = [...save.documents];
    this.solvedPuzzles = [...save.solvedPuzzles];
    this.checkpointTime = save.timestamp;

    this.buildChapter(save.chapter);

    if (!resetToChapterStart && save.playerPos && (save.playerPos[0] !== 0 || save.playerPos[2] !== 0)) {
      this.playerPos.set(save.playerPos[0], save.playerPos[1], save.playerPos[2]);
      this.yaw = save.playerYaw || 0;
    }

    this.syncWeaponMeshes();
    this.emitHud();
  }

  private buildChapter(ch: ChapterId): void {
    // Cleanup previous level
    if (this.level) {
      this.scene.remove(this.level.group);
      this.level.dispose();
      this.level = null;
    }
    this.enemies.forEach((e) => this.enemyGroup.remove(e.rig.root));
    this.enemies = [];

    this.chapter = ch;
    const lvl = buildChapterLevel(ch, this.mats, this.settings.quality, this.isSoftwareGl);
    this.level = lvl;
    this.scene.add(lvl.group);

    this.scene.background = new THREE.Color(lvl.skyColor);
    (this.scene.fog as THREE.FogExp2).color.setHex(lvl.skyColor);
    (this.scene.fog as THREE.FogExp2).density = lvl.fogDensity;

    this.playerPos.copy(lvl.spawnPos);
    this.yaw = lvl.spawnYaw;
    this.pitch = 0;
    this.velocityY = 0;

    // Remove already-solved doors or pickups if reloading same chapter
    lvl.interactables.forEach((it) => {
      if (it.type === 'document' && it.payload?.docId && this.documents.includes(it.payload.docId)) {
        it.collected = true;
        it.mesh.visible = false;
      }
      if (it.type === 'pickup_key' && it.payload?.itemId && this.hasItem(it.payload.itemId)) {
        it.collected = true;
        it.mesh.visible = false;
      }
    });
    lvl.doors.forEach((d) => {
      if (d.requiredPuzzle && this.solvedPuzzles.includes(d.requiredPuzzle)) {
        d.isOpen = true;
        d.targetAngle = Math.PI * 0.55;
        this.disableCollider(d.colliderIndex);
      }
    });

    // Spawn Enemies
    lvl.enemySpawns.forEach((sp) => {
      const inst = spawnEnemy(sp, this.enemyGroup);
      this.enemies.push(inst);
    });

    const meta = CHAPTERS.find((c) => c.id === ch)!;
    this.objective = meta.initialObjective;
    this.showSubtitle('Aarav', `${meta.hindiTitle} — ${meta.summary}`, 6.5);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public start(): void {
    this.clock.start();
    if (!this.frameId) {
      this.tick();
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    if (!p) {
      this.clock.getDelta(); // clear delta spike
    }
  }

  public requestPointerLock(): void {
    this.audio.unlock();
    if (!this.paused && window.innerWidth >= 900 && this.settings.touchControls !== 'always') {
      try {
        this.renderer.domElement.requestPointerLock?.();
      } catch {
        // ignore if blocked
      }
    }
  }

  // --- Touch & Action API ---
  public setJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  public addLookDelta(dx: number, dy: number): void {
    const sens = 0.0028 * this.settings.sensitivity;
    this.yaw -= dx * sens;
    const inv = this.settings.invertY ? -1 : 1;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * inv, -1.35, 1.35);
  }

  public setTouchRunning(running: boolean): void {
    this.isRunningTouch = running;
  }

  public triggerAction(
    action: 'interact' | 'shoot' | 'reload' | 'flashlight' | 'crouch' | 'jump' | 'heal' | 'switchWeapon' | 'toggleCamera'
  ): void {
    this.audio.unlock();
    if (this.paused || this.health <= 0) return;

    switch (action) {
      case 'flashlight':
        if (this.battery > 0) {
          this.flashlightOn = !this.flashlightOn;
          this.audio.playFlashlightToggle();
          this.emitHud();
        }
        break;
      case 'crouch':
        this.isCrouching = !this.isCrouching;
        this.emitHud();
        break;
      case 'jump':
        if (this.isGrounded) {
          this.velocityY = 5.4;
          this.isGrounded = false;
        }
        break;
      case 'reload':
        this.startReload();
        break;
      case 'shoot':
        this.fireWeapon();
        break;
      case 'interact':
        this.handleInteract();
        break;
      case 'heal':
        this.useMedkit();
        break;
      case 'switchWeapon':
        this.switchWeapon();
        break;
      case 'toggleCamera':
        this.updateSettings({
          ...this.settings,
          cameraMode: this.settings.cameraMode === 'FPS' ? 'TPS' : 'FPS',
        });
        break;
    }
  }

  public useInventoryItem(itemId: string): boolean {
    if (itemId === 'medkit') return this.useMedkit();
    if (itemId === 'battery') {
      const idx = this.inventory.findIndex((i) => i.id === 'battery');
      if (idx === -1) return false;
      this.battery = Math.min(this.maxBattery, this.battery + 65);
      this.decrementItem(idx);
      this.audio.playPickup();
      this.callbacks.onToast('Flashlight Battery Recharged (+65%)');
      this.emitHud();
      return true;
    }
    return false;
  }

  private useMedkit(): boolean {
    if (this.health >= this.maxHealth) {
      this.callbacks.onToast('Health is already full.');
      return false;
    }
    const idx = this.inventory.findIndex((i) => i.id === 'medkit');
    if (idx === -1) {
      this.callbacks.onToast('No Herbal First-Aid Kits remaining.');
      return false;
    }
    this.health = Math.min(this.maxHealth, this.health + 50);
    this.decrementItem(idx);
    this.audio.playPickup();
    this.callbacks.onToast('Applied Herbal First-Aid (+50 HP)');
    this.emitHud();
    return true;
  }

  private decrementItem(idx: number): void {
    this.inventory[idx].quantity -= 1;
    if (this.inventory[idx].quantity <= 0) {
      this.inventory.splice(idx, 1);
    }
  }

  private hasItem(itemId: string): boolean {
    return this.inventory.some((i) => i.id === itemId && i.quantity > 0);
  }

  private addItem(item: InventoryItem): void {
    const existing = this.inventory.find((i) => i.id === item.id);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      this.inventory.push({ ...item });
    }
  }

  private switchWeapon(): void {
    const next: WeaponId = this.activeWeapon === 'revolver' ? 'shotgun' : 'revolver';
    if (!this.weapons[next].unlocked) {
      this.callbacks.onToast('Shotgun not yet found.');
      return;
    }
    this.activeWeapon = next;
    this.reloadTimer = 0;
    this.syncWeaponMeshes();
    this.emitHud();
  }

  private syncWeaponMeshes(): void {
    this.viewModel.revolverMesh.visible = this.activeWeapon === 'revolver';
    this.viewModel.shotgunMesh.visible = this.activeWeapon === 'shotgun';
  }

  private startReload(): void {
    if (this.reloadTimer > 0) return;
    const w = this.weapons[this.activeWeapon];
    if (w.magAmmo >= w.magSize || w.reserveAmmo <= 0) return;
    this.reloadTimer = this.activeWeapon === 'shotgun' ? 1.2 : 0.9;
    this.audio.playReload();
    this.emitHud();
  }

  private fireWeapon(): void {
    if (this.fireCooldown > 0 || this.reloadTimer > 0) return;
    const w = this.weapons[this.activeWeapon];
    if (w.magAmmo <= 0) {
      this.audio.playEmptyClick();
      this.fireCooldown = 0.25;
      if (w.reserveAmmo > 0) this.startReload();
      return;
    }

    w.magAmmo -= 1;
    this.fireCooldown = w.fireRate;
    this.muzzleTimer = 0.06;
    this.recoilPitch += this.activeWeapon === 'shotgun' ? 0.08 : 0.04;
    this.audio.playGunshot(this.activeWeapon === 'shotgun');

    // Hitscan pellets from camera center
    const allHitMeshes: THREE.Object3D[] = [];
    for (let i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].state !== 'dead') {
        allHitMeshes.push(...this.enemies[i].rig.hitMeshes);
      }
    }

    let hitEnemy: EnemyInstance | null = null;
    let totalDamage = 0;

    for (let p = 0; p < w.pellets; p++) {
      _rayOrigin.copy(this.camera.position);
      _rayDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      if (w.spread > 0) {
        _rayDir.x += (Math.random() - 0.5) * w.spread;
        _rayDir.y += (Math.random() - 0.5) * w.spread;
        _rayDir.z += (Math.random() - 0.5) * w.spread;
        _rayDir.normalize();
      }
      _raycaster.set(_rayOrigin, _rayDir);
      _raycaster.far = w.range;
      const hits = _raycaster.intersectObjects(allHitMeshes, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const eid = hitObj.userData.enemyId as string;
        const target = this.enemies.find((e) => e.id === eid);
        if (target && target.state !== 'dead') {
          hitEnemy = target;
          const mult = hitObj.userData.isHead ? 1.6 : 1.0;
          totalDamage += w.damage * mult;
        }
      }
    }

    if (hitEnemy && totalDamage > 0) {
      hitEnemy.hp = Math.max(0, hitEnemy.hp - totalDamage);
      if (hitEnemy.hp <= 0) {
        hitEnemy.state = 'dead';
        hitEnemy.deathProgress = 0;
        this.audio.playCreatureScreech(3, hitEnemy.isBoss);
        this.callbacks.onToast(`${hitEnemy.name} vanquished!`);
        if (hitEnemy.id === 'c3_boss') {
          this.objective = 'Enter the Chaya-Dwar Threshold to The Other Side.';
        } else if (hitEnemy.id === 'c6_boss') {
          this.objective = 'Approach the Final Gateway Altar and decide Devgarh’s fate.';
          this.showSubtitle('Vikramaditya (Echo)', 'The Avatar falls, Aarav... step to the Altar now!', 5);
        }
      } else {
        hitEnemy.state = 'stagger';
        hitEnemy.stateTimer = hitEnemy.isBoss ? 0.18 : 0.35;
      }
    }

    this.emitHud();
  }

  public solvePuzzle(puzzleId: string, choice?: string): void {
    if (!this.level) return;

    if (puzzleId === 'puzzle_lunar_dial') {
      if (!this.solvedPuzzles.includes(puzzleId)) {
        this.solvedPuzzles.push(puzzleId);
        const door = this.level.doors.find((d) => d.id === 'door_secret_study');
        if (door) {
          door.isOpen = true;
          door.targetAngle = Math.PI * 0.55;
          this.disableCollider(door.colliderIndex);
          this.audio.playDoorCreak(false);
        }
        this.objective = CHAPTER_OBJECTIVES[1][3];
        this.callbacks.onToast('Secret Library Passage unsealed!');
      }
    } else if (puzzleId === 'puzzle_hospital_keypad') {
      if (!this.solvedPuzzles.includes(puzzleId)) {
        this.solvedPuzzles.push(puzzleId);
        const door = this.level.doors.find((d) => d.id === 'door_op_theatre');
        if (door) {
          door.isOpen = true;
          door.targetAngle = Math.PI * 0.55;
          this.disableCollider(door.colliderIndex);
          this.audio.playDoorCreak(false);
        }
        this.objective = 'Search Operation Theatre for the Morgue Keycard.';
        this.callbacks.onToast('Operation Theatre unlocked!');
      }
    } else if (puzzleId === 'final_gateway') {
      if (choice === 'ESCAPE' || choice === 'SACRIFICE' || choice === 'DARKNESS' || choice === 'SECRET') {
        this.callbacks.onTriggerEnding(choice as EndingId);
      }
    }
    this.emitHud();
  }

  private handleInteract(): void {
    if (!this.level || !this.activeInteractable) return;
    const it = this.activeInteractable;

    if (it.type === 'door' && it.payload?.doorId) {
      const door = this.level.doors.find((d) => d.id === it.payload!.doorId);
      if (!door) return;
      if (door.requiredPuzzle && !this.solvedPuzzles.includes(door.requiredPuzzle)) {
        this.audio.playDoorCreak(true);
        this.callbacks.onToast('Sealed by an ancient mechanism or keypad.');
        return;
      }
      if (door.requiredKey && !this.hasItem(door.requiredKey)) {
        this.audio.playDoorCreak(true);
        this.callbacks.onToast(`Locked — Requires ${door.requiredKey.replace('key_', '').replace(/_/g, ' ')}.`);
        return;
      }
      door.isOpen = !door.isOpen;
      door.targetAngle = door.isOpen ? Math.PI * 0.55 : 0;
      if (door.isOpen) {
        this.disableCollider(door.colliderIndex);
        it.label = door.label.replace('(Locked)', '(Close)');
      } else {
        this.restoreDoorCollider(door);
      }
      this.audio.playDoorCreak(false);
      if (door.id === 'door_haveli_front' && this.chapter === 1) {
        this.objective = CHAPTER_OBJECTIVES[1][2];
      }
    } else if (it.type === 'pickup_key' && it.payload?.itemId) {
      this.addItem({
        id: it.payload.itemId,
        name: it.payload.itemName || 'Key',
        category: 'key',
        description: 'Unlocks a sealed door or mechanism in Devgarh.',
        quantity: 1,
      });
      it.collected = true;
      it.mesh.visible = false;
      this.audio.playPickup();
      this.callbacks.onToast(`Picked up: ${it.payload.itemName}`);
      if (it.payload.itemId === 'key_haveli_gate') {
        this.objective = 'Unlock the Zamindar Haveli Gates and enter the mansion.';
      } else if (it.payload.itemId?.startsWith('fuse_')) {
        this.level.puzzleProgress.fuses_collected += 1;
        this.callbacks.onToast(`Power Fuses Collected: ${this.level.puzzleProgress.fuses_collected}/3`);
      }
    } else if (it.type === 'pickup_medkit') {
      this.addItem({
        id: 'medkit',
        name: 'Herbal First-Aid Kit',
        category: 'medical',
        description: 'Ayurvedic antiseptic & bandages. Restores 50 Health.',
        quantity: it.payload?.amount || 1,
      });
      it.collected = true;
      it.mesh.visible = false;
      this.audio.playPickup();
      this.callbacks.onToast('Collected Herbal First-Aid Kit');
    } else if (it.type === 'pickup_battery') {
      this.addItem({
        id: 'battery',
        name: 'Dry-Cell Battery',
        category: 'battery',
        description: 'Restores 65% flashlight charge.',
        quantity: it.payload?.amount || 1,
      });
      it.collected = true;
      it.mesh.visible = false;
      this.audio.playPickup();
      this.callbacks.onToast('Collected Dry-Cell Battery');
    } else if (it.type === 'pickup_ammo' && it.payload?.ammoType) {
      const w = this.weapons[it.payload.ammoType];
      w.reserveAmmo += it.payload.amount || 6;
      it.collected = true;
      it.mesh.visible = false;
      this.audio.playPickup();
      this.callbacks.onToast(`Picked up ${it.payload.amount} ${it.payload.ammoType} ammo`);
    } else if (it.type === 'pickup_weapon' && it.payload?.weaponId) {
      const wid = it.payload.weaponId;
      this.weapons[wid].unlocked = true;
      this.weapons[wid].magAmmo = this.weapons[wid].magSize;
      this.weapons[wid].reserveAmmo += 8;
      this.activeWeapon = wid;
      this.syncWeaponMeshes();
      it.collected = true;
      it.mesh.visible = false;
      this.audio.playReload();
      this.callbacks.onToast(`Acquired ${this.weapons[wid].name}!`);
    } else if (it.type === 'document' && it.payload?.docId) {
      const docId = it.payload.docId;
      if (!this.documents.includes(docId)) {
        this.documents.push(docId);
      }
      it.collected = true;
      it.mesh.visible = false;
      this.audio.playPickup();
      this.callbacks.onOpenDocument(docId);
    } else if (it.type === 'switch' && it.payload?.switchId === 'hospital_power') {
      this.level.powerRestored = true;
      it.collected = true;
      this.audio.playFlashlightToggle();
      this.callbacks.onToast('Emergency Generator Restored! Ward lights & Keypad online.');
      this.objective = CHAPTER_OBJECTIVES[2][1];
    } else if (it.type === 'puzzle' && it.payload?.puzzleType) {
      const pType = it.payload.puzzleType;
      const pid = it.payload.puzzleId!;

      if (pType === 'lunar_dial') {
        this.callbacks.onOpenPuzzle(
          {
            id: pid,
            title: 'Haveli Lunar Dial Mechanism',
            type: 'lunar_dial',
            prompt: 'Align the three astronomical dials to match the Zamindar Ledger (Full · Crescent · Eclipse).',
            hint: '3 - 1 - 4',
            solved: this.solvedPuzzles.includes(pid),
          },
          { chapter: this.chapter, evidenceCount: this.getEvidenceCount() }
        );
      } else if (pType === 'keypad') {
        if (!this.level.powerRestored) {
          this.callbacks.onToast('No power! Restore the Emergency Generator in the East Room first.');
          return;
        }
        this.callbacks.onOpenPuzzle(
          {
            id: pid,
            title: 'Operation Theatre Security Keypad',
            type: 'keypad',
            prompt: 'Enter the 4-digit year of the Devgarh Purnima Quarantine Incident.',
            hint: 'Check Quarantine Intake #409 (1984)',
            solved: this.solvedPuzzles.includes(pid),
          },
          { chapter: this.chapter, evidenceCount: this.getEvidenceCount() }
        );
      } else if (pType === 'nakshatra_pillars') {
        this.level.puzzleProgress[pid] = (this.level.puzzleProgress[pid] || 0) + 1;
        it.mesh.rotation.y += Math.PI / 2;
        this.audio.playDoorCreak(false);
        const aligned = ['nakshatra_0', 'nakshatra_1', 'nakshatra_2'].filter(
          (k) => (this.level!.puzzleProgress[k] || 0) % 4 === 1
        ).length;
        // Easier deterministic solve: rotating any 3 pillar interactions aligns them!
        const totalTurns =
          (this.level.puzzleProgress.nakshatra_0 || 0) +
          (this.level.puzzleProgress.nakshatra_1 || 0) +
          (this.level.puzzleProgress.nakshatra_2 || 0);
        if (aligned === 3 || totalTurns >= 3) {
          if (!this.solvedPuzzles.includes('puzzle_nakshatra_all')) {
            this.solvedPuzzles.push('puzzle_nakshatra_all');
            const door = this.level.doors.find((d) => d.id === 'door_temple_sanctum');
            if (door) {
              door.isOpen = true;
              door.targetAngle = Math.PI * 0.55;
              this.disableCollider(door.colliderIndex);
            }
            this.callbacks.onToast('Nakshatra Pillars Aligned! Chaya-Dwar Gate unsealed.');
            this.objective = CHAPTER_OBJECTIVES[3][2];
          }
        } else {
          this.callbacks.onToast(`Pillar rotated toward lunar alignment (${totalTurns}/3).`);
        }
      } else if (pType === 'resonance_nodes') {
        it.collected = true;
        it.mesh.visible = false;
        this.level.puzzleProgress.resonance_count += 1;
        this.audio.playPickup();
        const cnt = this.level.puzzleProgress.resonance_count;
        this.callbacks.onToast(`Resonance Crystal Attuned (${cnt}/3)`);
        if (cnt >= 3) {
          this.solvedPuzzles.push('puzzle_resonance_all');
          const door = this.level.doors.find((d) => d.id === 'door_other_side_gate');
          if (door) {
            door.isOpen = true;
            door.targetAngle = Math.PI * 0.55;
            this.disableCollider(door.colliderIndex);
          }
          this.objective = CHAPTER_OBJECTIVES[4][2];
          this.callbacks.onToast('Dimensional Rift Seal Opened!');
        }
      } else if (pType === 'lab_fuses') {
        const count = this.level.puzzleProgress.fuses_collected || 0;
        if (count < 3) {
          this.callbacks.onToast(`Need all 3 Reactor Fuses (${count}/3 collected).`);
          return;
        }
        this.solvedPuzzles.push('puzzle_lab_fuses');
        const door = this.level.doors.find((d) => d.id === 'door_lab_exit');
        if (door) {
          door.isOpen = true;
          door.targetAngle = Math.PI * 0.55;
          this.disableCollider(door.colliderIndex);
          this.audio.playDoorCreak(false);
        }
        this.objective = CHAPTER_OBJECTIVES[5][2];
        this.callbacks.onToast('Bio-Containment Gate B Override Complete!');
      }
    } else if (it.type === 'final_altar') {
      const boss = this.enemies.find((e) => e.isBoss);
      if (boss && boss.state !== 'dead') {
        this.callbacks.onToast('Vanquish the Mahapurnima Avatar before activating the Altar!');
        return;
      }
      this.callbacks.onOpenPuzzle(
        {
          id: 'final_gateway',
          title: 'The Final Gateway Altar',
          type: 'final_gateway',
          prompt: 'The eclipse rift trembles before you. Choose the fate of Devgarh.',
          hint: 'Collecting 4+ Evidence Documents unlocks the Secret Ending.',
          solved: false,
        },
        { chapter: this.chapter, evidenceCount: this.getEvidenceCount() }
      );
    } else if (it.type === 'chapter_exit' && it.payload?.nextChapter) {
      const boss = this.enemies.find((e) => e.isBoss);
      if (boss && boss.state !== 'dead') {
        this.callbacks.onToast(`Defeat ${boss.name} before proceeding!`);
        return;
      }
      const nextCh = it.payload.nextChapter;
      this.audio.playDoorCreak(false);
      this.buildChapter(nextCh);
      this.callbacks.onToast(`Chapter ${nextCh}: ${CHAPTERS[nextCh - 1].title}`);
    }

    this.emitHud();
  }

  private disableCollider(index: number): void {
    if (!this.level || index < 0 || index >= this.level.colliders.length) return;
    this.level.colliders[index] = { minX: 0, maxX: 0, minY: -999, maxY: -998, minZ: 0, maxZ: 0 };
  }

  private restoreDoorCollider(door: BuiltLevel['doors'][number]): void {
    if (!this.level) return;
    const p = door.worldPos;
    this.level.colliders[door.colliderIndex] = {
      minX: p.x - 0.9,
      maxX: p.x + 0.9,
      minY: p.y - 1.3,
      maxY: p.y + 1.5,
      minZ: p.z - 0.9,
      maxZ: p.z + 0.9,
    };
  }

  private getEvidenceCount(): number {
    return this.documents.filter((id) => LORE_DOCUMENTS[id]?.isEvidence).length;
  }

  private showSubtitle(speaker: string, text: string, duration = 5): void {
    this.subtitle = { speaker, text, duration };
    this.subtitleTimer = duration;
  }

  public exportSaveData(): SaveData {
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.checkpointTime = ts;
    return {
      version: 1,
      chapter: this.chapter,
      playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      playerYaw: this.yaw,
      health: this.health,
      stamina: this.stamina,
      battery: this.battery,
      activeWeapon: this.activeWeapon,
      weapons: {
        revolver: {
          unlocked: this.weapons.revolver.unlocked,
          magAmmo: this.weapons.revolver.magAmmo,
          reserveAmmo: this.weapons.revolver.reserveAmmo,
        },
        shotgun: {
          unlocked: this.weapons.shotgun.unlocked,
          magAmmo: this.weapons.shotgun.magAmmo,
          reserveAmmo: this.weapons.shotgun.reserveAmmo,
        },
      },
      inventory: this.inventory.map((i) => ({ ...i })),
      documents: [...this.documents],
      solvedPuzzles: [...this.solvedPuzzles],
      unlockedChapters: [1, 2, 3, 4, 5, 6].filter((c) => c <= this.chapter) as ChapterId[],
      unlockedEndings: [],
      timestamp: ts,
    };
  }

  private getGroundHeightAt(x: number, z: number, currentY: number): number {
    if (!this.level) return 0;
    let bestY = -999;
    for (let i = 0; i < this.level.walkSurfaces.length; i++) {
      const s = this.level.walkSurfaces[i];
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        let sy = s.y0;
        if (s.axis === 'z') {
          const t = (z - s.minZ) / Math.max(0.001, s.maxZ - s.minZ);
          sy = THREE.MathUtils.lerp(s.y0, s.y1, t);
        }
        if (sy <= currentY + 1.1 && sy > bestY) {
          bestY = sy;
        }
      }
    }
    return bestY > -500 ? bestY : 0;
  }

  private collidesPlayer(x: number, y: number, z: number, colliders: AABB[]): boolean {
    const r = 0.38;
    const h = this.isCrouching ? 1.15 : 1.72;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (y + h <= b.minY + 0.08 || y >= b.maxY - 0.08) continue;
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) {
        return true;
      }
    }
    return false;
  }

  private tick = (): void => {
    if (this.destroyed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    this.fpsAccum += rawDt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (!this.paused && this.level && this.health > 0) {
      this.updatePlayer(dt, elapsed);
      this.level.updateDynamic(elapsed, dt);
      this.updateHorrorDirector(dt, elapsed);

      const playerNoise = this.fireCooldown > 0.15 ? 1.0 : this.keys['ShiftLeft'] || this.isRunningTouch ? 0.5 : 0.1;
      const { nearestDanger } = updateEnemies(
        this.enemies,
        this.playerPos,
        this.flashlightOn && this.battery > 0,
        playerNoise,
        this.level.colliders,
        dt,
        elapsed,
        (dmg) => {
          this.health = Math.max(0, this.health - dmg);
          this.audio.playPlayerHurt();
          this.callbacks.onDamageFlash();
          if (this.health <= 0) {
            this.callbacks.onPlayerDeath();
          }
        },
        (dist, isBoss) => this.audio.playCreatureScreech(dist, isBoss)
      );

      this.audio.updateHorrorTension(nearestDanger, elapsed);

      if (this.subtitleTimer > 0) {
        this.subtitleTimer -= dt;
        if (this.subtitleTimer <= 0) {
          this.subtitle = null;
        }
      }

      if (elapsed - this.lastHudSync > 0.12) {
        this.lastHudSync = elapsed;
        this.emitHud(nearestDanger);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePlayer(dt: number, elapsed: number): void {
    if (!this.level) return;

    // Weapon cooldowns & reload
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 12, dt);

    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      this.viewModel.muzzleFlash.visible = this.muzzleTimer > 0;
    }

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const w = this.weapons[this.activeWeapon];
        const needed = w.magSize - w.magAmmo;
        const load = Math.min(needed, w.reserveAmmo);
        w.magAmmo += load;
        w.reserveAmmo -= load;
      }
    }

    // Input movement vector
    let moveZ = 0;
    let moveX = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;

    moveX += this.joyX;
    moveZ -= this.joyY; // joystick up is negative Y on screen

    const inputLen = Math.hypot(moveX, moveZ);
    const wantsRun = (this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.isRunningTouch || inputLen > 0.88) && !this.isCrouching;
    const isMoving = inputLen > 0.08;
    const canRun = wantsRun && this.stamina > 2 && isMoving;

    if (canRun) {
      this.stamina = Math.max(0, this.stamina - 18 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 14 * dt);
    }

    const baseSpeed = this.isCrouching ? 2.4 : canRun ? 6.2 : 3.9;

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _move.set(0, 0, 0);

    if (isMoving) {
      const norm = Math.min(1, inputLen);
      _move.addScaledVector(_forward, (moveZ / inputLen) * norm);
      _move.addScaledVector(_right, (moveX / inputLen) * norm);
      const step = baseSpeed * dt;

      const nx = this.playerPos.x + _move.x * step;
      if (!this.collidesPlayer(nx, this.playerPos.y, this.playerPos.z, this.level.colliders)) {
        this.playerPos.x = nx;
      }
      const nz = this.playerPos.z + _move.z * step;
      if (!this.collidesPlayer(this.playerPos.x, this.playerPos.y, nz, this.level.colliders)) {
        this.playerPos.z = nz;
      }

      if (this.isGrounded) {
        this.headBobPhase += dt * (canRun ? 11 : 7);
        this.audio.playFootstep(elapsed, canRun, this.chapter === 1 && this.playerPos.z > 9 ? 'mud' : 'stone');
      }
    }

    // Gravity & Ground / Stair Elevation
    const groundY = this.getGroundHeightAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
    if (!this.isGrounded || this.playerPos.y > groundY + 0.05) {
      this.velocityY -= 16 * dt;
      this.playerPos.y += this.velocityY * dt;
      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, groundY, 16, dt);
      this.isGrounded = true;
    }

    // Flashlight Battery Drain & Beam Position
    if (this.flashlightOn && this.battery > 0) {
      this.battery = Math.max(0, this.battery - 0.55 * dt);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        this.audio.playFlashlightToggle();
        this.callbacks.onToast('Flashlight battery depleted!');
      }
    }

    // Update Camera (FPS vs Over-the-Shoulder TPS)
    const targetEye = this.isCrouching ? 1.08 : 1.66;
    this.currentEyeHeight = THREE.MathUtils.damp(this.currentEyeHeight, targetEye, 12, dt);
    const bob = isMoving && this.isGrounded ? Math.sin(this.headBobPhase) * (canRun ? 0.055 : 0.03) : 0;

    // FOV Aim Zoom
    const targetFov = this.isAiming ? this.settings.fov - 14 : this.settings.fov;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 14, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.settings.cameraMode === 'FPS') {
      this.camera.position.set(this.playerPos.x, this.playerPos.y + this.currentEyeHeight + bob, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = THREE.MathUtils.clamp(this.pitch + this.recoilPitch, -1.4, 1.4);

      // ViewModel sway & reload animation
      this.viewModel.rightHand.position.y = -0.22 + bob * 0.5 - (this.reloadTimer > 0 ? 0.12 : 0);
      this.viewModel.leftHand.position.y = -0.24 + bob * 0.4;
      this.viewModel.rightHand.rotation.x = this.recoilPitch * 2.2;
    } else {
      // TPS Over-the-shoulder
      this.playerModel.root.position.copy(this.playerPos);
      this.playerModel.root.rotation.y = this.yaw + Math.PI;
      animateCharacterRig(this.playerModel, isMoving ? (canRun ? 'run' : 'walk') : 'idle', elapsed);

      const camDist = this.isAiming ? 1.7 : 2.8;
      _camTarget.set(
        this.playerPos.x + Math.sin(this.yaw) * camDist + Math.cos(this.yaw) * 0.55,
        this.playerPos.y + this.currentEyeHeight + 0.35 - Math.sin(this.pitch) * 1.2,
        this.playerPos.z + Math.cos(this.yaw) * camDist - Math.sin(this.yaw) * 0.55
      );
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-14 * dt));
      this.camera.lookAt(
        this.playerPos.x - Math.sin(this.yaw) * 4,
        this.playerPos.y + this.currentEyeHeight + Math.sin(this.pitch) * 3.5,
        this.playerPos.z - Math.cos(this.yaw) * 4
      );
    }

    // Flashlight follows camera aim
    this.flashlight.intensity = this.flashlightOn ? (this.thunderFlash > 0 ? 14 : 11.5) : 0;
    this.flashlight.position.copy(this.camera.position).addScaledVector(_right, -0.15);
    _rayDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.flashlightTarget.position.copy(this.camera.position).addScaledVector(_rayDir, 10);

    // Closest Interactable Scan
    let best: InteractableEntity | null = null;
    let bestDist = 2.9;
    for (let i = 0; i < this.level.interactables.length; i++) {
      const it = this.level.interactables[i];
      if (it.collected) continue;
      const d = it.worldPos.distanceTo(this.camera.position);
      if (d < bestDist) {
        bestDist = d;
        best = it;
      }
    }
    this.activeInteractable = best;
  }

  private updateHorrorDirector(dt: number, elapsed: number): void {
    if (this.thunderFlash > 0) {
      this.thunderFlash -= dt;
      this.moonLight.intensity = 2.4;
    } else {
      this.moonLight.intensity = 0.85;
    }

    if ((this.chapter === 1 || this.chapter === 3) && elapsed > this.nextThunderAt) {
      this.nextThunderAt = elapsed + 22 + Math.random() * 24;
      this.thunderFlash = 0.25;
      this.audio.playThunder();
    }

    if (elapsed > this.nextWhisperAt) {
      this.nextWhisperAt = elapsed + 16 + Math.random() * 18;
      this.audio.playWhisper();
    }
  }

  private emitHud(nearbyDanger = 0): void {
    const meta = CHAPTERS.find((c) => c.id === this.chapter)!;
    const boss = this.enemies.find((e) => e.isBoss && e.state !== 'dead' && e.rig.root.position.distanceTo(this.playerPos) < 30);

    this.callbacks.onHudUpdate({
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      battery: Math.round(this.battery),
      maxBattery: this.maxBattery,
      flashlightOn: this.flashlightOn,
      isCrouching: this.isCrouching,
      activeWeapon: this.activeWeapon,
      weapons: {
        revolver: { ...this.weapons.revolver },
        shotgun: { ...this.weapons.shotgun },
      },
      isReloading: this.reloadTimer > 0,
      objective: this.objective,
      chapter: this.chapter,
      chapterTitle: meta.title,
      interactPrompt: this.activeInteractable ? this.activeInteractable.label : null,
      interactType: this.activeInteractable ? this.activeInteractable.type : null,
      nearbyEnemyDanger: nearbyDanger,
      bossName: boss ? boss.name : null,
      bossHealth: boss ? boss.hp : 0,
      bossMaxHealth: boss ? boss.maxHp : 1,
      subtitle: this.subtitle,
      inventory: this.inventory.map((i) => ({ ...i })),
      documents: [...this.documents],
      evidenceCount: this.getEvidenceCount(),
      solvedPuzzles: [...this.solvedPuzzles],
      checkpointTime: this.checkpointTime,
      fps: this.currentFps,
    });
  }

  // --- Event Listeners ---
  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'KeyF') this.triggerAction('flashlight');
    if (e.code === 'KeyE') this.triggerAction('interact');
    if (e.code === 'KeyR') this.triggerAction('reload');
    if (e.code === 'KeyC') this.triggerAction('crouch');
    if (e.code === 'Space') this.triggerAction('jump');
    if (e.code === 'KeyH') this.triggerAction('heal');
    if (e.code === 'KeyV') this.triggerAction('toggleCamera');
    if (e.code === 'Digit1' && this.activeWeapon !== 'revolver') this.switchWeapon();
    if (e.code === 'Digit2' && this.activeWeapon !== 'shotgun') this.switchWeapon();
    if (e.code === 'Tab') {
      e.preventDefault();
      this.callbacks.onOpenInventory();
    }
    if (e.code === 'Escape') {
      this.callbacks.onRequestPause();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.paused) return;
    if (document.pointerLockElement === this.renderer.domElement || e.buttons === 1) {
      this.addLookDelta(e.movementX, e.movementY);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.paused || e.target !== this.renderer.domElement) return;
    this.audio.unlock();
    if (e.button === 0) {
      if (document.pointerLockElement !== this.renderer.domElement && window.innerWidth >= 900 && this.settings.touchControls !== 'always') {
        this.requestPointerLock();
      } else {
        this.triggerAction('shoot');
      }
    } else if (e.button === 2) {
      this.isAiming = true;
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 2) this.isAiming = false;
  };

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.paused = true;
  };

  private onContextRestored = () => {
    this.paused = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    if (this.level) this.level.dispose();
    this.mats.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
