// ============================================================================
// src/mods/aeronautics/index.ts — Complete Create: Aeronautics & Simulated (Items 1..18)
// Physics Assembler, Gimbal Sensor, Torsion Spring, Swivel Bearing, Cockpit,
// 16-Color Balloon Envelopes, Hot Air Burner, Steam Vent, Levitite, Airfoil Wings,
// Gyro Propeller Bearing, Smart Propeller, Offroad Tires & Borehead Tunnelier
// ============================================================================

import { ID, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES } from '../../create/KineticNetwork';
import { World } from '../../world/WorldGenerator';

export interface AeronauticsIds {
  PHYSICS_ASSEMBLER: number;
  GIMBAL_SENSOR: number;
  TORSION_SPRING: number;
  SWIVEL_BEARING: number;
  STEERING_WHEEL: number;
  THROTTLE_LEVER: number;
  PILOT_SEAT: number;
  GRAB_HANDLES: number;
  AERO_ALTIMETER: number;
  GYRO_SENSOR: number;
  AVIATOR_GOGGLES: number;
  CONTRAPTION_BLUEPRINT: number;
  BALLOON_ENVELOPE: number;
  BALLOON_COLORS: number[];
  HOT_AIR_BURNER: number;
  STEAM_VENT: number;
  LEVITITE_BLOCK: number;
  AEROFOIL_WING: number;
  PROPELLER_BEARING: number;
  GYRO_BEARING: number;
  ANDESITE_PROPELLER: number;
  SMART_PROPELLER: number;
  PORTABLE_ENGINE: number;
  WHEEL_MOUNT: number;
  OFFROAD_TIRE: number;
  BOREHEAD_BEARING: number;
  ROCK_CUTTER_WHEEL: number;
}

const BALLOON_PALETTE: Array<[string, string, string, string]> = [
  ['white', 'Blanc', '#f2efe8', '#c9c2b4'],
  ['light_gray', 'Gris Clair', '#c2c7cc', '#8f969e'],
  ['gray', 'Gris', '#6c737d', '#494f57'],
  ['black', 'Noir', '#292d36', '#4a505e'],
  ['brown', 'Brun', '#825736', '#593a21'],
  ['red', 'Rouge', '#c94238', '#8a251e'],
  ['orange', 'Orange', '#e68432', '#ab5a18'],
  ['yellow', 'Jaune', '#f0cf46', '#ba9a1e'],
  ['lime', 'Citron', '#82d63c', '#53991e'],
  ['green', 'Vert', '#3c8549', '#24592d'],
  ['cyan', 'Cyan', '#38a8b8', '#1f707d'],
  ['light_blue', 'Bleu Clair', '#62b8f0', '#3884b8'],
  ['blue', 'Bleu', '#3c5ec9', '#243c8c'],
  ['purple', 'Violet', '#8c4cd6', '#5a2896'],
  ['magenta', 'Magenta', '#cc4ca3', '#8c286c'],
  ['pink', 'Rose', '#f094b8', '#c46289'],
];

let registeredIds: AeronauticsIds | null = null;

