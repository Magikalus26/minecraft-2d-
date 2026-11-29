// ============================================================================
// KineticNetwork.ts — Real-Time Create Mod Kinetic Graph, RPM/SU, Belts & Machines
// ============================================================================

import { ID, blockId, getBlock } from '../blocks/BlockRegistry';
import { World } from '../world/WorldGenerator';

export interface KineticNode {
  x: number;
  y: number;
  blockId: number;
  networkId: number;
  rpm: number;             // Signed RPM (+ clockwise, - counter-clockwise)
  effectiveRpm: number;    // 0 when overstressed
  suProvided: number;
  suConsumed: number;
  networkCapacity: number;
  networkUsed: number;
  overstressed: boolean;
  angle: number;           // Accumulated visual angle in radians
  workProgress: number;    // 0..1 for Press / Mixer / Drill / Saw animations
  statusNote: string;
}

export interface BeltItem {
  id: number;
  x: number;               // World float X
  y: number;               // World float Y
  blockId: number;
  count: number;
  vx: number;
  vy: number;
}

export interface ParticleEvent {
  x: number;
  y: number;
  color: string;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

export interface CreateRecipe {
  id: string;
  station: 'hand' | 'press' | 'mixer' | 'mill' | 'airship';
  stationLabel: string;
  heated?: boolean;
  inputs: Array<{ blockId: number; count: number }>;
  output: { blockId: number; count: number };
}

export const CREATE_RECIPES: CreateRecipe[] = [
  // Basic & Create Core Components
  { id: 'planks_oak', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_LOG, count: 1 }], output: { blockId: ID.OAK_PLANKS, count: 4 } },
  { id: 'oak_hslab', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_PLANKS, count: 2 }], output: { blockId: ID.OAK_PLANKS_HSLAB, count: 4 } },
  { id: 'oak_vslab', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_PLANKS, count: 2 }], output: { blockId: ID.OAK_PLANKS_VSLAB, count: 4 } },
  { id: 'oak_stairs', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_PLANKS, count: 3 }], output: { blockId: ID.OAK_PLANKS_STAIRS, count: 4 } },
  { id: 'andesite_alloy_hand', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE, count: 2 }, { blockId: ID.IRON_INGOT, count: 1 }], output: { blockId: ID.ANDESITE_ALLOY, count: 2 } },
  { id: 'shaft', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_ALLOY, count: 2 }], output: { blockId: ID.SHAFT, count: 8 } },
  { id: 'cogwheel', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.SHAFT, count: 1 }, { blockId: ID.OAK_PLANKS, count: 1 }], output: { blockId: ID.COGWHEEL, count: 2 } },
  { id: 'large_cogwheel', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.COGWHEEL, count: 1 }, { blockId: ID.OAK_PLANKS, count: 2 }], output: { blockId: ID.LARGE_COGWHEEL, count: 1 } },
  { id: 'andesite_casing', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_LOG, count: 1 }, { blockId: ID.ANDESITE_ALLOY, count: 1 }], output: { blockId: ID.ANDESITE_CASING, count: 2 } },
  { id: 'brass_casing', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_LOG, count: 1 }, { blockId: ID.BRASS_INGOT, count: 1 }], output: { blockId: ID.BRASS_CASING, count: 2 } },
  { id: 'copper_casing', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_LOG, count: 1 }, { blockId: ID.COPPER_INGOT, count: 1 }], output: { blockId: ID.COPPER_CASING, count: 2 } },
  { id: 'gearbox', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.COGWHEEL, count: 4 }], output: { blockId: ID.GEARBOX, count: 1 } },
  { id: 'clutch', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.SHAFT, count: 1 }], output: { blockId: ID.CLUTCH, count: 1 } },
  { id: 'gearshift', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.COGWHEEL, count: 1 }], output: { blockId: ID.GEARSHIFT, count: 1 } },
  { id: 'water_wheel', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_PLANKS, count: 6 }, { blockId: ID.SHAFT, count: 1 }], output: { blockId: ID.WATER_WHEEL, count: 1 } },
  { id: 'windmill_bearing', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_PLANKS_HSLAB, count: 1 }, { blockId: ID.STONE, count: 2 }, { blockId: ID.SHAFT, count: 1 }], output: { blockId: ID.WINDMILL_BEARING, count: 1 } },
  { id: 'windmill_sail', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.OAK_PLANKS, count: 2 }, { blockId: ID.ANDESITE_ALLOY, count: 1 }], output: { blockId: ID.WINDMILL_SAIL, count: 4 } },
  { id: 'fluid_tank', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.COPPER_SHEET, count: 2 }, { blockId: blockId('glass'), count: 1 }], output: { blockId: ID.FLUID_TANK, count: 2 } },
  { id: 'steam_engine', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.COPPER_CASING, count: 1 }, { blockId: ID.BRASS_SHEET, count: 2 }, { blockId: ID.SHAFT, count: 1 }], output: { blockId: ID.STEAM_ENGINE, count: 1 } },
  { id: 'mechanical_belt', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_ALLOY, count: 1 }, { blockId: ID.COAL_ORE, count: 1 }], output: { blockId: ID.MECHANICAL_BELT, count: 4 } },
  { id: 'mechanical_press', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.SHAFT, count: 1 }, { blockId: ID.IRON_INGOT, count: 2 }], output: { blockId: ID.MECHANICAL_PRESS, count: 1 } },
  { id: 'mechanical_mixer', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.COGWHEEL, count: 1 }, { blockId: ID.IRON_SHEET, count: 2 }], output: { blockId: ID.MECHANICAL_MIXER, count: 1 } },
  { id: 'basin', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_ALLOY, count: 4 }], output: { blockId: ID.BASIN, count: 1 } },
  { id: 'depot', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.ANDESITE_ALLOY, count: 1 }], output: { blockId: ID.DEPOT, count: 1 } },
  { id: 'millstone', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.COGWHEEL, count: 1 }, { blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.STONE, count: 2 }], output: { blockId: ID.MILLSTONE, count: 1 } },
  { id: 'crushing_wheel', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_ALLOY, count: 4 }, { blockId: ID.STONE, count: 4 }], output: { blockId: ID.CRUSHING_WHEEL, count: 2 } },
  { id: 'mechanical_drill', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.IRON_INGOT, count: 3 }], output: { blockId: ID.MECHANICAL_DRILL, count: 1 } },
  { id: 'mechanical_saw', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.IRON_SHEET, count: 3 }], output: { blockId: ID.MECHANICAL_SAW, count: 1 } },
  { id: 'deployer', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_CASING, count: 1 }, { blockId: ID.BRASS_SHEET, count: 2 }], output: { blockId: ID.DEPLOYER, count: 1 } },
  { id: 'mechanical_arm', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.BRASS_CASING, count: 1 }, { blockId: ID.BRASS_SHEET, count: 3 }], output: { blockId: ID.MECHANICAL_ARM, count: 1 } },
  { id: 'andesite_funnel', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.ANDESITE_ALLOY, count: 2 }], output: { blockId: ID.ANDESITE_FUNNEL, count: 2 } },
  { id: 'brass_funnel', station: 'hand', stationLabel: 'Établi', inputs: [{ blockId: ID.BRASS_INGOT, count: 2 }], output: { blockId: ID.BRASS_FUNNEL, count: 2 } },

  // Mechanical Press Recipes (Ingot -> Sheet)
  { id: 'press_iron', station: 'press', stationLabel: 'Presse Mécanique', inputs: [{ blockId: ID.IRON_INGOT, count: 1 }], output: { blockId: ID.IRON_SHEET, count: 1 } },
  { id: 'press_copper', station: 'press', stationLabel: 'Presse Mécanique', inputs: [{ blockId: ID.COPPER_INGOT, count: 1 }], output: { blockId: ID.COPPER_SHEET, count: 1 } },
  { id: 'press_brass', station: 'press', stationLabel: 'Presse Mécanique', inputs: [{ blockId: ID.BRASS_INGOT, count: 1 }], output: { blockId: ID.BRASS_SHEET, count: 1 } },
  { id: 'press_gold', station: 'press', stationLabel: 'Presse Mécanique', inputs: [{ blockId: ID.GOLD_INGOT, count: 1 }], output: { blockId: ID.GOLD_SHEET, count: 1 } },

  // Mechanical Mixer + Basin Recipes
  { id: 'mix_brass', station: 'mixer', stationLabel: 'Mélangeur + Brûleur', heated: true, inputs: [{ blockId: ID.COPPER_INGOT, count: 1 }, { blockId: ID.ZINC_INGOT, count: 1 }], output: { blockId: ID.BRASS_INGOT, count: 2 } },
  { id: 'mix_andesite_alloy', station: 'mixer', stationLabel: 'Mélangeur', inputs: [{ blockId: ID.IRON_INGOT, count: 1 }, { blockId: ID.ANDESITE, count: 1 }], output: { blockId: ID.ANDESITE_ALLOY, count: 2 } },
  { id: 'mix_brass_crushed', station: 'mixer', stationLabel: 'Mélangeur + Brûleur', heated: true, inputs: [{ blockId: ID.CRUSHED_COPPER, count: 1 }, { blockId: ID.CRUSHED_ZINC, count: 1 }], output: { blockId: ID.BRASS_INGOT, count: 2 } },

  // Millstone / Crushing Wheels (2x Ore Yield!)
  { id: 'crush_iron', station: 'mill', stationLabel: 'Meule / Broyage (2x)', inputs: [{ blockId: ID.IRON_ORE, count: 1 }], output: { blockId: ID.CRUSHED_IRON, count: 2 } },
  { id: 'crush_copper', station: 'mill', stationLabel: 'Meule / Broyage (2x)', inputs: [{ blockId: ID.COPPER_ORE, count: 1 }], output: { blockId: ID.CRUSHED_COPPER, count: 2 } },
  { id: 'crush_zinc', station: 'mill', stationLabel: 'Meule / Broyage (2x)', inputs: [{ blockId: ID.ZINC_ORE, count: 1 }], output: { blockId: ID.CRUSHED_ZINC, count: 2 } },
  { id: 'smelt_crushed_iron', station: 'hand', stationLabel: 'Four / Fonderie', inputs: [{ blockId: ID.CRUSHED_IRON, count: 1 }], output: { blockId: ID.IRON_INGOT, count: 1 } },
  { id: 'smelt_crushed_copper', station: 'hand', stationLabel: 'Four / Fonderie', inputs: [{ blockId: ID.CRUSHED_COPPER, count: 1 }], output: { blockId: ID.COPPER_INGOT, count: 1 } },
  { id: 'smelt_crushed_zinc', station: 'hand', stationLabel: 'Four / Fonderie', inputs: [{ blockId: ID.CRUSHED_ZINC, count: 1 }], output: { blockId: ID.ZINC_INGOT, count: 1 } },

  // Flying Contraptions & Airship Engineering
  { id: 'airship_helm', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.BRASS_CASING, count: 2 }, { blockId: ID.COGWHEEL, count: 2 }, { blockId: ID.BRASS_SHEET, count: 2 }], output: { blockId: ID.AIRSHIP_HELM, count: 1 } },
  { id: 'airship_balloon', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.WINDMILL_SAIL, count: 2 }, { blockId: ID.OAK_PLANKS, count: 1 }], output: { blockId: ID.AIRSHIP_BALLOON, count: 2 } },
  { id: 'brass_balloon', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.AIRSHIP_BALLOON, count: 1 }, { blockId: ID.BRASS_SHEET, count: 2 }], output: { blockId: ID.BRASS_BALLOON, count: 1 } },
  { id: 'kinetic_propeller', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.SHAFT, count: 1 }, { blockId: ID.IRON_SHEET, count: 3 }, { blockId: ID.BRASS_INGOT, count: 1 }], output: { blockId: ID.KINETIC_PROPELLER, count: 1 } },
  { id: 'steam_thruster', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.STEAM_ENGINE, count: 1 }, { blockId: ID.COPPER_SHEET, count: 2 }], output: { blockId: ID.STEAM_THRUSTER, count: 1 } },
  { id: 'airship_ballast', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.FLUID_TANK, count: 1 }, { blockId: ID.IRON_SHEET, count: 2 }], output: { blockId: ID.AIRSHIP_BALLAST, count: 1 } },
  { id: 'linear_chassis', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.OAK_LOG, count: 2 }, { blockId: ID.ANDESITE_ALLOY, count: 2 }], output: { blockId: ID.LINEAR_CHASSIS, count: 4 } },
  { id: 'radial_chassis', station: 'airship', stationLabel: 'Ingénierie Dirigeable', inputs: [{ blockId: ID.OAK_LOG, count: 2 }, { blockId: ID.BRASS_INGOT, count: 1 }], output: { blockId: ID.RADIAL_CHASSIS, count: 4 } },
];

