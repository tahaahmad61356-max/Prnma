import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function readPng(filePath) {
  const buf = fs.readFileSync(filePath);
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const pixels = Buffer.alloc(width * height * 4);
  const prevRow = Buffer.alloc(stride);
  let rOff = 0;
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[rOff++];
    const curRow = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const val = raw[rOff++];
      const a = x >= bpp ? curRow[x - bpp] : 0;
      const b = prevRow[x];
      const c = x >= bpp ? prevRow[x - bpp] : 0;
      curRow[x] =
        filter === 1
          ? (val + a) & 0xff
          : filter === 2
            ? (val + b) & 0xff
            : filter === 3
              ? (val + ((a + b) >> 1)) & 0xff
              : filter === 4
                ? (val + paeth(a, b, c)) & 0xff
                : val;
    }
    for (let x = 0; x < width; x++) {
      const si = x * bpp;
      const di = (y * width + x) * 4;
      pixels[di] = curRow[si];
      pixels[di + 1] = curRow[si + 1];
      pixels[di + 2] = curRow[si + 2];
      pixels[di + 3] = bpp === 4 ? curRow[si + 3] : 255;
    }
    curRow.copy(prevRow);
  }
  return { width, height, pixels };
}

function writePng(outPath, width, height, rgbaPixels) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0;
    rgbaPixels.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(outPath, png);
}

/**
 * Crop rectangle and optionally remove edge-connected dark background
 * using BFS flood-fill so interior dark hair/boots remain untouched.
 */
function saveSlice(img, x0, y0, x1, y1, outPath, transparentBg = true, bgThreshold = 26) {
  const cx0 = Math.max(0, x0);
  const cy0 = Math.max(0, y0);
  const cx1 = Math.min(img.width - 1, x1);
  const cy1 = Math.min(img.height - 1, y1);
  const w = cx1 - cx0 + 1;
  const h = cy1 - cy0 + 1;
  const out = Buffer.alloc(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((cy0 + y) * img.width + (cx0 + x)) * 4;
      const di = (y * w + x) * 4;
      out[di] = img.pixels[si];
      out[di + 1] = img.pixels[si + 1];
      out[di + 2] = img.pixels[si + 2];
      out[di + 3] = 255;
    }
  }

  if (transparentBg) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;
    const isDarkBg = (idx) => {
      const p = idx * 4;
      const maxC = Math.max(out[p], out[p + 1], out[p + 2]);
      return maxC <= bgThreshold;
    };

    // Seed edges
    for (let x = 0; x < w; x++) {
      for (const y of [0, h - 1]) {
        const idx = y * w + x;
        if (!visited[idx] && isDarkBg(idx)) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      }
    }
    for (let y = 0; y < h; y++) {
      for (const x of [0, w - 1]) {
        const idx = y * w + x;
        if (!visited[idx] && isDarkBg(idx)) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      }
    }

    while (head < tail) {
      const idx = queue[head++];
      out[idx * 4 + 3] = 0;
      const x = idx % w;
      const y = (idx / w) | 0;
      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < w - 1 ? idx + 1 : -1,
        y > 0 ? idx - w : -1,
        y < h - 1 ? idx + w : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !visited[n] && isDarkBg(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    // Soft feather 1px fringe around removed background
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (out[idx * 4 + 3] === 0) continue;
        const maxC = Math.max(out[idx * 4], out[idx * 4 + 1], out[idx * 4 + 2]);
        if (maxC < bgThreshold + 16) {
          const adjZero =
            out[(idx - 1) * 4 + 3] === 0 ||
            out[(idx + 1) * 4 + 3] === 0 ||
            out[(idx - w) * 4 + 3] === 0 ||
            out[(idx + w) * 4 + 3] === 0;
          if (adjZero) {
            out[idx * 4 + 3] = Math.round(((maxC - bgThreshold) / 16) * 200);
          }
        }
      }
    }
  }

  writePng(outPath, w, h, out);
}

const atlas = readPng('public/assets/aistudio/Purnima_Horror_Complete_Graphics_Atlas_5f975661.png');
const OUT = 'public/assets/sliced';

// 1. Logo & Hero Portraits (Row 1: y=2..282)
saveSlice(atlas, 6, 4, 342, 278, `${OUT}/logo/purnima_logo.png`, false);
saveSlice(atlas, 352, 6, 488, 280, `${OUT}/heroes/aarav.png`, true, 10);
saveSlice(atlas, 492, 6, 634, 280, `${OUT}/heroes/female_survivor.png`, true, 10);
saveSlice(atlas, 638, 6, 804, 280, `${OUT}/heroes/old_man.png`, true, 10);
saveSlice(atlas, 812, 6, 936, 280, `${OUT}/heroes/ghost_girl.png`, true, 10);
saveSlice(atlas, 942, 6, 1082, 280, `${OUT}/heroes/zombie.png`, true, 10);
saveSlice(atlas, 1088, 6, 1216, 280, `${OUT}/heroes/clown_monster.png`, true, 10);
saveSlice(atlas, 1220, 6, 1352, 280, `${OUT}/heroes/reaper.png`, true, 10);
saveSlice(atlas, 1354, 6, 1532, 280, `${OUT}/heroes/werewolf.png`, true, 10);

