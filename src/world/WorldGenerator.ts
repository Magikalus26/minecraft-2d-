// ============================================================================
// WorldGenerator.ts — 8 Biomes x 3 Variants, 16x16 Chunks, Caves, Ores, Fluids
// ============================================================================

import { BLOCKS, ID, blockId, getBlock, tryBlockId } from '../blocks/BlockRegistry';
import { PerlinNoise2D, hashSeed } from './Noise';

export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT_CHUNKS = 12; // 12 * 16 = 192 blocks tall
export const WORLD_HEIGHT = CHUNK_SIZE * WORLD_HEIGHT_CHUNKS; // Y=0 sky, Y=191 bedrock
export const SEA_LEVEL = 96;

export type BiomeId =
  | 'plains'
  | 'forest'
  | 'desert'
  | 'alpine'
  | 'swamp'
  | 'jungle'
  | 'tundra'
  | 'volcanic';

export interface SubBiomeInfo {
  biomeId: BiomeId;
  biomeName: string;
  variantKey: string;
  variantName: string;
  skyTop: string;
  skyBottom: string;
  baseHeight: number;
  amplitude: number;
}

export const BIOME_CATALOG: Record<
  BiomeId,
  {
    name: string;
    skyTop: string;
    skyBottom: string;
    variants: Array<{ key: string; name: string; baseHeight: number; amplitude: number }>;
  }
> = {
  plains: {
    name: 'Plaines Verdoyantes',
    skyTop: '#4c94e0',
    skyBottom: '#b8dff7',
    variants: [
      { key: 'prairie_fleurie', name: 'Prairie Fleurie', baseHeight: 90, amplitude: 7 },
      { key: 'collines_moulins', name: 'Collines Venteuses à Moulins', baseHeight: 84, amplitude: 13 },
      { key: 'verger', name: 'Verger', baseHeight: 89, amplitude: 6 },
    ],
  },
  forest: {
    name: 'Forêt Tempérée',
    skyTop: '#3f84cc',
    skyBottom: '#a7d6f0',
    variants: [
      { key: 'foret_chenes', name: 'Forêt de Chênes', baseHeight: 88, amplitude: 9 },
      { key: 'taiga_sapins', name: 'Taïga de Sapins Géants', baseHeight: 86, amplitude: 11 },
      { key: 'foret_sombre_champignons', name: 'Forêt Sombre à Champignons', baseHeight: 90, amplitude: 8 },
    ],
  },
  desert: {
    name: 'Désert Aride',
    skyTop: '#3e92e6',
    skyBottom: '#f2ddb6',
    variants: [
      { key: 'dunes_sable', name: 'Dunes de Sable', baseHeight: 92, amplitude: 9 },
      { key: 'canyon_badlands', name: 'Canyon de Terre Cuite', baseHeight: 82, amplitude: 16 },
      { key: 'oasis', name: 'Oasis', baseHeight: 95, amplitude: 4 },
    ],
  },
  alpine: {
    name: 'Montagnes Alpines',
    skyTop: '#2d6ab5',
    skyBottom: '#c2dbf2',
    variants: [
      { key: 'pics_enneiges_zinc', name: 'Pics Enneigés (Zinc/Andésite)', baseHeight: 68, amplitude: 22 },
      { key: 'falaises_gravier', name: 'Falaises de Gravier', baseHeight: 75, amplitude: 19 },
      { key: 'prairies_altitude', name: 'Prairies d\'Altitude', baseHeight: 78, amplitude: 12 },
    ],
  },
  swamp: {
    name: 'Marécage & Mangrove',
    skyTop: '#56787a',
    skyBottom: '#9eb8ad',
    variants: [
      { key: 'tourbiere_brumeuse', name: 'Tourbière Brumeuse', baseHeight: 95, amplitude: 4 },
      { key: 'mangrove_dense', name: 'Mangrove Dense', baseHeight: 94, amplitude: 5 },
      { key: 'bassins_argileux', name: 'Bassins Argileux', baseHeight: 96, amplitude: 3 },
    ],
  },
  jungle: {
    name: 'Jungle Tropicale',
    skyTop: '#2d93d6',
    skyBottom: '#a6ebcf',
    variants: [
      { key: 'jungle_bambous', name: 'Jungle Dense à Bambous', baseHeight: 87, amplitude: 10 },
      { key: 'ruines_envahies', name: 'Ruines Envahies', baseHeight: 88, amplitude: 8 },
      { key: 'clairiere_volcanique', name: 'Clairière Volcanique', baseHeight: 86, amplitude: 12 },
    ],
  },
  tundra: {
    name: 'Toundra Glaciaire',
    skyTop: '#5680b8',
    skyBottom: '#d4e9f7',
    variants: [
      { key: 'banquise', name: 'Banquise', baseHeight: 94, amplitude: 4 },
      { key: 'spires_glace', name: 'Spires de Glace Compactée', baseHeight: 86, amplitude: 10 },
      { key: 'toundra_enneigee', name: 'Toundra Enneigée', baseHeight: 89, amplitude: 7 },
    ],
  },
  volcanic: {
    name: 'Terres Volcaniques',
    skyTop: '#362326',
    skyBottom: '#8c4b37',
    variants: [
      { key: 'coulees_obsidienne', name: 'Coulées d\'Obsidienne', baseHeight: 88, amplitude: 12 },
      { key: 'geysers_vapeur', name: 'Geysers de Vapeur', baseHeight: 90, amplitude: 9 },
      { key: 'crateres_magma', name: 'Cratères de Magma', baseHeight: 84, amplitude: 15 },
    ],
  },
};

export const BIOME_ORDER: BiomeId[] = [
  'plains',
  'forest',
  'desert',
  'alpine',
  'swamp',
  'jungle',
  'tundra',
  'volcanic',
];

export interface Chunk {
  cx: number;
  cy: number;
  fg: Uint16Array;
  bg: Uint16Array;
  meta: Uint8Array;
  glue: Uint8Array;
  dirty: boolean;
  modified: boolean;
}

export interface SerializedChunk {
  cx: number;
  cy: number;
  fg: number[];
  bg: number[];
  meta: number[];
  glue: number[];
}

