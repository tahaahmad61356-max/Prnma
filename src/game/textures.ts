import * as THREE from 'three';
import { QualityPreset } from './types';

export interface MaterialLibrary {
  plasterWall: THREE.MeshStandardMaterial;
  brickWall: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  carvedDoor: THREE.MeshStandardMaterial;
  haveliMarble: THREE.MeshStandardMaterial;
  hospitalTile: THREE.MeshStandardMaterial;
  bloodHospitalTile: THREE.MeshStandardMaterial;
  templeStone: THREE.MeshStandardMaterial;
  templeCarvedPillar: THREE.MeshStandardMaterial;
  mudGround: THREE.MeshStandardMaterial;
  cobblePath: THREE.MeshStandardMaterial;
  rustedMetal: THREE.MeshStandardMaterial;
  labConcrete: THREE.MeshStandardMaterial;
  labSteel: THREE.MeshStandardMaterial;
  voidObsidian: THREE.MeshStandardMaterial;
  crimsonRune: THREE.MeshStandardMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
  foliageBark: THREE.MeshStandardMaterial;
  foliageLeaves: THREE.MeshStandardMaterial;
  cemeterySlate: THREE.MeshStandardMaterial;
  wetTunnelBrick: THREE.MeshStandardMaterial;
  schoolTile: THREE.MeshStandardMaterial;
  schoolChalkboard: THREE.MeshStandardMaterial;
  snowGround: THREE.MeshStandardMaterial;
  castleStone: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialLibrary(
  renderer: THREE.WebGLRenderer,
  textureQuality: QualityPreset,
  isSoftwareGl: boolean
): MaterialLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const anisotropy =
    textureQuality === 'LOW'
      ? 1
      : textureQuality === 'MEDIUM'
      ? Math.min(4, maxAniso)
      : Math.min(8, maxAniso);
  const texSize = textureQuality === 'LOW' ? 128 : textureQuality === 'MEDIUM' ? 256 : 512;

  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.Texture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Colonial Cracked Plaster
  const [plasterC, plasterCtx] = makeCanvas(texSize);
  const [plasterB, plasterBCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(101);
    plasterCtx.fillStyle = '#5c554b';
    plasterCtx.fillRect(0, 0, texSize, texSize);
    plasterBCtx.fillStyle = '#808080';
    plasterBCtx.fillRect(0, 0, texSize, texSize);
    for (let i = 0; i < 420; i++) {
      const x = rand() * texSize;
      const y = rand() * texSize;
      const r = (3 + rand() * 14) * (texSize / 256);
      const v = Math.floor(60 + rand() * 45);
      plasterCtx.fillStyle = `rgba(${v},${v - 5},${v - 12},0.22)`;
      plasterCtx.beginPath();
      plasterCtx.arc(x, y, r, 0, Math.PI * 2);
      plasterCtx.fill();

      const bv = Math.floor(90 + rand() * 70);
      plasterBCtx.fillStyle = `rgba(${bv},${bv},${bv},0.25)`;
      plasterBCtx.beginPath();
      plasterBCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      plasterBCtx.fill();
    }
    for (let i = 0; i < 18; i++) {
      let cx = rand() * texSize;
      let cy = rand() * texSize;
      plasterCtx.strokeStyle = 'rgba(28, 25, 22, 0.55)';
      plasterCtx.lineWidth = 1.2 * (texSize / 256);
      plasterBCtx.strokeStyle = 'rgba(20, 20, 20, 0.8)';
      plasterBCtx.lineWidth = 1.5 * (texSize / 256);
      plasterCtx.beginPath();
      plasterBCtx.beginPath();
      plasterCtx.moveTo(cx, cy);
      plasterBCtx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (rand() - 0.5) * 28 * (texSize / 256);
        cy += (rand() - 0.5) * 28 * (texSize / 256);
        plasterCtx.lineTo(cx, cy);
        plasterBCtx.lineTo(cx, cy);
      }
      plasterCtx.stroke();
      plasterBCtx.stroke();
    }
  }
  const plasterWall = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(plasterC, true, anisotropy, 2, 2)),
      bumpMap: trackTex(finalizeTexture(plasterB, false, anisotropy, 2, 2)),
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.04,
    })
  );

  // 2. Exposed Brick / Ruin Wall
  const [brickC, brickCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(202);
    brickCtx.fillStyle = '#332924';
    brickCtx.fillRect(0, 0, texSize, texSize);
    const rows = 8;
    const cols = 4;
    const bh = texSize / rows;
    const bw = texSize / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = 48 + Math.floor(rand() * 34);
        brickCtx.fillStyle = `rgb(${shade + 22}, ${shade + 4}, ${shade - 4})`;
        brickCtx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
  }
  const brickWall = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(brickC, true, anisotropy, 2, 2)),
      roughness: 0.92,
      metalness: 0.05,
    })
  );

  // 3. Dark Aged Teakwood
  const [woodC, woodCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(303);
    woodCtx.fillStyle = '#2d1c13';
    woodCtx.fillRect(0, 0, texSize, texSize);
    const planks = 6;
    const pw = texSize / planks;
    for (let p = 0; p < planks; p++) {
      const base = 34 + Math.floor(rand() * 18);
      woodCtx.fillStyle = `rgb(${base + 14}, ${base}, ${Math.max(10, base - 10)})`;
      woodCtx.fillRect(p * pw + 1, 0, pw - 2, texSize);
      for (let g = 0; g < 18; g++) {
        woodCtx.strokeStyle = 'rgba(15, 8, 4, 0.35)';
        woodCtx.beginPath();
        const x = p * pw + rand() * pw;
        woodCtx.moveTo(x, 0);
        woodCtx.lineTo(x + (rand() - 0.5) * 4, texSize);
        woodCtx.stroke();
      }
    }
  }
  const darkWood = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(woodC, true, anisotropy, 2, 2)),
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  // 4. Carved Haveli Door
  const [doorC, doorCtx] = makeCanvas(texSize);
  {
    doorCtx.fillStyle = '#361f14';
    doorCtx.fillRect(0, 0, texSize, texSize);
    doorCtx.strokeStyle = '#1b0e08';
    doorCtx.lineWidth = Math.max(3, texSize * 0.02);
    const pad = texSize * 0.12;
    doorCtx.strokeRect(pad, pad, texSize - pad * 2, texSize * 0.36);
    doorCtx.strokeRect(pad, texSize * 0.54, texSize - pad * 2, texSize * 0.34);
    doorCtx.fillStyle = '#a17a34';
    for (let y = pad; y <= texSize - pad; y += texSize * 0.16) {
      doorCtx.beginPath();
      doorCtx.arc(pad * 0.5, y, 2.5 * (texSize / 256), 0, Math.PI * 2);
      doorCtx.fill();
      doorCtx.beginPath();
      doorCtx.arc(texSize - pad * 0.5, y, 2.5 * (texSize / 256), 0, Math.PI * 2);
      doorCtx.fill();
    }
  }
  const carvedDoor = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(doorC, true, anisotropy, 1, 1)),
      roughness: 0.55,
      metalness: 0.18,
    })
  );

  // 5. Checkered Haveli Marble
  const [marbleC, marbleCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(505);
    const half = texSize / 2;
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        const dark = (x + y) % 2 === 0;
        marbleCtx.fillStyle = dark ? '#202226' : '#7f7a70';
        marbleCtx.fillRect(x * half, y * half, half, half);
      }
    }
    for (let i = 0; i < 65; i++) {
      marbleCtx.strokeStyle = 'rgba(200, 192, 178, 0.15)';
      marbleCtx.beginPath();
      const sx = rand() * texSize;
      const sy = rand() * texSize;
      marbleCtx.moveTo(sx, sy);
      marbleCtx.lineTo(sx + (rand() - 0.5) * 60 * (texSize / 256), sy + (rand() - 0.5) * 60 * (texSize / 256));
      marbleCtx.stroke();
    }
    for (let i = 0; i < 80; i++) {
      marbleCtx.fillStyle = 'rgba(18, 16, 14, 0.18)';
      marbleCtx.beginPath();
      marbleCtx.arc(rand() * texSize, rand() * texSize, (4 + rand() * 16) * (texSize / 256), 0, Math.PI * 2);
      marbleCtx.fill();
    }
  }
  const haveliMarble = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(marbleC, true, anisotropy, 4, 4)),
      roughness: 0.36,
      metalness: 0.08,
    })
  );

  // 6. Hospital & Blood Tiles
  const [tileC, tileCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(606);
    tileCtx.fillStyle = '#4f5a57';
    tileCtx.fillRect(0, 0, texSize, texSize);
    const step = texSize / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const g = 70 + Math.floor(rand() * 20);
        tileCtx.fillStyle = `rgb(${g - 4}, ${g + 4}, ${g})`;
        tileCtx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
      }
    }
  }
  const hospitalTile = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(tileC, true, anisotropy, 4, 4)),
      roughness: 0.44,
      metalness: 0.06,
    })
  );

  const [bTileC, bTileCtx] = makeCanvas(texSize);
  {
    bTileCtx.drawImage(tileC, 0, 0);
    const rand = seededRand(609);
    for (let i = 0; i < 16; i++) {
      bTileCtx.fillStyle = `rgba(${85 + Math.floor(rand() * 40)}, 8, 10, ${0.4 + rand() * 0.4})`;
      bTileCtx.beginPath();
      bTileCtx.arc(
        texSize * 0.25 + rand() * texSize * 0.5,
        texSize * 0.25 + rand() * texSize * 0.5,
        (4 + rand() * 22) * (texSize / 256),
        0,
        Math.PI * 2
      );
      bTileCtx.fill();
    }
  }
  const bloodHospitalTile = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(bTileC, true, anisotropy, 2, 2)),
      roughness: 0.28,
      metalness: 0.1,
    })
  );

  // 7. Temple Sandstone & Carved Pillars
  const [stoneC, stoneCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(707);
    stoneCtx.fillStyle = '#47423a';
    stoneCtx.fillRect(0, 0, texSize, texSize);
    for (let i = 0; i < 400; i++) {
      const v = 52 + Math.floor(rand() * 38);
      stoneCtx.fillStyle = `rgba(${v + 8}, ${v + 4}, ${v - 4}, 0.25)`;
      stoneCtx.fillRect(rand() * texSize, rand() * texSize, (6 + rand() * 14) * (texSize / 256), (4 + rand() * 10) * (texSize / 256));
    }
  }
  const templeStone = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(stoneC, true, anisotropy, 3, 3)),
      roughness: 0.9,
      metalness: 0.05,
    })
  );

  const [carvedC, carvedCtx] = makeCanvas(texSize);
  {
    carvedCtx.drawImage(stoneC, 0, 0);
    carvedCtx.strokeStyle = '#993828';
    carvedCtx.lineWidth = Math.max(2, texSize * 0.01);
    const mid = texSize / 2;
    const pad = texSize * 0.05;
    carvedCtx.strokeRect(pad, pad, texSize - pad * 2, texSize - pad * 2);
    carvedCtx.beginPath();
    carvedCtx.arc(mid, mid, texSize * 0.26, 0, Math.PI * 2);
    carvedCtx.stroke();
    carvedCtx.beginPath();
    carvedCtx.moveTo(mid, pad * 2);
    carvedCtx.lineTo(texSize - pad * 2, mid);
    carvedCtx.lineTo(mid, texSize - pad * 2);
    carvedCtx.lineTo(pad * 2, mid);
    carvedCtx.closePath();
    carvedCtx.stroke();
  }
  const templeCarvedPillar = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(carvedC, true, anisotropy, 1, 2)),
      roughness: 0.78,
      metalness: 0.12,
    })
  );

  // 8. Mud Ground & Cobble Path
  const [mudC, mudCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(808);
    mudCtx.fillStyle = '#221d17';
    mudCtx.fillRect(0, 0, texSize, texSize);
    for (let i = 0; i < 450; i++) {
      const g = 22 + Math.floor(rand() * 24);
      mudCtx.fillStyle = `rgba(${g + 8}, ${g + 4}, ${g - 4}, 0.35)`;
      mudCtx.beginPath();
      mudCtx.arc(rand() * texSize, rand() * texSize, (2 + rand() * 10) * (texSize / 256), 0, Math.PI * 2);
      mudCtx.fill();
    }
  }
  const mudGround = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(mudC, true, anisotropy, 16, 16)),
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  const [cobbleC, cobbleCtx] = makeCanvas(texSize);
  {
    const rand = seededRand(809);
    cobbleCtx.fillStyle = '#282522';
    cobbleCtx.fillRect(0, 0, texSize, texSize);
    const grid = 6;
    const cw = texSize / grid;
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        const s = 48 + Math.floor(rand() * 32);
        cobbleCtx.fillStyle = `rgb(${s + 4}, ${s}, ${s - 2})`;
        cobbleCtx.beginPath();
        cobbleCtx.roundRect(x * cw + 2, y * cw + 2, cw - 4, cw - 4, 4);
        cobbleCtx.fill();
      }
    }
  }
  const cobblePath = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(cobbleC, true, anisotropy, 3, 12)),
      roughness: 0.85,
      metalness: 0.05,
    })
  );

  // 9. New Materials for Cemetery, Tunnels, School, Castle, Frozen Variant
  const cemeterySlate = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(stoneC, true, anisotropy, 1, 1)),
      color: 0x5d6470,
      roughness: 0.84,
      metalness: 0.08,
    })
  );

  const wetTunnelBrick = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(brickC, true, anisotropy, 2, 2)),
      color: 0x62707a,
      roughness: 0.34,
      metalness: 0.14,
    })
  );

  const schoolTile = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(tileC, true, anisotropy, 4, 4)),
      color: 0x998e75,
      roughness: 0.56,
      metalness: 0.04,
    })
  );

  const [chalkC, chalkCtx] = makeCanvas(texSize);
  {
    chalkCtx.fillStyle = '#15221a';
    chalkCtx.fillRect(0, 0, texSize, texSize);
    chalkCtx.strokeStyle = 'rgba(235, 240, 225, 0.8)';
    chalkCtx.lineWidth = Math.max(2, texSize * 0.014);
    chalkCtx.font = `bold ${Math.round(texSize * 0.16)}px monospace`;
    chalkCtx.fillStyle = 'rgba(240, 244, 230, 0.85)';
    chalkCtx.fillText('LOCK: 6-2-9', texSize * 0.08, texSize * 0.45);
    chalkCtx.font = `${Math.round(texSize * 0.085)}px serif`;
    chalkCtx.fillStyle = 'rgba(220, 90, 90, 0.85)';
    chalkCtx.fillText('DO NOT LOOK BACK', texSize * 0.09, texSize * 0.7);
  }
  const schoolChalkboard = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(chalkC, true, anisotropy, 1, 1)),
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const snowGround = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2d5e8,
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const castleStone = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(stoneC, true, anisotropy, 3, 3)),
      color: 0x4b4752,
      roughness: 0.86,
      metalness: 0.1,
    })
  );

  // 10. Rusted Metal & Lab Materials
  const rustedMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2c25,
      roughness: 0.68,
      metalness: 0.72,
    })
  );

  const labConcrete = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(finalizeTexture(plasterC, true, anisotropy, 3, 3)),
      color: 0x7b868b,
      roughness: 0.85,
      metalness: 0.08,
    })
  );

  const labSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      roughness: 0.32,
      metalness: 0.85,
    })
  );

  const voidObsidian = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161224,
      roughness: 0.3,
      metalness: 0.55,
      emissive: 0x1d0b2b,
      emissiveIntensity: 0.35,
    })
  );

  const crimsonRune = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
      roughness: 0.3,
      metalness: 0.2,
    })
  );

  const amberGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.5 : 0.92,
      ior: 1.48,
      thickness: 0.6,
    })
  );

  const foliageBark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x261d17,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const foliageLeaves = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x132217,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  return {
    plasterWall,
    brickWall,
    darkWood,
    carvedDoor,
    haveliMarble,
    hospitalTile,
    bloodHospitalTile,
    templeStone,
    templeCarvedPillar,
    mudGround,
    cobblePath,
    rustedMetal,
    labConcrete,
    labSteel,
    voidObsidian,
    crimsonRune,
    amberGlass,
    foliageBark,
    foliageLeaves,
    cemeterySlate,
    wetTunnelBrick,
    schoolTile,
    schoolChalkboard,
    snowGround,
    castleStone,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
