// ============================================================================
// src/mods/storage/rs.ts — 100% Exhaustive Refined Storage (RS)
// RS Controller & Creative Controller, Disk Drive (8 slots), 1k..64k + Creative
// Storage Disks, 64k..4096k Fluid Disks, External Storage, Disk Manipulator,
// Storage Monitor, RS Cable, Grid/Crafting/Fluid/Wireless/Portable Grids,
// Pattern Grid, Crafter (Fer/Iron/Gold/Diamond/Netherite), Crafter Manager,
// Crafting Monitor, Importer/Exporter/Interface/Constructor/Destructor/Detector,
// Relay, Security Manager, Network Receiver/Transmitter & All 8 RS Upgrades!
// ============================================================================

import { ID, registerModBlock } from '../../blocks/BlockRegistry';
import { CREATE_RECIPES } from '../../create/KineticNetwork';
import { AE2Ids } from './ae2';

export interface RSIds {
  // Core & Storage RS
  RS_CONTROLLER: number;
  RS_CREATIVE_CONTROLLER: number;
  RS_DISK_DRIVE: number;
  RS_DISK_1K: number;
  RS_DISK_4K: number;
  RS_DISK_16K: number;
  RS_DISK_64K: number;
  RS_DISK_CREATIVE: number;
  RS_FLUID_DISK_64K: number;
  RS_FLUID_DISK_256K: number;
  RS_FLUID_DISK_1024K: number;
  RS_FLUID_DISK_4096K: number;
  RS_EXTERNAL_STORAGE: number;
  RS_DISK_MANIPULATOR: number;
  RS_STORAGE_MONITOR: number;
  RS_CABLE: number;
  // Grids & Wireless
  RS_GRID: number;
  RS_CRAFTING_GRID: number;
  RS_FLUID_GRID: number;
  RS_WIRELESS_TRANSMITTER: number;
  RS_RANGE_UPGRADE: number;
  RS_WIRELESS_GRID: number;
  RS_WIRELESS_CRAFTING_GRID: number;
  RS_WIRELESS_FLUID_GRID: number;
  RS_PORTABLE_GRID: number;
  // Autocrafting Simple & Logistics RS
  RS_PATTERN_GRID: number;
  RS_PATTERN: number;
  RS_CRAFTER: number;
  CRAFTER_IRON: number;
  CRAFTER_GOLD: number;
  CRAFTER_DIAMOND: number;
  CRAFTER_NETHERITE: number;
  RS_CRAFTER_MANAGER: number;
  RS_CRAFTING_MONITOR: number;
  RS_IMPORTER: number;
  RS_EXPORTER: number;
  RS_INTERFACE: number;
  RS_CONSTRUCTOR: number;
  RS_DESTRUCTOR: number;
  RS_DETECTOR: number;
  RS_RELAY: number;
  RS_SECURITY_MANAGER: number;
  RS_NETWORK_RECEIVER: number;
  RS_NETWORK_TRANSMITTER: number;
  // RS Upgrade Cards (all 8 incl. Fortune I/II/III)
  RS_SPEED_UPGRADE: number;
  RS_STACK_UPGRADE: number;
  RS_REGULATOR_UPGRADE: number;
  RS_SILK_TOUCH_UPGRADE: number;
  RS_FORTUNE_1_UPGRADE: number;
  RS_FORTUNE_2_UPGRADE: number;
  RS_FORTUNE_3_UPGRADE: number;
  RS_CRAFTING_UPGRADE: number;
}

let cachedRSIds: RSIds | null = null;
let rsRegisteredCount = 0;

export function getRSRegisteredCount(): number {
  return rsRegisteredCount;
}

