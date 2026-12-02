// ============================================================================
// BlockRegistry.ts — Exact 400-Block Registry, Geometry & Procedural Atlas
// ============================================================================

export type BlockCategory =
  | 'natural'
  | 'architectural'
  | 'create'
  | 'functional'
  | 'aeronautics'
  | 'mekanism'
  | 'storage';

export type BlockShape =
  | 'empty'
  | 'full'
  | 'hslab'   // Horizontal slab: meta 0 = bottom, meta 1 = top
  | 'vslab'   // Vertical slab: meta 0 = left, meta 1 = right
  | 'stairs'  // Stairs: meta 0 = bottom-left, 1 = bottom-right, 2 = top-left, 3 = top-right
  | 'plant'
  | 'fluid'
  | 'item';   // Compact processed item / ingot / sheet (can drop on belts/basins or place as crate)

export type TexturePattern =
  | 'air'
  | 'grass_top'
  | 'soil'
  | 'sand'
  | 'stone'
  | 'cobble'
  | 'ore'
  | 'log'
  | 'leaves'
  | 'plant'
  | 'flower'
  | 'planks'
  | 'bricks'
  | 'cut_stone'
  | 'metal'
  | 'glass'
  | 'pillar'
  | 'scaffolding'
  | 'roof'
  | 'casing'
  | 'cog'
  | 'large_cog'
  | 'shaft'
  | 'water_wheel'
  | 'windmill'
  | 'sail'
  | 'steam_engine'
  | 'fluid_tank'
  | 'blaze_burner'
  | 'belt'
  | 'machine_press'
  | 'machine_mixer'
  | 'basin'
  | 'millstone'
  | 'crushing_wheel'
  | 'saw'
  | 'drill'
  | 'deployer'
  | 'funnel'
  | 'pipe'
  | 'airship_helm'
  | 'balloon'
  | 'propeller'
  | 'chassis'
  | 'chest'
  | 'furnace'
  | 'workbench'
  | 'torch'
  | 'lantern'
  | 'fluid'
  | 'ladder'
  | 'door'
  | 'ingot'
  | 'sheet'
  | 'crushed'
  | 'mechanism'
  // Extension patterns for Create+, Aeronautics, Mekanism & AE2/RS
  | 'crystal_cluster'
  | 'meteorite'
  | 'aerofoil'
  | 'wheel'
  | 'borehead'
  | 'energy_cube'
  | 'reactor'
  | 'cable'
  | 'laser'
  | 'me_drive'
  | 'me_terminal'
  | 'inscriber'
  | 'spatial'
  | 'package'
  | 'rail'
  | 'gear_item';

export interface KineticSpec {
  role: 'generator' | 'transmission' | 'machine' | 'logistics' | 'contraption';
  baseRpm?: number;        // Generator RPM
  suCapacity?: number;     // Generator Stress Unit capacity
  suImpact?: number;       // Machine SU consumed per RPM
  gearSize?: 'small' | 'large';
  connectAll?: boolean;    // Gearbox / hub connects in 4 directions
  toggleable?: boolean;    // Clutch / Gearshift / Blaze Burner
}

export interface ContraptionSpec {
  isHelm?: boolean;
  isChassis?: boolean;
  chassisRange?: number;
  lift?: number;           // Upward buoyancy force (balloons, sails)
  thrust?: number;         // Horizontal propulsion (propellers, thrusters)
  ballast?: number;        // Vertical control authority
  drill?: boolean;         // Mines blocks ahead during flight
  storage?: boolean;       // Onboard inventory storage
  // Aeronautics & Offroad extensions
  isAssembler?: boolean;   // Physics Assembler
  isLevitite?: boolean;    // Anti-gravity Levitite block
  isWing?: boolean;        // Aerodynamic lift wing
  isGyro?: boolean;        // Gyroscopic stabilizer
  isBurner?: boolean;      // Hot-air balloon burner boost
  isOffroadWheel?: boolean;// Rover / Truck ground traction tire
  isBorehead?: boolean;    // Wide Tunnel Boring Machine cutter head
}

export interface MekanismBlockSpec {
  role: 'generator' | 'storage' | 'machine' | 'cable' | 'pipe' | 'reactor' | 'multiblock' | 'miner' | 'laser' | 'gear' | 'material';
  fePerTick?: number;      // Positive = generates FE/t, Negative = consumes FE/t
  feCapacity?: number;     // Internal FE buffer
  tier?: 'basic' | 'advanced' | 'elite' | 'ultimate';
  factorySpeed?: number;   // Parallel operations multiplier (1..9)
  gasOutput?: string;
}

export interface StorageBlockSpec {
  role: 'controller' | 'drive' | 'disk' | 'cable' | 'terminal' | 'wireless' | 'quantum' | 'crafter' | 'cpu' | 'bus' | 'inscriber' | 'growth' | 'spatial' | 'press' | 'material';
  capacityBytes?: number;  // Disk / Cell capacity
  channels?: number;       // 8 for standard/glass/covered, 32 for dense
  feDraw?: number;         // Passive FE/AE draw
  wirelessRange?: number;
  craftSpeed?: number;     // Crafter / Co-Processor speed tier
}

export interface BlockDef {
  id: number;
  key: string;
  name: string;
  category: BlockCategory;
  shape: BlockShape;
  solid: boolean;
  transparent: boolean;
  hardness: number;        // Seconds to mine with basic pickaxe (0 = instant, -1 = unbreakable)
  mass: number;            // Weight for airship contraption physics (tons)
  light: number;           // Emitted light 0..15
  fluidViscosity?: number; // Lower = flows faster (1=water, 3=oil, 5=lava)
  color: string;           // Primary hex color
  accent: string;          // Secondary / detail hex color
  pattern: TexturePattern;
  kinetic?: KineticSpec;
  contraption?: ContraptionSpec;
  mekanism?: MekanismBlockSpec;
  storage?: StorageBlockSpec;
  dropId?: number;         // Optional override drop ID (e.g. ores dropping raw/crushed)
}

export const BLOCK_COUNT = 400;
export const TILE_SIZE = 16;
export const ATLAS_COLS = 20;
export const ATLAS_ROWS = 20;

// Deterministic PRNG for procedural textures
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  const cr = Math.max(0, Math.min(255, Math.round(r * factor)));
  const cg = Math.max(0, Math.min(255, Math.round(g * factor)));
  const cb = Math.max(0, Math.min(255, Math.round(b * factor)));
  return `rgb(${cr},${cg},${cb})`;
}

// ============================================================================
// Build all 400 Blocks Deterministically
// ============================================================================

const blocksList: BlockDef[] = [];
const byKey = new Map<string, BlockDef>();

function reg(def: Omit<BlockDef, 'id'>): BlockDef {
  const id = blocksList.length;
  const full: BlockDef = { id, ...def };
  blocksList.push(full);
  byKey.set(full.key, full);
  return full;
}

// ----------------------------------------------------------------------------
// 1. NATURAL BLOCKS: 120 IDs (0..119)
// ----------------------------------------------------------------------------
reg({ key: 'air', name: 'Air', category: 'natural', shape: 'empty', solid: false, transparent: true, hardness: 0, mass: 0, light: 0, color: '#000000', accent: '#000000', pattern: 'air' });

// Soils & Surface (20: IDs 1..20)
const naturalSoils: Array<[string, string, string, string, TexturePattern, number, number]> = [
  ['grass_block', 'Herbe', '#6e4c30', '#4f9c42', 'grass_top', 0.45, 1.0],
  ['meadow_grass', 'Herbe Fleurie', '#6b4d31', '#68b34c', 'grass_top', 0.45, 1.0],
  ['dirt', 'Terre', '#755033', '#5c3c24', 'soil', 0.4, 1.0],
  ['coarse_dirt', 'Terre Stérile', '#69472e', '#82644a', 'soil', 0.45, 1.0],
  ['podzol', 'Podzol', '#634128', '#8c5a2b', 'grass_top', 0.45, 1.0],
  ['mycelium', 'Mycélium', '#664a3b', '#877285', 'grass_top', 0.45, 1.0],
  ['mud', 'Boue', '#3c393d', '#2b282c', 'soil', 0.4, 1.1],
  ['clay', 'Argile', '#9aa2b0', '#7e8694', 'soil', 0.5, 1.2],
  ['sand', 'Sable', '#dbc88e', '#c7b071', 'sand', 0.35, 1.1],
  ['red_sand', 'Sable Rouge', '#be6836', '#9e5125', 'sand', 0.35, 1.1],
  ['sandstone', 'Grès', '#d6c48d', '#b8a165', 'cut_stone', 0.8, 1.5],
  ['red_sandstone', 'Grès Rouge', '#b85f2e', '#94481f', 'cut_stone', 0.8, 1.5],
  ['gravel', 'Gravier', '#807d7b', '#63605e', 'cobble', 0.45, 1.2],
  ['snow_block', 'Neige', '#eaf4f8', '#cde0eb', 'sand', 0.3, 0.5],
  ['ice', 'Glace', '#8ec7f0', '#b8e0fc', 'glass', 0.4, 0.9],
  ['packed_ice', 'Glace Compactée', '#6faee0', '#96ccf5', 'stone', 0.7, 1.1],
  ['blue_ice', 'Glace Bleue', '#508ee0', '#81b7fa', 'stone', 1.1, 1.3],
  ['moss_block', 'Mousse', '#577d34', '#3f6122', 'soil', 0.35, 0.6],
  ['peat', 'Tourbe', '#473626', '#2e2217', 'soil', 0.4, 0.9],
  ['volcanic_ash', 'Cendre Volcanique', '#44454a', '#2f3036', 'sand', 0.35, 0.8],
];
for (const [key, name, color, accent, pattern, hardness, mass] of naturalSoils) {
  reg({ key, name, category: 'natural', shape: 'full', solid: true, transparent: key === 'ice', hardness, mass, light: 0, color, accent, pattern });
}

// Stratified Rocks (22: IDs 21..42)
const naturalRocks: Array<[string, string, string, string, TexturePattern, number, number]> = [
  ['stone', 'Roche', '#7d8085', '#64676b', 'stone', 1.0, 2.0],
  ['cobblestone', 'Pierre Taillée Brute', '#707378', '#525559', 'cobble', 1.1, 2.0],
  ['mossy_cobblestone', 'Pierre Moussue', '#6c736b', '#4e733b', 'cobble', 1.1, 2.0],
  ['granite', 'Granite', '#9c6e5c', '#7c5243', 'stone', 1.1, 2.1],
  ['diorite', 'Diorite', '#cfd1d4', '#9a9da3', 'stone', 1.1, 2.1],
  ['andesite', 'Andésite', '#878b8e', '#6c7073', 'stone', 1.0, 2.0],
  ['deepslate', 'Ardoise Profonde', '#474a52', '#32353d', 'stone', 1.6, 2.5],
  ['cobbled_deepslate', 'Ardoise Concassée', '#43464d', '#292c33', 'cobble', 1.7, 2.5],
  ['tuff', 'Tuf', '#696b64', '#50524c', 'stone', 1.1, 1.9],
  ['calcite', 'Calcite', '#e3e4dc', '#c6c9bc', 'stone', 0.9, 1.8],
  ['dripstone', 'Spéléothème', '#877261', '#695647', 'stone', 1.1, 1.9],
  ['limestone', 'Calcaire (Create)', '#cfc5a7', '#b3a786', 'stone', 0.95, 1.9],
  ['crimsite', 'Crimsite (Create)', '#7d3a3a', '#5c2626', 'stone', 1.3, 2.2],
  ['asurine', 'Asurine (Create)', '#435d73', '#2d4357', 'stone', 1.3, 2.2],
  ['ochrum', 'Ochrum (Create)', '#b09154', '#8c6f38', 'stone', 1.3, 2.2],
  ['veridium', 'Veridium (Create)', '#3e7869', '#2b594d', 'stone', 1.3, 2.2],
  ['scoria', 'Scorie (Create)', '#423935', '#2c2522', 'stone', 1.2, 2.0],
  ['scorchia', 'Scorchia (Create)', '#2c2829', '#1c191a', 'stone', 1.4, 2.2],
  ['basalt', 'Basalte', '#484a52', '#2d2f36', 'pillar', 1.2, 2.3],
  ['smooth_basalt', 'Basalte Lisse', '#3f414a', '#2b2d34', 'stone', 1.2, 2.3],
  ['obsidian', 'Obsidienne', '#1f182b', '#3b2654', 'stone', 4.5, 4.0],
  ['bedrock', 'Bedrock', '#242426', '#101012', 'cobble', -1, 99.0],
];
for (const [key, name, color, accent, pattern, hardness, mass] of naturalRocks) {
  reg({ key, name, category: 'natural', shape: 'full', solid: true, transparent: false, hardness, mass, light: 0, color, accent, pattern });
}

// Terracotta & Magma (8: IDs 43..50)
const naturalTerracotta: Array<[string, string, string, string, number]> = [
  ['terracotta', 'Terre Cuite', '#995c44', '#7d4732', 0],
  ['red_terracotta', 'Terre Cuite Rouge', '#913c2d', '#732c20', 0],
  ['orange_terracotta', 'Terre Cuite Orange', '#a85729', '#8a431b', 0],
  ['yellow_terracotta', 'Terre Cuite Jaune', '#ba8628', '#996b1a', 0],
  ['white_terracotta', 'Terre Cuite Claire', '#d4b4a3', '#b89684', 0],
  ['brown_terracotta', 'Terre Cuite Brune', '#593827', '#422719', 0],
  ['gray_terracotta', 'Terre Cuite Grise', '#6b5e58', '#524742', 0],
  ['magma_block', 'Bloc de Magma', '#3d1c14', '#ff6d1f', 10],
];
for (const [key, name, color, accent, light] of naturalTerracotta) {
  reg({ key, name, category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.9, light, color, accent, pattern: key === 'magma_block' ? 'ore' : 'stone' });
}