// 2. Environment Panels (Row 2: y=286..458, opaque rounded scene cards)
const envCols = [
  ['env_cemetery_mansion.png', 7, 273],
  ['env_abandoned_village.png', 278, 537],
  ['env_hanging_forest.png', 543, 797],
  ['env_blood_castle.png', 805, 1054],
  ['env_haveli_corridor.png', 1065, 1294],
  ['env_hospital_ward.png', 1305, 1528],
];
for (const [fn, x0, x1] of envCols) {
  saveSlice(atlas, x0, 286, x1, 458, `${OUT}/environments/${fn}`, false);
}

// 3. Mini Monsters & Trees (Row 3: y=468..582)
const miniCols = [
  ['monsters/ghost_girl_sprite.png', 14, 70],
  ['monsters/zombie_sprite_1.png', 78, 130],
  ['monsters/zombie_sprite_2.png', 136, 192],
  ['monsters/skeleton.png', 200, 268],
  ['monsters/mutated_ghoul.png', 278, 330],
  ['monsters/possessed_woman.png', 344, 394],
  ['monsters/demonic_lord.png', 402, 476],
  ['monsters/clown_1.png', 479, 540],
  ['monsters/clown_2.png', 548, 606],
  ['monsters/dark_witch.png', 608, 676],
  ['monsters/bat_demon.png', 680, 774],
  ['monsters/giant_spider.png', 776, 908],
  ['monsters/serpent_horror.png', 908, 1002],
  ['monsters/ghost_shroud.png', 1005, 1066],
  ['monsters/reaper_1.png', 1071, 1128],
  ['monsters/dark_phantom.png', 1136, 1188],
  ['props/tree_dead.png', 1200, 1329],
  ['props/tree_forest_1.png', 1330, 1425],
  ['props/tree_forest_2.png', 1428, 1530],
];
for (const [fn, x0, x1] of miniCols) {
  saveSlice(atlas, x0, 468, x1, 582, `${OUT}/${fn}`, true, 12);
}

// 4. Animation Walk/Crouch & Props (Row 4: y=588..678)
const animProps = [
  ['animations/male_walk_0.png', 12, 66],
  ['animations/male_walk_1.png', 67, 116],
  ['animations/male_walk_2.png', 116, 174],
  ['animations/male_walk_3.png', 178, 232],
  ['animations/male_walk_4.png', 233, 288],
  ['animations/male_walk_5.png', 292, 368],
  ['animations/male_walk_6.png', 369, 422],
  ['animations/female_walk_0.png', 432, 498],
  ['animations/female_walk_1.png', 512, 572],
  ['animations/female_walk_2.png', 588, 646],
  ['animations/female_walk_3.png', 654, 708],
  ['animations/female_crouch.png', 715, 770],
  ['animations/male_crouch.png', 775, 830],
  ['props/tombstone_1.png', 884, 928],
  ['props/tombstone_2.png', 936, 982],
  ['props/tombstone_3.png', 986, 1025],
  ['props/tombstone_4.png', 1028, 1076],
  ['props/tombstone_5.png', 1080, 1122],
  ['props/tombstone_6.png', 1136, 1198],
  ['props/gate_iron_1.png', 1208, 1328],
  ['props/gate_iron_2.png', 1330, 1440],
  ['props/stone_well.png', 1446, 1528],
];
for (const [fn, x0, x1] of animProps) {
  saveSlice(atlas, x0, 588, x1, 678, `${OUT}/${fn}`, true, 12);
}

// 5. UI Buttons & Icons (Row 5: y=694..746)
const row5 = [
  ['ui/btn_play.png', 9, 119],
  ['ui/btn_settings.png', 124, 259],
  ['ui/btn_shop.png', 263, 392],
  ['ui/btn_exit.png', 398, 514],
  ['ui/icon_play.png', 536, 586],
  ['ui/icon_pause.png', 596, 639],
  ['ui/icon_sound.png', 643, 691],
  ['ui/icon_music.png', 697, 744],
  ['ui/icon_home.png', 749, 797],
  ['ui/icon_mansion.png', 801, 850],
  ['ui/icon_trophy.png', 854, 903],
  ['ui/icon_star.png', 907, 955],
  ['ui/icon_gift.png', 960, 1010],
  ['ui/icon_crown.png', 1015, 1065],
  ['ui/icon_close.png', 1070, 1121],
  ['props/skulls_barrels.png', 1130, 1265],
  ['props/pumpkin_crates.png', 1266, 1435],
  ['props/stone_well_alt.png', 1444, 1528],
];
for (const [fn, x0, x1] of row5) {
  saveSlice(atlas, x0, 694, x1, 746, `${OUT}/${fn}`, true, 14);
}