export function registerRSMod(ae2: AE2Ids): RSIds {
  if (cachedRSIds) return cachedRSIds;

  const r = (def: Parameters<typeof registerModBlock>[0]): number => {
    rsRegisteredCount++;
    return registerModBlock(def).id;
  };

  const ids: RSIds = {
    // 1. Core & Storage RS
    RS_CONTROLLER: r({ key: 'rs_controller', name: 'RS Controller', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.2, light: 12, color: '#1d2738', accent: '#49c6e6', pattern: 'reactor', storage: { role: 'controller', channels: 999, feDraw: 18 } }),
    RS_CREATIVE_CONTROLLER: r({ key: 'rs_creative_controller', name: 'RS Creative Controller', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.7, mass: 2.0, light: 14, color: '#3b2459', accent: '#49f0ff', pattern: 'reactor', storage: { role: 'controller', channels: 999, feDraw: 0 } }),
    RS_DISK_DRIVE: r({ key: 'rs_disk_drive', name: 'Disk Drive RS (8 Slots)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.9, light: 6, color: '#2b394d', accent: '#49c6e6', pattern: 'me_drive', storage: { role: 'drive', capacityBytes: 65536, feDraw: 10 } }),

    RS_DISK_1K: r({ key: 'rs_disk_1k', name: 'Storage Disk 1k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 2, color: '#59e08a', accent: '#1d3647', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 1024 } }),
    RS_DISK_4K: r({ key: 'rs_disk_4k', name: 'Storage Disk 4k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#49c6e6', accent: '#1d3647', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 4096 } }),
    RS_DISK_16K: r({ key: 'rs_disk_16k', name: 'Storage Disk 16k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#f2c144', accent: '#1d3647', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 16384 } }),
    RS_DISK_64K: r({ key: 'rs_disk_64k', name: 'Storage Disk 64k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#e65c9c', accent: '#1d3647', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 65536 } }),
    RS_DISK_CREATIVE: r({ key: 'rs_disk_creative', name: 'Storage Disk Créatif ∞ (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 10, color: '#9c4ce6', accent: '#49f0ff', pattern: 'me_drive', storage: { role: 'disk', capacityBytes: 99999999 } }),

    RS_FLUID_DISK_64K: r({ key: 'rs_fluid_disk_64k', name: 'Fluid Storage Disk 64k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 3, color: '#3da5f5', accent: '#59e08a', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 65536 } }),
    RS_FLUID_DISK_256K: r({ key: 'rs_fluid_disk_256k', name: 'Fluid Storage Disk 256k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 4, color: '#3da5f5', accent: '#49c6e6', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 262144 } }),
    RS_FLUID_DISK_1024K: r({ key: 'rs_fluid_disk_1024k', name: 'Fluid Storage Disk 1024k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 5, color: '#3da5f5', accent: '#f2c144', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 1048576 } }),
    RS_FLUID_DISK_4096K: r({ key: 'rs_fluid_disk_4096k', name: 'Fluid Storage Disk 4096k (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#3da5f5', accent: '#e65c9c', pattern: 'fluid_tank', storage: { role: 'disk', capacityBytes: 4194304 } }),

    RS_EXTERNAL_STORAGE: r({ key: 'rs_external_storage', name: 'External Storage (RS)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.8, mass: 0.5, light: 3, color: '#2b394d', accent: '#49c6e6', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }),
    RS_DISK_MANIPULATOR: r({ key: 'rs_disk_manipulator', name: 'Disk Manipulator (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.7, light: 5, color: '#2b394d', accent: '#f2c144', pattern: 'me_drive', storage: { role: 'drive', feDraw: 8 } }),
    RS_STORAGE_MONITOR: r({ key: 'rs_storage_monitor', name: 'Storage Monitor (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.1, mass: 1.0, light: 8, color: '#2b394d', accent: '#62e0ff', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 4 } }),
    RS_CABLE: r({ key: 'rs_cable', name: 'Câble RS (Sans Canaux)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 2, color: '#455469', accent: '#49c6e6', pattern: 'cable', storage: { role: 'cable', channels: 999 } }),

    // 2. Grids & Wireless RS
    RS_GRID: r({ key: 'rs_grid', name: 'Grid (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.2, light: 9, color: '#2b394d', accent: '#49c6e6', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 6 } }),
    RS_CRAFTING_GRID: r({ key: 'rs_crafting_grid', name: 'Crafting Grid 3×3 (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 10, color: '#2b394d', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }),
    RS_FLUID_GRID: r({ key: 'rs_fluid_grid', name: 'Fluid Grid (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.2, light: 9, color: '#2b394d', accent: '#3da5f5', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 6 } }),
    RS_WIRELESS_TRANSMITTER: r({ key: 'rs_wireless_transmitter', name: 'Wireless Transmitter (RS)', category: 'storage', shape: 'full', solid: true, transparent: true, hardness: 1.1, mass: 1.0, light: 10, color: '#2b394d', accent: '#49f0ff', pattern: 'lantern', storage: { role: 'wireless', wirelessRange: 140, feDraw: 14 } }),
    RS_RANGE_UPGRADE: r({ key: 'rs_range_upgrade', name: 'Range Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 4, color: '#49c6e6', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }),
    RS_WIRELESS_GRID: r({ key: 'rs_wireless_grid', name: 'Wireless Grid (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#49c6e6', accent: '#59e08a', pattern: 'me_terminal', storage: { role: 'wireless', wirelessRange: 140 } }),
    RS_WIRELESS_CRAFTING_GRID: r({ key: 'rs_wireless_crafting_grid', name: 'Wireless Crafting Grid (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 7, color: '#49c6e6', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'wireless', wirelessRange: 140 } }),
    RS_WIRELESS_FLUID_GRID: r({ key: 'rs_wireless_fluid_grid', name: 'Wireless Fluid Grid (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#3da5f5', accent: '#ffffff', pattern: 'me_terminal', storage: { role: 'wireless', wirelessRange: 140 } }),
    RS_PORTABLE_GRID: r({ key: 'rs_portable_grid', name: 'Portable Grid (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.2, mass: 0.2, light: 6, color: '#2b394d', accent: '#49f0ff', pattern: 'gear_item', storage: { role: 'wireless', wirelessRange: 140 } }),

    // 3. Autocrafting Simple & Logistics RS
    RS_PATTERN_GRID: r({ key: 'rs_pattern_grid', name: 'Pattern Grid (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.2, mass: 1.3, light: 9, color: '#2b394d', accent: '#6be6a8', pattern: 'me_terminal', storage: { role: 'terminal', feDraw: 8 } }),
    RS_PATTERN: r({ key: 'rs_pattern', name: 'Pattern (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 0, color: '#d8e4f0', accent: '#49c6e6', pattern: 'sheet', storage: { role: 'material' } }),
    RS_CRAFTER: r({ key: 'rs_crafter', name: 'Crafter Standard (Fer)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 4, color: '#788494', accent: '#49c6e6', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 1, feDraw: 8 } }),
    CRAFTER_IRON: r({ key: 'crafter_iron', name: 'Iron Crafter (×2)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.6, light: 4, color: '#9ba3ad', accent: '#49c6e6', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 2, feDraw: 12 } }),
    CRAFTER_GOLD: r({ key: 'crafter_gold', name: 'Gold Crafter (×4)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.4, mass: 1.8, light: 5, color: '#f0c44d', accent: '#49c6e6', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 4, feDraw: 16 } }),
    CRAFTER_DIAMOND: r({ key: 'crafter_diamond', name: 'Diamond Crafter (×8)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.6, mass: 2.0, light: 7, color: '#52e0e6', accent: '#ffffff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 8, feDraw: 25 } }),
    CRAFTER_NETHERITE: r({ key: 'crafter_netherite', name: 'Netherite Crafter (×16)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 2.0, mass: 2.4, light: 9, color: '#453c47', accent: '#49f0ff', pattern: 'workbench', storage: { role: 'crafter', craftSpeed: 16, feDraw: 40 } }),
    RS_CRAFTER_MANAGER: r({ key: 'rs_crafter_manager', name: 'Crafter Manager (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.4, light: 9, color: '#2b394d', accent: '#f2c144', pattern: 'me_terminal', storage: { role: 'crafter', feDraw: 8 } }),
    RS_CRAFTING_MONITOR: r({ key: 'rs_crafting_monitor', name: 'Crafting Monitor (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.4, light: 9, color: '#2b394d', accent: '#59e08a', pattern: 'me_terminal', storage: { role: 'cpu', feDraw: 8 } }),

    RS_IMPORTER: r({ key: 'rs_importer', name: 'Importer (RS)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#49c6e6', accent: '#4ce067', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }),
    RS_EXPORTER: r({ key: 'rs_exporter', name: 'Exporter (RS)', category: 'storage', shape: 'full', solid: false, transparent: true, hardness: 0.7, mass: 0.4, light: 3, color: '#49c6e6', accent: '#f28b38', pattern: 'funnel', storage: { role: 'bus', feDraw: 4 } }),
    RS_INTERFACE: r({ key: 'rs_interface', name: 'Interface (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.3, mass: 1.5, light: 7, color: '#2b394d', accent: '#49c6e6', pattern: 'energy_cube', storage: { role: 'bus', feDraw: 6 } }),
    RS_CONSTRUCTOR: r({ key: 'rs_constructor', name: 'Constructor (Pose Blocs RS)', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#4ce067', accent: '#49c6e6', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }),
    RS_DESTRUCTOR: r({ key: 'rs_destructor', name: 'Destructor (Mine Blocs RS)', category: 'storage', shape: 'hslab', solid: true, transparent: true, hardness: 0.9, mass: 0.6, light: 6, color: '#e65353', accent: '#49c6e6', pattern: 'me_terminal', storage: { role: 'bus', feDraw: 6 } }),
    RS_DETECTOR: r({ key: 'rs_detector', name: 'Detector Redstone (RS)', category: 'storage', shape: 'plant', solid: false, transparent: true, hardness: 0.4, mass: 0.2, light: 8, color: '#2b394d', accent: '#ff3838', pattern: 'torch', storage: { role: 'bus', feDraw: 2 } }),
    RS_RELAY: r({ key: 'rs_relay', name: 'Relay (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.0, mass: 1.0, light: 5, color: '#2b394d', accent: '#ffe16b', pattern: 'casing', storage: { role: 'cable', channels: 999, feDraw: 2 } }),
    RS_SECURITY_MANAGER: r({ key: 'rs_security_manager', name: 'Security Manager (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 6, color: '#2b394d', accent: '#ff7066', pattern: 'reactor', storage: { role: 'controller', feDraw: 6 } }),
    RS_NETWORK_RECEIVER: r({ key: 'rs_network_receiver', name: 'Network Receiver (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 9, color: '#2b394d', accent: '#59e08a', pattern: 'spatial', storage: { role: 'wireless', wirelessRange: 999999, feDraw: 12 } }),
    RS_NETWORK_TRANSMITTER: r({ key: 'rs_network_transmitter', name: 'Network Transmitter (RS)', category: 'storage', shape: 'full', solid: true, transparent: false, hardness: 1.5, mass: 1.8, light: 9, color: '#2b394d', accent: '#49f0ff', pattern: 'spatial', storage: { role: 'wireless', wirelessRange: 999999, feDraw: 16 } }),

    // 4. RS Upgrade Cards (all 8)
    RS_SPEED_UPGRADE: r({ key: 'rs_speed_upgrade', name: 'Speed Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#f5cf47', accent: '#49c6e6', pattern: 'sheet', storage: { role: 'material' } }),
    RS_STACK_UPGRADE: r({ key: 'rs_stack_upgrade', name: 'Stack Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#59e08a', accent: '#49c6e6', pattern: 'sheet', storage: { role: 'material' } }),
    RS_REGULATOR_UPGRADE: r({ key: 'rs_regulator_upgrade', name: 'Regulator Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#62c4ff', accent: '#ffffff', pattern: 'sheet', storage: { role: 'material' } }),
    RS_SILK_TOUCH_UPGRADE: r({ key: 'rs_silk_touch_upgrade', name: 'Silk Touch Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 3, color: '#e8d4ff', accent: '#49c6e6', pattern: 'sheet', storage: { role: 'material' } }),
    RS_FORTUNE_1_UPGRADE: r({ key: 'rs_fortune_1_upgrade', name: 'Fortune I Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 3, color: '#52e0ff', accent: '#f5cf47', pattern: 'sheet', storage: { role: 'material' } }),
    RS_FORTUNE_2_UPGRADE: r({ key: 'rs_fortune_2_upgrade', name: 'Fortune II Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 4, color: '#49b8ff', accent: '#ff9638', pattern: 'sheet', storage: { role: 'material' } }),
    RS_FORTUNE_3_UPGRADE: r({ key: 'rs_fortune_3_upgrade', name: 'Fortune III Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 5, color: '#6b75ff', accent: '#ff66c4', pattern: 'sheet', storage: { role: 'material' } }),
    RS_CRAFTING_UPGRADE: r({ key: 'rs_crafting_upgrade', name: 'Crafting Upgrade (RS)', category: 'storage', shape: 'item', solid: false, transparent: true, hardness: 0.1, mass: 0.1, light: 2, color: '#49c6e6', accent: '#f2c144', pattern: 'sheet', storage: { role: 'material' } }),
  };

  CREATE_RECIPES.push(
    { id: 'rs_controller_craft', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ae2.SILICON, count: 4 }, { blockId: ID.QUARTZ_ORE, count: 2 }], output: { blockId: ids.RS_CONTROLLER, count: 1 } },
    { id: 'rs_drive_craft', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ID.IRON_INGOT, count: 4 }, { blockId: ID.CHEST, count: 2 }, { blockId: ae2.SILICON, count: 2 }], output: { blockId: ids.RS_DISK_DRIVE, count: 1 } },
    { id: 'rs_disk_64k_craft', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ae2.SILICON, count: 4 }, { blockId: ID.DIAMOND_ORE, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 2 }], output: { blockId: ids.RS_DISK_64K, count: 1 } },
    { id: 'rs_fluid_4096k_craft', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ids.RS_FLUID_DISK_1024K, count: 2 }, { blockId: ID.DIAMOND_ORE, count: 2 }], output: { blockId: ids.RS_FLUID_DISK_4096K, count: 1 } },
    { id: 'rs_cgrid_craft', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ids.RS_GRID, count: 1 }, { blockId: ID.CRAFTING_TABLE, count: 1 }, { blockId: ae2.SILICON, count: 2 }], output: { blockId: ids.RS_CRAFTING_GRID, count: 1 } },
    { id: 'rs_wgrid_craft', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ids.RS_CRAFTING_GRID, count: 1 }, { blockId: ids.RS_WIRELESS_TRANSMITTER, count: 1 }], output: { blockId: ids.RS_WIRELESS_CRAFTING_GRID, count: 1 } },
    { id: 'rs_crafter_iron', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ids.RS_CRAFTER, count: 1 }, { blockId: ID.IRON_INGOT, count: 4 }], output: { blockId: ids.CRAFTER_IRON, count: 1 } },
    { id: 'rs_crafter_gold', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ids.CRAFTER_IRON, count: 1 }, { blockId: ID.GOLD_INGOT, count: 4 }], output: { blockId: ids.CRAFTER_GOLD, count: 1 } },
    { id: 'rs_crafter_diamond', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ids.CRAFTER_GOLD, count: 1 }, { blockId: ID.DIAMOND_ORE, count: 4 }], output: { blockId: ids.CRAFTER_DIAMOND, count: 1 } },
    { id: 'rs_crafter_netherite', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ids.CRAFTER_DIAMOND, count: 1 }, { blockId: ID.OBSIDIAN, count: 4 }], output: { blockId: ids.CRAFTER_NETHERITE, count: 1 } },
    { id: 'rs_cable_craft', station: 'hand', stationLabel: 'Refined Storage', inputs: [{ blockId: ID.IRON_INGOT, count: 2 }, { blockId: ID.REDSTONE_ORE, count: 1 }], output: { blockId: ids.RS_CABLE, count: 12 } },
  );

  cachedRSIds = ids;
  return ids;
}