// Ores & Mineral Blocks (22: IDs 51..72)
const naturalOres: Array<[string, string, string, string, TexturePattern, number, number]> = [
  ['coal_ore', 'Minerai de Charbon', '#7d8085', '#212226', 'ore', 1.3, 0],
  ['deepslate_coal_ore', 'Charbon Profond', '#474a52', '#17181c', 'ore', 1.8, 0],
  ['copper_ore', 'Minerai de Cuivre', '#7d8085', '#d97241', 'ore', 1.4, 0],
  ['deepslate_copper_ore', 'Cuivre Profond', '#474a52', '#e07a48', 'ore', 1.9, 0],
  ['zinc_ore', 'Minerai de Zinc (Create)', '#7d8085', '#99c9b4', 'ore', 1.4, 0],
  ['deepslate_zinc_ore', 'Zinc Profond', '#474a52', '#a8d9c3', 'ore', 1.9, 0],
  ['iron_ore', 'Minerai de Fer', '#7d8085', '#d9b596', 'ore', 1.5, 0],
  ['deepslate_iron_ore', 'Fer Profond', '#474a52', '#e0bd9d', 'ore', 2.0, 0],
  ['gold_ore', 'Minerai d\'Or', '#7d8085', '#f5c73d', 'ore', 1.7, 0],
  ['deepslate_gold_ore', 'Or Profond', '#474a52', '#ffd24d', 'ore', 2.2, 0],
  ['redstone_ore', 'Minerai de Redstone', '#7d8085', '#e62e2e', 'ore', 1.7, 4],
  ['deepslate_redstone_ore', 'Redstone Profonde', '#474a52', '#ff3838', 'ore', 2.2, 5],
  ['quartz_ore', 'Minerai de Quartz', '#7d8085', '#f2eee4', 'ore', 1.6, 0],
  ['diamond_ore', 'Minerai de Diamant', '#7d8085', '#4ce3e0', 'ore', 2.4, 2],
  ['emerald_ore', 'Minerai d\'Émeraude', '#7d8085', '#2fd466', 'ore', 2.4, 2],
  ['lapis_ore', 'Minerai de Lapis', '#7d8085', '#2a5bd9', 'ore', 1.6, 0],
  ['raw_copper_block', 'Bloc de Cuivre Brut', '#b86137', '#4e9176', 'cobble', 1.8, 0],
  ['raw_zinc_block', 'Bloc de Zinc Brut', '#86b59f', '#648f7b', 'cobble', 1.8, 0],
  ['raw_iron_block', 'Bloc de Fer Brut', '#b59277', '#8f7058', 'cobble', 1.8, 0],
  ['raw_gold_block', 'Bloc d\'Or Brut', '#d9aa2b', '#b58819', 'cobble', 1.9, 0],
  ['coal_block', 'Bloc de Charbon', '#232429', '#141518', 'stone', 1.5, 0],
  ['sulfur_ore', 'Minerai de Soufre', '#484a52', '#e0d646', 'ore', 1.4, 0],
];
for (const [key, name, color, accent, pattern, hardness, light] of naturalOres) {
  reg({ key, name, category: 'natural', shape: 'full', solid: true, transparent: false, hardness, mass: 2.3, light, color, accent, pattern });
}

// Wood Logs & Giant Mushrooms (12: IDs 73..84)
const naturalLogs: Array<[string, string, string, string]> = [
  ['oak_log', 'Bûche de Chêne', '#6e5233', '#4f3820'],
  ['birch_log', 'Bûche de Bouleau', '#dcd9cf', '#3b3935'],
  ['spruce_log', 'Bûche de Sapin', '#45301d', '#2c1d10'],
  ['jungle_log', 'Bûche de Jungle', '#5e4c2b', '#465429'],
  ['acacia_log', 'Bûche d\'Acacia', '#6c665d', '#a65732'],
  ['dark_oak_log', 'Bûche de Chêne Noir', '#3a2a1b', '#24190f'],
  ['mangrove_log', 'Bûche de Mangrove', '#543c2e', '#6e2e2a'],
  ['cherry_log', 'Bûche de Cerisier', '#452b34', '#d68da6'],
  ['bamboo_block', 'Bloc de Bambou', '#6b9c38', '#4d7524'],
  ['mushroom_stem', 'Pied de Champignon Géant', '#d6cfc2', '#bab1a0'],
  ['red_mushroom_block', 'Chapeau Champignon Rouge', '#b8322c', '#e6ddd3'],
  ['brown_mushroom_block', 'Chapeau Champignon Brun', '#8f6948', '#6b4c32'],
];
for (const [key, name, color, accent] of naturalLogs) {
  reg({ key, name, category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 0.75, mass: 0.9, light: 0, color, accent, pattern: 'log' });
}

// Leaves & Plants (35: IDs 85..119)
const naturalLeaves: Array<[string, string, string, string, BlockShape, TexturePattern, boolean, number]> = [
  ['oak_leaves', 'Feuilles de Chêne', '#438030', '#2d5c1e', 'full', 'leaves', true, 0],
  ['birch_leaves', 'Feuilles de Bouleau', '#679941', '#4b752c', 'full', 'leaves', true, 0],
  ['spruce_leaves', 'Aiguilles de Sapin', '#2f573d', '#1f3d29', 'full', 'leaves', true, 0],
  ['jungle_leaves', 'Feuilles de Jungle', '#328c2c', '#1f631b', 'full', 'leaves', true, 0],
  ['acacia_leaves', 'Feuilles d\'Acacia', '#6a822d', '#4c5e1d', 'full', 'leaves', true, 0],
  ['dark_oak_leaves', 'Feuilles de Chêne Noir', '#2a5922', '#1b3d15', 'full', 'leaves', true, 0],
  ['mangrove_leaves', 'Feuilles de Mangrove', '#4c752b', '#325219', 'full', 'leaves', true, 0],
  ['cherry_leaves', 'Fleurs de Cerisier', '#f2a2bf', '#d97398', 'full', 'leaves', true, 0],
  ['apple_leaves', 'Feuilles de Pommier', '#4c8c32', '#d93636', 'full', 'leaves', true, 0],
  ['tall_grass', 'Herbe Haute', '#4f9c3d', '#347026', 'plant', 'plant', false, 0],
  ['fern', 'Fougère', '#3b7d31', '#26591e', 'plant', 'plant', false, 0],
  ['dandelion', 'Pissenlit', '#4a8f36', '#f7d53b', 'plant', 'flower', false, 0],
  ['poppy', 'Coquelicot', '#4a8f36', '#e3322c', 'plant', 'flower', false, 0],
  ['blue_orchid', 'Orchidée Bleue', '#3f8048', '#42b6f5', 'plant', 'flower', false, 0],
  ['allium', 'Allium', '#4a8f36', '#c573eb', 'plant', 'flower', false, 0],
  ['azure_bluet', 'Houstonie Bleue', '#4a8f36', '#e8eef5', 'plant', 'flower', false, 0],
  ['red_tulip', 'Tulipe Rouge', '#468734', '#d92b2b', 'plant', 'flower', false, 0],
  ['orange_tulip', 'Tulipe Orange', '#468734', '#f27f24', 'plant', 'flower', false, 0],
  ['sunflower', 'Tournesol', '#4a8f36', '#ffd026', 'plant', 'flower', false, 0],
  ['berry_bush', 'Buisson à Baies', '#2e6128', '#c92639', 'plant', 'flower', false, 0],
  ['sugar_cane', 'Canne à Sucre', '#7cc257', '#5aa137', 'plant', 'plant', false, 0],
  ['cactus', 'Cactus', '#387d34', '#22521f', 'full', 'pillar', true, 0],
  ['dead_bush', 'Arbuste Mort', '#7d5a35', '#5c3f21', 'plant', 'plant', false, 0],
  ['lily_pad', 'Nénuphar', '#32782e', '#4fa145', 'plant', 'plant', false, 0],
  ['vine', 'Liane', '#377328', '#224f17', 'plant', 'plant', false, 0],
  ['mangrove_roots', 'Racines de Mangrove', '#543c26', '#382616', 'full', 'scaffolding', true, 0],
  ['glowing_moss', 'Mousse Lumineuse', '#488a64', '#82f5b4', 'plant', 'flower', false, 9],
  ['seagrass', 'Algue Marine', '#307d52', '#1d5737', 'plant', 'plant', false, 0],
  ['kelp', 'Varech', '#3f8a36', '#286122', 'plant', 'plant', false, 0],
  ['red_mushroom', 'Champignon Rouge', '#d9cfc5', '#cf302b', 'plant', 'flower', false, 0],
  ['brown_mushroom', 'Champignon Brun', '#c9bfb5', '#876342', 'plant', 'flower', false, 0],
  ['crimson_fungus', 'Champignon Volcanique', '#8a2b2b', '#f26d35', 'plant', 'flower', false, 5],
  ['bamboo_shoot', 'Pousse de Bambou', '#6da33b', '#4d7825', 'plant', 'plant', false, 0],
  ['wheat_crop', 'Blé Doré', '#d4b344', '#a38424', 'plant', 'plant', false, 0],
  ['frozen_shrub', 'Arbuste Gelé', '#739cb5', '#c8e4f5', 'plant', 'plant', false, 0],
];
for (const [key, name, color, accent, shape, pattern, solid, light] of naturalLeaves) {
  reg({ key, name, category: 'natural', shape, solid, transparent: true, hardness: 0.25, mass: 0.25, light, color, accent, pattern });
}

// ----------------------------------------------------------------------------
// 2. ARCHITECTURAL VARIANTS: 160 IDs (120..279)
// 32 Materials × 4 Shapes (Full, Horizontal Slab, Vertical Slab, Stairs) = 128
// ----------------------------------------------------------------------------
const archMaterials: Array<[string, string, string, string, TexturePattern, number, number]> = [
  ['oak_planks', 'Planches de Chêne', '#b58d55', '#8c6838', 'planks', 0.6, 0.7],
  ['spruce_planks', 'Planches de Sapin', '#735131', '#54381e', 'planks', 0.6, 0.7],
  ['birch_planks', 'Planches de Bouleau', '#d9c898', '#b5a272', 'planks', 0.6, 0.7],
  ['jungle_planks', 'Planches de Jungle', '#a87b59', '#825a3d', 'planks', 0.6, 0.7],
  ['dark_oak_planks', 'Planches Chêne Noir', '#4a331d', '#332111', 'planks', 0.65, 0.75],
  ['mangrove_planks', 'Planches de Mangrove', '#783834', '#572421', 'planks', 0.6, 0.7],
  ['cherry_planks', 'Planches de Cerisier', '#e0a4b4', '#bd7e90', 'planks', 0.6, 0.65],
  ['bamboo_planks', 'Planches de Bambou', '#c9b457', '#a18e3b', 'planks', 0.55, 0.55],
  ['stone_bricks', 'Briques de Pierre', '#7d8087', '#585b61', 'bricks', 1.2, 1.9],
  ['mossy_stone_bricks', 'Briques Moussues', '#737d72', '#4c7538', 'bricks', 1.2, 1.9],
  ['cracked_stone_bricks', 'Briques Fissurées', '#74777d', '#45484d', 'bricks', 1.1, 1.8],
  ['smooth_stone', 'Pierre Lisse', '#999ca3', '#7d8087', 'cut_stone', 1.2, 2.0],
  ['cut_andesite', 'Andésite Taillée', '#8d9296', '#6c7075', 'cut_stone', 1.1, 1.9],
  ['cut_limestone', 'Calcaire Taillé', '#d9cfa8', '#b5aa84', 'cut_stone', 1.0, 1.8],
  ['cut_scoria', 'Scorie Taillée', '#4c413d', '#302825', 'cut_stone', 1.2, 2.0],
  ['cut_granite', 'Granite Poli', '#a87663', '#825646', 'cut_stone', 1.1, 2.0],
  ['cut_diorite', 'Diorite Polie', '#d8dade', '#b0b3b8', 'cut_stone', 1.1, 2.0],
  ['deepslate_bricks', 'Briques d\'Ardoise', '#4b4f57', '#2f3238', 'bricks', 1.6, 2.4],
  ['deepslate_tiles', 'Tuiles d\'Ardoise', '#3f424a', '#26282e', 'bricks', 1.6, 2.4],
  ['polished_basalt', 'Basalte Poli', '#555861', '#363840', 'cut_stone', 1.3, 2.2],
  ['bricks', 'Briques d\'Argile', '#9e4c3a', '#c9bfb5', 'bricks', 1.2, 1.8],
  ['cut_sandstone', 'Grès Taillé', '#dfd09c', '#bfae78', 'cut_stone', 0.9, 1.6],
  ['cut_red_sandstone', 'Grès Rouge Taillé', '#c26838', '#994c24', 'cut_stone', 0.9, 1.6],
  ['quartz_block', 'Bloc de Quartz', '#ebe6dc', '#cfc9be', 'cut_stone', 1.0, 1.7],
  ['cut_copper', 'Cuivre Taillé', '#c96f44', '#9c4e2a', 'metal', 1.5, 2.6],
  ['weathered_copper', 'Cuivre Patiné', '#6ca37c', '#4b7a59', 'metal', 1.5, 2.6],
  ['oxidized_copper', 'Cuivre Oxydé', '#4ea894', '#337d6d', 'metal', 1.5, 2.6],
  ['iron_block', 'Bloc de Fer', '#d4d8de', '#9aa0a8', 'metal', 1.8, 3.0],
  ['brass_block', 'Bloc de Laiton', '#e0b143', '#ab7e20', 'metal', 1.8, 3.0],
  ['zinc_block', 'Bloc de Zinc', '#a8cfb8', '#7ba38b', 'metal', 1.6, 2.7],
  ['gold_block', 'Bloc d\'Or', '#fad043', '#c79716', 'metal', 1.7, 3.5],
  ['industrial_steel', 'Acier Industriel', '#58606b', '#383e47', 'metal', 2.0, 3.2],
];

