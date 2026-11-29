// ============================================================================
// src/mods/mekanism/index.ts — 100% Exhaustive Mekanism Mod
// Ores, Dusts, Alloys, Circuits, HDPE, 22 Simulated Fluids & Gases,
// All Generators, Energy Cubes, Full Induction Matrix (Basic->Ultimate),
// x2..x5 Ore Processing & Factories, All Tank/Cable/Pipe/Tube/Transporter Tiers,
// Full Multiblock Parts (Evaporation, Boiler, Turbine, Fission, Fusion, SPS),
// Configurable Digital Miner (Filter/Radius/Depth/Preview), Lasers, Teleporters,
// Full QIO + 4 Drives, Cardboard Box, Modification Station, MekaSuit & Upgrades!
// ============================================================================

import { ID, getBlock, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES, KineticNetworkManager } from '../../create/KineticNetwork';
import { WORLD_HEIGHT, World } from '../../world/WorldGenerator';

export interface MekanismIds {
  // Ores & Intermediates (existing IDs preserved in exact order for save compatibility)
  TIN_ORE: number;
  OSMIUM_ORE: number;
  URANIUM_ORE: number;
  FLUORITE_ORE: number;
  LEAD_ORE: number;
  TIN_INGOT: number;
  OSMIUM_INGOT: number;
  URANIUM_INGOT: number;
  LEAD_INGOT: number;
  FLUORITE_GEM: number;
  FLUORITE_DUST: number;
  STEEL_INGOT: number;
  BRONZE_INGOT: number;
  REFINED_OBSIDIAN: number;
  REFINED_GLOWSTONE: number;
  BIO_FUEL: number;
  INFUSED_ALLOY: number;
  REINFORCED_ALLOY: number;
  ATOMIC_ALLOY: number;
  BASIC_CIRCUIT: number;
  ADVANCED_CIRCUIT: number;
  ELITE_CIRCUIT: number;
  ULTIMATE_CIRCUIT: number;
  HDPE_PELLET: number;
  FISSILE_FUEL: number;
  NUCLEAR_WASTE: number;
  PLUTONIUM_PELLET: number;
  POLONIUM_PELLET: number;
  ANTIMATTER_PELLET: number;
  // Energy Generation & Storage
  HEAT_GENERATOR: number;
  WIND_GENERATOR: number;
  SOLAR_GENERATOR: number;
  ADVANCED_SOLAR: number;
  BIO_GENERATOR: number;
  GAS_GENERATOR: number;
  BASIC_ENERGY_CUBE: number;
  ADVANCED_ENERGY_CUBE: number;
  ELITE_ENERGY_CUBE: number;
  ULTIMATE_ENERGY_CUBE: number;
  CREATIVE_ENERGY_CUBE: number;
  INDUCTION_CASING: number;
  INDUCTION_PORT: number;
  INDUCTION_CELL_ULTIMATE: number;
  INDUCTION_PROVIDER_ULTIMATE: number;
  CHARGEPAD: number;
  // Processing x2..x5, Factories & Tier Installers
  METALLURGIC_INFUSER: number;
  ENRICHMENT_CHAMBER: number;
  MEK_CRUSHER: number;
  ENERGIZED_SMELTER: number;
  OSMIUM_COMPRESSOR: number;
  PURIFICATION_CHAMBER: number;
  CHEMICAL_INJECTION: number;
  CHEMICAL_DISSOLUTION: number;
  CHEMICAL_WASHER: number;
  CHEMICAL_CRYSTALLIZER: number;
  FORMULAIC_ASSEMBLICATOR: number;
  BASIC_TIER_INSTALLER: number;
  ADVANCED_TIER_INSTALLER: number;
  ELITE_TIER_INSTALLER: number;
  ULTIMATE_TIER_INSTALLER: number;
  BASIC_FACTORY: number;
  ADVANCED_FACTORY: number;
  ELITE_FACTORY: number;
  ULTIMATE_FACTORY: number;
  // Chemistry, Tanks & Evaporation
  ELECTROLYTIC_SEPARATOR: number;
  PRC: number;
  CHEMICAL_INFUSER: number;
  CHEMICAL_OXIDIZER: number;
  ROTARY_CONDENSENTRATOR: number;
  ISOTOPIC_CENTRIFUGE: number;
  SOLAR_NEUTRON_ACTIVATOR: number;
  NUCLEOSYNTHESIZER: number;
  CHEMICAL_TANK_BASIC: number;
  CHEMICAL_TANK_ULTIMATE: number;
  FLUID_TANK_MEK_BASIC: number;
  FLUID_TANK_MEK_ULTIMATE: number;
  THERMAL_EVAPORATION_PLANT: number;
  RADIOACTIVE_WASTE_BARREL: number;
  // Multiblocks & Nuclear
  INDUSTRIAL_TURBINE: number;
  THERMOELECTRIC_BOILER: number;
  FISSION_REACTOR: number;
  FUSION_REACTOR: number;
  SPS_CASING: number;
  // Logistics, Miner, Laser, Teleporter, QIO & Cardboard Box
  UNIVERSAL_CABLE: number;
  UNIVERSAL_CABLE_ULTIMATE: number;
  MECHANICAL_PIPE: number;
  MECHANICAL_PIPE_ULTIMATE: number;
  PRESSURIZED_TUBE: number;
  PRESSURIZED_TUBE_ULTIMATE: number;
  LOGISTICAL_TRANSPORTER: number;
  LOGISTICAL_SORTER: number;
  DIGITAL_MINER: number;
  MEK_LASER: number;
  LASER_AMPLIFIER: number;
  LASER_TRACTOR_BEAM: number;
  MEK_TELEPORTER: number;
  TELEPORTER_FRAME: number;
  PORTABLE_TELEPORTER: number;
  QIO_DRIVE_ARRAY: number;
  QIO_DASHBOARD: number;
  QIO_IMPORTER: number;
  QIO_EXPORTER: number;
  QIO_REDSTONE_ADAPTER: number;
  CARDBOARD_BOX: number;
  // Gear & Upgrades
  HYDROGEN_JETPACK: number;
  ARMORED_JETPACK: number;
  ATOMIC_DISASSEMBLER: number;
  MEKA_TOOL: number;
  MEKASUIT: number;
  MEKASUIT_HELMET: number;
  MEKASUIT_BODYARMOR: number;
  MEKASUIT_PANTS: number;
  MEKASUIT_BOOTS: number;
  CONFIGURATOR: number;
  GEIGER_COUNTER: number;
  HAZMAT_SUIT: number;
  UPGRADE_SPEED: number;
  UPGRADE_ENERGY: number;
  UPGRADE_MUFFLER: number;
  UPGRADE_GAS: number;
  UPGRADE_FILTER: number;
  UPGRADE_ANCHOR: number;

  // === Exhaustive Additions (appended for 100% save compatibility) ===
  // Metallic Dusts & HDPE Sheet
  IRON_DUST: number;
  GOLD_DUST: number;
  COPPER_DUST: number;
  TIN_DUST: number;
  OSMIUM_DUST: number;
  URANIUM_DUST: number;
  LEAD_DUST: number;
  DIAMOND_DUST: number;
  COAL_DUST: number;
  QUARTZ_DUST: number;
  HDPE_SHEET: number;
  // Placeable / Collectible Fluids
  HEAVY_WATER_FLUID: number;
  BRINE_FLUID: number;
  LIQUID_LITHIUM_FLUID: number;
  LIQUID_SODIUM_FLUID: number;
  SULFURIC_ACID_FLUID: number;
  // Full Induction Matrix Tiers (Basic, Advanced, Elite)
  INDUCTION_CELL_BASIC: number;
  INDUCTION_CELL_ADVANCED: number;
  INDUCTION_CELL_ELITE: number;
  INDUCTION_PROVIDER_BASIC: number;
  INDUCTION_PROVIDER_ADVANCED: number;
  INDUCTION_PROVIDER_ELITE: number;
  // Tank Tiers (Advanced & Elite)
  CHEMICAL_TANK_ADVANCED: number;
  CHEMICAL_TANK_ELITE: number;
  FLUID_TANK_MEK_ADVANCED: number;
  FLUID_TANK_MEK_ELITE: number;
  // Multiblock Structural Parts (Evaporation, Boiler, Turbine, Fission, Fusion, SPS)
  THERMAL_EVAP_BLOCK: number;
  THERMAL_EVAP_CONTROLLER: number;
  THERMAL_EVAP_VALVE: number;
  BOILER_CASING: number;
  BOILER_VALVE: number;
  TURBINE_CASING: number;
  TURBINE_ROTOR: number;
  TURBINE_BLADE: number;
  TURBINE_VALVE: number;
  TURBINE_VENT: number;
  SATURATING_CONDENSER: number;
  FISSION_CASING: number;
  FISSION_GLASS: number;
  FISSION_PORT: number;
  FISSION_FUEL_ASSEMBLY: number;
  FISSION_CONTROL_ROD: number;
  FISSION_LOGIC_ADAPTER: number;
  FUSION_CONTROLLER: number;
  FUSION_FRAME: number;
  FUSION_PORT: number;
  LASER_FOCUS_MATRIX: number;
  SPS_PORT: number;
  SUPERCHARGED_COIL: number;
  // Full Cable / Pipe / Tube / Transporter Tiers
  UNIVERSAL_CABLE_ADVANCED: number;
  UNIVERSAL_CABLE_ELITE: number;
  MECHANICAL_PIPE_ADVANCED: number;
  MECHANICAL_PIPE_ELITE: number;
  PRESSURIZED_TUBE_ADVANCED: number;
  PRESSURIZED_TUBE_ELITE: number;
  LOGISTICAL_TRANSPORTER_ADVANCED: number;
  LOGISTICAL_TRANSPORTER_ELITE: number;
  LOGISTICAL_TRANSPORTER_ULTIMATE: number;
  RESTRICTIVE_TRANSPORTER: number;
  DIVERSION_TRANSPORTER: number;
  // QIO Drives (all 4 tiers)
  QIO_DRIVE_BASE: number;
  QIO_DRIVE_HYPER_DENSE: number;
  QIO_DRIVE_TIME_DILATING: number;
  QIO_DRIVE_SUPERMASSIVE: number;
  // Modification Station, MekaSuit Modules, Dosimeter & Stone Generator Upgrade
  MODIFICATION_STATION: number;
  MODULE_ENERGY_UNIT: number;
  MODULE_JETPACK_UNIT: number;
  MODULE_VISION_ENHANCEMENT: number;
  MODULE_GRAVITATIONAL_MOD: number;
  DOSIMETER: number;
  UPGRADE_STONE_GENERATOR: number;
}

export type DigitalMinerFilter = 'all' | 'osmium' | 'uranium' | 'diamond' | 'certus' | 'metals';

export interface DigitalMinerConfig {
  filter: DigitalMinerFilter;
  radius: number;
  depth: number;
  showAreaPreview: boolean;
  running: boolean;
}

export interface MekanismGases {
  heavyWater: number;
  brine: number;
  lithium: number;
  hydrogen: number;
  oxygen: number;
  chlorine: number;
  hydrogenChloride: number;
  sulfurDioxide: number;
  sulfurTrioxide: number;
  sulfuricAcid: number;
  ethylene: number;
  steam: number;
  liquidSodium: number;
  uraniumHexafluoride: number;
  fissileFuel: number;
  nuclearWaste: number;
  plutonium: number;
  polonium: number;
  deuterium: number;
  tritium: number;
  dtFuel: number;
  antimatter: number;
}

