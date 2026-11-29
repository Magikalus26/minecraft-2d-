// ============================================================================
// src/ui/UniverseTaxonomy.ts — 6 Universes & Sub-Categories Taxonomy Engine
// Maps all 716+ blocks & 131+ recipes into Vanilla, Create, Aeronautics,
// Mekanism, Applied Energistics 2 (AE2) & Refined Storage (RS).
// ============================================================================

import { BlockDef } from '../blocks/BlockRegistry';
import { CreateRecipe } from '../create/KineticNetwork';

export type UniverseId = 'vanilla' | 'create' | 'aeronautics' | 'mekanism' | 'ae2' | 'rs';

export interface SubCategoryDef {
  id: string;
  label: string;
}

export interface UniverseDef {
  id: UniverseId;
  label: string;
  shortLabel: string;
  accent: string;
  subCategories: SubCategoryDef[];
}

export const UNIVERSES: UniverseDef[] = [
  {
    id: 'vanilla',
    label: 'Minecraft Base',
    shortLabel: 'Vanilla',
    accent: '#6cc458',
    subCategories: [
      { id: 'all', label: 'Tout' },
      { id: 'nature_ores', label: 'Nature & Minerais' },
      { id: 'full_bricks', label: 'Blocs Pleins & Briques' },
      { id: 'hslabs', label: 'Dalles Horizontales' },
      { id: 'vslabs', label: 'Dalles Verticales' },
      { id: 'stairs', label: 'Escaliers' },
      { id: 'decor_light', label: 'Décoration & Éclairage' },
      { id: 'fluids_tools', label: 'Fluides & Outils' },
    ],
  },
  {
    id: 'create',
    label: 'Create (Mécanique)',
    shortLabel: 'Create',
    accent: '#e0a943',
    subCategories: [
      { id: 'all', label: 'Tout' },
      { id: 'kinetic_gen', label: 'Énergie Cinétique' },
      { id: 'transmission', label: 'Engrenages & Transmission' },
      { id: 'processing', label: 'Machines de Traitement' },
      { id: 'harvest_contraption', label: 'Récolte & Contraptions' },
      { id: 'logistics_packages', label: 'Logistique & Colis' },
      { id: 'fluids_trains', label: 'Fluides & Trains' },
      { id: 'create_tools', label: 'Outils Create' },
    ],
  },
  {
    id: 'aeronautics',
    label: 'Create: Aeronautics',
    shortLabel: 'Aeronautics',
    accent: '#5bc0eb',
    subCategories: [
      { id: 'all', label: 'Tout' },
      { id: 'assembly_physics', label: 'Assemblage & Physique' },
      { id: 'cockpit', label: 'Poste de Pilotage' },
      { id: 'balloons_levitite', label: 'Ballons & Lévitation' },
      { id: 'wings_props', label: 'Ailes & Hélices' },
      { id: 'offroad_tbm', label: 'Terrestre & Tunneliers' },
      { id: 'aero_tools', label: 'Outils Vol' },
    ],
  },
  {
    id: 'mekanism',
    label: 'Mekanism',
    shortLabel: 'Mekanism',
    accent: '#4ce067',
    subCategories: [
      { id: 'all', label: 'Tout' },
      { id: 'fe_gen_storage', label: 'Générateurs & Stockage FE' },
      { id: 'ore_factories', label: 'Traitement ×2–×5 & Usines' },
      { id: 'chemistry_gas', label: 'Chimie & Gaz' },
      { id: 'nuclear_antimatter', label: 'Nucléaire & Antimatière' },
      { id: 'logistics_mining', label: 'Logistique & Minage' },
      { id: 'meka_gear', label: 'Équipement Meka' },
    ],
  },
  {
    id: 'ae2',
    label: 'Applied Energistics 2',
    shortLabel: 'AE2',
    accent: '#8a72e6',
    subCategories: [
      { id: 'all', label: 'Tout' },
      { id: 'ae_core_cables', label: 'Cœur & Câbles ME' },
      { id: 'ae_storage_cells', label: 'Stockage & Disques' },
      { id: 'ae_terminals_wireless', label: 'Terminaux & Sans-Fil' },
      { id: 'ae_autocraft_cpu', label: 'Autocrafting CPU' },
      { id: 'ae_buses_auto', label: 'Bus & Automatisation' },
      { id: 'ae_crystals_spatial', label: 'Cristaux & Spatial' },
    ],
  },
  {
    id: 'rs',
    label: 'Refined Storage',
    shortLabel: 'RS',
    accent: '#49c6e6',
    subCategories: [
      { id: 'all', label: 'Tout' },
      { id: 'rs_core_storage', label: 'Cœur & Stockage RS' },
      { id: 'rs_grids_wireless', label: 'Grids & Sans-Fil' },
      { id: 'rs_autocraft', label: 'Autocrafting Simple' },
      { id: 'rs_logistics', label: 'Logistique RS' },
    ],
  },
];

