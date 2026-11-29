// ============================================================================
// src/mods/storage/ae2.ts — 100% Exhaustive Applied Energistics 2 (AE2)
// Skystone, Certus/Fluix/Silicon, 4 Presses, Inscriber, Charger, Vibration Chamber,
// ME Controller, Energy Cells, All Cables + Toggle Bus + P2P, ME Drive/Chest,
// 1k..256k Item/Fluid/Portable Cells, Cell Workbench, Terminals, Wireless,
// Quantum Ring/Link Card, Pattern Provider (Full/Flat), Molecular Assembler,
// Full Crafting CPU, All Buses/Planes/Monitors, 8 Upgrade Cards, Spatial & Matter!
// ============================================================================

import { ID, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES } from '../../create/KineticNetwork';

export interface AE2Ids {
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
  FLUIX_DUST: number;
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
  ME_CHARGER: number;
  VIBRATION_CHAMBER: number;
  // Core, Energy & Cables
  ME_CONTROLLER: number;
  ENERGY_ACCEPTOR: number;
  ENERGY_CELL: number;
  DENSE_ENERGY_CELL: number;
  ME_GLASS_CABLE: number;
  ME_COVERED_CABLE: number;
  ME_SMART_CABLE: number;
  ME_DENSE_CABLE: number;
  ME_DENSE_SMART_CABLE: number;
  CABLE_ANCHOR: number;
  ME_P2P_TUNNEL: number;
  ME_TOGGLE_BUS: number;
  ME_INVERTED_TOGGLE_BUS: number;
  // Storage & Cells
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
  PORTABLE_CELL_1K: number;
  PORTABLE_CELL_4K: number;
  PORTABLE_CELL_16K: number;
  PORTABLE_CELL_64K: number;
  PORTABLE_CELL_256K: number;
  CELL_WORKBENCH: number;
  STORAGE_BUS: number;
  // Terminals, Wireless & Quantum
  ME_GRID: number;
  ME_CRAFTING_GRID: number;
  ME_FLUID_GRID: number;
  ME_PATTERN_ACCESS_TERMINAL: number;
  ME_WIRELESS_ACCESS: number;
  WIRELESS_BOOSTER: number;
  AE_WIRELESS_TERMINAL: number;
  AE_WIRELESS_CRAFTING_TERMINAL: number;
  QUANTUM_BRIDGE: number;
  QUANTUM_RING: number;
  QUANTUM_LINK_CHAMBER: number;
  QUANTUM_LINK_CARD: number;
  QUANTUM_ENTANGLED_SINGULARITY: number;
  // Autocrafting & CPU
  ME_PATTERN_GRID: number;
  BLANK_PATTERN: number;
  ME_PATTERN_PROVIDER: number;
  ME_PATTERN_PROVIDER_FLAT: number;
  MOLECULAR_ASSEMBLER: number;
  CRAFTING_UNIT: number;
  CRAFTING_STORAGE_1K: number;
  CRAFTING_STORAGE_4K: number;
  CRAFTING_STORAGE_16K: number;
  CRAFTING_STORAGE: number;
  CRAFTING_STORAGE_256K: number;
  CRAFTING_COPROCESSOR: number;
  CRAFTING_MONITOR: number;
  // World Automation, Monitors & 8 Cards
  IMPORT_BUS: number;
  EXPORT_BUS: number;
  ME_INTERFACE: number;
  FORMATION_PLANE: number;
  ANNIHILATION_PLANE: number;
  ME_LEVEL_EMITTER: number;
  ME_STORAGE_MONITOR: number;
  ME_CONVERSION_MONITOR: number;
  CARD_CAPACITY: number;
  CARD_REDSTONE: number;
  CARD_FUZZY: number;
  CARD_INVERTER: number;
  CARD_ACCELERATION: number;
  CARD_CRAFTING: number;
  CARD_EQUAL_DISTRIBUTION: number;
  CARD_VOID: number;
  // Spatial, Matter & Tools
  SPATIAL_PYLON: number;
  SPATIAL_IO_PORT: number;
  SPATIAL_CELL_2: number;
  SPATIAL_CELL: number;
  SPATIAL_CELL_128: number;
  MATTER_CONDENSER: number;
  MATTER_CANNON: number;
  MATTER_BALL: number;
  SINGULARITY: number;
  COLOR_APPLICATOR: number;
  NETWORK_TOOL: number;
  METEORITE_COMPASS: number;
}

let cachedAE2Ids: AE2Ids | null = null;
let ae2RegisteredCount = 0;

export function getAE2RegisteredCount(): number {
  return ae2RegisteredCount;
}