for (const [key, name, color, accent, pattern, hardness, mass] of archMaterials) {
  reg({ key, name, category: 'architectural', shape: 'full', solid: true, transparent: false, hardness, mass, light: 0, color, accent, pattern });
  reg({ key: `${key}_hslab`, name: `Dalle Horiz. ${name}`, category: 'architectural', shape: 'hslab', solid: true, transparent: true, hardness: hardness * 0.85, mass: mass * 0.5, light: 0, color, accent, pattern });
  reg({ key: `${key}_vslab`, name: `Dalle Vert. ${name}`, category: 'architectural', shape: 'vslab', solid: true, transparent: true, hardness: hardness * 0.85, mass: mass * 0.5, light: 0, color, accent, pattern });
  reg({ key: `${key}_stairs`, name: `Escalier ${name}`, category: 'architectural', shape: 'stairs', solid: true, transparent: true, hardness: hardness * 0.9, mass: mass * 0.75, light: 0, color, accent, pattern });
}

// 16 Stained / Industrial Glasses (IDs 248..263)
const glassDefs: Array<[string, string, string, string]> = [
  ['glass', 'Verre Clair', '#cdecf5', '#ffffff'],
  ['framed_glass', 'Verre Industriel Create', '#b8dce8', '#525761'],
  ['white_glass', 'Verre Blanc', '#f0f4f7', '#ffffff'],
  ['light_gray_glass', 'Verre Gris Clair', '#bdc5cc', '#dfe5eb'],
  ['gray_glass', 'Verre Gris', '#7c858f', '#a6aeb8'],
  ['black_glass', 'Verre Fumé', '#343942', '#5b6370'],
  ['red_glass', 'Verre Rouge', '#e05353', '#ff9e9e'],
  ['orange_glass', 'Verre Orange', '#eb8d44', '#ffc594'],
  ['yellow_glass', 'Verre Jaune', '#ebd554', '#fff3a8'],
  ['lime_glass', 'Verre Citron', '#8de048', '#c6ff94'],
  ['green_glass', 'Verre Vert', '#449e58', '#8ce09e'],
  ['cyan_glass', 'Verre Cyan', '#42b8c7', '#94eef7'],
  ['light_blue_glass', 'Verre Bleu Clair', '#6bc0f2', '#b8e4ff'],
  ['blue_glass', 'Verre Bleu', '#496fe0', '#96b1ff'],
  ['purple_glass', 'Verre Violet', '#9a59d9', '#cfa3fa'],
  ['magenta_glass', 'Verre Magenta', '#d95bb1', '#ffa3e2'],
];
for (const [key, name, color, accent] of glassDefs) {
  reg({ key, name, category: 'architectural', shape: 'full', solid: true, transparent: true, hardness: 0.35, mass: 0.6, light: 0, color, accent, pattern: 'glass' });
}

// 16 Architectural Specialties (IDs 264..279)
const archSpecials: Array<[string, string, string, string, BlockShape, TexturePattern, number, number]> = [
  ['andesite_pillar', 'Pilier d\'Andésite', '#8b9094', '#65696e', 'full', 'pillar', 1.1, 1.8],
  ['limestone_pillar', 'Pilier de Calcaire', '#d9cfa8', '#b0a47d', 'full', 'pillar', 1.0, 1.7],
  ['quartz_pillar', 'Pilier de Quartz', '#eeeae0', '#cbc4b6', 'full', 'pillar', 1.0, 1.7],
  ['brass_scaffolding', 'Échafaudage Laiton', '#d6a43c', '#8c651c', 'full', 'scaffolding', 0.4, 0.35],
  ['copper_scaffolding', 'Échafaudage Cuivre', '#c96f44', '#854223', 'full', 'scaffolding', 0.4, 0.35],
  ['andesite_scaffolding', 'Échafaudage Andésite', '#8a9196', '#565c61', 'full', 'scaffolding', 0.4, 0.35],
  ['iron_grate', 'Grille Industrielle', '#6c7480', '#3d424a', 'full', 'scaffolding', 1.0, 0.7],
  ['copper_shingles', 'Bardeaux de Cuivre', '#c96d42', '#709c7b', 'full', 'roof', 1.2, 1.4],
  ['copper_shingles_hslab', 'Dalle Bardeaux Cuivre', '#c96d42', '#709c7b', 'hslab', 'roof', 1.0, 0.7],
  ['copper_shingles_stairs', 'Escalier Bardeaux Cuivre', '#c96d42', '#709c7b', 'stairs', 'roof', 1.1, 1.0],
  ['terracotta_roof', 'Tuiles Terre Cuite', '#b85739', '#8a3922', 'full', 'roof', 1.0, 1.5],
  ['terracotta_roof_stairs', 'Escalier Tuiles', '#b85739', '#8a3922', 'stairs', 'roof', 1.0, 1.1],
  ['checkered_tiles', 'Damier Industriel', '#d9d9de', '#3c4047', 'full', 'bricks', 1.1, 1.6],
  ['reinforced_obsidian', 'Obsidienne Renforcée', '#2a2238', '#d4a243', 'full', 'casing', 5.0, 4.5],
  ['brass_girder', 'Poutrelle en Laiton', '#cc9935', '#785513', 'full', 'scaffolding', 1.3, 1.1],
  ['metal_girder', 'Poutrelle Métallique', '#59616e', '#323842', 'full', 'scaffolding', 1.3, 1.2],
];
for (const [key, name, color, accent, shape, pattern, hardness, mass] of archSpecials) {
  reg({ key, name, category: 'architectural', shape, solid: true, transparent: shape !== 'full' || pattern === 'scaffolding', hardness, mass, light: 0, color, accent, pattern });
}

// ----------------------------------------------------------------------------
// 3. CREATE MECHANICAL & LOGISTICS BLOCKS: 70 IDs (280..349)
// ----------------------------------------------------------------------------
// Generators (10: IDs 280..289)
reg({ key: 'water_wheel', name: 'Roue à Eau', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 0.9, mass: 1.4, light: 0, color: '#9c7244', accent: '#694a28', pattern: 'water_wheel', kinetic: { role: 'generator', baseRpm: 16, suCapacity: 256, connectAll: true } });
reg({ key: 'large_water_wheel', name: 'Grande Roue à Eau', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 2.2, light: 0, color: '#8a6238', accent: '#c99738', pattern: 'water_wheel', kinetic: { role: 'generator', baseRpm: 8, suCapacity: 512, connectAll: true } });
reg({ key: 'windmill_bearing', name: 'Roulement d\'Éolienne', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.5, light: 0, color: '#a87d46', accent: '#d9a441', pattern: 'windmill', kinetic: { role: 'generator', baseRpm: 12, suCapacity: 512, connectAll: true } });
reg({ key: 'windmill_sail', name: 'Voile d\'Éolienne', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.4, mass: 0.25, light: 0, color: '#efe9d8', accent: '#8f693c', pattern: 'sail', contraption: { lift: 3.2 } });
reg({ key: 'sail_frame', name: 'Cadre de Voile', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 0.4, mass: 0.2, light: 0, color: '#a37b4b', accent: '#6e4e2a', pattern: 'scaffolding', contraption: { lift: 1.8 } });
reg({ key: 'steam_engine', name: 'Moteur à Vapeur', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.8, light: 0, color: '#d49d3b', accent: '#c46a3b', pattern: 'steam_engine', kinetic: { role: 'generator', baseRpm: 64, suCapacity: 4096, connectAll: true } });
reg({ key: 'fluid_tank', name: 'Réservoir de Fluide', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.2, mass: 1.6, light: 0, color: '#c46f43', accent: '#75b7db', pattern: 'fluid_tank', kinetic: { role: 'logistics' } });
reg({ key: 'blaze_burner', name: 'Brûleur de Blaze', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 14, color: '#454042', accent: '#ff8a1f', pattern: 'blaze_burner', kinetic: { role: 'logistics', toggleable: true } });
reg({ key: 'hand_crank', name: 'Manivelle', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 0, color: '#9c7244', accent: '#757d85', pattern: 'shaft', kinetic: { role: 'generator', baseRpm: 32, suCapacity: 256, connectAll: true, toggleable: true } });
reg({ key: 'creative_motor', name: 'Moteur Créatif', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.5, light: 8, color: '#7b48a8', accent: '#e0b143', pattern: 'steam_engine', kinetic: { role: 'generator', baseRpm: 64, suCapacity: 16384, connectAll: true } });

// Transmission (15: IDs 290..304)
reg({ key: 'shaft', name: 'Arbre de Transmission', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.5, light: 0, color: '#8d969e', accent: '#5d656e', pattern: 'shaft', kinetic: { role: 'transmission', suImpact: 0 } });
reg({ key: 'cogwheel', name: 'Engrenage (Petit)', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.6, light: 0, color: '#b5884c', accent: '#7d858c', pattern: 'cog', kinetic: { role: 'transmission', gearSize: 'small', connectAll: true, suImpact: 0 } });
reg({ key: 'large_cogwheel', name: 'Grand Engrenage', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.9, light: 0, color: '#a3773c', accent: '#d9a441', pattern: 'large_cog', kinetic: { role: 'transmission', gearSize: 'large', connectAll: true, suImpact: 0 } });
reg({ key: 'gearbox', name: 'Boîte de Vitesses 90°', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.2, light: 0, color: '#8f6b43', accent: '#7a828a', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, suImpact: 0 } });
reg({ key: 'vertical_gearbox', name: 'Boîte Vitesses Verticale', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.2, light: 0, color: '#7d5c38', accent: '#99a3ad', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, suImpact: 0 } });
reg({ key: 'clutch', name: 'Embrayage (Clutch)', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.1, light: 0, color: '#87633d', accent: '#d9483b', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, toggleable: true, suImpact: 0 } });
reg({ key: 'gearshift', name: 'Inverseur (Gearshift)', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.1, light: 0, color: '#87633d', accent: '#44b8d9', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, toggleable: true, suImpact: 0 } });
reg({ key: 'chain_drive', name: 'Transmission par Chaîne', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.1, light: 0, color: '#6b7078', accent: '#9e7647', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, suImpact: 0 } });
reg({ key: 'adjustable_chain_gearshift', name: 'Chaîne à Ratio Variable', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.2, light: 0, color: '#6b7078', accent: '#d9a441', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, toggleable: true, suImpact: 0 } });
reg({ key: 'mechanical_belt', name: 'Tapis Roulant / Courroie', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.6, mass: 0.8, light: 0, color: '#2b2e36', accent: '#5a6170', pattern: 'belt', kinetic: { role: 'transmission', connectAll: true, suImpact: 0.5 } });
reg({ key: 'belt_pulley', name: 'Poulie de Courroie', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.8, mass: 1.0, light: 0, color: '#393d47', accent: '#d9a441', pattern: 'belt', kinetic: { role: 'transmission', connectAll: true, suImpact: 0.5 } });
reg({ key: 'speed_controller', name: 'Contrôleur de Vitesse', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.5, light: 0, color: '#d4a03b', accent: '#6b4d27', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, toggleable: true, suImpact: 1 } });
reg({ key: 'flywheel', name: 'Volant d\'Inertie', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.4, mass: 2.5, light: 0, color: '#d9a73b', accent: '#8c6419', pattern: 'large_cog', kinetic: { role: 'transmission', connectAll: true, suImpact: 0 } });
reg({ key: 'stressometer', name: 'Stressomètre (SU)', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.0, light: 0, color: '#8f6b43', accent: '#e3554b', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, suImpact: 0 } });
reg({ key: 'speedometer', name: 'Tachymètre (RPM)', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.0, light: 0, color: '#8f6b43', accent: '#59c97a', pattern: 'casing', kinetic: { role: 'transmission', connectAll: true, suImpact: 0 } });

