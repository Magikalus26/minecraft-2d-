// ============================================================================
// src/mods/storage/index.ts — Complete Unified AE2 + Refined Storage (Items 1..30)
// Skystone Slabs/Stairs, Charged Certus, Silicon, Fluix, Formation/Annihilation Cores,
// Energy Acceptor, Dense Cell, Smart/Dense/P2P Cables, 1k..256k Item & Fluid Cells,
// Wireless/Quantum Ring, Full Crafting CPU Suite, ME Interface, 9 Upgrade Cards,
// Inscriber (4 Presses), Spatial Cells (2³, 16³, 128³) & Matter Cannon/Condenser!
// ============================================================================

import { ID, getBlock, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES, CreateRecipe, KineticNetworkManager } from '../../create/KineticNetwork';
import { WORLD_HEIGHT, World } from '../../world/WorldGenerator';

export interface StorageIds {
  // Worldgen, Skystone, Certus, Fluix, Silicon & Cores
  SKYSTONE: number;
  SKYSTONE_HSLAB: number;
  SKYSTONE_VSLAB: number;
  SKYSTONE_STAIRS: number;
  METEORITE_CHEST: number;
  CERTUS_QUARTZ_ORE: number;
  CHARGED_CERTUS_ORE: number;
  BUDDING_CERTUS: number;
  CERTUS_CLUSTER: number;
  CERTUS_CRYSTAL: number;
  CHARGED_CERTUS: number;
  SILICON: number;
  FLUIX_CRYSTAL: number;
  FLUIX_BLOCK: number;
  FORMATION_CORE: number;
  ANNIHILATION_CORE: number;
  PRESS_CALCULATION: number;
  PRESS_ENGINEERING: number;
  PRESS_LOGIC: number;
  PRESS_SILICON: number;
  LOGIC_PROCESSOR: number;
  CALCULATION_PROCESSOR: number;
  ENGINEERING_PROCESSOR: number;
  ME_INSCRIBER: number;
  CRYSTAL_GROWTH_CHAMBER: number;
  CRYSTAL_GROWTH_ACCELERATOR: number;
  // Core, Energy & Cables
  ME_CONTROLLER: number;
  ENERGY_ACCEPTOR: number;
  DENSE_ENERGY_CELL: number;
  ME_DRIVE: number;
  ME_CHEST: number;
  CELL_1K: number;
  CELL_4K: number;
  CELL_16K: number;
  CELL_64K: number;
  CELL_256K: number;
  CELL_CREATIVE: number;
  CELL_FLUID_1K: number;
  CELL_FLUID_4K: number;
  CELL_FLUID_16K: number;
  CELL_FLUID_64K: number;
  CELL_FLUID_256K: number;
  STORAGE_BUS: number;
  ME_GLASS_CABLE: number;
  ME_STANDARD_CABLE: number;
  ME_COVERED_CABLE: number;
  ME_SMART_CABLE: number;
  ME_DENSE_CABLE: number;
  CABLE_ANCHOR: number;
  ME_P2P_TUNNEL: number;
  // Terminals, Wireless & Quantum
  ME_GRID: number;
  ME_CRAFTING_GRID: number;
  ME_FLUID_GRID: number;
  ME_WIRELESS_ACCESS: number;
  WIRELESS_BOOSTER: number;
  PORTABLE_WIRELESS_GRID: number;
  QUANTUM_BRIDGE: number;
  QUANTUM_RING: number;
  QUANTUM_LINK_CHAMBER: number;
  QUANTUM_ENTANGLED_SINGULARITY: number;
  // Autocrafting & CPU
  ME_PATTERN_GRID: number;
  BLANK_PATTERN: number;
  CRAFTER_IRON: number;
  CRAFTER_GOLD: number;
  CRAFTER_DIAMOND: number;
  CRAFTER_NETHERITE: number;
  MOLECULAR_ASSEMBLER: number;
  CRAFTING_UNIT: number;
  CRAFTING_STORAGE_1K: number;
  CRAFTING_STORAGE_4K: number;
  CRAFTING_STORAGE_16K: number;
  CRAFTING_STORAGE: number;
  CRAFTING_STORAGE_256K: number;
  CRAFTING_COPROCESSOR: number;
  CRAFTING_MONITOR: number;
  NETWORK_TOOL: number;
  // Automation, Upgrade Cards, Spatial & Matter
  IMPORT_BUS: number;
  EXPORT_BUS: number;
  ME_INTERFACE: number;
  ME_LEVEL_EMITTER: number;
  CARD_SPEED: number;
  CARD_STACK: number;
  CARD_CAPACITY: number;
  CARD_FUZZY: number;
  CARD_INVERTER: number;
  CARD_CRAFTING: number;
  CARD_REGULATOR: number;
  UPGRADE_SILK_TOUCH: number;
  UPGRADE_FORTUNE: number;
  FORMATION_PLANE: number;
  ANNIHILATION_PLANE: number;
  SPATIAL_PYLON: number;
  SPATIAL_IO_PORT: number;
  SPATIAL_CELL_2: number;
  SPATIAL_CELL: number;
  SPATIAL_CELL_128: number;
  MATTER_CANNON: number;
  MATTER_CONDENSER: number;
  MATTER_BALL: number;
  SINGULARITY: number;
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
  poweredByMekanismFE: boolean;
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
    // 1. Skystone (+ Slabs & Stairs), Certus, Charged Certus, Silicon, Fluix & Cores
    SKYSTONE: registerModBlock({ key: 'skystone', name: 'Skystone (Météorite AE2)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 3.2, mass: 3.5, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }).id,
    SKYSTONE_HSLAB: registerModBlock({ key: 'skystone_hslab', name: 'Dalle Horiz. Skystone', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 2.5, mass: 1.7, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }).id,
    SKYSTONE_VSLAB: registerModBlock({ key: 'skystone_vslab', name: 'Dalle Vert. Skystone', category: 'storage', shape: 'vslab', solid: true, transparent: true, hardness: 2.5, mass: 1.7, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }).id,
    SKYSTONE_STAIRS: registerModBlock({ key: 'skystone_stairs', name: 'Escalier Skystone', category: 'storage', shape: 'stairs', solid: true, transparent: true, hardness: 2.7, mass: 2.4, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }).id,
    METEORITE_CHEST: registerModBlock({ key: 'meteorite_chest', name: 'Coffre de Météorite (4 Presses AE2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 6, color: '#2b323d', accent: '#62e0ff', pattern: 'chest', storage: { role: 'material' } }).id,
    CERTUS_QUARTZ_ORE: registerModBlock({ key: 'certus_quartz_ore', name: 'Minerai de Quartz de Certus', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 4, color: '#7d8085', accent: '#75e8ff', pattern: 'ore' }).id,
    CHARGED_CERTUS_ORE: registerModBlock({ key: 'charged_certus_ore', name: 'Quartz de Certus Chargé (Minerai)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 9, color: '#697280', accent: '#9ef2ff', pattern: 'ore' }).id,
    BUDDING_CERTUS: registerModBlock({ key: 'budding_certus_quartz', name: 'Quartz de Certus Bourgeonnant', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 2.3, light: 7, color: '#6bcce6', accent: '#c4f6ff', pattern: 'cut_stone', storage: { role: 'growth' } }).id,
    CERTUS_CLUSTER: registerModBlock({ key: 'certus_quartz_cluster', name: 'Amas de Cristaux de Certus', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 8, color: '#75e8ff', accent: '#ffffff', pattern: 'crystal_cluster', storage: { role: 'material' } }).id,
    CERTUS_CRYSTAL: registerModBlock({ key: 'certus_quartz_crystal', name: 'Cristal de Quartz de Certus', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#8af0ff', accent: '#42a8c9', pattern: 'crystal_cluster', storage: { role: 'material' } }).id,
    CHARGED_CERTUS: registerModBlock({ key: 'charged_certus_quartz', name: 'Quartz de Certus Chargé', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 9, color: '#b8f7ff', accent: '#49d6ff', pattern: 'crystal_cluster', storage: { role: 'material' } }).id,
    SILICON: registerModBlock({ key: 'silicon', name: 'Silicium (Silicon)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 0, color: '#5c586b', accent: '#948ea8', pattern: 'sheet', storage: { role: 'material' } }).id,
    FLUIX_CRYSTAL: registerModBlock({ key: 'fluix_crystal', name: 'Cristal de Quartz Fluix', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#9c52e6', accent: '#ff70c8', pattern: 'crystal_cluster', storage: { role: 'material' } }).id,
    FLUIX_BLOCK: registerModBlock({ key: 'fluix_block', name: 'Bloc de Quartz Fluix', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 8, color: '#753db8', accent: '#d97aff', pattern: 'cut_stone', storage: { role: 'material' } }).id,
    FORMATION_CORE: registerModBlock({ key: 'formation_core', name: 'Cœur de Formation', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#62e0ff', accent: '#ffffff', pattern: 'mechanism', storage: { role: 'material' } }).id,
    ANNIHILATION_CORE: registerModBlock({ key: 'annihilation_core', name: 'Cœur d\'Annihilation', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#e662b8', accent: '#ffffff', pattern: 'mechanism', storage: { role: 'material' } }).id,

    PRESS_CALCULATION: registerModBlock({ key: 'press_calculation', name: 'Inscriber Calculation Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#75e8ff', pattern: 'inscriber', storage: { role: 'press' } }).id,
    PRESS_ENGINEERING: registerModBlock({ key: 'press_engineering', name: 'Inscriber Engineering Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#52f0ff', pattern: 'inscriber', storage: { role: 'press' } }).id,
    PRESS_LOGIC: registerModBlock({ key: 'press_logic', name: 'Inscriber Logic Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#f5cf47', pattern: 'inscriber', storage: { role: 'press' } }).id,
    PRESS_SILICON: registerModBlock({ key: 'press_silicon', name: 'Inscriber Silicon Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#b894ff', pattern: 'inscriber', storage: { role: 'press' } }).id,

    LOGIC_PROCESSOR: registerModBlock({ key: 'logic_processor', name: 'Processeur Logique', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#f5cf47', accent: '#9e7514', pattern: 'mechanism', storage: { role: 'material' } }).id,
    CALCULATION_PROCESSOR: registerModBlock({ key: 'calculation_processor', name: 'Processeur de Calcul', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#75e8ff', accent: '#2b7a94', pattern: 'mechanism', storage: { role: 'material' } }).id,
    ENGINEERING_PROCESSOR: registerModBlock({ key: 'engineering_processor', name: 'Processeur d\'Ingénierie', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#52c4ff', accent: '#22599e', pattern: 'mechanism', storage: { role: 'material' } }).id,

    ME_INSCRIBER: registerModBlock({ key: 'me_inscriber', name: 'Inscriber AE2 (4 Presses)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.7, light: 5, color: '#4c566a', accent: '#75e8ff', pattern: 'inscriber', storage: { role: 'inscriber', feDraw: 10 } }).id,
    CRYSTAL_GROWTH_CHAMBER: registerModBlock({ key: 'crystal_growth_chamber', name: 'Chambre Croissance Cristaux', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.6, light: 8, color: '#3b4a5e', accent: '#8af0ff', pattern: 'glass', storage: { role: 'growth', feDraw: 15 } }).id,
    CRYSTAL_GROWTH_ACCELERATOR: registerModBlock({ key: 'crystal_growth_accelerator', name: 'Accélérateur Croissance Cristaux', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.8, light: 9, color: '#323c4d', accent: '#9c52e6', pattern: 'reactor', storage: { role: 'growth', feDraw: 12 } }).id,

    // 2. Core, Energy, Drives & All 1k..256k Item & Fluid Cells
    ME_CONTROLLER: registerModBlock({ key: 'me_controller', name: 'Controller ME / RS', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.5, light: 12, color: '#242938', accent: '#6be6ff', pattern: 'reactor', storage: { role: 'controller', channels: 32, feDraw: 20 } }).id,
    ENERGY_ACCEPTOR: registerModBlock({ key: 'energy_acceptor', name: 'Accepteur d\'Énergie (FE→AE)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.8, light: 7, color: '#3c4554', accent: '#4ce067', pattern: 'energy_cube', storage: { role: 'controller', feDraw: 0 } }).id,
    DENSE_ENERGY_CELL: registerModBlock({ key: 'dense_energy_cell', name: 'Cellule d\'Énergie Dense AE2', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.0, light: 9, color: '#4c3875', accent: '#8af0ff', pattern: 'energy_cube', storage: { role: 'controller', feDraw: 0 } }).id,
    ME_DRIVE: registerModBlock({ key: 'me_drive', name: 'Baie à Disques (ME / Disk Drive)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 6, color: '#59e08a', accent: '#6be6ff', pattern: 'me_drive', storage: { role: 'drive', capacityBytes: 65536, feDraw: 12 } }).id,
    ME_CHEST: registerModBlock({ key: 'me_chest', name: 'Coffre ME (ME Chest)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 6, color: '#4c566a', accent: '#62e0ff', pattern: 'chest', storage: { role: 'drive', capacityBytes: 16384, feDraw: 6 } }).id,

    CELL_1K: registerModBlock({ key: 'cell_1k', name: 'Cellule / Disque 1k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#6be6a8', accent: '#2b7a52', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 1024 } }).id,
    CELL_4K: registerModBlock({ key: 'cell_4k', name: 'Cellule / Disque 4k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#6bc4ff', accent: '#286499', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 4096 } }).id,
    CELL_16K: registerModBlock({ key: 'cell_16k', name: 'Cellule / Disque 16k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#f2c144', accent: '#8c6414', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 16384 } }).id,
    CELL_64K: registerModBlock({ key: 'cell_64k', name: 'Cellule / Disque 64k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#e65c9c', accent: '#8a2354', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 65536 } }).id,
    CELL_256K: registerModBlock({ key: 'cell_256k', name: 'Cellule / Disque 256k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#b46bff', accent: '#54208c', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 262144 } }).id,
    CELL_CREATIVE: registerModBlock({ key: 'creative_storage_cell', name: 'Disque / Cellule Créatif ∞', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 10, color: '#9c4ce6', accent: '#ffe16b', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 99999999 } }).id,

    CELL_FLUID_1K: registerModBlock({ key: 'cell_fluid_1k', name: 'Cellule Fluides 1k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#45a8f5', accent: '#2b7a52', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 1024 } }).id,
    CELL_FLUID_4K: registerModBlock({ key: 'cell_fluid_4k', name: 'Cellule Fluides 4k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#45a8f5', accent: '#286499', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 4096 } }).id,
    CELL_FLUID_16K: registerModBlock({ key: 'cell_fluid_16k', name: 'Cellule Fluides 16k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#45a8f5', accent: '#f2c144', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 16384 } }).id,
    CELL_FLUID_64K: registerModBlock({ key: 'cell_fluid_64k', name: 'Cellule Fluides 64k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#3da5f5', accent: '#e65c9c', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 65536 } }).id,
    CELL_FLUID_256K: registerModBlock({ key: 'cell_fluid_256k', name: 'Cellule Fluides 256k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#3da5f5', accent: '#b46bff', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 262144 } }).id,

    STORAGE_BUS: registerModBlock({ key: 'storage_bus', name: 'External Storage / ME Storage Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.5, light: 3, color: '#4c566a', accent: '#62e0ff', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }).id,
    ME_GLASS_CABLE: registerModBlock({ key: 'me_glass_cable', name: 'Câble en Verre Fluix (8 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 3, color: '#8a72e6', accent: '#d2c4ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }).id,
    ME_STANDARD_CABLE: registerModBlock({ key: 'me_standard_cable', name: 'Câble RS / ME Standard', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.4, mass: 0.3, light: 2, color: '#5c6678', accent: '#6be6ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }).id,
    ME_COVERED_CABLE: registerModBlock({ key: 'me_covered_cable', name: 'Câble Couvert (Covered Cable)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 3, color: '#6b52c9', accent: '#b8a3ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }).id,
    ME_SMART_CABLE: registerModBlock({ key: 'me_smart_cable', name: 'Câble Intelligent (Smart Cable 8 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 5, color: '#6b52c9', accent: '#62f0ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }).id,
    ME_DENSE_CABLE: registerModBlock({ key: 'me_dense_cable', name: 'Câble Dense (32 Canaux)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.5, light: 5, color: '#5639b8', accent: '#80eaff', pattern: 'cable', storage: { role: 'cable', channels: 32 } }).id,
    CABLE_ANCHOR: registerModBlock({ key: 'cable_anchor', name: 'Ancre de Câble (Cable Anchor)', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 0, color: '#8d969e', accent: '#4c566a', pattern: 'mechanism', storage: { role: 'cable' } }).id,
    ME_P2P_TUNNEL: registerModBlock({ key: 'me_p2p_tunnel', name: 'Tunnel P2P (Items/Fluides/FE/Redstone)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.5, light: 5, color: '#434c5e', accent: '#d9a441', pattern: 'funnel', storage: { role: 'cable', channels: 32, feDraw: 5 } }).id,

    // 3. Terminals, Wireless & Quantum Ring
    ME_GRID: registerModBlock({ key: 'me_grid', name: 'Grid / ME Terminal de Stockage', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.2, light: 9, color: '#62e0ff', accent: '#59e08a', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 6 } }).id,
    ME_CRAFTING_GRID: registerModBlock({ key: 'me_crafting_grid', name: 'Crafting Grid / ME Crafting Terminal', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 10, color: '#62e0ff', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }).id,
    ME_FLUID_GRID: registerModBlock({ key: 'me_fluid_grid', name: 'Terminal de Fluides (Fluid Grid)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.2, light: 9, color: '#3da5f5', accent: '#8af0ff', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 6 } }).id,
    ME_WIRELESS_ACCESS: registerModBlock({ key: 'me_wireless_access', name: 'Émetteur Sans-Fil (Wireless Access Point)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 1.0, light: 10, color: '#4c566a', accent: '#6bf0ff', pattern: 'lantern', storage: { role: 'wireless', wirelessRange: 120, feDraw: 16 } }).id,
    WIRELESS_BOOSTER: registerModBlock({ key: 'wireless_booster', name: 'Carte Wireless Booster', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 4, color: '#62e0ff', accent: '#9c52e6', pattern: 'sheet', storage: { role: 'material' } }).id,
    PORTABLE_WIRELESS_GRID: registerModBlock({ key: 'portable_wireless_grid', name: 'Wireless Crafting Grid Portable', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#49c6e6', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'wireless', wirelessRange: 120 } }).id,
    QUANTUM_BRIDGE: registerModBlock({ key: 'quantum_bridge', name: 'Pont Quantique (Portée Infinie)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.2, mass: 3.0, light: 14, color: '#392859', accent: '#b875ff', pattern: 'spatial', storage: { role: 'quantum', wirelessRange: 999999, feDraw: 40 } }).id,
    QUANTUM_RING: registerModBlock({ key: 'quantum_ring', name: 'ME Quantum Ring', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.2, mass: 2.8, light: 10, color: '#323a4a', accent: '#9c52e6', pattern: 'casing', storage: { role: 'quantum', wirelessRange: 999999, feDraw: 20 } }).id,
    QUANTUM_LINK_CHAMBER: registerModBlock({ key: 'quantum_link_chamber', name: 'Quantum Link Chamber', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 2.2, mass: 2.6, light: 14, color: '#4a3275', accent: '#80f0ff', pattern: 'glass', storage: { role: 'quantum', wirelessRange: 999999, feDraw: 30 } }).id,
    QUANTUM_ENTANGLED_SINGULARITY: registerModBlock({ key: 'quantum_entangled_singularity', name: 'Singularité Intriquée', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 12, color: '#6b32b8', accent: '#ff70ff', pattern: 'mechanism', storage: { role: 'material' } }).id,

    // 4. Autocrafting & Full Crafting CPU Suite
    ME_PATTERN_GRID: registerModBlock({ key: 'me_pattern_grid', name: 'Terminal de Schémas (Pattern Grid)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 9, color: '#b46bff', accent: '#62e0ff', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }).id,
    BLANK_PATTERN: registerModBlock({ key: 'blank_pattern', name: 'Schéma Vierge (Blank Pattern)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 0, color: '#cfd8e3', accent: '#62e0ff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CRAFTER_IRON: registerModBlock({ key: 'crafter_iron', name: 'Crafter / Pattern Provider (Fer ×1)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.6, light: 4, color: '#9ba3ad', accent: '#62e0ff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 1, feDraw: 10 } }).id,
    CRAFTER_GOLD: registerModBlock({ key: 'crafter_gold', name: 'Crafter / Pattern Provider (Or ×2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.8, light: 5, color: '#f0c44d', accent: '#62e0ff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 2, feDraw: 15 } }).id,
    CRAFTER_DIAMOND: registerModBlock({ key: 'crafter_diamond', name: 'Crafter / Pattern Provider (Diamant ×4)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.0, light: 7, color: '#52e0e6', accent: '#ffffff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 4, feDraw: 25 } }).id,
    CRAFTER_NETHERITE: registerModBlock({ key: 'crafter_netherite', name: 'Crafter / Pattern Provider (Netherite ×8)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 2.4, light: 9, color: '#453c47', accent: '#c459f0', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 8, feDraw: 40 } }).id,
    MOLECULAR_ASSEMBLER: registerModBlock({ key: 'molecular_assembler', name: 'Assembleur Moléculaire (AE2)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.4, light: 8, color: '#8ad6f5', accent: '#ffffff', pattern: 'glass', storage: { role: 'crafter', craftSpeed: 3, feDraw: 12 } }).id,
    CRAFTING_UNIT: registerModBlock({ key: 'crafting_unit', name: 'Unité de Craft (Crafting Unit)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 4, color: '#434c5e', accent: '#75e8ff', pattern: 'casing', storage: { role: 'cpu', feDraw: 6 } }).id,
    CRAFTING_STORAGE_1K: registerModBlock({ key: 'crafting_storage_1k', name: 'Crafting Storage 1k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.6, light: 5, color: '#434c5e', accent: '#6be6a8', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 1024, feDraw: 8 } }).id,
    CRAFTING_STORAGE_4K: registerModBlock({ key: 'crafting_storage_4k', name: 'Crafting Storage 4k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.6, light: 5, color: '#434c5e', accent: '#6bc4ff', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 4096, feDraw: 9 } }).id,
    CRAFTING_STORAGE_16K: registerModBlock({ key: 'crafting_storage_16k', name: 'Crafting Storage 16k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.7, light: 6, color: '#434c5e', accent: '#f2c144', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 16384, feDraw: 10 } }).id,
    CRAFTING_STORAGE: registerModBlock({ key: 'crafting_storage', name: 'Crafting Storage 64k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 6, color: '#434c5e', accent: '#9e75ff', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 65536, feDraw: 12 } }).id,
    CRAFTING_STORAGE_256K: registerModBlock({ key: 'crafting_storage_256k', name: 'Crafting Storage 256k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 1.9, light: 8, color: '#434c5e', accent: '#ff70e6', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 262144, feDraw: 16 } }).id,
    CRAFTING_COPROCESSOR: registerModBlock({ key: 'crafting_coprocessor', name: 'Crafting Co-Processing Unit', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 7, color: '#434c5e', accent: '#f2c144', pattern: 'energy_cube', storage: { role: 'cpu', craftSpeed: 2, feDraw: 12 } }).id,
    CRAFTING_MONITOR: registerModBlock({ key: 'crafting_monitor', name: 'Moniteur de Craft (Crafting Monitor)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.5, light: 9, color: '#434c5e', accent: '#59e08a', pattern: 'me_terminal', storage: { role: 'cpu', feDraw: 8 } }).id,
    NETWORK_TOOL: registerModBlock({ key: 'network_tool', name: 'Gestionnaire de Réseau (Network Tool)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#434c5e', accent: '#62e0ff', pattern: 'gear_item', storage: { role: 'terminal' } }).id,

    // 5. Automation Buses, ME Interface, 9 Cards, Spatial Cells & Matter Cannon
    IMPORT_BUS: registerModBlock({ key: 'import_bus', name: 'Importateur / ME Import Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#49c6e6', accent: '#4ce067', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }).id,
    EXPORT_BUS: registerModBlock({ key: 'export_bus', name: 'Exportateur / ME Export Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#49c6e6', accent: '#f28b38', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }).id,
    ME_INTERFACE: registerModBlock({ key: 'me_interface', name: 'Interface ME (Pont Create/Mekanism)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 7, color: '#4c566a', accent: '#80f0ff', pattern: 'energy_cube', storage: { role: 'bus', feDraw: 6 } }).id,
    ME_LEVEL_EMITTER: registerModBlock({ key: 'me_level_emitter', name: 'Émetteur de Niveau (Level Emitter)', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 8, color: '#4c566a', accent: '#ff3838', pattern: 'torch', storage: { role: 'bus', feDraw: 2 } }).id,

    CARD_SPEED: registerModBlock({ key: 'card_speed', name: 'Speed Card (Réseau)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#f5cf47', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_STACK: registerModBlock({ key: 'card_stack', name: 'Stack Card (Réseau)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#59e08a', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_CAPACITY: registerModBlock({ key: 'card_capacity', name: 'Capacity Card (Réseau)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#62e0ff', accent: '#2b5994', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_FUZZY: registerModBlock({ key: 'card_fuzzy', name: 'Fuzzy Card (Réseau)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#d99e4c', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_INVERTER: registerModBlock({ key: 'card_inverter', name: 'Inverter Card (Réseau)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#e65353', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_CRAFTING: registerModBlock({ key: 'card_crafting', name: 'Crafting Card (Réseau)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#b46bff', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    CARD_REGULATOR: registerModBlock({ key: 'card_regulator', name: 'Regulator Upgrade (Réseau)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#62c4ff', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }).id,
    UPGRADE_SILK_TOUCH: registerModBlock({ key: 'upgrade_silk_touch', name: 'Silk Touch Upgrade (Destructor)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 3, color: '#e8d4ff', accent: '#9c52e6', pattern: 'sheet', storage: { role: 'material' } }).id,
    UPGRADE_FORTUNE: registerModBlock({ key: 'upgrade_fortune', name: 'Fortune Upgrade (Destructor)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 3, color: '#52e0ff', accent: '#f5cf47', pattern: 'sheet', storage: { role: 'material' } }).id,

    FORMATION_PLANE: registerModBlock({ key: 'formation_plane', name: 'Constructor / ME Formation Plane', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#4ce067', accent: '#c4ffd2', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }).id,
    ANNIHILATION_PLANE: registerModBlock({ key: 'annihilation_plane', name: 'Destructor / ME Annihilation Plane', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#e65353', accent: '#ffb8b8', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }).id,

    SPATIAL_PYLON: registerModBlock({ key: 'spatial_pylon', name: 'Pylône Spatial (AE2)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 1.5, light: 11, color: '#7852e6', accent: '#b8f0ff', pattern: 'spatial', storage: { role: 'spatial', feDraw: 12 } }).id,
    SPATIAL_IO_PORT: registerModBlock({ key: 'spatial_io_port', name: 'Port IO Spatial (Capture Pièce)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.2, light: 10, color: '#394054', accent: '#b875ff', pattern: 'inscriber', storage: { role: 'spatial', feDraw: 25 } }).id,
    SPATIAL_CELL_2: registerModBlock({ key: 'spatial_cell_2', name: 'Cellule Spatiale 2³', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#6bc4ff', accent: '#9a59f0', pattern: 'spatial', storage: { role: 'spatial' } }).id,
    SPATIAL_CELL: registerModBlock({ key: 'spatial_cell', name: 'Cellule Spatiale 16³', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 7, color: '#9a59f0', accent: '#80f0ff', pattern: 'spatial', storage: { role: 'spatial' } }).id,
    SPATIAL_CELL_128: registerModBlock({ key: 'spatial_cell_128', name: 'Cellule Spatiale 128³', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.4, light: 10, color: '#e66bff', accent: '#ffffff', pattern: 'spatial', storage: { role: 'spatial' } }).id,

    MATTER_CANNON: registerModBlock({ key: 'matter_cannon', name: 'Canon à Matière (Matter Cannon)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 6, color: '#4c566a', accent: '#ff70e6', pattern: 'laser', storage: { role: 'material' } }).id,
    MATTER_CONDENSER: registerModBlock({ key: 'matter_condenser', name: 'Condenseur de Matière (Singularité)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 8, color: '#394052', accent: '#c459f0', pattern: 'reactor', storage: { role: 'inscriber', feDraw: 15 } }).id,
    MATTER_BALL: registerModBlock({ key: 'matter_ball', name: 'Bille de Matière (Matter Ball)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 3, color: '#b894ff', accent: '#ffffff', pattern: 'crushed', storage: { role: 'material' } }).id,
    SINGULARITY: registerModBlock({ key: 'singularity', name: 'Singularité (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 11, color: '#241838', accent: '#b875ff', pattern: 'mechanism', storage: { role: 'material' } }).id,
  };

  CREATE_RECIPES.push(
    { id: 'ae_silicon', station: 'hand', stationLabel: 'Four / AE2', inputs: [{ blockId: ids.CERTUS_CRYSTAL, count: 1 }], output: { blockId: ids.SILICON, count: 2 } },
    { id: 'ae_fluix', station: 'mixer', stationLabel: 'Croissance Fluix', inputs: [{ blockId: ids.CHARGED_CERTUS, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }, { blockId: ID.QUARTZ_ORE, count: 1 }], output: { blockId: ids.FLUIX_CRYSTAL, count: 2 } },
    { id: 'ae_logic_proc', station: 'press', stationLabel: 'Inscriber (Presse Logique)', inputs: [{ blockId: ID.GOLD_INGOT, count: 1 }, { blockId: ids.SILICON, count: 1 }], output: { blockId: ids.LOGIC_PROCESSOR, count: 2 } },
    { id: 'ae_calc_proc', station: 'press', stationLabel: 'Inscriber (Presse Calcul)', inputs: [{ blockId: ids.CERTUS_CRYSTAL, count: 1 }, { blockId: ids.SILICON, count: 1 }], output: { blockId: ids.CALCULATION_PROCESSOR, count: 2 } },
    { id: 'ae_eng_proc', station: 'press', stationLabel: 'Inscriber (Presse Ingénierie)', inputs: [{ blockId: ID.DIAMOND_ORE, count: 1 }, { blockId: ids.SILICON, count: 1 }], output: { blockId: ids.ENGINEERING_PROCESSOR, count: 2 } },
    { id: 'ae_form_core', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.FLUIX_CRYSTAL, count: 1 }, { blockId: ids.LOGIC_PROCESSOR, count: 1 }], output: { blockId: ids.FORMATION_CORE, count: 2 } },
    { id: 'ae_annih_core', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.FLUIX_CRYSTAL, count: 1 }, { blockId: ids.CALCULATION_PROCESSOR, count: 1 }], output: { blockId: ids.ANNIHILATION_CORE, count: 2 } },
    { id: 'ae_controller', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.SKYSTONE, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }, { blockId: ids.FLUIX_CRYSTAL, count: 2 }], output: { blockId: ids.ME_CONTROLLER, count: 1 } },
    { id: 'ae_acceptor', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.FLUIX_CRYSTAL, count: 2 }], output: { blockId: ids.ENERGY_ACCEPTOR, count: 1 } },
    { id: 'ae_drive', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.ME_DRIVE, count: 1 } },
    { id: 'ae_cell_64k', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.CALCULATION_PROCESSOR, count: 2 }, { blockId: ids.CERTUS_CRYSTAL, count: 4 }], output: { blockId: ids.CELL_64K, count: 1 } },
    { id: 'ae_cell_256k', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.CELL_64K, count: 3 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.CELL_256K, count: 1 } },
    { id: 'ae_interface', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.FORMATION_CORE, count: 1 }, { blockId: ids.ANNIHILATION_CORE, count: 1 }, { blockId: ID.IRON_INGOT, count: 2 }], output: { blockId: ids.ME_INTERFACE, count: 1 } },
    { id: 'ae_cgrid', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.ME_GRID, count: 1 }, { blockId: ID.CRAFTING_TABLE, count: 1 }, { blockId: ids.CALCULATION_PROCESSOR, count: 1 }], output: { blockId: ids.ME_CRAFTING_GRID, count: 1 } },
    { id: 'ae_wireless_grid', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.ME_CRAFTING_GRID, count: 1 }, { blockId: ids.ME_WIRELESS_ACCESS, count: 1 }], output: { blockId: ids.PORTABLE_WIRELESS_GRID, count: 1 } },
    { id: 'ae_quantum', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ids.SKYSTONE, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 4 }], output: { blockId: ids.QUANTUM_BRIDGE, count: 1 } },
    { id: 'ae_spatial_io', station: 'hand', stationLabel: 'Spatial AE2', inputs: [{ blockId: ids.SPATIAL_PYLON, count: 2 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.SPATIAL_IO_PORT, count: 1 } },
    { id: 'ae_condenser', station: 'hand', stationLabel: 'AE2 / RS', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.FLUIX_CRYSTAL, count: 2 }], output: { blockId: ids.MATTER_CONDENSER, count: 1 } },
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
      poweredByMekanismFE: true,
    };

    // Starter digital network stock & patterns
    this.deposit(ID.IRON_INGOT, 64);
    this.deposit(ID.COPPER_INGOT, 64);
    this.deposit(ID.ZINC_INGOT, 64);
    this.deposit(ID.ANDESITE, 128);
    this.deposit(ID.OAK_LOG, 64);
    this.deposit(this.ids.CERTUS_CRYSTAL, 32);
    this.deposit(this.ids.CHARGED_CERTUS, 16);
    this.deposit(this.ids.SILICON, 32);
    this.deposit(this.ids.FLUIX_CRYSTAL, 16);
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
    mekanismFeAvailable = 1000,
  ): void {
    this.status.poweredByMekanismFE = mekanismFeAvailable > 0;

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

    // 3. Certus Quartz Budding Growth + Crystal Growth Accelerators!
    this.growthTimer += dt;
    if (this.growthTimer >= 3.5) {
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
    let bytes = 65536;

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
    this.status.wirelessAvailable = wireless || quantum || true;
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
        if (
          bId === this.ids.BUDDING_CERTUS ||
          bId === this.ids.CRYSTAL_GROWTH_CHAMBER ||
          bId === this.ids.CRYSTAL_GROWTH_ACCELERATOR
        ) {
          for (const [dx, dy] of dirs) {
            if (world.getBlockId(x + dx, y + dy) === ID.AIR && Math.random() < 0.28) {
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
    for (let dx = -3; dx <= 9; dx++) {
      for (let dy = 1; dy <= 6; dy++) world.setBlock(originX + dx, sy - dy, ID.AIR);
      world.setBlock(originX + dx, sy, this.ids.SKYSTONE);
    }
    world.setBlock(originX - 3, sy - 1, this.ids.SKYSTONE_STAIRS, 0);
    world.setBlock(originX - 2, sy - 1, this.ids.SPATIAL_PYLON);
    world.setBlock(originX - 2, sy - 2, this.ids.SPATIAL_PYLON);
    world.setBlock(originX - 1, sy - 1, this.ids.SPATIAL_IO_PORT);
    world.setBlock(originX, sy - 1, this.ids.ENERGY_ACCEPTOR);
    world.setBlock(originX + 1, sy - 1, this.ids.ME_CONTROLLER);
    world.setBlock(originX + 2, sy - 1, this.ids.ME_DENSE_CABLE);
    world.setBlock(originX + 3, sy - 1, this.ids.ME_DRIVE);
    world.setBlock(originX + 4, sy - 1, this.ids.ME_CRAFTING_GRID);
    world.setBlock(originX + 5, sy - 1, this.ids.CRAFTING_STORAGE_256K);
    world.setBlock(originX + 6, sy - 1, this.ids.CRAFTER_NETHERITE);
    world.setBlock(originX + 7, sy - 1, this.ids.ME_INSCRIBER);
    world.setBlock(originX + 4, sy - 2, this.ids.ME_WIRELESS_ACCESS);
    world.setBlock(originX + 2, sy - 2, this.ids.ME_INTERFACE);
    world.setBlock(originX + 8, sy - 1, this.ids.SPATIAL_PYLON);
    world.setBlock(originX + 8, sy - 2, this.ids.SPATIAL_PYLON);
  }
}