export class World {
  public seedStr: string;
  public seedNum: number;
  private noiseTerrain: PerlinNoise2D;
  private noiseCave: PerlinNoise2D;
  private noiseOre: PerlinNoise2D;
  private noiseBiome: PerlinNoise2D;
  private noiseVariant: PerlinNoise2D;

  public chunks = new Map<string, Chunk>();
  private generatedColumns = new Set<number>();
  private fluidTickCounter = 0;

  // Dynamic storage for chest contents & basin/depot items (key = "x,y")
  public tileInventories = new Map<string, Array<{ id: number; count: number }>>();

  constructor(seedStr = 'create2026') {
    this.seedStr = seedStr;
    this.seedNum = hashSeed(seedStr);
    this.noiseTerrain = new PerlinNoise2D(this.seedNum ^ 0x13579bdf);
    this.noiseCave = new PerlinNoise2D(this.seedNum ^ 0x2468ace0);
    this.noiseOre = new PerlinNoise2D(this.seedNum ^ 0x9e3779b9);
    this.noiseBiome = new PerlinNoise2D(this.seedNum ^ 0x517cc1b7);
    this.noiseVariant = new PerlinNoise2D(this.seedNum ^ 0xdeadbeef);
  }

  public static chunkKey(cx: number, cy: number): string {
    return `${cx},${cy}`;
  }

  public getBiomeAt(wx: number): SubBiomeInfo {
    // Keep spawn area (near x=0) in Plaines Verdoyantes for welcoming onboarding
    let biomeId: BiomeId;
    if (Math.abs(wx) < 42) {
      biomeId = 'plains';
    } else {
      // Smooth macro biome bands + noise so all 8 biomes are discoverable within reasonable travel
      const macro = Math.floor((wx + 120) / 140);
      const jitter = Math.floor((this.noiseBiome.noise2D(wx * 0.0045, 3.1) + 1) * 4);
      const idx = (((macro + jitter) % BIOME_ORDER.length) + BIOME_ORDER.length) % BIOME_ORDER.length;
      biomeId = BIOME_ORDER[idx];
    }

    const cat = BIOME_CATALOG[biomeId];
    const vNoise = (this.noiseVariant.noise2D(wx * 0.018, 7.7) + 1) * 0.5;
    const vIdx = Math.min(cat.variants.length - 1, Math.floor(vNoise * cat.variants.length));
    const variant = cat.variants[vIdx];

    return {
      biomeId,
      biomeName: cat.name,
      variantKey: variant.key,
      variantName: variant.name,
      skyTop: cat.skyTop,
      skyBottom: cat.skyBottom,
      baseHeight: variant.baseHeight,
      amplitude: variant.amplitude,
    };
  }

  /**
   * Computes smoothly blended surface height at world column wx.
   */
  public getSurfaceY(wx: number): number {
    // Blend biome baseHeight & amplitude across +/-8 blocks to eliminate cliff seams
    let baseSum = 0;
    let ampSum = 0;
    const samples = 5;
    for (let i = -2; i <= 2; i++) {
      const b = this.getBiomeAt(wx + i * 4);
      baseSum += b.baseHeight;
      ampSum += b.amplitude;
    }
    const base = baseSum / samples;
    const amp = ampSum / samples;

    const h1 = this.noiseTerrain.fbm(wx * 0.014, 0.5, 4, 0.5, 2.05);
    const h2 = this.noiseTerrain.noise2D(wx * 0.055, 11.3) * 0.25;
    return Math.max(24, Math.min(WORLD_HEIGHT - 36, Math.round(base + (h1 + h2) * amp)));
  }

  /**
   * Finds an X coordinate inside a target biome for quick biome teleportation.
   */
  public findBiomeX(target: BiomeId): number {
    if (target === 'plains') return 0;
    for (let dist = 50; dist < 4000; dist += 18) {
      if (this.getBiomeAt(dist).biomeId === target) return dist;
      if (this.getBiomeAt(-dist).biomeId === target) return -dist;
    }
    return 0;
  }

  public ensureColumn(cx: number): void {
    if (this.generatedColumns.has(cx)) return;
    this.generatedColumns.add(cx);

    // Allocate chunks for this column
    for (let cy = 0; cy < WORLD_HEIGHT_CHUNKS; cy++) {
      const key = World.chunkKey(cx, cy);
      if (!this.chunks.has(key)) {
        this.chunks.set(key, {
          cx,
          cy,
          fg: new Uint16Array(CHUNK_SIZE * CHUNK_SIZE),
          bg: new Uint16Array(CHUNK_SIZE * CHUNK_SIZE),
          meta: new Uint8Array(CHUNK_SIZE * CHUNK_SIZE),
          glue: new Uint8Array(CHUNK_SIZE * CHUNK_SIZE),
          dirty: true,
          modified: false,
        });
      }
    }

    const xStart = cx * CHUNK_SIZE;
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = xStart + lx;
      const biome = this.getBiomeAt(wx);
      const surfY = this.getSurfaceY(wx);
      this.generateColumnTerrain(wx, surfY, biome);
    }