// Processing Machines & Automation (20: IDs 305..324)
reg({ key: 'mechanical_press', name: 'Presse Mécanique', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 2.0, light: 0, color: '#7c828a', accent: '#3d424a', pattern: 'machine_press', kinetic: { role: 'machine', connectAll: true, suImpact: 8 } });
reg({ key: 'mechanical_mixer', name: 'Mélangeur Mécanique', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.9, light: 0, color: '#8f6c43', accent: '#d9a441', pattern: 'machine_mixer', kinetic: { role: 'machine', connectAll: true, suImpact: 6 } });
reg({ key: 'basin', name: 'Bassin de Mélange', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.0, mass: 1.4, light: 0, color: '#61666e', accent: '#3e4247', pattern: 'basin', kinetic: { role: 'logistics' } });
reg({ key: 'depot', name: 'Dépôt d\'Objets', category: 'create', shape: 'hslab', solid: true, transparent: true, hardness: 0.8, mass: 0.9, light: 0, color: '#7d838c', accent: '#9e7647', pattern: 'basin', kinetic: { role: 'logistics' } });
reg({ key: 'millstone', name: 'Meule Mécanique', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 2.0, light: 0, color: '#9c9e99', accent: '#8c653a', pattern: 'millstone', kinetic: { role: 'machine', connectAll: true, suImpact: 4 } });
reg({ key: 'crushing_wheel', name: 'Roue de Broyage', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 2.4, light: 0, color: '#8a8e94', accent: '#d9a441', pattern: 'crushing_wheel', kinetic: { role: 'machine', connectAll: true, suImpact: 8 } });
reg({ key: 'mechanical_saw', name: 'Scie Mécanique', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 1.6, light: 0, color: '#8c673e', accent: '#cfd6de', pattern: 'saw', kinetic: { role: 'machine', connectAll: true, suImpact: 4 }, contraption: { drill: true } });
reg({ key: 'mechanical_drill', name: 'Foreuse Mécanique', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.2, mass: 1.9, light: 0, color: '#767c85', accent: '#dce3eb', pattern: 'drill', kinetic: { role: 'machine', connectAll: true, suImpact: 4 }, contraption: { drill: true } });
reg({ key: 'mechanical_harvester', name: 'Moissonneuse Mécanique', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.9, mass: 1.2, light: 0, color: '#8f6c43', accent: '#c7cfd6', pattern: 'saw', kinetic: { role: 'machine', connectAll: true, suImpact: 2 } });
reg({ key: 'mechanical_plough', name: 'Charrue Mécanique', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.9, mass: 1.2, light: 0, color: '#6b717a', accent: '#8f6c43', pattern: 'drill', kinetic: { role: 'machine', connectAll: true, suImpact: 2 } });
reg({ key: 'deployer', name: 'Déployeur', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.6, light: 0, color: '#d4a03b', accent: '#d9b589', pattern: 'deployer', kinetic: { role: 'machine', connectAll: true, suImpact: 4 } });
reg({ key: 'mechanical_arm', name: 'Bras Mécanique', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.7, light: 0, color: '#d9a441', accent: '#545a63', pattern: 'deployer', kinetic: { role: 'machine', connectAll: true, suImpact: 4 } });
reg({ key: 'encased_fan', name: 'Ventilateur Caréné', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.3, light: 0, color: '#8a6842', accent: '#b8c3cc', pattern: 'propeller', kinetic: { role: 'machine', connectAll: true, suImpact: 2 }, contraption: { thrust: 3.5 } });
reg({ key: 'spout', name: 'Bec Verseur (Spout)', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.0, mass: 1.2, light: 0, color: '#c46c41', accent: '#75b7db', pattern: 'funnel', kinetic: { role: 'logistics' } });
reg({ key: 'item_drain', name: 'Drain de Fluide', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.0, mass: 1.2, light: 0, color: '#b5633a', accent: '#4d535c', pattern: 'basin', kinetic: { role: 'logistics' } });
reg({ key: 'mechanical_crafter', name: 'Établi Mécanique', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.6, light: 0, color: '#d4a03b', accent: '#734f27', pattern: 'workbench', kinetic: { role: 'machine', connectAll: true, suImpact: 2 } });
reg({ key: 'weighted_ejector', name: 'Éjecteur à Ressort', category: 'create', shape: 'hslab', solid: true, transparent: true, hardness: 1.0, mass: 1.2, light: 0, color: '#6b7078', accent: '#d9a441', pattern: 'basin', kinetic: { role: 'machine', connectAll: true, suImpact: 2 } });
reg({ key: 'storage_interface', name: 'Interface Stockage Mobile', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.3, light: 0, color: '#7c828a', accent: '#d9a441', pattern: 'funnel', kinetic: { role: 'logistics' }, contraption: { storage: true } });
reg({ key: 'mechanical_roller', name: 'Rouleau Compresseur', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 1.2, mass: 2.1, light: 0, color: '#69707a', accent: '#b58d55', pattern: 'millstone', kinetic: { role: 'machine', connectAll: true, suImpact: 4 } });
reg({ key: 'steam_whistle', name: 'Sifflet à Vapeur', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.5, light: 0, color: '#e0b143', accent: '#c96f44', pattern: 'pipe', kinetic: { role: 'logistics', toggleable: true } });

// Logistics & Fluid Pipes (12: IDs 325..336)
reg({ key: 'andesite_funnel', name: 'Entonnoir Andésite', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.6, light: 0, color: '#82878f', accent: '#3c4047', pattern: 'funnel', kinetic: { role: 'logistics' } });
reg({ key: 'brass_funnel', name: 'Entonnoir Laiton (Filtre)', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.7, light: 0, color: '#d9a441', accent: '#4a3519', pattern: 'funnel', kinetic: { role: 'logistics' } });
reg({ key: 'andesite_tunnel', name: 'Tunnel Andésite', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 0.8, mass: 0.8, light: 0, color: '#797e85', accent: '#2f3238', pattern: 'funnel', kinetic: { role: 'logistics' } });
reg({ key: 'brass_tunnel', name: 'Tunnel Laiton (Tri)', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 0.9, mass: 0.9, light: 0, color: '#d49f3b', accent: '#2f3238', pattern: 'funnel', kinetic: { role: 'logistics' } });
reg({ key: 'chute', name: 'Goulotte (Chute)', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.6, light: 0, color: '#585f69', accent: '#363b42', pattern: 'pipe', kinetic: { role: 'logistics' } });
reg({ key: 'smart_chute', name: 'Goulotte Intelligente', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.7, light: 0, color: '#d9a441', accent: '#363b42', pattern: 'pipe', kinetic: { role: 'logistics' } });
reg({ key: 'fluid_pipe', name: 'Tuyau de Fluide', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.6, light: 0, color: '#c97044', accent: '#8f4926', pattern: 'pipe', kinetic: { role: 'logistics' } });
reg({ key: 'mechanical_pump', name: 'Pompe Mécanique', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.9, mass: 0.9, light: 0, color: '#c97044', accent: '#d9a441', pattern: 'pipe', kinetic: { role: 'machine', connectAll: true, suImpact: 4 } });
reg({ key: 'fluid_valve', name: 'Vanne de Fluide', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.7, light: 0, color: '#b86239', accent: '#d9483b', pattern: 'pipe', kinetic: { role: 'logistics', toggleable: true } });
reg({ key: 'item_vault', name: 'Coffre-Fort Industriel', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 0, color: '#39404a', accent: '#d49f3b', pattern: 'casing', kinetic: { role: 'logistics' }, contraption: { storage: true } });
reg({ key: 'redstone_link', name: 'Liaison Redstone', category: 'create', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 5, color: '#d9a441', accent: '#e63939', pattern: 'lantern', kinetic: { role: 'logistics', toggleable: true } });
reg({ key: 'display_board', name: 'Panneau d\'Affichage', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 0.9, light: 4, color: '#262b33', accent: '#e0b143', pattern: 'casing', kinetic: { role: 'machine', connectAll: true, suImpact: 1 } });

// Contraptions, Chassis & Flying Vehicles (13: IDs 337..349)
reg({ key: 'airship_helm', name: 'Poste de Pilotage (Dirigeable)', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.8, light: 6, color: '#8f5d2c', accent: '#f2c14e', pattern: 'airship_helm', kinetic: { role: 'contraption', connectAll: true }, contraption: { isHelm: true, lift: 6, thrust: 4, ballast: 6 } });
reg({ key: 'airship_balloon', name: 'Ballon de Dirigeable', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.4, mass: 0.2, light: 0, color: '#e8d8b7', accent: '#b84237', pattern: 'balloon', contraption: { lift: 12 } });
reg({ key: 'brass_balloon', name: 'Ballon Blindé Laiton', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.8, mass: 0.4, light: 0, color: '#d9a441', accent: '#754d17', pattern: 'balloon', contraption: { lift: 18 } });
reg({ key: 'kinetic_propeller', name: 'Hélice Cinétique', category: 'create', shape: 'full', solid: true, transparent: true, hardness: 0.9, mass: 0.9, light: 0, color: '#d49f3b', accent: '#dce4eb', pattern: 'propeller', kinetic: { role: 'contraption', connectAll: true, suImpact: 2 }, contraption: { thrust: 11 } });
reg({ key: 'steam_thruster', name: 'Propulseur à Vapeur', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 8, color: '#c46c41', accent: '#f5b042', pattern: 'steam_engine', kinetic: { role: 'contraption', connectAll: true }, contraption: { thrust: 18, lift: 5 } });
reg({ key: 'airship_ballast', name: 'Ballast d\'Altitude', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.1, light: 0, color: '#536270', accent: '#d9a441', pattern: 'fluid_tank', contraption: { ballast: 10, lift: 4 } });
reg({ key: 'linear_chassis', name: 'Châssis Linéaire', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.8, mass: 0.8, light: 0, color: '#9c774a', accent: '#87c45e', pattern: 'chassis', contraption: { isChassis: true, chassisRange: 4 } });
reg({ key: 'radial_chassis', name: 'Châssis Radial', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.8, mass: 0.8, light: 0, color: '#8f693e', accent: '#d9a441', pattern: 'chassis', contraption: { isChassis: true, chassisRange: 5 } });
reg({ key: 'mechanical_bearing', name: 'Roulement Mécanique', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.3, light: 0, color: '#8f6b43', accent: '#858d96', pattern: 'windmill', kinetic: { role: 'contraption', connectAll: true, suImpact: 2 } });
reg({ key: 'mechanical_piston', name: 'Piston Mécanique', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.4, light: 0, color: '#9c774a', accent: '#767d85', pattern: 'machine_press', kinetic: { role: 'contraption', connectAll: true, suImpact: 2 } });
reg({ key: 'andesite_casing', name: 'Caisson d\'Andésite', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 0.9, light: 0, color: '#8f6e48', accent: '#7c828a', pattern: 'casing' });
reg({ key: 'brass_casing', name: 'Caisson de Laiton', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.1, light: 0, color: '#785028', accent: '#e0b143', pattern: 'casing' });
reg({ key: 'copper_casing', name: 'Caisson de Cuivre', category: 'create', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.0, light: 0, color: '#a86743', accent: '#d47c4c', pattern: 'casing' });

// ----------------------------------------------------------------------------
// 4. FUNCTIONAL BLOCKS, FLUIDS & PROCESSED MATERIALS: 50 IDs (350..399)
// ----------------------------------------------------------------------------
// Storage & Stations (15: IDs 350..364)
reg({ key: 'chest', name: 'Coffre', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.8, mass: 0.8, light: 0, color: '#a8793e', accent: '#362717', pattern: 'chest', contraption: { storage: true } });
reg({ key: 'barrel', name: 'Tonneau', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.8, mass: 0.8, light: 0, color: '#8c653b', accent: '#4d4f54', pattern: 'chest', contraption: { storage: true } });
reg({ key: 'furnace', name: 'Four', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 2.0, light: 6, color: '#757980', accent: '#f27824', pattern: 'furnace' });
reg({ key: 'blast_furnace', name: 'Haut-Fourneau', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.4, light: 8, color: '#545861', accent: '#ff8e2b', pattern: 'furnace' });
reg({ key: 'crafting_table', name: 'Établi', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.7, mass: 0.9, light: 0, color: '#a87843', accent: '#614122', pattern: 'workbench' });
reg({ key: 'anvil', name: 'Enclume', category: 'functional', shape: 'hslab', solid: true, transparent: true, hardness: 2.0, mass: 4.0, light: 0, color: '#45484f', accent: '#27292e', pattern: 'metal' });
reg({ key: 'smithing_table', name: 'Table de Forgeron', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.5, light: 0, color: '#4a363c', accent: '#6e7682', pattern: 'workbench' });
reg({ key: 'stonecutter', name: 'Tailleur de Pierre', category: 'functional', shape: 'hslab', solid: true, transparent: true, hardness: 1.1, mass: 1.4, light: 0, color: '#878b91', accent: '#d2dae3', pattern: 'saw' });
reg({ key: 'enchanting_table', name: 'Table d\'Enchantement', category: 'functional', shape: 'hslab', solid: true, transparent: true, hardness: 2.5, mass: 2.5, light: 7, color: '#2b2038', accent: '#d93838', pattern: 'casing' });
reg({ key: 'bookshelf', name: 'Bibliothèque', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.6, mass: 0.8, light: 0, color: '#a8814c', accent: '#9e3535', pattern: 'workbench' });
reg({ key: 'bed', name: 'Lit', category: 'functional', shape: 'hslab', solid: true, transparent: true, hardness: 0.3, mass: 0.5, light: 0, color: '#c93838', accent: '#ebe6dc', pattern: 'planks' });
reg({ key: 'ladder', name: 'Échelle', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.3, mass: 0.2, light: 0, color: '#a87c45', accent: '#75532a', pattern: 'ladder' });
reg({ key: 'wooden_door', name: 'Porte en Bois', category: 'functional', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.5, light: 0, color: '#9c6e3b', accent: '#543819', pattern: 'door' });
reg({ key: 'brass_door', name: 'Porte en Laiton', category: 'functional', shape: 'full', solid: false, transparent: true, hardness: 1.0, mass: 0.9, light: 0, color: '#d4a03b', accent: '#7a5615', pattern: 'door' });
reg({ key: 'trapdoor', name: 'Trappe', category: 'functional', shape: 'hslab', solid: true, transparent: true, hardness: 0.6, mass: 0.3, light: 0, color: '#9c6f3e', accent: '#614222', pattern: 'scaffolding' });

