// ============================================================================
// src/mods/create/index.ts — Complete Create Mod Extension (Items 1..52)
// Kinetics, Fan 4-mode Processing, Packagers/Repackagers, Frogports, Chain
// Conveyors, Stock Link/Ticker, Hose Pulley, Elevator/Clockwork/Gantry,
// Automatic Trains, Decorative Blocks & Full Engineer Toolkit
// ============================================================================

import { ID, blockId, getBlock, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES, KineticNetworkManager } from '../../create/KineticNetwork';
import { World } from '../../world/WorldGenerator';

export interface CreateExtIds {
  STEAM_BOILER: number;
  BLAZE_CAKE: number;
  ENCASED_SHAFT: number;
  BASIN_FILTER: number;
  ZINC_SHEET: number;
  OBSIDIAN_SHEET: number;
  MECHANICAL_ASSEMBLER: number;
  PACKAGER: number;
  REPACKAGER: number;
  CHAIN_CONVEYOR: number;
  FROGPORT: number;
  FACTORY_GAUGE: number;
  STOCK_LINK: number;
  STOCK_TICKER: number;
  DISPLAY_LINK: number;
  MAILBOX: number;
  POSTBOX: number;
  GLASS_FLUID_PIPE: number;
  SMART_FLUID_VALVE: number;
  HOSE_PULLEY: number;
  PISTON_EXTENSION_POLE: number;
  CLOCKWORK_BEARING: number;
  ROPE_PULLEY: number;
  ELEVATOR_PULLEY: number;
  REDSTONE_CONTACT: number;
  BLOCK_STICKER: number;
  GANTRY_CARRIAGE: number;
  GANTRY_SHAFT: number;
  TRAIN_TRACK: number;
  TRAIN_STATION: number;
  TRAIN_SIGNAL: number;
  TRAIN_CONTROLS: number;
  PORTABLE_FLUID_INTERFACE: number;
  TRAIN_BOGEY: number;
  CREATE_SEAT: number;
  NIXIE_TUBE: number;
  CREATE_PLACARD: number;
  TRAIN_CASING: number;
  WOOD_WINDOW: number;
  IRON_WINDOW: number;
  SLIDING_DOOR: number;
  INCANDESCENT_LAMP: number;
  CARDBOARD_PACKAGE: number;
  HONEY_GLUE: number;
  EXTENDO_GRIP: number;
  WAND_OF_SYMMETRY: number;
  BACKTANK: number;
  DIVING_HELMET: number;
  DIVING_BOOTS: number;
  CREATE_SCHEMATIC: number;
  SCHEMATIC_TABLE: number;
  SCHEMATICANNON: number;
  CREATE_TOOLBOX: number;
}

export interface MovingPackage {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  t: number;
  blockId: number;
  count: number;
}

export interface AutoTrain {
  id: number;
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
  waitTimer: number;
}

let registeredIds: CreateExtIds | null = null;