export function isRefinedStorageKey(k: string): boolean {
  return k.startsWith('rs_') || k.startsWith('crafter_');
}

export function getPrimaryUniverse(b: BlockDef): UniverseDef {
  const k = b.key;
  if (b.category === 'aeronautics' || k.startsWith('airship_') || k === 'brass_balloon' || k === 'kinetic_propeller' || k === 'steam_thruster') {
    return UNIVERSES[2]; // Aeronautics
  }
  if (b.category === 'mekanism' || k === 'tin_ore' || k === 'osmium_ore' || k === 'uranium_ore' || k === 'fluorite_ore' || k === 'lead_ore') {
    return UNIVERSES[3]; // Mekanism
  }
  if (b.category === 'storage' || k === 'skystone' || k === 'certus_quartz_ore' || k === 'charged_certus_ore') {
    if (isRefinedStorageKey(k)) {
      return UNIVERSES[5]; // Refined Storage
    }
    return UNIVERSES[4]; // Applied Energistics 2
  }
  if (
    b.category === 'create' ||
    k === 'andesite_alloy' ||
    k.endsWith('_sheet') ||
    k.startsWith('crushed_') ||
    k === 'electron_tube' ||
    k === 'precision_mechanism'
  ) {
    return UNIVERSES[1]; // Create
  }
  return UNIVERSES[0]; // Vanilla
}