// Lighting & Redstone (15: IDs 365..379)
reg({ key: 'torch', name: 'Torche', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.1, mass: 0.05, light: 14, color: '#8a6032', accent: '#ffba3b', pattern: 'torch' });
reg({ key: 'soul_torch', name: 'Torche d\'Âme', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.1, mass: 0.05, light: 12, color: '#5c4b42', accent: '#42e0f5', pattern: 'torch' });
reg({ key: 'lantern', name: 'Lanterne', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 15, color: '#454a52', accent: '#ffd059', pattern: 'lantern' });
reg({ key: 'brass_lantern', name: 'Lanterne en Laiton', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.6, mass: 0.35, light: 15, color: '#d9a441', accent: '#fff0a8', pattern: 'lantern' });
reg({ key: 'redstone_lamp', name: 'Lampe de Redstone', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.6, mass: 1.0, light: 15, color: '#f2c86b', accent: '#754e28', pattern: 'casing' });
reg({ key: 'glowstone', name: 'Pierre Lumineuse', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.4, mass: 1.1, light: 15, color: '#f5d273', accent: '#bd8d31', pattern: 'cobble' });
reg({ key: 'sea_lantern', name: 'Lanterne Aquatique', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.5, mass: 1.1, light: 15, color: '#b5f0eb', accent: '#5fa8a8', pattern: 'cut_stone' });
reg({ key: 'lever', name: 'Levier', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.3, mass: 0.15, light: 0, color: '#757980', accent: '#a87c45', pattern: 'torch', kinetic: { role: 'logistics', toggleable: true } });
reg({ key: 'redstone_dust', name: 'Poudre de Redstone', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.1, mass: 0.05, light: 4, color: '#d92626', accent: '#ff6666', pattern: 'crushed' });
reg({ key: 'redstone_torch', name: 'Torche de Redstone', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.1, mass: 0.05, light: 9, color: '#8a6032', accent: '#ff2b2b', pattern: 'torch' });
reg({ key: 'redstone_repeater', name: 'Répéteur Redstone', category: 'functional', shape: 'hslab', solid: true, transparent: true, hardness: 0.3, mass: 0.4, light: 3, color: '#999da3', accent: '#e03131', pattern: 'cut_stone' });
reg({ key: 'piston', name: 'Piston', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.9, mass: 1.5, light: 0, color: '#7d8187', accent: '#b58b52', pattern: 'machine_press' });
reg({ key: 'tnt', name: 'TNT', category: 'functional', shape: 'full', solid: true, transparent: false, hardness: 0.2, mass: 0.9, light: 0, color: '#cf342b', accent: '#ebe6dc', pattern: 'bricks' });
reg({ key: 'campfire', name: 'Feu de Camp', category: 'functional', shape: 'hslab', solid: false, transparent: true, hardness: 0.5, mass: 0.5, light: 15, color: '#6e4c2a', accent: '#ff8c26', pattern: 'blaze_burner' });
reg({ key: 'sign', name: 'Panneau', category: 'functional', shape: 'plant', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 0, color: '#b58d55', accent: '#75532a', pattern: 'planks' });

// Fluids with Cellular Physics (5: IDs 380..384)
reg({ key: 'water', name: 'Eau', category: 'functional', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: 1.0, light: 0, fluidViscosity: 1, color: '#2b7fd4', accent: '#62b3fa', pattern: 'fluid' });
reg({ key: 'lava', name: 'Lave', category: 'functional', shape: 'fluid', solid: false, transparent: false, hardness: 0, mass: 2.5, light: 15, fluidViscosity: 4, color: '#f05a19', accent: '#ffc338', pattern: 'fluid' });
reg({ key: 'mechanical_oil', name: 'Huile Mécanique', category: 'functional', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: 0.9, light: 0, fluidViscosity: 2, color: '#292421', accent: '#54493b', pattern: 'fluid' });
reg({ key: 'liquid_brass', name: 'Laiton Liquide', category: 'functional', shape: 'fluid', solid: false, transparent: false, hardness: 0, mass: 2.8, light: 12, fluidViscosity: 3, color: '#e6a82e', accent: '#fff08a', pattern: 'fluid' });
reg({ key: 'steam_cloud', name: 'Vapeur Sous Pression', category: 'functional', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: -0.5, light: 0, fluidViscosity: 1, color: '#dce6ed', accent: '#ffffff', pattern: 'fluid' });

// Create Processed Materials / Ingots / Sheets / Mechanisms (15: IDs 385..399)
reg({ key: 'andesite_alloy', name: 'Alliage d\'Andésite', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.5, light: 0, color: '#9ca8a3', accent: '#6d7873', pattern: 'ingot' });
reg({ key: 'iron_ingot', name: 'Lingot de Fer', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 0, color: '#dfe4eb', accent: '#9ba3ad', pattern: 'ingot' });
reg({ key: 'copper_ingot', name: 'Lingot de Cuivre', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 0, color: '#e37e4b', accent: '#a84f25', pattern: 'ingot' });
reg({ key: 'zinc_ingot', name: 'Lingot de Zinc', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 0, color: '#b5dec8', accent: '#79a68f', pattern: 'ingot' });
reg({ key: 'brass_ingot', name: 'Lingot de Laiton', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.7, light: 0, color: '#f2c144', accent: '#b38119', pattern: 'ingot' });
reg({ key: 'gold_ingot', name: 'Lingot d\'Or', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.8, light: 0, color: '#ffe052', accent: '#cc9b14', pattern: 'ingot' });
reg({ key: 'iron_sheet', name: 'Plaque de Fer', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.5, light: 0, color: '#d8dee6', accent: '#8e96a1', pattern: 'sheet' });
reg({ key: 'copper_sheet', name: 'Plaque de Cuivre', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.5, light: 0, color: '#de7845', accent: '#994720', pattern: 'sheet' });
reg({ key: 'brass_sheet', name: 'Plaque de Laiton', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.5, light: 0, color: '#edc045', accent: '#ad7c18', pattern: 'sheet' });
reg({ key: 'gold_sheet', name: 'Plaque d\'Or', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 0, color: '#ffdc47', accent: '#c49312', pattern: 'sheet' });
reg({ key: 'crushed_iron', name: 'Minerai de Fer Broyé', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.4, light: 0, color: '#c4a68d', accent: '#786c63', pattern: 'crushed' });
reg({ key: 'crushed_copper', name: 'Minerai de Cuivre Broyé', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.4, light: 0, color: '#d97648', accent: '#5a8f75', pattern: 'crushed' });
reg({ key: 'crushed_zinc', name: 'Minerai de Zinc Broyé', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.4, light: 0, color: '#99ccb2', accent: '#627d70', pattern: 'crushed' });
reg({ key: 'electron_tube', name: 'Tube Électronique', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 6, color: '#ff5274', accent: '#d9a441', pattern: 'mechanism' });
reg({ key: 'precision_mechanism', name: 'Mécanisme de Précision', category: 'functional', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.4, light: 0, color: '#f2c144', accent: '#75531a', pattern: 'mechanism' });

// Assert exact 400 blocks invariant
if (blocksList.length !== BLOCK_COUNT) {
  throw new Error(`BlockRegistry mismatch: expected exactly ${BLOCK_COUNT} blocks, got ${blocksList.length}`);
}

export const BLOCKS: readonly BlockDef[] = blocksList;

export function getBlock(id: number): BlockDef {
  return blocksList[id] ?? blocksList[0];
}

export function getBlockByKey(key: string): BlockDef {
  const b = byKey.get(key);
  if (!b) throw new Error(`Unknown block key: ${key}`);
  return b;
}

export function blockId(key: string): number {
  return getBlockByKey(key).id;
}

export function tryBlockId(key: string): number {
  return byKey.get(key)?.id ?? 0;
}

/**
 * Registers an additional mod block at ID >= 400 without modifying any base block IDs (0..399).
 * Safe to call multiple times (idempotent by key).
 */
export function registerModBlock(def: Omit<BlockDef, 'id'>): BlockDef {
  const existing = byKey.get(def.key);
  if (existing) return existing;
  const full = reg(def);
  cachedAtlas = null;
  return full;
}

// Fast lookup constants for hot paths
export const ID = {
  AIR: blockId('air'),
  GRASS: blockId('grass_block'),
  MEADOW_GRASS: blockId('meadow_grass'),
  DIRT: blockId('dirt'),
  PODZOL: blockId('podzol'),
  MYCELIUM: blockId('mycelium'),
  MUD: blockId('mud'),
  CLAY: blockId('clay'),
  SAND: blockId('sand'),
  RED_SAND: blockId('red_sand'),
  SANDSTONE: blockId('sandstone'),
  RED_SANDSTONE: blockId('red_sandstone'),
  GRAVEL: blockId('gravel'),
  SNOW: blockId('snow_block'),
  ICE: blockId('ice'),
  PACKED_ICE: blockId('packed_ice'),
  BLUE_ICE: blockId('blue_ice'),
  MOSS: blockId('moss_block'),
  PEAT: blockId('peat'),
  VOLCANIC_ASH: blockId('volcanic_ash'),
  STONE: blockId('stone'),
  COBBLESTONE: blockId('cobblestone'),
  ANDESITE: blockId('andesite'),
  LIMESTONE: blockId('limestone'),
  DEEPSLATE: blockId('deepslate'),
  BASALT: blockId('basalt'),
  SCORIA: blockId('scoria'),
  OBSIDIAN: blockId('obsidian'),
  BEDROCK: blockId('bedrock'),
  MAGMA: blockId('magma_block'),
  TERRACOTTA: blockId('terracotta'),
  RED_TERRACOTTA: blockId('red_terracotta'),
  ORANGE_TERRACOTTA: blockId('orange_terracotta'),
  YELLOW_TERRACOTTA: blockId('yellow_terracotta'),
  WHITE_TERRACOTTA: blockId('white_terracotta'),
  COAL_ORE: blockId('coal_ore'),
  COPPER_ORE: blockId('copper_ore'),
  ZINC_ORE: blockId('zinc_ore'),
  IRON_ORE: blockId('iron_ore'),
  GOLD_ORE: blockId('gold_ore'),
  REDSTONE_ORE: blockId('redstone_ore'),
  QUARTZ_ORE: blockId('quartz_ore'),
  DIAMOND_ORE: blockId('diamond_ore'),
  OAK_LOG: blockId('oak_log'),
  BIRCH_LOG: blockId('birch_log'),
  SPRUCE_LOG: blockId('spruce_log'),
  JUNGLE_LOG: blockId('jungle_log'),
  DARK_OAK_LOG: blockId('dark_oak_log'),
  MANGROVE_LOG: blockId('mangrove_log'),
  BAMBOO_BLOCK: blockId('bamboo_block'),
  MUSHROOM_STEM: blockId('mushroom_stem'),
  RED_MUSHROOM_BLOCK: blockId('red_mushroom_block'),
  BROWN_MUSHROOM_BLOCK: blockId('brown_mushroom_block'),
  OAK_LEAVES: blockId('oak_leaves'),
  SPRUCE_LEAVES: blockId('spruce_leaves'),
  JUNGLE_LEAVES: blockId('jungle_leaves'),
  DARK_OAK_LEAVES: blockId('dark_oak_leaves'),
  MANGROVE_LEAVES: blockId('mangrove_leaves'),
  APPLE_LEAVES: blockId('apple_leaves'),
  TALL_GRASS: blockId('tall_grass'),
  DANDELION: blockId('dandelion'),
  POPPY: blockId('poppy'),
  CACTUS: blockId('cactus'),
  DEAD_BUSH: blockId('dead_bush'),
  BAMBOO_SHOOT: blockId('bamboo_shoot'),
  OAK_PLANKS: blockId('oak_planks'),
  OAK_PLANKS_HSLAB: blockId('oak_planks_hslab'),
  OAK_PLANKS_VSLAB: blockId('oak_planks_vslab'),
  OAK_PLANKS_STAIRS: blockId('oak_planks_stairs'),
  STONE_BRICKS: blockId('stone_bricks'),
  MOSSY_STONE_BRICKS: blockId('mossy_stone_bricks'),
  FRAMED_GLASS: blockId('framed_glass'),
  WATER_WHEEL: blockId('water_wheel'),
  WINDMILL_BEARING: blockId('windmill_bearing'),
  WINDMILL_SAIL: blockId('windmill_sail'),
  STEAM_ENGINE: blockId('steam_engine'),
  FLUID_TANK: blockId('fluid_tank'),
  BLAZE_BURNER: blockId('blaze_burner'),
  HAND_CRANK: blockId('hand_crank'),
  SHAFT: blockId('shaft'),
  COGWHEEL: blockId('cogwheel'),
  LARGE_COGWHEEL: blockId('large_cogwheel'),
  GEARBOX: blockId('gearbox'),
  CLUTCH: blockId('clutch'),
  GEARSHIFT: blockId('gearshift'),
  MECHANICAL_BELT: blockId('mechanical_belt'),
  MECHANICAL_PRESS: blockId('mechanical_press'),
  MECHANICAL_MIXER: blockId('mechanical_mixer'),
  BASIN: blockId('basin'),
  DEPOT: blockId('depot'),
  MILLSTONE: blockId('millstone'),
  CRUSHING_WHEEL: blockId('crushing_wheel'),
  MECHANICAL_SAW: blockId('mechanical_saw'),
  MECHANICAL_DRILL: blockId('mechanical_drill'),
  DEPLOYER: blockId('deployer'),
  MECHANICAL_ARM: blockId('mechanical_arm'),
  ANDESITE_FUNNEL: blockId('andesite_funnel'),
  BRASS_FUNNEL: blockId('brass_funnel'),
  ANDESITE_TUNNEL: blockId('andesite_tunnel'),
  BRASS_TUNNEL: blockId('brass_tunnel'),
  AIRSHIP_HELM: blockId('airship_helm'),
  AIRSHIP_BALLOON: blockId('airship_balloon'),
  BRASS_BALLOON: blockId('brass_balloon'),
  KINETIC_PROPELLER: blockId('kinetic_propeller'),
  STEAM_THRUSTER: blockId('steam_thruster'),
  AIRSHIP_BALLAST: blockId('airship_ballast'),
  LINEAR_CHASSIS: blockId('linear_chassis'),
  RADIAL_CHASSIS: blockId('radial_chassis'),
  ANDESITE_CASING: blockId('andesite_casing'),
  BRASS_CASING: blockId('brass_casing'),
  COPPER_CASING: blockId('copper_casing'),
  CHEST: blockId('chest'),
  FURNACE: blockId('furnace'),
  CRAFTING_TABLE: blockId('crafting_table'),
  TORCH: blockId('torch'),
  LANTERN: blockId('lantern'),
  BRASS_LANTERN: blockId('brass_lantern'),
  WATER: blockId('water'),
  LAVA: blockId('lava'),
  MECHANICAL_OIL: blockId('mechanical_oil'),
  STEAM_CLOUD: blockId('steam_cloud'),
  ANDESITE_ALLOY: blockId('andesite_alloy'),
  IRON_INGOT: blockId('iron_ingot'),
  COPPER_INGOT: blockId('copper_ingot'),
  ZINC_INGOT: blockId('zinc_ingot'),
  BRASS_INGOT: blockId('brass_ingot'),
  GOLD_INGOT: blockId('gold_ingot'),
  IRON_SHEET: blockId('iron_sheet'),
  COPPER_SHEET: blockId('copper_sheet'),
  BRASS_SHEET: blockId('brass_sheet'),
  GOLD_SHEET: blockId('gold_sheet'),
  CRUSHED_IRON: blockId('crushed_iron'),
  CRUSHED_COPPER: blockId('crushed_copper'),
  CRUSHED_ZINC: blockId('crushed_zinc'),
} as const;