export function registerCreateExtension(): CreateExtIds {
  if (registeredIds) return registeredIds;

  const ids: CreateExtIds = {
    STEAM_BOILER: registerModBlock({
      key: 'steam_boiler',
      name: 'Chaudière à Vapeur (Boiler)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.5,
      mass: 2.6,
      light: 4,
      color: '#c96f44',
      accent: '#e0b143',
      pattern: 'fluid_tank',
      kinetic: { role: 'generator', baseRpm: 64, suCapacity: 6144, connectAll: true },
    }).id,
    BLAZE_CAKE: registerModBlock({
      key: 'blaze_cake',
      name: 'Blaze Cake (Suralimentation)',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.2,
      mass: 0.3,
      light: 8,
      color: '#ff9638',
      accent: '#6be6ff',
      pattern: 'ingot',
    }).id,
    ENCASED_SHAFT: registerModBlock({
      key: 'encased_shaft',
      name: 'Arbre Encastré (Encased Shaft)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 0.9,
      mass: 1.0,
      light: 0,
      color: '#8f6e48',
      accent: '#8d969e',
      pattern: 'casing',
      kinetic: { role: 'transmission', connectAll: true, suImpact: 0 },
    }).id,
    BASIN_FILTER: registerModBlock({
      key: 'basin_filter',
      name: 'Filtre de Bassin / Liste',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.1,
      mass: 0.1,
      light: 0,
      color: '#e8e2d5',
      accent: '#8f6e48',
      pattern: 'sheet',
    }).id,
    ZINC_SHEET: registerModBlock({
      key: 'zinc_sheet',
      name: 'Plaque de Zinc',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.2,
      mass: 0.5,
      light: 0,
      color: '#b0dec7',
      accent: '#75a38c',
      pattern: 'sheet',
    }).id,
    OBSIDIAN_SHEET: registerModBlock({
      key: 'obsidian_sheet',
      name: 'Plaque d\'Obsidienne Robuste',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.4,
      mass: 1.2,
      light: 0,
      color: '#34264a',
      accent: '#7852b8',
      pattern: 'sheet',
    }).id,
    MECHANICAL_ASSEMBLER: registerModBlock({
      key: 'mechanical_assembler',
      name: 'Assembleur Mécanique',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.2,
      mass: 1.8,
      light: 0,
      color: '#d49f3b',
      accent: '#59616e',
      pattern: 'workbench',
      kinetic: { role: 'machine', connectAll: true, suImpact: 6 },
    }).id,
    PACKAGER: registerModBlock({
      key: 'packager',
      name: 'Emballeur (Packager)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 1.3,
      light: 0,
      color: '#9c7244',
      accent: '#d9a441',
      pattern: 'package',
      kinetic: { role: 'logistics', connectAll: true },
    }).id,
    REPACKAGER: registerModBlock({
      key: 'repackager',
      name: 'Réemballeur (Repackager)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 1.3,
      light: 0,
      color: '#b5844e',
      accent: '#62c4ff',
      pattern: 'package',
      kinetic: { role: 'logistics', connectAll: true },
    }).id,
    CHAIN_CONVEYOR: registerModBlock({
      key: 'chain_conveyor',
      name: 'Convoyeur à Chaînes Aérien',
      category: 'create',
      shape: 'full',
      solid: false,
      transparent: true,
      hardness: 0.9,
      mass: 1.0,
      light: 0,
      color: '#6b727d',
      accent: '#d9a441',
      pattern: 'cog',
      kinetic: { role: 'transmission', connectAll: true, suImpact: 1 },
    }).id,
    FROGPORT: registerModBlock({
      key: 'frogport',
      name: 'Frogport (Tri de Colis)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.9,
      mass: 0.9,
      light: 0,
      color: '#5fa859',
      accent: '#d9a441',
      pattern: 'funnel',
      kinetic: { role: 'logistics', connectAll: true },
    }).id,
    FACTORY_GAUGE: registerModBlock({
      key: 'factory_gauge',
      name: 'Jauge d\'Usine (Factory Gauge)',
      category: 'create',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.5,
      mass: 0.3,
      light: 4,
      color: '#d9a441',
      accent: '#59c97a',
      pattern: 'mechanism',
      kinetic: { role: 'logistics' },
    }).id,
    STOCK_LINK: registerModBlock({
      key: 'stock_link',
      name: 'Stock Link (Liaison Stock)',
      category: 'create',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.6,
      mass: 0.4,
      light: 5,
      color: '#d9a441',
      accent: '#62e0ff',
      pattern: 'lantern',
      kinetic: { role: 'logistics' },
    }).id,
    STOCK_TICKER: registerModBlock({
      key: 'stock_ticker',
      name: 'Stock Ticker (Requêtes)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 1.2,
      light: 6,
      color: '#d4a03b',
      accent: '#e8f4ff',
      pattern: 'me_terminal',
      kinetic: { role: 'logistics' },
    }).id,
    DISPLAY_LINK: registerModBlock({
      key: 'display_link',
      name: 'Display Link',
      category: 'create',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.5,
      mass: 0.3,
      light: 4,
      color: '#d9a441',
      accent: '#ff9c38',
      pattern: 'mechanism',
      kinetic: { role: 'logistics' },
    }).id,
    MAILBOX: registerModBlock({
      key: 'mailbox',
      name: 'Boîte aux Lettres (Mailbox)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.8,
      mass: 0.8,
      light: 0,
      color: '#c94c38',
      accent: '#e0b143',
      pattern: 'chest',
      kinetic: { role: 'logistics' },
    }).id,
    POSTBOX: registerModBlock({
      key: 'postbox',
      name: 'Postbox (Envoi Colis Train)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 0.9,
      mass: 1.0,
      light: 0,
      color: '#3c68a8',
      accent: '#e0b143',
      pattern: 'package',
      kinetic: { role: 'logistics' },
    }).id,
    GLASS_FLUID_PIPE: registerModBlock({
      key: 'glass_fluid_pipe',
      name: 'Tuyau Vitré (Glass Pipe)',
      category: 'create',
      shape: 'full',
      solid: false,
      transparent: true,
      hardness: 0.6,
      mass: 0.4,
      light: 0,
      color: '#c97044',
      accent: '#bdeeff',
      pattern: 'pipe',
      kinetic: { role: 'logistics' },
    }).id,
    SMART_FLUID_VALVE: registerModBlock({
      key: 'smart_fluid_valve',
      name: 'Valve Fluide Intelligente',
      category: 'create',
      shape: 'full',
      solid: false,
      transparent: true,
      hardness: 0.8,
      mass: 0.7,
      light: 2,
      color: '#d9a441',
      accent: '#62c4ff',
      pattern: 'pipe',
      kinetic: { role: 'logistics', toggleable: true },
    }).id,
    HOSE_PULLEY: registerModBlock({
      key: 'hose_pulley',
      name: 'Pulvérisateur de Tuyau (Hose Pulley)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.1,
      mass: 1.5,
      light: 0,
      color: '#c46c41',
      accent: '#62b3fa',
      pattern: 'windmill',
      kinetic: { role: 'machine', connectAll: true, suImpact: 4 },
    }).id,
    PISTON_EXTENSION_POLE: registerModBlock({
      key: 'piston_extension_pole',
      name: 'Tige de Piston Mécanique',
      category: 'create',
      shape: 'full',
      solid: false,
      transparent: true,
      hardness: 0.6,
      mass: 0.4,
      light: 0,
      color: '#b58d55',
      accent: '#767d85',
      pattern: 'shaft',
      kinetic: { role: 'contraption' },
    }).id,
    CLOCKWORK_BEARING: registerModBlock({
      key: 'clockwork_bearing',
      name: 'Palier d\'Horloge (Clockwork)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.1,
      mass: 1.4,
      light: 3,
      color: '#d9a441',
      accent: '#4a3219',
      pattern: 'windmill',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 2 },
    }).id,
    ROPE_PULLEY: registerModBlock({
      key: 'rope_pulley',
      name: 'Poulie à Corde (Rope Pulley)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 1.4,
      light: 0,
      color: '#8f6b43',
      accent: '#d4c39c',
      pattern: 'windmill',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 4 },
    }).id,
    ELEVATOR_PULLEY: registerModBlock({
      key: 'elevator_pulley',
      name: 'Ascenseur à Poulie (Elevator)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.2,
      mass: 1.6,
      light: 2,
      color: '#d4a03b',
      accent: '#d4c39c',
      pattern: 'windmill',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 4 },
    }).id,
    REDSTONE_CONTACT: registerModBlock({
      key: 'redstone_contact',
      name: 'Contact d\'Ascenseur (Redstone)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 0.8,
      mass: 0.8,
      light: 4,
      color: '#767c85',
      accent: '#e63939',
      pattern: 'casing',
      kinetic: { role: 'logistics', toggleable: true },
    }).id,
    BLOCK_STICKER: registerModBlock({
      key: 'block_sticker',
      name: 'Pince à Bloc (Sticker)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 0.8,
      mass: 0.7,
      light: 0,
      color: '#8f6e48',
      accent: '#78e067',
      pattern: 'chassis',
      kinetic: { role: 'contraption', toggleable: true },
      contraption: { isChassis: true },
    }).id,
    GANTRY_CARRIAGE: registerModBlock({
      key: 'gantry_carriage',
      name: 'Chariot de Portique (Gantry)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.0,
      mass: 1.4,
      light: 0,
      color: '#8f6b43',
      accent: '#d9a441',
      pattern: 'casing',
      kinetic: { role: 'contraption', connectAll: true, suImpact: 4 },
    }).id,
    GANTRY_SHAFT: registerModBlock({
      key: 'gantry_shaft',
      name: 'Arbre de Portique (Gantry Shaft)',
      category: 'create',
      shape: 'full',
      solid: false,
      transparent: true,
      hardness: 0.7,
      mass: 0.7,
      light: 0,
      color: '#c96f44',
      accent: '#878e96',
      pattern: 'shaft',
      kinetic: { role: 'transmission', connectAll: true, suImpact: 0 },
    }).id,
    TRAIN_TRACK: registerModBlock({
      key: 'train_track',
      name: 'Rails de Train Create',
      category: 'create',
      shape: 'hslab',
      solid: true,
      transparent: true,
      hardness: 0.8,
      mass: 0.9,
      light: 0,
      color: '#7a828c',
      accent: '#5c4228',
      pattern: 'rail',
      kinetic: { role: 'logistics' },
    }).id,
    TRAIN_STATION: registerModBlock({
      key: 'train_station',
      name: 'Gare de Train (Train Station)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.2,
      mass: 1.6,
      light: 5,
      color: '#39414d',
      accent: '#e0b143',
      pattern: 'casing',
      kinetic: { role: 'logistics', toggleable: true },
    }).id,
    TRAIN_SIGNAL: registerModBlock({
      key: 'train_signal',
      name: 'Signal de Train',
      category: 'create',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.7,
      mass: 0.5,
      light: 8,
      color: '#39414d',
      accent: '#59e075',
      pattern: 'lantern',
      kinetic: { role: 'logistics', toggleable: true },
    }).id,
    TRAIN_CONTROLS: registerModBlock({
      key: 'train_controls',
      name: 'Contrôleur de Train',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 1.1,
      mass: 1.2,
      light: 4,
      color: '#4c5461',
      accent: '#e0b143',
      pattern: 'airship_helm',
      kinetic: { role: 'contraption' },
    }).id,
    PORTABLE_FLUID_INTERFACE: registerModBlock({
      key: 'portable_fluid_interface',
      name: 'Interface Fluide Portable',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.1,
      mass: 1.3,
      light: 0,
      color: '#c96f44',
      accent: '#62b3fa',
      pattern: 'funnel',
      kinetic: { role: 'logistics' },
    }).id,
    TRAIN_BOGEY: registerModBlock({
      key: 'train_bogey',
      name: 'Bogie / Train Automatique',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 1.4,
      mass: 2.5,
      light: 6,
      color: '#323842',
      accent: '#e0b143',
      pattern: 'wheel',
      kinetic: { role: 'contraption', connectAll: true },
    }).id,
    CREATE_SEAT: registerModBlock({
      key: 'create_seat',
      name: 'Siège Create (Seat)',
      category: 'create',
      shape: 'hslab',
      solid: true,
      transparent: true,
      hardness: 0.4,
      mass: 0.4,
      light: 0,
      color: '#c94c38',
      accent: '#8c6032',
      pattern: 'planks',
    }).id,
    NIXIE_TUBE: registerModBlock({
      key: 'nixie_tube',
      name: 'Tube Nixie (Affichage)',
      category: 'create',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.5,
      mass: 0.3,
      light: 12,
      color: '#3a3f4a',
      accent: '#ff8a24',
      pattern: 'lantern',
      kinetic: { role: 'logistics' },
    }).id,
    CREATE_PLACARD: registerModBlock({
      key: 'create_placard',
      name: 'Placard / Enseigne Laiton',
      category: 'create',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.5,
      mass: 0.3,
      light: 0,
      color: '#d9a441',
      accent: '#4a3219',
      pattern: 'sheet',
    }).id,
    TRAIN_CASING: registerModBlock({
      key: 'train_casing',
      name: 'Boîtier de Train (Train Casing)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.8,
      mass: 2.2,
      light: 0,
      color: '#383042',
      accent: '#d4a03b',
      pattern: 'casing',
    }).id,
    WOOD_WINDOW: registerModBlock({
      key: 'wood_window',
      name: 'Fenêtre en Bois Create',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.5,
      mass: 0.5,
      light: 0,
      color: '#cdecf5',
      accent: '#8c6238',
      pattern: 'glass',
    }).id,
    IRON_WINDOW: registerModBlock({
      key: 'iron_window',
      name: 'Fenêtre en Fer Create',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: true,
      hardness: 0.8,
      mass: 0.8,
      light: 0,
      color: '#d8f0f8',
      accent: '#525963',
      pattern: 'glass',
    }).id,
    SLIDING_DOOR: registerModBlock({
      key: 'sliding_door',
      name: 'Porte Coulissante Create',
      category: 'create',
      shape: 'full',
      solid: false,
      transparent: true,
      hardness: 0.9,
      mass: 0.8,
      light: 0,
      color: '#d4a03b',
      accent: '#454b54',
      pattern: 'door',
    }).id,
    INCANDESCENT_LAMP: registerModBlock({
      key: 'incandescent_lamp',
      name: 'Lampe à Incandescence Create',
      category: 'create',
      shape: 'plant',
      solid: false,
      transparent: true,
      hardness: 0.4,
      mass: 0.3,
      light: 15,
      color: '#d9a441',
      accent: '#fff3ba',
      pattern: 'lantern',
    }).id,
    CARDBOARD_PACKAGE: registerModBlock({
      key: 'cardboard_package',
      name: 'Colis Create',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.2,
      mass: 0.3,
      light: 0,
      color: '#c49a64',
      accent: '#8f6838',
      pattern: 'package',
    }).id,
    HONEY_GLUE: registerModBlock({
      key: 'honey_glue',
      name: 'Colle au Miel (Honey Glue)',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.1,
      mass: 0.2,
      light: 0,
      color: '#f2b632',
      accent: '#c77d14',
      pattern: 'gear_item',
    }).id,
    EXTENDO_GRIP: registerModBlock({
      key: 'extendo_grip',
      name: 'Extendo Grip (Portée ×1.8)',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.2,
      mass: 0.5,
      light: 0,
      color: '#d9a441',
      accent: '#e0c29e',
      pattern: 'gear_item',
    }).id,
    WAND_OF_SYMMETRY: registerModBlock({
      key: 'wand_of_symmetry',
      name: 'Baguette de Symétrie',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.2,
      mass: 0.3,
      light: 6,
      color: '#d9a441',
      accent: '#c475ff',
      pattern: 'gear_item',
    }).id,
    BACKTANK: registerModBlock({
      key: 'backtank',
      name: 'Réservoir Dorsal en Cuivre',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.3,
      mass: 0.8,
      light: 0,
      color: '#c96f44',
      accent: '#d9a441',
      pattern: 'gear_item',
    }).id,
    DIVING_HELMET: registerModBlock({
      key: 'diving_helmet',
      name: 'Casque de Plongée Cuivre',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.2,
      mass: 0.5,
      light: 2,
      color: '#c96f44',
      accent: '#82e0ff',
      pattern: 'gear_item',
    }).id,
    DIVING_BOOTS: registerModBlock({
      key: 'diving_boots',
      name: 'Bottes de Plongée Cuivre',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.2,
      mass: 0.6,
      light: 0,
      color: '#c96f44',
      accent: '#595f6b',
      pattern: 'gear_item',
    }).id,
    CREATE_SCHEMATIC: registerModBlock({
      key: 'create_schematic',
      name: 'Schéma Create (Blueprint)',
      category: 'create',
      shape: 'item',
      solid: false,
      transparent: true,
      hardness: 0.1,
      mass: 0.1,
      light: 0,
      color: '#2e6ec2',
      accent: '#e8f4ff',
      pattern: 'sheet',
    }).id,
    SCHEMATIC_TABLE: registerModBlock({
      key: 'schematic_table',
      name: 'Table à Schémas',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 0.9,
      mass: 1.0,
      light: 0,
      color: '#8f6e48',
      accent: '#2e6ec2',
      pattern: 'workbench',
    }).id,
    SCHEMATICANNON: registerModBlock({
      key: 'schematicannon',
      name: 'Canon à Schémas (Schematicannon)',
      category: 'create',
      shape: 'full',
      solid: true,
      transparent: false,
      hardness: 1.5,
      mass: 2.2,
      light: 4,
      color: '#525963',
      accent: '#d9a441',
      pattern: 'steam_engine',
    }).id,
    CREATE_TOOLBOX: registerModBlock({
      key: 'create_toolbox',
      name: 'Boîte à Outils Create (Toolbox)',
      category: 'create',
      shape: 'hslab',
      solid: true,
      transparent: true,
      hardness: 0.8,
      mass: 0.9,
      light: 0,
      color: '#9c6838',
      accent: '#e0b143',
      pattern: 'chest',
      contraption: { storage: true },
    }).id,
  };

  CREATE_RECIPES.push(
    { id: 'press_zinc', station: 'press', stationLabel: 'Presse Mécanique', inputs: [{ blockId: ID.ZINC_INGOT, count: 1 }], output: { blockId: ids.ZINC_SHEET, count: 1 } },
    { id: 'press_obsidian', station: 'press', stationLabel: 'Presse Mécanique', inputs: [{ blockId: ID.OBSIDIAN, count: 1 }], output: { blockId: ids.OBSIDIAN_SHEET, count: 2 } },
    { id: 'c_boiler', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.FLUID_TANK, count: 2 }, { blockId: ID.STEAM_ENGINE, count: 1 }], output: { blockId: ids.STEAM_BOILER, count: 1 } },
    { id: 'c_blaze_cake', station: 'mixer', stationLabel: 'Mélangeur Create', inputs: [{ blockId: ID.COAL_ORE, count: 2 }, { blockId: ID.MAGMA, count: 1 }], output: { blockId: ids.BLAZE_CAKE, count: 2 } },
    { id: 'c_packager', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.IRON_SHEET, count: 2 }], output: { blockId: ids.PACKAGER, count: 1 } },
    { id: 'c_repackager', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ids.PACKAGER, count: 1 }, { blockId: ID.BRASS_SHEET, count: 1 }], output: { blockId: ids.REPACKAGER, count: 1 } },
    { id: 'c_chain_conv', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.LARGE_COGWHEEL, count: 1 }, { blockId: ID.IRON_INGOT, count: 2 }], output: { blockId: ids.CHAIN_CONVEYOR, count: 2 } },
    { id: 'c_frogport', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.ANDESITE_ALLOY, count: 2 }, { blockId: ID.BRASS_INGOT, count: 1 }], output: { blockId: ids.FROGPORT, count: 1 } },
    { id: 'c_factory_gauge', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.BRASS_SHEET, count: 1 }, { blockId: blockId('precision_mechanism'), count: 1 }], output: { blockId: ids.FACTORY_GAUGE, count: 2 } },
    { id: 'c_hose_pulley', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.COPPER_CASING, count: 1 }, { blockId: ID.COPPER_SHEET, count: 2 }], output: { blockId: ids.HOSE_PULLEY, count: 1 } },
    { id: 'c_elevator', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.BRASS_CASING, count: 1 }, { blockId: ids.ROPE_PULLEY, count: 1 }], output: { blockId: ids.ELEVATOR_PULLEY, count: 1 } },
    { id: 'c_gantry', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.COGWHEEL, count: 2 }], output: { blockId: ids.GANTRY_CARRIAGE, count: 1 } },
    { id: 'c_train_casing', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.BRASS_CASING, count: 1 }, { blockId: ids.OBSIDIAN_SHEET, count: 1 }], output: { blockId: ids.TRAIN_CASING, count: 2 } },
    { id: 'c_train_track', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.IRON_INGOT, count: 2 }, { blockId: ID.STONE, count: 3 }], output: { blockId: ids.TRAIN_TRACK, count: 8 } },
    { id: 'c_train_station', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ids.TRAIN_CASING, count: 1 }, { blockId: ids.TRAIN_TRACK, count: 2 }], output: { blockId: ids.TRAIN_STATION, count: 1 } },
    { id: 'c_train_bogey', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ids.TRAIN_CASING, count: 2 }, { blockId: ID.IRON_SHEET, count: 4 }], output: { blockId: ids.TRAIN_BOGEY, count: 1 } },
    { id: 'c_extendo', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.BRASS_INGOT, count: 2 }, { blockId: blockId('precision_mechanism'), count: 1 }], output: { blockId: ids.EXTENDO_GRIP, count: 1 } },
    { id: 'c_backtank', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.COPPER_INGOT, count: 4 }, { blockId: ID.SHAFT, count: 1 }], output: { blockId: ids.BACKTANK, count: 1 } },
    { id: 'c_toolbox', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.CHEST, count: 1 }, { blockId: ID.GOLD_SHEET, count: 2 }], output: { blockId: ids.CREATE_TOOLBOX, count: 1 } },
    { id: 'c_schematicannon', station: 'hand', stationLabel: 'Create+', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ID.STONE_BRICKS, count: 4 }], output: { blockId: ids.SCHEMATICANNON, count: 1 } },
  );

  registeredIds = ids;
  return ids;
}

