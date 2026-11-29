// ============================================================================
// src/mods/storage/index.ts — Unified Digital Storage Engine (AE2 + Refined Storage)
// Composes src/mods/storage/ae2.ts and src/mods/storage/rs.ts cleanly while
// powering ME/RS Controllers, 10-slot ME Drive / 8-slot RS Disk Drive, Wireless
// & Quantum Grids, Autocrafting CPUs, Inscriber, Charger, Crystal Growth & Spatial!
// ============================================================================

import { ID, getBlock } from '../../blocks/BlockRegistry';
import { CreateRecipe, KineticNetworkManager } from '../../create/KineticNetwork';
import { WORLD_HEIGHT, World } from '../../world/WorldGenerator';
import { AE2Ids, getAE2RegisteredCount, registerAE2Mod } from './ae2';
import { RSIds, getRSRegisteredCount, registerRSMod } from './rs';

export { getAE2RegisteredCount, getRSRegisteredCount };
export type { AE2Ids, RSIds };

export type StorageIds = AE2Ids & RSIds;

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
  const ae2 = registerAE2Mod();
  const rs = registerRSMod(ae2);
  registeredIds = { ...ae2, ...rs };
  return registeredIds;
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
          if (bId === this.ids.STORAGE_BUS || bId === this.ids.RS_EXTERNAL_STORAGE) {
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
    for (let dx = -3; dx <= 12; dx++) {
      for (let dy = 1; dy <= 6; dy++) world.setBlock(originX + dx, sy - dy, ID.AIR);
      world.setBlock(originX + dx, sy, this.ids.SKYSTONE);
    }
    // AE2 Zone (left)
    world.setBlock(originX - 3, sy - 1, this.ids.SKYSTONE_STAIRS, 0);
    world.setBlock(originX - 2, sy - 1, this.ids.SPATIAL_PYLON);
    world.setBlock(originX - 2, sy - 2, this.ids.SPATIAL_PYLON);
    world.setBlock(originX - 1, sy - 1, this.ids.SPATIAL_IO_PORT);
    world.setBlock(originX, sy - 1, this.ids.ENERGY_ACCEPTOR);
    world.setBlock(originX + 1, sy - 1, this.ids.ME_CONTROLLER);
    world.setBlock(originX + 2, sy - 1, this.ids.ME_DENSE_SMART_CABLE);
    world.setBlock(originX + 3, sy - 1, this.ids.ME_DRIVE);
    world.setBlock(originX + 4, sy - 1, this.ids.ME_CRAFTING_GRID);
    world.setBlock(originX + 5, sy - 1, this.ids.CRAFTING_STORAGE_256K);
    world.setBlock(originX + 6, sy - 1, this.ids.ME_INSCRIBER);
    world.setBlock(originX + 7, sy - 1, this.ids.ME_CHARGER);
    world.setBlock(originX + 4, sy - 2, this.ids.ME_WIRELESS_ACCESS);
    world.setBlock(originX + 2, sy - 2, this.ids.ME_INTERFACE);
    // Refined Storage Zone (right)
    world.setBlock(originX + 8, sy - 1, this.ids.RS_CONTROLLER);
    world.setBlock(originX + 9, sy - 1, this.ids.RS_DISK_DRIVE);
    world.setBlock(originX + 10, sy - 1, this.ids.RS_CRAFTING_GRID);
    world.setBlock(originX + 11, sy - 1, this.ids.CRAFTER_NETHERITE);
    world.setBlock(originX + 12, sy - 1, this.ids.SPATIAL_PYLON);
    world.setBlock(originX + 12, sy - 2, this.ids.SPATIAL_PYLON);
  }
}
