// ============================================================================
// main.ts — 60 FPS Game Loop, Chunk Engine, Create + 4 Mods, Airships & iPhone 16e UI
// ============================================================================

import {
  BLOCKS,
  ID,
  MERGED_HSLAB_BIT,
  MERGED_VSLAB_BIT,
  computeSmartPlacementMeta,
  drawBlockIconToCanvas,
  getBlock,
  getBlockCollisionBoxes,
  getFullBlockIdForSlab,
  getPlacementOrientationLabel,
  getSlabIdForFullBlock,
  getTextureAtlas,
} from './blocks/BlockRegistry';
import { CREATE_RECIPES, KineticNetworkManager } from './create/KineticNetwork';
import { buildDemoTunnelRover, registerAeronauticsMod } from './mods/aeronautics';
import { CreateExtensionManager } from './mods/create';
import { DigitalMinerFilter, MekanismEngine } from './mods/mekanism';
import { DigitalStorageEngine } from './mods/storage';
import { ContraptionEntity } from './physics/ContraptionEntity';
import { PlayerState, createPlayer, stepPlayerPhysics } from './physics/PlayerPhysics';
import { ChunkRenderer } from './rendering/ChunkRenderer';
import { InventoryUI } from './ui/InventoryUI';
import { LayerMode, ToolMode, TouchControls } from './ui/TouchControls';
import { getPrimaryUniverse } from './ui/UniverseTaxonomy';
import { clearWorldState, loadWorldState, saveWorldState } from './world/SaveSystem';
import { BIOME_CATALOG, BIOME_ORDER, BiomeId, WORLD_HEIGHT, World } from './world/WorldGenerator';

declare global {
  interface Window {
    __GAME_BOOTED__?: boolean;
    __SET_BOOT_PROGRESS__?: (pct: number, text?: string) => void;
    __SHOW_MOBILE_ERROR__?: (title: string, detail: unknown) => void;
  }
}

type MachineSubTab = 'context' | 'storage' | 'autocraft' | 'mekanism';

// ============================================================================
// Lightweight Procedural WebAudio Synth (Zero External Assets, iOS-Safe)
// ============================================================================
class SoundFX {
  private ctx: AudioContext | null = null;

  private ensure(): AudioContext | null {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      try {
        this.ctx = new AudioContext();
      } catch {
        return null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playTone(freq: number, dur = 0.07, type: OscillatorType = 'triangle', gain = 0.07): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.65), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  public place(): void {
    this.playTone(230, 0.06, 'square', 0.045);
  }
  public mine(): void {
    this.playTone(150, 0.08, 'sawtooth', 0.05);
  }
  public wrench(): void {
    this.playTone(540, 0.09, 'triangle', 0.06);
  }
  public glue(): void {
    this.playTone(340, 0.07, 'sine', 0.05);
  }
  public launch(): void {
    this.playTone(190, 0.25, 'sawtooth', 0.06);
    setTimeout(() => this.playTone(320, 0.22, 'triangle', 0.06), 90);
  }
}

// ============================================================================
// Main Engine Controller
// ============================================================================
class MinecraftCreateGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private viewportW = window.innerWidth;
  private viewportH = window.innerHeight;

  private world: World;
  private kinetics: KineticNetworkManager;
  private createExt: CreateExtensionManager;
  private mekanism: MekanismEngine;
  private storage: DigitalStorageEngine;
  private renderer: ChunkRenderer;
  private player: PlayerState;
  private contraptions: ContraptionEntity[] = [];
  private nextContraptionId = 1;

  private inventory: InventoryUI;
  private controls: TouchControls;
  private sfx = new SoundFX();

  private cameraX = 0;
  private cameraY = 84;
  private dayTime = 0.22; // Bright morning start
  private gogglesOn = true;

  // Interaction & Mining State
  private pointerScreenX = 0;
  private pointerScreenY = 0;
  private pointerActive = false;
  private pointerButton = 0;
  private pointerStartedOnTerrain = false;
  private touchAimingPlacement = false;
  private mineButtonHold = false;
  private primaryActionHold = false;
  private hoverTile: { x: number; y: number } | null = null;
  private hoverLocalX = 0.25;
  private hoverLocalY = 0.75;
  private miningTarget: { x: number; y: number; progress: number } | null = null;
  private placeCooldown = 0;

  // Active Machine Inspector State (inside Atelier -> Machine tab)
  private activeMachineSubTab: MachineSubTab = 'context';
  private inspectedMachineTile: { x: number; y: number } | null = null;
  private saveFlashTimer: number | null = null;

  // Timers & FPS Telemetry
  private lastFrameTime = performance.now();
  private fluidAccum = 0;
  private autosaveAccum = 0;
  private hudAccum = 0;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 60;

