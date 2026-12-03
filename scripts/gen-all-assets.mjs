/**
 * Complete Full-Game Asset Generator for SUPER C HD (All 8 Stages + Global Core).
 * Covers all 28 remaining 2.5D realistic military / sci-fi bio-horror assets
 * (4 assets already exist: stage1_bg.jpg, portrait_p1.jpg, hero_sprites.jpg, enemy_sprites.jpg).
 *
 * Usage:
 *   $env:OPENAI_API_KEY="sk-..."
 *   node scripts/gen-all-assets.mjs              # Generate ALL missing assets (skips existing)
 *   node scripts/gen-all-assets.mjs --group=global
 *   node scripts/gen-all-assets.mjs --group=stage1
 *   node scripts/gen-all-assets.mjs --group=stage2   # ... through stage8
 *   node scripts/gen-all-assets.mjs --force      # Overwrite existing files
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const API_KEY = process.env.OPENAI_API_KEY;
const FORCE = process.argv.includes('--force');
const GROUP_ARG = process.argv.find((a) => a.startsWith('--group='))?.split('=')[1] ?? 'all';
const OUT_DIR = path.resolve('public/assets');

const STYLE_BASE =
  'Unreal Engine 5 PBR 2.5D realistic military sci-fi action game art, Contra: Operation Galuga aesthetic, ultra-detailed weathered metal and organic textures, dramatic cyan and warm amber rim lighting, NO text, NO logos, NO UI, NO watermarks.';

const GRID_2X2_TRANSPARENT =
  'A clean 2x2 grid sprite sheet (4 equal invisible quadrants with generous empty margin around each object, NO grid lines, NO borders, NO text, NO floor shadows) isolated on a completely transparent background.';

export const ASSET_JOBS = [
  // ======================== GLOBAL CORE ASSETS (6 remaining) ========================
  {
    group: 'global',
    file: 'title_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Epic widescreen key art. Two hardened 1980s commando soldiers standing heroically on a ruined concrete jungle ridge in the foreground holding heavy assault rifles (left soldier with red headband, dark blue sleeveless tactical vest and brass ammo bandolier; right soldier with dark windswept hair and crimson tactical vest), overlooking a burning alien-infested tropical military base at twilight with searchlights, drifting fire embers, and a heavy dark-gunmetal armored assault helicopter hovering in the stormy orange-and-teal dusk sky.`,
  },
  {
    group: 'global',
    file: 'portrait_p2.jpg',
    size: '1024x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Square 1:1 tactical military HUD portrait of a rugged 1980s action-hero commando soldier (Lance Bean inspired: intense expression, dark windswept hair, crimson sleeveless tactical vest, brass ammo bandolier, dog tags, battle grime), holding an assault rifle near shoulder. Dark metallic hexagonal military HUD backdrop.`,
  },
  {
    group: 'global',
    file: 'hero_p2_sprites.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Single 2.5D pre-rendered commando soldier (Player 2 Lance Bean: dark windswept hair, crimson red sleeveless tactical vest, brass ammo bandolier, dark red-grey combat trousers, black combat boots, holding heavy dark-steel assault rifle) strictly in crisp 2D side-profile facing RIGHT: Top-left: standing combat stance aiming rifle right. Top-right: dynamic mid-stride running forward pose aiming right. Bottom-left: low crouching/prone tactical stance aiming right. Bottom-right: mid-air tucked combat somersault jump pose.`,
  },
  {
    group: 'global',
    file: 'hero_topdown_sprites.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Overhead 3/4 top-down action game sprites (for Super C Stage 2 and Stage 6 overhead levels) facing UPWARD (north) holding heavy assault rifles: Top-left: Player 1 Bill Rizer (red headband, blue tactical vest) top-down walking step 1 aiming up. Top-right: Player 1 Bill Rizer top-down walking step 2 firing rifle up. Bottom-left: Player 2 Lance Bean (dark hair, crimson tactical vest) top-down walking step 1 aiming up. Bottom-right: Player 2 Lance Bean top-down walking step 2 firing rifle up.`,
  },
  {
    group: 'global',
    file: 'items_fx_sprites.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Military sci-fi pickup items and combat VFX sprites: Top-left: Armored metallic flying weapon supply capsule pod with glowing crimson core and side thrusters. Top-right: Glowing golden-red winged metallic Falcon weapon power-up emblem badge. Bottom-left: Intense volumetric fiery orange-yellow explosion fireball burst with shockwave ring and sparks. Bottom-right: High-energy glowing cyan-amber plasma spread energy orb cluster.`,
  },
  {
    group: 'global',
    file: 'ending_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Epic cinematic victory ending scene. A sleek military extraction helicopter flying away into a dramatic dawn sky over a tropical ocean while an alien-infested volcanic island fortress erupts in a massive fiery explosion in the distance behind it. Golden sunrise breaking through storm clouds, triumphant heroic atmosphere.`,
  },

  // ======================== STAGE 1: GATES OF FORT FIRESTORM (1 remaining) ========================
  {
    group: 'stage1',
    file: 'stage1_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 1 military outpost terrain modules: Top-left: horizontal weathered concrete and rusted steel tactical walkway platform beam with yellow-black hazard stripe trim. Top-right: heavy steel truss bridge platform girder with rivets and battle-damaged metal plating. Bottom-left: military sandbag barricade and concrete bunker wall segment with bullet holes. Bottom-right: lush dark-lit tropical jungle fern and palm foliage cluster for foreground parallax depth.`,
  },

  // ======================== STAGE 2: COMMAND CENTER (TOP-DOWN, 3 assets) ========================
  {
    group: 'stage2',
    file: 'stage2_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Seamless vertical top-down overhead view (90-degree bird's-eye camera) of a heavily fortified sci-fi military base interior floor. Weathered gunmetal steel deck plates, grated walkways, recessed glowing orange power conduits, painted tactical floor stripes, armored blast seams, dark atmospheric lighting so bright characters pop clearly.`,
  },
  {
    group: 'stage2',
    file: 'stage2_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Top-down overhead view military base interior obstacles and props: Top-left: heavy armored steel wall barricade block with caution stripes. Top-right: fortified metallic blast door bunker gate with glowing red lock lights. Bottom-left: tactical crate stack and reinforced concrete cover barrier. Bottom-right: scorched metallic blast crater and broken floor grate.`,
  },
  {
    group: 'stage2',
    file: 'stage2_enemies.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Top-down overhead view military enemies facing DOWNWARD (south): Top-left: Red Falcon armored rifle trooper seen from above holding rifle pointing down. Top-right: Rotating armored floor gun turret dome seen from above with twin cannons pointing down and red optic. Bottom-left: Small tracked armored assault tank seen from above pointing cannon down. Bottom-right: Stage 2 Boss — massive futuristic twin-cannon heavy laser hover-tank warship seen from top-down overhead view facing down, dark steel armor, glowing red reactor core.`,
  },

  // ======================== STAGE 3: JUNGLE & EARTHQUAKE (SIDE-SCROLLER, 3 assets) ========================
  {
    group: 'stage3',
    file: 'stage3_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Side-scrolling 2.5D deep tropical rain-forest jungle and ancient misty waterfalls at stormy twilight. Towering wet jungle cliffs, cascading silver waterfalls, ancient moss-covered stone ruins, hanging vines, distant lightning illuminating dark emerald canopy, moody atmospheric depth.`,
  },
  {
    group: 'stage3',
    file: 'stage3_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 3 jungle & earthquake terrain modules: Top-left: mossy wet jungle rock and muddy earth horizontal ground platform ledge. Top-right: weathered wooden rope-and-steel tactical jungle suspension bridge plank section. Bottom-left: jagged earthquake-cracked stone cliff wall and ancient ruin pillar. Bottom-right: glowing turbulent shallow jungle river water surface foam strip.`,
  },
  {
    group: 'stage3',
    file: 'stage3_enemies.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 3 jungle enemies strictly in 2D side-profile facing LEFT: Top-left: Camouflaged jungle sniper soldier crouching with rifle pointing left. Top-right: Bio-mechanical leaping armored frog-drone with glowing red eye facing left. Bottom-left: Heavy jungle mortar cannon emplacement aiming left. Bottom-right: Stage 3 Boss — terrifying giant eight-legged metallic mechanical spider walker robot with glowing crimson core eye and plasma cannons facing left.`,
  },

  // ======================== STAGE 4: HIGH-RISE ELEVATOR TOWER (3 assets) ========================
  {
    group: 'stage4',
    file: 'stage4_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Side-scrolling 2.5D massive underground military sci-fi elevator shaft tower interior. Towering industrial steel trusses, vertical hydraulic pistons, red emergency warning beacons, glowing blue reactor shafts deep in the dark background, sparks and steam.`,
  },
  {
    group: 'stage4',
    file: 'stage4_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 4 industrial elevator shaft modules: Top-left: heavy diamond-plate steel elevator platform floor with glowing amber edge lights. Top-right: industrial hydraulic steel catwalk bridge beam with warning chevrons. Bottom-left: fortified vertical armored bulkhead pillar with laser emitter ports. Bottom-right: high-voltage electric arc vent and armored conduit pipe.`,
  },
  {
    group: 'stage4',
    file: 'stage4_enemies.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 4 industrial base enemies in 2D side-profile facing LEFT: Top-left: Red Falcon jetpack aerial trooper hovering with thrusters aiming rifle left. Top-right: Wall-mounted triple-barrel laser defense pod with glowing red lens pointing left. Bottom-left: Armored ceiling-crawler security drone facing left. Bottom-right: Stage 4 Boss — massive wall-mounted twin-arm biomechanical laser defense fortress core with glowing crimson central eye and heavy cannon pods facing left.`,
  },

  // ======================== STAGE 5: CLIFFSIDE MOUNTAIN (3 assets) ========================
  {
    group: 'stage5',
    file: 'stage5_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Side-scrolling 2.5D high-altitude jagged mountain cliffside above a sea of storm clouds at blood-red dusk. Dramatic sheer rocky peaks, distant alien-corrupted fortress spires, wind-swept mist, lightning bolts, heroic sense of extreme altitude.`,
  },
  {
    group: 'stage5',
    file: 'stage5_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 5 mountain cliffside modules: Top-left: rugged dark basalt mountain cliff ledge platform with snow-dusted metallic edge. Top-right: reinforced steel mountain scaffolding bridge platform with cables. Bottom-left: jagged rocky cliffside boulder formation and steel anchor strut. Bottom-right: glowing volcanic fissure vent rock cluster.`,
  },
  {
    group: 'stage5',
    file: 'stage5_enemies.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 5 mountain enemies in 2D side-profile facing LEFT: Top-left: Spiked armored rolling boulder-mech sphere with glowing red seams. Top-right: High-altitude armored bomber drone craft flying left with glowing thrusters. Bottom-left: Heavy mountain anti-air missile launcher trooper aiming left. Bottom-right: Stage 5 Boss — menacing giant flying biomechanical alien skull warship with glowing crimson eye sockets, metallic wings, and twin plasma pods facing left.`,
  },

  // ======================== STAGE 6: ALIEN NEST ENTRY (TOP-DOWN, 3 assets) ========================
  {
    group: 'stage6',
    file: 'stage6_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Seamless vertical top-down overhead view (90-degree bird's-eye camera) of a dark H.R. Giger inspired biomechanical alien nest floor. Ribbed chitinous bone plates, pulsing crimson organic veins, glowing toxic green acid fissures, wet glossy alien membrane textures, dark atmospheric depth.`,
  },
  {
    group: 'stage6',
    file: 'stage6_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Top-down overhead view biomechanical alien nest obstacles: Top-left: ribbed chitinous alien bone wall ridge barrier. Top-right: translucent pulsing alien egg sac cluster with bioluminescent orange glow. Bottom-left: erupting organic ground maw pit surrounded by bone spikes. Bottom-right: metallic-organic fused alien nerve node pillar.`,
  },
  {
    group: 'stage6',
    file: 'stage6_enemies.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Top-down overhead view alien nest monsters facing DOWNWARD (south): Top-left: Skittering spider-like biomechanical alien facehugger hatchling seen from above. Top-right: Organic acid-spitting fleshy bio-turret node seen from above. Bottom-left: Armored xenomorph-style alien stalker creature seen from above lunging down. Bottom-right: Stage 6 Boss — colossal monstrous biomechanical alien jaw-serpent / twin-headed flesh demon emerging from a bone-ringed pit seen from top-down overhead view facing down, glowing red eyes.`,
  },

  // ======================== STAGE 7: BIO-CAVERN DESCENT (3 assets) ========================
  {
    group: 'stage7',
    file: 'stage7_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Side-scrolling 2.5D subterranean alien bio-cavern abyss. Colossal fossilized alien ribcage arches, bioluminescent blue and crimson fungal spores floating in dark fog, dripping organic stalactites, eerie sci-fi horror depth.`,
  },
  {
    group: 'stage7',
    file: 'stage7_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 7 alien bio-cavern modules: Top-left: horizontal fossilized alien bone-rib walkway platform covered in glossy dark chitin. Top-right: glowing organic bio-crystal ledge platform with sinew tendons. Bottom-left: jagged alien cavern wall column with pulsing veins. Bottom-right: bioluminescent alien spore and tentacle foreground cluster.`,
  },
  {
    group: 'stage7',
    file: 'stage7_enemies.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 7 alien cavern enemies in 2D side-profile facing LEFT: Top-left: Sleek dark-chitinous xenomorph runner alien sprinting left with razor claws. Top-right: Flying winged biomechanical alien gargoyle bug facing left. Bottom-left: Wall-mounted organic flame-spitting alien pod facing left. Bottom-right: Stage 7 Boss — gigantic horrifying biomechanical alien wall-guardian face with glowing crimson eyes, exposed ribs, and armored bone jaw facing left.`,
  },

  // ======================== STAGE 8: RED FALCON FINAL CORE (3 assets) ========================
  {
    group: 'stage8',
    file: 'stage8_bg.jpg',
    size: '1536x1024',
    background: 'opaque',
    output_format: 'jpeg',
    prompt: `${STYLE_BASE} Side-scrolling 2.5D final boss sanctuary inside the Red Falcon alien mothership core. Massive crimson biomechanical reactor chamber, pulsing blood-red energy conduits, steel-and-bone cathedral pillars, intense apocalyptic lighting and embers.`,
  },
  {
    group: 'stage8',
    file: 'stage8_tileset.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 8 Red Falcon final core modules: Top-left: dark biomechanical steel-and-bone reactor deck platform with glowing crimson energy strips. Top-right: suspended alien cyber-bridge platform with pulsing plasma conduits. Bottom-left: armored alien hive bulkhead wall with glowing red core vents. Bottom-right: dramatic biomechanical cable and claw foreground silhouette.`,
  },
  {
    group: 'stage8',
    file: 'stage8_enemies.png',
    size: '1024x1024',
    background: 'transparent',
    output_format: 'png',
    prompt: `${GRID_2X2_TRANSPARENT} ${STYLE_BASE} Side-scroller Stage 8 final sanctuary enemies in 2D side-profile facing LEFT: Top-left: Elite crimson-armored mutated alien warrior leaping left. Top-right: Floating armored alien plasma eye-orb turret facing left. Bottom-left: Whipping biomechanical bone-tentacle stalk emerging left. Bottom-right: Final Boss — colossal terrifying Red Falcon Alien Empress / Kimkoh biomechanical monstrosity with armored chitin carapace, glowing molten-red brain core, massive scythe claws and sinister alien visage facing left.`,
  },
];

async function run() {
  if (!API_KEY) {
    console.error('[ERROR] Missing OPENAI_API_KEY environment variable.');
    console.error('Set it first: $env:OPENAI_API_KEY="sk-..."');
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const selected = GROUP_ARG === 'all' ? ASSET_JOBS : ASSET_JOBS.filter((j) => j.group === GROUP_ARG);

  if (selected.length === 0) {
    console.error(`[ERROR] Unknown --group=${GROUP_ARG}. Valid: all, global, stage1..stage8`);
    process.exit(1);
  }

  console.log(`Target group: ${GROUP_ARG} (${selected.length} jobs)`);
  let generated = 0;
  let skipped = 0;

  for (const job of selected) {
    const outPath = path.join(OUT_DIR, job.file);
    if (!FORCE && fs.existsSync(outPath) && fs.statSync(outPath).size > 20_000) {
      console.log(`[SKIP] ${job.file}`);
      skipped++;
      continue;
    }

    console.log(`[GEN][${job.group}] ${job.file} (${job.size})...`);
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-image-1',
        prompt: job.prompt,
        size: job.size,
        quality: 'high',
        background: job.background,
        output_format: job.output_format,
      }),
    });

    if (!res.ok) {
      throw new Error(`Failed generating ${job.file}: HTTP ${res.status} - ${await res.text()}`);
    }

    const json = await res.json();
    const b64 = json?.data?.[0]?.b64_json;
    if (!b64) throw new Error(`Missing b64_json for ${job.file}`);

    const buf = Buffer.from(b64, 'base64');
    fs.writeFileSync(outPath, buf);
    console.log(`[OK] ${job.file} (${(buf.length / 1024).toFixed(1)} KB)`);
    generated++;
  }

  console.log(`\nDone! Generated: ${generated}, Skipped: ${skipped}, Total in group: ${selected.length}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
