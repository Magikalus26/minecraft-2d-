// ============================================================================
// src/mods/storage/index.ts — Unified AE2 + Refined Storage Digital Network
// ME/RS Controller, Drives & Cells (1k..256k+Fluids), Optional AE2 Channels,
// Wireless Grid & Quantum Bridge, Autocrafting CPUs/Patterns, Buses, Inscriber
// (4 Presses), Growing Certus Quartz & Spatial Factory Capture/Deploy!
// ============================================================================

import { ID, getBlock, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES, CreateRecipe, KineticNetworkManager } from '../../create/KineticNetwork';
import { WORLD_HEIGHT, World } from '../../world/WorldGenerator';

export interface StorageIds {
  // Worldgen & Certus & Presses
  SKYSTONE: number;
  METEORITE_CHEST: number;
  CERTUS_QUARTZ_ORE: number;
  BUDDING_CERTUS: number;
  CERTUS_CLUSTER: number;
  CERTUS_CRYSTAL: number;
  PRESS_CALCULATION: number;
  PRESS_ENGINEERING: number;
  PRESS_LOGIC: number;
  PRESS_SILICON: number;
  LOGIC_PROCESSOR: number;
  CALCULATION_PROCESSOR: number;
  ENGINEERING_PROCESSOR: number;
  ME_INSCRIBER: number;
  CRYSTAL_GROWTH_CHAMBER: number;
  // Core & Storage
  ME_CONTROLLER: number;
  ME_DRIVE: number;
  CELL_1K: number;
  CELL_4K: number;
  CELL_16K: number;
  CELL_64K: number;
  CELL_256K: number;
  CELL_FLUID_64K: number;
  STORAGE_BUS: number;
  ME_GLASS_CABLE: number;
  ME_STANDARD_CABLE: number;
  ME_COVERED_CABLE: number;
  ME_DENSE_CABLE: number;
  ME_P2P_TUNNEL: number;
  // Terminals & Wireless
  ME_GRID: number;
  ME_CRAFTING_GRID: number;
  ME_WIRELESS_ACCESS: number;
  PORTABLE_WIRELESS_GRID: number;
  QUANTUM_BRIDGE: number;
  // Autocrafting
  ME_PATTERN_GRID: number;
  CRAFTER_IRON: number;
  CRAFTER_GOLD: number;
  CRAFTER_DIAMOND: number;
  CRAFTER_NETHERITE: number;
  MOLECULAR_ASSEMBLER: number;
  CRAFTING_STORAGE: number;
  CRAFTING_COPROCESSOR: number;
  // Buses & Spatial AE2
  IMPORT_BUS: number;
  EXPORT_BUS: number;
  CARD_SPEED: number;
  CARD_STACK: number;
  CARD_REGULATOR: number;
  FORMATION_PLANE: number;
  ANNIHILATION_PLANE: number;
  SPATIAL_PYLON: number;
  SPATIAL_IO_PORT: number;
  SPATIAL_CELL: number;
}

export interface SpatialRoomBlock {
  rx: number;
  ry: number;
  fg: number;
  bg: number;
  meta: number;
}

export interface SpatialSnapshot {
  width: number;
  height: number;
  blocks: SpatialRoomBlock[];
  label: string;
}

export interface AutocraftJob {
  recipeId: string;
  outputBlockId: number;
  remaining: number;
  progress: number;
}

export interface StorageNetworkStatus {
  online: boolean;
  controllers: number;
  drives: number;
  externalStorages: number;
  channelsUsed: number;
  channelsMax: number;
  channelModeAE2: boolean;
  channelsOverloaded: boolean;
  wirelessAvailable: boolean;
  quantumLinked: boolean;
  craftingCpus: number;
  coprocessors: number;
  totalBytes: number;
  usedBytes: number;
}

export interface SerializedStorageState {
  channelModeAE2: boolean;
  items: Array<[number, number]>;
  patterns: string[];
  spatialSnapshot: SpatialSnapshot | null;
}

let registeredIds: StorageIds | null = null;