const PRESS_MAP: Record<number, number> = {
  [ID.IRON_INGOT]: ID.IRON_SHEET,
  [ID.COPPER_INGOT]: ID.COPPER_SHEET,
  [ID.BRASS_INGOT]: ID.BRASS_SHEET,
  [ID.GOLD_INGOT]: ID.GOLD_SHEET,
};

const CRUSH_MAP: Record<number, { out: number; count: number }> = {
  [ID.IRON_ORE]: { out: ID.CRUSHED_IRON, count: 2 },
  [ID.COPPER_ORE]: { out: ID.CRUSHED_COPPER, count: 2 },
  [ID.ZINC_ORE]: { out: ID.CRUSHED_ZINC, count: 2 },
  [ID.GOLD_ORE]: { out: ID.GOLD_INGOT, count: 2 },
  [ID.COBBLESTONE]: { out: ID.SAND, count: 1 },
};

const DIRS: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export class KineticNetworkManager {
  public nodes = new Map<string, KineticNode>();
  public beltItems: BeltItem[] = [];
  public particles: ParticleEvent[] = [];
  private nextItemId = 1;
  private solveTimer = 0;

  public static key(x: number, y: number): string {
    return `${x},${y}`;
  }

  public getNode(x: number, y: number): KineticNode | undefined {
    return this.nodes.get(KineticNetworkManager.key(x, y));
  }

  public spawnBeltItem(x: number, y: number, blockIdVal: number, count = 1): void {
    if (this.beltItems.length > 120) this.beltItems.shift();
    this.beltItems.push({
      id: this.nextItemId++,
      x,
      y,
      blockId: blockIdVal,
      count,
      vx: 0,
      vy: 0,
    });
  }

  public emitParticle(x: number, y: number, color: string, vx = 0, vy = -1.5, life = 0.65, size = 3): void {
    if (this.particles.length > 260) this.particles.shift();
    this.particles.push({ x, y, color, vx, vy, life, size });
  }

  /**
   * Solves connected kinetic networks around (centerX, centerY) and steps machines & belts.
   */
  public update(
    world: World,
    dt: number,
    centerX: number,
    centerY: number,
    onCollectDrop: (blockId: number, count: number) => void,
  ): void {
    this.solveTimer += dt;
    if (this.solveTimer >= 0.18) {
      this.solveTimer = 0;
      this.rebuildNetworks(world, Math.floor(centerX), Math.floor(centerY), 38);
    }

    // Advance rotation angles & machine work
    for (const node of this.nodes.values()) {
      if (node.overstressed) {
        if (Math.random() < dt * 2.5) {
          this.emitParticle(
            node.x + 0.5 + (Math.random() - 0.5) * 0.5,
            node.y + 0.3,
            '#e05248',
            (Math.random() - 0.5) * 0.8,
            -1.8 - Math.random(),
            0.7,
            4,
          );
        }
        continue;
      }

      if (node.effectiveRpm !== 0) {
        // 1 RPM = 2*PI / 60 rad/s
        node.angle += (node.effectiveRpm * Math.PI * 2 * dt) / 60;
        this.stepMachine(world, node, dt, onCollectDrop);
      }
    }

    this.stepBeltItems(world, dt, onCollectDrop);
    this.stepParticles(dt);
  }

  private computeGeneratorOutput(world: World, x: number, y: number, bId: number): { rpm: number; su: number; note: string } {
    const meta = world.getMeta(x, y);

    if (bId === ID.WATER_WHEEL || bId === ID.LARGE_COGWHEEL && false) {
      // Water Wheel requires adjacent water or mechanical oil
      let fluidFaces = 0;
      for (const [dx, dy] of DIRS) {
        const nb = world.getBlockId(x + dx, y + dy);
        if (nb === ID.WATER || nb === ID.MECHANICAL_OIL) fluidFaces++;
      }
      if (fluidFaces === 0) {
        return { rpm: 0, su: 0, note: 'Aucun courant d\'eau adjacent' };
      }
      const rpm = 8 + fluidFaces * 6;
      const su = 192 + fluidFaces * 128;
      return { rpm, su, note: `Eau détectée (${fluidFaces} faces)` };
    }

    if (bId === blockId('large_water_wheel')) {
      let fluidFaces = 0;
      for (const [dx, dy] of DIRS) {
        const nb = world.getBlockId(x + dx, y + dy);
        if (nb === ID.WATER || nb === ID.MECHANICAL_OIL) fluidFaces++;
      }
      if (fluidFaces === 0) return { rpm: 0, su: 0, note: 'Placez de l\'eau autour' };
      return { rpm: 8, su: 512 + fluidFaces * 192, note: `Grande roue (${fluidFaces} faces eau)` };
    }

    if (bId === ID.WINDMILL_BEARING) {
      // Count connected Windmill Sail blocks via BFS (up to 32)
      const visited = new Set<string>([KineticNetworkManager.key(x, y)]);
      const queue: Array<[number, number]> = [[x, y]];
      let sails = 0;
      while (queue.length > 0 && sails < 32) {
        const [cx, cy] = queue.shift()!;
        for (const [dx, dy] of DIRS) {
          const nx = cx + dx;
          const ny = cy + dy;
          const k = KineticNetworkManager.key(nx, ny);
          if (visited.has(k)) continue;
          const nb = world.getBlockId(nx, ny);
          if (nb === ID.WINDMILL_SAIL || nb === blockId('sail_frame')) {
            visited.add(k);
            sails++;
            queue.push([nx, ny]);
          }
        }
      }
      if (sails < 2) {
        return { rpm: 0, su: 0, note: `Attachez ≥2 Voiles (${sails}/2)` };
      }
      const rpm = Math.min(32, 6 + Math.floor(sails * 1.25));
      const su = 256 + sails * 160;
      return { rpm, su, note: `Éolienne active (${sails} voiles)` };
    }

    if (bId === ID.STEAM_ENGINE) {
      // Check adjacent Fluid Tank with Blaze Burner below tank
      let tanks = 0;
      let heated = false;
      for (const [dx, dy] of DIRS) {
        const tx = x + dx;
        const ty = y + dy;
        if (world.getBlockId(tx, ty) === ID.FLUID_TANK) {
          // Count vertical tank column & check heat source at bottom
          let scanY = ty;
          while (world.getBlockId(tx, scanY) === ID.FLUID_TANK && tanks < 8) {
            tanks++;
            scanY++;
          }
          const heatBlock = world.getBlockId(tx, scanY);
          if (heatBlock === ID.BLAZE_BURNER || heatBlock === ID.LAVA || heatBlock === ID.MAGMA) {
            heated = true;
          }
          // Also scan upwards
          scanY = ty - 1;
          while (world.getBlockId(tx, scanY) === ID.FLUID_TANK && tanks < 8) {
            tanks++;
            scanY--;
          }
        }
      }
      if (tanks === 0) return { rpm: 0, su: 0, note: 'Connectez un Réservoir de Fluide' };
      if (!heated) return { rpm: 8, su: 512, note: 'Chauffez le réservoir avec un Brûleur de Blaze' };
      return { rpm: 64, su: 2048 * Math.max(1, tanks), note: `Vapeur haute pression (${tanks} réservoirs)` };
    }

    if (bId === ID.HAND_CRANK) {
      const active = (meta & 4) !== 0;
      return active
        ? { rpm: 32, su: 256, note: 'Manivelle en rotation' }
        : { rpm: 0, su: 0, note: 'Activez avec la Clé à molette' };
    }

    if (bId === blockId('creative_motor')) {
      return { rpm: 64, su: 16384, note: 'Moteur Créatif (16 384 SU)' };
    }

    return { rpm: 0, su: 0, note: '' };
  }

  public rebuildNetworks(world: World, centerX: number, centerY: number, radius: number): void {
    const oldNodes = this.nodes;
    const nextNodes = new Map<string, KineticNode>();

    const minX = centerX - radius;
    const maxX = centerX + radius;
    const minY = Math.max(1, centerY - radius);
    const maxY = Math.min(190, centerY + radius);

    // 1. Collect all kinetic blocks in range
    const kineticCoords: Array<[number, number, number]> = [];
    const coordSet = new Set<string>();
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const id = world.getBlockId(x, y);
        if (id === ID.AIR) continue;
        const def = getBlock(id);
        if (def.kinetic) {
          kineticCoords.push([x, y, id]);
          coordSet.add(KineticNetworkManager.key(x, y));
        }
      }
    }

    // 2. Partition into connected components (respecting disengaged Clutches)
    const visited = new Set<string>();
    let networkCounter = 1;

    for (const [sx, sy] of kineticCoords) {
      const startKey = KineticNetworkManager.key(sx, sy);
      if (visited.has(startKey)) continue;

      const netId = networkCounter++;
      const comp: Array<{ x: number; y: number; id: number; rpm: number; suOut: number; note: string }> = [];

      // Find generators inside this component first via raw flood-fill
      const rawVisited = new Set<string>([startKey]);
      const rawQueue: Array<[number, number]> = [[sx, sy]];
      const compCoords: Array<[number, number, number]> = [];

      while (rawQueue.length > 0) {
        const [cx, cy] = rawQueue.shift()!;
        const cId = world.getBlockId(cx, cy);
        compCoords.push([cx, cy, cId]);
        visited.add(KineticNetworkManager.key(cx, cy));

        // Disengaged Clutch stops propagation past itself
        if (cId === ID.CLUTCH && (world.getMeta(cx, cy) & 4) !== 0) {
          continue;
        }

        for (const [dx, dy] of DIRS) {
          const nx = cx + dx;
          const ny = cy + dy;
          const nk = KineticNetworkManager.key(nx, ny);
          if (rawVisited.has(nk) || !coordSet.has(nk)) continue;
          const nbId = world.getBlockId(nx, ny);
          // Skip pure passive logistics containers unless they connect
          if (nbId === ID.BASIN || nbId === ID.DEPOT || nbId === ID.FLUID_TANK || nbId === ID.BLAZE_BURNER) continue;
          rawVisited.add(nk);
          rawQueue.push([nx, ny]);
        }
      }

      // Compute generator sources in this component
      let totalCapacity = 0;
      let seedNode: { x: number; y: number; rpm: number } | null = null;
      const genOutputs = new Map<string, { rpm: number; su: number; note: string }>();

      for (const [cx, cy, cId] of compCoords) {
        const def = getBlock(cId);
        if (def.kinetic?.role === 'generator') {
          const out = this.computeGeneratorOutput(world, cx, cy, cId);
          genOutputs.set(KineticNetworkManager.key(cx, cy), out);
          totalCapacity += out.su;
          if (out.rpm !== 0 && (!seedNode || Math.abs(out.rpm) > Math.abs(seedNode.rpm))) {
            seedNode = { x: cx, y: cy, rpm: out.rpm };
          }
        }
      }

      // Propagate RPM with Cogwheel / Large Cogwheel gear ratios & Gearshift reversals
      const rpmMap = new Map<string, number>();
      if (seedNode) {
        const sk = KineticNetworkManager.key(seedNode.x, seedNode.y);
        rpmMap.set(sk, seedNode.rpm);
        const bfs: Array<[number, number]> = [[seedNode.x, seedNode.y]];

        while (bfs.length > 0) {
          const [cx, cy] = bfs.shift()!;
          const ck = KineticNetworkManager.key(cx, cy);
          const curRpm = rpmMap.get(ck) ?? 0;
          const curId = world.getBlockId(cx, cy);
          const curDef = getBlock(curId);
          const curMeta = world.getMeta(cx, cy);

          if (curId === ID.CLUTCH && (curMeta & 4) !== 0) continue;

          for (const [dx, dy] of DIRS) {
            const nx = cx + dx;
            const ny = cy + dy;
            const nk = KineticNetworkManager.key(nx, ny);
            if (!rawVisited.has(nk) || rpmMap.has(nk)) continue;

            const nId = world.getBlockId(nx, ny);
            const nDef = getBlock(nId);
            const nMeta = world.getMeta(nx, ny);

            let nextRpm = curRpm;

            // Gear ratio: Large Cog -> Small Cog doubles RPM & reverses; Small -> Large halves & reverses
            if (curDef.kinetic?.gearSize && nDef.kinetic?.gearSize) {
              if (curDef.kinetic.gearSize === 'large' && nDef.kinetic.gearSize === 'small') {
                nextRpm = -curRpm * 2;
              } else if (curDef.kinetic.gearSize === 'small' && nDef.kinetic.gearSize === 'large') {
                nextRpm = -curRpm * 0.5;
              } else {
                nextRpm = -curRpm;
              }
            }

            // Gearshift reverses direction when toggled
            if (nId === ID.GEARSHIFT && (nMeta & 4) !== 0) {
              nextRpm = -nextRpm;
            }

            // Rotation Speed Controller scales RPM
            if (nId === blockId('speed_controller')) {
              const mode = nMeta & 3;
              nextRpm = curRpm * (mode === 0 ? 2 : mode === 1 ? 0.5 : -2);
            }

            // Clamp RPM to Create's authentic 256 RPM ceiling
            nextRpm = Math.max(-256, Math.min(256, nextRpm));
            rpmMap.set(nk, nextRpm);
            bfs.push([nx, ny]);
          }
        }
      }

      // Sum total stress consumption
      let totalUsed = 0;
      for (const [cx, cy, cId] of compCoords) {
        const k = KineticNetworkManager.key(cx, cy);
        const rpm = rpmMap.get(k) ?? 0;
        const def = getBlock(cId);
        const impact = def.kinetic?.suImpact ?? 0;
        const consumed = Math.round(impact * Math.abs(rpm));
        totalUsed += consumed;
        const g = genOutputs.get(k);
        comp.push({
          x: cx,
          y: cy,
          id: cId,
          rpm,
          suOut: g?.su ?? 0,
          note: g?.note ?? (cId === ID.CLUTCH && (world.getMeta(cx, cy) & 4) ? 'Débrayé (Clutch)' : ''),
        });
      }

      const overstressed = totalUsed > totalCapacity && totalUsed > 0;

      for (const item of comp) {
        const k = KineticNetworkManager.key(item.x, item.y);
        const prev = oldNodes.get(k);
        const def = getBlock(item.id);
        const consumed = Math.round((def.kinetic?.suImpact ?? 0) * Math.abs(item.rpm));
        nextNodes.set(k, {
          x: item.x,
          y: item.y,
          blockId: item.id,
          networkId: netId,
          rpm: item.rpm,
          effectiveRpm: overstressed ? 0 : item.rpm,
          suProvided: item.suOut,
          suConsumed: consumed,
          networkCapacity: totalCapacity,
          networkUsed: totalUsed,
          overstressed,
          angle: prev ? prev.angle : 0,
          workProgress: prev ? prev.workProgress : 0,
          statusNote: overstressed ? 'SURCHARGE ! Ajoutez des générateurs' : item.note,
        });
      }
    }

    this.nodes = nextNodes;
  }

  private stepMachine(
    world: World,
    node: KineticNode,
    dt: number,
    onCollectDrop: (blockId: number, count: number) => void,
  ): void {
    const speedFactor = Math.max(0.25, Math.abs(node.effectiveRpm) / 32);

    // 1. Mechanical Press: stamps ingots on Depot/Belt 1..2 tiles below
    if (node.blockId === ID.MECHANICAL_PRESS) {
      const targetItem = this.beltItems.find(
        (it) =>
          Math.abs(it.x - (node.x + 0.5)) < 0.75 &&
          it.y >= node.y + 0.8 &&
          it.y <= node.y + 2.4 &&
          PRESS_MAP[it.blockId] !== undefined,
      );
      if (targetItem) {
        node.workProgress += dt * speedFactor * 1.4;
        node.statusNote = `Pressage: ${getBlock(targetItem.blockId).name}`;
        if (node.workProgress >= 1) {
          node.workProgress = 0;
          targetItem.blockId = PRESS_MAP[targetItem.blockId];
          for (let i = 0; i < 6; i++) {
            this.emitParticle(
              node.x + 0.5,
              node.y + 1.8,
              '#ffda66',
              (Math.random() - 0.5) * 3.5,
              -1.5 - Math.random() * 1.5,
              0.45,
              3,
            );
          }
        }
      } else {
        node.workProgress = Math.max(0, node.workProgress - dt * 2.5);
      }
      return;
    }

    // 2. Mechanical Mixer + Basin below: mixes Copper+Zinc (heated) -> Brass, Iron+Andesite -> Andesite Alloy
    if (node.blockId === ID.MECHANICAL_MIXER) {
      const basinY = node.y + 1;
      if (world.getBlockId(node.x, basinY) !== ID.BASIN) return;
      const heatId = world.getBlockId(node.x, basinY + 1);
      const heated = heatId === ID.BLAZE_BURNER || heatId === ID.LAVA || heatId === ID.MAGMA;

      const itemsInBasin = this.beltItems.filter(
        (it) => Math.abs(it.x - (node.x + 0.5)) < 0.8 && Math.abs(it.y - (basinY + 0.5)) < 0.85,
      );

      const hasCopper = itemsInBasin.find((i) => i.blockId === ID.COPPER_INGOT || i.blockId === ID.CRUSHED_COPPER);
      const hasZinc = itemsInBasin.find((i) => i.blockId === ID.ZINC_INGOT || i.blockId === ID.CRUSHED_ZINC);
      const hasIron = itemsInBasin.find((i) => i.blockId === ID.IRON_INGOT);
      const hasAndesite = itemsInBasin.find((i) => i.blockId === ID.ANDESITE);

      if (heated && hasCopper && hasZinc) {
        node.workProgress += dt * speedFactor * 1.1;
        node.statusNote = 'Alliage de Laiton en cours...';
        if (Math.random() < dt * 6) {
          this.emitParticle(node.x + 0.5, basinY + 0.3, '#ff9838', (Math.random() - 0.5) * 1.4, -1.6, 0.5, 3);
        }
        if (node.workProgress >= 1) {
          node.workProgress = 0;
          this.consumeBeltItem(hasCopper, 1);
          this.consumeBeltItem(hasZinc, 1);
          this.spawnBeltItem(node.x + 0.5, basinY + 0.25, ID.BRASS_INGOT, 2);
        }
      } else if (hasIron && hasAndesite) {
        node.workProgress += dt * speedFactor * 1.2;
        node.statusNote = 'Mélange Alliage d\'Andésite...';
        if (node.workProgress >= 1) {
          node.workProgress = 0;
          this.consumeBeltItem(hasIron, 1);
          this.consumeBeltItem(hasAndesite, 1);
          this.spawnBeltItem(node.x + 0.5, basinY + 0.25, ID.ANDESITE_ALLOY, 2);
        }
      } else {
        node.workProgress = 0;
        node.statusNote = heated ? 'Bassin chauffé prêt (Cuivre+Zinc)' : 'Bassin prêt (Fer+Andésite)';
      }
      return;
    }

    // 3. Millstone / Crushing Wheels: doubles ore yield!
    if (node.blockId === ID.MILLSTONE || node.blockId === ID.CRUSHING_WHEEL) {
      const oreItem = this.beltItems.find(
        (it) =>
          Math.abs(it.x - (node.x + 0.5)) < 0.9 &&
          Math.abs(it.y - (node.y + 0.2)) < 1.0 &&
          CRUSH_MAP[it.blockId] !== undefined,
      );
      if (oreItem) {
        node.workProgress += dt * speedFactor * 1.3;
        node.statusNote = `Broyage x2: ${getBlock(oreItem.blockId).name}`;
        if (node.workProgress >= 1) {
          node.workProgress = 0;
          const res = CRUSH_MAP[oreItem.blockId];
          this.consumeBeltItem(oreItem, 1);
          this.spawnBeltItem(node.x + 0.5, node.y + 1.15, res.out, res.count);
          this.emitParticle(node.x + 0.5, node.y + 0.5, '#cbd4db', (Math.random() - 0.5) * 2, -1.5, 0.5, 3);
        }
      }
      return;
    }

    // 4. Mechanical Drill: mines block in facing direction
    if (node.blockId === ID.MECHANICAL_DRILL) {
      const orient = world.getMeta(node.x, node.y) & 3;
      const [dx, dy] = orient === 0 ? [1, 0] : orient === 1 ? [-1, 0] : orient === 2 ? [0, -1] : [0, 1];
      const tx = node.x + dx;
      const ty = node.y + dy;
      const tId = world.getBlockId(tx, ty);
      const tDef = getBlock(tId);
      if (tId !== ID.AIR && tDef.hardness >= 0 && tDef.shape !== 'fluid') {
        node.workProgress += (dt * speedFactor) / Math.max(0.3, tDef.hardness);
        node.statusNote = `Forage: ${tDef.name}`;
        if (Math.random() < dt * 8) {
          this.emitParticle(tx + 0.5, ty + 0.5, tDef.color, -dx * 1.5, -1.5, 0.4, 3);
        }
        if (node.workProgress >= 1) {
          node.workProgress = 0;
          world.setBlock(tx, ty, ID.AIR);
          onCollectDrop(tId, 1);
        }
      } else {
        node.workProgress = 0;
      }
      return;
    }

    // 5. Mechanical Saw: fells entire vertical tree trunk adjacent!
    if (node.blockId === ID.MECHANICAL_SAW) {
      const orient = world.getMeta(node.x, node.y) & 3;
      const dx = orient === 1 ? -1 : 1;
      const tx = node.x + dx;
      const ty = node.y;
      const tId = world.getBlockId(tx, ty);
      const tDef = getBlock(tId);
      if (tDef.pattern === 'log') {
        node.workProgress += dt * speedFactor * 1.2;
        node.statusNote = `Abattage: ${tDef.name}`;
        if (node.workProgress >= 1) {
          node.workProgress = 0;
          // Fell connected tree logs upwards
          let cutY = ty;
          let count = 0;
          while (cutY > 1 && getBlock(world.getBlockId(tx, cutY)).pattern === 'log' && count < 18) {
            const logId = world.getBlockId(tx, cutY);
            world.setBlock(tx, cutY, ID.AIR);
            onCollectDrop(logId, 1);
            this.emitParticle(tx + 0.5, cutY + 0.5, tDef.color, (Math.random() - 0.5) * 2, -1.5, 0.5, 3);
            cutY--;
            count++;
          }
        }
      } else {
        node.workProgress = 0;
      }
    }
  }

  private consumeBeltItem(item: BeltItem, amount: number): void {
    item.count -= amount;
    if (item.count <= 0) {
      const idx = this.beltItems.indexOf(item);
      if (idx >= 0) this.beltItems.splice(idx, 1);
    }
  }

  private stepBeltItems(
    world: World,
    dt: number,
    onCollectDrop: (blockId: number, count: number) => void,
  ): void {
    for (let i = this.beltItems.length - 1; i >= 0; i--) {
      const it = this.beltItems[i];
      const bx = Math.floor(it.x);
      const by = Math.floor(it.y + 0.35);
      const belowId = world.getBlockId(bx, by);

      if (belowId === ID.MECHANICAL_BELT || belowId === blockId('belt_pulley')) {
        const kNode = this.getNode(bx, by);
        const speed = kNode ? (kNode.effectiveRpm / 16) * 1.6 : 0;
        it.x += speed * dt;
        it.y = by - 0.15;
        it.vy = 0;

        // Check funnel / chest intake ahead
        const aheadId = world.getBlockId(Math.floor(it.x + Math.sign(speed) * 0.45), by - 1);
        if (aheadId === ID.CHEST || aheadId === ID.ANDESITE_FUNNEL || aheadId === ID.BRASS_FUNNEL) {
          onCollectDrop(it.blockId, it.count);
          this.beltItems.splice(i, 1);
          continue;
        }
      } else if (belowId === ID.DEPOT || belowId === ID.BASIN) {
        it.x += (bx + 0.5 - it.x) * Math.min(1, dt * 8);
        it.y = by + (belowId === ID.BASIN ? 0.35 : 0.25);
        it.vy = 0;
      } else {
        // Gentle gravity until resting on a solid block
        const solidBelow = getBlock(world.getBlockId(bx, Math.floor(it.y + 0.25))).solid;
        if (!solidBelow) {
          it.vy = Math.min(10, it.vy + 18 * dt);
          it.y += it.vy * dt;
        } else {
          it.vy = 0;
        }
      }
    }
  }

  private stepParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 3.2 * dt;
    }
  }
}
