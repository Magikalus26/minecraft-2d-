// ============================================================================
// main.ts — 60 FPS Game Loop, Chunk Engine, Create Integration, Airships & Autosave
// ============================================================================

import { BLOCKS, ID, getBlock, getTextureAtlas } from './blocks/BlockRegistry';
import { KineticNetworkManager } from './create/KineticNetwork';
import { ContraptionEntity } from './physics/ContraptionEntity';
import { PlayerState, createPlayer, stepPlayerPhysics } from './physics/PlayerPhysics';
import { ChunkRenderer } from './rendering/ChunkRenderer';
import { InventoryUI } from './ui/InventoryUI';
import { LayerMode, ToolMode, TouchControls } from './ui/TouchControls';
import { clearWorldState, loadWorldState, saveWorldState } from './world/SaveSystem';
import { BIOME_CATALOG, BIOME_ORDER, BiomeId, WORLD_HEIGHT, World } from './world/WorldGenerator';

declare global {
  interface Window {
    __GAME_BOOTED__?: boolean;
    __SET_BOOT_PROGRESS__?: (pct: number, text?: string) => void;
    __SHOW_MOBILE_ERROR__?: (title: string, detail: unknown) => void;
  }
}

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
  private contextHold = false;
  private hoverTile: { x: number; y: number } | null = null;
  private miningTarget: { x: number; y: number; progress: number } | null = null;
  private placeCooldown = 0;

  // Timers & FPS Telemetry
  private lastFrameTime = performance.now();
  private fluidAccum = 0;
  private autosaveAccum = 0;
  private hudAccum = 0;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 60;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;
    this.world = new World('create2026');
    this.kinetics = new KineticNetworkManager();
    this.renderer = new ChunkRenderer();

    const spawnY = this.world.getSurfaceY(0);
    this.player = createPlayer(0, spawnY);
    this.cameraX = this.player.x;
    this.cameraY = this.player.y - 2;

    this.inventory = new InventoryUI((msg, warn) => this.showToast(msg, warn));
    this.controls = new TouchControls(this.canvas, {
      onModeChange: (mode) => this.onModeChange(mode),
      onLayerToggle: (layer) => this.onLayerToggle(layer),
      onRotate: (meta) => this.showToast(`Orientation : ${meta * 90}°`),
      onZoomChange: () => {},
      onCanvasActionStart: (sx, sy, btn) => this.handleCanvasPointerStart(sx, sy, btn),
      onCanvasActionMove: (sx, sy) => this.handleCanvasPointerMove(sx, sy),
      onCanvasActionEnd: () => {
        this.pointerActive = false;
        this.miningTarget = null;
      },
      onContextActionHold: (active) => {
        this.contextHold = active;
        if (!active) this.miningTarget = null;
        if (active) this.triggerContextualTap();
      },
      onFlightToggleHover: () => this.toggleActiveShipHover(),
      onFlightExitToDeck: () => this.exitHelmToDeck(),
      onFlightDisassemble: () => this.disassembleActiveShip(),
      onHotbarKey: (slot) => this.inventory.selectSlot(slot),
      onDropItemKey: () => this.dropSelectedOntoWorld(),
      onToggleInventoryKey: () => this.inventory.toggleInventory(),
      onTogglePonderKey: () => this.inventory.togglePonder(),
      onToggleGogglesKey: () => this.toggleGoggles(),
    });

    this.bindTopHudAndMenu();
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
        this.controls.setPilotingUI(this.player.pilotingId !== null);
        this.cameraX = this.player.x;
        this.cameraY = this.player.y - 2;
        (document.getElementById('input-seed') as HTMLInputElement).value = saved.seedStr;
        this.showToast(`Monde chargé (${BLOCKS.length} blocs, seed: ${saved.seedStr})`);
      } else {
        window.__SET_BOOT_PROGRESS__?.(78, 'Construction atelier Create & dirigeable…');
        this.setupFreshStarterWorld();
        this.showToast(`Bienvenue ! ${BLOCKS.length} blocs Create prêts. Clé à molette sur le Dirigeable pour décoller !`);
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
    // Generate immediate surroundings
    for (let cx = -3; cx <= 3; cx++) this.world.ensureColumn(cx);
    const spawnY = this.world.getSurfaceY(0);
    // Flatten spawn terrace
    for (let x = -3; x <= 3; x++) {
      for (let dy = 1; dy <= 6; dy++) this.world.setBlock(x, spawnY - dy, ID.AIR);
      this.world.setBlock(x, spawnY, ID.GRASS);
    }
    this.player = createPlayer(0, spawnY);
    this.cameraX = this.player.x;
    this.cameraY = this.player.y - 2;

    // Build starter Create kinetic workshop to the right (+10) & docked glued Airship to the left (-12)
    this.world.buildDemoFactory(10);
    const shipY = this.world.getSurfaceY(-12) - 3;
    this.world.buildDemoAirship(-12, shipY);

    // Drop sample ingots onto the factory's Depot & Basin so automation runs right away!
    const factorySurf = this.world.getSurfaceY(10);
    this.kinetics.spawnBeltItem(12.5, factorySurf - 1.2, ID.IRON_INGOT, 4);
    this.kinetics.spawnBeltItem(15.5, factorySurf - 2.2, ID.COPPER_INGOT, 4);
    this.kinetics.spawnBeltItem(15.5, factorySurf - 2.2, ID.ZINC_INGOT, 4);
  }

  private handleResize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2); // Cap 2x for 60 FPS battery efficiency on iPhone 16e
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

  private getReachTargetTile(): { x: number; y: number } {
    if (this.hoverTile) {
      const dist = Math.hypot(this.hoverTile.x + 0.5 - this.player.x, this.hoverTile.y + 0.5 - (this.player.y - 0.9));
      if (dist <= 9.5) return this.hoverTile;
    }
    return {
      x: Math.floor(this.player.x + this.player.facing * 1.4),
      y: Math.floor(this.player.y - 0.8),
    };
  }

  private handleCanvasPointerStart(sx: number, sy: number, button: number): void {
    if (this.inventory.isModalOpen()) return;
    this.pointerScreenX = sx;
    this.pointerScreenY = sy;
    this.pointerActive = true;
    this.pointerButton = button;
    this.hoverTile = this.screenToWorldTile(sx, sy);

    // Check if tapping a flying contraption's helm to mount & pilot it!
    const wf = this.screenToWorldFloat(sx, sy);
    for (const ent of this.contraptions) {
      const helm = ent.getHelmWorldCenter();
      if (Math.hypot(wf.x - helm.x, wf.y - helm.y) < 1.35) {
        this.mountContraption(ent);
        this.pointerActive = false;
        return;
      }
    }

    // Desktop right-click automatically places or uses wrench; left-click uses selected mode
    if (button === 2) {
      this.performPlaceOrInteract(this.hoverTile.x, this.hoverTile.y);
      return;
    }

    this.triggerModeAt(this.hoverTile.x, this.hoverTile.y);
  }

  private handleCanvasPointerMove(sx: number, sy: number): void {
    this.pointerScreenX = sx;
    this.pointerScreenY = sy;
    this.hoverTile = this.screenToWorldTile(sx, sy);

    // Allow continuous Super Glue painting while dragging!
    if (this.pointerActive && this.controls.toolMode === 'glue') {
      this.applySuperGlue(this.hoverTile.x, this.hoverTile.y, true);
    }
  }

  private triggerContextualTap(): void {
    const t = this.getReachTargetTile();
    this.hoverTile = t;
    this.triggerModeAt(t.x, t.y);
  }

  private triggerModeAt(tx: number, ty: number): void {
    const dist = Math.hypot(tx + 0.5 - this.player.x, ty + 0.5 - (this.player.y - 0.9));
    if (dist > 10.5) {
      this.showToast('Trop loin ! Approchez-vous ou zoomez.', true);
      return;
    }

    const mode = this.controls.toolMode;
    if (mode === 'place') {
      this.performPlaceOrInteract(tx, ty);
    } else if (mode === 'wrench') {
      this.performWrenchAction(tx, ty);
    } else if (mode === 'glue') {
      this.applySuperGlue(tx, ty, false);
    }
    // 'mine' mode is handled continuously in updateMining()
  }

  private performPlaceOrInteract(tx: number, ty: number): void {
    if (this.placeCooldown > 0) return;
    if (ty < 1 || ty >= WORLD_HEIGHT - 2) return;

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

    // Foreground placement: allow replacing air or fluids
    const existingDef = getBlock(existingId);
    if (existingId !== ID.AIR && existingDef.shape !== 'fluid') return;

    // Prevent suffocating inside newly placed solid block
    if (selDef.solid) {
      const hw = this.player.width * 0.45;
      const overlapsPlayer =
        tx < this.player.x + hw &&
        tx + 1 > this.player.x - hw &&
        ty < this.player.y &&
        ty + 1 > this.player.y - this.player.height;
      if (overlapsPlayer) return;
    }

    const meta = selDef.shape === 'fluid' ? 7 << 3 : this.controls.placeMeta & 3;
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

    // 1. Airship Helm -> Assemble & Launch Flying Contraption!
    if (id === ID.AIRSHIP_HELM) {
      const ship = ContraptionEntity.assembleFromWorld(this.world, tx, ty, this.nextContraptionId++);
      if (!ship) {
        this.showToast('Impossible d\'assembler le dirigeable.', true);
        return;
      }
      this.contraptions.push(ship);
      this.mountContraption(ship);
      this.sfx.launch();
      this.showToast(
        `Dirigeable assemblé ! (${ship.blocks.length} blocs • Portance ${ship.getLiftPercent()}% • Poussée ${ship.getThrustPercent()}%)`,
      );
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

    // 3. Rotate Slabs, Stairs, Drills, Saws, Speed Controllers
    if (
      def.shape === 'hslab' ||
      def.shape === 'vslab' ||
      def.shape === 'stairs' ||
      id === ID.MECHANICAL_DRILL ||
      id === ID.MECHANICAL_SAW ||
      def.key === 'speed_controller'
    ) {
      const m = this.world.getMeta(tx, ty);
      const next = (m & ~3) | ((m + 1) & 3);
      this.world.setMeta(tx, ty, next);
      this.sfx.wrench();
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
      return;
    }

    // 4. Instant Create Wrench Pickup for mechanical blocks
    if (def.category === 'create') {
      this.world.setBlock(tx, ty, ID.AIR, 0, true);
      this.inventory.addItem(id, 1);
      this.sfx.wrench();
      this.kinetics.rebuildNetworks(this.world, Math.floor(this.player.x), Math.floor(this.player.y), 38);
      this.showToast(`Démonté : ${def.name}`);
    }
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

  private exitHelmToDeck(): void {
    const ship = this.contraptions.find((c) => c.id === this.player.pilotingId);
    if (ship) {
      this.player.y = ship.y - 0.05;
    }
    this.player.pilotingId = null;
    this.controls.setPilotingUI(false);
    this.showToast('Vous marchez librement sur le pont ! Cliquez sur le Poste de Pilotage pour reprendre les commandes.');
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
    this.showToast('Dirigeable réintégré proprement dans la grille du monde !');
  }

  private updateMining(dt: number): void {
    const isHoldingMine =
      (this.pointerActive && this.pointerButton === 0 && this.controls.toolMode === 'mine') ||
      (this.contextHold && this.controls.toolMode === 'mine');

    if (!isHoldingMine || this.inventory.isModalOpen() || this.player.pilotingId !== null) {
      this.miningTarget = null;
      return;
    }

    const t = this.pointerActive ? this.screenToWorldTile(this.pointerScreenX, this.pointerScreenY) : this.getReachTargetTile();
    this.hoverTile = t;
    const dist = Math.hypot(t.x + 0.5 - this.player.x, t.y + 0.5 - (this.player.y - 0.9));
    if (dist > 10.5) {
      this.miningTarget = null;
      return;
    }

    // Background wall mining when layerMode === 'bg'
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
      this.miningTarget.progress += dt / Math.max(0.15, def.hardness * 0.45);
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

    // Snappy mining speed (mobile-friendly!)
    this.miningTarget.progress += dt / Math.max(0.14, def.hardness * 0.45);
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
      this.world.setBlock(t.x, t.y, ID.AIR, 0, true);
      this.inventory.addItem(def.dropId ?? id, 1);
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

    // FPS tracking
    this.fpsFrames++;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.dayTime = (this.dayTime + dt * 0.0022) % 1;

    // 1. Update Active Flying Contraptions
    const contraptionDeltas = new Map<number, { dx: number; dy: number }>();
    const flightInput = this.controls.getFlightInput();

    for (const ent of this.contraptions) {
      const isPiloted = this.player.pilotingId === ent.id;
      const delta = ent.update(
        this.world,
        dt,
        isPiloted ? flightInput : null,
        (minedId) => {
          this.inventory.addItem(minedId, 1);
        },
        (px, py, col, vx, vy) => {
          this.kinetics.emitParticle(px, py, col, vx, vy, 0.55, 3);
        },
      );
      contraptionDeltas.set(ent.id, delta);

      if (isPiloted) {
        const alt = Math.max(0, 96 - Math.round(ent.y));
        const spd = Math.hypot(ent.vx, ent.vy);
        this.controls.updateFlightTelemetry(
          alt,
          spd,
          ent.totalMass,
          ent.getLiftPercent(),
          ent.getThrustPercent(),
          ent.hoverLock,
        );
      }
    }

    // 2. Player Physics (Slabs, 4-Way Stairs, Swimming, Walking on Airship Decks!)
    const moveInput = this.inventory.isModalOpen()
      ? { moveX: 0, moveY: 0, jump: false }
      : this.controls.getMoveInput();
    stepPlayerPhysics(this.player, this.world, this.contraptions, contraptionDeltas, moveInput, dt);

    // 3. Mining & Placement
    this.updateMining(dt);
    if (
      (this.pointerActive && this.controls.toolMode === 'place') ||
      (this.contextHold && this.controls.toolMode === 'place')
    ) {
      const t = this.pointerActive ? this.screenToWorldTile(this.pointerScreenX, this.pointerScreenY) : this.getReachTargetTile();
      this.performPlaceOrInteract(t.x, t.y);
    }

    // 4. Create Kinetic Network & Machines
    this.kinetics.update(this.world, dt, this.player.x, this.player.y, (id, count) => {
      this.inventory.addItem(id, count);
    });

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

    // 7. Render World, Create Animations, Airships & Player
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
        toolMode: this.controls.toolMode,
        gogglesOn: this.gogglesOn,
        layerMode: this.controls.layerMode,
        placeMeta: this.controls.placeMeta,
        selectedBlockId: this.inventory.getSelectedBlockId(),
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
    document.getElementById('stat-biome')!.textContent = `${biome.biomeName} · ${biome.variantName}`;
    document.getElementById('stat-coords')!.textContent = `X:${px} Y:${96 - py}`;
    const hour = Math.floor((this.dayTime * 24 + 6) % 24);
    document.getElementById('stat-time')!.textContent = `${String(hour).padStart(2, '0')}h00`;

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

    // Show rich Engineer's Goggles readout for Create blocks, Airship components, or glued structures
    const glued = this.world.getGlue(t.x, t.y) === 1;
    if (!kNode && def.category !== 'create' && !glued) {
      el.classList.add('hidden');
      return;
    }

    el.classList.remove('hidden');
    document.getElementById('goggles-title')!.textContent = `${def.name} (#${def.id})`;
    const badge = document.getElementById('goggles-badge')!;
    const lines: string[] = [];

    if (kNode) {
      badge.textContent = kNode.overstressed ? 'OVERSTRESSED' : `${Math.abs(Math.round(kNode.effectiveRpm))} RPM`;
      badge.classList.toggle('overstressed', kNode.overstressed);
      const dirTxt = kNode.effectiveRpm > 0 ? '↻ Horaire' : kNode.effectiveRpm < 0 ? '↺ Anti-horaire' : '■ Arrêt';
      lines.push(`<div>Rotation : <strong>${Math.round(kNode.effectiveRpm)} RPM</strong> (${dirTxt})</div>`);
      if (kNode.suProvided > 0) {
        lines.push(`<div>Capacité Générateur : <strong>+${kNode.suProvided} SU</strong></div>`);
      }
      if (kNode.suConsumed > 0) {
        lines.push(`<div>Contrainte Machine : <strong>-${kNode.suConsumed} SU</strong></div>`);
      }
      lines.push(
        `<div>Réseau #${kNode.networkId} : <strong>${kNode.networkUsed} / ${kNode.networkCapacity} SU</strong></div>`,
      );
      if (kNode.statusNote) {
        lines.push(`<div>État : <strong>${kNode.statusNote}</strong></div>`);
      }
    } else {
      badge.textContent = glued ? 'COLLÉ' : 'CREATE';
      badge.classList.remove('overstressed');
      if (bId === ID.AIRSHIP_HELM) {
        lines.push(`<div><strong>Clé à molette (🔧)</strong> : Assembler & Décoller !</div>`);
      }
      if (def.contraption?.lift) lines.push(`<div>Portance : <strong>+${def.contraption.lift}</strong></div>`);
      if (def.contraption?.thrust) lines.push(`<div>Poussée : <strong>+${def.contraption.thrust}</strong></div>`);
      lines.push(`<div>Masse : <strong>${def.mass}t</strong> ${glued ? '· Super Glue active' : ''}</div>`);
    }

    document.getElementById('goggles-body')!.innerHTML = lines.join('');
  }

  private toggleGoggles(): void {
    this.gogglesOn = !this.gogglesOn;
    const btn = document.getElementById('btn-goggles')!;
    btn.classList.toggle('active', this.gogglesOn);
    btn.setAttribute('aria-pressed', String(this.gogglesOn));
    this.showToast(this.gogglesOn ? 'Lunettes d\'ingénieur ACTIVÉES' : 'Lunettes d\'ingénieur DÉSACTIVÉES');
  }

  private onModeChange(mode: ToolMode): void {
    const names: Record<ToolMode, string> = {
      mine: 'Mode Minage (⛏)',
      place: 'Mode Construction (▣)',
      wrench: 'Clé à molette Create (🔧)',
      glue: 'Super Glue — Cliquez/Glissez pour coller des blocs (🧪)',
    };
    this.showToast(names[mode]);
  }

  private onLayerToggle(layer: LayerMode): void {
    this.showToast(layer === 'fg' ? 'Calque : Blocs Avant' : 'Calque : Murs de Fond (Intérieurs)');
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
    });
    if (!silent) {
      this.showToast(`Monde sauvegardé (${backend === 'indexeddb' ? 'IndexedDB' : 'localStorage'})`);
    }
  }

  private bindTopHudAndMenu(): void {
    document.getElementById('btn-goggles')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleGoggles();
    });

    document.getElementById('btn-save')!.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.saveNow(false);
    });

    const spawnAirshipNearPlayer = () => {
      const ax = Math.floor(this.player.x) + this.player.facing * 7;
      const ay = Math.max(12, Math.floor(this.player.y) - 5);
      this.world.buildDemoAirship(ax, ay);
      this.controls.setToolMode('wrench');
      this.showToast('Dirigeable prêt à proximité ! Touchez le Poste de Pilotage avec la Clé à molette (🔧) pour décoller !');
    };

    document.getElementById('btn-spawn-airship')!.addEventListener('click', (e) => {
      e.stopPropagation();
      spawnAirshipNearPlayer();
    });

    const modalMenu = document.getElementById('modal-menu')!;
    document.getElementById('btn-menu')!.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = modalMenu.classList.contains('hidden');
      this.inventory.closeAllModals();
      if (open) modalMenu.classList.remove('hidden');
    });
    document.getElementById('btn-close-menu')!.addEventListener('click', () => modalMenu.classList.add('hidden'));

    document.getElementById('btn-menu-save')!.addEventListener('click', () => {
      void this.saveNow(false);
      modalMenu.classList.add('hidden');
    });

    document.getElementById('btn-menu-new-world')!.addEventListener('click', async () => {
      const seedInput = (document.getElementById('input-seed') as HTMLInputElement).value.trim() || `create-${Date.now()}`;
      await clearWorldState();
      this.world = new World(seedInput);
      this.contraptions = [];
      this.kinetics = new KineticNetworkManager();
      this.renderer.invalidateAll();
      this.controls.setPilotingUI(false);
      this.inventory.giveStarterEngineerKit();
      this.setupFreshStarterWorld();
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
      spawnAirshipNearPlayer();
      modalMenu.classList.add('hidden');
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
    }, 3200);
  }
}

// Launch engine safely even if DOMContentLoaded already fired (ES modules on iOS Safari)
function startEngine(): void {
  try {
    window.__SET_BOOT_PROGRESS__?.(18, 'Chargement des modules Create…');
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
