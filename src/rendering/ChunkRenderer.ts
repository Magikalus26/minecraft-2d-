// ============================================================================
// ChunkRenderer.ts — 60 FPS OffscreenCanvas 16x16 Chunk Cache & Create Visuals
// ============================================================================

import {
  ATLAS_COLS,
  ID,
  TILE_SIZE,
  drawShapedTile,
  getBlock,
  getTextureAtlas,
} from '../blocks/BlockRegistry';
import { KineticNetworkManager } from '../create/KineticNetwork';
import { ContraptionEntity } from '../physics/ContraptionEntity';
import { PlayerState } from '../physics/PlayerPhysics';
import { CHUNK_SIZE, Chunk, WORLD_HEIGHT_CHUNKS, World } from '../world/WorldGenerator';

type SurfaceCanvas = OffscreenCanvas | HTMLCanvasElement;

interface CachedChunk {
  canvas: SurfaceCanvas;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
  lastUsedFrame: number;
}

export interface RenderContextState {
  cameraX: number;        // World float center X
  cameraY: number;        // World float center Y
  zoom: number;           // 0.6 .. 2.5
  dayTime: number;        // 0 .. 1 (0.25 = noon, 0.75 = midnight)
  hoverTile: { x: number; y: number } | null;
  miningTarget: { x: number; y: number; progress: number } | null;
  toolMode: 'mine' | 'place' | 'wrench' | 'glue';
  gogglesOn: boolean;
  layerMode: 'fg' | 'bg';
  placeMeta: number;
  selectedBlockId: number;
  onRenderModOverlays?: (
    ctx: CanvasRenderingContext2D,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
  ) => void;
}

const CHUNK_PX = CHUNK_SIZE * TILE_SIZE; // 256px per chunk cache
const MAX_CACHED_CHUNKS = 180;