export function registerAE2Mod(): AE2Ids {
  if (cachedAE2Ids) return cachedAE2Ids;

  const r = (def: Parameters<typeof registerModBlock>[0]): number => {
    ae2RegisteredCount++;
    return registerModBlock(def).id;
  };

  const ids: AE2Ids = {
    // 1. Skystone, Certus, Fluix, Silicon, Cores, Presses, Inscriber & Charger
    SKYSTONE: r({ key: 'skystone', name: 'Skystone (Météorite AE2)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 3.2, mass: 3.5, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }),
    SKYSTONE_HSLAB: r({ key: 'skystone_hslab', name: 'Dalle Horiz. Skystone', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 2.5, mass: 1.7, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }),
    SKYSTONE_VSLAB: r({ key: 'skystone_vslab', name: 'Dalle Vert. Skystone', category: 'storage', shape: 'vslab', solid: true, transparent: true, hardness: 2.5, mass: 1.7, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }),
    SKYSTONE_STAIRS: r({ key: 'skystone_stairs', name: 'Escalier Skystone', category: 'storage', shape: 'stairs', solid: true, transparent: true, hardness: 2.7, mass: 2.4, light: 0, color: '#262b33', accent: '#4f5d73', pattern: 'meteorite' }),
    METEORITE_CHEST: r({ key: 'meteorite_chest', name: 'Coffre de Météorite (4 Presses AE2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 6, color: '#2b323d', accent: '#62e0ff', pattern: 'chest', storage: { role: 'material' } }),
    CERTUS_QUARTZ_ORE: r({ key: 'certus_quartz_ore', name: 'Minerai de Quartz de Certus', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 4, color: '#7d8085', accent: '#75e8ff', pattern: 'ore' }),
    CHARGED_CERTUS_ORE: r({ key: 'charged_certus_ore', name: 'Quartz de Certus Chargé (Minerai)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 9, color: '#697280', accent: '#9ef2ff', pattern: 'ore' }),
    BUDDING_CERTUS: r({ key: 'budding_certus_quartz', name: 'Quartz de Certus Bourgeonnant', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 2.3, light: 7, color: '#6bcce6', accent: '#c4f6ff', pattern: 'cut_stone', storage: { role: 'growth' } }),
    CERTUS_CLUSTER: r({ key: 'certus_quartz_cluster', name: 'Amas de Cristaux de Certus', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 8, color: '#75e8ff', accent: '#ffffff', pattern: 'crystal_cluster', storage: { role: 'material' } }),
    CERTUS_CRYSTAL: r({ key: 'certus_quartz_crystal', name: 'Cristal de Quartz de Certus', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#8af0ff', accent: '#42a8c9', pattern: 'crystal_cluster', storage: { role: 'material' } }),
    CHARGED_CERTUS: r({ key: 'charged_certus_quartz', name: 'Quartz de Certus Chargé', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 9, color: '#b8f7ff', accent: '#49d6ff', pattern: 'crystal_cluster', storage: { role: 'material' } }),
    SILICON: r({ key: 'silicon', name: 'Silicium (Silicon)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 0, color: '#5c586b', accent: '#948ea8', pattern: 'sheet', storage: { role: 'material' } }),
    FLUIX_CRYSTAL: r({ key: 'fluix_crystal', name: 'Cristal de Quartz Fluix', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#9c52e6', accent: '#ff70c8', pattern: 'crystal_cluster', storage: { role: 'material' } }),
    FLUIX_DUST: r({ key: 'fluix_dust', name: 'Poussière de Quartz Fluix', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 5, color: '#b475f5', accent: '#ff8cd4', pattern: 'crushed', storage: { role: 'material' } }),
    FLUIX_BLOCK: r({ key: 'fluix_block', name: 'Bloc de Quartz Fluix', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 8, color: '#753db8', accent: '#d97aff', pattern: 'cut_stone', storage: { role: 'material' } }),
    FORMATION_CORE: r({ key: 'formation_core', name: 'Cœur de Formation', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#62e0ff', accent: '#ffffff', pattern: 'mechanism', storage: { role: 'material' } }),
    ANNIHILATION_CORE: r({ key: 'annihilation_core', name: 'Cœur d\'Annihilation', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#e662b8', accent: '#ffffff', pattern: 'mechanism', storage: { role: 'material' } }),

    PRESS_CALCULATION: r({ key: 'press_calculation', name: 'Inscriber Calculation Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#75e8ff', pattern: 'inscriber', storage: { role: 'press' } }),
    PRESS_ENGINEERING: r({ key: 'press_engineering', name: 'Inscriber Engineering Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#52f0ff', pattern: 'inscriber', storage: { role: 'press' } }),
    PRESS_LOGIC: r({ key: 'press_logic', name: 'Inscriber Logic Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#f5cf47', pattern: 'inscriber', storage: { role: 'press' } }),
    PRESS_SILICON: r({ key: 'press_silicon', name: 'Inscriber Silicon Press', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.6, light: 2, color: '#5c6678', accent: '#b894ff', pattern: 'inscriber', storage: { role: 'press' } }),

    LOGIC_PROCESSOR: r({ key: 'logic_processor', name: 'Processeur Logique (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#f5cf47', accent: '#9e7514', pattern: 'mechanism', storage: { role: 'material' } }),
    CALCULATION_PROCESSOR: r({ key: 'calculation_processor', name: 'Processeur de Calcul (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#75e8ff', accent: '#2b7a94', pattern: 'mechanism', storage: { role: 'material' } }),
    ENGINEERING_PROCESSOR: r({ key: 'engineering_processor', name: 'Processeur d\'Ingénierie (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#52c4ff', accent: '#22599e', pattern: 'mechanism', storage: { role: 'material' } }),

    ME_INSCRIBER: r({ key: 'me_inscriber', name: 'Inscriber AE2 (4 Presses)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.7, light: 5, color: '#4c566a', accent: '#75e8ff', pattern: 'inscriber', storage: { role: 'inscriber', feDraw: 10 } }),
    CRYSTAL_GROWTH_CHAMBER: r({ key: 'crystal_growth_chamber', name: 'Chambre Croissance Cristaux', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.6, light: 8, color: '#3b4a5e', accent: '#8af0ff', pattern: 'glass', storage: { role: 'growth', feDraw: 15 } }),
    CRYSTAL_GROWTH_ACCELERATOR: r({ key: 'crystal_growth_accelerator', name: 'Accélérateur Croissance Cristaux', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.8, light: 9, color: '#323c4d', accent: '#9c52e6', pattern: 'reactor', storage: { role: 'growth', feDraw: 12 } }),
    ME_CHARGER: r({ key: 'me_charger', name: 'Chargeur Certus (Charger AE2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.6, light: 8, color: '#3a4557', accent: '#9ef2ff', pattern: 'energy_cube', storage: { role: 'inscriber', feDraw: 15 } }),
    VIBRATION_CHAMBER: r({ key: 'vibration_chamber', name: 'Vibration Chamber (Générateur AE)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 6, color: '#474f5c', accent: '#ff9638', pattern: 'furnace', storage: { role: 'controller', feDraw: 0 } }),

    // 2. Core, Energy & All ME Cables + Toggle Bus + P2P
    ME_CONTROLLER: r({ key: 'me_controller', name: 'ME Controller (AE2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.5, light: 12, color: '#242938', accent: '#8a72e6', pattern: 'reactor', storage: { role: 'controller', channels: 32, feDraw: 20 } }),
    ENERGY_ACCEPTOR: r({ key: 'energy_acceptor', name: 'Accepteur d\'Énergie (Energy Acceptor)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.8, light: 7, color: '#3c4554', accent: '#4ce067', pattern: 'energy_cube', storage: { role: 'controller', feDraw: 0 } }),
    ENERGY_CELL: r({ key: 'energy_cell', name: 'Cellule d\'Énergie (Energy Cell)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 7, color: '#58488a', accent: '#8af0ff', pattern: 'energy_cube', storage: { role: 'controller', feDraw: 0 } }),
    DENSE_ENERGY_CELL: r({ key: 'dense_energy_cell', name: 'Cellule d\'Énergie Dense AE2', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.0, light: 9, color: '#4c3875', accent: '#8af0ff', pattern: 'energy_cube', storage: { role: 'controller', feDraw: 0 } }),

    ME_GLASS_CABLE: r({ key: 'me_glass_cable', name: 'Câble en Verre Fluix (8 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 3, color: '#8a72e6', accent: '#d2c4ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }),
    ME_COVERED_CABLE: r({ key: 'me_covered_cable', name: 'Câble Couvert (Covered Cable)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 3, color: '#6b52c9', accent: '#b8a3ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }),
    ME_SMART_CABLE: r({ key: 'me_smart_cable', name: 'Câble Intelligent (Smart Cable 8 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 5, color: '#6b52c9', accent: '#62f0ff', pattern: 'cable', storage: { role: 'cable', channels: 8 } }),
    ME_DENSE_CABLE: r({ key: 'me_dense_cable', name: 'Câble Dense Couvert (32 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.5, light: 5, color: '#5639b8', accent: '#80eaff', pattern: 'cable', storage: { role: 'cable', channels: 32 } }),
    ME_DENSE_SMART_CABLE: r({ key: 'me_dense_smart_cable', name: 'Câble Dense Intelligent (32 ch)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.5, light: 7, color: '#4e2eb8', accent: '#b5f5ff', pattern: 'cable', storage: { role: 'cable', channels: 32 } }),
    CABLE_ANCHOR: r({ key: 'cable_anchor', name: 'Ancre de Câble (Cable Anchor)', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 0, color: '#8d969e', accent: '#4c566a', pattern: 'mechanism', storage: { role: 'cable' } }),
    ME_P2P_TUNNEL: r({ key: 'me_p2p_tunnel', name: 'Tunnel P2P ME (Items/Fluides/FE/Redstone)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.5, light: 5, color: '#434c5e', accent: '#d9a441', pattern: 'funnel', storage: { role: 'cable', channels: 32, feDraw: 5 } }),
    ME_TOGGLE_BUS: r({ key: 'me_toggle_bus', name: 'Toggle Bus ME', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 3, color: '#4c566a', accent: '#ff5252', pattern: 'cable', storage: { role: 'cable', channels: 8 } }),
    ME_INVERTED_TOGGLE_BUS: r({ key: 'me_inverted_toggle_bus', name: 'Inverted Toggle Bus ME', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.3, light: 4, color: '#4c566a', accent: '#4ce067', pattern: 'cable', storage: { role: 'cable', channels: 8 } }),

    // 3. Storage, ME Drive (10 slots), ME Chest, Item/Fluid/Portable Cells & Workbench
    ME_DRIVE: r({ key: 'me_drive', name: 'ME Drive (10 Emplacements)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 6, color: '#59e08a', accent: '#8a72e6', pattern: 'me_drive', storage: { role: 'drive', capacityBytes: 65536, feDraw: 12 } }),
    ME_CHEST: r({ key: 'me_chest', name: 'Coffre ME (ME Chest)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 6, color: '#4c566a', accent: '#62e0ff', pattern: 'chest', storage: { role: 'drive', capacityBytes: 16384, feDraw: 6 } }),

    CELL_1K: r({ key: 'cell_1k', name: 'Cellule ME Objets 1k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#6be6a8', accent: '#2b7a52', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 1024 } }),
    CELL_4K: r({ key: 'cell_4k', name: 'Cellule ME Objets 4k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#6bc4ff', accent: '#286499', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 4096 } }),
    CELL_16K: r({ key: 'cell_16k', name: 'Cellule ME Objets 16k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#f2c144', accent: '#8c6414', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 16384 } }),
    CELL_64K: r({ key: 'cell_64k', name: 'Cellule ME Objets 64k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#e65c9c', accent: '#8a2354', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 65536 } }),
    CELL_256K: r({ key: 'cell_256k', name: 'Cellule ME Objets 256k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#b46bff', accent: '#54208c', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 262144 } }),
    CELL_CREATIVE: r({ key: 'creative_storage_cell', name: 'Cellule ME Créative ∞', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 10, color: '#9c4ce6', accent: '#ffe16b', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 99999999 } }),

    CELL_FLUID_1K: r({ key: 'cell_fluid_1k', name: 'Cellule ME Fluides 1k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#45a8f5', accent: '#2b7a52', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 1024 } }),
    CELL_FLUID_4K: r({ key: 'cell_fluid_4k', name: 'Cellule ME Fluides 4k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#45a8f5', accent: '#286499', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 4096 } }),
    CELL_FLUID_16K: r({ key: 'cell_fluid_16k', name: 'Cellule ME Fluides 16k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#45a8f5', accent: '#f2c144', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 16384 } }),
    CELL_FLUID_64K: r({ key: 'cell_fluid_64k', name: 'Cellule ME Fluides 64k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#3da5f5', accent: '#e65c9c', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 65536 } }),
    CELL_FLUID_256K: r({ key: 'cell_fluid_256k', name: 'Cellule ME Fluides 256k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#3da5f5', accent: '#b46bff', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 262144 } }),

    PORTABLE_CELL_1K: r({ key: 'portable_cell_1k', name: 'Cellule Portable 1k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#6be6a8', accent: '#ffffff', pattern: 'gear_item', storage: { role: 'disk', capacityBytes: 1024 } }),
    PORTABLE_CELL_4K: r({ key: 'portable_cell_4k', name: 'Cellule Portable 4k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#6bc4ff', accent: '#ffffff', pattern: 'gear_item', storage: { role: 'disk', capacityBytes: 4096 } }),
    PORTABLE_CELL_16K: r({ key: 'portable_cell_16k', name: 'Cellule Portable 16k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#f2c144', accent: '#ffffff', pattern: 'gear_item', storage: { role: 'disk', capacityBytes: 16384 } }),
    PORTABLE_CELL_64K: r({ key: 'portable_cell_64k', name: 'Cellule Portable 64k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#e65c9c', accent: '#ffffff', pattern: 'gear_item', storage: { role: 'disk', capacityBytes: 65536 } }),
    PORTABLE_CELL_256K: r({ key: 'portable_cell_256k', name: 'Cellule Portable 256k', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 8, color: '#b46bff', accent: '#ffffff', pattern: 'gear_item', storage: { role: 'disk', capacityBytes: 262144 } }),
    CELL_WORKBENCH: r({ key: 'cell_workbench', name: 'Établi de Cellules (Cell Workbench)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.6, light: 4, color: '#454e5e', accent: '#8a72e6', pattern: 'workbench', storage: { role: 'inscriber' } }),
    STORAGE_BUS: r({ key: 'storage_bus', name: 'ME Storage Bus (Coffres/Vaults)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.5, light: 3, color: '#4c566a', accent: '#8a72e6', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }),

    // 4. Terminals, Wireless & Quantum Ring
    ME_GRID: r({ key: 'me_grid', name: 'ME Terminal (AE2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.2, light: 9, color: '#8a72e6', accent: '#62e0ff', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 6 } }),
    ME_CRAFTING_GRID: r({ key: 'me_crafting_grid', name: 'ME Crafting Terminal (3×3)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 10, color: '#8a72e6', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }),
    ME_FLUID_GRID: r({ key: 'me_fluid_grid', name: 'ME Fluid Terminal', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.2, light: 9, color: '#3da5f5', accent: '#8af0ff', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 6 } }),
    ME_PATTERN_ACCESS_TERMINAL: r({ key: 'me_pattern_access_terminal', name: 'ME Pattern Access Terminal', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 9, color: '#7852e6', accent: '#59e08a', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }),
    ME_WIRELESS_ACCESS: r({ key: 'me_wireless_access', name: 'Point d\'Accès Sans-Fil ME', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 1.0, light: 10, color: '#4c566a', accent: '#6bf0ff', pattern: 'lantern', storage: { role: 'wireless', wirelessRange: 120, feDraw: 16 } }),
    WIRELESS_BOOSTER: r({ key: 'wireless_booster', name: 'Wireless Booster (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 4, color: '#62e0ff', accent: '#9c52e6', pattern: 'sheet', storage: { role: 'material' } }),
    AE_WIRELESS_TERMINAL: r({ key: 'ae_wireless_terminal', name: 'Terminal Sans-Fil ME', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#8a72e6', accent: '#62e0ff', pattern: 'me_terminal', storage: { role: 'wireless', wirelessRange: 120 } }),
    AE_WIRELESS_CRAFTING_TERMINAL: r({ key: 'ae_wireless_crafting_terminal', name: 'Terminal de Craft Sans-Fil ME', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#8a72e6', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'wireless', wirelessRange: 120 } }),
    QUANTUM_BRIDGE: r({ key: 'quantum_bridge', name: 'Pont Quantique ME (Portée ∞)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.2, mass: 3.0, light: 14, color: '#392859', accent: '#b875ff', pattern: 'spatial', storage: { role: 'quantum', wirelessRange: 999999, feDraw: 40 } }),
    QUANTUM_RING: r({ key: 'quantum_ring', name: 'ME Quantum Ring', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.2, mass: 2.8, light: 10, color: '#323a4a', accent: '#9c52e6', pattern: 'casing', storage: { role: 'quantum', wirelessRange: 999999, feDraw: 20 } }),
    QUANTUM_LINK_CHAMBER: r({ key: 'quantum_link_chamber', name: 'Quantum Link Chamber', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 2.2, mass: 2.6, light: 14, color: '#4a3275', accent: '#80f0ff', pattern: 'glass', storage: { role: 'quantum', wirelessRange: 999999, feDraw: 30 } }),
    QUANTUM_LINK_CARD: r({ key: 'quantum_link_card', name: 'Carte de Lien Quantique', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 9, color: '#9c52e6', accent: '#80f0ff', pattern: 'sheet', storage: { role: 'material' } }),
    QUANTUM_ENTANGLED_SINGULARITY: r({ key: 'quantum_entangled_singularity', name: 'Singularité Intriquée', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 12, color: '#6b32b8', accent: '#ff70ff', pattern: 'mechanism', storage: { role: 'material' } }),

    // 5. Autocrafting & Full Crafting CPU Suite
    ME_PATTERN_GRID: r({ key: 'me_pattern_grid', name: 'ME Pattern Terminal', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 9, color: '#b46bff', accent: '#62e0ff', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }),
    BLANK_PATTERN: r({ key: 'blank_pattern', name: 'Schéma Vierge (Blank Pattern)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 0, color: '#cfd8e3', accent: '#8a72e6', pattern: 'sheet', storage: { role: 'material' } }),
    ME_PATTERN_PROVIDER: r({ key: 'me_pattern_provider', name: 'Fournisseur de Schémas ME', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.7, light: 6, color: '#4c566a', accent: '#9c52e6', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 3, feDraw: 12 } }),
    ME_PATTERN_PROVIDER_FLAT: r({ key: 'me_pattern_provider_flat', name: 'Fournisseur de Schémas ME (Plat)', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 1.2, mass: 1.0, light: 5, color: '#4c566a', accent: '#b46bff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 3, feDraw: 10 } }),
    MOLECULAR_ASSEMBLER: r({ key: 'molecular_assembler', name: 'Assembleur Moléculaire (AE2)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.4, light: 8, color: '#8ad6f5', accent: '#ffffff', pattern: 'glass', storage: { role: 'crafter', craftSpeed: 3, feDraw: 12 } }),
    CRAFTING_UNIT: r({ key: 'crafting_unit', name: 'Crafting Unit (CPU)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 4, color: '#434c5e', accent: '#75e8ff', pattern: 'casing', storage: { role: 'cpu', feDraw: 6 } }),
    CRAFTING_STORAGE_1K: r({ key: 'crafting_storage_1k', name: 'Crafting Storage 1k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.6, light: 5, color: '#434c5e', accent: '#6be6a8', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 1024, feDraw: 8 } }),
    CRAFTING_STORAGE_4K: r({ key: 'crafting_storage_4k', name: 'Crafting Storage 4k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.6, light: 5, color: '#434c5e', accent: '#6bc4ff', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 4096, feDraw: 9 } }),
    CRAFTING_STORAGE_16K: r({ key: 'crafting_storage_16k', name: 'Crafting Storage 16k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.7, light: 6, color: '#434c5e', accent: '#f2c144', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 16384, feDraw: 10 } }),
    CRAFTING_STORAGE: r({ key: 'crafting_storage', name: 'Crafting Storage 64k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 6, color: '#434c5e', accent: '#9e75ff', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 65536, feDraw: 12 } }),
    CRAFTING_STORAGE_256K: r({ key: 'crafting_storage_256k', name: 'Crafting Storage 256k', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 1.9, light: 8, color: '#434c5e', accent: '#ff70e6', pattern: 'energy_cube', storage: { role: 'cpu', capacityBytes: 262144, feDraw: 16 } }),
    CRAFTING_COPROCESSOR: r({ key: 'crafting_coprocessor', name: 'Crafting Co-Processing Unit', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 7, color: '#434c5e', accent: '#f2c144', pattern: 'energy_cube', storage: { role: 'cpu', craftSpeed: 2, feDraw: 12 } }),
    CRAFTING_MONITOR: r({ key: 'crafting_monitor', name: 'Crafting Monitor (AE2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.5, light: 9, color: '#434c5e', accent: '#59e08a', pattern: 'me_terminal', storage: { role: 'cpu', feDraw: 8 } }),

    // 6. World Automation, Monitors & 8 AE2 Upgrade Cards
    IMPORT_BUS: r({ key: 'import_bus', name: 'ME Import Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#8a72e6', accent: '#4ce067', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }),
    EXPORT_BUS: r({ key: 'export_bus', name: 'ME Export Bus', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#8a72e6', accent: '#f28b38', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }),
    ME_INTERFACE: r({ key: 'me_interface', name: 'ME Interface (Pont Create/Mekanism)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 7, color: '#4c566a', accent: '#80f0ff', pattern: 'energy_cube', storage: { role: 'bus', feDraw: 6 } }),
    FORMATION_PLANE: r({ key: 'formation_plane', name: 'ME Formation Plane', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#4ce067', accent: '#c4ffd2', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }),
    ANNIHILATION_PLANE: r({ key: 'annihilation_plane', name: 'ME Annihilation Plane', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#e65353', accent: '#ffb8b8', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }),
    ME_LEVEL_EMITTER: r({ key: 'me_level_emitter', name: 'ME Level Emitter', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 8, color: '#4c566a', accent: '#ff3838', pattern: 'torch', storage: { role: 'bus', feDraw: 2 } }),
    ME_STORAGE_MONITOR: r({ key: 'me_storage_monitor', name: 'ME Storage Monitor', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.0, light: 8, color: '#394252', accent: '#75e8ff', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 4 } }),
    ME_CONVERSION_MONITOR: r({ key: 'me_conversion_monitor', name: 'ME Conversion Monitor', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.0, light: 8, color: '#394252', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 4 } }),

    CARD_CAPACITY: r({ key: 'card_capacity', name: 'Capacity Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#62e0ff', accent: '#2b5994', pattern: 'sheet', storage: { role: 'material' } }),
    CARD_REDSTONE: r({ key: 'card_redstone', name: 'Redstone Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#e64949', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }),
    CARD_FUZZY: r({ key: 'card_fuzzy', name: 'Fuzzy Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#d99e4c', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }),
    CARD_INVERTER: r({ key: 'card_inverter', name: 'Inverter Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#e65353', accent: '#242830', pattern: 'sheet', storage: { role: 'material' } }),
    CARD_ACCELERATION: r({ key: 'card_acceleration', name: 'Acceleration Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 3, color: '#f5cf47', accent: '#8a72e6', pattern: 'sheet', storage: { role: 'material' } }),
    CARD_CRAFTING: r({ key: 'card_crafting', name: 'Crafting Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#b46bff', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }),
    CARD_EQUAL_DISTRIBUTION: r({ key: 'card_equal_distribution', name: 'Equal Distribution Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#59e08a', accent: '#8a72e6', pattern: 'sheet', storage: { role: 'material' } }),
    CARD_VOID: r({ key: 'card_void', name: 'Void Card (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#2b2438', accent: '#b46bff', pattern: 'sheet', storage: { role: 'material' } }),

    // 7. Spatial Storage, Matter & AE2 Tools
    SPATIAL_PYLON: r({ key: 'spatial_pylon', name: 'Pylône Spatial (AE2)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 1.5, light: 11, color: '#7852e6', accent: '#b8f0ff', pattern: 'spatial', storage: { role: 'spatial', feDraw: 12 } }),
    SPATIAL_IO_PORT: r({ key: 'spatial_io_port', name: 'Port IO Spatial (Capture Pièce)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.2, light: 10, color: '#394054', accent: '#b875ff', pattern: 'inscriber', storage: { role: 'spatial', feDraw: 25 } }),
    SPATIAL_CELL_2: r({ key: 'spatial_cell_2', name: 'Cellule Spatiale 2³', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#6bc4ff', accent: '#9a59f0', pattern: 'spatial', storage: { role: 'spatial' } }),
    SPATIAL_CELL: r({ key: 'spatial_cell', name: 'Cellule Spatiale 16³', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 7, color: '#9a59f0', accent: '#80f0ff', pattern: 'spatial', storage: { role: 'spatial' } }),
    SPATIAL_CELL_128: r({ key: 'spatial_cell_128', name: 'Cellule Spatiale 128³', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.4, light: 10, color: '#e66bff', accent: '#ffffff', pattern: 'spatial', storage: { role: 'spatial' } }),

    MATTER_CONDENSER: r({ key: 'matter_condenser', name: 'Condenseur de Matière (Singularité)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 8, color: '#394052', accent: '#c459f0', pattern: 'reactor', storage: { role: 'inscriber', feDraw: 15 } }),
    MATTER_CANNON: r({ key: 'matter_cannon', name: 'Canon à Matière (Matter Cannon)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 6, color: '#4c566a', accent: '#ff70e6', pattern: 'laser', storage: { role: 'material' } }),
    MATTER_BALL: r({ key: 'matter_ball', name: 'Bille de Matière (Matter Ball)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 3, color: '#b894ff', accent: '#ffffff', pattern: 'crushed', storage: { role: 'material' } }),
    SINGULARITY: r({ key: 'singularity', name: 'Singularité (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 11, color: '#241838', accent: '#b875ff', pattern: 'mechanism', storage: { role: 'material' } }),
    COLOR_APPLICATOR: r({ key: 'color_applicator', name: 'Applicateur de Couleur (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#5c6678', accent: '#ff70c8', pattern: 'gear_item', storage: { role: 'material' } }),
    NETWORK_TOOL: r({ key: 'network_tool', name: 'Outil Réseau (Network Tool)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#434c5e', accent: '#62e0ff', pattern: 'gear_item', storage: { role: 'terminal' } }),
    METEORITE_COMPASS: r({ key: 'meteorite_compass', name: 'Boussole de Météorite (AE2)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#394252', accent: '#75e8ff', pattern: 'gear_item', storage: { role: 'material' } }),
  };

  CREATE_RECIPES.push(
    { id: 'ae_silicon', station: 'hand', stationLabel: 'Four / AE2', inputs: [{ blockId: ids.CERTUS_CRYSTAL, count: 1 }], output: { blockId: ids.SILICON, count: 2 } },
    { id: 'ae_fluix', station: 'mixer', stationLabel: 'Croissance Fluix', inputs: [{ blockId: ids.CHARGED_CERTUS, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }, { blockId: ID.QUARTZ_ORE, count: 1 }], output: { blockId: ids.FLUIX_CRYSTAL, count: 2 } },
    { id: 'ae_fluix_dust', station: 'mill', stationLabel: 'Meule / Broyeur AE2', inputs: [{ blockId: ids.FLUIX_CRYSTAL, count: 1 }], output: { blockId: ids.FLUIX_DUST, count: 1 } },
    { id: 'ae_logic_proc', station: 'press', stationLabel: 'Inscriber (Presse Logique)', inputs: [{ blockId: ID.GOLD_INGOT, count: 1 }, { blockId: ids.SILICON, count: 1 }], output: { blockId: ids.LOGIC_PROCESSOR, count: 2 } },
    { id: 'ae_calc_proc', station: 'press', stationLabel: 'Inscriber (Presse Calcul)', inputs: [{ blockId: ids.CERTUS_CRYSTAL, count: 1 }, { blockId: ids.SILICON, count: 1 }], output: { blockId: ids.CALCULATION_PROCESSOR, count: 2 } },
    { id: 'ae_eng_proc', station: 'press', stationLabel: 'Inscriber (Presse Ingénierie)', inputs: [{ blockId: ID.DIAMOND_ORE, count: 1 }, { blockId: ids.SILICON, count: 1 }], output: { blockId: ids.ENGINEERING_PROCESSOR, count: 2 } },
    { id: 'ae_form_core', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.FLUIX_CRYSTAL, count: 1 }, { blockId: ids.LOGIC_PROCESSOR, count: 1 }], output: { blockId: ids.FORMATION_CORE, count: 2 } },
    { id: 'ae_annih_core', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.FLUIX_CRYSTAL, count: 1 }, { blockId: ids.CALCULATION_PROCESSOR, count: 1 }], output: { blockId: ids.ANNIHILATION_CORE, count: 2 } },
    { id: 'ae_controller', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.SKYSTONE, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }, { blockId: ids.FLUIX_CRYSTAL, count: 2 }], output: { blockId: ids.ME_CONTROLLER, count: 1 } },
    { id: 'ae_acceptor', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.FLUIX_CRYSTAL, count: 2 }], output: { blockId: ids.ENERGY_ACCEPTOR, count: 1 } },
    { id: 'ae_drive', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.ME_DRIVE, count: 1 } },
    { id: 'ae_cell_64k', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.CALCULATION_PROCESSOR, count: 2 }, { blockId: ids.CERTUS_CRYSTAL, count: 4 }], output: { blockId: ids.CELL_64K, count: 1 } },
    { id: 'ae_cell_256k', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.CELL_64K, count: 3 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.CELL_256K, count: 1 } },
    { id: 'ae_pattern_provider', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.FORMATION_CORE, count: 1 }, { blockId: ids.ANNIHILATION_CORE, count: 1 }, { blockId: ID.CRAFTING_TABLE, count: 1 }], output: { blockId: ids.ME_PATTERN_PROVIDER, count: 1 } },
    { id: 'ae_interface', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.FORMATION_CORE, count: 1 }, { blockId: ids.ANNIHILATION_CORE, count: 1 }, { blockId: ID.IRON_INGOT, count: 2 }], output: { blockId: ids.ME_INTERFACE, count: 1 } },
    { id: 'ae_cgrid', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.ME_GRID, count: 1 }, { blockId: ID.CRAFTING_TABLE, count: 1 }, { blockId: ids.CALCULATION_PROCESSOR, count: 1 }], output: { blockId: ids.ME_CRAFTING_GRID, count: 1 } },
    { id: 'ae_wireless_grid', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.ME_CRAFTING_GRID, count: 1 }, { blockId: ids.ME_WIRELESS_ACCESS, count: 1 }], output: { blockId: ids.AE_WIRELESS_CRAFTING_TERMINAL, count: 1 } },
    { id: 'ae_quantum', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ids.SKYSTONE, count: 4 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 4 }], output: { blockId: ids.QUANTUM_BRIDGE, count: 1 } },
    { id: 'ae_spatial_io', station: 'hand', stationLabel: 'Spatial AE2', inputs: [{ blockId: ids.SPATIAL_PYLON, count: 2 }, { blockId: ids.ENGINEERING_PROCESSOR, count: 2 }], output: { blockId: ids.SPATIAL_IO_PORT, count: 1 } },
    { id: 'ae_condenser', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.FLUIX_CRYSTAL, count: 2 }], output: { blockId: ids.MATTER_CONDENSER, count: 1 } },
    { id: 'ae_charger', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.FLUIX_CRYSTAL, count: 1 }], output: { blockId: ids.ME_CHARGER, count: 1 } },
    { id: 'ae_compass', station: 'hand', stationLabel: 'AE2', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ids.CHARGED_CERTUS, count: 1 }], output: { blockId: ids.METEORITE_COMPASS, count: 1 } },
  );

  cachedAE2Ids = ids;
  return ids;
}