export class CreateExtensionManager {
  public ids: CreateExtIds;
  public packages: MovingPackage[] = [];
  public trains: AutoTrain[] = [];
  public backtankAir = 900;
  private scanTimer = 0;
  private nextTrainId = 1;

  constructor() {
    this.ids = registerCreateExtension();
  }

  public spawnTrainOnTrack(x: number, y: number): AutoTrain {
    const t: AutoTrain = { id: this.nextTrainId++, x: x + 0.5, y: y - 0.5, dir: 1, speed: 5.5, waitTimer: 0 };
    this.trains.push(t);
    return t;
  }

  public update(
    world: World,
    kinetics: KineticNetworkManager,
    dt: number,
    centerX: number,
    centerY: number,
    hasBacktank: boolean,
    onBeltInterop?: (worldX: number, worldY: number, itemBlockId: number, count: number) => boolean,
  ): void {
    if (hasBacktank && this.backtankAir < 900) {
      this.backtankAir = Math.min(900, this.backtankAir + dt * 4);
    }

    // 1. Cross-mod Belt Interoperability (Create Belts -> Mekanism Machines & AE2/RS ME Interface!)
    if (onBeltInterop) {
      for (let i = kinetics.beltItems.length - 1; i >= 0; i--) {
        const it = kinetics.beltItems[i];
        const bx = Math.floor(it.x);
        const by = Math.floor(it.y);
        // Check adjacent blocks (left, right, below) for ME Interface / Import Bus / Mekanism Machine
        const neighbors: Array<[number, number]> = [[bx, by], [bx + 1, by], [bx - 1, by], [bx, by + 1]];
        for (const [nx, ny] of neighbors) {
          const consumed = onBeltInterop(nx, ny, it.blockId, it.count);
          if (consumed) {
            kinetics.beltItems.splice(i, 1);
            break;
          }
        }
      }
    }

    // 2. Encased Fan 4-Mode Bulk Processing (Blow / Wash / Smelt / Smoke / Haunt)
    const fanId = blockId('encased_fan');
    const soulTorchId = blockId('soul_torch');
    const campfireId = blockId('campfire');
    const glassId = blockId('glass');

    for (const node of kinetics.nodes.values()) {
      if (node.blockId !== fanId || node.overstressed || node.effectiveRpm === 0) continue;

      const orient = world.getMeta(node.x, node.y) & 3;
      const dx = orient === 1 ? -1 : 1;
      const catalystId = world.getBlockId(node.x + dx, node.y);
      let mode: 'blow' | 'wash' | 'smelt' | 'haunt' = 'blow';
      if (catalystId === ID.WATER) mode = 'wash';
      else if (catalystId === ID.LAVA || catalystId === ID.BLAZE_BURNER || catalystId === campfireId) mode = 'smelt';
      else if (catalystId === soulTorchId) mode = 'haunt';

      node.statusNote =
        mode === 'wash'
          ? 'Lavage en masse (Eau)'
          : mode === 'smelt'
            ? 'Fonte / Fumage (Lave/Feu)'
            : mode === 'haunt'
              ? 'Hantise (Feu des Âmes)'
              : 'Soufflerie active';

      if (Math.random() < dt * 7) {
        const col = mode === 'wash' ? '#66c2ff' : mode === 'smelt' ? '#ff9436' : mode === 'haunt' ? '#5ef2ff' : '#dce6f0';
        kinetics.emitParticle(node.x + 0.5 + dx * 0.8, node.y + 0.5, col, dx * 4.2, (Math.random() - 0.5) * 0.6, 0.55, 3);
      }

      for (const it of kinetics.beltItems) {
        const relX = (it.x - (node.x + 0.5)) * dx;
        if (relX > 0.4 && relX < 5.2 && Math.abs(it.y - (node.y + 0.5)) < 1.1) {
          it.x += dx * dt * 2.2;
          if (Math.random() < dt * 1.4) {
            if (mode === 'wash') {
              if (it.blockId === ID.CRUSHED_IRON) it.blockId = ID.IRON_INGOT;
              else if (it.blockId === ID.CRUSHED_COPPER) it.blockId = ID.COPPER_INGOT;
              else if (it.blockId === ID.CRUSHED_ZINC) it.blockId = ID.ZINC_INGOT;
              else if (it.blockId === ID.SAND) it.blockId = ID.CLAY;
            } else if (mode === 'smelt') {
              if (it.blockId === ID.IRON_ORE || it.blockId === ID.CRUSHED_IRON) it.blockId = ID.IRON_INGOT;
              else if (it.blockId === ID.COPPER_ORE || it.blockId === ID.CRUSHED_COPPER) it.blockId = ID.COPPER_INGOT;
              else if (it.blockId === ID.ZINC_ORE || it.blockId === ID.CRUSHED_ZINC) it.blockId = ID.ZINC_INGOT;
              else if (it.blockId === ID.SAND) it.blockId = glassId;
              else if (it.blockId === ID.COBBLESTONE) it.blockId = ID.STONE;
            } else if (mode === 'haunt') {
              if (it.blockId === ID.SAND) it.blockId = ID.RED_SAND;
              else if (it.blockId === ID.STONE) it.blockId = ID.BASALT;
              else if (it.blockId === ID.IRON_INGOT) it.blockId = ID.GOLD_INGOT;
            }
          }
        }
      }
    }

    // 3. Periodic scan for Overhead Chain Conveyors / Frogports / Auto-Trains
    this.scanTimer += dt;
    if (this.scanTimer >= 1.2) {
      this.scanTimer = 0;
      this.scanChainLogistics(world, kinetics, Math.floor(centerX), Math.floor(centerY));
    }

    for (let i = this.packages.length - 1; i >= 0; i--) {
      const p = this.packages[i];
      p.t += dt * 0.45;
      if (p.t >= 1) this.packages.splice(i, 1);
    }

    // 4. Step Automatic Create Trains along Train Tracks
    for (const tr of this.trains) {
      if (tr.waitTimer > 0) {
        tr.waitTimer -= dt;
        continue;
      }
      const nextX = tr.x + tr.dir * tr.speed * dt;
      const trackY = Math.floor(tr.y + 0.65);
      const aheadTrack = world.getBlockId(Math.floor(nextX + tr.dir * 0.5), trackY);
      if (aheadTrack === this.ids.TRAIN_TRACK || aheadTrack === this.ids.TRAIN_STATION) {
        tr.x = nextX;
        if (world.getBlockId(Math.floor(tr.x), trackY - 1) === this.ids.TRAIN_STATION && Math.random() < dt * 0.5) {
          tr.waitTimer = 2.0;
        }
      } else {
        tr.dir = tr.dir === 1 ? -1 : 1;
        tr.waitTimer = 1.2;
      }
    }
  }