    // Second pass: trees, spires, ruins, windmills, steam geysers
    for (let lx = 2; lx < CHUNK_SIZE - 2; lx++) {
      const wx = xStart + lx;
      const biome = this.getBiomeAt(wx);
      const surfY = this.getSurfaceY(wx);
      this.generateStructuresAt(wx, surfY, biome);
    }
  }

  private setRaw(wx: number, wy: number, fg: number, bg = -1, meta = 0): void {
    if (wy < 0 || wy >= WORLD_HEIGHT) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    let chunk = this.chunks.get(World.chunkKey(cx, cy));
    if (!chunk) {
      chunk = {
        cx,
        cy,
        fg: new Uint16Array(CHUNK_SIZE * CHUNK_SIZE),
        bg: new Uint16Array(CHUNK_SIZE * CHUNK_SIZE),
        meta: new Uint8Array(CHUNK_SIZE * CHUNK_SIZE),
        glue: new Uint8Array(CHUNK_SIZE * CHUNK_SIZE),
        dirty: true,
        modified: false,
      };
      this.chunks.set(World.chunkKey(cx, cy), chunk);
    }
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const idx = ly * CHUNK_SIZE + lx;
    chunk.fg[idx] = fg;
    if (bg >= 0) chunk.bg[idx] = bg;
    chunk.meta[idx] = meta;
    chunk.dirty = true;
  }

  private generateColumnTerrain(wx: number, surfY: number, biome: SubBiomeInfo): void {
    const idGranite = blockId('granite');
    const idDiorite = blockId('diorite');
    const idTuff = blockId('tuff');
    const idCrimsite = blockId('crimsite');
    const idAsurine = blockId('asurine');
    const idVeridium = blockId('veridium');
    const idOchrum = blockId('ochrum');
    const idDeepslateZinc = blockId('deepslate_zinc_ore');
    const idDeepslateCopper = blockId('deepslate_copper_ore');
    const idDeepslateIron = blockId('deepslate_iron_ore');
    const idDeepslateGold = blockId('deepslate_gold_ore');
    const idDeepslateRedstone = blockId('deepslate_redstone_ore');
    const idEmerald = blockId('emerald_ore');

    for (let wy = 0; wy < WORLD_HEIGHT; wy++) {
      if (wy < surfY) {
        // Fill sea/oasis/swamp water or ice up to SEA_LEVEL
        if (wy >= SEA_LEVEL) {
          if (biome.biomeId === 'tundra') {
            this.setRaw(wx, wy, wy === SEA_LEVEL ? ID.ICE : ID.WATER, 0, 7 << 3);
          } else if (biome.biomeId === 'volcanic' && biome.variantKey === 'crateres_magma') {
            this.setRaw(wx, wy, ID.LAVA, 0, 7 << 3);
          } else {
            this.setRaw(wx, wy, ID.WATER, 0, 7 << 3);
          }
        }
        continue;
      }

      if (wy >= WORLD_HEIGHT - 2) {
        this.setRaw(wx, wy, ID.BEDROCK, ID.BEDROCK);
        continue;
      }

      const depth = wy - surfY;
      let block = ID.STONE;
      let bgBlock = ID.STONE;

      if (depth === 0) {
        // Top surface block per biome + variant
        switch (biome.biomeId) {
          case 'plains':
            block = biome.variantKey === 'prairie_fleurie' ? ID.MEADOW_GRASS : ID.GRASS;
            bgBlock = ID.DIRT;
            break;
          case 'forest':
            block =
              biome.variantKey === 'foret_sombre_champignons'
                ? ID.MYCELIUM
                : biome.variantKey === 'taiga_sapins'
                  ? ID.PODZOL
                  : ID.GRASS;
            bgBlock = ID.DIRT;
            break;
          case 'desert':
            if (biome.variantKey === 'canyon_badlands') {
              block = ID.RED_SAND;
              bgBlock = ID.TERRACOTTA;
            } else if (biome.variantKey === 'oasis' && surfY >= SEA_LEVEL - 2) {
              block = ID.GRASS;
              bgBlock = ID.SAND;
            } else {
              block = ID.SAND;
              bgBlock = ID.SANDSTONE;
            }
            break;
          case 'alpine':
            block =
              biome.variantKey === 'pics_enneiges_zinc'
                ? ID.SNOW
                : biome.variantKey === 'falaises_gravier'
                  ? ID.GRAVEL
                  : ID.GRASS;
            bgBlock = ID.ANDESITE;
            break;
          case 'swamp':
            block =
              biome.variantKey === 'tourbiere_brumeuse'
                ? ID.PEAT
                : biome.variantKey === 'bassins_argileux'
                  ? ID.CLAY
                  : ID.MUD;
            bgBlock = ID.MUD;
            break;
          case 'jungle':
            block = biome.variantKey === 'clairiere_volcanique' ? ID.MOSS : ID.GRASS;
            bgBlock = ID.DIRT;
            break;
          case 'tundra':
            block = biome.variantKey === 'banquise' ? ID.PACKED_ICE : ID.SNOW;
            bgBlock = ID.PACKED_ICE;
            break;
          case 'volcanic':
            block =
              biome.variantKey === 'coulees_obsidienne'
                ? ID.OBSIDIAN
                : biome.variantKey === 'crateres_magma'
                  ? ID.MAGMA
                  : ID.VOLCANIC_ASH;
            bgBlock = ID.BASALT;
            break;
        }
      } else if (depth < 5) {
        // Sub-surface strata
        if (biome.biomeId === 'desert') {
          if (biome.variantKey === 'canyon_badlands') {
            const band = (wy + Math.floor(this.noiseTerrain.noise2D(wx * 0.04, 0) * 3)) % 5;
            block = [ID.TERRACOTTA, ID.RED_TERRACOTTA, ID.ORANGE_TERRACOTTA, ID.YELLOW_TERRACOTTA, ID.WHITE_TERRACOTTA][
              (band + 5) % 5
            ];
            bgBlock = ID.TERRACOTTA;
          } else {
            block = depth < 3 ? ID.SAND : ID.SANDSTONE;
            bgBlock = ID.SANDSTONE;
          }
        } else if (biome.biomeId === 'alpine') {
          block = biome.variantKey === 'falaises_gravier' ? ID.GRAVEL : ID.ANDESITE;
          bgBlock = ID.ANDESITE;
        } else if (biome.biomeId === 'tundra') {
          block = depth < 2 ? ID.SNOW : ID.PACKED_ICE;
          bgBlock = ID.STONE;
        } else if (biome.biomeId === 'volcanic') {
          block = depth < 3 ? ID.BASALT : ID.SCORIA;
          bgBlock = ID.BASALT;
        } else if (biome.biomeId === 'swamp') {
          block = depth < 3 ? ID.MUD : ID.CLAY;
          bgBlock = ID.MUD;
        } else {
          block = ID.DIRT;
          bgBlock = ID.DIRT;
        }
      } else {
        // Deep stratified rock + Create stones + Ores
        const deep = wy > 142;
        const strata = this.noiseTerrain.noise2D(wx * 0.045, wy * 0.065);
        if (deep) {
          block = wy > 172 ? ID.BASALT : ID.DEEPSLATE;
          bgBlock = ID.DEEPSLATE;
        } else if (biome.biomeId === 'volcanic' && wy < 145) {
          block = strata > 0.2 ? ID.SCORIA : ID.BASALT;
          bgBlock = ID.BASALT;
        } else if (biome.biomeId === 'desert' && biome.variantKey === 'canyon_badlands' && depth < 18) {
          const band = wy % 4;
          block = [ID.TERRACOTTA, ID.ORANGE_TERRACOTTA, ID.RED_TERRACOTTA, ID.YELLOW_TERRACOTTA][band];
          bgBlock = ID.TERRACOTTA;
        } else {
          // Natural geological strata (Andesite, Limestone, Granite, Diorite, Create decorative ores)
          if (strata > 0.45) block = ID.ANDESITE;
          else if (strata > 0.28) block = ID.LIMESTONE;
          else if (strata < -0.48) block = idGranite;
          else if (strata < -0.34) block = idDiorite;
          else if (strata > 0.18 && wy > 118) block = idTuff;
          else block = ID.STONE;
          bgBlock = ID.STONE;
        }

        // Create mineral veins (Crimsite, Asurine, Ochrum, Veridium)
        const vPatch = this.noiseOre.noise2D(wx * 0.07, wy * 0.07);
        if (vPatch > 0.64 && wy > 108) {
          if (wy < 126) block = idVeridium;
          else if (wy < 142) block = idAsurine;
          else if (wy < 158) block = idOchrum;
          else block = idCrimsite;
        }

        // Ore generation (Create Zinc/Copper + Mekanism Tin/Osmium/Uranium/Fluorite/Lead + AE2 Certus)
        const oreN1 = this.noiseOre.noise2D(wx * 0.16 + 10, wy * 0.16);
        const oreN2 = this.noiseOre.noise2D(wx * 0.19 - 25, wy * 0.19 + 40);
        const oreN3 = this.noiseOre.noise2D(wx * 0.22 + 70, wy * 0.22 - 30);
        const oreN4 = this.noiseOre.noise2D(wx * 0.20 - 80, wy * 0.20 + 90);

        const zincBoost = biome.biomeId === 'alpine' ? 0.08 : 0;
        const idTin = tryBlockId('tin_ore');
        const idOsmium = tryBlockId('osmium_ore');
        const idUranium = tryBlockId('uranium_ore');
        const idFluorite = tryBlockId('fluorite_ore');
        const idLead = tryBlockId('lead_ore');
        const idCertus = tryBlockId('certus_quartz_ore');
        const idChargedCertus = tryBlockId('charged_certus_ore');
        const idBuddingCertus = tryBlockId('budding_certus_quartz');

        if (oreN1 > 0.56 && wy > surfY + 5 && wy < 148) {
          block = ID.COAL_ORE;
        } else if (oreN2 > 0.54 && wy > surfY + 8 && wy < 154) {
          block = deep ? idDeepslateCopper : ID.COPPER_ORE;
        } else if (oreN3 > 0.57 - zincBoost && wy > surfY + 10 && wy < 164) {
          block = deep ? idDeepslateZinc : ID.ZINC_ORE;
        } else if (idTin && oreN4 > 0.58 && wy > surfY + 8 && wy < 150) {
          block = idTin;
        } else if (idOsmium && oreN4 < -0.58 && wy > surfY + 12 && wy < 168) {
          block = idOsmium;
        } else if (idLead && oreN1 > 0.48 && oreN4 > 0.44 && wy > 118 && wy < 176) {
          block = idLead;
        } else if (idFluorite && oreN2 > 0.45 && oreN4 < -0.45 && wy > 126 && wy < 180) {
          block = idFluorite;
        } else if (idUranium && oreN3 > 0.46 && oreN4 < -0.48 && wy > 136 && wy < 186) {
          block = idUranium;
        } else if (idCertus && Math.abs(oreN3 - oreN4) > 1.05 && wy > surfY + 10 && wy < 170) {
          block =
            idBuddingCertus && Math.abs(oreN1) > 0.52
              ? idBuddingCertus
              : idChargedCertus && Math.abs(oreN2) > 0.42
                ? idChargedCertus
                : idCertus;
        } else if (oreN1 < -0.58 && wy > surfY + 14 && wy < 170) {
          block = deep ? idDeepslateIron : ID.IRON_ORE;
        } else if (oreN2 < -0.62 && wy > 130 && wy < 182) {
          block = deep ? idDeepslateGold : ID.GOLD_ORE;
        } else if (oreN3 < -0.62 && wy > 140 && wy < 184) {
          block = deep ? idDeepslateRedstone : ID.REDSTONE_ORE;
        } else if (Math.abs(oreN1 + oreN2) > 1.12 && wy > 125 && wy < 175) {
          block = ID.QUARTZ_ORE;
        } else if (oreN1 > 0.68 && oreN2 < -0.52 && wy > 158) {
          block = biome.biomeId === 'alpine' ? idEmerald : ID.DIAMOND_ORE;
        }
      }

      // Cave carving (cheese + worm tunnels)
      if (depth > 4 && wy < WORLD_HEIGHT - 4) {
        const caveA = this.noiseCave.fbm(wx * 0.055, wy * 0.065, 3, 0.5, 2.0);
        const caveB = Math.abs(this.noiseCave.noise2D(wx * 0.032 + 100, wy * 0.045));
        const isCave = caveA > 0.34 || (caveB < 0.055 && depth > 12);
        if (isCave) {
          const idCluster = tryBlockId('certus_quartz_cluster');
          // Underground mechanical oil pockets, deep lava pools, or growing Certus clusters
          if (wy > 175) {
            block = ID.LAVA;
          } else if (wy > 142 && wy < 156 && caveA > 0.48) {
            block = ID.MECHANICAL_OIL;
          } else if (idCluster && caveA > 0.34 && caveA < 0.365 && this.noiseOre.hashInt(wx, wy) < 0.06) {
            block = idCluster;
          } else {
            block = ID.AIR;
          }
        }
      }

      const meta = block === ID.WATER || block === ID.LAVA || block === ID.MECHANICAL_OIL ? 7 << 3 : 0;
      this.setRaw(wx, wy, block, bgBlock, meta);
    }
  }

  private generateStructuresAt(wx: number, surfY: number, biome: SubBiomeInfo): void {
    // Keep immediate spawn pad clear for player & starter workshop
    if (Math.abs(wx) < 12) return;
    if (surfY >= SEA_LEVEL) return;

    const r = this.noiseVariant.hashInt(wx, surfY);

    // AE2 Skystone Meteorite craters with 4 Inscriber Presses chest!
    if (Math.abs(wx) > 26 && Math.abs(wx) % 67 === 0 && r > 0.35) {
      this.stampSkystoneMeteorite(wx, surfY);
      return;
    }

    // Flora & biome-specific props
    if (biome.biomeId === 'plains') {
      if (biome.variantKey === 'collines_moulins' && Math.abs(wx) % 29 === 0 && r > 0.45) {
        this.stampNaturalWindmill(wx, surfY - 1);
        return;
      }
      if (biome.variantKey === 'verger' && r < 0.1) {
        this.stampTree(wx, surfY - 1, ID.OAK_LOG, ID.APPLE_LEAVES, 5);
        return;
      }
      if (r < 0.045) {
        this.stampTree(wx, surfY - 1, ID.OAK_LOG, ID.OAK_LEAVES, 5);
      } else if (biome.variantKey === 'prairie_fleurie' && r < 0.35) {
        const flowers = [ID.DANDELION, ID.POPPY, blockId('red_tulip'), blockId('orange_tulip'), blockId('sunflower')];
        this.setRaw(wx, surfY - 1, flowers[Math.floor(r * 100) % flowers.length], -1);
      } else if (r < 0.25) {
        this.setRaw(wx, surfY - 1, ID.TALL_GRASS, -1);
      }
    } else if (biome.biomeId === 'forest') {
      if (biome.variantKey === 'taiga_sapins' && r < 0.14) {
        this.stampConifer(wx, surfY - 1, ID.SPRUCE_LOG, ID.SPRUCE_LEAVES, 9 + Math.floor(r * 30));
      } else if (biome.variantKey === 'foret_sombre_champignons' && r < 0.12) {
        this.stampGiantMushroom(wx, surfY - 1, r < 0.06 ? ID.RED_MUSHROOM_BLOCK : ID.BROWN_MUSHROOM_BLOCK);
      } else if (r < 0.14) {
        const log = r < 0.04 ? ID.BIRCH_LOG : ID.OAK_LOG;
        const leaves = r < 0.04 ? blockId('birch_leaves') : ID.OAK_LEAVES;
        this.stampTree(wx, surfY - 1, log, leaves, 6);
      } else if (r < 0.3) {
        this.setRaw(wx, surfY - 1, blockId('fern'), -1);
      }
    } else if (biome.biomeId === 'desert') {
      if (biome.variantKey === 'oasis' && r < 0.12) {
        this.stampTree(wx, surfY - 1, ID.JUNGLE_LOG, ID.JUNGLE_LEAVES, 6);
      } else if (r < 0.06) {
        const h = 2 + Math.floor(r * 50) % 3;
        for (let i = 0; i < h; i++) this.setRaw(wx, surfY - 1 - i, ID.CACTUS, -1);
      } else if (r < 0.12) {
        this.setRaw(wx, surfY - 1, ID.DEAD_BUSH, -1);
      }
    } else if (biome.biomeId === 'alpine') {
      if (biome.variantKey === 'prairies_altitude' && r < 0.08) {
        this.stampConifer(wx, surfY - 1, ID.SPRUCE_LOG, ID.SPRUCE_LEAVES, 7);
      }
    } else if (biome.biomeId === 'swamp') {
      if (biome.variantKey === 'mangrove_dense' && r < 0.14) {
        this.stampTree(wx, surfY - 1, ID.MANGROVE_LOG, ID.MANGROVE_LEAVES, 6);
      } else if (r < 0.18) {
        this.setRaw(wx, surfY - 1, blockId('blue_orchid'), -1);
      }
    } else if (biome.biomeId === 'jungle') {
      if (biome.variantKey === 'ruines_envahies' && Math.abs(wx) % 23 === 0 && r > 0.4) {
        this.stampJungleRuin(wx, surfY - 1);
      } else if (biome.variantKey === 'jungle_bambous' && r < 0.18) {
        const h = 5 + (Math.floor(r * 100) % 7);
        for (let i = 0; i < h; i++) this.setRaw(wx, surfY - 1 - i, ID.BAMBOO_BLOCK, -1);
      } else if (r < 0.13) {
        this.stampTree(wx, surfY - 1, ID.JUNGLE_LOG, ID.JUNGLE_LEAVES, 8);
      }
    } else if (biome.biomeId === 'tundra') {
      if (biome.variantKey === 'spires_glace' && r < 0.08) {
        const h = 6 + (Math.floor(r * 100) % 8);
        for (let i = 0; i < h; i++) {
          this.setRaw(wx, surfY - 1 - i, i > h - 3 ? ID.BLUE_ICE : ID.PACKED_ICE, -1);
          if (i < h * 0.5) {
            this.setRaw(wx - 1, surfY - 1 - i, ID.PACKED_ICE, -1);
            this.setRaw(wx + 1, surfY - 1 - i, ID.PACKED_ICE, -1);
          }
        }
      } else if (r < 0.09) {
        this.setRaw(wx, surfY - 1, blockId('frozen_shrub'), -1);
      }
    } else if (biome.biomeId === 'volcanic') {
      if (biome.variantKey === 'geysers_vapeur' && r < 0.08) {
        this.setRaw(wx, surfY, ID.MAGMA, ID.BASALT);
        for (let i = 1; i <= 4; i++) {
          this.setRaw(wx, surfY - i, ID.STEAM_CLOUD, -1, 5 << 3);
        }
      } else if (r < 0.09) {
        this.setRaw(wx, surfY - 1, blockId('crimson_fungus'), -1);
      }
    }
  }

  private stampTree(wx: number, baseY: number, logId: number, leavesId: number, height: number): void {
    for (let y = 0; y < height; y++) {
      this.setRaw(wx, baseY - y, logId, -1);
    }
    for (let dy = -2; dy <= 0; dy++) {
      const r = dy === -2 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        if (dx === 0 && dy === 0) continue;
        this.setRaw(wx + dx, baseY - height + dy + 1, leavesId, -1);
      }
    }
  }

  private stampConifer(wx: number, baseY: number, logId: number, leavesId: number, height: number): void {
    for (let y = 0; y < height; y++) {
      this.setRaw(wx, baseY - y, logId, -1);
      if (y >= 2) {
        const radius = Math.max(0, Math.floor((height - y) / 2.6));
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx !== 0 || y === height - 1) {
            this.setRaw(wx + dx, baseY - y, leavesId, -1);
          }
        }
      }
    }
    this.setRaw(wx, baseY - height, leavesId, -1);
  }

  private stampGiantMushroom(wx: number, baseY: number, capId: number): void {
    for (let y = 0; y < 5; y++) this.setRaw(wx, baseY - y, ID.MUSHROOM_STEM, -1);
    for (let dx = -2; dx <= 2; dx++) {
      this.setRaw(wx + dx, baseY - 5, capId, -1);
      if (Math.abs(dx) <= 1) this.setRaw(wx + dx, baseY - 6, capId, -1);
    }
  }

  private stampJungleRuin(wx: number, baseY: number): void {
    for (let dx = -2; dx <= 2; dx++) {
      this.setRaw(wx + dx, baseY, ID.MOSSY_STONE_BRICKS, ID.MOSSY_STONE_BRICKS);
      for (let y = 1; y <= 3; y++) {
        if (Math.abs(dx) === 2) {
          this.setRaw(wx + dx, baseY - y, ID.MOSSY_STONE_BRICKS, ID.STONE_BRICKS);
        } else {
          this.setRaw(wx + dx, baseY - y, ID.AIR, ID.STONE_BRICKS);
        }
      }
      this.setRaw(wx + dx, baseY - 4, ID.STONE_BRICKS, -1);
    }
    this.setRaw(wx, baseY - 1, ID.CHEST, ID.STONE_BRICKS);
  }

  private stampNaturalWindmill(wx: number, baseY: number): void {
    // Rustic Create Windmill Tower in Windy Hills sub-biome
    for (let y = 0; y < 7; y++) {
      this.setRaw(wx - 1, baseY - y, ID.OAK_PLANKS, ID.OAK_PLANKS);
      this.setRaw(wx, baseY - y, ID.ANDESITE_CASING, ID.OAK_PLANKS);
      this.setRaw(wx + 1, baseY - y, ID.OAK_PLANKS, ID.OAK_PLANKS);
    }
    this.setRaw(wx, baseY - 5, ID.WINDMILL_BEARING, ID.OAK_PLANKS);
    for (let d = 1; d <= 3; d++) {
      this.setRaw(wx - d, baseY - 5, ID.WINDMILL_SAIL, -1);
      this.setRaw(wx + d, baseY - 5, ID.WINDMILL_SAIL, -1);
      this.setRaw(wx, baseY - 5 - d, ID.WINDMILL_SAIL, -1);
      this.setRaw(wx, baseY - 5 + d, ID.WINDMILL_SAIL, -1);
    }
  }

  public stampSkystoneMeteorite(wx: number, surfY: number): void {
    const idSkystone = tryBlockId('skystone');
    const idChest = tryBlockId('meteorite_chest');
    const idBudding = tryBlockId('budding_certus_quartz');
    const idCluster = tryBlockId('certus_quartz_cluster');
    if (!idSkystone || !idChest) return;

    const cy = surfY + 2;
    for (let dy = -5; dy <= 4; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const dist = Math.hypot(dx, dy);
        if (dy < -1 && dist <= 5.2) {
          this.setBlock(wx + dx, cy + dy, ID.AIR, 0, false);
        } else if (dist <= 3.6 && dist >= 1.4) {
          this.setBlock(wx + dx, cy + dy, idSkystone, 0, false);
          this.setBgBlock(wx + dx, cy + dy, idSkystone, false);
        } else if (dist < 1.4) {
          this.setBlock(wx + dx, cy + dy, ID.AIR, 0, false);
          this.setBgBlock(wx + dx, cy + dy, idSkystone, false);
        }
      }
    }
    this.setBlock(wx, cy, idChest, 0, false);
    this.setBgBlock(wx, cy, idSkystone, false);
    if (idBudding) {
      this.setBlock(wx - 1, cy + 1, idBudding, 0, false);
      this.setBlock(wx + 1, cy + 1, idBudding, 0, false);
    }
    if (idCluster) {
      this.setBlock(wx - 1, cy, idCluster, 0, false);
      this.setBlock(wx + 1, cy, idCluster, 0, false);
    }
    const idSkyStairs = tryBlockId('skystone_stairs');
    const idSkySlab = tryBlockId('skystone_hslab');
    if (idSkyStairs) {
      this.setBlock(wx - 4, surfY - 1, idSkyStairs, 0, false);
      this.setBlock(wx + 4, surfY - 1, idSkyStairs, 1, false);
    }
    if (idSkySlab) {
      this.setBlock(wx - 5, surfY - 1, idSkySlab, 0, false);
      this.setBlock(wx + 5, surfY - 1, idSkySlab, 0, false);
    }
  }

  // ============================================================================
  // Block Accessors (Chunk-cached)
  // ============================================================================
  public getChunk(cx: number, cy: number): Chunk | undefined {
    if (cy < 0 || cy >= WORLD_HEIGHT_CHUNKS) return undefined;
    this.ensureColumn(cx);
    return this.chunks.get(World.chunkKey(cx, cy));
  }

  public getBlockId(wx: number, wy: number): number {
    if (wy < 0 || wy >= WORLD_HEIGHT) return ID.AIR;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return ID.AIR;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.fg[ly * CHUNK_SIZE + lx];
  }

  public getBgId(wx: number, wy: number): number {
    if (wy < 0 || wy >= WORLD_HEIGHT) return ID.AIR;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return ID.AIR;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.bg[ly * CHUNK_SIZE + lx];
  }

  public getMeta(wx: number, wy: number): number {
    if (wy < 0 || wy >= WORLD_HEIGHT) return 0;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return 0;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.meta[ly * CHUNK_SIZE + lx];
  }

  public getGlue(wx: number, wy: number): number {
    if (wy < 0 || wy >= WORLD_HEIGHT) return 0;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return 0;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.glue[ly * CHUNK_SIZE + lx];
  }

  public setBlock(wx: number, wy: number, id: number, meta = 0, markModified = true): void {
    if (wy < 0 || wy >= WORLD_HEIGHT) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const idx = ly * CHUNK_SIZE + lx;
    chunk.fg[idx] = id;
    chunk.meta[idx] = meta;
    if (id === ID.AIR) chunk.glue[idx] = 0;
    chunk.dirty = true;
    if (markModified) chunk.modified = true;
  }

  public setBgBlock(wx: number, wy: number, id: number, markModified = true): void {
    if (wy < 0 || wy >= WORLD_HEIGHT) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    chunk.bg[ly * CHUNK_SIZE + lx] = id;
    chunk.dirty = true;
    if (markModified) chunk.modified = true;
  }

  public setMeta(wx: number, wy: number, meta: number): void {
    if (wy < 0 || wy >= WORLD_HEIGHT) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    chunk.meta[ly * CHUNK_SIZE + lx] = meta;
    chunk.dirty = true;
    chunk.modified = true;
  }

  public setGlue(wx: number, wy: number, glued: number): void {
    if (wy < 0 || wy >= WORLD_HEIGHT) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cy);
    if (!chunk) return;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    chunk.glue[ly * CHUNK_SIZE + lx] = glued ? 1 : 0;
    chunk.dirty = true;
    chunk.modified = true;
  }

  // ============================================================================
  // Cellular Fluid Physics (Water, Lava, Mechanical Oil, Steam)
  // ============================================================================
  public stepFluids(centerX: number, centerY: number, radius = 26): void {
    this.fluidTickCounter++;
    const minX = Math.floor(centerX - radius);
    const maxX = Math.floor(centerX + radius);
    const minY = Math.max(1, Math.floor(centerY - radius));
    const maxY = Math.min(WORLD_HEIGHT - 2, Math.floor(centerY + radius));

    // Scan bottom-up for falling fluids
    for (let y = maxY; y >= minY; y--) {
      const dir = (this.fluidTickCounter + y) % 2 === 0 ? 1 : -1;
      for (let i = 0; i <= maxX - minX; i++) {
        const x = dir === 1 ? minX + i : maxX - i;
        const id = this.getBlockId(x, y);
        const def = getBlock(id);
        if (def.shape !== 'fluid') continue;

        const visc = def.fluidViscosity ?? 1;
        if (this.fluidTickCounter % visc !== 0) continue;

        const meta = this.getMeta(x, y);
        const level = Math.max(1, (meta >> 3) & 7);

        // Steam rises and dissipates
        if (id === ID.STEAM_CLOUD) {
          if (this.getBlockId(x, y - 1) === ID.AIR) {
            this.setBlock(x, y, ID.AIR, 0, false);
            if (level > 1) this.setBlock(x, y - 1, ID.STEAM_CLOUD, (level - 1) << 3, false);
          } else {
            this.setBlock(x, y, ID.AIR, 0, false);
          }
          continue;
        }

        // Water + Lava interaction -> Cobblestone / Obsidian + Steam
        const below = this.getBlockId(x, y + 1);
        if ((id === ID.WATER && below === ID.LAVA) || (id === ID.LAVA && below === ID.WATER)) {
          this.setBlock(x, y + 1, id === ID.WATER ? ID.OBSIDIAN : ID.COBBLESTONE, 0, true);
          this.setBlock(x, y, ID.STEAM_CLOUD, 5 << 3, false);
          continue;
        }

        // Fall downward
        if (below === ID.AIR) {
          this.setBlock(x, y + 1, id, 7 << 3, false);
          if (level <= 2) this.setBlock(x, y, ID.AIR, 0, false);
          continue;
        }

        // Spread laterally if level > 1
        if (level > 1) {
          const nextLevel = level - 1;
          const trySide = (sx: number) => {
            const sideId = this.getBlockId(sx, y);
            if (sideId === ID.AIR) {
              this.setBlock(sx, y, id, nextLevel << 3, false);
            } else if ((id === ID.WATER && sideId === ID.LAVA) || (id === ID.LAVA && sideId === ID.WATER)) {
              this.setBlock(sx, y, ID.COBBLESTONE, 0, true);
            } else if (sideId === id) {
              const sLevel = (this.getMeta(sx, y) >> 3) & 7;
              if (sLevel < nextLevel) {
                this.setMeta(sx, y, nextLevel << 3);
              }
            }
          };
          trySide(x + dir);
          trySide(x - dir);
        }
      }
    }
  }

  // ============================================================================
  // Demo Blueprints: Create Factory & Ready-to-Fly Glued Airship
  // ============================================================================
  public buildDemoFactory(originX: number): { x: number; y: number } {
    const sy = this.getSurfaceY(originX);
    // Clear flat stone pad
    for (let dx = -4; dx <= 12; dx++) {
      for (let dy = 1; dy <= 10; dy++) {
        this.setBlock(originX + dx, sy - dy, ID.AIR);
      }
      this.setBlock(originX + dx, sy, ID.STONE_BRICKS);
      this.setBlock(originX + dx, sy + 1, ID.STONE_BRICKS);
    }

    // Windmill tower (left) -> Large Cog -> Small Cog (2x RPM!) -> Shafts -> Mechanical Press & Mixer
    this.setBlock(originX - 2, sy - 1, ID.ANDESITE_CASING);
    this.setBlock(originX - 2, sy - 2, ID.ANDESITE_CASING);
    this.setBlock(originX - 2, sy - 3, ID.WINDMILL_BEARING);
    for (let d = 1; d <= 2; d++) {
      this.setBlock(originX - 2 - d, sy - 3, ID.WINDMILL_SAIL);
      this.setBlock(originX - 2, sy - 3 - d, ID.WINDMILL_SAIL);
    }
    this.setBlock(originX - 1, sy - 3, ID.LARGE_COGWHEEL);
    this.setBlock(originX, sy - 3, ID.COGWHEEL); // 2x RPM gear up!
    this.setBlock(originX + 1, sy - 3, ID.SHAFT);
    this.setBlock(originX + 2, sy - 3, ID.MECHANICAL_PRESS);
    this.setBlock(originX + 2, sy - 1, ID.DEPOT); // Depot beneath Press

    // Mechanical Belt conveyor carrying items
    for (let bx = 3; bx <= 6; bx++) {
      this.setBlock(originX + bx, sy - 1, ID.MECHANICAL_BELT, 0);
    }
    this.setBlock(originX + 3, sy - 3, ID.GEARBOX);
    this.setBlock(originX + 3, sy - 2, ID.SHAFT); // Powers the belt

    // Heated Mechanical Mixer + Basin + Blaze Burner
    this.setBlock(originX + 4, sy - 3, ID.COGWHEEL);
    this.setBlock(originX + 5, sy - 3, ID.MECHANICAL_MIXER);
    this.setBlock(originX + 5, sy - 2, ID.BASIN);
    this.setBlock(originX + 5, sy - 1, ID.BLAZE_BURNER, 4); // Lit!

    // Steam Engine showcase on the right
    this.setBlock(originX + 9, sy - 1, ID.BLAZE_BURNER, 4);
    this.setBlock(originX + 9, sy - 2, ID.FLUID_TANK);
    this.setBlock(originX + 9, sy - 3, ID.FLUID_TANK);
    this.setBlock(originX + 10, sy - 2, ID.STEAM_ENGINE);
    this.setBlock(originX + 11, sy - 2, ID.MECHANICAL_DRILL);

    // Stairs & slabs architectural access
    this.setBlock(originX - 4, sy - 1, ID.OAK_PLANKS_STAIRS, 0);
    this.setBlock(originX - 3, sy - 1, ID.OAK_PLANKS_HSLAB, 0);
    this.setBlock(originX + 7, sy - 1, ID.CHEST);
    this.setBlock(originX + 1, sy - 2, ID.BRASS_LANTERN);

    return { x: originX + 2, y: sy - 2 };
  }

  public buildDemoAirship(originX: number, originY: number): { helmX: number; helmY: number } {
    // Clear sky box for clean glued airship assembly
    for (let dx = -5; dx <= 5; dx++) {
      for (let dy = -5; dy <= 2; dy++) {
        this.setBlock(originX + dx, originY + dy, ID.AIR);
        this.setGlue(originX + dx, originY + dy, 0);
      }
    }

    const placeGlued = (dx: number, dy: number, id: number, meta = 0) => {
      this.setBlock(originX + dx, originY + dy, id, meta);
      this.setGlue(originX + dx, originY + dy, 1);
    };

    // Lower hull keel (brass & oak slabs + stairs)
    placeGlued(-3, 1, ID.OAK_PLANKS_STAIRS, 3);
    placeGlued(-2, 1, ID.LINEAR_CHASSIS);
    placeGlued(-1, 1, ID.AIRSHIP_BALLAST);
    placeGlued(0, 1, ID.LINEAR_CHASSIS);
    placeGlued(1, 1, ID.LINEAR_CHASSIS);
    placeGlued(2, 1, ID.OAK_PLANKS_STAIRS, 2);

    // Main walkable deck
    placeGlued(-3, 0, ID.KINETIC_PROPELLER);
    placeGlued(-2, 0, ID.STEAM_THRUSTER);
    placeGlued(-1, 0, ID.CHEST);
    placeGlued(0, 0, ID.AIRSHIP_HELM); // Pilot helm at center!
    placeGlued(1, 0, ID.BRASS_LANTERN);
    placeGlued(2, 0, ID.BRASS_CASING);
    placeGlued(3, 0, ID.MECHANICAL_DRILL); // Front mining drill works mid-flight!

    // Support struts
    placeGlued(-2, -1, blockId('brass_scaffolding'));
    placeGlued(2, -1, blockId('brass_scaffolding'));

    // Dirigible Balloon Envelope (high buoyancy lift!)
    for (let dx = -3; dx <= 3; dx++) {
      placeGlued(dx, -2, dx % 2 === 0 ? ID.AIRSHIP_BALLOON : ID.BRASS_BALLOON);
    }
    for (let dx = -2; dx <= 2; dx++) {
      placeGlued(dx, -3, ID.AIRSHIP_BALLOON);
    }
    placeGlued(-1, -4, ID.WINDMILL_SAIL);
    placeGlued(0, -4, ID.AIRSHIP_BALLOON);
    placeGlued(1, -4, ID.WINDMILL_SAIL);

    return { helmX: originX, helmY: originY };
  }

  // ============================================================================
  // Serialization for SaveSystem (only modified chunks!)
  // ============================================================================
  public exportModifiedChunks(): SerializedChunk[] {
    const out: SerializedChunk[] = [];
    for (const ch of this.chunks.values()) {
      if (!ch.modified) continue;
      out.push({
        cx: ch.cx,
        cy: ch.cy,
        fg: Array.from(ch.fg),
        bg: Array.from(ch.bg),
        meta: Array.from(ch.meta),
        glue: Array.from(ch.glue),
      });
    }
    return out;
  }

  public importModifiedChunks(saved: SerializedChunk[]): void {
    for (const s of saved) {
      this.ensureColumn(s.cx);
      const key = World.chunkKey(s.cx, s.cy);
      const ch = this.chunks.get(key);
      if (!ch) continue;
      ch.fg.set(s.fg);
      ch.bg.set(s.bg);
      ch.meta.set(s.meta);
      ch.glue.set(s.glue);
      ch.dirty = true;
      ch.modified = true;
    }
  }
}
