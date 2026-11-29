// ============================================================================
// src/mods/mekanism/index.ts — Mekanism Complete Module
// FE/J Power Grid, x2..x5 Ore Processing & Factories, Chemistry/Gases,
// Fission/Fusion/SPS Nuclear Multiblocks, Digital Miner, Laser & MekaSuit
// ============================================================================

import { ID, getBlock, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES, KineticNetworkManager } from '../../create/KineticNetwork';
import { WORLD_HEIGHT, World } from '../../world/WorldGenerator';

export interface MekanismIds {
  // Ores & Materials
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
  // Generators & Energy Cubes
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
  // x2..x5 Processing & Factories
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
  BASIC_FACTORY: number;
  ADVANCED_FACTORY: number;
  ELITE_FACTORY: number;
  ULTIMATE_FACTORY: number;
  // Chemistry & Transmutation
  ELECTROLYTIC_SEPARATOR: number;
  PRC: number;
  CHEMICAL_INFUSER: number;
  CHEMICAL_OXIDIZER: number;
  ISOTOPIC_CENTRIFUGE: number;
  SOLAR_NEUTRON_ACTIVATOR: number;
  NUCLEOSYNTHESIZER: number;
  // Multiblocks & Nuclear
  INDUSTRIAL_TURBINE: number;
  THERMOELECTRIC_BOILER: number;
  FISSION_REACTOR: number;
  FUSION_REACTOR: number;
  SPS_CASING: number;
  // Logistics & Gear
  UNIVERSAL_CABLE: number;
  MECHANICAL_PIPE: number;
  PRESSURIZED_TUBE: number;
  LOGISTICAL_TRANSPORTER: number;
  DIGITAL_MINER: number;
  MEK_LASER: number;
  LASER_AMPLIFIER: number;
  HYDROGEN_JETPACK: number;
  ATOMIC_DISASSEMBLER: number;
  MEKASUIT: number;
  CONFIGURATOR: number;
}

export interface MekanismNetworkStats {
  feStored: number;
  feCapacity: number;
  feGeneratedPerSec: number;
  feConsumedPerSec: number;
  gases: {
    hydrogen: number;
    oxygen: number;
    deuterium: number;
    tritium: number;
    fissileFuel: number;
    nuclearWaste: number;
    polonium: number;
    antimatter: number;
  };
  fissionTempK: number;
  radiationMsv: number;
  fissionOnline: boolean;
  fusionOnline: boolean;
  spsOnline: boolean;
  digitalMinersActive: number;
  lasers: Array<{ x: number; y: number; dir: 1 | -1; length: number }>;
}

let registeredIds: MekanismIds | null = null;