export function blockMatchesUniverse(b: BlockDef, universe: UniverseId, subCat: string): boolean {
  const k = b.key;

  if (universe === 'vanilla') {
    if (getPrimaryUniverse(b).id !== 'vanilla') return false;
    if (subCat === 'all') return true;
    if (subCat === 'nature_ores') return b.category === 'natural';
    if (subCat === 'hslabs') return b.shape === 'hslab';
    if (subCat === 'vslabs') return b.shape === 'vslab';
    if (subCat === 'stairs') return b.shape === 'stairs';
    if (subCat === 'full_bricks') return b.category === 'architectural' && b.shape === 'full' && b.pattern !== 'glass';
    if (subCat === 'decor_light') {
      return (
        b.pattern === 'glass' ||
        b.light > 0 ||
        k === 'chest' ||
        k === 'barrel' ||
        k === 'furnace' ||
        k === 'blast_furnace' ||
        k === 'crafting_table' ||
        k === 'bookshelf' ||
        k === 'bed' ||
        k === 'sign' ||
        k === 'wooden_door' ||
        k === 'brass_door'
      );
    }
    if (subCat === 'fluids_tools') {
      return b.shape === 'fluid' || b.shape === 'item' || b.category === 'functional';
    }
    return true;
  }

  if (universe === 'create') {
    if (getPrimaryUniverse(b).id !== 'create') return false;
    if (subCat === 'all') return true;
    if (subCat === 'kinetic_gen') {
      return b.kinetic?.role === 'generator' || k === 'windmill_sail' || k === 'sail_frame' || k === 'blaze_burner' || k === 'blaze_cake';
    }
    if (subCat === 'transmission') {
      return b.kinetic?.role === 'transmission' || k === 'encased_shaft' || k === 'gantry_shaft';
    }
    if (subCat === 'processing') {
      return (
        k.includes('press') ||
        k.includes('mixer') ||
        k.includes('basin') ||
        k === 'depot' ||
        k === 'weighted_ejector' ||
        k === 'millstone' ||
        k === 'crushing_wheel' ||
        k === 'encased_fan' ||
        k.includes('crafter') ||
        k === 'mechanical_assembler' ||
        (b.shape === 'item' && (k.endsWith('_sheet') || k.startsWith('crushed_') || k === 'andesite_alloy' || k === 'precision_mechanism' || k === 'electron_tube'))
      );
    }
    if (subCat === 'harvest_contraption') {
      return (
        k === 'mechanical_drill' ||
        k === 'mechanical_saw' ||
        k === 'mechanical_harvester' ||
        k === 'mechanical_plough' ||
        k === 'deployer' ||
        k === 'mechanical_roller' ||
        k.includes('piston') ||
        k.includes('pulley') ||
        k.includes('gantry') ||
        k.includes('bearing') ||
        k.includes('chassis') ||
        k === 'block_sticker' ||
        k === 'redstone_contact'
      );
    }
    if (subCat === 'logistics_packages') {
      return (
        k === 'mechanical_arm' ||
        k.includes('funnel') ||
        k.includes('tunnel') ||
        k.includes('chute') ||
        k === 'item_vault' ||
        k.includes('packager') ||
        k === 'chain_conveyor' ||
        k === 'frogport' ||
        k === 'factory_gauge' ||
        k.includes('stock_') ||
        k.includes('display_') ||
        k === 'mailbox' ||
        k === 'postbox' ||
        k === 'cardboard_package' ||
        k === 'redstone_link'
      );
    }
    if (subCat === 'fluids_trains') {
      return (
        k.includes('fluid') ||
        k.includes('pump') ||
        k === 'spout' ||
        k === 'item_drain' ||
        k === 'hose_pulley' ||
        k.includes('train') ||
        k === 'steam_whistle' ||
        k === 'create_seat' ||
        k === 'nixie_tube' ||
        k === 'create_placard' ||
        k === 'storage_interface'
      );
    }
    if (subCat === 'create_tools') {
      return (
        k === 'extendo_grip' ||
        k === 'backtank' ||
        k === 'honey_glue' ||
        k === 'wand_of_symmetry' ||
        k.includes('diving_') ||
        k.includes('schematic') ||
        k === 'create_toolbox' ||
        k.includes('casing') ||
        k.includes('window') ||
        k === 'sliding_door' ||
        k === 'incandescent_lamp'
      );
    }
    return true;
  }

  if (universe === 'aeronautics') {
    if (getPrimaryUniverse(b).id !== 'aeronautics') return false;
    if (subCat === 'all') return true;
    if (subCat === 'assembly_physics') {
      return k === 'physics_assembler' || k === 'gimbal_sensor' || k === 'gyro_sensor' || k === 'portable_engine' || k === 'torsion_spring' || k === 'swivel_bearing';
    }
    if (subCat === 'cockpit') {
      return k === 'airship_helm' || k === 'steering_wheel' || k === 'throttle_lever' || k === 'pilot_seat' || k === 'grab_handles' || k === 'aero_compass_altimeter' || k === 'airship_ballast';
    }
    if (subCat === 'balloons_levitite') {
      return k.includes('balloon') || k === 'hot_air_burner' || k === 'steam_vent' || k === 'levitite_block' || k === 'steam_thruster';
    }
    if (subCat === 'wings_props') {
      return k === 'aerofoil_wing' || k.includes('propeller') || k === 'gyro_bearing';
    }
    if (subCat === 'offroad_tbm') {
      return k === 'wheel_mount' || k === 'offroad_tire' || k === 'borehead_bearing' || k === 'rock_cutter_wheel';
    }
    if (subCat === 'aero_tools') {
      return k === 'aviator_goggles' || k === 'contraption_blueprint' || k === 'honey_glue';
    }
    return true;
  }

  if (universe === 'mekanism') {
    if (getPrimaryUniverse(b).id !== 'mekanism') return false;
    if (subCat === 'all') return true;
    if (subCat === 'fe_gen_storage') {
      return b.mekanism?.role === 'generator' || b.mekanism?.role === 'storage' || k === 'chargepad';
    }
    if (subCat === 'ore_factories') {
      return (
        k === 'metallurgic_infuser' ||
        k === 'enrichment_chamber' ||
        k === 'mek_crusher' ||
        k === 'energized_smelter' ||
        k === 'osmium_compressor' ||
        k === 'purification_chamber' ||
        k === 'chemical_injection_chamber' ||
        k === 'chemical_dissolution_chamber' ||
        k === 'chemical_washer' ||
        k === 'chemical_crystallizer' ||
        k === 'formulaic_assemblicator' ||
        k.endsWith('_factory') ||
        k.endsWith('_tier_installer') ||
        b.category === 'natural' ||
        k.endsWith('_ingot') ||
        k.endsWith('_dust') ||
        k.endsWith('_alloy') ||
        k.endsWith('_circuit')
      );
    }
    if (subCat === 'chemistry_gas') {
      return (
        k === 'electrolytic_separator' ||
        k === 'pressurized_reaction_chamber' ||
        k === 'chemical_infuser' ||
        k === 'chemical_oxidizer' ||
        k === 'rotary_condensentrator' ||
        k.includes('_tank') ||
        k.startsWith('hdpe_') ||
        k === 'bio_fuel' ||
        k.includes('fluorite') ||
        k.endsWith('_fluid')
      );
    }
    if (subCat === 'nuclear_antimatter') {
      return (
        k.startsWith('thermal_evaporation') ||
        k.startsWith('boiler_') ||
        k === 'thermoelectric_boiler' ||
        k.startsWith('turbine_') ||
        k === 'industrial_turbine' ||
        k === 'saturating_condenser' ||
        k.startsWith('fission_') ||
        k === 'control_rod_assembly' ||
        k.startsWith('fusion_') ||
        k === 'laser_focus_matrix' ||
        k.startsWith('sps_') ||
        k === 'supercharged_coil' ||
        k === 'isotopic_centrifuge' ||
        k === 'solar_neutron_activator' ||
        k === 'antiprotonic_nucleosynthesizer' ||
        k === 'radioactive_waste_barrel' ||
        k === 'fissile_fuel' ||
        k === 'nuclear_waste' ||
        k.includes('plutonium') ||
        k.includes('polonium') ||
        k.includes('antimatter')
      );
    }
    if (subCat === 'logistics_mining') {
      return (
        k.includes('cable') ||
        k.includes('pipe') ||
        k.includes('tube') ||
        k.includes('transporter') ||
        k === 'logistical_sorter' ||
        k === 'digital_miner' ||
        k.includes('laser') ||
        k.includes('teleporter') ||
        k.startsWith('qio_') ||
        k === 'cardboard_box'
      );
    }
    if (subCat === 'meka_gear') {
      return (
        k.includes('jetpack') ||
        k === 'atomic_disassembler' ||
        k === 'meka_tool' ||
        k.includes('mekasuit') ||
        k === 'modification_station' ||
        k.startsWith('module_') ||
        k === 'configurator' ||
        k === 'geiger_counter' ||
        k === 'dosimeter' ||
        k === 'hazmat_suit' ||
        k.startsWith('upgrade_')
      );
    }
    return true;
  }

  if (universe === 'ae2') {
    if (getPrimaryUniverse(b).id !== 'ae2') return false;
    if (subCat === 'all') return true;
    if (subCat === 'ae_core_cables') {
      return (
        k === 'me_controller' ||
        k === 'energy_acceptor' ||
        k === 'energy_cell' ||
        k === 'dense_energy_cell' ||
        k === 'vibration_chamber' ||
        k.includes('cable') ||
        k === 'me_p2p_tunnel' ||
        k.includes('toggle_bus')
      );
    }
    if (subCat === 'ae_storage_cells') {
      return (
        k === 'me_drive' ||
        k === 'me_chest' ||
        k.startsWith('cell_') ||
        k.startsWith('portable_cell_') ||
        k === 'creative_storage_cell' ||
        k === 'storage_bus'
      );
    }
    if (subCat === 'ae_terminals_wireless') {
      return (
        k === 'me_grid' ||
        k === 'me_crafting_grid' ||
        k === 'me_fluid_grid' ||
        k === 'me_pattern_access_terminal' ||
        k.includes('wireless') ||
        k.includes('quantum')
      );
    }
    if (subCat === 'ae_autocraft_cpu') {
      return (
        k === 'me_pattern_grid' ||
        k === 'blank_pattern' ||
        k.startsWith('me_pattern_provider') ||
        k === 'molecular_assembler' ||
        k.startsWith('crafting_') ||
        k === 'network_tool'
      );
    }
    if (subCat === 'ae_buses_auto') {
      return (
        k === 'import_bus' ||
        k === 'export_bus' ||
        k === 'me_interface' ||
        k === 'formation_plane' ||
        k === 'annihilation_plane' ||
        k === 'me_level_emitter' ||
        k === 'me_storage_monitor' ||
        k === 'me_conversion_monitor' ||
        k.startsWith('card_')
      );
    }
    if (subCat === 'ae_crystals_spatial') {
      return (
        k.includes('skystone') ||
        k === 'meteorite_chest' ||
        k.includes('certus') ||
        k.includes('fluix') ||
        k === 'silicon' ||
        k.includes('core') ||
        k.startsWith('press_') ||
        k.endsWith('_processor') ||
        k === 'me_inscriber' ||
        k === 'me_charger' ||
        k.includes('crystal_growth') ||
        k.startsWith('spatial_') ||
        k.includes('matter_') ||
        k === 'singularity' ||
        k === 'color_applicator' ||
        k === 'meteorite_compass'
      );
    }
    return true;
  }

  if (universe === 'rs') {
    if (getPrimaryUniverse(b).id !== 'rs') return false;
    if (subCat === 'all') return true;
    if (subCat === 'rs_core_storage') {
      return (
        k === 'rs_controller' ||
        k === 'rs_creative_controller' ||
        k === 'rs_disk_drive' ||
        k.startsWith('rs_disk_') ||
        k.startsWith('rs_fluid_disk_') ||
        k === 'rs_external_storage' ||
        k === 'rs_storage_monitor' ||
        k === 'rs_cable'
      );
    }
    if (subCat === 'rs_grids_wireless') {
      return (
        k === 'rs_grid' ||
        k === 'rs_crafting_grid' ||
        k === 'rs_fluid_grid' ||
        k === 'rs_wireless_transmitter' ||
        k === 'rs_range_upgrade' ||
        k.startsWith('rs_wireless_') ||
        k === 'rs_portable_grid'
      );
    }
    if (subCat === 'rs_autocraft') {
      return (
        k === 'rs_pattern_grid' ||
        k === 'rs_pattern' ||
        k === 'rs_crafter' ||
        k.startsWith('crafter_') ||
        k === 'rs_crafter_manager' ||
        k === 'rs_crafting_monitor'
      );
    }
    if (subCat === 'rs_logistics') {
      return (
        k === 'rs_importer' ||
        k === 'rs_exporter' ||
        k === 'rs_interface' ||
        k === 'rs_constructor' ||
        k === 'rs_destructor' ||
        k === 'rs_detector' ||
        k === 'rs_relay' ||
        k === 'rs_security_manager' ||
        k.startsWith('rs_network_') ||
        k.endsWith('_upgrade')
      );
    }
    return true;
  }

  return false;
}

export function recipeMatchesUniverse(_r: CreateRecipe, outBlock: BlockDef, universe: UniverseId, subCat: string): boolean {
  return blockMatchesUniverse(outBlock, universe, subCat);
}