// ============================================================================
// Collision Boxes for Shapes (in local 0..1 block coordinates)
// ============================================================================
export interface LocalBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

// Meta high-bit flags for merged double slabs (100% backward-compatible with v1 saves)
export const MERGED_HSLAB_BIT = 0x40;
export const MERGED_VSLAB_BIT = 0x80;

/**
 * Given a horizontal or vertical slab block ID (e.g. oak_planks_hslab, skystone_vslab),
 * returns its matching full-block ID (e.g. oak_planks, skystone), or null for standalone slabs.
 */
export function getFullBlockIdForSlab(slabId: number): number | null {
  const def = getBlock(slabId);
  if (def.shape === 'hslab' && def.key.endsWith('_hslab')) {
    const base = byKey.get(def.key.slice(0, -6));
    return base && base.shape === 'full' ? base.id : null;
  }
  if (def.shape === 'vslab' && def.key.endsWith('_vslab')) {
    const base = byKey.get(def.key.slice(0, -6));
    return base && base.shape === 'full' ? base.id : null;
  }
  return null;
}

/**
 * Given a full block ID that was created by merging 2 opposing slabs, returns the slab ID to drop x2 on mining.
 */
export function getSlabIdForFullBlock(fullId: number, shape: 'hslab' | 'vslab'): number | null {
  const def = getBlock(fullId);
  const slab = byKey.get(`${def.key}_${shape}`);
  return slab && slab.shape === shape ? slab.id : null;
}

/**
 * Sub-cell contextual orientation computation (Minecraft-style):
 * - Horizontal slab: bottom half (localY >= 0.5) -> 0 (Bas), top half (localY < 0.5) -> 1 (Haut)
 * - Vertical slab: left half (localX < 0.5) -> 0 (Gauche), right half (localX >= 0.5) -> 1 (Droite)
 * - Stairs (4 quadrants):
 *     Bas-Gauche  (x < 0.5, y >= 0.5) -> 0 (marche montant vers la droite)
 *     Bas-Droite  (x >= 0.5, y >= 0.5) -> 1 (marche montant vers la gauche)
 *     Haut-Droite (x >= 0.5, y < 0.5) -> 2 (escalier inversé sous plafond à droite)
 *     Haut-Gauche (x < 0.5, y < 0.5) -> 3 (escalier inversé sous plafond à gauche)
 */
export function computeSmartPlacementMeta(def: BlockDef, localX: number, localY: number): number {
  const lx = Math.max(0, Math.min(0.9999, localX));
  const ly = Math.max(0, Math.min(0.9999, localY));

  if (def.shape === 'hslab') {
    return ly >= 0.5 ? 0 : 1;
  }
  if (def.shape === 'vslab') {
    return lx < 0.5 ? 0 : 1;
  }
  if (def.shape === 'stairs') {
    if (ly >= 0.5) {
      return lx < 0.5 ? 0 : 1;
    }
    return lx < 0.5 ? 3 : 2;
  }
  return 0;
}

export function getPlacementOrientationLabel(def: BlockDef, meta: number, isMerge = false): string {
  if (isMerge) return '⊕ FUSION';
  const orient = meta & 3;
  if (def.shape === 'hslab') return (orient & 1) === 0 ? '▬ BAS' : '▀ HAUT';
  if (def.shape === 'vslab') return (orient & 1) === 0 ? '▌ GAUCHE' : '▐ DROITE';
  if (def.shape === 'stairs') {
    if (orient === 0) return '◢ BAS-G';
    if (orient === 1) return '◣ BAS-D';
    if (orient === 3) return '◤ HAUT-G';
    return '◥ HAUT-D';
  }
  return `↻ ${orient * 90}°`;
}

/**
 * Returns 1 or 2 AABB sub-boxes in [0..1]x[0..1] for any block shape & metadata.
 * - Full: [0,0,1,1]
 * - HSlab: meta 0 = bottom [0,0.5,1,1], meta 1 = top [0,0,1,0.5]
 * - VSlab: meta 0 = left [0,0,0.5,1], meta 1 = right [0.5,0,1,1]
 * - Stairs: 4 orientations (0: bottom+right-top, 1: bottom+left-top, 2: top+right-bottom, 3: top+left-bottom)
 */
export function getBlockCollisionBoxes(block: BlockDef, meta: number): LocalBox[] {
  if (!block.solid) return [];
  const orient = meta & 3;
  switch (block.shape) {
    case 'full':
      return [{ x0: 0, y0: 0, x1: 1, y1: 1 }];
    case 'hslab':
      return (orient & 1) === 0
        ? [{ x0: 0, y0: 0.5, x1: 1, y1: 1 }]
        : [{ x0: 0, y0: 0, x1: 1, y1: 0.5 }];
    case 'vslab':
      return (orient & 1) === 0
        ? [{ x0: 0, y0: 0, x1: 0.5, y1: 1 }]
        : [{ x0: 0.5, y0: 0, x1: 1, y1: 1 }];
    case 'stairs':
      // 0: bottom + right-top (climbs left->right)
      // 1: bottom + left-top (climbs right->left)
      // 2: top + right-bottom (inverted ceiling right)
      // 3: top + left-bottom (inverted ceiling left)
      if (orient === 0) {
        return [
          { x0: 0, y0: 0.5, x1: 1, y1: 1 },
          { x0: 0.5, y0: 0, x1: 1, y1: 0.5 },
        ];
      }
      if (orient === 1) {
        return [
          { x0: 0, y0: 0.5, x1: 1, y1: 1 },
          { x0: 0, y0: 0, x1: 0.5, y1: 0.5 },
        ];
      }
      if (orient === 2) {
        return [
          { x0: 0, y0: 0, x1: 1, y1: 0.5 },
          { x0: 0.5, y0: 0.5, x1: 1, y1: 1 },
        ];
      }
      return [
        { x0: 0, y0: 0, x1: 1, y1: 0.5 },
        { x0: 0, y0: 0.5, x1: 0.5, y1: 1 },
      ];
    default:
      return [];
  }
}

// ============================================================================
// Procedural 16x16 Pixel-Art Texture Atlas (20x20 = 400 tiles, zero network I/O)
// ============================================================================
let cachedAtlas: HTMLCanvasElement | null = null;
let cachedAtlasCount = 0;

export function getTextureAtlas(): HTMLCanvasElement {
  if (cachedAtlas && cachedAtlasCount === BLOCKS.length) return cachedAtlas;

  const rows = Math.max(ATLAS_ROWS, Math.ceil(BLOCKS.length / ATLAS_COLS));
  const atlas = document.createElement('canvas');
  atlas.width = ATLAS_COLS * TILE_SIZE;
  atlas.height = rows * TILE_SIZE;
  const ctx = atlas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let id = 0; id < BLOCKS.length; id++) {
    const b = BLOCKS[id];
    const col = id % ATLAS_COLS;
    const row = Math.floor(id / ATLAS_COLS);
    drawProceduralTile(ctx, b, col * TILE_SIZE, row * TILE_SIZE);
  }

  cachedAtlas = atlas;
  cachedAtlasCount = BLOCKS.length;
  return atlas;
}

export function drawBlockIconToCanvas(canvas: HTMLCanvasElement, blockIdVal: number, meta = 0): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const b = getBlock(blockIdVal);
  if (b.shape === 'empty') return;

  const atlas = getTextureAtlas();
  const sx = (b.id % ATLAS_COLS) * TILE_SIZE;
  const sy = Math.floor(b.id / ATLAS_COLS) * TILE_SIZE;
  drawShapedTile(ctx, atlas, b, meta, sx, sy, 0, 0, canvas.width);
}

/**
 * Draws a tile from the procedural atlas applying geometric clipping & crisp pixel-art
 * bevel shading on internal edges for horizontal slabs, vertical slabs & 4-way stairs.
 */
export function drawShapedTile(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  atlas: HTMLCanvasElement,
  b: BlockDef,
  meta: number,
  sx: number,
  sy: number,
  dx: number,
  dy: number,
  size: number,
): void {
  const orient = meta & 3;
  const half = size * 0.5;
  const halfSrc = TILE_SIZE * 0.5;
  const pxEdge = Math.max(1, Math.round(size / 16));

  if (b.shape === 'hslab') {
    if ((orient & 1) === 0) {
      // Bottom slab [0, 0.5, 1, 1]
      ctx.drawImage(atlas, sx, sy + halfSrc, TILE_SIZE, halfSrc, dx, dy + half, size, half);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(dx, dy + half, size, pxEdge);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(dx, dy + size - pxEdge, size, pxEdge);
    } else {
      // Top slab [0, 0, 1, 0.5]
      ctx.drawImage(atlas, sx, sy, TILE_SIZE, halfSrc, dx, dy, size, half);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(dx, dy, size, pxEdge);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(dx, dy + half - pxEdge, size, pxEdge);
    }
    return;
  }

  if (b.shape === 'vslab') {
    if ((orient & 1) === 0) {
      // Left vertical slab [0, 0, 0.5, 1]
      ctx.drawImage(atlas, sx, sy, halfSrc, TILE_SIZE, dx, dy, half, size);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(dx, dy, pxEdge, size);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(dx + half - pxEdge, dy, pxEdge, size);
    } else {
      // Right vertical slab [0.5, 0, 1, 1]
      ctx.drawImage(atlas, sx + halfSrc, sy, halfSrc, TILE_SIZE, dx + half, dy, half, size);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(dx + half, dy, pxEdge, size);
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(dx + size - pxEdge, dy, pxEdge, size);
    }
    return;
  }

  if (b.shape === 'stairs') {
    const boxes = getBlockCollisionBoxes(b, orient);
    for (const box of boxes) {
      const rx = box.x0 * TILE_SIZE;
      const ry = box.y0 * TILE_SIZE;
      const rw = (box.x1 - box.x0) * TILE_SIZE;
      const rh = (box.y1 - box.y0) * TILE_SIZE;
      ctx.drawImage(
        atlas,
        sx + rx,
        sy + ry,
        rw,
        rh,
        dx + box.x0 * size,
        dy + box.y0 * size,
        (box.x1 - box.x0) * size,
        (box.y1 - box.y0) * size,
      );
    }
    // Crisp internal L-corner bevel highlights & shadows for pixel-art depth
    if (orient === 0) {
      // Bottom + Right-Top (climbs left -> right)
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(dx, dy + half, half, pxEdge);          // lower tread top highlight
      ctx.fillRect(dx + half, dy, half, pxEdge);          // upper tread top highlight
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(dx + half, dy, pxEdge, half);          // vertical riser inner shadow
      ctx.fillRect(dx, dy + size - pxEdge, size, pxEdge); // base underside shadow
    } else if (orient === 1) {
      // Bottom + Left-Top (climbs right -> left)
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(dx + half, dy + half, half, pxEdge);   // lower tread top highlight
      ctx.fillRect(dx, dy, half, pxEdge);                 // upper tread top highlight
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(dx + half - pxEdge, dy, pxEdge, half); // vertical riser inner shadow
      ctx.fillRect(dx, dy + size - pxEdge, size, pxEdge); // base underside shadow
    } else if (orient === 2) {
      // Top + Right-Bottom (inverted ceiling right)
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(dx, dy, size, pxEdge);                 // top roof highlight
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(dx, dy + half - pxEdge, half, pxEdge); // recessed ceiling shadow
      ctx.fillRect(dx + half, dy + half, pxEdge, half);   // inner hanging riser shadow
      ctx.fillRect(dx + half, dy + size - pxEdge, half, pxEdge);
    } else {
      // Top + Left-Bottom (inverted ceiling left)
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(dx, dy, size, pxEdge);                 // top roof highlight
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(dx + half, dy + half - pxEdge, half, pxEdge); // recessed ceiling shadow
      ctx.fillRect(dx + half - pxEdge, dy + half, pxEdge, half); // inner hanging riser shadow
      ctx.fillRect(dx, dy + size - pxEdge, half, pxEdge);
    }
    return;
  }

  ctx.drawImage(atlas, sx, sy, TILE_SIZE, TILE_SIZE, dx, dy, size, size);
}