export function registerMekanismMod(): MekanismIds {
  if (registeredIds) return registeredIds;

  const ids: MekanismIds = {
    // 1. Worldgen Ores & Materials
    TIN_ORE: registerModBlock({ key: 'tin_ore', name: 'Minerai d\'Étain (Tin)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.2, light: 0, color: '#7d8085', accent: '#c9dbe0', pattern: 'ore' }).id,
    OSMIUM_ORE: registerModBlock({ key: 'osmium_ore', name: 'Minerai d\'Osmium', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.6, light: 0, color: '#7d8085', accent: '#7bb5d9', pattern: 'ore' }).id,
    URANIUM_ORE: registerModBlock({ key: 'uranium_ore', name: 'Minerai d\'Uranium', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 3.1, light: 5, color: '#50565c', accent: '#6be64c', pattern: 'ore' }).id,
    FLUORITE_ORE: registerModBlock({ key: 'fluorite_ore', name: 'Minerai de Fluorite', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.2, light: 4, color: '#7d8085', accent: '#d6b8ff', pattern: 'ore' }).id,
    LEAD_ORE: registerModBlock({ key: 'lead_ore', name: 'Minerai de Plomb (Lead)', category: 'natural', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.9, light: 0, color: '#7d8085', accent: '#5a627a', pattern: 'ore' }).id,

    TIN_INGOT: registerModBlock({ key: 'tin_ingot', name: 'Lingot d\'Étain', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.5, light: 0, color: '#d0e2e8', accent: '#8ca0a8', pattern: 'ingot', mekanism: { role: 'material' } }).id,
    OSMIUM_INGOT: registerModBlock({ key: 'osmium_ingot', name: 'Lingot d\'Osmium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.7, light: 0, color: '#8ac2e3', accent: '#52809c', pattern: 'ingot', mekanism: { role: 'material' } }).id,
    URANIUM_INGOT: registerModBlock({ key: 'uranium_ingot', name: 'Lingot d\'Uranium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.9, light: 4, color: '#70e052', accent: '#3d8729', pattern: 'ingot', mekanism: { role: 'material' } }).id,
    LEAD_INGOT: registerModBlock({ key: 'lead_ingot', name: 'Lingot de Plomb', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 1.0, light: 0, color: '#69728c', accent: '#42485c', pattern: 'ingot', mekanism: { role: 'material' } }).id,
    FLUORITE_GEM: registerModBlock({ key: 'fluorite_gem', name: 'Cristal de Fluorite', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#e1ccff', accent: '#9e72db', pattern: 'crystal_cluster', mekanism: { role: 'material' } }).id,

    INFUSED_ALLOY: registerModBlock({ key: 'infused_alloy', name: 'Alliage Infusé', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.5, light: 0, color: '#e04848', accent: '#8c2222', pattern: 'sheet', mekanism: { role: 'material', tier: 'basic' } }).id,
    REINFORCED_ALLOY: registerModBlock({ key: 'reinforced_alloy', name: 'Alliage Renforcé', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 2, color: '#45d4e6', accent: '#207a8a', pattern: 'sheet', mekanism: { role: 'material', tier: 'elite' } }).id,
    ATOMIC_ALLOY: registerModBlock({ key: 'atomic_alloy', name: 'Alliage Atomique', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 5, color: '#b854eb', accent: '#5e1e82', pattern: 'sheet', mekanism: { role: 'material', tier: 'ultimate' } }).id,

    BASIC_CIRCUIT: registerModBlock({ key: 'basic_control_circuit', name: 'Circuit de Contrôle Basique', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 2, color: '#4ce067', accent: '#1e6e2e', pattern: 'mechanism', mekanism: { role: 'material', tier: 'basic' } }).id,
    ADVANCED_CIRCUIT: registerModBlock({ key: 'advanced_control_circuit', name: 'Circuit Avancé', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 3, color: '#e64949', accent: '#7a1f1f', pattern: 'mechanism', mekanism: { role: 'material', tier: 'advanced' } }).id,
    ELITE_CIRCUIT: registerModBlock({ key: 'elite_control_circuit', name: 'Circuit Élite', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#49c6e6', accent: '#1f647a', pattern: 'mechanism', mekanism: { role: 'material', tier: 'elite' } }).id,
    ULTIMATE_CIRCUIT: registerModBlock({ key: 'ultimate_control_circuit', name: 'Circuit Ultime', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 6, color: '#c459f0', accent: '#5b1e7a', pattern: 'mechanism', mekanism: { role: 'material', tier: 'ultimate' } }).id,

    HDPE_PELLET: registerModBlock({ key: 'hdpe_pellet', name: 'Plastique HDPE', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 0, color: '#edf2f7', accent: '#b8c4d1', pattern: 'sheet', mekanism: { role: 'material' } }).id,
    FISSILE_FUEL: registerModBlock({ key: 'fissile_fuel', name: 'Combustible Fissile (Uranium)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.8, light: 6, color: '#82f250', accent: '#36751d', pattern: 'ingot', mekanism: { role: 'material' } }).id,
    NUCLEAR_WASTE: registerModBlock({ key: 'nuclear_waste', name: 'Déchets Nucléaires', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.9, light: 5, color: '#8a822c', accent: '#423e13', pattern: 'crushed', mekanism: { role: 'material' } }).id,
    PLUTONIUM_PELLET: registerModBlock({ key: 'plutonium_pellet', name: 'Pastille de Plutonium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.8, light: 7, color: '#59e0c8', accent: '#1f7062', pattern: 'mechanism', mekanism: { role: 'material' } }).id,
    POLONIUM_PELLET: registerModBlock({ key: 'polonium_pellet', name: 'Pastille de Polonium', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.8, light: 8, color: '#4cf0b4', accent: '#1b7a57', pattern: 'mechanism', mekanism: { role: 'material' } }).id,
    ANTIMATTER_PELLET: registerModBlock({ key: 'antimatter_pellet', name: 'Pastille d\'Antimatière', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.1, light: 12, color: '#e66bff', accent: '#751c8c', pattern: 'mechanism', mekanism: { role: 'material' } }).id,

    // 2. Energy Generators & Cubes (FE/J)
    HEAT_GENERATOR: registerModBlock({ key: 'heat_generator', name: 'Générateur Thermique (FE)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.8, light: 6, color: '#c45232', accent: '#ff9c38', pattern: 'furnace', mekanism: { role: 'generator', fePerTick: 80, feCapacity: 20000 } }).id,
    WIND_GENERATOR: registerModBlock({ key: 'wind_generator_mek', name: 'Éolienne Moderne (Mekanism)', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.2, mass: 1.6, light: 0, color: '#cfd9e3', accent: '#49c6e6', pattern: 'propeller', mekanism: { role: 'generator', fePerTick: 240, feCapacity: 50000 } }).id,
    SOLAR_GENERATOR: registerModBlock({ key: 'solar_generator', name: 'Panneau Solaire Basique', category: 'mekanism', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.8, light: 0, color: '#27457a', accent: '#62a0ff', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 120, feCapacity: 30000 } }).id,
    ADVANCED_SOLAR: registerModBlock({ key: 'advanced_solar_generator', name: 'Panneau Solaire Avancé', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.4, light: 2, color: '#1b3569', accent: '#80c2ff', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 480, feCapacity: 120000 } }).id,
    BIO_GENERATOR: registerModBlock({ key: 'bio_generator', name: 'Bio-Générateur', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.5, light: 3, color: '#458f3d', accent: '#80e067', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 320, feCapacity: 80000 } }).id,
    GAS_GENERATOR: registerModBlock({ key: 'gas_burning_generator', name: 'Générateur à Gaz (Hydrogène)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 6, color: '#397585', accent: '#59e0ff', pattern: 'energy_cube', mekanism: { role: 'generator', fePerTick: 1200, feCapacity: 250000 } }).id,

    BASIC_ENERGY_CUBE: registerModBlock({ key: 'basic_energy_cube', name: 'Cube d\'Énergie Basique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.6, light: 4, color: '#4ce067', accent: '#a8ffba', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'basic', feCapacity: 400000 } }).id,
    ADVANCED_ENERGY_CUBE: registerModBlock({ key: 'advanced_energy_cube', name: 'Cube d\'Énergie Avancé', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 5, color: '#e64949', accent: '#ffa3a3', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'advanced', feCapacity: 1600000 } }).id,
    ELITE_ENERGY_CUBE: registerModBlock({ key: 'elite_energy_cube', name: 'Cube d\'Énergie Élite', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 6, color: '#49c6e6', accent: '#b8f2ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'elite', feCapacity: 6400000 } }).id,
    ULTIMATE_ENERGY_CUBE: registerModBlock({ key: 'ultimate_energy_cube', name: 'Cube d\'Énergie Ultime', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.2, light: 8, color: '#c459f0', accent: '#eeb8ff', pattern: 'energy_cube', mekanism: { role: 'storage', tier: 'ultimate', feCapacity: 25600000 } }).id,

    // 3. Processing x2..x5 & Factories
    METALLURGIC_INFUSER: registerModBlock({ key: 'metallurgic_infuser', name: 'Infuseur Métallurgique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 4, color: '#4d5461', accent: '#e04848', pattern: 'furnace', mekanism: { role: 'machine', fePerTick: -40, factorySpeed: 1 } }).id,
    ENRICHMENT_CHAMBER: registerModBlock({ key: 'enrichment_chamber', name: 'Chambre d\'Enrichissement (×2)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 4, color: '#475261', accent: '#4ce067', pattern: 'energy_cube', mekanism: { role: 'machine', fePerTick: -50, factorySpeed: 2 } }).id,
    MEK_CRUSHER: registerModBlock({ key: 'mek_crusher', name: 'Broyeur Électrique (Crusher)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 3, color: '#475261', accent: '#e09b48', pattern: 'machine_press', mekanism: { role: 'machine', fePerTick: -50, factorySpeed: 2 } }).id,
    ENERGIZED_SMELTER: registerModBlock({ key: 'energized_smelter', name: 'Fonderie Électrique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.8, light: 6, color: '#475261', accent: '#ff7b2e', pattern: 'furnace', mekanism: { role: 'machine', fePerTick: -45, factorySpeed: 2 } }).id,
    OSMIUM_COMPRESSOR: registerModBlock({ key: 'osmium_compressor', name: 'Compresseur d\'Osmium', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 3, color: '#455466', accent: '#7bb5d9', pattern: 'machine_press', mekanism: { role: 'machine', fePerTick: -60, factorySpeed: 2 } }).id,
    PURIFICATION_CHAMBER: registerModBlock({ key: 'purification_chamber', name: 'Chambre de Purification (×3)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 5, color: '#3b4a5e', accent: '#4ce0b5', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -80, factorySpeed: 3 } }).id,
    CHEMICAL_INJECTION: registerModBlock({ key: 'chemical_injection_chamber', name: 'Chambre d\'Injection Chimique (×4)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.1, light: 5, color: '#3b4a5e', accent: '#f0e04c', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -120, factorySpeed: 4 } }).id,
    CHEMICAL_DISSOLUTION: registerModBlock({ key: 'chemical_dissolution_chamber', name: 'Chambre de Dissolution (×5)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 6, color: '#3b4a5e', accent: '#82f250', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -160, factorySpeed: 5 } }).id,
    CHEMICAL_WASHER: registerModBlock({ key: 'chemical_washer', name: 'Laveur Chimique (×5)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.1, light: 5, color: '#385269', accent: '#62c4ff', pattern: 'fluid_tank', mekanism: { role: 'machine', fePerTick: -140, factorySpeed: 5 } }).id,
    CHEMICAL_CRYSTALLIZER: registerModBlock({ key: 'chemical_crystallizer', name: 'Cristalliseur Chimique (×5)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.1, light: 6, color: '#453b61', accent: '#d6a6ff', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -150, factorySpeed: 5 } }).id,

    BASIC_FACTORY: registerModBlock({ key: 'basic_factory', name: 'Usine Parallèle Basique (×3)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.0, light: 5, color: '#3a424d', accent: '#4ce067', pattern: 'reactor', mekanism: { role: 'machine', tier: 'basic', fePerTick: -100, factorySpeed: 3 } }).id,
    ADVANCED_FACTORY: registerModBlock({ key: 'advanced_factory', name: 'Usine Parallèle Avancée (×5)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.2, light: 6, color: '#3a424d', accent: '#e64949', pattern: 'reactor', mekanism: { role: 'machine', tier: 'advanced', fePerTick: -180, factorySpeed: 5 } }).id,
    ELITE_FACTORY: registerModBlock({ key: 'elite_factory', name: 'Usine Parallèle Élite (×7)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.4, light: 7, color: '#3a424d', accent: '#49c6e6', pattern: 'reactor', mekanism: { role: 'machine', tier: 'elite', fePerTick: -300, factorySpeed: 7 } }).id,
    ULTIMATE_FACTORY: registerModBlock({ key: 'ultimate_factory', name: 'Usine Parallèle Ultime (×9)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 2.6, light: 8, color: '#3a424d', accent: '#c459f0', pattern: 'reactor', mekanism: { role: 'machine', tier: 'ultimate', fePerTick: -500, factorySpeed: 9 } }).id,

    // 4. Chemistry, Gases & Transmutation
    ELECTROLYTIC_SEPARATOR: registerModBlock({ key: 'electrolytic_separator', name: 'Séparateur Électrolytique (H₂+O₂)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 5, color: '#3c5266', accent: '#75e4ff', pattern: 'fluid_tank', mekanism: { role: 'machine', fePerTick: -120, gasOutput: 'hydrogen' } }).id,
    PRC: registerModBlock({ key: 'pressurized_reaction_chamber', name: 'Chambre Réaction Pressurisée (PRC / HDPE)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 2.1, light: 5, color: '#424d5c', accent: '#edf2f7', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -150 } }).id,
    CHEMICAL_INFUSER: registerModBlock({ key: 'chemical_infuser', name: 'Infuseur Chimique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 4, color: '#3f525c', accent: '#62f2c8', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -90 } }).id,
    CHEMICAL_OXIDIZER: registerModBlock({ key: 'chemical_oxidizer', name: 'Oxydeur Chimique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.9, light: 4, color: '#474f5c', accent: '#f2c94c', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -90 } }).id,
    ISOTOPIC_CENTRIFUGE: registerModBlock({ key: 'isotopic_centrifuge', name: 'Centrifugeuse Isotopique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.3, light: 6, color: '#3d4c47', accent: '#70f250', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -180, gasOutput: 'fissileFuel' } }).id,
    SOLAR_NEUTRON_ACTIVATOR: registerModBlock({ key: 'solar_neutron_activator', name: 'Activateur de Neutrons Solaire', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 2.0, light: 7, color: '#2b4754', accent: '#4cf0b4', pattern: 'energy_cube', mekanism: { role: 'machine', fePerTick: 0, gasOutput: 'polonium' } }).id,
    NUCLEOSYNTHESIZER: registerModBlock({ key: 'antiprotonic_nucleosynthesizer', name: 'Antiprotonic Nucleosynthesizer', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 3.0, light: 12, color: '#4e2666', accent: '#ff70ff', pattern: 'reactor', mekanism: { role: 'machine', fePerTick: -2500, gasOutput: 'antimatter' } }).id,

    // 5. Multiblocks & Nuclear
    INDUSTRIAL_TURBINE: registerModBlock({ key: 'industrial_turbine', name: 'Turbine Industrielle (Multibloc)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 3.2, light: 6, color: '#4a5461', accent: '#80e5ff', pattern: 'propeller', mekanism: { role: 'multiblock', fePerTick: 6500, feCapacity: 2000000 } }).id,
    THERMOELECTRIC_BOILER: registerModBlock({ key: 'thermoelectric_boiler', name: 'Chaudière Thermoélectrique', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 1.8, mass: 3.0, light: 8, color: '#5c4138', accent: '#ff9640', pattern: 'fluid_tank', mekanism: { role: 'multiblock', fePerTick: 1800, feCapacity: 500000 } }).id,
    FISSION_REACTOR: registerModBlock({ key: 'fission_reactor', name: 'Réacteur à Fission Nucléaire', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.5, mass: 4.5, light: 13, color: '#39473d', accent: '#75ff4d', pattern: 'reactor', mekanism: { role: 'reactor', fePerTick: 18000, feCapacity: 5000000 } }).id,
    FUSION_REACTOR: registerModBlock({ key: 'fusion_reactor', name: 'Réacteur à Fusion (D+T)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 3.0, mass: 5.0, light: 15, color: '#383054', accent: '#ff70e6', pattern: 'reactor', mekanism: { role: 'reactor', fePerTick: 120000, feCapacity: 20000000 } }).id,
    SPS_CASING: registerModBlock({ key: 'sps_casing', name: 'SPS — Générateur d\'Antimatière', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.5, mass: 3.8, light: 14, color: '#4a2b61', accent: '#e66bff', pattern: 'reactor', mekanism: { role: 'multiblock', fePerTick: -8000, gasOutput: 'antimatter' } }).id,

    // 6. Logistics, Digital Miner, Laser & Equipment
    UNIVERSAL_CABLE: registerModBlock({ key: 'universal_cable', name: 'Câble Universel (FE/J)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 2, color: '#4ce067', accent: '#9effb0', pattern: 'cable', mekanism: { role: 'cable' } }).id,
    MECHANICAL_PIPE: registerModBlock({ key: 'mechanical_pipe', name: 'Tuyau Mécanique (Fluides)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 0, color: '#499ce6', accent: '#a8d9ff', pattern: 'cable', mekanism: { role: 'pipe' } }).id,
    PRESSURIZED_TUBE: registerModBlock({ key: 'pressurized_tube', name: 'Tube Pressurisé (Gaz)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 2, color: '#d9d4e6', accent: '#75f2ff', pattern: 'cable', mekanism: { role: 'pipe' } }).id,
    LOGISTICAL_TRANSPORTER: registerModBlock({ key: 'logistical_transporter', name: 'Transporteur Logistique (Items)', category: 'mekanism', shape: 'full', solid: false, transparent: true, hardness: 0.5, mass: 0.4, light: 0, color: '#e0a948', accent: '#ffe199', pattern: 'cable', mekanism: { role: 'pipe' } }).id,
    DIGITAL_MINER: registerModBlock({ key: 'digital_miner', name: 'Digital Miner (Téléportation Minerais)', category: 'mekanism', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 3.5, light: 9, color: '#313945', accent: '#52e0ff', pattern: 'reactor', mekanism: { role: 'miner', fePerTick: -450 } }).id,
    MEK_LASER: registerModBlock({ key: 'mek_laser', name: 'Laser Haute Puissance', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.4, mass: 1.5, light: 10, color: '#4d5461', accent: '#ff3636', pattern: 'laser', mekanism: { role: 'laser', fePerTick: -300 } }).id,
    LASER_AMPLIFIER: registerModBlock({ key: 'laser_amplifier', name: 'Amplificateur Laser', category: 'mekanism', shape: 'full', solid: true, transparent: true, hardness: 1.5, mass: 1.7, light: 10, color: '#39404d', accent: '#ff6642', pattern: 'laser', mekanism: { role: 'laser', fePerTick: -200, feCapacity: 1000000 } }).id,
    HYDROGEN_JETPACK: registerModBlock({ key: 'hydrogen_jetpack', name: 'Jetpack à Hydrogène', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.6, light: 4, color: '#596578', accent: '#62e0ff', pattern: 'gear_item', mekanism: { role: 'gear' } }).id,
    ATOMIC_DISASSEMBLER: registerModBlock({ key: 'atomic_disassembler', name: 'Atomic Disassembler (Minage ×5)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.5, light: 8, color: '#454e5e', accent: '#c459f0', pattern: 'gear_item', mekanism: { role: 'gear' } }).id,
    MEKASUIT: registerModBlock({ key: 'mekasuit', name: 'MekaSuit (Armure Anti-Radiation)', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 1.0, light: 6, color: '#dce4ed', accent: '#49d6ff', pattern: 'gear_item', mekanism: { role: 'gear' } }).id,
    CONFIGURATOR: registerModBlock({ key: 'configurator', name: 'Configurateur Mekanism', category: 'mekanism', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.3, light: 4, color: '#424c5c', accent: '#52f09c', pattern: 'gear_item', mekanism: { role: 'gear' } }).id,
  };

  // Register Mekanism crafting & ore x2..x5 processing recipes
  CREATE_RECIPES.push(
    { id: 'mek_infused', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ID.IRON_INGOT, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.INFUSED_ALLOY, count: 2 } },
    { id: 'mek_reinforced', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ids.INFUSED_ALLOY, count: 1 }, { blockId: ID.DIAMOND_ORE, count: 1 }], output: { blockId: ids.REINFORCED_ALLOY, count: 2 } },
    { id: 'mek_atomic', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ids.REINFORCED_ALLOY, count: 1 }, { blockId: ID.OBSIDIAN, count: 1 }], output: { blockId: ids.ATOMIC_ALLOY, count: 2 } },
    { id: 'mek_circuit_1', station: 'hand', stationLabel: 'Infuseur Métallurgique', inputs: [{ blockId: ids.OSMIUM_INGOT, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.BASIC_CIRCUIT, count: 2 } },
    { id: 'mek_circuit_2', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.BASIC_CIRCUIT, count: 1 }, { blockId: ids.INFUSED_ALLOY, count: 2 }], output: { blockId: ids.ADVANCED_CIRCUIT, count: 1 } },
    { id: 'mek_circuit_3', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.ADVANCED_CIRCUIT, count: 1 }, { blockId: ids.REINFORCED_ALLOY, count: 2 }], output: { blockId: ids.ELITE_CIRCUIT, count: 1 } },
    { id: 'mek_circuit_4', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.ELITE_CIRCUIT, count: 1 }, { blockId: ids.ATOMIC_ALLOY, count: 2 }], output: { blockId: ids.ULTIMATE_CIRCUIT, count: 1 } },
    { id: 'mek_enrich_osmium', station: 'mill', stationLabel: 'Enrichissement ×2', inputs: [{ blockId: ids.OSMIUM_ORE, count: 1 }], output: { blockId: ids.OSMIUM_INGOT, count: 2 } },
    { id: 'mek_enrich_tin', station: 'mill', stationLabel: 'Enrichissement ×2', inputs: [{ blockId: ids.TIN_ORE, count: 1 }], output: { blockId: ids.TIN_INGOT, count: 2 } },
    { id: 'mek_enrich_uranium', station: 'mill', stationLabel: 'Enrichissement ×2', inputs: [{ blockId: ids.URANIUM_ORE, count: 1 }], output: { blockId: ids.URANIUM_INGOT, count: 2 } },
    { id: 'mek_purify_x3', station: 'mill', stationLabel: 'Purification ×3', inputs: [{ blockId: ID.IRON_ORE, count: 1 }, { blockId: ids.FLUORITE_GEM, count: 1 }], output: { blockId: ID.IRON_INGOT, count: 3 } },
    { id: 'mek_dissolve_x5', station: 'mill', stationLabel: 'Chaîne Chimique ×5', inputs: [{ blockId: ids.OSMIUM_ORE, count: 1 }, { blockId: ids.FLUORITE_GEM, count: 1 }], output: { blockId: ids.OSMIUM_INGOT, count: 5 } },
    { id: 'mek_hdpe', station: 'mixer', stationLabel: 'PRC (Plastique HDPE)', inputs: [{ blockId: ID.COAL_ORE, count: 2 }, { blockId: ID.WATER, count: 1 }], output: { blockId: ids.HDPE_PELLET, count: 4 } },
    { id: 'mek_fissile', station: 'mixer', stationLabel: 'Centrifugeuse Isotopique', inputs: [{ blockId: ids.URANIUM_INGOT, count: 2 }, { blockId: ids.FLUORITE_GEM, count: 1 }], output: { blockId: ids.FISSILE_FUEL, count: 4 } },
    { id: 'mek_polonium', station: 'mixer', stationLabel: 'Activateur Neutrons', inputs: [{ blockId: ids.NUCLEAR_WASTE, count: 2 }], output: { blockId: ids.POLONIUM_PELLET, count: 2 } },
    { id: 'mek_antimatter', station: 'mixer', stationLabel: 'SPS Antimatière', inputs: [{ blockId: ids.POLONIUM_PELLET, count: 4 }], output: { blockId: ids.ANTIMATTER_PELLET, count: 1 } },
    { id: 'mek_jetpack', station: 'hand', stationLabel: 'Équipement Mekanism', inputs: [{ blockId: ids.OSMIUM_INGOT, count: 4 }, { blockId: ids.BASIC_CIRCUIT, count: 2 }, { blockId: ids.TIN_INGOT, count: 2 }], output: { blockId: ids.HYDROGEN_JETPACK, count: 1 } },
    { id: 'mek_disassembler', station: 'hand', stationLabel: 'Équipement Mekanism', inputs: [{ blockId: ids.ATOMIC_ALLOY, count: 3 }, { blockId: ids.ULTIMATE_CIRCUIT, count: 1 }, { blockId: ids.OSMIUM_INGOT, count: 2 }], output: { blockId: ids.ATOMIC_DISASSEMBLER, count: 1 } },
    { id: 'mek_mekasuit', station: 'hand', stationLabel: 'Équipement Mekanism', inputs: [{ blockId: ids.HDPE_PELLET, count: 4 }, { blockId: ids.ULTIMATE_CIRCUIT, count: 2 }, { blockId: ids.POLONIUM_PELLET, count: 2 }], output: { blockId: ids.MEKASUIT, count: 1 } },
    { id: 'mek_dminer', station: 'hand', stationLabel: 'Mekanism', inputs: [{ blockId: ids.ATOMIC_ALLOY, count: 4 }, { blockId: ids.ELITE_CIRCUIT, count: 2 }, { blockId: ID.MECHANICAL_DRILL, count: 2 }], output: { blockId: ids.DIGITAL_MINER, count: 1 } },
    { id: 'mek_fission', station: 'hand', stationLabel: 'Nucléaire Mekanism', inputs: [{ blockId: ids.LEAD_INGOT, count: 4 }, { blockId: ids.ELITE_CIRCUIT, count: 2 }, { blockId: ids.FISSILE_FUEL, count: 2 }], output: { blockId: ids.FISSION_REACTOR, count: 1 } },
    { id: 'mek_fusion', station: 'hand', stationLabel: 'Nucléaire Mekanism', inputs: [{ blockId: ids.ULTIMATE_CIRCUIT, count: 4 }, { blockId: ids.ATOMIC_ALLOY, count: 4 }, { blockId: ids.POLONIUM_PELLET, count: 2 }], output: { blockId: ids.FUSION_REACTOR, count: 1 } },
  );

  registeredIds = ids;
  return ids;
}

export interface SerializedMekanismState {
  feStored: number;
  gases: MekanismNetworkStats['gases'];
  fissionTempK: number;
  radiationMsv: number;
}

export class MekanismEngine {
  public ids: MekanismIds;
  public stats: MekanismNetworkStats;
  private scanTimer = 0;
  private minerTimer = 0;

  constructor() {
    this.ids = registerMekanismMod();
    this.stats = {
      feStored: 120000,
      feCapacity: 500000,
      feGeneratedPerSec: 0,
      feConsumedPerSec: 0,
      gases: {
        hydrogen: 2400,
        oxygen: 1200,
        deuterium: 400,
        tritium: 400,
        fissileFuel: 600,
        nuclearWaste: 0,
        polonium: 120,
        antimatter: 10,
      },
      fissionTempK: 300,
      radiationMsv: 0,
      fissionOnline: false,
      fusionOnline: false,
      spsOnline: false,
      digitalMinersActive: 0,
      lasers: [],
    };
  }

  public serialize(): SerializedMekanismState {
    return {
      feStored: Math.round(this.stats.feStored),
      gases: { ...this.stats.gases },
      fissionTempK: Math.round(this.stats.fissionTempK),
      radiationMsv: Number(this.stats.radiationMsv.toFixed(2)),
    };
  }

  public deserialize(data?: SerializedMekanismState): void {
    if (!data) return;
    this.stats.feStored = data.feStored ?? this.stats.feStored;
    if (data.gases) this.stats.gases = { ...this.stats.gases, ...data.gases };
    this.stats.fissionTempK = data.fissionTempK ?? 300;
    this.stats.radiationMsv = data.radiationMsv ?? 0;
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

    // Integrate FE buffer
    const netFe = (this.stats.feGeneratedPerSec - this.stats.feConsumedPerSec) * dt;
    this.stats.feStored = Math.max(0, Math.min(this.stats.feCapacity, this.stats.feStored + netFe));

    // Nuclear Fission & Fusion temperature / waste / polonium / antimatter simulation
    if (this.stats.fissionOnline && this.stats.gases.fissileFuel > 0) {
      this.stats.gases.fissileFuel = Math.max(0, this.stats.gases.fissileFuel - dt * 2.5);
      this.stats.gases.nuclearWaste = Math.min(10000, this.stats.gases.nuclearWaste + dt * 2.5);
      this.stats.fissionTempK = Math.min(1150, this.stats.fissionTempK + dt * 28);
      if (this.stats.fissionTempK > 980) {
        this.stats.radiationMsv = Math.min(100, this.stats.radiationMsv + dt * 1.2);
      }
    } else {
      this.stats.fissionTempK = Math.max(300, this.stats.fissionTempK - dt * 22);
      this.stats.radiationMsv = Math.max(0, this.stats.radiationMsv - dt * 0.8);
    }

    if (this.stats.spsOnline && this.stats.feStored > 5000 && this.stats.gases.polonium >= 1) {
      this.stats.gases.polonium -= dt * 1.5;
      this.stats.gases.antimatter += dt * 0.4;
    }

    // Digital Miner active ore teleportation!
    if (this.stats.digitalMinersActive > 0 && this.stats.feStored > 200) {
      this.minerTimer += dt;
      if (this.minerTimer >= 1.4) {
        this.minerTimer = 0;
        this.runDigitalMinerPulse(world, kinetics, Math.floor(centerX), Math.floor(centerY), onMinerCollect);
      }
    }
  }

  private solveGrid(world: World, cx: number, cy: number, dayTime: number): void {
    const isDay = Math.sin(dayTime * Math.PI * 2) > -0.15;
    let cap = 200000;
    let gen = 0;
    let use = 0;
    let fission = false;
    let fusion = false;
    let sps = false;
    let miners = 0;
    const lasers: MekanismNetworkStats['lasers'] = [];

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
        } else if (bId === this.ids.FISSION_REACTOR) {
          fission = true;
          if (this.stats.gases.fissileFuel > 0) gen += (mk.fePerTick ?? 18000) * 20;
        } else if (bId === this.ids.FUSION_REACTOR) {
          fusion = true;
          gen += (mk.fePerTick ?? 120000) * 20;
          this.stats.gases.deuterium = Math.min(8000, this.stats.gases.deuterium + 10);
          this.stats.gases.tritium = Math.min(8000, this.stats.gases.tritium + 10);
        } else if (bId === this.ids.SPS_CASING || bId === this.ids.NUCLEOSYNTHESIZER) {
          sps = true;
          use += Math.abs(mk.fePerTick ?? 2500) * 20;
        } else if (bId === this.ids.DIGITAL_MINER) {
          miners++;
          use += Math.abs(mk.fePerTick ?? 450) * 20;
        } else if (bId === this.ids.MEK_LASER || bId === this.ids.LASER_AMPLIFIER) {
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

        // Gas producers
        if (mk.gasOutput === 'hydrogen') {
          this.stats.gases.hydrogen = Math.min(12000, this.stats.gases.hydrogen + 45);
          this.stats.gases.oxygen = Math.min(12000, this.stats.gases.oxygen + 22);
        } else if (mk.gasOutput === 'fissileFuel') {
          this.stats.gases.fissileFuel = Math.min(10000, this.stats.gases.fissileFuel + 20);
        } else if (mk.gasOutput === 'polonium' && this.stats.gases.nuclearWaste >= 5) {
          this.stats.gases.nuclearWaste -= 5;
          this.stats.gases.polonium = Math.min(8000, this.stats.gases.polonium + 5);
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
    this.stats.lasers = lasers;
  }

  private runDigitalMinerPulse(
    world: World,
    kinetics: KineticNetworkManager,
    cx: number,
    cy: number,
    onMinerCollect: (blockId: number, count: number) => void,
  ): void {
    // Scan underground beneath player for any ore block and teleport it cleanly
    for (let y = Math.min(WORLD_HEIGHT - 3, cy + 45); y >= Math.max(10, cy - 10); y--) {
      for (let x = cx - 22; x <= cx + 22; x++) {
        const id = world.getBlockId(x, y);
        if (id === ID.AIR) continue;
        const def = getBlock(id);
        if (def.pattern === 'ore') {
          world.setBlock(x, y, ID.STONE, 0, true);
          onMinerCollect(id, 1);
          kinetics.emitParticle(x + 0.5, y + 0.5, '#52e0ff', 0, -2.2, 0.7, 4);
          return;
        }
      }
    }
  }

  public renderOverlay(
    ctx: CanvasRenderingContext2D,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
  ): void {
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
    for (let dx = -2; dx <= 10; dx++) {
      for (let dy = 1; dy <= 7; dy++) world.setBlock(originX + dx, sy - dy, ID.AIR);
      world.setBlock(originX + dx, sy, ID.STONE_BRICKS);
    }
    world.setBlock(originX, sy - 1, this.ids.ADVANCED_SOLAR);
    world.setBlock(originX + 1, sy - 1, this.ids.UNIVERSAL_CABLE);
    world.setBlock(originX + 2, sy - 1, this.ids.ULTIMATE_ENERGY_CUBE);
    world.setBlock(originX + 3, sy - 1, this.ids.UNIVERSAL_CABLE);
    world.setBlock(originX + 4, sy - 1, this.ids.ELECTROLYTIC_SEPARATOR);
    world.setBlock(originX + 5, sy - 1, this.ids.ULTIMATE_FACTORY);
    world.setBlock(originX + 6, sy - 1, this.ids.DIGITAL_MINER);
    world.setBlock(originX + 7, sy - 1, this.ids.UNIVERSAL_CABLE);
    world.setBlock(originX + 8, sy - 1, this.ids.FISSION_REACTOR);
    world.setBlock(originX + 9, sy - 1, this.ids.MEK_LASER, 0);
  }
}