export function registerStorageMod(): StorageIds {
  if (registeredIds) return registeredIds;

  const ids: StorageIds = {
    // Worldgen, Skystone Meteorites, Certus & 4 AE2 Presses
    SKYSTONE: registerModBlock({ key: 'skystone', name: 'Skystone (Météorite AE2)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 3.2, mass: 3.5, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }).id,
    METEORITE_CHEST: registerModBlock({ key: 'meteorite_chest', name: 'Coffre de Météorite (4 Presses AE2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 6, color: '#2b323d', accent: '#62e0ff', pattern: 'chest', storage: { role: 'material' } }).id,
    CERTUS_QUARTZ_ORE: registerModBlock({ key: 'certus_quartz_ore', name: 'Minerai de Quartz de Certus', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 4, color: '#7d8085', accent: '#75e8ff', pattern: 'ore' }).id,
    BUDDING_CERTUS: registerModBlock({ key: 'budding_certus_quartz', name: 'Quartz de Certus Bourgeonnant', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 2.3, light: 7, color: '#6bcce6', accent: '#c4f6ff', pattern: 'cut_stone', storage: { role: 'growth' } }).id,
    CERTUS_CLUSTER: registerModBlock({ key: 'certus_quartz_cluster', name: 'Amas de Cristaux de Certus', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 8, color: '#75e8ff', accent: '#ffffff', pattern: 'crystal_cluster', storage: { role: 'material' } }).id,
    CERTUS_CRYSTAL: registerModBlock({ key: 'certus_quartz_crystal', name: 'Cristal de Quartz de Certus', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#8af0ff', accent: '#42a8c9', pattern: 'crystal_cluster', storage: { role: 'material' } }).id,

    PRESS_CALCULATION: registerModBlock({ key: 'press_calculation', name: 'Presse de Calcul (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#75e8ff', pattern: 'inscriber', storage: { role: 'press' } }).id,
    PRESS_ENGINEERING: registerModBlock({ key: 'press_engineering', name: 'Presse d\'Ingénierie (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#52f0ff', pattern: 'inscriber', storage: { role: 'press' } }).id,
    PRESS_LOGIC: registerModBlock({ key: 'press_logic', name: 'Presse Logique (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#f5cf47', pattern: 'inscriber', storage: { role: 'press' } }).id,
    PRESS_SILICON: registerModBlock({ key: 'press_silicon', name: 'Presse de Silicium (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#b894ff', pattern: 'inscriber', storage: { role: 'press' } }).id,

    LOGIC_PROCESSOR: registerModBlock({ key: 'logic_processor', name: 'Processeur Logique', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#f5cf47', accent: '#9e7514', pattern: 'mechanism', storage: { role: 'material' } }).id,
    CALCULATION_PROCESSOR: registerModBlock({ key: 'calculation_processor', name: 'Processeur de Calcul', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#75e8ff', accent: '#2b7a94', pattern: 'mechanism', storage: { role: 'material' } }).id,
    ENGINEERING_PROCESSOR: registerModBlock({ key: 'engineering_processor', name: 'Processeur d\'Ingénierie', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#52c4ff', accent: '#22599e', pattern: 'mechanism', storage: { role: 'material' } }).id,

    ME_INSCRIBER: registerModBlock({ key: 'me_inscriber', name: 'Inscriber AE2 (4 Presses)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.7, light: 5, color: '#4c566a', accent: '#75e8ff', pattern: 'inscriber', storage: { role: 'inscriber', feDraw: 10 } }).id,
    CRYSTAL_GROWTH_CHAMBER: registerModBlock({ key: 'crystal_growth_chamber', name: 'Chambre Croissance Cristaux', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.6, light: 8, color: '#3b4a5e', accent: '#8af0ff', pattern: 'glass', storage: { role: 'growth', feDraw: 15 } }).id,

    // Core & Drives & Cells
    ME_CONTROLLER: registerModBlock({ key: 'me_controller', name: 'Controller ME / RS', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.5, light: 12, color: '#242938', accent: '#6be6ff', pattern: 'reactor', storage: { role: 'controller', channels: 32, feDraw: 20 } }).id,
    ME_DRIVE: registerModBlock({ key: 'me_drive', name: 'Disk Drive / ME Drive', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 6, color: '#59e08a', accent: '#6be6ff', pattern: 'me_drive', storage: { role: 'drive', capacityBytes: 65536, feDraw: 12 } }).id,

    CELL_1K: registerModBlock({ key: 'cell_1k', name: 'Cellule / Disque 1k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#6be6a8', accent: '#2b7a52', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 1024 } }).id,
    CELL_4K: registerModBlock({ key: 'cell_4k', name: 'Cellule / Disque 4k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#6bc4ff', accent: '#286499', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 4096 } }).id,
    CELL_16K: registerModBlock({ key: 'cell_16k', name: 'Cellule / Disque 16k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#f2c144', accent: '#8c6414', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 16384 } }).id,
    CELL_64K: registerModBlock({ key: 'cell_64k', name: 'Cellule / Disque 64k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#e65c9c', accent: '#8a2354', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 65536 } }).id,
    CELL_256K: registerModBlock({ key: 'cell_256k', name: 'Cellule / Disque 256k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#b46bff', accent: '#54208c', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 262144 } }).id,
    CELL_FLUID_64K: registerModBlock({ key: 'cell_fluid_64k', name: 'Cellule Fluides 64k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#3da5f5', accent: '#1a5691', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 65536 } }).id,

    STORAGE_BUS: registerModBlock({ key: 'storage_bus', name: 'External Storage / Storage Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.5, light: 3, color: '#4c566a', accent: '#62e0ff', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }).id,
    ME_GLASS_CABLE: registerModBlock({ key: 'me_glass_cable', name: 'Câble ME en Verre (8 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 3, color: '#8a72e6', accent: '#d2c4ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }).id,
    ME_STANDARD_CABLE: registerModBlock({ key: 'me_standard_cable', name: 'Câble RS / ME Standard', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.4, mass: 0.3, light: 2, color: '#5c6678', accent: '#6be6ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }).id,
    ME_COVERED_CABLE: registerModBlock({ key: 'me_covered_cable', name: 'Câble ME Couvert (8 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 3, color: '#6b52c9', accent: '#b8a3ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }).id,
    ME_DENSE_CABLE: registerModBlock({ key: 'me_dense_cable', name: 'Câble ME Dense (32 Canaux)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.5, light: 5, color: '#5639b8', accent: '#80eaff', pattern: 'cable', storage: { role: 'cable', channels: 32 } }).id,
    ME_P2P_TUNNEL: registerModBlock({ key: 'me_p2p_tunnel', name: 'Tunnel P2P (AE2)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.5, light: 5, color: '#434c5e', accent: '#d9a441', pattern: 'funnel', storage: { role: 'cable', channels: 32, feDraw: 5 } }).id,

    // Terminals & Wireless
    ME_GRID: registerModBlock({ key: 'me_grid', name: 'Grid / Terminal de Stockage', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.2, light: 9, color: '#62e0ff', accent: '#59e08a', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 6 } }).id,
    ME_CRAFTING_GRID: registerModBlock({ key: 'me_crafting_grid', name: 'Crafting Grid / Terminal de Craft', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 10, color: '#62e0ff', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }).id,
    ME_WIRELESS_ACCESS: registerModBlock({ key: 'me_wireless_access', name: 'Wireless Access Point / Transmitter', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 1.0, light: 10, color: '#4c566a', accent: '#6bf0ff', pattern: 'lantern', storage: { role: 'wireless', wirelessRange: 120, feDraw: 16 } }).id,
    PORTABLE_WIRELESS_GRID: registerModBlock({ key: 'portable_wireless_grid', name: 'Grid Sans-Fil Portable (En Vol)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#49c6e6', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'wireless', wirelessRange: 120 } }).id,
    QUANTUM_BRIDGE: registerModBlock({ key: 'quantum_bridge', name: 'Pont Quantique (Portée Infinie)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.2, mass: 3.0, light: 14, color: '#392859', accent: '#b875ff', pattern: 'spatial', storage: { role: 'quantum', wirelessRange: 999999, feDraw: 40 } }).id,

    // Autocrafting
    ME_PATTERN_GRID: registerModBlock({ key: 'me_pattern_grid', name: 'Pattern Grid / Terminal de Schémas', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 9, color: '#b46bff', accent: '#62e0ff', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }).id,
    CRAFTER_IRON: registerModBlock({ key: 'crafter_iron', name: 'Crafter / Pattern Provider (Fer ×1)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.6, light: 4, color: '#9ba3ad', accent: '#62e0ff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 1, feDraw: 10 } }).id,
    CRAFTER_GOLD: registerModBlock({ key: 'crafter_gold', name: 'Crafter / Pattern Provider (Or ×2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.8, light: 5, color: '#f0c44d', accent: '#62e0ff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 2, feDraw: 15 } }).id,
    CRAFTER_DIAMOND: registerModBlock({ key: 'crafter_diamond', name: 'Crafter / Pattern Provider (Diamant ×4)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.0, light: 7, color: '#52e0e6', accent: '#ffffff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 4, feDraw: 25 } }).id,
    CRAFTER_NETHERITE: registerModBlock({ key: 'crafter_netherite', name: 'Crafter / Pattern Provider (Netherite ×8)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 2.4, light: 9, color: '#453c47', accent: '#c459f0', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 8, feDraw: 40 } }).id,
    MOLECULAR_ASSEMBLER: registerModBlock({ key: 'molecular_assembler', name: 'Assembleur Moléculaire (AE2)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.4, light: 8, color: '#8ad6f5', accent: '#ffffff', pattern: 'glass', storage: { role: 'crafter', craftSpeed: 3, feDraw: 12 } }).id,
    CRAFTING_STORAGE: registerModBlock({ key: 'crafting_storage', name: 'Crafting CPU — Stockage 64k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 6, color: '#434c5e', accent: '#9e75ff', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 65536, feDraw: 12 } }).id,
    CRAFTING_COPROCESSOR: registerModBlock({ key: 'crafting_coprocessor', name: 'Crafting CPU — Co-Processeur', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 7, color: '#434c5e', accent: '#f2c144', pattern: 'energy_cube', storage: { role: 'cpu', craftSpeed: 2, feDraw: 12 } }).id,

    // Buses, Upgrades & Spatial AE2
    IMPORT_BUS: registerModBlock({ key: 'import_bus', name: 'Importer / Import Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#49c6e6', accent: '#4ce067', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }).id,
    EXPORT_BUS: registerModBlock({ key: 'export_bus', name: 'Exporter / Export Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#49c6e6', accent: '#f28b38', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }).id,
    CARD_SPEED: registerModBlock({ key: 'card_speed', name: 'Carte d\'Amélioration Speed', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#f5cf47', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_STACK: registerModBlock({ key: 'card_stack', name: 'Carte d\'Amélioration Stack', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#59e08a', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_REGULATOR: registerModBlock({ key: 'card_regulator', name: 'Carte d\'Amélioration Regulator', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#62c4ff', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    FORMATION_PLANE: registerModBlock({ key: 'formation_plane', name: 'Constructor / Formation Plane', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#4ce067', accent: '#c4ffd2', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }).id,
    ANNIHILATION_PLANE: registerModBlock({ key: 'annihilation_plane', name: 'Destructor / Annihilation Plane', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#e65353', accent: '#ffb8b8', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }).id,

    SPATIAL_PYLON: registerModBlock({ key: 'spatial_pylon', name: 'Pylône Spatial (AE2)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 1.5, light: 11, color: '#7852e6', accent: '#b8f0ff', pattern: 'spatial', storage: { role: 'spatial', feDraw: 12 } }).id,
    SPATIAL_IO_PORT: registerModBlock({ key: 'spatial_io_port', name: 'Port IO Spatial (Capture Pièce)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.2, light: 10, color: '#394054', accent: '#b875ff', pattern: 'inscriber', storage: { role: 'spatial', feDraw: 25 } }).id,
    SPATIAL_CELL: registerModBlock({ key: 'spatial_cell', name: 'Cellule Spatiale 16×16', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 7, color: '#9a59f0', accent: '#80f0ff', pattern: 'spatial', storage: { role: 'spatial' } }).id,
  };

  CREATE_RECIPES.push(
    { id: 'ae_logic_proc', station: 'press', stationLabel: 'Inscriber (Presse Logique)', inputs: [{ blockId: ID.GOLD_INGOT, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.LOGIC_PROCESSOR, count: 2 } },
    { id: 'ae_calc_proc', station: 'press', stationLabel: 'Inscriber (Presse Calcul)', inputs: [{ blockId: ids.CERTUS_CRYSTAL, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.CALCULATION_PROCESSOR, count: 2 } },
    { id: 'ae_eng_proc', station: 'press', stationLabel: 'Inscriber (Presse Ingénierie)', inputs: [{ blockId: ID.DIAMOND_ORE, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.ENGINEERING_PROCESSOR, count: 2 } },
    { id: 'ae_controller', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.SKYSTONE, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }, { blockId: ids.CERTUS_CRYSTAL, count: 2 }], output: { blockId: ids.ME_CONTROLLER, count: 1 } },
    { id: 'ae_drive', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.ME_DRIVE, count: 1 } },
    { id: 'ae_cell_64k', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.CALCULATION_PROCESSOR, count: 2 }, { blockId: ids.CERTUS_CRYSTAL, count: 4 }], output: { blockId: ids.CELL_64K, count: 1 } },
    { id: 'ae_cell_256k', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.CELL_64K, count: 3 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.CELL_256K, count: 1 } },
    { id: 'ae_cgrid', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.ME_GRID, count: 1 }, { blockId: ID.CRAFTING_TABLE, count: 1 }, { blockId: ids.CALCULATION_PROCESSOR, count: 1 }], output: { blockId: ids.ME_CRAFTING_GRID, count: 1 } },
    { id: 'ae_wireless_grid', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.ME_CRAFTING_GRID, count: 1 }, { blockId: ids.ME_WIRELESS_ACCESS, count: 1 }], output: { blockId: ids.PORTABLE_WIRELESS_GRID, count: 1 } },
    { id: 'ae_quantum', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.SKYSTONE, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 4 }], output: { blockId: ids.QUANTUM_BRIDGE, count: 1 } },
    { id: 'ae_spatial_io', station: 'hand', stationLabel: 'Spatial AE2', inputs: [{ blockId: ids.SPATIAL_PYLON, count: 2 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.SPATIAL_IO_PORT, count: 1 } },
  );

  registeredIds = ids;
  return ids;
}

export class DigitalStorageEngine {
  public ids: StorageIds;
  public items = new Map<number, number>();
  public patterns = new Set<string>();
  public craftQueue: AutocraftJob[] = [];
  public spatialSnapshot: SpatialSnapshot | null = null;
  public status: StorageNetworkStatus;

  private scanTimer = 0;
  private growthTimer = 0;

  constructor() {
    this.ids = registerStorageMod();
    this.status = {
      online: true,
      controllers: 1,
      drives: 1,
      externalStorages: 0,
      channelsUsed: 4,
      channelsMax: 32,
      channelModeAE2: false,
      channelsOverloaded: false,
      wirelessAvailable: true,
      quantumLinked: false,
      craftingCpus: 1,
      coprocessors: 1,
      totalBytes: 262144,
      usedBytes: 0,
    };

    // Pre-seed starter digital network items & patterns for immediate testing
    this.deposit(ID.IRON_INGOT, 64);
    this.deposit(ID.COPPER_INGOT, 64);
    this.deposit(ID.ZINC_INGOT, 64);
    this.deposit(ID.ANDESITE, 128);
    this.deposit(ID.OAK_LOG, 64);
    this.deposit(this.ids.CERTUS_CRYSTAL, 32);
    this.deposit(this.ids.PRESS_CALCULATION, 1);
    this.deposit(this.ids.PRESS_ENGINEERING, 1);
    this.deposit(this.ids.PRESS_LOGIC, 1);
    this.deposit(this.ids.PRESS_SILICON, 1);
    this.patterns.add('planks_oak');
    this.patterns.add('andesite_alloy_hand');
    this.patterns.add('cogwheel');
    this.patterns.add('ae_logic_proc');
    this.patterns.add('ae_calc_proc');
    this.patterns.add('ae_eng_proc');
  }

  public serialize(): SerializedStorageState {
    return {
      channelModeAE2: this.status.channelModeAE2,
      items: Array.from(this.items.entries()),
      patterns: Array.from(this.patterns),
      spatialSnapshot: this.spatialSnapshot,
    };
  }

  public deserialize(data?: SerializedStorageState): void {
    if (!data) return;
    this.status.channelModeAE2 = Boolean(data.channelModeAE2);
    if (Array.isArray(data.items)) {
      this.items.clear();
      for (const [id, cnt] of data.items) {
        if (cnt > 0) this.items.set(id, cnt);
      }
    }
    if (Array.isArray(data.patterns)) {
      this.patterns = new Set(data.patterns);
    }
    this.spatialSnapshot = data.spatialSnapshot ?? null;
  }

  public deposit(blockIdVal: number, count: number): number {
    if (blockIdVal <= 0 || count <= 0) return 0;
    const prev = this.items.get(blockIdVal) ?? 0;
    this.items.set(blockIdVal, prev + count);
    this.recalcBytes();
    return count;
  }

  public withdraw(blockIdVal: number, count: number): number {
    const have = this.items.get(blockIdVal) ?? 0;
    const take = Math.min(have, count);
    if (take <= 0) return 0;
    const left = have - take;
    if (left <= 0) this.items.delete(blockIdVal);
    else this.items.set(blockIdVal, left);
    this.recalcBytes();
    return take;
  }

  public count(blockIdVal: number): number {
    return this.items.get(blockIdVal) ?? 0;
  }

  private recalcBytes(): void {
    let used = 0;
    for (const cnt of this.items.values()) {
      used += 64 + Math.ceil(cnt / 4);
    }
    this.status.usedBytes = used;
  }

  public toggleChannelMode(): boolean {
    this.status.channelModeAE2 = !this.status.channelModeAE2;
    this.status.channelsOverloaded =
      this.status.channelModeAE2 && this.status.channelsUsed > this.status.channelsMax;
    return this.status.channelModeAE2;
  }

  public queueAutocraft(recipe: CreateRecipe, times = 1): { ok: boolean; reason?: string } {
    if (!this.status.online) return { ok: false, reason: 'Réseau ME/RS hors-ligne' };
    if (this.status.channelsOverloaded) return { ok: false, reason: 'Canaux AE2 saturés ! Ajoutez un Câble Dense ou Controller.' };

    for (const inp of recipe.inputs) {
      if (this.count(inp.blockId) < inp.count * times) {
        return { ok: false, reason: `Manque ${getBlock(inp.blockId).name}` };
      }
    }
    for (const inp of recipe.inputs) {
      this.withdraw(inp.blockId, inp.count * times);
    }
    this.patterns.add(recipe.id);
    this.craftQueue.push({
      recipeId: recipe.id,
      outputBlockId: recipe.output.blockId,
      remaining: recipe.output.count * times,
      progress: 0,
    });
    return { ok: true };
  }

  /**
   * AE2 Spatial Storage: captures an entire factory room (11×7 around center) into Spatial Cell!
   */
  public captureSpatialRoom(world: World, centerX: number, centerY: number): { ok: boolean; count: number } {
    const halfW = 5;
    const halfH = 3;
    const blocks: SpatialRoomBlock[] = [];

    for (let ry = -halfH; ry <= halfH; ry++) {
      for (let rx = -halfW; rx <= halfW; rx++) {
        const wx = centerX + rx;
        const wy = centerY + ry;
        if (wy < 2 || wy >= WORLD_HEIGHT - 3) continue;
        const fg = world.getBlockId(wx, wy);
        const bg = world.getBgId(wx, wy);
        if (fg === ID.BEDROCK || fg === this.ids.SPATIAL_IO_PORT || fg === this.ids.SPATIAL_PYLON) continue;
        if (fg === ID.AIR && bg === ID.AIR) continue;
        blocks.push({ rx, ry, fg, bg, meta: world.getMeta(wx, wy) });
        world.setBlock(wx, wy, ID.AIR, 0, true);
        world.setBgBlock(wx, wy, ID.AIR, true);
      }
    }

    if (blocks.length === 0) return { ok: false, count: 0 };
    this.spatialSnapshot = {
      width: halfW * 2 + 1,
      height: halfH * 2 + 1,
      blocks,
      label: `Salle capturée (${blocks.length} blocs)`,
    };
    return { ok: true, count: blocks.length };
  }

  /**
   * AE2 Spatial Storage: redeploys the captured factory room at any new world location!
   */
  public deploySpatialRoom(world: World, centerX: number, centerY: number): { ok: boolean; count: number } {
    if (!this.spatialSnapshot || this.spatialSnapshot.blocks.length === 0) {
      return { ok: false, count: 0 };
    }
    let placed = 0;
    for (const b of this.spatialSnapshot.blocks) {
      const wx = centerX + b.rx;
      const wy = centerY + b.ry;
      if (wy < 2 || wy >= WORLD_HEIGHT - 3) continue;
      if (b.fg !== ID.AIR) world.setBlock(wx, wy, b.fg, b.meta, true);
      if (b.bg !== ID.AIR) world.setBgBlock(wx, wy, b.bg, true);
      placed++;
    }
    return { ok: true, count: placed };
  }

  public update(
    world: World,
    kinetics: KineticNetworkManager,
    dt: number,
    centerX: number,
    centerY: number,
  ): void {
    // 1. Step Autocrafting CPUs
    const speed = 1 + this.status.coprocessors * 0.9;
    for (let i = this.craftQueue.length - 1; i >= 0; i--) {
      const job = this.craftQueue[i];
      job.progress += dt * speed * 1.4;
      if (job.progress >= 1) {
        job.progress = 0;
        this.deposit(job.outputBlockId, 1);
        job.remaining--;
        if (job.remaining <= 0) this.craftQueue.splice(i, 1);
      }
    }

    // 2. Scan nearby ME/RS network topology
    this.scanTimer += dt;
    if (this.scanTimer >= 0.7) {
      this.scanTimer = 0;
      this.scanNetwork(world, Math.floor(centerX), Math.floor(centerY));
    }

    // 3. Certus Quartz Budding Growth + Crystal Growth Chambers!
    this.growthTimer += dt;
    if (this.growthTimer >= 4.0) {
      this.growthTimer = 0;
      this.stepCertusGrowth(world, kinetics, Math.floor(centerX), Math.floor(centerY));
    }
  }

  private scanNetwork(world: World, cx: number, cy: number): void {
    let controllers = 0;
    let drives = 0;
    let extBus = 0;
    let devices = 0;
    let maxCh = 8;
    let wireless = false;
    let quantum = false;
    let cpus = 0;
    let coproc = 0;
    let bytes = 65536; // Base portable buffer

    for (let y = Math.max(1, cy - 26); y <= Math.min(WORLD_HEIGHT - 2, cy + 26); y++) {
      for (let x = cx - 32; x <= cx + 32; x++) {
        const bId = world.getBlockId(x, y);
        if (bId === ID.AIR) continue;
        const st = getBlock(bId).storage;
        if (!st) continue;

        if (st.role === 'controller') {
          controllers++;
          maxCh += st.channels ?? 32;
        } else if (st.role === 'drive') {
          drives++;
          devices++;
          bytes += st.capacityBytes ?? 65536;
        } else if (st.role === 'bus') {
          devices++;
          if (bId === this.ids.STORAGE_BUS) {
            extBus++;
            bytes += 32768;
          }
        } else if (st.role === 'cable') {
          if (st.channels && st.channels > maxCh) maxCh = st.channels;
        } else if (st.role === 'wireless') {
          wireless = true;
          devices++;
        } else if (st.role === 'quantum') {
          quantum = true;
          wireless = true;
          devices++;
        } else if (st.role === 'cpu') {
          devices++;
          if (bId === this.ids.CRAFTING_COPROCESSOR) coproc += st.craftSpeed ?? 2;
          else cpus++;
        } else if (st.role === 'terminal' || st.role === 'crafter' || st.role === 'inscriber' || st.role === 'spatial') {
          devices++;
        }
      }
    }

    this.status.controllers = Math.max(1, controllers);
    this.status.drives = Math.max(1, drives);
    this.status.externalStorages = extBus;
    this.status.channelsUsed = devices;
    this.status.channelsMax = maxCh;
    this.status.channelsOverloaded = this.status.channelModeAE2 && devices > maxCh;
    this.status.wirelessAvailable = wireless || quantum || true; // Portable Grid always usable once in inventory
    this.status.quantumLinked = quantum;
    this.status.craftingCpus = Math.max(1, cpus);
    this.status.coprocessors = Math.max(1, coproc);
    this.status.totalBytes = Math.max(262144, bytes);
    this.status.online = !this.status.channelsOverloaded;
    this.recalcBytes();
  }

  private stepCertusGrowth(world: World, kinetics: KineticNetworkManager, cx: number, cy: number): void {
    const dirs: Array<[number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (let y = Math.max(2, cy - 22); y <= Math.min(WORLD_HEIGHT - 3, cy + 22); y++) {
      for (let x = cx - 24; x <= cx + 24; x++) {
        const bId = world.getBlockId(x, y);
        if (bId === this.ids.BUDDING_CERTUS || bId === this.ids.CRYSTAL_GROWTH_CHAMBER) {
          for (const [dx, dy] of dirs) {
            if (world.getBlockId(x + dx, y + dy) === ID.AIR && Math.random() < 0.25) {
              world.setBlock(x + dx, y + dy, this.ids.CERTUS_CLUSTER, 0, true);
              kinetics.emitParticle(x + dx + 0.5, y + dy + 0.5, '#8af0ff', 0, -1.2, 0.6, 3);
              return;
            }
          }
        }
      }
    }
  }

  public buildDemoStorageRoom(world: World, originX: number): void {
    const sy = world.getSurfaceY(originX);
    for (let dx = -3; dx <= 8; dx++) {
      for (let dy = 1; dy <= 6; dy++) world.setBlock(originX + dx, sy - dy, ID.AIR);
      world.setBlock(originX + dx, sy, this.ids.SKYSTONE);
    }
    world.setBlock(originX - 2, sy - 1, this.ids.SPATIAL_PYLON);
    world.setBlock(originX - 2, sy - 2, this.ids.SPATIAL_PYLON);
    world.setBlock(originX - 1, sy - 1, this.ids.SPATIAL_IO_PORT);
    world.setBlock(originX, sy - 1, this.ids.ME_CONTROLLER);
    world.setBlock(originX + 1, sy - 1, this.ids.ME_DENSE_CABLE);
    world.setBlock(originX + 2, sy - 1, this.ids.ME_DRIVE);
    world.setBlock(originX + 3, sy - 1, this.ids.ME_CRAFTING_GRID);
    world.setBlock(originX + 4, sy - 1, this.ids.CRAFTING_STORAGE);
    world.setBlock(originX + 5, sy - 1, this.ids.CRAFTER_NETHERITE);
    world.setBlock(originX + 6, sy - 1, this.ids.ME_INSCRIBER);
    world.setBlock(originX + 3, sy - 2, this.ids.ME_WIRELESS_ACCESS);
    world.setBlock(originX + 7, sy - 1, this.ids.SPATIAL_PYLON);
    world.setBlock(originX + 7, sy - 2, this.ids.SPATIAL_PYLON);
  }
}