export function registerAeronauticsMod(): AeronauticsIds {
  if (registeredIds) return registeredIds;

  const balloonColors: number[] = [];
  for (const [key, label, color, accent] of BALLOON_PALETTE) {
    const b = registerModBlock({
      key: `balloon_envelope_${key}`,
      name: `Enveloppe de Ballon (${label})`,
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 0.4,
      mass: 0.18,
      light: 0,
      color,
      accent,
      pattern: 'balloon',
      contraption: { lift: 14 },
    });
    balloonColors.push(b.id);
  }

  const ids: AeronauticsIds = {
    // Core & Physics
    PHYSICS_ASSEMBLER: registerModBlock({
      key: 'physics_assembler',
      name: 'Assembleur Physique (Aeronautics)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.3,
      mass: 2.0,
      light: 7,
      color: '#d49f3b',
      accent: '#44c2e8',
      pattern: 'airship_helm',
      kinetic: { role: 'contraption', connectAll: true },
      contraption: { isHelm: true, isAssembler: true, lift: 6, thrust: 4, ballast: 8 },
    }).id,
    GIMBAL_SENSOR: registerModBlock({
      key: 'gimbal_sensor',
      name: 'Stabilisateur Gyroscopique (Gimbal)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 0.9,
      light: 6,
      color: '#d9a441',
      accent: '#5ce0ff',
      pattern: 'casing',
      contraption: { isGyro: true, ballast: 12 },
    }).id,
    TORSION_SPRING: registerModBlock({
      key: 'torsion_spring',
      name: 'Ressort de Torsion (Suspension)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.9,
      mass: 0.7,
      light: 0,
      color: '#767d87',
      accent: '#d9a441',
      pattern: 'scaffolding',
      contraption: { isChassis: true, isOffroadWheel: true, ballast: 4 },
    }).id,
    SWIVEL_BEARING: registerModBlock({
      key: 'swivel_bearing',
      name: 'Pivot Libre (Swivel Bearing)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 0.9,
      light: 0,
      color: '#8f6b43',
      accent: '#b8c3cc',
      pattern: 'windmill',
      contraption: { isChassis: true },
    }).id,

    // Cockpit & Navigation
    STEERING_WHEEL: registerModBlock({
      key: 'steering_wheel',
      name: 'Volant de Pilotage',
      category: 'aeronautics',
      shape: 'full',
      solid: false,
      transparent: true,
      hardness: 0.8,
      mass: 0.7,
      light: 2,
      color: '#9c6633',
      accent: '#f0c44d',
      pattern: 'airship_helm',
      contraption: { isHelm: true, thrust: 4, ballast: 6 },
    }).id,
    THROTTLE_LEVER: registerModBlock({
      key: 'throttle_lever',
      name: 'Manette des Gaz (Throttle)',
      category: 'aeronautics',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.5,
      mass: 0.3,
      light: 0,
      color: '#525963',
      accent: '#e04f43',
      pattern: 'torch',
      contraption: { thrust: 6, ballast: 4 },
    }).id,
    PILOT_SEAT: registerModBlock({
      key: 'pilot_seat',
      name: 'Siège d\'Aviateur (Pilot Seat)',
      category: 'aeronautics',
      shape: 'hslab',
      solid: true,
      transparent: true,
      hardness: 0.6,
      mass: 0.6,
      light: 0,
      color: '#9e3b33',
      accent: '#d9a441',
      pattern: 'planks',
      contraption: { isHelm: true, ballast: 4 },
    }).id,
    GRAB_HANDLES: registerModBlock({
      key: 'grab_handles',
      name: 'Poignées de Maintien',
      category: 'aeronautics',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.4,
      mass: 0.2,
      light: 0,
      color: '#d9a441',
      accent: '#7d8590',
      pattern: 'ladder',
      contraption: { ballast: 2 },
    }).id,
    AERO_ALTIMETER: registerModBlock({
      key: 'aero_compass_altimeter',
      name: 'Boussole & Altimètre Embarqué',
      category: 'aeronautics',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.5,
      mass: 0.3,
      light: 5,
      color: '#d9a441',
      accent: '#62f0ff',
      pattern: 'mechanism',
      contraption: { isGyro: true },
    }).id,
    GYRO_SENSOR: registerModBlock({
      key: 'gyro_sensor',
      name: 'Capteur Gyroscopique',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 0.9,
      light: 5,
      color: '#465266',
      accent: '#5ce0ff',
      pattern: 'casing',
      contraption: { isGyro: true, ballast: 10 },
    }).id,
    AVIATOR_GOGGLES: registerModBlock({
      key: 'aviator_goggles',
      name: 'Lunettes d\'Aviateur',
      category: 'aeronautics',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.1,
      mass: 0.2,
      light: 0,
      color: '#9c6232',
      accent: '#6be6ff',
      pattern: 'gear_item',
    }).id,
    CONTRAPTION_BLUEPRINT: registerModBlock({
      key: 'contraption_blueprint',
      name: 'Diagramme de Contraption',
      category: 'aeronautics',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.1,
      mass: 0.1,
      light: 0,
      color: '#2d68b8',
      accent: '#e8f4ff',
      pattern: 'sheet',
    }).id,

    // Airships, Planes & Levitation
    BALLOON_ENVELOPE: balloonColors[0],
    BALLOON_COLORS: balloonColors,
    HOT_AIR_BURNER: registerModBlock({
      key: 'hot_air_burner',
      name: 'Brûleur à Air Chaud',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.1,
      mass: 1.4,
      light: 13,
      color: '#4f4844',
      accent: '#ff8a24',
      pattern: 'blaze_burner',
      contraption: { isBurner: true, lift: 18, ballast: 10 },
    }).id,
    STEAM_VENT: registerModBlock({
      key: 'steam_vent',
      name: 'Évent de Vapeur',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.9,
      mass: 0.8,
      light: 0,
      color: '#c96f44',
      accent: '#e6f3fa',
      pattern: 'pipe',
      contraption: { lift: 8, thrust: 6, ballast: 8 },
    }).id,
    LEVITITE_BLOCK: registerModBlock({
      key: 'levitite_block',
      name: 'Bloc de Levitite (Anti-Gravité)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.6,
      mass: 0.05,
      light: 12,
      color: '#7952d9',
      accent: '#c8a6ff',
      pattern: 'energy_cube',
      contraption: { isLevitite: true, lift: 32, ballast: 12 },
    }).id,
    AEROFOIL_WING: registerModBlock({
      key: 'aerofoil_wing',
      name: 'Voile Symétrique / Aile (Airfoil)',
      category: 'aeronautics',
      shape: 'hslab',
      solid: true,
      transparent: true,
      hardness: 0.5,
      mass: 0.3,
      light: 0,
      color: '#ebe3d0',
      accent: '#a3763e',
      pattern: 'aerofoil',
      contraption: { isWing: true, lift: 9, thrust: 2 },
    }).id,
    PROPELLER_BEARING: registerModBlock({
      key: 'propeller_bearing',
      name: 'Palier d\'Hélice',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 1.1,
      light: 0,
      color: '#8a6842',
      accent: '#d9a441',
      pattern: 'windmill',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 2 },
      contraption: { thrust: 10 },
    }).id,
    GYRO_BEARING: registerModBlock({
      key: 'gyro_bearing',
      name: 'Palier d\'Hélice Gyroscopique (ADAV)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.1,
      mass: 1.2,
      light: 4,
      color: '#6b7280',
      accent: '#5ce0ff',
      pattern: 'windmill',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 2 },
      contraption: { isGyro: true, lift: 10, thrust: 12, ballast: 12 },
    }).id,
    ANDESITE_PROPELLER: registerModBlock({
      key: 'andesite_propeller',
      name: 'Hélice en Andésite',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.9,
      mass: 0.8,
      light: 0,
      color: '#889099',
      accent: '#d4dce6',
      pattern: 'propeller',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 2 },
      contraption: { thrust: 12 },
    }).id,
    SMART_PROPELLER: registerModBlock({
      key: 'smart_propeller',
      name: 'Hélice Intelligente (Pales Réglables)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 1.1,
      mass: 0.9,
      light: 4,
      color: '#e0b143',
      accent: '#6bf0ff',
      pattern: 'propeller',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 4 },
      contraption: { thrust: 22, lift: 6 },
    }).id,
    PORTABLE_ENGINE: registerModBlock({
      key: 'portable_engine',
      name: 'Moteur Portable Embarqué',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.2,
      mass: 1.8,
      light: 6,
      color: '#c96f44',
      accent: '#f0b841',
      pattern: 'steam_engine',
      kinetic: { role: 'generator', baseRpm: 48, suCapacity: 2048, connectAll: true },
      contraption: { thrust: 14, lift: 4 },
    }).id,

    // Offroad & Tunnel Boring Machines (Simulated)
    WHEEL_MOUNT: registerModBlock({
      key: 'wheel_mount',
      name: 'Support de Roue (Offroad)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.1,
      mass: 1.2,
      light: 0,
      color: '#525863',
      accent: '#d9a441',
      pattern: 'chassis',
      contraption: { isChassis: true, isOffroadWheel: true, thrust: 8 },
    }).id,
    OFFROAD_TIRE: registerModBlock({
      key: 'offroad_tire',
      name: 'Pneu Tout-Terrain (Rover)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.9,
      mass: 1.0,
      light: 0,
      color: '#252830',
      accent: '#9ca3ad',
      pattern: 'wheel',
      contraption: { isOffroadWheel: true, thrust: 14 },
    }).id,
    BOREHEAD_BEARING: registerModBlock({
      key: 'borehead_bearing',
      name: 'Tête de Tunnelier (Borehead)',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.6,
      mass: 2.6,
      light: 6,
      color: '#636c7a',
      accent: '#f2b844',
      pattern: 'borehead',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 8 },
      contraption: { isBorehead: true, drill: true, thrust: 6 },
    }).id,
    ROCK_CUTTER_WHEEL: registerModBlock({
      key: 'rock_cutter_wheel',
      name: 'Roue Tailleuse de Roche',
      category: 'aeronautics',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 1.5,
      mass: 2.1,
      light: 0,
      color: '#7c8594',
      accent: '#dce6f2',
      pattern: 'borehead',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 6 },
      contraption: { isBorehead: true, drill: true },
    }).id,
  };

  CREATE_RECIPES.push(
    { id: 'aero_assembler', station: 'airship', stationLabel: 'Aeronautics', inputs: [{ blockId: ID.BRASS_CASING, count: 2 }, { blockId: ID.AIRSHIP_HELM, count: 1 }], output: { blockId: ids.PHYSICS_ASSEMBLER, count: 1 } },
    { id: 'aero_gimbal', station: 'airship', stationLabel: 'Aeronautics', inputs: [{ blockId: ID.BRASS_SHEET, count: 2 }, { blockId: ID.COGWHEEL, count: 2 }], output: { blockId: ids.GIMBAL_SENSOR, count: 1 } },
    { id: 'aero_levitite', station: 'airship', stationLabel: 'Aeronautics', inputs: [{ blockId: ID.BRASS_INGOT, count: 2 }, { blockId: ID.QUARTZ_ORE, count: 2 }], output: { blockId: ids.LEVITITE_BLOCK, count: 2 } },
    { id: 'aero_wing', station: 'airship', stationLabel: 'Aeronautics', inputs: [{ blockId: ID.WINDMILL_SAIL, count: 2 }, { blockId: ID.OAK_PLANKS_HSLAB, count: 2 }], output: { blockId: ids.AEROFOIL_WING, count: 4 } },
    { id: 'aero_hot_air', station: 'airship', stationLabel: 'Aeronautics', inputs: [{ blockId: ID.BLAZE_BURNER, count: 1 }, { blockId: ID.COPPER_SHEET, count: 2 }], output: { blockId: ids.HOT_AIR_BURNER, count: 1 } },
    { id: 'aero_smart_prop', station: 'airship', stationLabel: 'Aeronautics', inputs: [{ blockId: ids.ANDESITE_PROPELLER, count: 1 }, { blockId: ID.BRASS_SHEET, count: 2 }], output: { blockId: ids.SMART_PROPELLER, count: 1 } },
    { id: 'aero_gyro_prop', station: 'airship', stationLabel: 'Aeronautics', inputs: [{ blockId: ids.PROPELLER_BEARING, count: 1 }, { blockId: ids.GIMBAL_SENSOR, count: 1 }], output: { blockId: ids.GYRO_BEARING, count: 1 } },
    { id: 'aero_tire', station: 'airship', stationLabel: 'Offroad', inputs: [{ blockId: ID.COAL_ORE, count: 2 }, { blockId: ID.IRON_INGOT, count: 2 }], output: { blockId: ids.OFFROAD_TIRE, count: 2 } },
    { id: 'aero_borehead', station: 'airship', stationLabel: 'Tunnelier', inputs: [{ blockId: ID.MECHANICAL_DRILL, count: 2 }, { blockId: ID.BRASS_CASING, count: 1 }], output: { blockId: ids.BOREHEAD_BEARING, count: 1 } },
    { id: 'aero_cutter', station: 'airship', stationLabel: 'Tunnelier', inputs: [{ blockId: ID.CRUSHING_WHEEL, count: 1 }, { blockId: ID.IRON_SHEET, count: 3 }], output: { blockId: ids.ROCK_CUTTER_WHEEL, count: 2 } },
  );

  registeredIds = ids;
  return ids;
}