  constructor() {
    // Register all 4 expansion modules BEFORE World generation so mod ores & meteorites generate cleanly
    this.createExt = new CreateExtensionManager();
    registerAeronauticsMod();
    this.mekanism = new MekanismEngine();
    this.storage = new DigitalStorageEngine();

    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;
    this.world = new World('create2026');
    this.kinetics = new KineticNetworkManager();
    this.renderer = new ChunkRenderer();

    const spawnY = this.world.getSurfaceY(0);
    this.player = createPlayer(0, spawnY);
    this.cameraX = this.player.x;
    this.cameraY = this.player.y - 2;

    this.inventory = new InventoryUI(
      (msg, warn) => this.showToast(msg, warn),
      () => this.renderMachineTab(),
    );

    this.controls = new TouchControls(this.canvas, {
      onModeChange: (mode) => this.onModeChange(mode),
      onLayerToggle: (layer) => this.onLayerToggle(layer),
      onRotate: (lock, label) =>
        this.showToast(
          lock === 'auto'
            ? 'Orientation : Auto (par zone touchée dans le bloc)'
            : `Orientation verrouillée : ${label}`,
        ),
      onZoomChange: () => {},
      onCanvasActionStart: (sx, sy, btn, pointerType) =>
        this.handleCanvasPointerStart(sx, sy, btn, pointerType),
      onCanvasActionMove: (sx, sy) => this.handleCanvasPointerMove(sx, sy),
      onCanvasActionEnd: (cancelled) => this.handleCanvasPointerEnd(cancelled),
      onMineHold: (active) => {
        this.mineButtonHold = active;
        if (!active) this.miningTarget = null;
      },
      onPrimaryActionHold: (active) => {
        this.primaryActionHold = active;
        if (active) this.triggerPrimaryActionButton();
      },
      onOpenWirelessGrid: () => this.openAtelierMachine('storage'),
      onFlightToggleHover: () => this.toggleActiveShipHover(),
      onFlightToggleDrills: () => this.toggleActiveShipDrills(),
      onFlightExitToDeck: () => this.exitHelmToDeck(),
      onFlightDisassemble: () => this.disassembleActiveShip(),
      onHotbarKey: (slot) => this.inventory.selectSlot(slot),
      onDropItemKey: () => this.dropSelectedOntoWorld(),
      onToggleInventoryKey: () => this.inventory.toggleInventory(),
      onTogglePonderKey: () => this.inventory.togglePonder(),
      onToggleGogglesKey: () => this.toggleGoggles(),
    });

    this.bindTopHudAndMenu();
    this.bindAtelierMachineTab();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 120));
    window.visualViewport?.addEventListener('resize', () => this.handleResize());
    window.addEventListener('pagehide', () => {
      void this.saveNow(true);
    });

    void this.bootWorld();
  }

  private async bootWorld(): Promise<void> {
    try {
      window.__SET_BOOT_PROGRESS__?.(30, `Génération de l'atlas (${BLOCKS.length} blocs)…`);
      getTextureAtlas();

      window.__SET_BOOT_PROGRESS__?.(58, 'Chargement du monde & des 8 biomes…');
      const saved = await loadWorldState();
      if (saved) {
        this.world = new World(saved.seedStr);
        this.world.importModifiedChunks(saved.chunks);
        this.dayTime = saved.dayTime;
        this.player = createPlayer(saved.player.x - 0.5, saved.player.y);
        this.player.facing = saved.player.facing;
        this.player.pilotingId = saved.player.pilotingId;
        this.inventory.loadSlots(saved.inventory, saved.selectedSlot);
        this.contraptions = saved.contraptions.map((c) => ContraptionEntity.deserialize(c));
        this.nextContraptionId = this.contraptions.reduce((m, c) => Math.max(m, c.id + 1), 1);
        if (saved.mods?.mekanism) this.mekanism.deserialize(saved.mods.mekanism);
        if (saved.mods?.storage) this.storage.deserialize(saved.mods.storage);
        this.controls.setPilotingUI(this.player.pilotingId !== null);
        this.cameraX = this.player.x;
        this.cameraY = this.player.y - 2;
        (document.getElementById('input-seed') as HTMLInputElement).value = saved.seedStr;
        this.syncAe2ChannelButtons();
        this.showToast(`Monde chargé (${BLOCKS.length} blocs, seed: ${saved.seedStr})`);
      } else {
        window.__SET_BOOT_PROGRESS__?.(78, 'Construction atelier Create & dirigeable…');
        this.setupFreshStarterWorld();
        this.syncAe2ChannelButtons();
        this.showToast(`Bienvenue ! 6 Univers · ${BLOCKS.length} blocs prêts.`);
      }

      window.__SET_BOOT_PROGRESS__?.(100, 'Moteur cinétique prêt (60 FPS) !');
      window.__GAME_BOOTED__ = true;
      const bootEl = document.getElementById('boot-screen');
      if (bootEl) {
        bootEl.classList.add('boot-done');
        setTimeout(() => bootEl.remove(), 320);
      }

      this.handleResize();
      this.lastFrameTime = performance.now();
      requestAnimationFrame((now) => this.frame(now));
    } catch (err) {
      window.__SHOW_MOBILE_ERROR__?.('Erreur lors de l\'initialisation du monde', err instanceof Error ? err.stack || err.message : String(err));
    }
  }

  private setupFreshStarterWorld(): void {
    for (let cx = -3; cx <= 3; cx++) this.world.ensureColumn(cx);
    const spawnY = this.world.getSurfaceY(0);
    for (let x = -3; x <= 3; x++) {
      for (let dy = 1; dy <= 6; dy++) this.world.setBlock(x, spawnY - dy, ID.AIR);
      this.world.setBlock(x, spawnY, ID.GRASS);
    }
    this.player = createPlayer(0, spawnY);
    this.cameraX = this.player.x;
    this.cameraY = this.player.y - 2;

    this.world.buildDemoFactory(10);
    const shipY = this.world.getSurfaceY(-12) - 3;
    this.world.buildDemoAirship(-12, shipY);

    const factorySurf = this.world.getSurfaceY(10);
    this.kinetics.spawnBeltItem(12.5, factorySurf - 1.2, ID.IRON_INGOT, 4);
    this.kinetics.spawnBeltItem(15.5, factorySurf - 2.2, ID.COPPER_INGOT, 4);
    this.kinetics.spawnBeltItem(15.5, factorySurf - 2.2, ID.ZINC_INGOT, 4);
  }

  private handleResize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vv = window.visualViewport;
    this.viewportW = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
    this.viewportH = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
    this.canvas.width = Math.floor(this.viewportW * dpr);
    this.canvas.height = Math.floor(this.viewportH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  private screenToWorldTile(sx: number, sy: number): { x: number; y: number } {
    const tilePx = Math.round(32 * this.controls.zoom);
    const wx = this.cameraX + (sx - this.viewportW * 0.5) / tilePx;
    const wy = this.cameraY + (sy - this.viewportH * 0.5) / tilePx;
    return { x: Math.floor(wx), y: Math.floor(wy) };
  }

  private screenToWorldFloat(sx: number, sy: number): { x: number; y: number } {
    const tilePx = Math.round(32 * this.controls.zoom);
    return {
      x: this.cameraX + (sx - this.viewportW * 0.5) / tilePx,
      y: this.cameraY + (sy - this.viewportH * 0.5) / tilePx,
    };
  }

  private getPlayerReach(): number {
    return this.inventory.countItem(this.createExt.ids.EXTENDO_GRIP) > 0 ? 18.5 : 10.5;
  }

  private getReachTargetTile(): { x: number; y: number } {
    if (this.hoverTile) {
      const dist = Math.hypot(this.hoverTile.x + 0.5 - this.player.x, this.hoverTile.y + 0.5 - (this.player.y - 0.9));
      if (dist <= this.getPlayerReach()) return this.hoverTile;
    }
    return {
      x: Math.floor(this.player.x + this.player.facing * 1.4),
      y: Math.floor(this.player.y - 0.8),
    };
  }

  private isInteractiveMachineBlock(blockId: number): boolean {
    if (blockId === ID.AIR) return false;
    const def = getBlock(blockId);
    return Boolean(
      def.kinetic?.role === 'machine' ||
      def.kinetic?.role === 'generator' ||
      def.contraption?.isHelm ||
      def.contraption?.isAssembler ||
      def.mekanism?.role === 'machine' ||
      def.mekanism?.role === 'reactor' ||
      def.mekanism?.role === 'miner' ||
      def.mekanism?.role === 'multiblock' ||
      def.mekanism?.role === 'generator' ||
      def.mekanism?.role === 'storage' ||
      def.storage?.role === 'controller' ||
      def.storage?.role === 'drive' ||
      def.storage?.role === 'terminal' ||
      def.storage?.role === 'crafter' ||
      def.storage?.role === 'cpu' ||
      def.storage?.role === 'inscriber' ||
      def.storage?.role === 'spatial' ||
      blockId === ID.CRAFTING_TABLE ||
      blockId === ID.FURNACE ||
      def.key === 'blast_furnace',
    );
  }

  private isSmartShapedBlock(blockId: number): boolean {
    if (blockId <= 0) return false;
    const sh = getBlock(blockId).shape;
    return sh === 'hslab' || sh === 'vslab' || sh === 'stairs';
  }

  private getResolvedPlaceMeta(selectedId: number, localX: number, localY: number): number {
    if (selectedId <= 0) return 0;
    const def = getBlock(selectedId);
    if (this.controls.orientationLock !== 'auto') {
      if (def.shape === 'hslab' || def.shape === 'vslab') {
        return this.controls.orientationLock & 1;
      }
      return this.controls.orientationLock & 3;
    }
    return computeSmartPlacementMeta(def, localX, localY);
  }

  private getMergeFullBlockAt(tx: number, ty: number, selectedId: number, targetMeta: number): number | null {
    if (this.controls.layerMode !== 'fg' || selectedId <= 0) return null;
    const selDef = getBlock(selectedId);
    if (selDef.shape !== 'hslab' && selDef.shape !== 'vslab') return null;
    const existingId = this.world.getBlockId(tx, ty);
    if (existingId !== selectedId) return null;
    const existingMeta = this.world.getMeta(tx, ty);
    if ((existingMeta & 1) === (targetMeta & 1)) return null;
    return getFullBlockIdForSlab(selectedId);
  }

  private wouldBlockOverlapPlayer(tx: number, ty: number, blockId: number, meta: number): boolean {
    const def = getBlock(blockId);
    if (!def.solid) return false;
    const boxes = getBlockCollisionBoxes(def, meta);
    const hw = this.player.width * 0.44;
    const px0 = this.player.x - hw;
    const px1 = this.player.x + hw;
    const py0 = this.player.y - this.player.height;
    const py1 = this.player.y;
    for (const b of boxes) {
      if (tx + b.x0 < px1 && tx + b.x1 > px0 && ty + b.y0 < py1 && ty + b.y1 > py0) {
        return true;
      }
    }
    return false;
  }

  private updateHoverFromScreen(sx: number, sy: number): { x: number; y: number } {
    const wf = this.screenToWorldFloat(sx, sy);
    const tx = Math.floor(wf.x);
    const ty = Math.floor(wf.y);
    this.hoverTile = { x: tx, y: ty };
    this.hoverLocalX = wf.x - tx;
    this.hoverLocalY = wf.y - ty;
    return this.hoverTile;
  }

  private canPlaceAt(tx: number, ty: number, targetMeta?: number): boolean {
    if (ty < 1 || ty >= WORLD_HEIGHT - 2) return false;
    const selectedId = this.inventory.getSelectedBlockId();
    if (selectedId <= 0) return false;
    const dist = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.9));
    if (dist > this.getPlayerReach()) return false;

    const existingId = this.world.getBlockId(tx, ty);
    const selDef = getBlock(selectedId);

    if (
      selDef.shape === 'item' ||
      existingId === ID.DEPOT ||
      existingId === ID.BASIN ||
      existingId === ID.MECHANICAL_BELT ||
      existingId === ID.MILLSTONE
    ) {
      return true;
    }

    if (this.controls.layerMode === 'bg') {
      return true;
    }

    const resolvedMeta = targetMeta ?? this.getResolvedPlaceMeta(selectedId, this.hoverLocalX, this.hoverLocalY);

    // Opposing slab of same material merges into a full block
    const mergeFullId = this.getMergeFullBlockAt(tx, ty, selectedId, resolvedMeta);
    if (mergeFullId !== null) {
      return !this.wouldBlockOverlapPlayer(tx, ty, mergeFullId, 0);
    }

    const existingDef = getBlock(existingId);
    if (existingId !== ID.AIR && existingDef.shape !== 'fluid') return false;

    if (this.wouldBlockOverlapPlayer(tx, ty, selectedId, resolvedMeta)) return false;
    return true;
  }

  private handleCanvasPointerStart(sx: number, sy: number, button: number, pointerType: string): void {
    if (this.inventory.isModalOpen()) return;
    this.pointerScreenX = sx;
    this.pointerScreenY = sy;
    this.pointerActive = true;
    this.pointerButton = button;
    this.pointerStartedOnTerrain = false;
    this.touchAimingPlacement = false;
    const tile = this.updateHoverFromScreen(sx, sy);

    // Tap a flying contraption's helm to mount & pilot it!
    const wf = this.screenToWorldFloat(sx, sy);
    for (const ent of this.contraptions) {
      const helm = ent.getHelmWorldCenter();
      if (Math.hypot(wf.x - helm.x, wf.y - helm.y) < 1.35) {
        this.mountContraption(ent);
        this.pointerActive = false;
        return;
      }
    }

    const tx = tile.x;
    const ty = tile.y;

    // Desktop right-click always places or opens targeted machine
    if (button === 2) {
      const existingId = this.world.getBlockId(tx, ty);
      if (this.isInteractiveMachineBlock(existingId) && this.controls.layerMode === 'fg') {
        this.openMachinePanelForTile(tx, ty);
      } else {
        this.performPlaceOrInteract(tx, ty);
      }
      return;
    }

    // Special tool modes execute directly on tap
    const mode = this.controls.toolMode;
    if (mode === 'wrench') {
      this.triggerModeAt(tx, ty);
      return;
    }
    if (mode === 'glue') {
      this.triggerModeAt(tx, ty);
      return;
    }
    if (mode === 'configurator') {
      this.performConfiguratorAction(tx, ty);
      return;
    }

    // Default 'place' mode on direct canvas tap:
    // - Tapping empty space, bg layer, or an opposing same-material slab places/merges cleanly
    // - On iPhone touch in AUTO mode with a slab/stair, hold & slide previews exact orientation in real time, releasing places!
    // - Tapping an interactive machine opens Atelier -> Machine Active directly
    // - Holding solid terrain mines smoothly (plus dedicated MINER button is always available)
    const existingId = this.world.getBlockId(tx, ty);
    const existingDef = getBlock(existingId);
    const selectedId = this.inventory.getSelectedBlockId();
    const targetMeta = this.getResolvedPlaceMeta(selectedId, this.hoverLocalX, this.hoverLocalY);
    const mergeFullId = this.getMergeFullBlockAt(tx, ty, selectedId, targetMeta);
    const isEmptyOrFluid = this.controls.layerMode === 'bg' || existingId === ID.AIR || existingDef.shape === 'fluid';
    const isSameSlabForMerge = mergeFullId !== null;

    if (
      pointerType === 'touch' &&
      this.controls.layerMode === 'fg' &&
      this.controls.orientationLock === 'auto' &&
      this.isSmartShapedBlock(selectedId) &&
      (isEmptyOrFluid || isSameSlabForMerge)
    ) {
      // Touch hold-to-preview: slide thumb to choose bottom/top/left/right/quadrant/fusion, release to commit!
      this.touchAimingPlacement = true;
      return;
    }

    if (isEmptyOrFluid || isSameSlabForMerge) {
      this.performPlaceOrInteract(tx, ty);
    } else if (
      existingId === ID.DEPOT ||
      existingId === ID.BASIN ||
      existingId === ID.MECHANICAL_BELT ||
      existingId === ID.MILLSTONE
    ) {
      if (selectedId > 0 && getBlock(selectedId).shape === 'item') {
        this.performPlaceOrInteract(tx, ty);
      } else {
        this.openMachinePanelForTile(tx, ty);
      }
    } else if (this.isInteractiveMachineBlock(existingId)) {
      this.openMachinePanelForTile(tx, ty);
    } else {
      this.pointerStartedOnTerrain = true;
    }
  }

  private handleCanvasPointerMove(sx: number, sy: number): void {
    this.pointerScreenX = sx;
    this.pointerScreenY = sy;
    const tile = this.updateHoverFromScreen(sx, sy);

    if (this.pointerActive && this.controls.toolMode === 'glue') {
      this.applySuperGlue(tile.x, tile.y, true);
    }
  }

  private handleCanvasPointerEnd(cancelled: boolean): void {
    if (
      !cancelled &&
      this.touchAimingPlacement &&
      this.hoverTile &&
      !this.inventory.isModalOpen() &&
      this.player.pilotingId === null
    ) {
      this.performPlaceOrInteract(this.hoverTile.x, this.hoverTile.y);
    }
    this.touchAimingPlacement = false;
    this.pointerActive = false;
    this.pointerStartedOnTerrain = false;
    this.miningTarget = null;
  }

  private triggerPrimaryActionButton(): void {
    if (!this.hoverTile) {
      this.hoverLocalX = this.player.facing >= 0 ? 0.25 : 0.75;
      this.hoverLocalY = 0.75;
    }
    const t = this.getReachTargetTile();
    this.hoverTile = t;
    const mode = this.controls.toolMode;
    if (mode === 'configurator') {
      this.performConfiguratorAction(t.x, t.y);
    } else if (mode === 'place') {
      const existingId = this.world.getBlockId(t.x, t.y);
      if (this.controls.layerMode === 'fg' && this.isInteractiveMachineBlock(existingId)) {
        this.openMachinePanelForTile(t.x, t.y);
      } else {
        this.performPlaceOrInteract(t.x, t.y);
      }
    } else {
      this.triggerModeAt(t.x, t.y);
    }
  }

  private triggerModeAt(tx: number, ty: number): void {
    const dist = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.9));
    if (dist > this.getPlayerReach()) {
      this.showToast('Trop loin ! Approchez-vous ou équipez l\'Extendo Grip.', true);
      return;
    }

    const mode = this.controls.toolMode;
    if (mode === 'place') {
      this.performPlaceOrInteract(tx, ty);
    } else if (mode === 'wrench') {
      this.performWrenchAction(tx, ty);
    } else if (mode === 'glue') {
      this.applySuperGlue(tx, ty, false);
    } else if (mode === 'configurator') {
      this.performConfiguratorAction(tx, ty);
    }
  }

  private performConfiguratorAction(tx: number, ty: number): void {
    const dist = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.9));
    if (dist > this.getPlayerReach()) {
      this.showToast('Trop loin pour configurer ce bloc.', true);
      return;
    }
    const id = this.world.getBlockId(tx, ty);
    if (id === ID.AIR) {
      this.openAtelierMachine('mekanism');
      return;
    }
    const def = getBlock(id);
    this.sfx.wrench();
    if (this.isInteractiveMachineBlock(id) || def.category !== 'natural') {
      this.openMachinePanelForTile(tx, ty);
      return;
    }
    this.showToast(`Configurateur : ${def.name} (#${def.id})`);
  }

  private openMachinePanelForTile(tx: number, ty: number): void {
    const id = this.world.getBlockId(tx, ty);
    const def = getBlock(id);
    this.inspectedMachineTile = { x: tx, y: ty };

    if (id === ID.CRAFTING_TABLE) {
      this.inventory.openAtelierTab('craft');
      return;
    }
    if (
      def.key === 'me_grid' ||
      def.key === 'me_crafting_grid' ||
      def.key === 'me_fluid_grid' ||
      def.key === 'rs_grid' ||
      def.key === 'rs_crafting_grid' ||
      def.key === 'rs_fluid_grid' ||
      def.key === 'qio_dashboard'
    ) {
      this.openAtelierMachine('storage');
      return;
    }
    if (
      def.storage?.role === 'spatial' ||
      def.storage?.role === 'crafter' ||
      def.key === 'me_pattern_grid' ||
      def.key === 'me_pattern_access_terminal' ||
      def.key === 'rs_pattern_grid'
    ) {
      this.openAtelierMachine('autocraft');
      return;
    }
    this.openAtelierMachine('context');
  }

  private openAtelierMachine(subTab: MachineSubTab): void {
    this.activeMachineSubTab = subTab;
    this.inventory.openAtelierTab('machine');
    this.switchMachineSubTab(subTab);
  }

  private performPlaceOrInteract(tx: number, ty: number): void {
    if (this.placeCooldown > 0) return;
    if (ty < 1 || ty >= WORLD_HEIGHT - 2) return;

    const dist = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.9));
    if (dist > this.getPlayerReach()) {
      this.showToast('Trop loin pour poser ce bloc.', true);
      return;
    }

    const selectedId = this.inventory.getSelectedBlockId();
    if (selectedId <= 0) {
      this.showToast('Sélectionnez un bloc dans la barre rapide.', true);
      return;
    }

    const existingId = this.world.getBlockId(tx, ty);
    const selDef = getBlock(selectedId);

    // Drop processed ingots / ores directly onto Create Depots, Belts, Basins, Millstones!
    if (
      selDef.shape === 'item' ||
      existingId === ID.DEPOT ||
      existingId === ID.BASIN ||
      existingId === ID.MECHANICAL_BELT ||
      existingId === ID.MILLSTONE
    ) {
      if (
        existingId === ID.DEPOT ||
        existingId === ID.BASIN ||
        existingId === ID.MECHANICAL_BELT ||
        existingId === ID.MILLSTONE
      ) {
        if (this.inventory.consumeSelected(1)) {
          this.kinetics.spawnBeltItem(tx + 0.5, ty + 0.2, selectedId, 1);
          this.sfx.place();
          this.placeCooldown = 0.16;
          return;
        }
      }
      if (selDef.shape === 'item') {
        if (this.inventory.consumeSelected(1)) {
          this.kinetics.spawnBeltItem(tx + 0.5, ty + 0.3, selectedId, 1);
          this.sfx.place();
          this.placeCooldown = 0.16;
        }
        return;
      }
    }

    // Place on Background Wall Layer
    if (this.controls.layerMode === 'bg') {
      if (this.inventory.consumeSelected(1)) {
        this.world.setBgBlock(tx, ty, selectedId, true);
        this.sfx.place();
        this.placeCooldown = 0.12;
      }
      return;
    }

    // Foreground placement (smart sub-cell orientation & double-slab fusion)
    const targetMeta = this.getResolvedPlaceMeta(selectedId, this.hoverLocalX, this.hoverLocalY);

    // Double-slab fusion: placing an opposing horizontal or vertical slab of the same material merges into 1 full block
    const mergeFullId = this.getMergeFullBlockAt(tx, ty, selectedId, targetMeta);
    if (mergeFullId !== null) {
      if (this.wouldBlockOverlapPlayer(tx, ty, mergeFullId, 0)) return;
      if (this.inventory.consumeSelected(1)) {
        const mergeBit = selDef.shape === 'hslab' ? MERGED_HSLAB_BIT : MERGED_VSLAB_BIT;
        this.world.setBlock(tx, ty, mergeFullId, mergeBit, true);
        this.sfx.place();
        this.placeCooldown = 0.14;
        for (let i = 0; i < 6; i++) {
          this.kinetics.emitParticle(
            tx + 0.5 + (Math.random() - 0.5) * 0.7,
            ty + 0.5 + (Math.random() - 0.5) * 0.7,
            '#74f2ff',
            (Math.random() - 0.5) * 1.6,
            -1.1 - Math.random() * 0.8,
            0.32,
            3,
          );
        }
        this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
        this.showToast(`Fusion : ${getBlock(mergeFullId).name} (rend 2 dalles au minage)`);
      }
      return;
    }

    const existingDef = getBlock(existingId);
    if (existingId !== ID.AIR && existingDef.shape !== 'fluid') return;

    if (this.wouldBlockOverlapPlayer(tx, ty, selectedId, targetMeta)) return;

    const meta = selDef.shape === 'fluid' ? 7 << 3 : targetMeta & 3;
    if (this.inventory.consumeSelected(1)) {
      this.world.setBlock(tx, ty, selectedId, meta, true);
      this.sfx.place();
      this.placeCooldown = 0.12;
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
    }
  }

  private performWrenchAction(tx: number, ty: number): void {
    const id = this.world.getBlockId(tx, ty);
    if (id === ID.AIR) return;
    const def = getBlock(id);

    // 1. Airship Helm / Aeronautics Physics Assembler -> Assemble!
    if (def.contraption?.isHelm || def.contraption?.isAssembler) {
      this.assembleVehicleAt(tx, ty);
      return;
    }

    // 1b. Mekanism Teleporter
    if (id === this.mekanism.ids.MEK_TELEPORTER) {
      const others = this.mekanism.stats.teleporters.filter((tp) => tp.x !== tx || tp.y !== ty);
      if (others.length > 0) {
        const dest = others[0];
        this.player.x = dest.x + 0.5;
        this.player.y = dest.y;
        this.player.vx = 0;
        this.player.vy = 0;
        this.sfx.launch();
        this.showToast(`Téléporté vers (${dest.x}, ${96 - dest.y}) !`);
      } else {
        this.showToast('Placez un 2e Téléporteur Mekanism pour activer la liaison.', true);
      }
      return;
    }

    // 1c. Mekanism Cardboard Box
    if (id === this.mekanism.ids.CARDBOARD_BOX && this.mekanism.packedBox) {
      this.world.setBlock(tx, ty, this.mekanism.packedBox.blockId, this.mekanism.packedBox.meta, true);
      this.showToast(`Déballé : ${getBlock(this.mekanism.packedBox.blockId).name}`);
      this.mekanism.packedBox = null;
      this.sfx.place();
      return;
    }
    if (this.inventory.getSelectedBlockId() === this.mekanism.ids.CARDBOARD_BOX && def.hardness >= 0) {
      this.mekanism.packedBox = { blockId: id, meta: this.world.getMeta(tx, ty) };
      this.world.setBlock(tx, ty, this.mekanism.ids.CARDBOARD_BOX, 0, true);
      this.showToast(`Emballé dans une Boîte en Carton : ${def.name}`);
      this.sfx.wrench();
      return;
    }

    // 1d. Mekanism Tier Installers
    const selId = this.inventory.getSelectedBlockId();
    if (def.mekanism?.role === 'machine') {
      const tierMap: Record<number, number> = {
        [this.mekanism.ids.BASIC_TIER_INSTALLER]: this.mekanism.ids.BASIC_FACTORY,
        [this.mekanism.ids.ADVANCED_TIER_INSTALLER]: this.mekanism.ids.ADVANCED_FACTORY,
        [this.mekanism.ids.ELITE_TIER_INSTALLER]: this.mekanism.ids.ELITE_FACTORY,
        [this.mekanism.ids.ULTIMATE_TIER_INSTALLER]: this.mekanism.ids.ULTIMATE_FACTORY,
      };
      const targetFactory = tierMap[selId];
      if (targetFactory && this.inventory.consumeSelected(1)) {
        this.world.setBlock(tx, ty, targetFactory, 0, true);
        this.sfx.launch();
        this.showToast(`Machine améliorée en ${getBlock(targetFactory).name} !`);
        return;
      }
    }

    // 1e. ME/RS & Mekanism Interactive Blocks -> Open Atelier Machine Tab!
    if (
      def.storage?.role === 'terminal' ||
      def.storage?.role === 'inscriber' ||
      def.storage?.role === 'spatial' ||
      def.storage?.role === 'controller'
    ) {
      this.inspectedMachineTile = { x: tx, y: ty };
      this.openAtelierMachine(def.storage.role === 'spatial' ? 'autocraft' : 'storage');
      this.sfx.wrench();
      return;
    }
    if (def.mekanism?.role === 'reactor' || def.mekanism?.role === 'miner' || def.mekanism?.role === 'multiblock') {
      this.inspectedMachineTile = { x: tx, y: ty };
      this.openAtelierMachine('mekanism');
      this.sfx.wrench();
      return;
    }

    // 2. Toggleable Create components (Clutch, Gearshift, Hand Crank, Blaze Burner)
    if (def.kinetic?.toggleable) {
      const m = this.world.getMeta(tx, ty);
      const toggled = m ^ 4;
      this.world.setMeta(tx, ty, toggled);
      this.sfx.wrench();
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
      this.showToast(`${def.name} : ${(toggled & 4) ? 'ACTIVÉ' : 'DÉSACTIVÉ'}`);
      return;
    }

    // 3. Rotate Slabs (Bas<->Haut, Gauche<->Droite), Stairs (4 orientations), Drills, Saws, Lasers, Fans
    if (
      def.shape === 'hslab' ||
      def.shape === 'vslab' ||
      def.shape === 'stairs' ||
      id === ID.MECHANICAL_DRILL ||
      id === ID.MECHANICAL_SAW ||
      def.mekanism?.role === 'laser' ||
      def.key === 'encased_fan' ||
      def.key === 'speed_controller'
    ) {
      const m = this.world.getMeta(tx, ty);
      const isSlab = def.shape === 'hslab' || def.shape === 'vslab';
      const next = isSlab ? (m & ~3) | ((m + 1) & 1) : (m & ~3) | ((m + 1) & 3);
      this.world.setMeta(tx, ty, next);
      this.sfx.wrench();
      if (isSlab || def.shape === 'stairs') {
        this.showToast(`${def.name} → ${getPlacementOrientationLabel(def, next)}`);
      }
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
      return;
    }

    // 4. Instant Wrench Pickup for mod blocks
    if (
      def.category === 'create' ||
      def.category === 'aeronautics' ||
      def.category === 'mekanism' ||
      def.category === 'storage'
    ) {
      this.world.setBlock(tx, ty, ID.AIR, 0, true);
      this.inventory.addItem(id, 1);
      this.sfx.wrench();
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
      this.showToast(`Démonté : ${def.name}`);
    }
  }

  private assembleVehicleAt(tx: number, ty: number): void {
    const ship = ContraptionEntity.assembleFromWorld(this.world, tx, ty, this.nextContraptionId++);
    if (!ship) {
      this.showToast('Impossible d\'assembler le véhicule.', true);
      return;
    }
    this.contraptions.push(ship);
    this.mountContraption(ship);
    this.sfx.launch();
    const kind = ship.hasBorehead ? 'Tunnelier' : ship.hasOffroadWheels ? 'Rover' : 'Dirigeable';
    this.showToast(
      `${kind} assemblé ! (${ship.blocks.length} blocs • Portance ${ship.getLiftPercent()}% • Poussée ${ship.getThrustPercent()}%)`,
    );
  }

  private applySuperGlue(tx: number, ty: number, paintOnly: boolean): void {
    const id = this.world.getBlockId(tx, ty);
    if (id === ID.AIR || id === ID.BEDROCK) return;
    const cur = this.world.getGlue(tx, ty);
    const next = paintOnly ? 1 : cur ? 0 : 1;
    if (cur === next) return;
    this.world.setGlue(tx, ty, next);
    this.sfx.glue();
    for (let i = 0; i < 4; i++) {
      this.kinetics.emitParticle(
        tx + 0.5 + (Math.random() - 0.5) * 0.6,
        ty + 0.5 + (Math.random() - 0.5) * 0.6,
        next ? '#7bf26b' : '#aeb8c4',
        (Math.random() - 0.5) * 1.2,
        -1.0,
        0.4,
        3,
      );
    }
  }

  private dropSelectedOntoWorld(): void {
    const id = this.inventory.getSelectedBlockId();
    if (id <= 0) return;
    if (this.inventory.consumeSelected(1)) {
      this.kinetics.spawnBeltItem(this.player.x + this.player.facing * 0.9, this.player.y - 1.1, id, 1);
      this.sfx.place();
    }
  }

  private mountContraption(ship: ContraptionEntity): void {
    this.player.pilotingId = ship.id;
    this.controls.setPilotingUI(true);
  }

  private toggleActiveShipHover(): void {
    const ship = this.contraptions.find((c) => c.id === this.player.pilotingId);
    if (!ship) return;
    ship.hoverLock = !ship.hoverLock;
    this.showToast(ship.hoverLock ? 'Stabilisateur d\'altitude ACTIVÉ' : 'Stabilisateur DÉSACTIVÉ');
  }

  private toggleActiveShipDrills(): void {
    const ship = this.contraptions.find((c) => c.id === this.player.pilotingId);
    if (!ship) return;
    ship.drillsEnabled = !ship.drillsEnabled;
    this.showToast(ship.drillsEnabled ? 'Foreuses / Machines embarquées ACTIVÉES' : 'Foreuses embarquées EN PAUSE');
  }

  private exitHelmToDeck(): void {
    const ship = this.contraptions.find((c) => c.id === this.player.pilotingId);
    if (ship) {
      this.player.y = ship.y - 0.05;
    }
    this.player.pilotingId = null;
    this.controls.setPilotingUI(false);
    this.showToast('Vous marchez librement sur le pont ! Touchez le Poste de Pilotage pour reprendre les commandes.');
  }

  private disassembleActiveShip(): void {
    const idx = this.contraptions.findIndex((c) => c.id === this.player.pilotingId);
    if (idx < 0) return;
    const ship = this.contraptions[idx];
    const { helmX, helmY } = ship.disassembleToWorld(this.world);
    this.contraptions.splice(idx, 1);
    this.player.pilotingId = null;
    this.player.x = helmX + 0.5;
    this.player.y = helmY;
    this.controls.setPilotingUI(false);
    this.sfx.wrench();
    this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
    this.showToast('Véhicule réintégré proprement dans la grille du monde !');
  }

  private updateMining(dt: number): void {
    const isHoldingMine =
      this.mineButtonHold ||
      (this.pointerActive && this.pointerButton === 0 && this.pointerStartedOnTerrain && this.controls.toolMode === 'place');

    if (!isHoldingMine || this.inventory.isModalOpen() || this.player.pilotingId !== null) {
      this.miningTarget = null;
      return;
    }

    const t = this.pointerActive && this.pointerStartedOnTerrain
      ? this.screenToWorldTile(this.pointerScreenX, this.pointerScreenY)
      : this.getReachTargetTile();
    this.hoverTile = t;
    const dist = Math.hypot(t.x + 0.5 - this.player.x, t.y + 0.5 - (this.player.y - 0.9));
    if (dist > this.getPlayerReach()) {
      this.miningTarget = null;
      return;
    }

    const miningSpeedMult =
      this.inventory.countItem(this.mekanism.ids.MEKA_TOOL) > 0
        ? 8.0
        : this.inventory.countItem(this.mekanism.ids.ATOMIC_DISASSEMBLER) > 0
          ? 5.0
          : 1.0;

    if (this.controls.layerMode === 'bg') {
      const bgId = this.world.getBgId(t.x, t.y);
      if (bgId === ID.AIR || bgId === ID.BEDROCK) {
        this.miningTarget = null;
        return;
      }
      const def = getBlock(bgId);
      if (!this.miningTarget || this.miningTarget.x !== t.x || this.miningTarget.y !== t.y) {
        this.miningTarget = { x: t.x, y: t.y, progress: 0 };
      }
      this.miningTarget.progress += (dt * miningSpeedMult) / Math.max(0.15, def.hardness * 0.45);
      if (this.miningTarget.progress >= 1) {
        this.world.setBgBlock(t.x, t.y, ID.AIR, true);
        this.inventory.addItem(bgId, 1);
        this.sfx.mine();
        this.miningTarget = null;
      }
      return;
    }

    const id = this.world.getBlockId(t.x, t.y);
    const def = getBlock(id);
    if (id === ID.AIR || def.hardness < 0 || def.shape === 'fluid') {
      this.miningTarget = null;
      return;
    }

    if (!this.miningTarget || this.miningTarget.x !== t.x || this.miningTarget.y !== t.y) {
      this.miningTarget = { x: t.x, y: t.y, progress: 0 };
    }

    this.miningTarget.progress += (dt * miningSpeedMult) / Math.max(0.14, def.hardness * 0.45);
    if (Math.random() < dt * 12) {
      this.kinetics.emitParticle(
        t.x + 0.5 + (Math.random() - 0.5) * 0.6,
        t.y + 0.5 + (Math.random() - 0.5) * 0.6,
        def.color,
        (Math.random() - 0.5) * 2.4,
        -1.8,
        0.38,
        3,
      );
    }

    if (this.miningTarget.progress >= 1) {
      const minedMeta = this.world.getMeta(t.x, t.y);
      this.world.setBlock(t.x, t.y, ID.AIR, 0, true);
      if (id === this.storage.ids.METEORITE_CHEST) {
        this.inventory.addItem(this.storage.ids.PRESS_CALCULATION, 1);
        this.inventory.addItem(this.storage.ids.PRESS_ENGINEERING, 1);
        this.inventory.addItem(this.storage.ids.PRESS_LOGIC, 1);
        this.inventory.addItem(this.storage.ids.PRESS_SILICON, 1);
        this.showToast('Coffre de Météorite ouvert : 4 Presses AE2 obtenues (Calcul, Ingénierie, Logique, Silicium) !');
      } else if (id === this.storage.ids.CERTUS_CLUSTER) {
        this.inventory.addItem(this.storage.ids.CERTUS_CRYSTAL, 4);
      } else if (id === this.storage.ids.CHARGED_CERTUS_ORE) {
        this.inventory.addItem(this.storage.ids.CHARGED_CERTUS, 2);
      } else if ((minedMeta & MERGED_HSLAB_BIT) !== 0) {
        const slabId = getSlabIdForFullBlock(id, 'hslab');
        this.inventory.addItem(slabId ?? (def.dropId ?? id), slabId ? 2 : 1);
      } else if ((minedMeta & MERGED_VSLAB_BIT) !== 0) {
        const slabId = getSlabIdForFullBlock(id, 'vslab');
        this.inventory.addItem(slabId ?? (def.dropId ?? id), slabId ? 2 : 1);
      } else {
        this.inventory.addItem(def.dropId ?? id, 1);
      }
      this.sfx.mine();
      this.miningTarget = null;
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
    }
  }

  // ============================================================================
  // Main 60 FPS Simulation & Render Loop
  // ============================================================================
  private frame(now: number): void {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.fpsFrames++;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.dayTime = (this.dayTime + dt * 0.0022) % 1;

    // Sync contextual orientation lock button (#btn-rotate) with currently selected hotbar block shape
    const selectedId = this.inventory.getSelectedBlockId();
    this.controls.setSelectedShape(selectedId > 0 ? getBlock(selectedId).shape : 'full');

    // 1. Update Active Flying Contraptions / Offroad Rovers / Tunneliers
    const contraptionDeltas = new Map<number, { dx: number; dy: number }>();
    const flightInput = this.controls.getFlightInput();

    for (const ent of this.contraptions) {
      const isPiloted = this.player.pilotingId === ent.id;
      const delta = ent.update(
        this.world,
        dt,
        isPiloted ? flightInput : null,
        (minedId) => {
          if (this.storage.status.online && this.storage.status.quantumLinked) {
            this.storage.deposit(minedId, 1);
          } else {
            this.inventory.addItem(minedId, 1);
          }
        },
        (px, py, col, vx, vy) => {
          this.kinetics.emitParticle(px, py, col, vx, vy, 0.55, 3);
        },
      );
      contraptionDeltas.set(ent.id, delta);

      if (isPiloted) {
        const alt = Math.max(0, 96 - Math.round(ent.y));
        const kind = ent.hasBorehead ? 'TUNNELIER 3×3' : ent.hasOffroadWheels ? 'ROVER OFFROAD' : 'DIRIGEABLE';
        this.controls.updateFlightTelemetry(
          kind,
          alt,
          -ent.vy,
          ent.vx,
          ent.getPitchDeg(),
          ent.totalMass,
          ent.getLiftPercent(),
          ent.hoverLock,
          ent.drillsEnabled,
        );
      }
    }

    // 2. Player Physics + Hydrogen/Armored Jetpack + MekaSuit + Chargepad
    const moveInput = this.inventory.isModalOpen()
      ? { moveX: 0, moveY: 0, jump: false }
      : this.controls.getMoveInput();
    const hasMekaSuit =
      this.inventory.countItem(this.mekanism.ids.MEKASUIT) > 0 ||
      this.inventory.countItem(this.mekanism.ids.MEKASUIT_BODYARMOR) > 0;
    const hasJetpack =
      this.inventory.countItem(this.mekanism.ids.HYDROGEN_JETPACK) > 0 ||
      this.inventory.countItem(this.mekanism.ids.ARMORED_JETPACK) > 0 ||
      hasMekaSuit;

    const feetTile = this.world.getBlockId(Math.floor(this.player.x), Math.floor(this.player.y));
    if (feetTile === this.mekanism.ids.CHARGEPAD && this.mekanism.stats.feStored > 50) {
      this.mekanism.stats.gases.hydrogen = Math.min(12000, this.mekanism.stats.gases.hydrogen + dt * 240);
      this.createExt.backtankAir = Math.min(900, this.createExt.backtankAir + dt * 60);
      if (Math.random() < dt * 10) {
        this.kinetics.emitParticle(this.player.x, this.player.y - 0.2, '#52f09c', (Math.random() - 0.5) * 1.4, -2.0, 0.45, 3);
      }
    }

    if (
      hasJetpack &&
      this.player.pilotingId === null &&
      moveInput.jump &&
      !this.player.onGround &&
      this.mekanism.stats.gases.hydrogen > 1
    ) {
      this.player.vy = Math.max(-7.8, this.player.vy - 39 * dt);
      this.mekanism.stats.gases.hydrogen = Math.max(0, this.mekanism.stats.gases.hydrogen - dt * 12);
      if (Math.random() < dt * 22) {
        this.kinetics.emitParticle(
          this.player.x + (Math.random() - 0.5) * 0.35,
          this.player.y - 0.3,
          hasMekaSuit ? '#c459f0' : '#62e0ff',
          (Math.random() - 0.5) * 1.2,
          2.8,
          0.35,
          3,
        );
      }
    }

    stepPlayerPhysics(
      this.player,
      this.world,
      this.contraptions,
      contraptionDeltas,
      hasMekaSuit ? { ...moveInput, moveX: Math.max(-1, Math.min(1, moveInput.moveX * 1.35)) } : moveInput,
      dt,
    );

    // 3. Mining & Continuous Placement (suppressed during touch hold-to-preview so release commits exact sub-cell pose)
    this.updateMining(dt);
    if (
      this.primaryActionHold &&
      this.controls.toolMode === 'place' &&
      !this.inventory.isModalOpen() &&
      this.player.pilotingId === null
    ) {
      const t = this.getReachTargetTile();
      this.performPlaceOrInteract(t.x, t.y);
    } else if (
      this.pointerActive &&
      !this.pointerStartedOnTerrain &&
      !this.touchAimingPlacement &&
      this.controls.toolMode === 'place' &&
      !this.inventory.isModalOpen() &&
      this.player.pilotingId === null
    ) {
      const t = this.updateHoverFromScreen(this.pointerScreenX, this.pointerScreenY);
      const ex = this.world.getBlockId(t.x, t.y);
      const tMeta = this.getResolvedPlaceMeta(selectedId, this.hoverLocalX, this.hoverLocalY);
      const canMerge = this.getMergeFullBlockAt(t.x, t.y, selectedId, tMeta) !== null;
      if (this.controls.layerMode === 'bg' || ex === ID.AIR || getBlock(ex).shape === 'fluid' || canMerge) {
        this.performPlaceOrInteract(t.x, t.y);
      }
    }

    // 4. Unified Industrial Chain: Create Kinetics + Belts -> Mekanism x2..x5 & ME/RS Interfaces!
    this.kinetics.update(this.world, dt, this.player.x, this.player.y, (id, count) => {
      this.inventory.addItem(id, count);
    });
    this.createExt.update(
      this.world,
      this.kinetics,
      dt,
      this.player.x,
      this.player.y,
      this.inventory.countItem(this.createExt.ids.BACKTANK) > 0,
      (wx, wy, itemBlockId, count) => {
        const targetId = this.world.getBlockId(wx, wy);
        if (
          targetId === this.storage.ids.ME_INTERFACE ||
          targetId === this.storage.ids.IMPORT_BUS ||
          targetId === this.storage.ids.RS_INTERFACE ||
          targetId === this.storage.ids.RS_IMPORTER ||
          targetId === this.mekanism.ids.QIO_IMPORTER
        ) {
          this.storage.deposit(itemBlockId, count);
          this.kinetics.emitParticle(wx + 0.5, wy + 0.3, '#62e0ff', 0, -1.5, 0.4, 3);
          return true;
        }
        const processed = this.mekanism.tryProcessCreateBeltItem(targetId, itemBlockId, count);
        if (processed) {
          if (this.storage.status.online) this.storage.deposit(processed.outId, processed.outCount);
          else this.inventory.addItem(processed.outId, processed.outCount);
          this.kinetics.emitParticle(wx + 0.5, wy + 0.3, '#4ce067', 0, -1.8, 0.45, 3);
          return true;
        }
        return false;
      },
    );
    this.mekanism.update(
      this.world,
      this.kinetics,
      dt,
      this.player.x,
      this.player.y,
      this.dayTime,
      (oreId, cnt) => {
        if (this.storage.status.online) this.storage.deposit(oreId, cnt);
        else this.inventory.addItem(oreId, cnt);
      },
    );
    this.storage.update(this.world, this.kinetics, dt, this.player.x, this.player.y, this.mekanism.stats.feStored);

    // 5. Cellular Fluid Physics (6 Hz)
    this.fluidAccum += dt;
    if (this.fluidAccum >= 0.16) {
      this.fluidAccum = 0;
      this.world.stepFluids(this.player.x, this.player.y, 24);
    }

    // 6. Smooth Camera Tracking
    const targetCamX = this.player.x;
    const targetCamY = this.player.y - 1.5;
    const camLerp = Math.min(1, dt * 8.5);
    this.cameraX += (targetCamX - this.cameraX) * camLerp;
    this.cameraY += (targetCamY - this.cameraY) * camLerp;

    // 7. Render World, Parallax Sky, Smart Ghost Preview, Network Badges & Animated Player
    const ghostTile = this.hoverTile ?? this.getReachTargetTile();
    const ghostMeta = selectedId > 0 ? this.getResolvedPlaceMeta(selectedId, this.hoverLocalX, this.hoverLocalY) : 0;
    const ghostMergeBlockId =
      selectedId > 0 ? this.getMergeFullBlockAt(ghostTile.x, ghostTile.y, selectedId, ghostMeta) : null;
    const canPlaceGhost = this.controls.toolMode === 'place' && this.canPlaceAt(ghostTile.x, ghostTile.y, ghostMeta);
    const ghostLabel =
      selectedId > 0 && this.isSmartShapedBlock(selectedId)
        ? getPlacementOrientationLabel(getBlock(selectedId), ghostMeta, ghostMergeBlockId !== null)
        : undefined;
    const miningActive = Boolean(this.miningTarget && this.miningTarget.progress > 0);

    this.renderer.render(
      this.ctx,
      this.viewportW,
      this.viewportH,
      this.world,
      this.kinetics,
      this.contraptions,
      this.player,
      {
        cameraX: this.cameraX,
        cameraY: this.cameraY,
        zoom: this.controls.zoom,
        dayTime: this.dayTime,
        hoverTile: this.hoverTile,
        miningTarget: this.miningTarget,
        miningActive,
        canPlaceGhost,
        ghostMergeBlockId,
        ghostLabel,
        orientationAuto: this.controls.orientationLock === 'auto',
        toolMode: this.controls.toolMode,
        gogglesOn: this.gogglesOn,
        layerMode: this.controls.layerMode,
        placeMeta: ghostMeta,
        selectedBlockId: selectedId,
        networkHud: {
          feStored: this.mekanism.stats.feStored,
          feCapacity: this.mekanism.stats.feCapacity,
          channelsUsed: this.storage.status.channelsUsed,
          channelsMax: this.storage.status.channelsMax,
          channelModeAE2: this.storage.status.channelModeAE2,
        },
        onRenderModOverlays: (ctx, tilePx, w2x, w2y) => {
          this.createExt.renderOverlay(ctx, tilePx, w2x, w2y);
          this.mekanism.renderOverlay(ctx, tilePx, w2x, w2y);
        },
      },
    );

    // 8. Telemetry & Engineer's Goggles HUD (10 Hz)
    this.hudAccum += dt;
    if (this.hudAccum >= 0.1) {
      this.hudAccum = 0;
      this.updateHud();
    }

    // 9. Periodic Autosave (every 30s)
    this.autosaveAccum += dt;
    if (this.autosaveAccum >= 30) {
      this.autosaveAccum = 0;
      void this.saveNow(true);
    }

    requestAnimationFrame((nextNow) => this.frame(nextNow));
  }

  private updateHud(): void {
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y);
    const biome = this.world.getBiomeAt(px);

    document.getElementById('stat-fps')!.textContent = `${this.currentFps} FPS`;
    document.getElementById('stat-biome')!.textContent = biome.biomeName;
    document.getElementById('stat-coords')!.textContent = `X:${px} Y:${96 - py}`;
    const hour = Math.floor((this.dayTime * 24 + 6) % 24);
    const isDay = hour >= 6 && hour < 20;
    document.getElementById('stat-time')!.textContent = `${isDay ? '☀' : '☾'} ${String(hour).padStart(2, '0')}h00`;

    this.updateGogglesTooltip();
  }

  private updateGogglesTooltip(): void {
    const el = document.getElementById('goggles-tooltip')!;
    if (!this.gogglesOn || this.player.pilotingId !== null || this.inventory.isModalOpen()) {
      el.classList.add('hidden');
      return;
    }

    const t = this.hoverTile ?? this.getReachTargetTile();
    const bId = this.world.getBlockId(t.x, t.y);
    if (bId === ID.AIR) {
      el.classList.add('hidden');
      return;
    }

    const def = getBlock(bId);
    const kNode = this.kinetics.getNode(t.x, t.y);
    const glued = this.world.getGlue(t.x, t.y) === 1;

    if (
      !kNode &&
      def.category !== 'create' &&
      def.category !== 'aeronautics' &&
      def.category !== 'mekanism' &&
      def.category !== 'storage' &&
      !glued
    ) {
      el.classList.add('hidden');
      return;
    }

    el.classList.remove('hidden');
    const uni = getPrimaryUniverse(def);
    document.getElementById('goggles-title')!.textContent = `${def.name} · ${uni.shortLabel}`;
    const badge = document.getElementById('goggles-badge')!;
    const lines: string[] = [];

    if (kNode) {
      badge.textContent = kNode.overstressed ? 'OVERSTRESSED' : `${Math.abs(Math.round(kNode.effectiveRpm))} RPM`;
      badge.classList.toggle('overstressed', kNode.overstressed);
      const dirTxt = kNode.effectiveRpm > 0 ? '↻ Horaire' : kNode.effectiveRpm < 0 ? '↺ Anti-horaire' : '■ Arrêt';
      lines.push(`<div>Rotation : <strong>${Math.round(kNode.effectiveRpm)} RPM</strong> (${dirTxt})</div>`);
      lines.push(`<div>Réseau #${kNode.networkId} : <strong>${kNode.networkUsed} / ${kNode.networkCapacity} SU</strong></div>`);
      if (kNode.statusNote) lines.push(`<div>État : <strong>${kNode.statusNote}</strong></div>`);
    } else if (def.mekanism) {
      const ms = this.mekanism.stats;
      badge.textContent = def.mekanism.tier ? def.mekanism.tier.toUpperCase() : 'FE/J';
      badge.classList.toggle('overstressed', ms.radiationMsv > 10);
      lines.push(`<div>Réseau FE : <strong>${Math.round(ms.feStored).toLocaleString()} / ${ms.feCapacity.toLocaleString()} FE</strong></div>`);
      if (def.mekanism.fePerTick) {
        lines.push(`<div>Flux : <strong>${def.mekanism.fePerTick > 0 ? '+' : ''}${def.mekanism.fePerTick} FE/t</strong></div>`);
      }
      if (def.mekanism.role === 'reactor') {
        lines.push(`<div>Temp : <strong>${Math.round(ms.fissionTempK)} K</strong> · Rad : <strong>${ms.radiationMsv.toFixed(1)} mSv</strong></div>`);
      }
    } else if (def.storage) {
      const ss = this.storage.status;
      badge.textContent = ss.channelsOverloaded ? 'SATURÉ' : 'ME / RS';
      badge.classList.toggle('overstressed', ss.channelsOverloaded);
      lines.push(`<div>Stockage : <strong>${ss.usedBytes.toLocaleString()} / ${ss.totalBytes.toLocaleString()} B</strong></div>`);
      lines.push(`<div>Canaux : <strong>${ss.channelsUsed} / ${ss.channelsMax}</strong> (${ss.channelModeAE2 ? 'AE2 ON' : 'RS Libre'})</div>`);
    } else {
      badge.textContent = glued ? 'COLLÉ' : uni.shortLabel;
      badge.classList.remove('overstressed');
      if (def.contraption?.isHelm || def.contraption?.isAssembler) {
        lines.push(`<div><strong>Clé (🔧)</strong> : Assembler · <strong>Tap</strong> : Inspecter</div>`);
      }
      if (def.contraption?.lift) lines.push(`<div>Portance : <strong>+${def.contraption.lift}</strong></div>`);
      if (def.contraption?.thrust) lines.push(`<div>Poussée : <strong>+${def.contraption.thrust}</strong></div>`);
      lines.push(`<div>Masse : <strong>${def.mass}t</strong> ${glued ? '· Super Glue' : ''}</div>`);
    }

    document.getElementById('goggles-body')!.innerHTML = lines.join('');
  }

  private toggleGoggles(): void {
    this.gogglesOn = !this.gogglesOn;
    const btn = document.getElementById('btn-goggles')!;
    btn.classList.toggle('active', this.gogglesOn);
    btn.setAttribute('aria-pressed', String(this.gogglesOn));
    this.showToast(this.gogglesOn ? 'Overlay Réseaux & Lunettes ACTIVÉS (RPM / FE / AE2)' : 'Overlay Réseaux DÉSACTIVÉ');
  }

  private onModeChange(mode: ToolMode): void {
    const names: Record<ToolMode, string> = {
      place: 'Mode Construction (▣ POSER)',
      wrench: 'Clé à molette Create (🔧) — Retouchez pour revenir à POSER',
      glue: 'Super Glue (🧪) — Touchez ou glissez pour coller des blocs',
      configurator: 'Configurateur (⚙) — Touchez une machine pour l\'inspecter',
    };
    this.showToast(names[mode]);
  }

  private onLayerToggle(layer: LayerMode): void {
    this.showToast(layer === 'fg' ? 'Calque : Blocs Avant' : 'Calque : Murs de Fond (Intérieurs)');
  }

  private flashSaveButton(): void {
    const btn = document.getElementById('btn-save');
    if (!btn) return;
    btn.textContent = '✓';
    btn.classList.add('save-ok');
    if (this.saveFlashTimer !== null) window.clearTimeout(this.saveFlashTimer);
    this.saveFlashTimer = window.setTimeout(() => {
      btn.textContent = '💾';
      btn.classList.remove('save-ok');
      this.saveFlashTimer = null;
    }, 1300);
  }

  private async saveNow(silent = false): Promise<void> {
    const backend = await saveWorldState({
      version: 1,
      savedAt: Date.now(),
      seedStr: this.world.seedStr,
      dayTime: this.dayTime,
      player: {
        x: this.player.x,
        y: this.player.y,
        facing: this.player.facing,
        pilotingId: this.player.pilotingId,
      },
      selectedSlot: this.inventory.selectedSlot,
      inventory: this.inventory.slots,
      chunks: this.world.exportModifiedChunks(),
      contraptions: this.contraptions.map((c) => c.serialize()),
      mods: {
        mekanism: this.mekanism.serialize(),
        storage: this.storage.serialize(),
      },
    });
    if (!silent) {
      this.flashSaveButton();
      this.showToast(`Monde sauvegardé (${backend === 'indexeddb' ? 'IndexedDB' : 'localStorage'})`);
    }
  }

  private syncAe2ChannelButtons(): void {
    const on = this.storage.status.channelModeAE2;
    const menuBtn = document.getElementById('btn-menu-ae2-channels');
    if (menuBtn) {
      menuBtn.textContent = `Mode Canaux AE2 : ${on ? 'ON' : 'OFF'}`;
      menuBtn.classList.toggle('active-toggle', on);
    }
  }

  private bindTopHudAndMenu(): void {
    document.getElementById('btn-save')!.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.saveNow(false);
    });

    document.getElementById('btn-goggles')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleGoggles();
    });

    document.getElementById('btn-zoom')!.addEventListener('click', (e) => {
      e.stopPropagation();
      const z = this.controls.cycleZoomPreset();
      this.showToast(`Zoom caméra : ${z.toFixed(2)}×`);
    });

    const modalMenu = document.getElementById('modal-menu')!;
    document.getElementById('btn-menu')!.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = modalMenu.classList.contains('hidden');
      this.inventory.closeAllModals();
      if (open) {
        this.syncAe2ChannelButtons();
        modalMenu.classList.remove('hidden');
      }
    });
    document.getElementById('btn-close-menu')!.addEventListener('click', () => modalMenu.classList.add('hidden'));

    document.getElementById('btn-menu-save')!.addEventListener('click', () => {
      void this.saveNow(false);
      modalMenu.classList.add('hidden');
    });

    document.getElementById('btn-menu-ae2-channels')!.addEventListener('click', () => {
      const enabled = this.storage.toggleChannelMode();
      this.syncAe2ChannelButtons();
      this.showToast(enabled ? 'Mode Canaux AE2 ACTIVÉ (8 ch / 32 ch Dense)' : 'Mode Canaux AE2 DÉSACTIVÉ (RS Libre)');
    });

    document.getElementById('btn-menu-open-ponder')!.addEventListener('click', () => {
      modalMenu.classList.add('hidden');
      this.inventory.openAtelierTab('ponder');
    });

    document.getElementById('btn-menu-new-world')!.addEventListener('click', async () => {
      const seedInput = (document.getElementById('input-seed') as HTMLInputElement).value.trim() || `create-${Date.now()}`;
      await clearWorldState();
      this.world = new World(seedInput);
      this.contraptions = [];
      this.kinetics = new KineticNetworkManager();
      this.mekanism = new MekanismEngine();
      this.storage = new DigitalStorageEngine();
      this.renderer.invalidateAll();
      this.controls.setPilotingUI(false);
      this.inventory.giveStarterEngineerKit();
      this.setupFreshStarterWorld();
      this.syncAe2ChannelButtons();
      modalMenu.classList.add('hidden');
      this.showToast(`Nouveau monde généré (seed: ${seedInput})`);
    });

    document.getElementById('btn-menu-demo-factory')!.addEventListener('click', () => {
      const fx = Math.floor(this.player.x) + 5;
      this.world.buildDemoFactory(fx);
      const fy = this.world.getSurfaceY(fx);
      this.kinetics.spawnBeltItem(fx + 2.5, fy - 1.2, ID.IRON_INGOT, 4);
      this.kinetics.spawnBeltItem(fx + 5.5, fy - 2.2, ID.COPPER_INGOT, 4);
      this.kinetics.spawnBeltItem(fx + 5.5, fy - 2.2, ID.ZINC_INGOT, 4);
      modalMenu.classList.add('hidden');
      this.showToast('Usine Create (Éolienne, Engrenages ×2, Presse, Mélangeur Laiton, Vapeur) générée !');
    });

    document.getElementById('btn-menu-demo-airship')!.addEventListener('click', () => {
      const ax = Math.floor(this.player.x) + this.player.facing * 7;
      const ay = Math.max(12, Math.floor(this.player.y) - 5);
      this.world.buildDemoAirship(ax, ay);
      this.controls.setToolMode('wrench');
      modalMenu.classList.add('hidden');
      this.showToast('Dirigeable prêt ! Touchez le Poste de Pilotage avec la Clé (🔧) pour décoller !');
    });

    document.getElementById('btn-menu-demo-rover')!.addEventListener('click', () => {
      const rx = Math.floor(this.player.x) + this.player.facing * 7;
      const ry = this.world.getSurfaceY(rx) - 2;
      buildDemoTunnelRover(this.world, rx, ry);
      this.controls.setToolMode('wrench');
      modalMenu.classList.add('hidden');
      this.showToast('Rover Tunnelier prêt ! Clé à molette (🔧) sur l\'Assembleur Physique pour conduire & forer !');
    });

    document.getElementById('btn-menu-demo-mek')!.addEventListener('click', () => {
      const mx = Math.floor(this.player.x) + 5;
      this.mekanism.buildDemoMekanismLab(this.world, mx);
      modalMenu.classList.add('hidden');
      this.showToast('Labo Mekanism (Solaire, Cube Ultime, Usine ×9, Digital Miner, Fission, Laser) généré !');
    });

    document.getElementById('btn-menu-demo-me')!.addEventListener('click', () => {
      const sx = Math.floor(this.player.x) + 5;
      this.storage.buildDemoStorageRoom(this.world, sx);
      modalMenu.classList.add('hidden');
      this.showToast('Salle ME/RS + Pylônes Spatiaux AE2 + Crafter Netherite générée !');
    });

    document.getElementById('btn-menu-demo-meteor')!.addEventListener('click', () => {
      const cx = Math.floor(this.player.x) + this.player.facing * 12;
      this.world.stampSkystoneMeteorite(cx, this.world.getSurfaceY(cx));
      modalMenu.classList.add('hidden');
      this.showToast('Météorite en Skystone générée ! Minez son coffre central pour obtenir les 4 Presses AE2 !');
    });

    // Populate 8 Biome Teleport Buttons
    const tpGrid = document.getElementById('biome-tp-grid')!;
    tpGrid.innerHTML = '';
    for (const bId of BIOME_ORDER) {
      const info = BIOME_CATALOG[bId];
      const btn = document.createElement('button');
      btn.className = 'btn-iron';
      btn.textContent = info.name;
      btn.addEventListener('click', () => this.teleportToBiome(bId));
      tpGrid.appendChild(btn);
    }
  }

  // ============================================================================
  // Unified Atelier -> Machine Active Tab (Context Inspector + ME/RS + Mekanism)
  // ============================================================================
  private bindAtelierMachineTab(): void {
    document.querySelectorAll<HTMLElement>('#machine-subtabs .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const sub = (chip.dataset.mtab as MachineSubTab) || 'context';
        this.switchMachineSubTab(sub);
      });
    });

    document.getElementById('me-search')?.addEventListener('input', () => this.renderMachineTab());

    document.getElementById('btn-me-deposit-all')?.addEventListener('click', () => {
      let moved = 0;
      for (let i = 8; i < this.inventory.slots.length; i++) {
        const s = this.inventory.slots[i];
        if (s.blockId > 0 && s.count > 0) {
          this.storage.deposit(s.blockId, s.count);
          moved += s.count;
          s.blockId = 0;
          s.count = 0;
        }
      }
      this.inventory.renderHotbar();
      this.renderMachineTab();
      this.showToast(moved > 0 ? `Déposé ${moved} items du sac dans le réseau ME/RS !` : 'Sac (hors hotbar) déjà vide.');
    });

    document.getElementById('btn-spatial-capture')?.addEventListener('click', () => {
      const res = this.storage.captureSpatialRoom(this.world, Math.floor(this.player.x), Math.floor(this.player.y) - 2);
      if (res.ok) this.showToast(`Cellule Spatiale AE2 : ${res.count} blocs capturés !`);
      else this.showToast('Aucun bloc à capturer dans cette zone.', true);
      this.renderMachineTab();
    });

    document.getElementById('btn-spatial-deploy')?.addEventListener('click', () => {
      const res = this.storage.deploySpatialRoom(this.world, Math.floor(this.player.x), Math.floor(this.player.y) - 2);
      if (res.ok) this.showToast(`Salle Spatiale redéployée (${res.count} blocs) !`);
      else this.showToast('Cellule Spatiale vide — capturez d\'abord une salle !', true);
      this.renderMachineTab();
    });
  }

  private switchMachineSubTab(sub: MachineSubTab): void {
    this.activeMachineSubTab = sub;
    document.querySelectorAll<HTMLElement>('#machine-subtabs .filter-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.mtab === sub);
    });
    document.querySelectorAll<HTMLElement>('#tab-machine .machine-subpane').forEach((p) => {
      p.classList.toggle('active', p.id === `mtab-${sub}`);
    });
    this.renderMachineTab();
  }

  private renderMachineTab(): void {
    if (this.activeMachineSubTab === 'context') {
      this.renderActiveMachineContext();
    } else if (this.activeMachineSubTab === 'storage') {
      this.renderMeStorageSubPane();
    } else if (this.activeMachineSubTab === 'autocraft') {
      this.renderAutocraftSpatialSubPane();
    } else if (this.activeMachineSubTab === 'mekanism') {
      this.renderMekanismSubPane();
    }
  }

  private renderActiveMachineContext(): void {
    const panel = document.getElementById('active-machine-panel');
    if (!panel) return;
    panel.innerHTML = '';

    const tile = this.inspectedMachineTile ?? this.hoverTile ?? this.getReachTargetTile();
    const bId = this.world.getBlockId(tile.x, tile.y);
    if (bId === ID.AIR) {
      panel.innerHTML = `
        <div class="tech-card">
          <h3>Aucune machine sélectionnée</h3>
          <p class="tech-dim">Touchez une machine posée dans le monde (Infuseur, Broyeur, Digital Miner, Réacteur Fission/Fusion, Controller ME/RS, Baie à Disques, Inscriber AE2, Presse Create, Assembleur Aeronautics) ou utilisez les onglets ci-dessus.</p>
        </div>
      `;
      return;
    }

    const def = getBlock(bId);
    const uni = getPrimaryUniverse(def);
    const kNode = this.kinetics.getNode(tile.x, tile.y);

    // Hero Header with Block Icon
    const hero = document.createElement('div');
    hero.className = 'machine-hero';
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 32;
    drawBlockIconToCanvas(cv, bId, this.world.getMeta(tile.x, tile.y));
    hero.appendChild(cv);

    const hMeta = document.createElement('div');
    hMeta.className = 'machine-hero-meta';
    hMeta.innerHTML = `<h3>${def.name}</h3><p>${uni.label} · Position (${tile.x}, ${96 - tile.y}) · ID #${def.id}</p>`;
    hero.appendChild(hMeta);
    panel.appendChild(hero);

    // Live Telemetry Stats Grid
    const stats = document.createElement('div');
    stats.className = 'machine-stat-grid';

    if (kNode) {
      stats.innerHTML = `
        <div class="machine-stat-box"><div class="lbl">Vitesse</div><div class="val">${Math.round(kNode.effectiveRpm)} RPM</div></div>
        <div class="machine-stat-box"><div class="lbl">Réseau #${kNode.networkId}</div><div class="val">${kNode.networkUsed} / ${kNode.networkCapacity} SU</div></div>
        <div class="machine-stat-box"><div class="lbl">Statut</div><div class="val" style="color:${kNode.overstressed ? '#ff8f87' : '#54d17a'}">${kNode.overstressed ? 'SURCHARGE' : 'ACTIF'}</div></div>
      `;
    } else if (def.mekanism) {
      const ms = this.mekanism.stats;
      stats.innerHTML = `
        <div class="machine-stat-box"><div class="lbl">Énergie Réseau</div><div class="val">${Math.round(ms.feStored).toLocaleString()} FE</div></div>
        <div class="machine-stat-box"><div class="lbl">Tier / Rôle</div><div class="val">${(def.mekanism.tier || def.mekanism.role).toUpperCase()}</div></div>
        <div class="machine-stat-box"><div class="lbl">Flux</div><div class="val">${def.mekanism.fePerTick ? `${def.mekanism.fePerTick > 0 ? '+' : ''}${def.mekanism.fePerTick} FE/t` : 'Sync'}</div></div>
      `;
    } else if (def.storage) {
      const ss = this.storage.status;
      stats.innerHTML = `
        <div class="machine-stat-box"><div class="lbl">Stockage ME/RS</div><div class="val">${ss.usedBytes.toLocaleString()} / ${ss.totalBytes.toLocaleString()} B</div></div>
        <div class="machine-stat-box"><div class="lbl">Canaux</div><div class="val">${ss.channelsUsed} / ${ss.channelsMax}</div></div>
        <div class="machine-stat-box"><div class="lbl">Autocraft CPUs</div><div class="val">${ss.craftingCpus} CPU</div></div>
      `;
    } else if (def.contraption) {
      stats.innerHTML = `
        <div class="machine-stat-box"><div class="lbl">Masse Bloc</div><div class="val">${def.mass} t</div></div>
        <div class="machine-stat-box"><div class="lbl">Portance</div><div class="val">+${def.contraption.lift ?? 0}</div></div>
        <div class="machine-stat-box"><div class="lbl">Poussée</div><div class="val">+${def.contraption.thrust ?? 0}</div></div>
      `;
    } else {
      stats.innerHTML = `
        <div class="machine-stat-box"><div class="lbl">Dureté</div><div class="val">${def.hardness}</div></div>
        <div class="machine-stat-box"><div class="lbl">Luminosité</div><div class="val">${def.light}</div></div>
        <div class="machine-stat-box"><div class="lbl">Super Glue</div><div class="val">${this.world.getGlue(tile.x, tile.y) ? 'COLLÉ' : 'Non'}</div></div>
      `;
    }
    panel.appendChild(stats);

    // Helper for 1-tap tactile machine recipes
    const renderMachineOpsCard = (
      title: string,
      subtitle: string,
      ops: Array<{
        label: string;
        feCost: number;
        inputs: Array<{ blockId: number; count: number }>;
        outId: number;
        outCount: number;
      }>,
    ) => {
      const card = document.createElement('div');
      card.className = 'tech-card';
      card.innerHTML = `<h3>${title}</h3><div class="tech-dim">${subtitle}</div>`;
      const list = document.createElement('div');
      list.className = 'craft-list';
      for (const op of ops) {
        const hasItems = op.inputs.every((i) => this.inventory.countItem(i.blockId) >= i.count);
        const hasFe = this.mekanism.stats.feStored >= op.feCost;
        const can = hasItems && hasFe;
        const row = document.createElement('div');
        row.className = `craft-card${can ? ' craftable' : ''}`;
        const left = document.createElement('div');
        left.className = 'craft-left';
        const icv = document.createElement('canvas');
        icv.width = 32;
        icv.height = 32;
        drawBlockIconToCanvas(icv, op.outId, 0);
        left.appendChild(icv);
        const meta = document.createElement('div');
        meta.className = 'craft-meta';
        const reqs = op.inputs
          .map((i) => {
            const own = this.inventory.countItem(i.blockId);
            return `<span class="ing-pill ${own >= i.count ? 'ing-ok' : 'ing-miss'}">${getBlock(i.blockId).name} ${own}/${i.count}</span>`;
          })
          .join('');
        meta.innerHTML = `<div class="craft-title">${op.label} ×${op.outCount}</div><div class="craft-station">Coût : ${op.feCost} FE</div><div class="craft-reqs">${reqs}</div>`;
        left.appendChild(meta);
        const btn = document.createElement('button');
        btn.className = 'btn-brass-sm';
        btn.textContent = 'Traiter';
        btn.disabled = !can;
        btn.addEventListener('click', () => {
          if (this.mekanism.stats.feStored < op.feCost) {
            this.showToast('Énergie FE insuffisante !', true);
            return;
          }
          if (this.inventory.tryTransactItems(op.inputs, op.outId, op.outCount)) {
            this.mekanism.stats.feStored -= op.feCost;
            this.sfx.place();
            this.showToast(`Produit : ${getBlock(op.outId).name} ×${op.outCount}`);
            this.renderActiveMachineContext();
          }
        });
        row.appendChild(left);
        row.appendChild(btn);
        list.appendChild(row);
      }
      card.appendChild(list);
      panel.appendChild(card);
    };

    const mk = this.mekanism.ids;
    const st = this.storage.ids;

    // 1. Dedicated Tactile UI: Metallurgic Infuser
    if (def.key === 'metallurgic_infuser') {
      renderMachineOpsCard(
        'Infuseur Métallurgique — Recettes Tactiles',
        'Consomme vos ressources et l\'énergie FE du réseau en 1 toucher :',
        [
          { label: 'Lingot d\'Acier (Steel)', feCost: 400, inputs: [{ blockId: ID.IRON_INGOT, count: 1 }, { blockId: ID.COAL_ORE, count: 2 }], outId: mk.STEEL_INGOT, outCount: 2 },
          { label: 'Lingot de Bronze', feCost: 300, inputs: [{ blockId: ID.COPPER_INGOT, count: 3 }, { blockId: mk.TIN_INGOT, count: 1 }], outId: mk.BRONZE_INGOT, outCount: 4 },
          { label: 'Alliage Infusé (Rouge)', feCost: 500, inputs: [{ blockId: ID.IRON_INGOT, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], outId: mk.INFUSED_ALLOY, outCount: 2 },
          { label: 'Alliage Renforcé (Violet)', feCost: 900, inputs: [{ blockId: mk.INFUSED_ALLOY, count: 1 }, { blockId: ID.DIAMOND_ORE, count: 1 }], outId: mk.REINFORCED_ALLOY, outCount: 2 },
          { label: 'Alliage Atomique (Rose)', feCost: 1400, inputs: [{ blockId: mk.REINFORCED_ALLOY, count: 1 }, { blockId: mk.REFINED_OBSIDIAN, count: 1 }], outId: mk.ATOMIC_ALLOY, outCount: 2 },
          { label: 'Circuit Contrôle Basique', feCost: 450, inputs: [{ blockId: mk.OSMIUM_INGOT, count: 1 }, { blockId: ID.REDSTONE_ORE, count: 1 }], outId: mk.BASIC_CIRCUIT, outCount: 2 },
        ],
      );
    }

    // 2. Dedicated Tactile UI: Mekanism Crusher / Enrichment / Purification / Injection / x5 / Factories
    if (
      def.key === 'mek_crusher' ||
      def.key === 'enrichment_chamber' ||
      def.key === 'purification_chamber' ||
      def.key === 'chemical_injection_chamber' ||
      def.key === 'chemical_dissolution_chamber' ||
      def.key === 'chemical_washer' ||
      def.key === 'chemical_crystallizer' ||
      def.key.endsWith('_factory')
    ) {
      const mult = Math.min(5, Math.max(2, def.mekanism?.factorySpeed ?? 2));
      const isCrusher = def.key === 'mek_crusher';
      renderMachineOpsCard(
        isCrusher ? 'Broyeur Mekanism — Poussières & Biocarburant' : `Traitement Minerais ×${mult} (${def.name})`,
        isCrusher
          ? 'Broie lingots en poussières fines et matières organiques en biocarburant :'
          : `Multiplicateur actif ×${mult} (compatible tapis Create & Usines parallèles) :`,
        isCrusher
          ? [
              { label: 'Poussière de Fer', feCost: 200, inputs: [{ blockId: ID.IRON_INGOT, count: 1 }], outId: mk.IRON_DUST, outCount: 1 },
              { label: 'Poussière d\'Osmium', feCost: 200, inputs: [{ blockId: mk.OSMIUM_INGOT, count: 1 }], outId: mk.OSMIUM_DUST, outCount: 1 },
              { label: 'Poussière d\'Uranium', feCost: 250, inputs: [{ blockId: mk.URANIUM_INGOT, count: 1 }], outId: mk.URANIUM_DUST, outCount: 1 },
              { label: 'Poussière de Diamant', feCost: 300, inputs: [{ blockId: ID.DIAMOND_ORE, count: 1 }], outId: mk.DIAMOND_DUST, outCount: 2 },
              { label: 'Biocarburant (Bio Fuel)', feCost: 150, inputs: [{ blockId: ID.OAK_LEAVES, count: 2 }], outId: mk.BIO_FUEL, outCount: 4 },
            ]
          : [
              { label: `Fer (×${mult})`, feCost: 350, inputs: [{ blockId: ID.IRON_ORE, count: 1 }], outId: ID.IRON_INGOT, outCount: mult },
              { label: `Cuivre (×${mult})`, feCost: 350, inputs: [{ blockId: ID.COPPER_ORE, count: 1 }], outId: ID.COPPER_INGOT, outCount: mult },
              { label: `Osmium (×${mult})`, feCost: 400, inputs: [{ blockId: mk.OSMIUM_ORE, count: 1 }], outId: mk.OSMIUM_INGOT, outCount: mult },
              { label: `Étain (×${mult})`, feCost: 350, inputs: [{ blockId: mk.TIN_ORE, count: 1 }], outId: mk.TIN_INGOT, outCount: mult },
              { label: `Uranium (×${mult})`, feCost: 450, inputs: [{ blockId: mk.URANIUM_ORE, count: 1 }], outId: mk.URANIUM_INGOT, outCount: mult },
            ],
      );
    }

    // 3. Dedicated Tactile UI: Digital Miner (Filter, Radius, Depth & Visual Area Preview)
    if (def.key === 'digital_miner') {
      const cfg = this.mekanism.minerConfig;
      const card = document.createElement('div');
      card.className = 'tech-card';
      card.innerHTML = `
        <h3>Digital Miner — Configuration Tactile</h3>
        <div class="tech-dim">Rayon : <strong>${cfg.radius} blocs</strong> · Profondeur : <strong>${cfg.depth} blocs</strong> · Statut : <strong>${cfg.running ? 'EN MARCHE' : 'PAUSE'}</strong></div>
      `;

      const filters: Array<[DigitalMinerFilter, string]> = [
        ['all', 'Tous Minerais'],
        ['osmium', 'Osmium'],
        ['uranium', 'Uranium/Fluorite'],
        ['diamond', 'Diamant/Or'],
        ['certus', 'Certus AE2'],
        ['metals', 'Métaux'],
      ];
      const fRow = document.createElement('div');
      fRow.className = 'chip-scroll-row';
      for (const [fKey, fLabel] of filters) {
        const chip = document.createElement('button');
        chip.className = `filter-chip${cfg.filter === fKey ? ' active' : ''}`;
        chip.textContent = fLabel;
        chip.addEventListener('click', () => {
          this.mekanism.minerConfig.filter = fKey;
          this.renderActiveMachineContext();
        });
        fRow.appendChild(chip);
      }
      card.appendChild(fRow);

      const btnGrid = document.createElement('div');
      btnGrid.className = 'menu-btn-group';
      const mkBtn = (text: string, cls: string, fn: () => void) => {
        const b = document.createElement('button');
        b.className = cls;
        b.textContent = text;
        b.addEventListener('click', fn);
        btnGrid.appendChild(b);
      };
      mkBtn(cfg.running ? '⏸ Mettre en Pause' : '▶ Démarrer Minage', 'btn-brass', () => {
        cfg.running = !cfg.running;
        this.renderActiveMachineContext();
      });
      mkBtn(cfg.showAreaPreview ? '👁 Zone Visuelle : ON' : '👁 Zone Visuelle : OFF', `btn-iron${cfg.showAreaPreview ? ' active-toggle' : ''}`, () => {
        cfg.showAreaPreview = !cfg.showAreaPreview;
        this.showToast(cfg.showAreaPreview ? 'Aperçu visuel de la zone Digital Miner ACTIVÉ' : 'Aperçu visuel masqué');
        this.renderActiveMachineContext();
      });
      mkBtn('Rayon −4', 'btn-iron', () => {
        cfg.radius = Math.max(8, cfg.radius - 4);
        this.renderActiveMachineContext();
      });
      mkBtn('Rayon +4', 'btn-iron', () => {
        cfg.radius = Math.min(32, cfg.radius + 4);
        this.renderActiveMachineContext();
      });
      mkBtn('Profondeur −8', 'btn-iron', () => {
        cfg.depth = Math.max(16, cfg.depth - 8);
        this.renderActiveMachineContext();
      });
      mkBtn('Profondeur +8', 'btn-iron', () => {
        cfg.depth = Math.min(64, cfg.depth + 8);
        this.renderActiveMachineContext();
      });
      mkBtn('⛏ Extraire 1 Minerai Maintenant', 'btn-brass', () => {
        const found = this.mekanism.runDigitalMinerPulse(this.world, this.kinetics, tile.x, tile.y, (oreId, cnt) => {
          if (this.storage.status.online) this.storage.deposit(oreId, cnt);
          else this.inventory.addItem(oreId, cnt);
          this.showToast(`Digital Miner extrait : ${getBlock(oreId).name} ×${cnt}`);
        });
        if (!found) this.showToast('Aucun minerai correspondant au filtre dans cette zone.', true);
      });
      card.appendChild(btnGrid);
      panel.appendChild(card);
    }

    // 4. Dedicated Tactile UI: Fission & Fusion Nuclear Reactors
    if (def.mekanism?.role === 'reactor') {
      const ms = this.mekanism.stats;
      const tempPct = Math.min(100, Math.round(((ms.fissionTempK - 300) / 900) * 100));
      const card = document.createElement('div');
      card.className = 'tech-card';
      card.innerHTML = `
        <h3>Contrôle Réacteur Nucléaire (${def.key.includes('fusion') ? 'Fusion D-T' : 'Fission'})</h3>
        <div class="tech-dim">Température : <strong>${Math.round(ms.fissionTempK)} K</strong> · Radiations : <strong style="color:${ms.radiationMsv > 10 ? '#ff8f87' : '#54d17a'}">${ms.radiationMsv.toFixed(2)} mSv</strong></div>
        <div class="mek-bar-track"><div class="mek-bar-fill hot" style="width:${tempPct}%"></div></div>
        <div class="tech-dim">Combustible Fissile : ${Math.round(ms.gases.fissileFuel)} mB · Sodium : ${Math.round(ms.gases.liquidSodium)} mB · D-T : ${Math.round(ms.gases.dtFuel)} mB</div>
      `;
      const row = document.createElement('div');
      row.className = 'menu-btn-group';
      const btnScram = document.createElement('button');
      btnScram.className = ms.fissionScrammed ? 'btn-brass' : 'btn-iron';
      btnScram.textContent = ms.fissionScrammed ? '▶ Réactiver Réacteur' : '🛑 SCRAM (Arrêt Urgence)';
      btnScram.addEventListener('click', () => {
        ms.fissionScrammed = !ms.fissionScrammed;
        this.showToast(ms.fissionScrammed ? 'SCRAM activé — Barres de contrôle abaissées !' : 'Réacteur remis en service !');
        this.renderActiveMachineContext();
      });
      const btnCool = document.createElement('button');
      btnCool.className = 'btn-iron';
      btnCool.textContent = '❄ Injecter Sodium (-220 K)';
      btnCool.addEventListener('click', () => {
        this.mekanism.coolFissionReactor();
        this.showToast(`Refroidissement injecté — Temp : ${Math.round(ms.fissionTempK)} K`);
        this.renderActiveMachineContext();
      });
      row.appendChild(btnScram);
      row.appendChild(btnCool);
      card.appendChild(row);
      panel.appendChild(card);
    }

    // 5. Dedicated Tactile UI: AE2 Inscriber (3-Slot Top/Mid/Bottom for 4 Presses)
    if (def.key === 'me_inscriber') {
      const hasLogic = this.inventory.countItem(st.PRESS_LOGIC) + this.storage.count(st.PRESS_LOGIC) > 0;
      const hasCalc = this.inventory.countItem(st.PRESS_CALCULATION) + this.storage.count(st.PRESS_CALCULATION) > 0;
      const hasEng = this.inventory.countItem(st.PRESS_ENGINEERING) + this.storage.count(st.PRESS_ENGINEERING) > 0;
      const hasSil = this.inventory.countItem(st.PRESS_SILICON) + this.storage.count(st.PRESS_SILICON) > 0;
      renderMachineOpsCard(
        'Inscriber AE2 — 3 Slots (Haut: Presse · Milieu: Lingot · Bas: Silicium)',
        `Presses détectées : Logique ${hasLogic ? '✓' : '✗'} · Calcul ${hasCalc ? '✓' : '✗'} · Ingénierie ${hasEng ? '✓' : '✗'} · Silicium ${hasSil ? '✓' : '✗'}`,
        [
          { label: 'Processeur Logique', feCost: 250, inputs: [{ blockId: ID.GOLD_INGOT, count: 1 }, { blockId: st.SILICON, count: 1 }], outId: st.LOGIC_PROCESSOR, outCount: 2 },
          { label: 'Processeur de Calcul', feCost: 250, inputs: [{ blockId: st.CERTUS_CRYSTAL, count: 1 }, { blockId: st.SILICON, count: 1 }], outId: st.CALCULATION_PROCESSOR, outCount: 2 },
          { label: 'Processeur d\'Ingénierie', feCost: 300, inputs: [{ blockId: ID.DIAMOND_ORE, count: 1 }, { blockId: st.SILICON, count: 1 }], outId: st.ENGINEERING_PROCESSOR, outCount: 2 },
          { label: 'Silicium Imprimé', feCost: 150, inputs: [{ blockId: st.CERTUS_CRYSTAL, count: 1 }], outId: st.SILICON, outCount: 2 },
        ],
      );
    }

    // 6. Dedicated Tactile UI: AE2 Charger
    if (def.key === 'me_charger') {
      renderMachineOpsCard(
        'Chargeur AE2 — Charge Électrique de Certus',
        'Convertit le Quartz de Certus en Quartz de Certus Chargé grâce aux FE du réseau :',
        [
          { label: 'Quartz de Certus Chargé', feCost: 400, inputs: [{ blockId: st.CERTUS_CRYSTAL, count: 1 }], outId: st.CHARGED_CERTUS, outCount: 1 },
        ],
      );
    }

    // 7. Dedicated Tactile UI: ME Drive (10 Slots) / RS Disk Drive (8 Slots) / Controllers
    if (def.storage?.role === 'drive' || def.storage?.role === 'controller') {
      const isRS = def.key.startsWith('rs_');
      const totalSlots = isRS ? 8 : 10;
      const usedSlots = Math.min(totalSlots, Math.max(1, Math.ceil(this.storage.items.size / 4)));
      const card = document.createElement('div');
      card.className = 'tech-card';
      const leds = Array.from({ length: totalSlots }, (_, idx) => {
        const active = idx < usedSlots;
        return `<span style="display:inline-block;width:16px;height:10px;border-radius:3px;margin:2px;background:${active ? (isRS ? '#49c6e6' : '#59e08a') : '#283040'};border:1px solid rgba(255,255,255,0.2)"></span>`;
      }).join('');
      card.innerHTML = `
        <h3>${isRS ? 'Refined Storage — Baie 8 Disques & Contrôleur' : 'Applied Energistics 2 — Baie 10 Cellules & Contrôleur'}</h3>
        <div>${leds}</div>
        <div class="tech-dim">Disques actifs : ${usedSlots}/${totalSlots} · Mode Canaux : ${isRS ? 'Sans limite (RS)' : this.storage.status.channelModeAE2 ? `AE2 (${this.storage.status.channelsUsed}/${this.storage.status.channelsMax})` : 'Libre'}</div>
      `;
      panel.appendChild(card);
    }

    // Contextual Quick Action Buttons
    const actBar = document.createElement('div');
    actBar.className = 'menu-btn-group';

    if (def.contraption?.isHelm || def.contraption?.isAssembler) {
      const btnAssemble = document.createElement('button');
      btnAssemble.className = 'btn-brass';
      btnAssemble.textContent = '✈ Assembler & Piloter';
      btnAssemble.addEventListener('click', () => {
        this.inventory.closeAllModals();
        this.assembleVehicleAt(tile.x, tile.y);
      });
      actBar.appendChild(btnAssemble);
    }

    if (def.kinetic?.toggleable) {
      const btnTog = document.createElement('button');
      btnTog.className = 'btn-brass';
      btnTog.textContent = 'Basculer ON / OFF';
      btnTog.addEventListener('click', () => {
        const m = this.world.getMeta(tile.x, tile.y);
        this.world.setMeta(tile.x, tile.y, m ^ 4);
        this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
        this.renderActiveMachineContext();
      });
      actBar.appendChild(btnTog);
    }

    if (def.mekanism) {
      const btnMek = document.createElement('button');
      btnMek.className = 'btn-brass';
      btnMek.textContent = 'Tableau Mekanism FE/Gaz';
      btnMek.addEventListener('click', () => this.switchMachineSubTab('mekanism'));
      actBar.appendChild(btnMek);
    }

    if (def.storage) {
      const btnGrid = document.createElement('button');
      btnGrid.className = 'btn-brass';
      btnGrid.textContent = 'Ouvrir Grid ME/RS';
      btnGrid.addEventListener('click', () => this.switchMachineSubTab('storage'));
      actBar.appendChild(btnGrid);

      const btnAuto = document.createElement('button');
      btnAuto.className = 'btn-iron';
      btnAuto.textContent = 'Autocraft & Spatial';
      btnAuto.addEventListener('click', () => this.switchMachineSubTab('autocraft'));
      actBar.appendChild(btnAuto);
    }

    const btnRot = document.createElement('button');
    btnRot.className = 'btn-iron';
    btnRot.textContent = '↻ Pivoter +90°';
    btnRot.addEventListener('click', () => {
      const m = this.world.getMeta(tile.x, tile.y);
      this.world.setMeta(tile.x, tile.y, (m & ~3) | ((m + 1) & 3));
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
      this.sfx.wrench();
      this.renderActiveMachineContext();
    });
    actBar.appendChild(btnRot);

    const btnCraft = document.createElement('button');
    btnCraft.className = 'btn-iron';
    btnCraft.textContent = '🔨 Voir Recettes';
    btnCraft.addEventListener('click', () => this.inventory.openAtelierTab('craft'));
    actBar.appendChild(btnCraft);

    panel.appendChild(actBar);
  }

  private renderMeStorageSubPane(): void {
    const ss = this.storage.status;
    const statusBar = document.getElementById('me-status-bar');
    if (statusBar) {
      statusBar.innerHTML = [
        `<span class="tech-pill">Octets: ${ss.usedBytes.toLocaleString()} / ${ss.totalBytes.toLocaleString()} B</span>`,
        `<span class="tech-pill${ss.channelsOverloaded ? ' warn' : ''}">Canaux: ${ss.channelsUsed}/${ss.channelsMax} (${ss.channelModeAE2 ? 'AE2' : 'RS'})</span>`,
        `<span class="tech-pill">${ss.quantumLinked ? 'Pont Quantique ∞' : 'Sans-Fil Actif'}</span>`,
        `<span class="tech-pill">CPUs: ${ss.craftingCpus}</span>`,
      ].join('');
    }

    const gridEl = document.getElementById('me-storage-grid');
    const searchEl = document.getElementById('me-search') as HTMLInputElement | null;
    if (!gridEl) return;
    gridEl.innerHTML = '';
    const q = (searchEl?.value || '').trim().toLowerCase();
    const entries = Array.from(this.storage.items.entries()).sort((a, b) => b[1] - a[1]);

    for (const [bId, cnt] of entries) {
      const def = getBlock(bId);
      if (q && !def.name.toLowerCase().includes(q) && !def.key.toLowerCase().includes(q)) continue;
      const cell = document.createElement('button');
      cell.className = 'inv-cell';
      cell.title = `${def.name} ×${cnt} — Touchez pour retirer ×16`;
      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      drawBlockIconToCanvas(cv, bId, 0);
      cell.appendChild(cv);
      const nm = document.createElement('span');
      nm.className = 'inv-cell-name';
      nm.textContent = def.name;
      cell.appendChild(nm);
      const cTag = document.createElement('span');
      cTag.className = 'slot-count';
      cTag.textContent = String(cnt);
      cell.appendChild(cTag);
      cell.addEventListener('click', () => {
        const taken = this.storage.withdraw(bId, Math.min(16, cnt));
        if (taken > 0) {
          this.inventory.addItem(bId, taken);
          this.showToast(`Retiré : ${def.name} ×${taken}`);
          this.renderMeStorageSubPane();
        }
      });
      gridEl.appendChild(cell);
    }
  }

  private renderAutocraftSpatialSubPane(): void {
    const spEl = document.getElementById('spatial-status');
    if (spEl) {
      spEl.textContent = this.storage.spatialSnapshot
        ? `${this.storage.spatialSnapshot.label} (${this.storage.spatialSnapshot.width}×${this.storage.spatialSnapshot.height})`
        : 'Aucune salle capturée dans la Cellule Spatiale.';
    }
    const qEl = document.getElementById('me-craft-queue');
    if (qEl) {
      qEl.textContent =
        this.storage.craftQueue.length === 0
          ? 'Aucune tâche en cours.'
          : this.storage.craftQueue.map((j) => `${getBlock(j.outputBlockId).name} (reste ${j.remaining})`).join(' · ');
    }
    const autoList = document.getElementById('me-autocraft-list');
    if (!autoList) return;
    autoList.innerHTML = '';

    for (const r of CREATE_RECIPES.slice(0, 48)) {
      const can = r.inputs.every((inp) => this.storage.count(inp.blockId) >= inp.count);
      const outDef = getBlock(r.output.blockId);
      const card = document.createElement('div');
      card.className = `craft-card${can ? ' craftable' : ''}`;
      const left = document.createElement('div');
      left.className = 'craft-left';
      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      drawBlockIconToCanvas(cv, r.output.blockId, 0);
      left.appendChild(cv);
      const meta = document.createElement('div');
      meta.className = 'craft-meta';
      const reqsHtml = r.inputs
        .map((i) => {
          const own = this.storage.count(i.blockId);
          return `<span class="ing-pill ${own >= i.count ? 'ing-ok' : 'ing-miss'}">${getBlock(i.blockId).name} ${own}/${i.count}</span>`;
        })
        .join('');
      meta.innerHTML = `<div class="craft-title">${outDef.name} ×${r.output.count}</div><div class="craft-station">${r.stationLabel}</div><div class="craft-reqs">${reqsHtml}</div>`;
      left.appendChild(meta);
      const btn = document.createElement('button');
      btn.className = 'btn-brass-sm';
      btn.textContent = 'Autocraft';
      btn.disabled = !can;
      btn.addEventListener('click', () => {
        const res = this.storage.queueAutocraft(r, 1);
        if (res.ok) this.showToast(`Autocraft CPU lancé : ${outDef.name} ×${r.output.count}`);
        else this.showToast(res.reason || 'Impossible', true);
        this.renderAutocraftSpatialSubPane();
      });
      card.appendChild(left);
      card.appendChild(btn);
      autoList.appendChild(card);
    }
  }

  private renderMekanismSubPane(): void {
    const mekEl = document.getElementById('mek-dashboard');
    if (!mekEl) return;
    const ms = this.mekanism.stats;
    const g = ms.gases;
    const fePct = Math.min(100, Math.round((ms.feStored / Math.max(1, ms.feCapacity)) * 100));
    const tempPct = Math.min(100, Math.round(((ms.fissionTempK - 300) / 900) * 100));
    mekEl.innerHTML = `
      <div class="tech-card">
        <h3>Énergie FE / Joules</h3>
        <div class="tech-dim">${Math.round(ms.feStored).toLocaleString()} / ${ms.feCapacity.toLocaleString()} FE (${fePct}%)</div>
        <div class="mek-bar-track"><div class="mek-bar-fill" style="width:${fePct}%"></div></div>
        <div class="tech-dim">Prod: +${ms.feGeneratedPerSec.toLocaleString()} FE/s · Conso: -${ms.feConsumedPerSec.toLocaleString()} FE/s</div>
        <div class="tech-dim">Digital Miners: ${ms.digitalMinersActive} (Filtre: ${this.mekanism.minerConfig.filter}) · Lasers: ${ms.lasers.length}</div>
      </div>
      <div class="tech-card">
        <h3>Réacteurs Nucléaires & SPS</h3>
        <div class="tech-dim">Fission: ${ms.fissionOnline && !ms.fissionScrammed ? 'ACTIF' : ms.fissionScrammed ? 'SCRAM' : 'VEILLE'} · Fusion D+T: ${ms.fusionOnline ? 'ACTIF' : 'VEILLE'} · SPS: ${ms.spsOnline ? 'ACTIF' : 'VEILLE'}</div>
        <div class="tech-dim">Température Fission: ${Math.round(ms.fissionTempK)} K · Radiation: ${ms.radiationMsv.toFixed(2)} mSv</div>
        <div class="mek-bar-track"><div class="mek-bar-fill hot" style="width:${tempPct}%"></div></div>
      </div>
      <div class="tech-card">
        <h3>Chimie, Fluides & Gaz (22 Simulés)</h3>
        <div class="tech-dim">Eau lourde: ${Math.round(g.heavyWater)} · Saumure: ${Math.round(g.brine)} · Lithium: ${Math.round(g.lithium)} mB</div>
        <div class="tech-dim">H₂: ${Math.round(g.hydrogen)} · O₂: ${Math.round(g.oxygen)} · Cl₂: ${Math.round(g.chlorine)} · HCl: ${Math.round(g.hydrogenChloride)} mB</div>
        <div class="tech-dim">SO₂: ${Math.round(g.sulfurDioxide)} · SO₃: ${Math.round(g.sulfurTrioxide)} · H₂SO₄: ${Math.round(g.sulfuricAcid)} · Éthylène: ${Math.round(g.ethylene)} mB</div>
        <div class="tech-dim">Vapeur: ${Math.round(g.steam)} · Sodium Liq.: ${Math.round(g.liquidSodium)} · UF₆: ${Math.round(g.uraniumHexafluoride)} mB</div>
        <div class="tech-dim">Fissile: ${Math.round(g.fissileFuel)} · Déchets: ${Math.round(g.nuclearWaste)} · Pu: ${Math.round(g.plutonium)} · Po: ${Math.round(g.polonium)} mB</div>
        <div class="tech-dim">Deutérium: ${Math.round(g.deuterium)} · Tritium: ${Math.round(g.tritium)} · D-T: ${Math.round(g.dtFuel)} · Antimatière: ${g.antimatter.toFixed(1)} mB</div>
      </div>
    `;
  }

  private teleportToBiome(bId: BiomeId): void {
    const tx = this.world.findBiomeX(bId);
    const cx = Math.floor(tx / 16);
    for (let dx = -2; dx <= 2; dx++) this.world.ensureColumn(cx + dx);
    const ty = this.world.getSurfaceY(tx) - 2;
    this.player.pilotingId = null;
    this.controls.setPilotingUI(false);
    this.player.x = tx + 0.5;
    this.player.y = ty;
    this.player.vx = 0;
    this.player.vy = 0;
    this.cameraX = this.player.x;
    this.cameraY = this.player.y - 2;
    document.getElementById('modal-menu')!.classList.add('hidden');
    this.showToast(`Téléporté : ${BIOME_CATALOG[bId].name}`);
  }

  public showToast(msg: string, warn = false): void {
    const container = document.getElementById('toast-container')!;
    const div = document.createElement('div');
    div.className = `toast${warn ? ' warn' : ''}`;
    div.textContent = msg;
    container.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 3000);
  }
}

// Launch engine safely even if DOMContentLoaded already fired (ES modules on iOS Safari)
function startEngine(): void {
  try {
    window.__SET_BOOT_PROGRESS__?.(18, 'Chargement des 6 Univers & modules…');
    new MinecraftCreateGame();
  } catch (err) {
    window.__SHOW_MOBILE_ERROR__?.(
      'Impossible de démarrer le moteur',
      err instanceof Error ? err.stack || err.message : String(err),
    );
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', startEngine, { once: true });
} else {
  startEngine();
}