  private scanChainLogistics(world: World, kinetics: KineticNetworkManager, cx: number, cy: number): void {
    const frogports: Array<{ x: number; y: number }> = [];
    for (let y = Math.max(2, cy - 18); y <= Math.min(188, cy + 18); y++) {
      for (let x = cx - 24; x <= cx + 24; x++) {
        const bId = world.getBlockId(x, y);
        if (bId === this.ids.FROGPORT || bId === this.ids.PACKAGER || bId === this.ids.REPACKAGER) {
          frogports.push({ x, y });
        } else if (bId === this.ids.TRAIN_BOGEY) {
          if (!this.trains.some((t) => Math.hypot(t.x - x, t.y - y) < 8)) {
            this.spawnTrainOnTrack(x, y);
          }
        }
      }
    }

    if (frogports.length >= 2 && this.packages.length < 8) {
      const a = frogports[0];
      const b = frogports[frogports.length - 1];
      this.packages.push({
        fromX: a.x + 0.5,
        fromY: a.y - 0.4,
        toX: b.x + 0.5,
        toY: b.y - 0.4,
        t: 0,
        blockId: this.ids.CARDBOARD_PACKAGE,
        count: 1,
      });
      kinetics.emitParticle(a.x + 0.5, a.y - 0.4, '#e0b143', 0, -1.2, 0.4, 3);
    }
  }