// 6. Health Bars & Weapons (Row 6: y=752..824)
const row6 = [
  ['ui/bar_health.png', 15, 256],
  ['weapons/revolver_1.png', 270, 330],
  ['weapons/carbine.png', 330, 423],
  ['weapons/shotgun.png', 424, 650],
  ['weapons/knife_combat.png', 651, 718],
  ['weapons/knife_ritual.png', 719, 774],
  ['weapons/club_bat.png', 775, 845],
  ['weapons/pistol_alt.png', 852, 910],
  ['weapons/potion_red.png', 924, 962],
  ['weapons/potion_blue.png', 970, 1010],
  ['weapons/potion_green.png', 1025, 1070],
  ['weapons/potion_purple.png', 1080, 1132],
  ['weapons/medkit.png', 1142, 1208],
  ['props/chest_gold.png', 1212, 1302],
  ['props/scroll_1.png', 1310, 1368],
  ['props/scroll_2.png', 1375, 1438],
  ['props/chest_open.png', 1445, 1528],
];
for (const [fn, x0, x1] of row6) {
  saveSlice(atlas, x0, 752, x1, 822, `${OUT}/${fn}`, true, 14);
}

// 7. Extra Weapons, Lantern, Keys, Spells & Crystals (Row 7: y=826..896)
const row7 = [
  ['ui/bar_stamina.png', 15, 256],
  ['weapons/revolver_2.png', 270, 342],
  ['weapons/smg_rust.png', 343, 476],
  ['weapons/torch_cylinder.png', 480, 518],
  ['weapons/lantern.png', 524, 566],
  ['weapons/key_gold.png', 568, 622],
  ['weapons/key_brass.png', 626, 668],
  ['weapons/key_crimson.png', 672, 716],
  ['weapons/vial_red.png', 722, 760],
  ['weapons/vial_blood.png', 765, 808],
  ['weapons/vial_ice.png', 814, 860],
  ['fx/hit_spark.png', 918, 998],
  ['fx/orb_blue.png', 1004, 1078],
  ['fx/rune_red.png', 1080, 1158],
  ['fx/bolt_fire.png', 1160, 1232],
  ['fx/gem_blue.png', 1238, 1295],
  ['fx/gem_red.png', 1304, 1362],
  ['fx/gem_purple.png', 1368, 1440],
];
for (const [fn, x0, x1] of row7) {
  saveSlice(atlas, x0, 826, x1, 896, `${OUT}/${fn}`, true, 14);
}
saveSlice(atlas, 15, 855, 256, 896, `${OUT}/ui/bar_mana.png`, true, 14);

// 8. FX, Portals & Ghost Sprite Animation Sequence (Row 8: y=900..1018)
const row8 = [
  ['fx/blood_splat.png', 12, 108],
  ['fx/blood_hand.png', 109, 192],
  ['fx/claw_marks.png', 210, 344],
  ['fx/portal_red.png', 348, 428],
  ['fx/portal_blue.png', 434, 522],
  ['fx/pentagram.png', 524, 622],
  ['fx/smoke_puff.png', 624, 706],
  ['fx/vortex_fire.png', 708, 778],
  ['fx/vortex_green.png', 780, 845],
  ['fx/vortex_ice.png', 847, 916],
  ['fx/vortex_red.png', 922, 984],
  ['animations/ghost_float_0.png', 990, 1068],
  ['animations/ghost_float_1.png', 1069, 1136],
  ['animations/ghost_float_2.png', 1137, 1196],
  ['animations/ghost_float_3.png', 1197, 1258],
  ['animations/ghost_float_4.png', 1259, 1322],
  ['fx/moon_castle_silhouette.png', 1324, 1535],
];
for (const [fn, x0, x1] of row8) {
  saveSlice(atlas, x0, 900, x1, 1018, `${OUT}/${fn}`, true, 12);
}

// 9. Slice 10-Theme Reference Showcase Cards
const themeImg = readPng('public/assets/aistudio/file_00000000a43c820b9d117002f57b0d9a_b2fabbcb.png');
const themeRows = [
  [212, 350],
  [352, 490],
  [492, 630],
  [632, 770],
  [772, 910],
];
let tIdx = 1;
for (const [ty0, ty1] of themeRows) {
  saveSlice(themeImg, 8, ty0, 764, ty1, `${OUT}/themes/theme_${String(tIdx).padStart(2, '0')}.png`, false);
  tIdx++;
  saveSlice(themeImg, 772, ty0, 1528, ty1, `${OUT}/themes/theme_${String(tIdx).padStart(2, '0')}.png`, false);
  tIdx++;
}
saveSlice(themeImg, 240, 2, 1528, 206, `${OUT}/logo/purnima_banner_wide.png`, false);

console.log('Successfully sliced all atlas sprites & 10 theme previews into public/assets/sliced/');