export interface MekanismNetworkStats {
  feStored: number;
  feCapacity: number;
  feGeneratedPerSec: number;
  feConsumedPerSec: number;
  gases: MekanismGases;
  fissionTempK: number;
  radiationMsv: number;
  fissionScrammed: boolean;
  fissionOnline: boolean;
  fusionOnline: boolean;
  spsOnline: boolean;
  digitalMinersActive: number;
  digitalMinerPositions: Array<{ x: number; y: number }>;
  teleporters: Array<{ x: number; y: number }>;
  lasers: Array<{ x: number; y: number; dir: 1 | -1; length: number }>;
}

export interface SerializedMekanismState {
  feStored: number;
  gases: Partial<MekanismGases>;
  fissionTempK: number;
  radiationMsv: number;
  fissionScrammed?: boolean;
  minerConfig?: Partial<DigitalMinerConfig>;
}

let registeredIds: MekanismIds | null = null;
let registeredCount = 0;

export function getMekanismRegisteredCount(): number {
  return registeredCount;
}

export function registerMekanismMod(): MekanismIds {
  if (registeredIds) return registeredIds;

  const r = (def: Parameters<typeof registerModBlock>[0]): number => {
    registeredCount++;
    return registerModBlock(def).id;
  };

  const ids: MekanismIds = {
    // 1. Ores & Intermediates (original 29)
    TIN_ORE: r({ key: 'tin_ore', name: 'Minerai d\'Étain (Tin)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.2, light: 0, color: '#7d8085', accent: '#c9dbe0', pattern: 'ore' }),
    OSMIUM_ORE: r({ key: 'osmium_ore', name: 'Minerai d\'Osmium', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.6, light: 0, color: '#7d8085', accent: '#7bb5d9', pattern: 'ore' }),
    URANIUM_ORE: r({ key: 'uranium_ore', name: 'Minerai d\'Uranium', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 3.1, light: 5, color: '#50565c', accent: '#6be64c', pattern: 'ore' }),
    FLUORITE_ORE: r({ key: 'fluorite_ore', name: 'Minerai de Fluorite', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.2, light: 4, color: '#7d8085', accent: '#d6b8ff', pattern: 'ore' }),
    LEAD_ORE: r({ key: 'lead_ore', name: 'Minerai de Plomb (Lead)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.9, light: 0, color: '#7d8085', accent: '#5a627a', pattern: 'ore' }),

    TIN_INGOT: r({ key: 'tin_ingot', name: 'Lingot d\'Étain', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.5, light: 0, color: '#d0e2e8', accent: '#8ca0a8', pattern: 'ingot', mekanism: { role: 'material' } }),
    OSMIUM_INGOT: r({ key: 'osmium_ingot', name: 'Lingot d\'Osmium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.7, light: 0, color: '#8ac2e3', accent: '#52809c', pattern: 'ingot', mekanism: { role: 'material' } }),
    URANIUM_INGOT: r({ key: 'uranium_ingot', name: 'Lingot d\'Uranium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.9, light: 4, color: '#70e052', accent: '#3d8729', pattern: 'ingot', mekanism: { role: 'material' } }),
    LEAD_INGOT: r({ key: 'lead_ingot', name: 'Lingot de Plomb', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 1.0, light: 0, color: '#69728c', accent: '#42485c', pattern: 'ingot', mekanism: { role: 'material' } }),
    FLUORITE_GEM: r({ key: 'fluorite_gem', name: 'Cristal de Fluorite', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#e1ccff', accent: '#9e72db', pattern: 'crystal_cluster', mekanism: { role: 'material' } }),
    FLUORITE_DUST: r({ key: 'fluorite_dust', name: 'Poudre de Fluorite', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 2, color: '#e6d4ff', accent: '#a87de0', pattern: 'crushed', mekanism: { role: 'material' } }),
    STEEL_INGOT: r({ key: 'steel_ingot', name: 'Lingot d\'Acier (Steel)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.9, light: 0, color: '#6b727d', accent: '#3d424a', pattern: 'ingot', mekanism: { role: 'material' } }),
    BRONZE_INGOT: r({ key: 'bronze_ingot', name: 'Lingot de Bronze', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.8, light: 0, color: '#d49048', accent: '#8f5922', pattern: 'ingot', mekanism: { role: 'material' } }),
    REFINED_OBSIDIAN: r({ key: 'refined_obsidian_ingot', name: 'Obsidienne Raffinée', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 1.1, light: 3, color: '#5c3c8a', accent: '#2c1847', pattern: 'ingot', mekanism: { role: 'material' } }),
    REFINED_GLOWSTONE: r({ key: 'refined_glowstone_ingot', name: 'Pierre Lumineuse Raffinée', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.7, light: 12, color: '#ffdf66', accent: '#c9971c', pattern: 'ingot', mekanism: { role: 'material' } }),
    BIO_FUEL: r({ key: 'bio_fuel', name: 'Biocarburant (Bio Fuel)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 0, color: '#78b83c', accent: '#48751f', pattern: 'crushed', mekanism: { role: 'material' } }),

    INFUSED_ALLOY: r({ key: 'infused_alloy', name: 'Alliage Infusé (Rouge)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.5, light: 0, color: '#e04848', accent: '#8c2222', pattern: 'sheet', mekanism: { role: 'material', tier: 'basic' } }),
    REINFORCED_ALLOY: r({ key: 'reinforced_alloy', name: 'Alliage Renforcé (Violet)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 2, color: '#9c52e6', accent: '#54208a', pattern: 'sheet', mekanism: { role: 'material', tier: 'elite' } }),
    ATOMIC_ALLOY: r({ key: 'atomic_alloy', name: 'Alliage Atomique (Rose)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 5, color: '#f062c4', accent: '#8c246b', pattern: 'sheet', mekanism: { role: 'material', tier: 'ultimate' } }),

    BASIC_CIRCUIT: r({ key: 'basic_control_circuit', name: 'Circuit de Contrôle Basique', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 2, color: '#4ce067', accent: '#1e6e2e', pattern: 'mechanism', mekanism: { role: 'material', tier: 'basic' } }),
    ADVANCED_CIRCUIT: r({ key: 'advanced_control_circuit', name: 'Circuit de Contrôle Avancé', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 3, color: '#e64949', accent: '#7a1f1f', pattern: 'mechanism', mekanism: { role: 'material', tier: 'advanced' } }),
    ELITE_CIRCUIT: r({ key: 'elite_control_circuit', name: 'Circuit de Contrôle Élite', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#49c6e6', accent: '#1f647a', pattern: 'mechanism', mekanism: { role: 'material', tier: 'elite' } }),
    ULTIMATE_CIRCUIT: r({ key: 'ultimate_control_circuit', name: 'Circuit de Contrôle Ultime', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 6, color: '#c459f0', accent: '#5b1e7a', pattern: 'mechanism', mekanism: { role: 'material', tier: 'ultimate' } }),

    HDPE_PELLET: r({ key: 'hdpe_pellet', name: 'Granulé Plastique HDPE', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 0, color: '#edf2f7', accent: '#b8c4d1', pattern: 'crushed', mekanism: { role: 'material' } }),
    FISSILE_FUEL: r({ key: 'fissile_fuel', name: 'Uranium Fissile', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.8, light: 6, color: '#82f250', accent: '#36751d', pattern: 'ingot', mekanism: { role: 'material' } }),
    NUCLEAR_WASTE: r({ key: 'nuclear_waste', name: 'Déchets Nucléaires', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.9, light: 5, color: '#8a822c', accent: '#423e13', pattern: 'crushed', mekanism: { role: 'material' } }),
    PLUTONIUM_PELLET: r({ key: 'plutonium_pellet', name: 'Pastille de Plutonium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.8, light: 7, color: '#59e0c8', accent: '#1f7062', pattern: 'mechanism', mekanism: { role: 'material' } }),
    POLONIUM_PELLET: r({ key: 'polonium_pellet', name: 'Pastille de Polonium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.8, light: 8, color: '#4cf0b4', accent: '#1b7a57', pattern: 'mechanism', mekanism: { role: 'material' } }),
    ANTIMATTER_PELLET: r({ key: 'antimatter_pellet', name: 'Pastille d\'Antimatière', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 12, color: '#e66bff', accent: '#751c8c', pattern: 'mechanism', mekanism: { role: 'material' } }),

    // 2. Energy Generators, Cubes, Induction Matrix & Chargepad
    HEAT_GENERATOR: r({ key: 'heat_generator', name: 'Générateur Thermique (FE)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.8, light: 6, color: '#c45232', accent: '#ff9c38', pattern: 'furnace', mekanism: { role: 'generator', fePerTick: 80, feCapacity: 20000 } }),
    WIND_GENERATOR: r({ key: 'wind_generator_mek', name: 'Éolienne Moderne (Mekanism)', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.2, mass: 1.6, light: 0, color: '#cfd9e3', accent: '#49c6e6', pattern: 'propeller', mekanism: { role: 'generator', fePerTick: 240, feCapacity: 50000 } }),
    SOLAR_GENERATOR: r({ key: 'solar_generator', name: 'Panneau Solaire Basique', category: 'mekanism', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.8, light: 0, color: '#27457a', accent: '#62a0ff', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 120, feCapacity: 30000 } }),
    ADVANCED_SOLAR: r({ key: 'advanced_solar_generator', name: 'Panneau Solaire Avancé', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.4, light: 2, color: '#1b3569', accent: '#80c2ff', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 480, feCapacity: 120000 } }),
    BIO_GENERATOR: r({ key: 'bio_generator', name: 'Bio-Générateur', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.5, light: 3, color: '#458f3d', accent: '#80e067', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 320, feCapacity: 80000 } }),
    GAS_GENERATOR: r({ key: 'gas_burning_generator', name: 'Générateur à Gaz (H₂/Éthylène)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 6, color: '#397585', accent: '#59e0ff', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 1200, feCapacity: 250000 } }),

    BASIC_ENERGY_CUBE: r({ key: 'basic_energy_cube', name: 'Cube d\'Énergie Basique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.6, light: 4, color: '#4ce067', accent: '#a8ffba', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'basic', feCapacity: 400000 } }),
    ADVANCED_ENERGY_CUBE: r({ key: 'advanced_energy_cube', name: 'Cube d\'Énergie Avancé', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 5, color: '#e64949', accent: '#ffa3a3', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'advanced', feCapacity: 1600000 } }),
    ELITE_ENERGY_CUBE: r({ key: 'elite_energy_cube', name: 'Cube d\'Énergie Élite', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 6, color: '#49c6e6', accent: '#b8f2ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'elite', feCapacity: 6400000 } }),
    ULTIMATE_ENERGY_CUBE: r({ key: 'ultimate_energy_cube', name: 'Cube d\'Énergie Ultime', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 8, color: '#c459f0', accent: '#eeb8ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'ultimate', feCapacity: 25600000 } }),
    CREATIVE_ENERGY_CUBE: r({ key: 'creative_energy_cube', name: 'Cube d\'Énergie Créatif', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 1.5, light: 12, color: '#9c4ce6', accent: '#ffe16b', pattern: 'energy_cube', mekanism: { role: 'generator', tier: 'ultimate', fePerTick: 500000, feCapacity: 999999999 } }),

    INDUCTION_CASING: r({ key: 'induction_casing', name: 'Boîtier Matrice à Induction', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.5, light: 2, color: '#39414d', accent: '#e0b143', pattern: 'casing', mekanism: { role: 'storage', feCapacity: 10000000 } }),
    INDUCTION_PORT: r({ key: 'induction_port', name: 'Port Matrice à Induction', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.5, light: 6, color: '#39414d', accent: '#4ce067', pattern: 'energy_cube', mekanism: { role: 'storage', feCapacity: 5000000 } }),
    INDUCTION_CELL_ULTIMATE: r({ key: 'ultimate_induction_cell', name: 'Cellule d\'Induction Ultime', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.6, light: 8, color: '#c459f0', accent: '#75e8ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'ultimate', feCapacity: 200000000 } }),
    INDUCTION_PROVIDER_ULTIMATE: r({ key: 'ultimate_induction_provider', name: 'Fournisseur d\'Induction Ultime', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.6, light: 8, color: '#c459f0', accent: '#ffe16b', pattern: 'reactor', mekanism: { role: 'storage', tier: 'ultimate', feCapacity: 50000000 } }),
    CHARGEPAD: r({ key: 'chargepad', name: 'Plaque de Charge (Chargepad)', category: 'mekanism', shape: 'hslab', solid: true, transparent: true, hardness: 1.0, mass: 1.0, light: 9, color: '#3d4552', accent: '#52f09c', pattern: 'energy_cube', mekanism: { role: 'machine', fePerTick: -40 } }),

    // 3. Processing x2..x5, Formulaic Assemblicator, Tier Installers & Factories
    METALLURGIC_INFUSER: r({ key: 'metallurgic_infuser', name: 'Infuseur Métallurgique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 4, color: '#4d5461', accent: '#e04848', pattern: 'furnace', mekanism: { role: 'machine', fePerTick: -40, factorySpeed: 1 } }),
    ENRICHMENT_CHAMBER: r({ key: 'enrichment_chamber', name: 'Chambre d\'Enrichissement (×2)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 4, color: '#475261', accent: '#4ce067', pattern: 'energy_cube', mekanism: { role: 'machine', fePerTick: -50, factorySpeed: 2 } }),
    MEK_CRUSHER: r({ key: 'mek_crusher', name: 'Broyeur Électrique (Crusher)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 3, color: '#475261', accent: '#e09b48', pattern: 'machine_press', mekanism: { role: 'machine', fePerTick: -50, factorySpeed: 2 } }),
    ENERGIZED_SMELTER: r({ key: 'energized_smelter', name: 'Fonderie Électrique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 6, color: '#475261', accent: '#ff7b2e', pattern: 'furnace', mekanism: { role: 'machine', fePerTick: -45, factorySpeed: 2 } }),
    OSMIUM_COMPRESSOR: r({ key: 'osmium_compressor', name: 'Compresseur d\'Osmium', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 3, color: '#455466', accent: '#7bb5d9', pattern: 'machine_press', mekanism: { role: 'machine', fePerTick: -60, factorySpeed: 2 } }),
    PURIFICATION_CHAMBER: r({ key: 'purification_chamber', name: 'Chambre de Purification (×3)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 5, color: '#3b4a5e', accent: '#4ce0b5', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -80, factorySpeed: 3 } }),
    CHEMICAL_INJECTION: r({ key: 'chemical_injection_chamber', name: 'Chambre d\'Injection Chimique (×4)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.1, light: 5, color: '#3b4a5e', accent: '#f0e04c', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -120, factorySpeed: 4 } }),
    CHEMICAL_DISSOLUTION: r({ key: 'chemical_dissolution_chamber', name: 'Chambre de Dissolution (×5)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 6, color: '#3b4a5e', accent: '#82f250', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -160, factorySpeed: 5 } }),
    CHEMICAL_WASHER: r({ key: 'chemical_washer', name: 'Laveur Chimique (×5)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.1, light: 5, color: '#385269', accent: '#62c4ff', pattern: 'fluid_tank', mekanism: { role: 'machine', fePerTick: -140, factorySpeed: 5 } }),
    CHEMICAL_CRYSTALLIZER: r({ key: 'chemical_crystallizer', name: 'Cristalliseur Chimique (×5)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.1, light: 6, color: '#453b61', accent: '#d6a6ff', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -150, factorySpeed: 5 } }),
    FORMULAIC_ASSEMBLICATOR: r({ key: 'formulaic_assemblicator', name: 'Assembleur de Formules', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.7, light: 5, color: '#475261', accent: '#6be6ff', pattern: 'workbench', mekanism: { role: 'machine', fePerTick: -60, factorySpeed: 3 } }),

    BASIC_TIER_INSTALLER: r({ key: 'basic_tier_installer', name: 'Installateur Basique (→×3)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 2, color: '#4ce067', accent: '#ffffff', pattern: 'sheet', mekanism: { role: 'gear', tier: 'basic' } }),
    ADVANCED_TIER_INSTALLER: r({ key: 'advanced_tier_installer', name: 'Installateur Avancé (→×5)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 3, color: '#e64949', accent: '#ffffff', pattern: 'sheet', mekanism: { role: 'gear', tier: 'advanced' } }),
    ELITE_TIER_INSTALLER: r({ key: 'elite_tier_installer', name: 'Installateur Élite (→×7)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#49c6e6', accent: '#ffffff', pattern: 'sheet', mekanism: { role: 'gear', tier: 'elite' } }),
    ULTIMATE_TIER_INSTALLER: r({ key: 'ultimate_tier_installer', name: 'Installateur Ultime (→×9)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 6, color: '#c459f0', accent: '#ffffff', pattern: 'sheet', mekanism: { role: 'gear', tier: 'ultimate' } }),

    BASIC_FACTORY: r({ key: 'basic_factory', name: 'Usine Parallèle Basique (3 slots)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 5, color: '#3a424d', accent: '#4ce067', pattern: 'reactor', mekanism: { role: 'machine', tier: 'basic', fePerTick: -100, factorySpeed: 3 } }),
    ADVANCED_FACTORY: r({ key: 'advanced_factory', name: 'Usine Parallèle Avancée (5 slots)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 6, color: '#3a424d', accent: '#e64949', pattern: 'reactor', mekanism: { role: 'machine', tier: 'advanced', fePerTick: -180, factorySpeed: 5 } }),
    ELITE_FACTORY: r({ key: 'elite_factory', name: 'Usine Parallèle Élite (7 slots)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.4, light: 7, color: '#3a424d', accent: '#49c6e6', pattern: 'reactor', mekanism: { role: 'machine', tier: 'elite', fePerTick: -300, factorySpeed: 7 } }),
    ULTIMATE_FACTORY: r({ key: 'ultimate_factory', name: 'Usine Parallèle Ultime (9 slots)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.6, light: 8, color: '#3a424d', accent: '#c459f0', pattern: 'reactor', mekanism: { role: 'machine', tier: 'ultimate', fePerTick: -500, factorySpeed: 9 } }),

    // 4. Chemistry, Tanks, Evaporation & Nuclear Waste Barrel
    ELECTROLYTIC_SEPARATOR: r({ key: 'electrolytic_separator', name: 'Séparateur Électrolytique (H₂+O₂)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 5, color: '#3c5266', accent: '#75e4ff', pattern: 'fluid_tank', mekanism: { role: 'machine', fePerTick: -120, gasOutput: 'hydrogen' } }),
    PRC: r({ key: 'pressurized_reaction_chamber', name: 'Chambre Réaction Pressurisée (PRC)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.1, light: 5, color: '#424d5c', accent: '#edf2f7', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -150, gasOutput: 'ethylene' } }),
    CHEMICAL_INFUSER: r({ key: 'chemical_infuser', name: 'Infuseur Chimique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 4, color: '#3f525c', accent: '#62f2c8', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -90, gasOutput: 'sulfuricAcid' } }),
    CHEMICAL_OXIDIZER: r({ key: 'chemical_oxidizer', name: 'Oxydeur Chimique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 4, color: '#474f5c', accent: '#f2c94c', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -90, gasOutput: 'sulfurDioxide' } }),
    ROTARY_CONDENSENTRATOR: r({ key: 'rotary_condensentrator', name: 'Condensateur Rotatif (Gaz ↔ Liquide)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 4, color: '#3c4c5c', accent: '#80d6ff', pattern: 'fluid_tank', mekanism: { role: 'machine', fePerTick: -80, gasOutput: 'steam' } }),
    ISOTOPIC_CENTRIFUGE: r({ key: 'isotopic_centrifuge', name: 'Centrifugeuse Isotopique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.3, light: 6, color: '#3d4c47', accent: '#70f250', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -180, gasOutput: 'fissileFuel' } }),
    SOLAR_NEUTRON_ACTIVATOR: r({ key: 'solar_neutron_activator', name: 'Activateur de Neutrons Solaire', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 7, color: '#2b4754', accent: '#4cf0b4', pattern: 'energy_cube', mekanism: { role: 'machine', fePerTick: 0, gasOutput: 'polonium' } }),
    NUCLEOSYNTHESIZER: r({ key: 'antiprotonic_nucleosynthesizer', name: 'Nucléosynthétiseur Antiprotonique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 3.0, light: 12, color: '#4e2666', accent: '#ff70ff', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -2500, gasOutput: 'antimatter' } }),
    CHEMICAL_TANK_BASIC: r({ key: 'basic_chemical_tank', name: 'Réservoir Chimique Basique', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.0, mass: 1.2, light: 2, color: '#525c6b', accent: '#4ce067', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'basic' } }),
    CHEMICAL_TANK_ULTIMATE: r({ key: 'ultimate_chemical_tank', name: 'Réservoir Chimique Ultime', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.5, light: 5, color: '#453959', accent: '#c459f0', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'ultimate' } }),
    FLUID_TANK_MEK_BASIC: r({ key: 'basic_fluid_tank_mek', name: 'Réservoir Fluide Basique', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.0, mass: 1.2, light: 0, color: '#49586b', accent: '#4ce067', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'basic' } }),
    FLUID_TANK_MEK_ULTIMATE: r({ key: 'ultimate_fluid_tank_mek', name: 'Réservoir Fluide Ultime', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.3, mass: 1.5, light: 3, color: '#49586b', accent: '#c459f0', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'ultimate' } }),
    THERMAL_EVAPORATION_PLANT: r({ key: 'thermal_evaporation_plant', name: 'Tour d\'Évaporation Thermique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.6, light: 6, color: '#b86432', accent: '#ffe16b', pattern: 'reactor', mekanism: { role: 'multiblock', gasOutput: 'lithium' } }),
    RADIOACTIVE_WASTE_BARREL: r({ key: 'radioactive_waste_barrel', name: 'Fût de Déchets Radioactifs', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 4, color: '#394038', accent: '#d9c426', pattern: 'chest', mekanism: { role: 'pipe' } }),

    // 5. Multiblocks & Nuclear
    INDUSTRIAL_TURBINE: r({ key: 'industrial_turbine', name: 'Turbine Industrielle (Multibloc)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 3.2, light: 6, color: '#4a5461', accent: '#80e5ff', pattern: 'propeller', mekanism: { role: 'multiblock', fePerTick: 6500, feCapacity: 2000000 } }),
    THERMOELECTRIC_BOILER: r({ key: 'thermoelectric_boiler', name: 'Chaudière Thermoélectrique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 3.0, light: 8, color: '#5c4138', accent: '#ff9640', pattern: 'fluid_tank', mekanism: { role: 'multiblock', fePerTick: 1800, feCapacity: 500000, gasOutput: 'steam' } }),
    FISSION_REACTOR: r({ key: 'fission_reactor', name: 'Réacteur à Fission Nucléaire', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.5, mass: 4.5, light: 13, color: '#39473d', accent: '#75ff4d', pattern: 'reactor', mekanism: { role: 'reactor', fePerTick: 18000, feCapacity: 5000000 } }),
    FUSION_REACTOR: r({ key: 'fusion_reactor', name: 'Réacteur à Fusion (D+T)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 3.0, mass: 5.0, light: 15, color: '#383054', accent: '#ff70e6', pattern: 'reactor', mekanism: { role: 'reactor', fePerTick: 120000, feCapacity: 20000000 } }),
    SPS_CASING: r({ key: 'sps_casing', name: 'Boîtier SPS (Antimatière)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.5, mass: 3.8, light: 14, color: '#4a2b61', accent: '#e66bff', pattern: 'reactor', mekanism: { role: 'multiblock', fePerTick: -8000, gasOutput: 'antimatter' } }),

    // 6. Logistics, Digital Miner, Laser, Teleporter, QIO & Cardboard Box
    UNIVERSAL_CABLE: r({ key: 'universal_cable', name: 'Câble Universel Basique (FE)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 2, color: '#4ce067', accent: '#9effb0', pattern: 'cable', mekanism: { role: 'cable', tier: 'basic' } }),
    UNIVERSAL_CABLE_ULTIMATE: r({ key: 'ultimate_universal_cable', name: 'Câble Universel Ultime (FE)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 4, color: '#c459f0', accent: '#eeb8ff', pattern: 'cable', mekanism: { role: 'cable', tier: 'ultimate' } }),
    MECHANICAL_PIPE: r({ key: 'mechanical_pipe', name: 'Tuyau Mécanique Basique', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 0, color: '#499ce6', accent: '#a8d9ff', pattern: 'cable', mekanism: { role: 'pipe', tier: 'basic' } }),
    MECHANICAL_PIPE_ULTIMATE: r({ key: 'ultimate_mechanical_pipe', name: 'Tuyau Mécanique Ultime', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 2, color: '#499ce6', accent: '#c459f0', pattern: 'cable', mekanism: { role: 'pipe', tier: 'ultimate' } }),
    PRESSURIZED_TUBE: r({ key: 'pressurized_tube', name: 'Tube Pressurisé Basique', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 2, color: '#d9d4e6', accent: '#75f2ff', pattern: 'cable', mekanism: { role: 'pipe', tier: 'basic' } }),
    PRESSURIZED_TUBE_ULTIMATE: r({ key: 'ultimate_pressurized_tube', name: 'Tube Pressurisé Ultime', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 4, color: '#d9d4e6', accent: '#c459f0', pattern: 'cable', mekanism: { role: 'pipe', tier: 'ultimate' } }),
    LOGISTICAL_TRANSPORTER: r({ key: 'logistical_transporter', name: 'Transporteur Logistique Basique', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 0, color: '#e0a948', accent: '#4ce067', pattern: 'cable', mekanism: { role: 'pipe', tier: 'basic' } }),
    LOGISTICAL_SORTER: r({ key: 'logistical_sorter', name: 'Trieur Logique (Logistical Sorter)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.2, light: 4, color: '#4c5461', accent: '#f0b841', pattern: 'funnel', mekanism: { role: 'pipe' } }),
    DIGITAL_MINER: r({ key: 'digital_miner', name: 'Digital Miner (Configurable)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 3.5, light: 9, color: '#313945', accent: '#52e0ff', pattern: 'reactor', mekanism: { role: 'miner', fePerTick: -450 } }),
    MEK_LASER: r({ key: 'mek_laser', name: 'Laser Haute Puissance', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.4, mass: 1.5, light: 10, color: '#4d5461', accent: '#ff3636', pattern: 'laser', mekanism: { role: 'laser', fePerTick: -300 } }),
    LASER_AMPLIFIER: r({ key: 'laser_amplifier', name: 'Amplificateur Laser', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 1.7, light: 10, color: '#39404d', accent: '#ff6642', pattern: 'laser', mekanism: { role: 'laser', fePerTick: -200, feCapacity: 1000000 } }),
    LASER_TRACTOR_BEAM: r({ key: 'laser_tractor_beam', name: 'Rayon Tracteur Laser', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 1.6, light: 10, color: '#39404d', accent: '#52e0ff', pattern: 'laser', mekanism: { role: 'laser', fePerTick: -250 } }),
    MEK_TELEPORTER: r({ key: 'mek_teleporter', name: 'Téléporteur Mekanism', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.2, light: 12, color: '#393259', accent: '#75e8ff', pattern: 'spatial', mekanism: { role: 'multiblock', fePerTick: -100 } }),
    TELEPORTER_FRAME: r({ key: 'teleporter_frame', name: 'Cadre de Téléporteur', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.0, light: 4, color: '#39404d', accent: '#62c4ff', pattern: 'casing', mekanism: { role: 'multiblock' } }),
    PORTABLE_TELEPORTER: r({ key: 'portable_teleporter', name: 'Téléporteur Portable', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 6, color: '#453b66', accent: '#75e8ff', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    QIO_DRIVE_ARRAY: r({ key: 'qio_drive_array', name: 'QIO Drive Array', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 2.5, light: 10, color: '#2b3240', accent: '#ff70ff', pattern: 'me_drive', mekanism: { role: 'multiblock', fePerTick: -100 } }),
    QIO_DASHBOARD: r({ key: 'qio_dashboard', name: 'QIO Dashboard', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 1.5, light: 10, color: '#2b3240', accent: '#c459f0', pattern: 'me_terminal', mekanism: { role: 'multiblock' } }),
    QIO_IMPORTER: r({ key: 'qio_importer', name: 'QIO Importer', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.9, mass: 0.5, light: 5, color: '#c459f0', accent: '#4ce067', pattern: 'funnel', mekanism: { role: 'pipe' } }),
    QIO_EXPORTER: r({ key: 'qio_exporter', name: 'QIO Exporter', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.9, mass: 0.5, light: 5, color: '#c459f0', accent: '#ff9638', pattern: 'funnel', mekanism: { role: 'pipe' } }),
    QIO_REDSTONE_ADAPTER: r({ key: 'qio_redstone_adapter', name: 'QIO Redstone Adapter', category: 'mekanism', shape: 'plant', solid: false, transparent: true, hardness: 0.6, mass: 0.3, light: 6, color: '#c459f0', accent: '#ff3636', pattern: 'mechanism', mekanism: { role: 'pipe' } }),
    CARDBOARD_BOX: r({ key: 'cardboard_box', name: 'Boîte en Carton (Déplacer Machine)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 0.3, mass: 0.3, light: 0, color: '#b88d58', accent: '#7a582e', pattern: 'package', mekanism: { role: 'gear' } }),

    // 7. Equipment & Upgrades
    HYDROGEN_JETPACK: r({ key: 'hydrogen_jetpack', name: 'Jetpack à Hydrogène', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 4, color: '#596578', accent: '#62e0ff', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    ARMORED_JETPACK: r({ key: 'armored_jetpack', name: 'Jetpack Blindé à Hydrogène', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.9, light: 5, color: '#39414d', accent: '#62e0ff', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    ATOMIC_DISASSEMBLER: r({ key: 'atomic_disassembler', name: 'Désassembleur Atomique (×5)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.5, light: 8, color: '#454e5e', accent: '#c459f0', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    MEKA_TOOL: r({ key: 'meka_tool', name: 'Meka-Tool (Multi-Outil ×8)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.5, light: 10, color: '#dce4ed', accent: '#c459f0', pattern: 'gear_item', mekanism: { role: 'gear', tier: 'ultimate' } }),
    MEKASUIT: r({ key: 'mekasuit', name: 'MekaSuit Complète', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 1.0, light: 6, color: '#dce4ed', accent: '#49d6ff', pattern: 'gear_item', mekanism: { role: 'gear', tier: 'ultimate' } }),
    MEKASUIT_HELMET: r({ key: 'mekasuit_helmet', name: 'Casque MekaSuit', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 6, color: '#dce4ed', accent: '#59e08a', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    MEKASUIT_BODYARMOR: r({ key: 'mekasuit_bodyarmor', name: 'Plastron MekaSuit', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.4, light: 6, color: '#dce4ed', accent: '#c459f0', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    MEKASUIT_PANTS: r({ key: 'mekasuit_pants', name: 'Jambières MekaSuit', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#dce4ed', accent: '#49c6e6', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    MEKASUIT_BOOTS: r({ key: 'mekasuit_boots', name: 'Bottes MekaSuit', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#dce4ed', accent: '#f0c44d', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    CONFIGURATOR: r({ key: 'configurator', name: 'Configurateur Mekanism', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#424c5c', accent: '#52f09c', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    GEIGER_COUNTER: r({ key: 'geiger_counter', name: 'Compteur Geiger', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 3, color: '#d9c426', accent: '#242830', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    HAZMAT_SUIT: r({ key: 'hazmat_suit', name: 'Scaphandre Antiradiation (Hazmat)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 0, color: '#f0cf38', accent: '#2b3038', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    UPGRADE_SPEED: r({ key: 'upgrade_speed', name: 'Amélioration Speed', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#f5cf47', accent: '#4ce067', pattern: 'sheet', mekanism: { role: 'gear' } }),
    UPGRADE_ENERGY: r({ key: 'upgrade_energy', name: 'Amélioration Energy', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#4ce067', accent: '#62e0ff', pattern: 'sheet', mekanism: { role: 'gear' } }),
    UPGRADE_MUFFLER: r({ key: 'upgrade_muffler', name: 'Amélioration Muffler', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 0, color: '#9ca3ad', accent: '#474f5c', pattern: 'sheet', mekanism: { role: 'gear' } }),
    UPGRADE_GAS: r({ key: 'upgrade_gas', name: 'Amélioration Gas', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#75e4ff', accent: '#2b6b85', pattern: 'sheet', mekanism: { role: 'gear' } }),
    UPGRADE_FILTER: r({ key: 'upgrade_filter', name: 'Amélioration Filter (Eau Lourde)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#499ce6', accent: '#ffffff', pattern: 'sheet', mekanism: { role: 'gear' } }),
    UPGRADE_ANCHOR: r({ key: 'upgrade_anchor', name: 'Amélioration Anchor (Chunk Loader)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 4, color: '#b46bff', accent: '#ffffff', pattern: 'sheet', mekanism: { role: 'gear' } }),

    // === Exhaustive Additions ===
    // 8. All Metallic & Mineral Dusts + HDPE Sheet
    IRON_DUST: r({ key: 'iron_dust', name: 'Poussière de Fer', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 0, color: '#d8dee6', accent: '#8e96a1', pattern: 'crushed', mekanism: { role: 'material' } }),
    GOLD_DUST: r({ key: 'gold_dust', name: 'Poussière d\'Or', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 0, color: '#ffdf66', accent: '#c9971c', pattern: 'crushed', mekanism: { role: 'material' } }),
    COPPER_DUST: r({ key: 'copper_dust', name: 'Poussière de Cuivre', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 0, color: '#e68c5c', accent: '#9e4c24', pattern: 'crushed', mekanism: { role: 'material' } }),
    TIN_DUST: r({ key: 'tin_dust', name: 'Poussière d\'Étain', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 0, color: '#d0e2e8', accent: '#859ca6', pattern: 'crushed', mekanism: { role: 'material' } }),
    OSMIUM_DUST: r({ key: 'osmium_dust', name: 'Poussière d\'Osmium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 0, color: '#8ac2e3', accent: '#4d7a96', pattern: 'crushed', mekanism: { role: 'material' } }),
    URANIUM_DUST: r({ key: 'uranium_dust', name: 'Poussière d\'Uranium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.3, light: 4, color: '#70e052', accent: '#36751d', pattern: 'crushed', mekanism: { role: 'material' } }),
    LEAD_DUST: r({ key: 'lead_dust', name: 'Poussière de Plomb', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.3, light: 0, color: '#69728c', accent: '#3c4254', pattern: 'crushed', mekanism: { role: 'material' } }),
    DIAMOND_DUST: r({ key: 'diamond_dust', name: 'Poussière de Diamant', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 3, color: '#75f2ff', accent: '#2ba6c9', pattern: 'crushed', mekanism: { role: 'material' } }),
    COAL_DUST: r({ key: 'coal_dust', name: 'Poussière de Charbon', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 0, color: '#33363d', accent: '#181a1f', pattern: 'crushed', mekanism: { role: 'material' } }),
    QUARTZ_DUST: r({ key: 'quartz_dust', name: 'Poussière de Quartz', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 1, color: '#f2eee6', accent: '#c4bdb0', pattern: 'crushed', mekanism: { role: 'material' } }),
    HDPE_SHEET: r({ key: 'hdpe_sheet', name: 'Feuille de Plastique HDPE', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 0, color: '#f4f7fa', accent: '#a8b7c7', pattern: 'sheet', mekanism: { role: 'material' } }),

    // 9. Placeable / Industrial Fluids (Heavy Water, Brine, Liquid Lithium, Liquid Sodium, Sulfuric Acid)
    HEAVY_WATER_FLUID: r({ key: 'heavy_water_fluid', name: 'Eau Lourde (Heavy Water)', category: 'mekanism', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: 1.1, light: 2, fluidViscosity: 2, color: '#2a6bb8', accent: '#75b8ff', pattern: 'fluid', mekanism: { role: 'material' } }),
    BRINE_FLUID: r({ key: 'brine_fluid', name: 'Saumure (Brine)', category: 'mekanism', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: 1.2, light: 0, fluidViscosity: 2, color: '#d4b357', accent: '#ffe79e', pattern: 'fluid', mekanism: { role: 'material' } }),
    LIQUID_LITHIUM_FLUID: r({ key: 'liquid_lithium_fluid', name: 'Lithium Liquide', category: 'mekanism', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: 0.9, light: 3, fluidViscosity: 2, color: '#e0c052', accent: '#fff0a3', pattern: 'fluid', mekanism: { role: 'material' } }),
    LIQUID_SODIUM_FLUID: r({ key: 'liquid_sodium_fluid', name: 'Sodium Liquide (Caloporteur)', category: 'mekanism', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: 1.0, light: 4, fluidViscosity: 2, color: '#cfd9e8', accent: '#ffffff', pattern: 'fluid', mekanism: { role: 'material' } }),
    SULFURIC_ACID_FLUID: r({ key: 'sulfuric_acid_fluid', name: 'Acide Sulfurique (H₂SO₄)', category: 'mekanism', shape: 'fluid', solid: false, transparent: true, hardness: 0, mass: 1.3, light: 4, fluidViscosity: 3, color: '#b8e048', accent: '#f0ff80', pattern: 'fluid', mekanism: { role: 'material' } }),

    // 10. Full Induction Matrix Tiers (Basic, Advanced, Elite)
    INDUCTION_CELL_BASIC: r({ key: 'basic_induction_cell', name: 'Cellule d\'Induction Basique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 4, color: '#4ce067', accent: '#75e8ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'basic', feCapacity: 4000000 } }),
    INDUCTION_CELL_ADVANCED: r({ key: 'advanced_induction_cell', name: 'Cellule d\'Induction Avancée', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 5, color: '#e64949', accent: '#75e8ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'advanced', feCapacity: 16000000 } }),
    INDUCTION_CELL_ELITE: r({ key: 'elite_induction_cell', name: 'Cellule d\'Induction Élite', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.4, light: 6, color: '#49c6e6', accent: '#75e8ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'elite', feCapacity: 64000000 } }),
    INDUCTION_PROVIDER_BASIC: r({ key: 'basic_induction_provider', name: 'Fournisseur d\'Induction Basique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 4, color: '#4ce067', accent: '#ffe16b', pattern: 'reactor', mekanism: { role: 'storage', tier: 'basic', feCapacity: 2000000 } }),
    INDUCTION_PROVIDER_ADVANCED: r({ key: 'advanced_induction_provider', name: 'Fournisseur d\'Induction Avancé', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 5, color: '#e64949', accent: '#ffe16b', pattern: 'reactor', mekanism: { role: 'storage', tier: 'advanced', feCapacity: 8000000 } }),
    INDUCTION_PROVIDER_ELITE: r({ key: 'elite_induction_provider', name: 'Fournisseur d\'Induction Élite', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.4, light: 6, color: '#49c6e6', accent: '#ffe16b', pattern: 'reactor', mekanism: { role: 'storage', tier: 'elite', feCapacity: 24000000 } }),

    // 11. Chemical & Fluid Tanks (Advanced & Elite)
    CHEMICAL_TANK_ADVANCED: r({ key: 'advanced_chemical_tank', name: 'Réservoir Chimique Avancé', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 1.3, light: 3, color: '#525c6b', accent: '#e64949', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'advanced' } }),
    CHEMICAL_TANK_ELITE: r({ key: 'elite_chemical_tank', name: 'Réservoir Chimique Élite', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.2, mass: 1.4, light: 4, color: '#525c6b', accent: '#49c6e6', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'elite' } }),
    FLUID_TANK_MEK_ADVANCED: r({ key: 'advanced_fluid_tank_mek', name: 'Réservoir Fluide Avancé', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 1.3, light: 1, color: '#49586b', accent: '#e64949', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'advanced' } }),
    FLUID_TANK_MEK_ELITE: r({ key: 'elite_fluid_tank_mek', name: 'Réservoir Fluide Élite', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.2, mass: 1.4, light: 2, color: '#49586b', accent: '#49c6e6', pattern: 'fluid_tank', mekanism: { role: 'pipe', tier: 'elite' } }),

    // 12. Full Multiblock Parts (Evaporation, Boiler, Turbine, Fission, Fusion, SPS)
    THERMAL_EVAP_BLOCK: r({ key: 'thermal_evaporation_block', name: 'Bloc d\'Évaporation Thermique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 2, color: '#b56333', accent: '#753d1c', pattern: 'casing', mekanism: { role: 'multiblock' } }),
    THERMAL_EVAP_CONTROLLER: r({ key: 'thermal_evaporation_controller', name: 'Contrôleur Tour d\'Évaporation', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.4, light: 7, color: '#b56333', accent: '#62e0ff', pattern: 'me_terminal', mekanism: { role: 'multiblock', gasOutput: 'brine' } }),
    THERMAL_EVAP_VALVE: r({ key: 'thermal_evaporation_valve', name: 'Valve Tour d\'Évaporation', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.3, light: 3, color: '#b56333', accent: '#ffe16b', pattern: 'pipe', mekanism: { role: 'multiblock' } }),

    BOILER_CASING: r({ key: 'boiler_casing', name: 'Boîtier Chaudière Thermoélectrique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.6, light: 2, color: '#5c4138', accent: '#8f695b', pattern: 'casing', mekanism: { role: 'multiblock' } }),
    BOILER_VALVE: r({ key: 'boiler_valve', name: 'Valve Chaudière Thermoélectrique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.6, light: 5, color: '#5c4138', accent: '#ff9640', pattern: 'pipe', mekanism: { role: 'multiblock', gasOutput: 'steam' } }),

    TURBINE_CASING: r({ key: 'turbine_casing', name: 'Boîtier Turbine Industrielle', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.6, light: 2, color: '#45505e', accent: '#80a0b8', pattern: 'casing', mekanism: { role: 'multiblock' } }),
    TURBINE_ROTOR: r({ key: 'turbine_rotor', name: 'Rotor de Turbine', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 2.0, light: 0, color: '#7a8796', accent: '#cfd9e3', pattern: 'shaft', mekanism: { role: 'multiblock' } }),
    TURBINE_BLADE: r({ key: 'turbine_blade', name: 'Pale de Turbine', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.3, mass: 0.5, light: 0, color: '#cfd9e3', accent: '#628099', pattern: 'aerofoil', mekanism: { role: 'multiblock' } }),
    TURBINE_VALVE: r({ key: 'turbine_valve', name: 'Valve de Turbine', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.6, light: 5, color: '#45505e', accent: '#4ce067', pattern: 'energy_cube', mekanism: { role: 'multiblock', fePerTick: 2400 } }),
    TURBINE_VENT: r({ key: 'turbine_vent', name: 'Évent de Turbine', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 2, color: '#45505e', accent: '#c4e8ff', pattern: 'scaffolding', mekanism: { role: 'multiblock' } }),
    SATURATING_CONDENSER: r({ key: 'saturating_condenser', name: 'Condensateur de Turbine', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.3, light: 4, color: '#395770', accent: '#75e4ff', pattern: 'fluid_tank', mekanism: { role: 'multiblock' } }),

    FISSION_CASING: r({ key: 'fission_reactor_casing', name: 'Boîtier Réacteur à Fission', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.4, mass: 4.0, light: 2, color: '#39473d', accent: '#5e7565', pattern: 'casing', mekanism: { role: 'reactor' } }),
    FISSION_GLASS: r({ key: 'fission_reactor_glass', name: 'Verre de Réacteur à Fission', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 2.0, mass: 2.4, light: 6, color: '#6bd97c', accent: '#39473d', pattern: 'glass', mekanism: { role: 'reactor' } }),
    FISSION_PORT: r({ key: 'fission_reactor_port', name: 'Port Réacteur à Fission', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.4, mass: 4.0, light: 8, color: '#39473d', accent: '#75ff4d', pattern: 'energy_cube', mekanism: { role: 'reactor', fePerTick: 4000 } }),
    FISSION_FUEL_ASSEMBLY: r({ key: 'fission_fuel_assembly', name: 'Assemblage de Combustible Fission', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 2.0, mass: 3.5, light: 12, color: '#5c7559', accent: '#82ff52', pattern: 'pillar', mekanism: { role: 'reactor' } }),
    FISSION_CONTROL_ROD: r({ key: 'control_rod_assembly', name: 'Barre de Contrôle Fission', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.2, mass: 3.8, light: 4, color: '#2b3230', accent: '#d9c426', pattern: 'machine_press', mekanism: { role: 'reactor' } }),
    FISSION_LOGIC_ADAPTER: r({ key: 'fission_logic_adapter', name: 'Adaptateur Logique Fission', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 3.0, light: 7, color: '#39473d', accent: '#ff594d', pattern: 'me_terminal', mekanism: { role: 'reactor' } }),

    FUSION_CONTROLLER: r({ key: 'fusion_reactor_controller', name: 'Contrôleur Réacteur à Fusion', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.8, mass: 4.8, light: 15, color: '#383054', accent: '#ff70e6', pattern: 'me_terminal', mekanism: { role: 'reactor', fePerTick: 80000, feCapacity: 15000000 } }),
    FUSION_FRAME: r({ key: 'fusion_reactor_frame', name: 'Cadre Réacteur à Fusion', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.8, mass: 4.5, light: 4, color: '#383054', accent: '#8a6bc9', pattern: 'casing', mekanism: { role: 'reactor' } }),
    FUSION_PORT: r({ key: 'fusion_reactor_port', name: 'Port Réacteur à Fusion', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.8, mass: 4.5, light: 10, color: '#383054', accent: '#62e0ff', pattern: 'energy_cube', mekanism: { role: 'reactor', fePerTick: 25000 } }),
    LASER_FOCUS_MATRIX: r({ key: 'laser_focus_matrix', name: 'Matrice Focalisation Laser', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 2.5, mass: 3.6, light: 12, color: '#ff526b', accent: '#ffd6e0', pattern: 'glass', mekanism: { role: 'reactor' } }),

    SPS_PORT: r({ key: 'sps_port', name: 'Port SPS (Antimatière)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.5, mass: 3.8, light: 12, color: '#4a2b61', accent: '#ff80ff', pattern: 'energy_cube', mekanism: { role: 'multiblock', fePerTick: -4000, gasOutput: 'antimatter' } }),
    SUPERCHARGED_COIL: r({ key: 'supercharged_coil', name: 'Bobine Suralimentée (SPS)', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 2.4, mass: 3.2, light: 14, color: '#6b3299', accent: '#80f5ff', pattern: 'spatial', mekanism: { role: 'multiblock', fePerTick: -4000, gasOutput: 'antimatter' } }),

    // 13. Full Logistics Cable / Pipe / Tube / Transporter Tiers
    UNIVERSAL_CABLE_ADVANCED: r({ key: 'advanced_universal_cable', name: 'Câble Universel Avancé (FE)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 3, color: '#e64949', accent: '#ffa3a3', pattern: 'cable', mekanism: { role: 'cable', tier: 'advanced' } }),
    UNIVERSAL_CABLE_ELITE: r({ key: 'elite_universal_cable', name: 'Câble Universel Élite (FE)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 3, color: '#49c6e6', accent: '#b8f2ff', pattern: 'cable', mekanism: { role: 'cable', tier: 'elite' } }),
    MECHANICAL_PIPE_ADVANCED: r({ key: 'advanced_mechanical_pipe', name: 'Tuyau Mécanique Avancé', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 1, color: '#499ce6', accent: '#e64949', pattern: 'cable', mekanism: { role: 'pipe', tier: 'advanced' } }),
    MECHANICAL_PIPE_ELITE: r({ key: 'elite_mechanical_pipe', name: 'Tuyau Mécanique Élite', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 2, color: '#499ce6', accent: '#62f0ff', pattern: 'cable', mekanism: { role: 'pipe', tier: 'elite' } }),
    PRESSURIZED_TUBE_ADVANCED: r({ key: 'advanced_pressurized_tube', name: 'Tube Pressurisé Avancé', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 3, color: '#d9d4e6', accent: '#e64949', pattern: 'cable', mekanism: { role: 'pipe', tier: 'advanced' } }),
    PRESSURIZED_TUBE_ELITE: r({ key: 'elite_pressurized_tube', name: 'Tube Pressurisé Élite', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 3, color: '#d9d4e6', accent: '#49c6e6', pattern: 'cable', mekanism: { role: 'pipe', tier: 'elite' } }),
    LOGISTICAL_TRANSPORTER_ADVANCED: r({ key: 'advanced_logistical_transporter', name: 'Transporteur Logistique Avancé', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 1, color: '#e0a948', accent: '#e64949', pattern: 'cable', mekanism: { role: 'pipe', tier: 'advanced' } }),
    LOGISTICAL_TRANSPORTER_ELITE: r({ key: 'elite_logistical_transporter', name: 'Transporteur Logistique Élite', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 2, color: '#e0a948', accent: '#49c6e6', pattern: 'cable', mekanism: { role: 'pipe', tier: 'elite' } }),
    LOGISTICAL_TRANSPORTER_ULTIMATE: r({ key: 'ultimate_logistical_transporter', name: 'Transporteur Logistique Ultime', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.6, mass: 0.4, light: 3, color: '#e0a948', accent: '#c459f0', pattern: 'cable', mekanism: { role: 'pipe', tier: 'ultimate' } }),
    RESTRICTIVE_TRANSPORTER: r({ key: 'restrictive_transporter', name: 'Transporteur Restrictif', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 0, color: '#707885', accent: '#e0a948', pattern: 'cable', mekanism: { role: 'pipe' } }),
    DIVERSION_TRANSPORTER: r({ key: 'diversion_transporter', name: 'Transporteur de Dérivation', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 2, color: '#707885', accent: '#ff5252', pattern: 'cable', mekanism: { role: 'pipe' } }),

    // 14. QIO Drives (Base, Hyper-Dense, Time-Dilating, Supermassive)
    QIO_DRIVE_BASE: r({ key: 'qio_drive_base', name: 'Disque QIO (Base)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#4ce067', accent: '#ffffff', pattern: 'me_drive', mekanism: { role: 'material', tier: 'basic' } }),
    QIO_DRIVE_HYPER_DENSE: r({ key: 'qio_drive_hyper_dense', name: 'Disque QIO Hyper-Dense', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#e64949', accent: '#ffffff', pattern: 'me_drive', mekanism: { role: 'material', tier: 'advanced' } }),
    QIO_DRIVE_TIME_DILATING: r({ key: 'qio_drive_time_dilating', name: 'Disque QIO Dilatation Temporelle', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 8, color: '#49c6e6', accent: '#ffffff', pattern: 'me_drive', mekanism: { role: 'material', tier: 'elite' } }),
    QIO_DRIVE_SUPERMASSIVE: r({ key: 'qio_drive_supermassive', name: 'Disque QIO Supermassif', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 12, color: '#c459f0', accent: '#ffe16b', pattern: 'me_drive', mekanism: { role: 'material', tier: 'ultimate' } }),

    // 15. Modification Station, MekaSuit Modules, Dosimeter & Stone Generator Upgrade
    MODIFICATION_STATION: r({ key: 'modification_station', name: 'Table de Modification (MekaSuit)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 7, color: '#394554', accent: '#52f0ff', pattern: 'workbench', mekanism: { role: 'machine', fePerTick: -40 } }),
    MODULE_ENERGY_UNIT: r({ key: 'module_energy_unit', name: 'Module MekaSuit : Énergie', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 4, color: '#4ce067', accent: '#ffffff', pattern: 'mechanism', mekanism: { role: 'gear' } }),
    MODULE_JETPACK_UNIT: r({ key: 'module_jetpack_unit', name: 'Module MekaSuit : Jetpack', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 4, color: '#62e0ff', accent: '#ffffff', pattern: 'mechanism', mekanism: { role: 'gear' } }),
    MODULE_VISION_ENHANCEMENT: r({ key: 'module_vision_enhancement', name: 'Module MekaSuit : Vision Nocturne', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 5, color: '#59e08a', accent: '#ffffff', pattern: 'mechanism', mekanism: { role: 'gear' } }),
    MODULE_GRAVITATIONAL_MOD: r({ key: 'module_gravitational_modulating', name: 'Module MekaSuit : Anti-Gravité', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 8, color: '#c459f0', accent: '#ff70ff', pattern: 'mechanism', mekanism: { role: 'gear', tier: 'ultimate' } }),
    DOSIMETER: r({ key: 'dosimeter', name: 'Dosimètre (Radiations)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.2, light: 3, color: '#d9c426', accent: '#ff5252', pattern: 'gear_item', mekanism: { role: 'gear' } }),
    UPGRADE_STONE_GENERATOR: r({ key: 'upgrade_stone_generator', name: 'Amélioration Stone Generator', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 1, color: '#7d8085', accent: '#e0b143', pattern: 'sheet', mekanism: { role: 'gear' } }),
  };

  CREATE_RECIPES.push(
    { id: 'mek_steel', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ID.IRON_INGOT, count: 1 }, { blockId: ID.COAL_ORE, count: 2 }], output: { blockId: ids.STEEL_INGOT, count: 2 } },
    { id: 'mek_bronze', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ID.COPPER_INGOT, count: 3 }, { blockId: ids.TIN_INGOT, count: 1 }], output: { blockId: ids.BRONZE_INGOT, count: 4 } },
    { id: 'mek_ref_obs', station: 'press', stationLabel: 'Compresseur d\'Osmium', inputs: [{ blockId: ID.OBSIDIAN, count: 1 }, { blockId: ids.OSMIUM_INGOT, count: 1 }], output: { blockId: ids.REFINED_OBSIDIAN, count: 2 } },
    { id: 'mek_ref_glow', station: 'press', stationLabel: 'Compresseur d\'Osmium', inputs: [{ blockId: ID.GOLD_INGOT, count: 1 }, { blockId: ids.OSMIUM_INGOT, count: 1 }], output: { blockId: ids.REFINED_GLOWSTONE, count: 2 } },
    { id: 'mek_infused', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ID.IRON_INGOT, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.INFUSED_ALLOY, count: 2 } },
    { id: 'mek_reinforced', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ids.INFUSED_ALLOY, count: 1 }, { blockId: ID.DIAMOND_ORE, count: 1 }], output: { blockId: ids.REINFORCED_ALLOY, count: 2 } },
    { id: 'mek_atomic', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ids.REINFORCED_ALLOY, count: 1 }, { blockId: ids.REFINED_OBSIDIAN, count: 1 }], output: { blockId: ids.ATOMIC_ALLOY, count: 2 } },
    { id: 'mek_circuit_1', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ids.OSMIUM_INGOT, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.BASIC_CIRCUIT, count: 2 } },
    { id: 'mek_circuit_2', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.BASIC_CIRCUIT, count: 1 }, { blockId: ids.INFUSED_ALLOY, count: 2 }], output: { blockId: ids.ADVANCED_CIRCUIT, count: 1 } },
    { id: 'mek_circuit_3', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.ADVANCED_CIRCUIT, count: 1 }, { blockId: ids.REINFORCED_ALLOY, count: 2 }], output: { blockId: ids.ELITE_CIRCUIT, count: 1 } },
    { id: 'mek_circuit_4', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.ELITE_CIRCUIT, count: 1 }, { blockId: ids.ATOMIC_ALLOY, count: 2 }], output: { blockId: ids.ULTIMATE_CIRCUIT, count: 1 } },
    { id: 'mek_enrich_osmium', station: 'mill', stationLabel: 'Enrichissement ×2', inputs: [{ blockId: ids.OSMIUM_ORE, count: 1 }], output: { blockId: ids.OSMIUM_INGOT, count: 2 } },
    { id: 'mek_enrich_tin', station: 'mill', stationLabel: 'Enrichissement ×2', inputs: [{ blockId: ids.TIN_ORE, count: 1 }], output: { blockId: ids.TIN_INGOT, count: 2 } },
    { id: 'mek_enrich_uranium', station: 'mill', stationLabel: 'Enrichissement ×2', inputs: [{ blockId: ids.URANIUM_ORE, count: 1 }], output: { blockId: ids.URANIUM_INGOT, count: 2 } },
    { id: 'mek_crush_iron', station: 'mill', stationLabel: 'Broyeur Mekanism', inputs: [{ blockId: ID.IRON_INGOT, count: 1 }], output: { blockId: ids.IRON_DUST, count: 1 } },
    { id: 'mek_crush_osmium', station: 'mill', stationLabel: 'Broyeur Mekanism', inputs: [{ blockId: ids.OSMIUM_INGOT, count: 1 }], output: { blockId: ids.OSMIUM_DUST, count: 1 } },
    { id: 'mek_purify_x3', station: 'mill', stationLabel: 'Purification ×3 (O₂)', inputs: [{ blockId: ID.IRON_ORE, count: 1 }, { blockId: ids.FLUORITE_GEM, count: 1 }], output: { blockId: ID.IRON_INGOT, count: 3 } },
    { id: 'mek_inject_x4', station: 'mill', stationLabel: 'Injection Chimique ×4 (HCl)', inputs: [{ blockId: ID.COPPER_ORE, count: 1 }, { blockId: ids.FLUORITE_GEM, count: 1 }], output: { blockId: ID.COPPER_INGOT, count: 4 } },
    { id: 'mek_dissolve_x5', station: 'mill', stationLabel: 'Chaîne Chimique ×5', inputs: [{ blockId: ids.OSMIUM_ORE, count: 1 }, { blockId: ids.FLUORITE_GEM, count: 1 }], output: { blockId: ids.OSMIUM_INGOT, count: 5 } },
    { id: 'mek_hdpe', station: 'mixer', stationLabel: 'PRC (Plastique HDPE)', inputs: [{ blockId: ID.COAL_ORE, count: 2 }, { blockId: ID.WATER, count: 1 }], output: { blockId: ids.HDPE_PELLET, count: 4 } },
    { id: 'mek_hdpe_sheet', station: 'press', stationLabel: 'Chambre d\'Enrichissement', inputs: [{ blockId: ids.HDPE_PELLET, count: 3 }], output: { blockId: ids.HDPE_SHEET, count: 1 } },
    { id: 'mek_fissile', station: 'mixer', stationLabel: 'Centrifugeuse Isotopique', inputs: [{ blockId: ids.URANIUM_INGOT, count: 2 }, { blockId: ids.FLUORITE_GEM, count: 1 }], output: { blockId: ids.FISSILE_FUEL, count: 4 } },
    { id: 'mek_polonium', station: 'mixer', stationLabel: 'Activateur Neutrons', inputs: [{ blockId: ids.NUCLEAR_WASTE, count: 2 }], output: { blockId: ids.POLONIUM_PELLET, count: 2 } },
    { id: 'mek_antimatter', station: 'mixer', stationLabel: 'SPS Antimatière', inputs: [{ blockId: ids.POLONIUM_PELLET, count: 4 }], output: { blockId: ids.ANTIMATTER_PELLET, count: 1 } },
    { id: 'mek_jetpack', station: 'hand', stationLabel: 'Équipement Mekanism', inputs: [{ blockId: ids.STEEL_INGOT, count: 4 }, { blockId: ids.BASIC_CIRCUIT, count: 2 }, { blockId: ids.TIN_INGOT, count: 2 }], output: { blockId: ids.HYDROGEN_JETPACK, count: 1 } },
    { id: 'mek_disassembler', station: 'hand', stationLabel: 'Équipement Mekanism', inputs: [{ blockId: ids.ATOMIC_ALLOY, count: 3 }, { blockId: ids.ULTIMATE_CIRCUIT, count: 1 }, { blockId: ids.REFINED_OBSIDIAN, count: 2 }], output: { blockId: ids.ATOMIC_DISASSEMBLER, count: 1 } },
    { id: 'mek_mekatool', station: 'hand', stationLabel: 'Équipement Mekanism', inputs: [{ blockId: ids.ATOMIC_DISASSEMBLER, count: 1 }, { blockId: ids.HDPE_SHEET, count: 2 }, { blockId: ids.POLONIUM_PELLET, count: 1 }], output: { blockId: ids.MEKA_TOOL, count: 1 } },
    { id: 'mek_mekasuit', station: 'hand', stationLabel: 'Équipement Mekanism', inputs: [{ blockId: ids.HDPE_SHEET, count: 4 }, { blockId: ids.ULTIMATE_CIRCUIT, count: 2 }, { blockId: ids.POLONIUM_PELLET, count: 2 }], output: { blockId: ids.MEKASUIT, count: 1 } },
    { id: 'mek_mod_station', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.HDPE_SHEET, count: 2 }, { blockId: ids.STEEL_INGOT, count: 4 }, { blockId: ids.ELITE_CIRCUIT, count: 1 }], output: { blockId: ids.MODIFICATION_STATION, count: 1 } },
    { id: 'mek_dminer', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.ATOMIC_ALLOY, count: 4 }, { blockId: ids.ELITE_CIRCUIT, count: 2 }, { blockId: ID.MECHANICAL_DRILL, count: 2 }], output: { blockId: ids.DIGITAL_MINER, count: 1 } },
    { id: 'mek_teleporter', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.ATOMIC_ALLOY, count: 2 }, { blockId: ids.BASIC_CIRCUIT, count: 2 }, { blockId: ids.STEEL_INGOT, count: 4 }], output: { blockId: ids.MEK_TELEPORTER, count: 2 } },
    { id: 'mek_qio_drive', station: 'hand', stationLabel: 'QIO Mekanism', inputs: [{ blockId: ids.POLONIUM_PELLET, count: 2 }, { blockId: ids.ULTIMATE_CIRCUIT, count: 2 }], output: { blockId: ids.QIO_DRIVE_SUPERMASSIVE, count: 1 } },
    { id: 'mek_fission', station: 'hand', stationLabel: 'Nucléaire Mekanism', inputs: [{ blockId: ids.LEAD_INGOT, count: 4 }, { blockId: ids.ELITE_CIRCUIT, count: 2 }, { blockId: ids.FISSILE_FUEL, count: 2 }], output: { blockId: ids.FISSION_REACTOR, count: 1 } },
    { id: 'mek_fusion', station: 'hand', stationLabel: 'Nucléaire Mekanism', inputs: [{ blockId: ids.ULTIMATE_CIRCUIT, count: 4 }, { blockId: ids.ATOMIC_ALLOY, count: 4 }, { blockId: ids.POLONIUM_PELLET, count: 2 }], output: { blockId: ids.FUSION_REACTOR, count: 1 } },
    { id: 'mek_cardboard', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ID.OAK_PLANKS, count: 4 }], output: { blockId: ids.CARDBOARD_BOX, count: 2 } },
  );

  registeredIds = ids;
  return ids;
}

export class MekanismEngine {
  public ids: MekanismIds;
  public stats: MekanismNetworkStats;
  public minerConfig: DigitalMinerConfig;
  public packedBox: { blockId: number; meta: number } | null = null;
  private scanTimer = 0;
  private minerTimer = 0;

  constructor() {
    this.ids = registerMekanismMod();
    this.minerConfig = {
      filter: 'all',
      radius: 20,
      depth: 42,
      showAreaPreview: false,
      running: true,
    };
    this.stats = {
      feStored: 160000,
      feCapacity: 600000,
      feGeneratedPerSec: 0,
      feConsumedPerSec: 0,
      gases: {
        heavyWater: 1200,
        brine: 1000,
        lithium: 400,
        hydrogen: 3000,
        oxygen: 1500,
        chlorine: 600,
        hydrogenChloride: 500,
        sulfurDioxide: 350,
        sulfurTrioxide: 300,
        sulfuricAcid: 450,
        ethylene: 400,
        steam: 1800,
        liquidSodium: 900,
        uraniumHexafluoride: 500,
        fissileFuel: 800,
        nuclearWaste: 0,
        plutonium: 120,
        polonium: 150,
        deuterium: 500,
        tritium: 500,
        dtFuel: 400,
        antimatter: 12,
      },
      fissionTempK: 300,
      radiationMsv: 0,
      fissionScrammed: false,
      fissionOnline: false,
      fusionOnline: false,
      spsOnline: false,
      digitalMinersActive: 0,
      digitalMinerPositions: [],
      teleporters: [],
      lasers: [],
    };
  }

  public serialize(): SerializedMekanismState {
    return {
      feStored: Math.round(this.stats.feStored),
      gases: { ...this.stats.gases },
      fissionTempK: Math.round(this.stats.fissionTempK),
      radiationMsv: Number(this.stats.radiationMsv.toFixed(2)),
      fissionScrammed: this.stats.fissionScrammed,
      minerConfig: { ...this.minerConfig },
    };
  }

  public deserialize(data?: SerializedMekanismState): void {
    if (!data) return;
    this.stats.feStored = data.feStored ?? this.stats.feStored;
    if (data.gases) this.stats.gases = { ...this.stats.gases, ...data.gases };
    this.stats.fissionTempK = data.fissionTempK ?? 300;
    this.stats.radiationMsv = data.radiationMsv ?? 0;
    this.stats.fissionScrammed = Boolean(data.fissionScrammed);
    if (data.minerConfig) this.minerConfig = { ...this.minerConfig, ...data.minerConfig };
  }

  public coolFissionReactor(): void {
    if (this.stats.gases.liquidSodium >= 100) {
      this.stats.gases.liquidSodium -= 100;
      this.stats.gases.steam = Math.min(12000, this.stats.gases.steam + 400);
      this.stats.fissionTempK = Math.max(300, this.stats.fissionTempK - 220);
      this.stats.radiationMsv = Math.max(0, this.stats.radiationMsv - 8);
    } else {
      this.stats.fissionTempK = Math.max(300, this.stats.fissionTempK - 120);
    }
  }

  public matchesMinerFilter(blockId: number): boolean {
    const def = getBlock(blockId);
    if (def.pattern !== 'ore') return false;
    const f = this.minerConfig.filter;
    if (f === 'all') return true;
    if (f === 'osmium') return def.key === 'osmium_ore';
    if (f === 'uranium') return def.key === 'uranium_ore' || def.key === 'fluorite_ore';
    if (f === 'diamond') return def.key === 'diamond_ore' || def.key === 'emerald_ore' || def.key === 'gold_ore';
    if (f === 'certus') return def.key.includes('certus');
    if (f === 'metals') {
      return (
        def.key === 'iron_ore' ||
        def.key === 'copper_ore' ||
        def.key === 'tin_ore' ||
        def.key === 'lead_ore' ||
        def.key === 'zinc_ore' ||
        def.key === 'osmium_ore'
      );
    }
    return true;
  }

  public tryProcessCreateBeltItem(
    machineBlockId: number,
    itemBlockId: number,
    count: number,
  ): { outId: number; outCount: number } | null {
    if (this.stats.feStored < 40) return null;
    const def = getBlock(machineBlockId);
    if (def.mekanism?.role !== 'machine') return null;

    const oreToIngot: Record<number, number> = {
      [ID.IRON_ORE]: ID.IRON_INGOT,
      [ID.COPPER_ORE]: ID.COPPER_INGOT,
      [ID.ZINC_ORE]: ID.ZINC_INGOT,
      [ID.GOLD_ORE]: ID.GOLD_INGOT,
      [this.ids.TIN_ORE]: this.ids.TIN_INGOT,
      [this.ids.OSMIUM_ORE]: this.ids.OSMIUM_INGOT,
      [this.ids.URANIUM_ORE]: this.ids.URANIUM_INGOT,
      [this.ids.LEAD_ORE]: this.ids.LEAD_INGOT,
    };

    const ingot = oreToIngot[itemBlockId];
    if (!ingot) return null;
    const mult = Math.min(5, Math.max(2, def.mekanism.factorySpeed ?? 2));
    this.stats.feStored = Math.max(0, this.stats.feStored - 40 * count);
    return { outId: ingot, outCount: count * mult };
  }

  public update(
    world: World,
    kinetics: KineticNetworkManager,
    dt: number,
    centerX: number,
    centerY: number,
    dayTime: number,
    onMinerCollect: (blockId: number, count: number) => void,
  ): void {
    this.scanTimer += dt;
    if (this.scanTimer >= 0.45) {
      this.scanTimer = 0;
      this.solveGrid(world, Math.floor(centerX), Math.floor(centerY), dayTime);
    }

    const netFe = (this.stats.feGeneratedPerSec - this.stats.feConsumedPerSec) * dt;
    this.stats.feStored = Math.max(0, Math.min(this.stats.feCapacity, this.stats.feStored + netFe));

    if (this.stats.fissionOnline && !this.stats.fissionScrammed && this.stats.gases.fissileFuel > 0) {
      this.stats.gases.fissileFuel = Math.max(0, this.stats.gases.fissileFuel - dt * 2.5);
      this.stats.gases.nuclearWaste = Math.min(10000, this.stats.gases.nuclearWaste + dt * 2.5);
      this.stats.gases.steam = Math.min(12000, this.stats.gases.steam + dt * 15);
      this.stats.fissionTempK = Math.min(1150, this.stats.fissionTempK + dt * 22);
      if (this.stats.fissionTempK > 980) {
        this.stats.radiationMsv = Math.min(100, this.stats.radiationMsv + dt * 1.1);
      }
    } else {
      this.stats.fissionTempK = Math.max(300, this.stats.fissionTempK - dt * 26);
      this.stats.radiationMsv = Math.max(0, this.stats.radiationMsv - dt * 0.9);
    }

    if (this.stats.spsOnline && this.stats.feStored > 5000 && this.stats.gases.polonium >= 1) {
      this.stats.gases.polonium -= dt * 1.5;
      this.stats.gases.antimatter += dt * 0.4;
    }

    if (this.stats.digitalMinersActive > 0 && this.minerConfig.running && this.stats.feStored > 200) {
      this.minerTimer += dt;
      if (this.minerTimer >= 1.2) {
        this.minerTimer = 0;
        const pos = this.stats.digitalMinerPositions[0] ?? { x: Math.floor(centerX), y: Math.floor(centerY) };
        this.runDigitalMinerPulse(world, kinetics, pos.x, pos.y, onMinerCollect);
      }
    }
  }

  private solveGrid(world: World, cx: number, cy: number, dayTime: number): void {
    const isDay = Math.sin(dayTime * Math.PI * 2) > -0.15;
    let cap = 250000;
    let gen = 0;
    let use = 0;
    let fission = false;
    let fusion = false;
    let sps = false;
    let miners = 0;
    const minerPos: Array<{ x: number; y: number }> = [];
    const lasers: MekanismNetworkStats['lasers'] = [];
    const teleporters: Array<{ x: number; y: number }> = [];

    const minY = Math.max(1, cy - 28);
    const maxY = Math.min(WORLD_HEIGHT - 2, cy + 28);

    for (let y = minY; y <= maxY; y++) {
      for (let x = cx - 34; x <= cx + 34; x++) {
        const bId = world.getBlockId(x, y);
        if (bId === ID.AIR) continue;
        const def = getBlock(bId);
        const mk = def.mekanism;
        if (!mk) continue;

        if (mk.feCapacity) cap += mk.feCapacity;

        if (bId === this.ids.SOLAR_GENERATOR || bId === this.ids.ADVANCED_SOLAR) {
          if (isDay) gen += (mk.fePerTick ?? 0) * 20;
        } else if (bId === this.ids.WIND_GENERATOR) {
          const altBonus = Math.max(0.6, Math.min(2.2, (110 - y) / 40));
          gen += (mk.fePerTick ?? 240) * 20 * altBonus;
        } else if (bId === this.ids.FISSION_REACTOR || bId === this.ids.FISSION_PORT) {
          fission = true;
          if (!this.stats.fissionScrammed && this.stats.gases.fissileFuel > 0) {
            gen += (mk.fePerTick ?? 18000) * 20;
          }
        } else if (bId === this.ids.FUSION_REACTOR || bId === this.ids.FUSION_CONTROLLER) {
          fusion = true;
          gen += (mk.fePerTick ?? 120000) * 20;
          this.stats.gases.deuterium = Math.min(8000, this.stats.gases.deuterium + 10);
          this.stats.gases.tritium = Math.min(8000, this.stats.gases.tritium + 10);
          this.stats.gases.dtFuel = Math.min(8000, this.stats.gases.dtFuel + 8);
        } else if (bId === this.ids.SPS_CASING || bId === this.ids.SPS_PORT || bId === this.ids.SUPERCHARGED_COIL || bId === this.ids.NUCLEOSYNTHESIZER) {
          sps = true;
          use += Math.abs(mk.fePerTick ?? 2500) * 20;
        } else if (bId === this.ids.DIGITAL_MINER) {
          miners++;
          minerPos.push({ x, y });
          if (this.minerConfig.running) use += Math.abs(mk.fePerTick ?? 450) * 20;
        } else if (bId === this.ids.MEK_TELEPORTER) {
          teleporters.push({ x, y });
          use += 100 * 20;
        } else if (bId === this.ids.MEK_LASER || bId === this.ids.LASER_AMPLIFIER || bId === this.ids.LASER_TRACTOR_BEAM) {
          use += Math.abs(mk.fePerTick ?? 250) * 20;
          const orient = world.getMeta(x, y) & 3;
          const dir: 1 | -1 = orient === 1 ? -1 : 1;
          let len = 1;
          while (len < 12 && !getBlock(world.getBlockId(x + dir * len, y)).solid) len++;
          lasers.push({ x, y, dir, length: len });
        } else if (mk.fePerTick && mk.fePerTick > 0) {
          gen += mk.fePerTick * 20;
        } else if (mk.fePerTick && mk.fePerTick < 0) {
          use += Math.abs(mk.fePerTick) * 20;
        }

        if (mk.gasOutput === 'hydrogen') {
          this.stats.gases.hydrogen = Math.min(12000, this.stats.gases.hydrogen + 45);
          this.stats.gases.oxygen = Math.min(12000, this.stats.gases.oxygen + 22);
          this.stats.gases.heavyWater = Math.min(8000, this.stats.gases.heavyWater + 12);
        } else if (mk.gasOutput === 'ethylene') {
          this.stats.gases.ethylene = Math.min(8000, this.stats.gases.ethylene + 20);
        } else if (mk.gasOutput === 'lithium' || mk.gasOutput === 'brine') {
          this.stats.gases.brine = Math.min(8000, this.stats.gases.brine + 30);
          this.stats.gases.lithium = Math.min(8000, this.stats.gases.lithium + 25);
          this.stats.gases.chlorine = Math.min(8000, this.stats.gases.chlorine + 20);
          this.stats.gases.hydrogenChloride = Math.min(8000, this.stats.gases.hydrogenChloride + 15);
        } else if (mk.gasOutput === 'sulfurDioxide') {
          this.stats.gases.sulfurDioxide = Math.min(8000, this.stats.gases.sulfurDioxide + 20);
          this.stats.gases.sulfurTrioxide = Math.min(8000, this.stats.gases.sulfurTrioxide + 15);
        } else if (mk.gasOutput === 'sulfuricAcid') {
          this.stats.gases.sulfuricAcid = Math.min(8000, this.stats.gases.sulfuricAcid + 20);
          this.stats.gases.uraniumHexafluoride = Math.min(8000, this.stats.gases.uraniumHexafluoride + 12);
        } else if (mk.gasOutput === 'steam') {
          this.stats.gases.steam = Math.min(12000, this.stats.gases.steam + 35);
          this.stats.gases.liquidSodium = Math.min(8000, this.stats.gases.liquidSodium + 10);
        } else if (mk.gasOutput === 'fissileFuel') {
          this.stats.gases.fissileFuel = Math.min(10000, this.stats.gases.fissileFuel + 20);
        } else if (mk.gasOutput === 'polonium' && this.stats.gases.nuclearWaste >= 5) {
          this.stats.gases.nuclearWaste -= 5;
          this.stats.gases.polonium = Math.min(8000, this.stats.gases.polonium + 5);
          this.stats.gases.plutonium = Math.min(8000, this.stats.gases.plutonium + 3);
        }
      }
    }

    this.stats.feCapacity = cap;
    this.stats.feGeneratedPerSec = Math.round(gen);
    this.stats.feConsumedPerSec = Math.round(use);
    this.stats.fissionOnline = fission;
    this.stats.fusionOnline = fusion;
    this.stats.spsOnline = sps;
    this.stats.digitalMinersActive = miners;
    this.stats.digitalMinerPositions = minerPos;
    this.stats.teleporters = teleporters;
    this.stats.lasers = lasers;
  }

  public runDigitalMinerPulse(
    world: World,
    kinetics: KineticNetworkManager,
    cx: number,
    cy: number,
    onMinerCollect: (blockId: number, count: number) => void,
  ): boolean {
    const rad = Math.max(6, Math.min(32, this.minerConfig.radius));
    const depth = Math.max(10, Math.min(64, this.minerConfig.depth));
    for (let y = Math.min(WORLD_HEIGHT - 3, cy + depth); y >= Math.max(8, cy - 6); y--) {
      for (let x = cx - rad; x <= cx + rad; x++) {
        const id = world.getBlockId(x, y);
        if (id === ID.AIR) continue;
        if (this.matchesMinerFilter(id)) {
          world.setBlock(x, y, ID.STONE, 0, true);
          onMinerCollect(id, 1);
          kinetics.emitParticle(x + 0.5, y + 0.5, '#52e0ff', 0, -2.2, 0.7, 4);
          return true;
        }
      }
    }
    return false;
  }

  public renderOverlay(
    ctx: CanvasRenderingContext2D,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
  ): void {
    // Visual Digital Miner area preview bounding box
    if (this.minerConfig.showAreaPreview && this.stats.digitalMinerPositions.length > 0) {
      for (const mp of this.stats.digitalMinerPositions) {
        const x0 = worldToScreenX(mp.x - this.minerConfig.radius);
        const y0 = worldToScreenY(Math.max(8, mp.y - 6));
        const x1 = worldToScreenX(mp.x + this.minerConfig.radius + 1);
        const y1 = worldToScreenY(Math.min(WORLD_HEIGHT - 3, mp.y + this.minerConfig.depth));
        ctx.save();
        ctx.fillStyle = 'rgba(82, 224, 255, 0.08)';
        ctx.strokeStyle = 'rgba(82, 224, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
        ctx.restore();
      }
    }

    if (this.stats.feStored <= 0) return;
    for (const l of this.stats.lasers) {
      const sx1 = worldToScreenX(l.x + 0.5 + l.dir * 0.45);
      const sy = worldToScreenY(l.y + 0.5);
      const sx2 = worldToScreenX(l.x + 0.5 + l.dir * l.length);
      ctx.strokeStyle = 'rgba(255, 54, 54, 0.88)';
      ctx.lineWidth = Math.max(3, tilePx * 0.16);
      ctx.beginPath();
      ctx.moveTo(sx1, sy);
      ctx.lineTo(sx2, sy);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 225, 225, 0.95)';
      ctx.lineWidth = Math.max(1, tilePx * 0.06);
      ctx.beginPath();
      ctx.moveTo(sx1, sy);
      ctx.lineTo(sx2, sy);
      ctx.stroke();
    }
  }

  public buildDemoMekanismLab(world: World, originX: number): void {
    const sy = world.getSurfaceY(originX);
    for (let dx = -2; dx <= 13; dx++) {
      for (let dy = 1; dy <= 7; dy++) world.setBlock(originX + dx, sy - dy, ID.AIR);
      world.setBlock(originX + dx, sy, ID.STONE_BRICKS);
    }
    world.setBlock(originX - 1, sy - 1, this.ids.CHARGEPAD);
    world.setBlock(originX, sy - 1, this.ids.ADVANCED_SOLAR);
    world.setBlock(originX + 1, sy - 1, this.ids.UNIVERSAL_CABLE_ULTIMATE);
    world.setBlock(originX + 2, sy - 1, this.ids.ULTIMATE_ENERGY_CUBE);
    world.setBlock(originX + 3, sy - 1, this.ids.METALLURGIC_INFUSER);
    world.setBlock(originX + 4, sy - 1, this.ids.MEK_CRUSHER);
    world.setBlock(originX + 5, sy - 1, this.ids.ELECTROLYTIC_SEPARATOR);
    world.setBlock(originX + 6, sy - 1, this.ids.ULTIMATE_FACTORY);
    world.setBlock(originX + 7, sy - 1, this.ids.DIGITAL_MINER);
    world.setBlock(originX + 8, sy - 1, this.ids.UNIVERSAL_CABLE_ULTIMATE);
    world.setBlock(originX + 9, sy - 1, this.ids.FISSION_REACTOR);
    world.setBlock(originX + 10, sy - 1, this.ids.FUSION_REACTOR);
    world.setBlock(originX + 11, sy - 1, this.ids.MEK_LASER, 0);
    world.setBlock(originX + 12, sy - 1, this.ids.MEK_TELEPORTER);
  }
}