export function buildDemoTunnelRover(world: World, originX: number, originY: number): { helmX: number; helmY: number } {
  const ids = registerAeronauticsMod();

  for (let dx = -4; dx <= 4; dx++) {
    for (let dy = -3; dy <= 1; dy++) {
      world.setBlock(originX + dx, originY + dy, ID.AIR);
      world.setGlue(originX + dx, originY + dy, 0);
    }
  }

  const g = (dx: number, dy: number, id: number, meta = 0) => {
    world.setBlock(originX + dx, originY + dy, id, meta);
    world.setGlue(originX + dx, originY + dy, 1);
  };

  g(-2, 1, ids.OFFROAD_TIRE);
  g(-1, 1, ids.WHEEL_MOUNT);
  g(0, 1, ids.TORSION_SPRING);
  g(1, 1, ids.WHEEL_MOUNT);
  g(2, 1, ids.OFFROAD_TIRE);

  g(-2, 0, ids.PORTABLE_ENGINE);
  g(-1, 0, ID.CHEST);
  g(0, 0, ids.PHYSICS_ASSEMBLER);
  g(1, 0, ids.STEERING_WHEEL);
  g(2, 0, ids.BOREHEAD_BEARING);
  g(3, 0, ids.ROCK_CUTTER_WHEEL);
  g(3, -1, ids.ROCK_CUTTER_WHEEL);
  g(3, 1, ids.ROCK_CUTTER_WHEEL);

  g(-1, -1, ids.GIMBAL_SENSOR);
  g(0, -1, ids.THROTTLE_LEVER);
  g(1, -1, ids.AERO_ALTIMETER);
  g(2, -1, ids.LEVITITE_BLOCK);

  return { helmX: originX, helmY: originY };
}
