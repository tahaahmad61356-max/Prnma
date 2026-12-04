/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "165ccf622573ab11b3c051ac4483b4e9"
  }, {
    "url": "pwa-512x512.png",
    "revision": "f4381b528218ae3597f949ed06c0d1e4"
  }, {
    "url": "pwa-192x192.png",
    "revision": "aed328702454ae1dc6cb33e1593a1f68"
  }, {
    "url": "index.html",
    "revision": "2baa1dfa51daa022f9a65804558ddfdb"
  }, {
    "url": "icon.svg",
    "revision": "bcff903be3911e1aa06e087daf7dcdde"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ee0449a0e20ca7c1b101b399840e6764"
  }, {
    "url": "src/assets/images/menu_purnima_haveli_1796199111088.jpg",
    "revision": "4e49945bbe7115c653d2bf2331a60d7e"
  }, {
    "url": "src/assets/images/chapter_temple_sanctum_1796199112781.jpg",
    "revision": "10b81339da1b26186fc7ee7c57321ea0"
  }, {
    "url": "src/assets/images/chapter_other_side_lab_1796199114047.jpg",
    "revision": "9fc2c69badd744e49dc0c7498fd12e44"
  }, {
    "url": "src/assets/images/chapter_hospital_ward_1796199112916.jpg",
    "revision": "6e29080fd851168bb2e92d272d385292"
  }, {
    "url": "assets/index-BUmaBMeD.css",
    "revision": null
  }, {
    "url": "assets/index-B3hKP5V9.js",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/vial_red.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/vial_ice.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/vial_blood.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/torch_cylinder.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/smg_rust.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/shotgun.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/revolver_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/revolver_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/potion_red.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/potion_purple.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/potion_green.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/potion_blue.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/pistol_alt.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/medkit.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/lantern.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/knife_ritual.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/knife_combat.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/key_gold.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/key_crimson.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/key_brass.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/club_bat.png",
    "revision": null
  }, {
    "url": "assets/sliced/weapons/carbine.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_trophy.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_star.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_sound.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_play.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_pause.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_music.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_mansion.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_home.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_gift.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_crown.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/icon_close.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/btn_shop.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/btn_settings.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/btn_play.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/btn_exit.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/bar_stamina.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/bar_mana.png",
    "revision": null
  }, {
    "url": "assets/sliced/ui/bar_health.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_10.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_09.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_08.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_07.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_06.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_05.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_04.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_03.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_02.png",
    "revision": null
  }, {
    "url": "assets/sliced/themes/theme_01.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tree_forest_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tree_forest_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tree_dead.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tombstone_6.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tombstone_5.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tombstone_4.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tombstone_3.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tombstone_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/tombstone_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/stone_well_alt.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/stone_well.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/skulls_barrels.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/scroll_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/scroll_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/pumpkin_crates.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/gate_iron_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/gate_iron_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/chest_open.png",
    "revision": null
  }, {
    "url": "assets/sliced/props/chest_gold.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/zombie_sprite_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/zombie_sprite_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/skeleton.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/serpent_horror.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/reaper_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/possessed_woman.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/mutated_ghoul.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/giant_spider.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/ghost_shroud.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/ghost_girl_sprite.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/demonic_lord.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/dark_witch.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/dark_phantom.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/clown_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/clown_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/monsters/bat_demon.png",
    "revision": null
  }, {
    "url": "assets/sliced/logo/purnima_logo.png",
    "revision": null
  }, {
    "url": "assets/sliced/logo/purnima_banner_wide.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/zombie.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/werewolf.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/reaper.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/old_man.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/ghost_girl.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/female_survivor.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/clown_monster.png",
    "revision": null
  }, {
    "url": "assets/sliced/heroes/aarav.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/vortex_red.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/vortex_ice.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/vortex_green.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/vortex_fire.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/smoke_puff.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/rune_red.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/portal_red.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/portal_blue.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/pentagram.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/orb_blue.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/moon_castle_silhouette.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/hit_spark.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/gem_red.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/gem_purple.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/gem_blue.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/claw_marks.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/bolt_fire.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/blood_splat.png",
    "revision": null
  }, {
    "url": "assets/sliced/fx/blood_hand.png",
    "revision": null
  }, {
    "url": "assets/sliced/environments/env_hospital_ward.png",
    "revision": null
  }, {
    "url": "assets/sliced/environments/env_haveli_corridor.png",
    "revision": null
  }, {
    "url": "assets/sliced/environments/env_hanging_forest.png",
    "revision": null
  }, {
    "url": "assets/sliced/environments/env_cemetery_mansion.png",
    "revision": null
  }, {
    "url": "assets/sliced/environments/env_blood_castle.png",
    "revision": null
  }, {
    "url": "assets/sliced/environments/env_abandoned_village.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_walk_6.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_walk_5.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_walk_4.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_walk_3.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_walk_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_walk_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_walk_0.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/male_crouch.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/ghost_float_4.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/ghost_float_3.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/ghost_float_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/ghost_float_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/ghost_float_0.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/female_walk_3.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/female_walk_2.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/female_walk_1.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/female_walk_0.png",
    "revision": null
  }, {
    "url": "assets/sliced/animations/female_crouch.png",
    "revision": null
  }, {
    "url": "assets/images/menu_purnima_haveli_1796199111088.jpg",
    "revision": null
  }, {
    "url": "assets/images/chapter_temple_sanctum_1796199112781.jpg",
    "revision": null
  }, {
    "url": "assets/images/chapter_other_side_lab_1796199114047.jpg",
    "revision": null
  }, {
    "url": "assets/images/chapter_hospital_ward_1796199112916.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/file_00000000a43c820b9d117002f57b0d9a_b2fabbcb.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Purnima_Horror_Complete_Graphics_Atlas_5f975661.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ee0449a0e20ca7c1b101b399840e6764"
  }, {
    "url": "icon.svg",
    "revision": "bcff903be3911e1aa06e087daf7dcdde"
  }, {
    "url": "pwa-192x192.png",
    "revision": "aed328702454ae1dc6cb33e1593a1f68"
  }, {
    "url": "pwa-512x512.png",
    "revision": "f4381b528218ae3597f949ed06c0d1e4"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "165ccf622573ab11b3c051ac4483b4e9"
  }, {
    "url": "assets/aistudio/Crimson_Moon_Over_the_Ruined_Temple_d2cef6a2.png",
    "revision": "a654c4166c1a63f096a49a3fce1ee8e2"
  }, {
    "url": "manifest.webmanifest",
    "revision": "9be35122b69183fec0a55fc989516a4d"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));

}));