  public renderOverlay(
    ctx: CanvasRenderingContext2D,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
  ): void {
    for (const pkg of this.packages) {
      const x1 = worldToScreenX(pkg.fromX);
      const y1 = worldToScreenY(pkg.fromY);
      const x2 = worldToScreenX(pkg.toX);
      const y2 = worldToScreenY(pkg.toY);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      const px = x1 + (x2 - x1) * pkg.t;
      const py = y1 + (y2 - y1) * pkg.t;
      const sz = tilePx * 0.55;
      ctx.fillStyle = '#c49a64';
      ctx.fillRect(px - sz * 0.5, py - sz * 0.2, sz, sz);
      ctx.strokeStyle = '#734f26';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - sz * 0.5, py - sz * 0.2, sz, sz);
    }

    for (const tr of this.trains) {
      const sx = worldToScreenX(tr.x);
      const sy = worldToScreenY(tr.y);
      ctx.fillStyle = '#2c3340';
      ctx.fillRect(sx - tilePx * 1.1, sy - tilePx * 0.5, tilePx * 2.2, tilePx * 0.9);
      ctx.strokeStyle = '#e0b143';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - tilePx * 1.1, sy - tilePx * 0.5, tilePx * 2.2, tilePx * 0.9);
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(sx + tr.dir * tilePx * 1.0, sy - tilePx * 0.2, tilePx * 0.22, tilePx * 0.35);
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(sx - tilePx * 0.65, sy + tilePx * 0.45, tilePx * 0.22, 0, Math.PI * 2);
      ctx.arc(sx + tilePx * 0.65, sy + tilePx * 0.45, tilePx * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