function createOffscreenSurface(w: number, h: number): {
  canvas: SurfaceCanvas;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
} {
  if (typeof OffscreenCanvas !== 'undefined') {
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

export class ChunkRenderer {
  private cache = new Map<string, CachedChunk>();
  private frameIndex = 0;

  public invalidateAll(): void {
    this.cache.clear();
  }

  private bakeChunk(chunk: Chunk, atlas: HTMLCanvasElement): CachedChunk {
    const key = World.chunkKey(chunk.cx, chunk.cy);
    let entry = this.cache.get(key);
    if (!entry) {
      const surf = createOffscreenSurface(CHUNK_PX, CHUNK_PX);
      entry = { canvas: surf.canvas, ctx: surf.ctx, lastUsedFrame: this.frameIndex };
      this.cache.set(key, entry);
    }

    const ctx = entry.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, CHUNK_PX, CHUNK_PX);

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const idx = ly * CHUNK_SIZE + lx;
        const dx = lx * TILE_SIZE;
        const dy = ly * TILE_SIZE;

        // 1. Background wall layer (darkened for interior depth)
        const bgId = chunk.bg[idx];
        const fgId = chunk.fg[idx];
        const fgDef = getBlock(fgId);

        if (bgId !== ID.AIR && (fgId === ID.AIR || fgDef.transparent)) {
          const bgDef = getBlock(bgId);
          const bsx = (bgDef.id % ATLAS_COLS) * TILE_SIZE;
          const bsy = Math.floor(bgDef.id / ATLAS_COLS) * TILE_SIZE;
          ctx.drawImage(atlas, bsx, bsy, TILE_SIZE, TILE_SIZE, dx, dy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(10, 14, 22, 0.48)';
          ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
        }

        // 2. Foreground block (skip rotating kinetic wheels that are drawn dynamically on top)
        if (fgId !== ID.AIR) {
          const sx = (fgDef.id % ATLAS_COLS) * TILE_SIZE;
          const sy = Math.floor(fgDef.id / ATLAS_COLS) * TILE_SIZE;
          const meta = chunk.meta[idx];

          if (
            fgDef.pattern === 'cog' ||
            fgDef.pattern === 'large_cog' ||
            fgDef.pattern === 'water_wheel' ||
            fgDef.pattern === 'crushing_wheel'
          ) {
            // Static subtle shadow mount behind animated wheel
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            ctx.fillRect(dx + 6, dy + 6, 4, 4);
          } else {
            drawShapedTile(ctx, atlas, fgDef, meta, sx, sy, dx, dy, TILE_SIZE);
          }

          // Fluid level clipping
          if (fgDef.shape === 'fluid') {
            const level = Math.max(1, (meta >> 3) & 7);
            if (level < 7) {
              const cut = Math.round(((7 - level) / 7) * TILE_SIZE);
              ctx.clearRect(dx, dy, TILE_SIZE, cut);
            }
          }

          // Subtle underground depth shade
          const wy = chunk.cy * CHUNK_SIZE + ly;
          if (wy > 102 && fgDef.light === 0 && fgDef.shape !== 'fluid') {
            const shade = Math.min(0.36, (wy - 102) * 0.005);
            ctx.fillStyle = `rgba(6, 10, 18, ${shade.toFixed(2)})`;
            ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    }

    chunk.dirty = false;
    entry.lastUsedFrame = this.frameIndex;
    return entry;
  }

  private evictOldChunks(): void {
    if (this.cache.size <= MAX_CACHED_CHUNKS) return;
    let oldestKey: string | null = null;
    let oldestFrame = Infinity;
    for (const [k, v] of this.cache.entries()) {
      if (v.lastUsedFrame < oldestFrame) {
        oldestFrame = v.lastUsedFrame;
        oldestKey = k;
      }
    }
    if (oldestKey) this.cache.delete(oldestKey);
  }

  public render(
    ctx: CanvasRenderingContext2D,
    viewportW: number,
    viewportH: number,
    world: World,
    kinetics: KineticNetworkManager,
    contraptions: ContraptionEntity[],
    player: PlayerState,
    state: RenderContextState,
  ): void {
    this.frameIndex++;
    const atlas = getTextureAtlas();
    const tilePx = Math.round(32 * state.zoom); // 32 CSS px per block at 1.0x zoom

    const halfW = viewportW * 0.5;
    const halfH = viewportH * 0.5;
    const worldToScreenX = (wx: number) => halfW + (wx - state.cameraX) * tilePx;
    const worldToScreenY = (wy: number) => halfH + (wy - state.cameraY) * tilePx;

    // 1. Dynamic Biome Sky & Day/Night Cycle
    this.drawSky(ctx, viewportW, viewportH, world, state);

    // 2. Visible Chunk Loop (OffscreenCanvas blit)
    const minTileX = Math.floor(state.cameraX - halfW / tilePx) - 1;
    const maxTileX = Math.ceil(state.cameraX + halfW / tilePx) + 1;
    const minTileY = Math.max(0, Math.floor(state.cameraY - halfH / tilePx) - 1);
    const maxTileY = Math.min(WORLD_HEIGHT_CHUNKS * CHUNK_SIZE - 1, Math.ceil(state.cameraY + halfH / tilePx) + 1);

    const minCx = Math.floor(minTileX / CHUNK_SIZE);
    const maxCx = Math.floor(maxTileX / CHUNK_SIZE);
    const minCy = Math.max(0, Math.floor(minTileY / CHUNK_SIZE));
    const maxCy = Math.min(WORLD_HEIGHT_CHUNKS - 1, Math.floor(maxTileY / CHUNK_SIZE));

    ctx.imageSmoothingEnabled = false;
    let bakesThisFrame = 0;

    for (let cx = minCx; cx <= maxCx; cx++) {
      world.ensureColumn(cx);
      for (let cy = minCy; cy <= maxCy; cy++) {
        const chunk = world.getChunk(cx, cy);
        if (!chunk) continue;
        const key = World.chunkKey(cx, cy);
        let entry = this.cache.get(key);
        if (!entry || (chunk.dirty && bakesThisFrame < 5)) {
          entry = this.bakeChunk(chunk, atlas);
          bakesThisFrame++;
        } else {
          entry.lastUsedFrame = this.frameIndex;
        }

        const sx = Math.floor(worldToScreenX(cx * CHUNK_SIZE));
        const sy = Math.floor(worldToScreenY(cy * CHUNK_SIZE));
        const sw = Math.ceil(CHUNK_SIZE * tilePx);
        ctx.drawImage(entry.canvas, 0, 0, CHUNK_PX, CHUNK_PX, sx, sy, sw, sw);
      }
    }

    if (this.frameIndex % 30 === 0) this.evictOldChunks();

    // 3. Dynamic Create Kinetic Blocks, Super Glue Overlay & Glows
    this.drawDynamicWorldOverlay(
      ctx,
      atlas,
      world,
      kinetics,
      minTileX,
      maxTileX,
      minTileY,
      maxTileY,
      tilePx,
      worldToScreenX,
      worldToScreenY,
      state,
    );

    // 4. Belt Items
    for (const it of kinetics.beltItems) {
      const sx = worldToScreenX(it.x);
      const sy = worldToScreenY(it.y);
      if (sx < -tilePx || sx > viewportW + tilePx || sy < -tilePx || sy > viewportH + tilePx) continue;
      const b = getBlock(it.blockId);
      const asx = (b.id % ATLAS_COLS) * TILE_SIZE;
      const asy = Math.floor(b.id / ATLAS_COLS) * TILE_SIZE;
      const sz = tilePx * 0.56;
      ctx.drawImage(atlas, asx, asy, TILE_SIZE, TILE_SIZE, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      if (it.count > 1) {
        ctx.fillStyle = '#fff';
        ctx.font = `700 ${Math.max(9, Math.round(tilePx * 0.28))}px monospace`;
        ctx.fillText(String(it.count), sx + sz * 0.15, sy + sz * 0.45);
      }
    }

    // 5. Active Flying Contraptions (Airships / Rovers / Tunneliers!)
    for (const ent of contraptions) {
      this.drawContraption(ctx, atlas, ent, tilePx, worldToScreenX, worldToScreenY);
    }

    // 5b. Mod Overlays (Create+ Chain Conveyors/Trains, Mekanism Lasers)
    state.onRenderModOverlays?.(ctx, tilePx, worldToScreenX, worldToScreenY);

    // 6. Player Character
    this.drawPlayer(ctx, player, tilePx, worldToScreenX, worldToScreenY, state.gogglesOn, state.toolMode);

    // 7. Particles (Steam, Overstressed Smoke, Sparks, Block Chips)
    for (const p of kinetics.particles) {
      const sx = worldToScreenX(p.x);
      const sy = worldToScreenY(p.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      ctx.fillStyle = p.color;
      const s = p.size * state.zoom;
      ctx.fillRect(sx - s * 0.5, sy - s * 0.5, s, s);
    }
    ctx.globalAlpha = 1;

    // 8. Hover Selection & Placement Preview + Mining Cracks
    if (state.hoverTile) {
      const hx = worldToScreenX(state.hoverTile.x);
      const hy = worldToScreenY(state.hoverTile.y);

      if (state.toolMode === 'place' && state.selectedBlockId > 0) {
        const b = getBlock(state.selectedBlockId);
        const asx = (b.id % ATLAS_COLS) * TILE_SIZE;
        const asy = Math.floor(b.id / ATLAS_COLS) * TILE_SIZE;
        ctx.globalAlpha = 0.45;
        drawShapedTile(ctx, atlas, b, state.placeMeta, asx, asy, hx, hy, tilePx);
        ctx.globalAlpha = 1;
      }

      ctx.strokeStyle =
        state.toolMode === 'wrench'
          ? '#f2c144'
          : state.toolMode === 'glue'
            ? '#79eb6a'
            : state.layerMode === 'bg'
              ? '#e38252'
              : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(hx + 1, hy + 1, tilePx - 2, tilePx - 2);
    }

    if (state.miningTarget && state.miningTarget.progress > 0) {
      const mx = worldToScreenX(state.miningTarget.x);
      const my = worldToScreenY(state.miningTarget.y);
      const p = Math.min(1, state.miningTarget.progress);
      ctx.fillStyle = `rgba(0, 0, 0, ${(p * 0.45).toFixed(2)})`;
      ctx.fillRect(mx, my, tilePx, tilePx);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx + tilePx * 0.5, my + tilePx * 0.5);
      for (let i = 0; i < Math.ceil(p * 6); i++) {
        const ang = i * 1.05;
        ctx.lineTo(
          mx + tilePx * (0.5 + Math.cos(ang) * 0.45 * p),
          my + tilePx * (0.5 + Math.sin(ang) * 0.45 * p),
        );
        ctx.moveTo(mx + tilePx * 0.5, my + tilePx * 0.5);
      }
      ctx.stroke();
    }
  }

  private drawSky(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: World,
    state: RenderContextState,
  ): void {
    const biome = world.getBiomeAt(Math.floor(state.cameraX));
    // Daylight curve: 0.25 = bright noon, 0.75 = starlit night
    const sunFactor = Math.max(0, Math.min(1, 0.55 + Math.sin(state.dayTime * Math.PI * 2) * 0.65));

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (sunFactor > 0.35) {
      grad.addColorStop(0, biome.skyTop);
      grad.addColorStop(0.75, biome.skyBottom);
      grad.addColorStop(1, '#1c2430');
    } else {
      grad.addColorStop(0, '#0a101c');
      grad.addColorStop(0.7, '#1b2840');
      grad.addColorStop(1, '#14181f');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun / Moon disc
    const celestialX = w * ((state.dayTime + 0.25) % 1);
    const celestialY = h * (0.28 - Math.sin(state.dayTime * Math.PI * 2) * 0.16);
    ctx.fillStyle = sunFactor > 0.35 ? '#fff1b3' : '#d8e4f5';
    ctx.beginPath();
    ctx.arc(celestialX, celestialY, sunFactor > 0.35 ? 24 : 17, 0, Math.PI * 2);
    ctx.fill();

    // Parallax fluffy pixel clouds
    const cloudOffset = (state.cameraX * 5 + this.frameIndex * 0.18) % (w + 260);
    ctx.fillStyle = sunFactor > 0.35 ? 'rgba(255,255,255,0.42)' : 'rgba(180,200,235,0.14)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 250 - cloudOffset) % (w + 260) + (w + 260)) % (w + 260) - 130;
      const cy = 48 + (i % 3) * 34;
      ctx.fillRect(cx, cy, 86, 18);
      ctx.fillRect(cx + 16, cy - 10, 52, 12);
    }

    // Subtle night tint when low sunFactor
    if (sunFactor < 0.5) {
      ctx.fillStyle = `rgba(8, 13, 24, ${((0.5 - sunFactor) * 0.55).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawDynamicWorldOverlay(
    ctx: CanvasRenderingContext2D,
    atlas: HTMLCanvasElement,
    world: World,
    kinetics: KineticNetworkManager,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
    state: RenderContextState,
  ): void {
    const tNow = this.frameIndex * 0.04;

    for (let wy = minY; wy <= maxY; wy++) {
      for (let wx = minX; wx <= maxX; wx++) {
        const id = world.getBlockId(wx, wy);
        if (id === ID.AIR) continue;
        const def = getBlock(id);
        const sx = worldToScreenX(wx);
        const sy = worldToScreenY(wy);

        // Animated rotating wheels (Cogwheel, Large Cogwheel, Water Wheel, Crushing Wheel)
        if (
          def.pattern === 'cog' ||
          def.pattern === 'large_cog' ||
          def.pattern === 'water_wheel' ||
          def.pattern === 'crushing_wheel'
        ) {
          const node = kinetics.getNode(wx, wy);
          const angle = node ? node.angle : 0;
          const asx = (def.id % ATLAS_COLS) * TILE_SIZE;
          const asy = Math.floor(def.id / ATLAS_COLS) * TILE_SIZE;
          const scale = def.pattern === 'large_cog' || def.pattern === 'water_wheel' ? 1.24 : 1.0;

          ctx.save();
          ctx.translate(sx + tilePx * 0.5, sy + tilePx * 0.5);
          ctx.rotate(angle);
          const sz = tilePx * scale;
          ctx.drawImage(atlas, asx, asy, TILE_SIZE, TILE_SIZE, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
        }

        // Mechanical Press animated ram plunging onto depot/belt
        if (id === ID.MECHANICAL_PRESS) {
          const node = kinetics.getNode(wx, wy);
          if (node && node.workProgress > 0) {
            const drop = Math.sin(node.workProgress * Math.PI) * tilePx * 0.95;
            ctx.fillStyle = '#484e57';
            ctx.fillRect(sx + tilePx * 0.36, sy + tilePx * 0.8, tilePx * 0.28, drop);
            ctx.fillStyle = '#2b3038';
            ctx.fillRect(sx + tilePx * 0.14, sy + tilePx * 0.8 + drop, tilePx * 0.72, tilePx * 0.24);
          }
        }

        // Mechanical Mixer spinning whisk
        if (id === ID.MECHANICAL_MIXER) {
          const node = kinetics.getNode(wx, wy);
          if (node && node.effectiveRpm !== 0) {
            const wobble = Math.sin(node.angle * 3) * tilePx * 0.12;
            ctx.fillStyle = '#d4dce6';
            ctx.fillRect(sx + tilePx * 0.44, sy + tilePx * 0.7, tilePx * 0.12, tilePx * 0.55);
            ctx.fillRect(sx + tilePx * 0.25 + wobble, sy + tilePx * 1.12, tilePx * 0.5, tilePx * 0.12);
          }
        }

        // Mechanical Belt moving treads
        if (id === ID.MECHANICAL_BELT) {
          const node = kinetics.getNode(wx, wy);
          if (node && node.effectiveRpm !== 0) {
            const offset = ((node.angle * 4) % 1 + 1) % 1;
            ctx.fillStyle = '#d9a441';
            const bx = sx + offset * tilePx * 0.75;
            ctx.fillRect(bx, sy + tilePx * 0.22, tilePx * 0.18, tilePx * 0.1);
            ctx.fillRect(bx, sy + tilePx * 0.68, tilePx * 0.18, tilePx * 0.1);
          }
        }

        // Overstressed red alert pulse
        const kNode = kinetics.getNode(wx, wy);
        if (kNode?.overstressed) {
          const pulse = 0.25 + Math.abs(Math.sin(tNow * 3)) * 0.35;
          ctx.fillStyle = `rgba(226, 75, 65, ${pulse.toFixed(2)})`;
          ctx.fillRect(sx, sy, tilePx, tilePx);
        }

        // Warm dynamic light halo for Torches, Lanterns, Blaze Burners, Magma
        if (def.light >= 10) {
          const r = tilePx * (1.8 + def.light * 0.08);
          const glow = ctx.createRadialGradient(
            sx + tilePx * 0.5,
            sy + tilePx * 0.5,
            tilePx * 0.15,
            sx + tilePx * 0.5,
            sy + tilePx * 0.5,
            r,
          );
          glow.addColorStop(0, def.key === 'soul_torch' ? 'rgba(90,230,255,0.34)' : 'rgba(255,195,95,0.32)');
          glow.addColorStop(1, 'rgba(255,195,95,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
        }

        // Super Glue highlight outline when using Glue tool or Wrench near Airship
        if (world.getGlue(wx, wy) === 1 && (state.toolMode === 'glue' || state.toolMode === 'wrench')) {
          ctx.strokeStyle = 'rgba(118, 240, 108, 0.9)';
          ctx.fillStyle = 'rgba(118, 240, 108, 0.16)';
          ctx.lineWidth = 1.5;
          ctx.fillRect(sx + 1, sy + 1, tilePx - 2, tilePx - 2);
          ctx.strokeRect(sx + 1, sy + 1, tilePx - 2, tilePx - 2);
        }
      }
    }
  }

  private drawContraption(
    ctx: CanvasRenderingContext2D,
    atlas: HTMLCanvasElement,
    ent: ContraptionEntity,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
  ): void {
    // Subtle aura under flying contraption
    const cx = worldToScreenX(ent.x + (ent.minRx + ent.maxRx + 1) * 0.5);
    const cy = worldToScreenY(ent.y + (ent.minRy + ent.maxRy + 1) * 0.5);
    const rad = Math.max(ent.maxRx - ent.minRx + 2, ent.maxRy - ent.minRy + 2) * tilePx * 0.6;
    const aura = ctx.createRadialGradient(cx, cy, tilePx * 0.5, cx, cy, rad);
    aura.addColorStop(0, 'rgba(242, 193, 78, 0.14)');
    aura.addColorStop(1, 'rgba(242, 193, 78, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

    for (const cb of ent.blocks) {
      const def = getBlock(cb.blockId);
      const sx = worldToScreenX(ent.x + cb.rx);
      const sy = worldToScreenY(ent.y + cb.ry);
      const asx = (def.id % ATLAS_COLS) * TILE_SIZE;
      const asy = Math.floor(def.id / ATLAS_COLS) * TILE_SIZE;

      if (
        cb.blockId === ID.KINETIC_PROPELLER ||
        def.pattern === 'propeller' ||
        def.pattern === 'wheel' ||
        def.pattern === 'borehead' ||
        def.pattern === 'cog' ||
        def.pattern === 'large_cog'
      ) {
        ctx.save();
        ctx.translate(sx + tilePx * 0.5, sy + tilePx * 0.5);
        ctx.rotate(ent.rotorAngle);
        ctx.drawImage(atlas, asx, asy, TILE_SIZE, TILE_SIZE, -tilePx * 0.55, -tilePx * 0.55, tilePx * 1.1, tilePx * 1.1);
        ctx.restore();
      } else {
        drawShapedTile(ctx, atlas, def, cb.meta, asx, asy, sx, sy, tilePx);
      }

      if (def.light >= 10) {
        const r = tilePx * 2.4;
        const glow = ctx.createRadialGradient(sx + tilePx * 0.5, sy + tilePx * 0.5, 2, sx + tilePx * 0.5, sy + tilePx * 0.5, r);
        glow.addColorStop(0, 'rgba(255,215,120,0.34)');
        glow.addColorStop(1, 'rgba(255,215,120,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
    }

    // Dynamic vehicle badge over helm / physics assembler
    const hx = worldToScreenX(ent.x + 0.5);
    const hy = worldToScreenY(ent.y - 0.35);
    const label = ent.hasBorehead ? 'TUNNELIER' : ent.hasOffroadWheels ? 'ROVER' : ent.hasLevitite ? 'LEVITITE' : 'DIRIGEABLE';
    ctx.fillStyle = 'rgba(18, 22, 28, 0.78)';
    ctx.fillRect(hx - 30, hy - 11, 60, 14);
    ctx.strokeStyle = ent.hasLevitite ? '#b875ff' : '#d9a441';
    ctx.lineWidth = 1;
    ctx.strokeRect(hx - 30, hy - 11, 60, 14);
    ctx.fillStyle = '#ffe4a3';
    ctx.font = '700 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, hx, hy - 1);
    ctx.textAlign = 'left';
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
    gogglesOn: boolean,
    toolMode: 'mine' | 'place' | 'wrench' | 'glue',
  ): void {
    const px = worldToScreenX(p.x);
    const py = worldToScreenY(p.y);
    const u = tilePx / 16; // 1 pixel unit

    const swing = Math.sin(p.walkPhase) * 3.2 * u;

    ctx.save();
    ctx.translate(px, py);

    // Shadow on ground
    if (p.onGround) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(-5 * u, -1 * u, 10 * u, 2 * u);
    }

    // Legs (dark leather boots & trousers)
    ctx.fillStyle = '#2d394f';
    ctx.fillRect(-3.5 * u + swing * 0.5, -10 * u, 3 * u, 10 * u);
    ctx.fillStyle = '#3a4a66';
    ctx.fillRect(0.5 * u - swing * 0.5, -10 * u, 3 * u, 10 * u);

    // Torso (Create Engineer apron + brass buckle)
    ctx.fillStyle = '#8c5a32';
    ctx.fillRect(-4.5 * u, -20 * u, 9 * u, 10 * u);
    ctx.fillStyle = '#3d4c5c';
    ctx.fillRect(-4.5 * u, -20 * u, 9 * u, 3 * u);
    ctx.fillStyle = '#e0b143';
    ctx.fillRect(-1.5 * u, -12 * u, 3 * u, 2 * u);

    // Head
    ctx.fillStyle = '#e8be96';
    ctx.fillRect(-4 * u, -27.5 * u, 8 * u, 7.5 * u);
    // Hair / Engineer Cap
    ctx.fillStyle = '#4a321f';
    ctx.fillRect(-4.2 * u, -28.2 * u, 8.4 * u, 2.8 * u);

    // Eyes
    const eyeX = p.facing === 1 ? 1 * u : -3 * u;
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(eyeX, -24.2 * u, 1.8 * u, 1.8 * u);

    // Engineer's Brass Goggles
    if (gogglesOn) {
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(-4.4 * u, -25.6 * u, 8.8 * u, 2.4 * u);
      ctx.fillStyle = '#6fe6ff';
      ctx.fillRect(p.facing === 1 ? 0.2 * u : -3.4 * u, -25.1 * u, 3.2 * u, 1.5 * u);
    }

    // Front Arm + Held Tool indicator
    const armX = p.facing === 1 ? 2.5 * u : -5.5 * u;
    ctx.fillStyle = '#734a28';
    ctx.fillRect(armX, -19 * u - swing * 0.3, 3 * u, 8.5 * u);

    if (toolMode === 'wrench') {
      ctx.fillStyle = '#e0b143';
      ctx.fillRect(armX + p.facing * 2.5 * u, -15 * u, 5 * u * p.facing, 2 * u);
    } else if (toolMode === 'glue') {
      ctx.fillStyle = '#6ce660';
      ctx.fillRect(armX + p.facing * 2 * u, -15 * u, 3 * u, 4 * u);
    }

    ctx.restore();
  }
}