function drawProceduralTile(ctx: CanvasRenderingContext2D, b: BlockDef, ox: number, oy: number): void {
  if (b.pattern === 'air') return;
  const rng = mulberry32(b.id * 9973 + 1337);
  const px = (x: number, y: number, col: string, w = 1, h = 1) => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + x, oy + y, w, h);
  };

  const fillNoise = (base: string, variance: number, yStart = 0, yEnd = 16) => {
    for (let y = yStart; y < yEnd; y++) {
      for (let x = 0; x < 16; x++) {
        const f = 1 + (rng() - 0.5) * variance;
        px(x, y, shadeHex(base, f));
      }
    }
  };

  switch (b.pattern) {
    case 'grass_top': {
      fillNoise(b.color, 0.18);
      for (let x = 0; x < 16; x++) {
        const depth = 3 + Math.floor(rng() * 3);
        for (let y = 0; y < depth; y++) {
          px(x, y, shadeHex(b.accent, 0.92 + rng() * 0.2));
        }
        px(x, depth, shadeHex(b.color, 0.72));
      }
      break;
    }
    case 'soil':
    case 'sand': {
      fillNoise(b.color, b.pattern === 'sand' ? 0.12 : 0.22);
      for (let i = 0; i < 20; i++) {
        px(Math.floor(rng() * 16), Math.floor(rng() * 16), b.accent);
      }
      break;
    }
    case 'stone': {
      fillNoise(b.color, 0.16);
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(rng() * 13);
        const y = Math.floor(rng() * 15);
        px(x, y, b.accent, 2 + Math.floor(rng() * 3), 1);
      }
      break;
    }
    case 'cobble': {
      fillNoise(b.color, 0.18);
      const mortar = shadeHex(b.accent, 0.72);
      px(0, 0, mortar, 16, 1);
      px(0, 5, mortar, 16, 1);
      px(0, 11, mortar, 16, 1);
      px(4, 0, mortar, 1, 6);
      px(11, 0, mortar, 1, 6);
      px(2, 5, mortar, 1, 6);
      px(9, 5, mortar, 1, 6);
      px(6, 11, mortar, 1, 5);
      px(13, 11, mortar, 1, 5);
      for (let i = 0; i < 12; i++) {
        px(Math.floor(rng() * 15), Math.floor(rng() * 15), shadeHex(b.color, 1.15));
      }
      break;
    }
    case 'ore': {
      fillNoise(b.color, 0.16);
      for (let i = 0; i < 7; i++) {
        const cx = 2 + Math.floor(rng() * 11);
        const cy = 2 + Math.floor(rng() * 11);
        px(cx, cy, b.accent, 2, 2);
        px(cx, cy, shadeHex(b.accent, 1.3), 1, 1);
        px(cx + 1, cy + 1, shadeHex(b.accent, 0.75), 1, 1);
      }
      break;
    }
    case 'log': {
      fillNoise(b.color, 0.15);
      for (let x = 0; x < 16; x += 3) {
        for (let y = 0; y < 16; y++) {
          if (rng() > 0.25) px(x, y, shadeHex(b.accent, 0.88 + rng() * 0.24));
        }
      }
      px(0, 0, shadeHex(b.accent, 0.75), 1, 16);
      px(15, 0, shadeHex(b.accent, 0.75), 1, 16);
      break;
    }
    case 'leaves': {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (rng() < 0.16) continue; // airy leaf gaps
          const col = rng() > 0.35 ? b.color : b.accent;
          px(x, y, shadeHex(col, 0.88 + rng() * 0.24));
        }
      }
      break;
    }
    case 'plant': {
      for (let s = 0; s < 5; s++) {
        const bx = 2 + s * 3;
        const h = 7 + Math.floor(rng() * 7);
        for (let y = 15; y > 15 - h; y--) {
          const sway = Math.round(Math.sin((15 - y) * 0.35 + s) * 1.1);
          px(Math.max(0, Math.min(15, bx + sway)), y, y < 15 - h + 3 ? b.color : b.accent);
        }
      }
      break;
    }
    case 'flower': {
      px(7, 8, b.color, 2, 8);
      px(5, 11, b.color, 2, 2);
      px(9, 12, b.color, 2, 2);
      px(5, 4, b.accent, 6, 5);
      px(6, 3, b.accent, 4, 7);
      px(7, 5, '#fff5b8', 2, 2);
      break;
    }
    case 'planks': {
      fillNoise(b.color, 0.1);
      for (let y = 0; y < 16; y += 4) {
        px(0, y, b.accent, 16, 1);
        const joint = ((y * 3 + b.id) % 12) + 2;
        px(joint, y, b.accent, 1, 4);
      }
      break;
    }
    case 'bricks': {
      fillNoise(b.color, 0.14);
      for (let y = 0; y < 16; y += 4) {
        px(0, y, b.accent, 16, 1);
        const offset = (y % 8 === 0) ? 0 : 4;
        for (let x = offset; x < 16; x += 8) {
          px(x, y, b.accent, 1, 4);
        }
      }
      break;
    }
    case 'cut_stone': {
      fillNoise(b.color, 0.1);
      px(0, 0, shadeHex(b.color, 1.18), 16, 1);
      px(0, 0, shadeHex(b.color, 1.14), 1, 16);
      px(0, 15, b.accent, 16, 1);
      px(15, 0, b.accent, 1, 16);
      px(0, 8, shadeHex(b.accent, 0.9), 16, 1);
      px(8, 0, shadeHex(b.accent, 0.9), 1, 8);
      break;
    }
    case 'metal': {
      fillNoise(b.color, 0.08);
      px(0, 0, shadeHex(b.color, 1.25), 16, 1);
      px(0, 0, shadeHex(b.color, 1.2), 1, 16);
      px(0, 15, b.accent, 16, 1);
      px(15, 0, b.accent, 1, 16);
      // Rivets in corners
      px(2, 2, b.accent, 2, 2);
      px(12, 2, b.accent, 2, 2);
      px(2, 12, b.accent, 2, 2);
      px(12, 12, b.accent, 2, 2);
      // Diagonal metallic sheen
      for (let i = 3; i < 12; i++) px(i, 14 - i, shadeHex(b.color, 1.25));
      break;
    }
    case 'glass': {
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.42;
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.globalAlpha = 1;
      px(0, 0, b.accent, 16, 1);
      px(0, 15, b.accent, 16, 1);
      px(0, 0, b.accent, 1, 16);
      px(15, 0, b.accent, 1, 16);
      px(3, 3, '#ffffff', 2, 1);
      px(4, 4, '#ffffff', 2, 1);
      px(11, 11, '#ffffff', 2, 1);
      break;
    }
    case 'pillar': {
      fillNoise(b.color, 0.1);
      for (let x = 2; x < 16; x += 4) px(x, 1, b.accent, 2, 14);
      px(0, 0, shadeHex(b.color, 1.15), 16, 2);
      px(0, 14, b.accent, 16, 2);
      break;
    }
    case 'scaffolding': {
      px(0, 0, b.color, 16, 2);
      px(0, 14, b.color, 16, 2);
      px(0, 0, b.color, 2, 16);
      px(14, 0, b.color, 2, 16);
      for (let i = 2; i < 14; i++) {
        px(i, i, b.accent);
        px(15 - i, i, b.accent);
      }
      break;
    }
    case 'roof': {
      fillNoise(b.color, 0.14);
      for (let y = 0; y < 16; y += 4) {
        px(0, y + 3, shadeHex(b.color, 0.72), 16, 1);
        for (let x = (y % 8 === 0 ? 0 : 2); x < 16; x += 4) {
          px(x, y, b.accent, 1, 3);
        }
      }
      break;
    }
    case 'casing': {
      fillNoise(b.color, 0.1);
      px(0, 0, b.accent, 16, 2);
      px(0, 14, b.accent, 16, 2);
      px(0, 0, b.accent, 2, 16);
      px(14, 0, b.accent, 2, 16);
      px(3, 3, shadeHex(b.accent, 1.2), 1, 1);
      px(12, 3, shadeHex(b.accent, 1.2), 1, 1);
      px(3, 12, shadeHex(b.accent, 1.2), 1, 1);
      px(12, 12, shadeHex(b.accent, 1.2), 1, 1);
      px(6, 6, shadeHex(b.accent, 0.9), 4, 4);
      break;
    }
    case 'shaft': {
      px(6, 0, b.accent, 4, 16);
      px(7, 0, b.color, 2, 16);
      px(0, 6, b.accent, 16, 4);
      px(0, 7, b.color, 16, 2);
      break;
    }
    case 'cog':
    case 'large_cog': {
      const rOuter = b.pattern === 'large_cog' ? 7 : 5;
      const rInner = b.pattern === 'large_cog' ? 5 : 3;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const dx = x - 7.5;
          const dy = y - 7.5;
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const tooth = Math.sin(ang * 8) > 0.15 ? 1.4 : 0;
          if (dist <= rInner) {
            px(x, y, dist < 2.2 ? b.accent : b.color);
          } else if (dist <= rOuter + tooth) {
            px(x, y, shadeHex(b.color, 0.85));
          }
        }
      }
      break;
    }
    case 'water_wheel': {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x - 7.5, y - 7.5);
          if (d <= 7.5 && d >= 5.2) px(x, y, b.color);
          else if (d < 2.5) px(x, y, '#878e96');
        }
      }
      px(7, 1, b.accent, 2, 14);
      px(1, 7, b.accent, 14, 2);
      break;
    }
    case 'windmill': {
      fillNoise(b.color, 0.1);
      px(0, 0, b.accent, 16, 2);
      px(0, 14, b.accent, 16, 2);
      px(0, 0, b.accent, 2, 16);
      px(14, 0, b.accent, 2, 16);
      px(4, 4, '#59b054', 8, 8);
      px(6, 6, b.accent, 4, 4);
      break;
    }
    case 'sail': {
      fillNoise(b.color, 0.06);
      px(0, 0, b.accent, 16, 2);
      px(0, 14, b.accent, 16, 2);
      px(0, 0, b.accent, 2, 16);
      px(14, 0, b.accent, 2, 16);
      px(7, 2, b.accent, 2, 12);
      break;
    }
    case 'steam_engine': {
      fillNoise('#543b24', 0.1);
      px(1, 1, b.accent, 14, 14);
      px(3, 3, b.color, 10, 10);
      px(5, 5, '#474c54', 6, 6);
      px(6, 0, b.color, 4, 4);
      px(7, 7, '#ffcf59', 2, 2);
      break;
    }
    case 'fluid_tank': {
      px(0, 0, b.color, 16, 16);
      px(2, 2, '#1f2d38', 12, 12);
      px(2, 5, b.accent, 12, 9);
      px(2, 5, '#b8e6ff', 12, 1);
      px(0, 7, shadeHex(b.color, 0.8), 16, 2);
      break;
    }
    case 'blaze_burner': {
      px(1, 2, b.color, 14, 14);
      px(3, 4, '#241a1a', 10, 10);
      px(4, 6, '#ff5912', 8, 7);
      px(5, 4, b.accent, 6, 7);
      px(6, 6, '#fff082', 4, 4);
      px(0, 14, '#2f3238', 16, 2);
      break;
    }
    case 'belt': {
      px(0, 3, b.color, 16, 10);
      px(0, 2, b.accent, 16, 1);
      px(0, 13, b.accent, 16, 1);
      for (let x = 1; x < 16; x += 4) {
        px(x, 5, '#444a57', 2, 6);
      }
      px(2, 6, '#d9a441', 3, 4);
      px(11, 6, '#d9a441', 3, 4);
      break;
    }
    case 'machine_press': {
      fillNoise('#8a653c', 0.1);
      px(0, 0, b.color, 16, 5);
      px(5, 5, '#4c525c', 6, 6);
      px(2, 11, b.accent, 12, 4);
      px(3, 12, '#adb5bf', 10, 1);
      break;
    }
    case 'machine_mixer': {
      px(0, 0, b.color, 16, 6);
      px(0, 0, b.accent, 16, 2);
      px(7, 6, '#969fa8', 2, 5);
      px(4, 10, '#cfd6de', 8, 2);
      px(4, 11, '#cfd6de', 2, 4);
      px(10, 11, '#cfd6de', 2, 4);
      px(7, 11, '#cfd6de', 2, 4);
      break;
    }
    case 'basin': {
      px(1, 4, b.color, 14, 12);
      px(3, 5, b.accent, 10, 8);
      px(0, 4, shadeHex(b.color, 1.2), 16, 2);
      break;
    }
    case 'millstone': {
      fillNoise(b.color, 0.15);
      px(0, 0, b.accent, 16, 3);
      px(0, 13, b.accent, 16, 3);
      for (let x = 2; x < 15; x += 3) px(x, 4, '#5e6166', 1, 8);
      break;
    }
    case 'crushing_wheel': {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x - 7.5, y - 7.5);
          if (d <= 7.5) {
            px(x, y, d < 2.5 ? b.accent : (x + y) % 2 === 0 ? b.color : shadeHex(b.color, 0.72));
          }
        }
      }
      break;
    }
    case 'saw': {
      px(0, 8, b.color, 16, 8);
      for (let y = 1; y < 10; y++) {
        for (let x = 2; x < 14; x++) {
          const d = Math.hypot(x - 7.5, y - 8.5);
          if (d <= 6.5) px(x, y, d < 2 ? '#d9a441' : b.accent);
        }
      }
      break;
    }
    case 'drill': {
      px(0, 10, b.color, 16, 6);
      px(2, 7, b.accent, 12, 3);
      px(4, 4, shadeHex(b.accent, 0.85), 8, 3);
      px(6, 1, '#ffffff', 4, 3);
      px(7, 0, '#ffffff', 2, 1);
      break;
    }
    case 'deployer': {
      px(0, 0, b.color, 16, 10);
      px(2, 2, '#5e4321', 12, 6);
      px(6, 10, '#808791', 4, 3);
      px(4, 12, b.accent, 8, 4);
      break;
    }
    case 'funnel': {
      px(1, 2, b.color, 14, 5);
      px(3, 7, b.color, 10, 4);
      px(5, 11, b.accent, 6, 4);
      px(4, 4, '#24272e', 8, 2);
      break;
    }
    case 'pipe': {
      px(4, 0, b.accent, 8, 16);
      px(5, 0, b.color, 6, 16);
      px(3, 2, shadeHex(b.color, 1.2), 10, 2);
      px(3, 12, shadeHex(b.color, 1.2), 10, 2);
      break;
    }
    case 'airship_helm': {
      fillNoise(b.color, 0.1);
      px(0, 12, '#4a3219', 16, 4);
      // Golden ship wheel
      for (let y = 1; y < 13; y++) {
        for (let x = 2; x < 14; x++) {
          const d = Math.hypot(x - 7.5, y - 6.5);
          if (d <= 5.2 && d >= 3.5) px(x, y, b.accent);
        }
      }
      px(7, 1, b.accent, 2, 11);
      px(2, 6, b.accent, 12, 2);
      px(6, 5, '#42c8f5', 4, 4);
      break;
    }
    case 'balloon': {
      fillNoise(b.color, 0.08);
      for (let x = 0; x < 16; x += 4) {
        px(x, 0, b.accent, 2, 16);
      }
      px(0, 0, shadeHex(b.color, 1.15), 16, 1);
      px(0, 15, shadeHex(b.accent, 0.75), 16, 1);
      px(0, 7, '#6b4c26', 16, 2);
      break;
    }
    case 'propeller': {
      px(2, 2, b.color, 12, 12);
      px(4, 4, '#262b33', 8, 8);
      px(7, 0, b.accent, 2, 16);
      px(0, 7, b.accent, 16, 2);
      px(6, 6, '#e0b143', 4, 4);
      break;
    }
    case 'chassis': {
      fillNoise(b.color, 0.1);
      px(0, 0, '#594025', 16, 2);
      px(0, 14, '#594025', 16, 2);
      px(0, 0, '#594025', 2, 16);
      px(14, 0, '#594025', 2, 16);
      // Glue-ready indicator corners
      px(3, 3, b.accent, 10, 10);
      px(5, 5, b.color, 6, 6);
      break;
    }
    case 'chest': {
      fillNoise(b.color, 0.1);
      px(0, 0, b.accent, 16, 2);
      px(0, 14, b.accent, 16, 2);
      px(0, 0, b.accent, 2, 16);
      px(14, 0, b.accent, 2, 16);
      px(0, 6, b.accent, 16, 2);
      px(6, 5, '#e8c44f', 4, 4);
      break;
    }
    case 'furnace': {
      fillNoise(b.color, 0.14);
      px(0, 0, '#4f5259', 16, 2);
      px(3, 4, '#242529', 10, 4);
      px(3, 10, '#242529', 10, 5);
      px(4, 11, b.accent, 8, 3);
      px(6, 12, '#ffe066', 4, 2);
      break;
    }
    case 'workbench': {
      fillNoise(b.color, 0.1);
      px(0, 0, b.accent, 16, 4);
      px(2, 5, b.accent, 12, 1);
      px(2, 9, b.accent, 12, 1);
      px(6, 5, b.accent, 1, 9);
      px(10, 5, b.accent, 1, 9);
      break;
    }
    case 'torch': {
      px(7, 6, b.color, 2, 10);
      px(6, 3, b.accent, 4, 4);
      px(7, 2, '#fff5b8', 2, 3);
      break;
    }
    case 'lantern': {
      px(7, 0, b.color, 2, 4);
      px(4, 4, b.color, 8, 10);
      px(5, 5, b.accent, 6, 8);
      px(6, 6, '#ffffff', 4, 5);
      px(3, 13, b.color, 10, 2);
      break;
    }
    case 'fluid': {
      ctx.fillStyle = b.color;
      ctx.globalAlpha = b.transparent ? 0.78 : 0.96;
      ctx.fillRect(ox, oy, 16, 16);
      ctx.globalAlpha = 1;
      for (let y = 2; y < 16; y += 4) {
        px((y * 2) % 12, y, b.accent, 5, 1);
      }
      px(0, 0, b.accent, 16, 2);
      break;
    }
    case 'ladder': {
      px(2, 0, b.color, 2, 16);
      px(12, 0, b.color, 2, 16);
      for (let y = 2; y < 16; y += 4) px(2, y, b.accent, 12, 2);
      break;
    }
    case 'door': {
      px(2, 0, b.color, 12, 16);
      px(4, 2, b.accent, 8, 5);
      px(4, 9, b.accent, 8, 5);
      px(11, 8, '#f0c654', 2, 2);
      break;
    }
    case 'ingot': {
      px(3, 6, b.accent, 10, 6);
      px(4, 5, b.color, 8, 5);
      px(5, 6, '#ffffff', 4, 1);
      break;
    }
    case 'sheet': {
      px(2, 4, b.accent, 12, 9);
      px(3, 3, b.color, 10, 8);
      px(4, 5, '#ffffff', 6, 1);
      px(4, 8, shadeHex(b.color, 0.85), 8, 1);
      break;
    }
    case 'crushed': {
      for (let i = 0; i < 24; i++) {
        const x = 3 + Math.floor(rng() * 10);
        const y = 4 + Math.floor(rng() * 9);
        px(x, y, i % 3 === 0 ? b.accent : b.color, 2, 2);
      }
      break;
    }
    case 'mechanism': {
      px(3, 3, b.accent, 10, 10);
      px(4, 4, b.color, 8, 8);
      px(6, 6, '#ffffff', 4, 4);
      px(2, 7, b.color, 12, 2);
      px(7, 2, b.color, 2, 12);
      break;
    }
    case 'crystal_cluster': {
      // Certus Quartz crystal spikes
      px(6, 3, b.color, 4, 12);
      px(7, 1, b.accent, 2, 13);
      px(2, 7, b.color, 3, 8);
      px(3, 5, b.accent, 1, 9);
      px(11, 6, b.color, 3, 9);
      px(12, 4, b.accent, 1, 10);
      px(5, 13, shadeHex(b.color, 0.7), 6, 3);
      break;
    }
    case 'meteorite': {
      fillNoise(b.color, 0.22);
      for (let i = 0; i < 8; i++) {
        const cx = 1 + Math.floor(rng() * 12);
        const cy = 1 + Math.floor(rng() * 12);
        px(cx, cy, shadeHex(b.color, 0.65), 3, 2);
        px(cx + 1, cy, b.accent, 1, 1);
      }
      break;
    }
    case 'aerofoil': {
      px(0, 5, b.color, 16, 6);
      px(1, 4, shadeHex(b.color, 1.15), 14, 2);
      px(0, 9, b.accent, 16, 2);
      px(2, 6, b.accent, 2, 3);
      px(12, 6, b.accent, 2, 3);
      break;
    }
    case 'wheel': {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x - 7.5, y - 7.5);
          if (d <= 7.5 && d >= 4.2) {
            px(x, y, (x + y) % 3 === 0 ? shadeHex(b.color, 0.78) : b.color);
          } else if (d < 4.2 && d >= 1.8) {
            px(x, y, b.accent);
          } else if (d < 1.8) {
            px(x, y, '#dce4eb');
          }
        }
      }
      break;
    }
    case 'borehead': {
      fillNoise('#383d45', 0.12);
      for (let y = 1; y < 15; y++) {
        for (let x = 1; x < 15; x++) {
          const d = Math.hypot(x - 7.5, y - 7.5);
          if (d <= 7) {
            const spiral = Math.sin(Math.atan2(y - 7.5, x - 7.5) * 4 + d * 0.9);
            px(x, y, spiral > 0.15 ? b.accent : b.color);
          }
        }
      }
      px(6, 6, '#ffffff', 4, 4);
      break;
    }
    case 'energy_cube': {
      px(0, 0, '#2a2f38', 16, 16);
      px(1, 1, '#444c59', 14, 14);
      px(3, 3, '#171c24', 10, 10);
      px(4, 4, b.color, 8, 8);
      px(6, 6, b.accent, 4, 4);
      px(0, 0, b.color, 3, 3);
      px(13, 0, b.color, 3, 3);
      px(0, 13, b.color, 3, 3);
      px(13, 13, b.color, 3, 3);
      break;
    }
    case 'reactor': {
      fillNoise('#2c323b', 0.12);
      px(0, 0, b.color, 16, 2);
      px(0, 14, b.color, 16, 2);
      px(0, 0, b.color, 2, 16);
      px(14, 0, b.color, 2, 16);
      px(3, 3, '#14181f', 10, 10);
      px(4, 4, b.accent, 8, 8);
      px(6, 6, '#ffffff', 4, 4);
      break;
    }
    case 'cable': {
      px(5, 0, '#2c313a', 6, 16);
      px(0, 5, '#2c313a', 16, 6);
      px(6, 0, b.color, 4, 16);
      px(0, 6, b.color, 16, 4);
      px(7, 7, b.accent, 2, 2);
      break;
    }
    case 'laser': {
      px(0, 3, '#39404a', 10, 10);
      px(2, 5, b.color, 6, 6);
      px(10, 5, '#6c7582', 3, 6);
      px(13, 6, b.accent, 3, 4);
      px(14, 7, '#ffffff', 2, 2);
      break;
    }
    case 'me_drive': {
      px(0, 0, '#2e3440', 16, 16);
      px(1, 1, '#434c5e', 14, 14);
      px(2, 2, '#1b2029', 12, 12);
      // 10 glowing ME storage disk bay LEDs
      for (let r = 0; r < 5; r++) {
        px(3, 3 + r * 2, b.color, 4, 1);
        px(9, 3 + r * 2, b.accent, 4, 1);
      }
      break;
    }
    case 'me_terminal': {
      px(0, 0, '#303744', 16, 16);
      px(1, 1, '#4c566a', 14, 14);
      px(2, 2, '#111926', 12, 9);
      px(3, 3, b.color, 10, 2);
      px(3, 6, b.accent, 6, 2);
      px(10, 6, '#6bf0ff', 3, 2);
      px(2, 12, '#222834', 12, 2);
      px(4, 12, b.accent, 3, 2);
      break;
    }
    case 'inscriber': {
      px(1, 1, '#3b4252', 14, 14);
      px(3, 2, b.color, 10, 3);
      px(3, 11, b.color, 10, 3);
      px(5, 6, b.accent, 6, 4);
      px(6, 7, '#ffffff', 4, 2);
      break;
    }
    case 'spatial': {
      px(0, 0, '#282c38', 16, 16);
      px(2, 0, b.color, 12, 16);
      px(5, 1, b.accent, 6, 14);
      px(7, 2, '#ffffff', 2, 12);
      break;
    }
    case 'package': {
      fillNoise(b.color, 0.12);
      px(0, 0, b.accent, 16, 2);
      px(0, 14, b.accent, 16, 2);
      px(0, 0, b.accent, 2, 16);
      px(14, 0, b.accent, 2, 16);
      px(7, 2, '#e8dcc5', 2, 12);
      px(2, 7, '#e8dcc5', 12, 2);
      break;
    }
    case 'rail': {
      for (let y = 1; y < 16; y += 4) px(1, y, b.accent, 14, 2);
      px(3, 0, b.color, 2, 16);
      px(11, 0, b.color, 2, 16);
      break;
    }
    case 'gear_item': {
      px(4, 2, b.color, 8, 12);
      px(3, 4, b.accent, 10, 8);
      px(5, 5, '#ffffff', 6, 3);
      px(6, 9, b.color, 4, 3);
      break;
    }
  }
}
