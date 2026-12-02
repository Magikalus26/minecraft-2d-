// ============================================================================
// ChunkRenderer.ts — 60 FPS OffscreenCanvas 16x16 Chunk Cache, Parallax Sky,
// Smooth Player Animations, Green/Red Ghost Preview & Network Overlay Badges
// ============================================================================

import {
  ATLAS_COLS,
  ID,
  TILE_SIZE,
  drawShapedTile,
  getBlock,
  getBlockCollisionBoxes,
  getTextureAtlas,
} from '../blocks/BlockRegistry';
import { KineticNetworkManager } from '../create/KineticNetwork';
import { ContraptionEntity } from '../physics/ContraptionEntity';
import { PlayerState } from '../physics/PlayerPhysics';
import { ToolMode } from '../ui/TouchControls';
import { CHUNK_SIZE, Chunk, WORLD_HEIGHT_CHUNKS, World } from '../world/WorldGenerator';

type SurfaceCanvas = OffscreenCanvas | HTMLCanvasElement;

interface CachedChunk {
  canvas: SurfaceCanvas;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
  lastUsedFrame: number;
}

export interface NetworkHudSnapshot {
  feStored: number;
  feCapacity: number;
  channelsUsed: number;
  channelsMax: number;
  channelModeAE2: boolean;
}

export interface RenderContextState {
  cameraX: number;        // World float center X
  cameraY: number;        // World float center Y
  zoom: number;           // 0.55 .. 2.4
  dayTime: number;        // 0 .. 1 (0.0=dawn 6h, 0.25=noon 12h, 0.5=dusk 18h, 0.75=midnight 0h)
  hoverTile: { x: number; y: number } | null;
  miningTarget: { x: number; y: number; progress: number } | null;
  miningActive: boolean;
  canPlaceGhost: boolean;
  ghostMergeBlockId?: number | null;
  ghostLabel?: string;
  orientationAuto?: boolean;
  toolMode: ToolMode;
  gogglesOn: boolean;
  layerMode: 'fg' | 'bg';
  placeMeta: number;
  selectedBlockId: number;
  networkHud?: NetworkHudSnapshot;
  onRenderModOverlays?: (
    ctx: CanvasRenderingContext2D,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
  ) => void;
}

const CHUNK_PX = CHUNK_SIZE * TILE_SIZE; // 256px per chunk cache
const MAX_CACHED_CHUNKS = 180;

// Deterministic starfield (zero per-frame allocation)
const STARS: Array<{ nx: number; ny: number; size: number; phase: number }> = [];
for (let i = 0; i < 42; i++) {
  const s1 = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  STARS.push({
    nx: s1 - Math.floor(s1),
    ny: (s2 - Math.floor(s2)) * 0.52,
    size: i % 5 === 0 ? 2.5 : 1.6,
    phase: i * 0.73,
  });
}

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

function formatCompactNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(Math.round(n));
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
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            ctx.fillRect(dx + 6, dy + 6, 4, 4);
          } else {
            drawShapedTile(ctx, atlas, fgDef, meta, sx, sy, dx, dy, TILE_SIZE);
          }

          if (fgDef.shape === 'fluid') {
            const level = Math.max(1, (meta >> 3) & 7);
            if (level < 7) {
              const cut = Math.round(((7 - level) / 7) * TILE_SIZE);
              ctx.clearRect(dx, dy, TILE_SIZE, cut);
            }
          }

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
    const tilePx = Math.round(32 * state.zoom);

    const halfW = viewportW * 0.5;
    const halfH = viewportH * 0.5;
    const worldToScreenX = (wx: number) => halfW + (wx - state.cameraX) * tilePx;
    const worldToScreenY = (wy: number) => halfH + (wy - state.cameraY) * tilePx;

    // 1. Dynamic Dawn/Day/Dusk/Starlit-Night Sky + 2 Parallax Mountain Layers + Clouds
    this.drawSkyAndParallax(ctx, viewportW, viewportH, world, state);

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

    // 3. Dynamic Create Kinetic Blocks, Super Glue Overlay, Glows & World Network Badges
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

    // 6. Player Character (Walk, Jump & Mining Arm-Swing Animations)
    this.drawPlayer(
      ctx,
      player,
      tilePx,
      worldToScreenX,
      worldToScreenY,
      state.gogglesOn,
      state.toolMode,
      state.miningActive,
    );

    // 7. Particles
    for (const p of kinetics.particles) {
      const sx = worldToScreenX(p.x);
      const sy = worldToScreenY(p.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      ctx.fillStyle = p.color;
      const s = p.size * state.zoom;
      ctx.fillRect(sx - s * 0.5, sy - s * 0.5, s, s);
    }
    ctx.globalAlpha = 1;

    // 8. Smart Sub-Cell Ghost Placement Preview (Green Valid / Cyan Fusion / Red Blocked) & Mining Cracks
    if (state.hoverTile) {
      const hx = worldToScreenX(state.hoverTile.x);
      const hy = worldToScreenY(state.hoverTile.y);
      const isMerge = Boolean(state.ghostMergeBlockId && state.ghostMergeBlockId > 0);

      if (state.toolMode === 'place' && state.selectedBlockId > 0) {
        const previewBlock = isMerge ? getBlock(state.ghostMergeBlockId!) : getBlock(state.selectedBlockId);
        const selDef = getBlock(state.selectedBlockId);
        const asx = (previewBlock.id % ATLAS_COLS) * TILE_SIZE;
        const asy = Math.floor(previewBlock.id / ATLAS_COLS) * TILE_SIZE;
        const isShaped = selDef.shape === 'hslab' || selDef.shape === 'vslab' || selDef.shape === 'stairs';

        // Sub-cell half / 4-quadrant guide lines when in Auto mode
        if (state.orientationAuto && isShaped && !isMerge) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          if (selDef.shape === 'hslab' || selDef.shape === 'stairs') {
            ctx.moveTo(hx + 1, hy + tilePx * 0.5);
            ctx.lineTo(hx + tilePx - 1, hy + tilePx * 0.5);
          }
          if (selDef.shape === 'vslab' || selDef.shape === 'stairs') {
            ctx.moveTo(hx + tilePx * 0.5, hy + 1);
            ctx.lineTo(hx + tilePx * 0.5, hy + tilePx - 1);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Semi-transparent shaped tile silhouette
        ctx.globalAlpha = isMerge ? 0.62 : 0.56;
        drawShapedTile(ctx, atlas, previewBlock, isMerge ? 0 : state.placeMeta, asx, asy, hx, hy, tilePx);
        ctx.globalAlpha = 1;

        // Tint exact AABB silhouette boxes (emerald valid / cyan fusion / crimson blocked)
        const tintCol = isMerge
          ? 'rgba(95, 214, 245, 0.28)'
          : state.canPlaceGhost
            ? 'rgba(84, 209, 122, 0.26)'
            : 'rgba(228, 87, 79, 0.3)';
        const boxBorder = isMerge ? '#5fd6f5' : state.canPlaceGhost ? '#54d17a' : '#e4574f';
        const boxes = getBlockCollisionBoxes(previewBlock, isMerge ? 0 : state.placeMeta);
        ctx.fillStyle = tintCol;
        ctx.strokeStyle = boxBorder;
        ctx.lineWidth = 2;
        if (boxes.length > 0) {
          for (const bx of boxes) {
            const rx = hx + bx.x0 * tilePx;
            const ry = hy + bx.y0 * tilePx;
            const rw = (bx.x1 - bx.x0) * tilePx;
            const rh = (bx.y1 - bx.y0) * tilePx;
            ctx.fillRect(rx, ry, rw, rh);
            ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
          }
        } else {
          ctx.fillRect(hx + 1, hy + 1, tilePx - 2, tilePx - 2);
        }

        // Floating orientation / fusion pill above hovered slab or stair
        if (state.ghostLabel && (isShaped || isMerge)) {
          this.drawNetworkPill(
            ctx,
            hx + tilePx * 0.5,
            hy - 4,
            state.ghostLabel,
            boxBorder,
            isMerge ? '#d6f7ff' : state.canPlaceGhost ? '#d1ffe0' : '#ffb8b3',
          );
        }
      }

      // Outer 1x1 cell frame
      ctx.strokeStyle =
        state.toolMode === 'wrench'
          ? '#f2c144'
          : state.toolMode === 'glue'
            ? '#79eb6a'
            : state.toolMode === 'configurator'
              ? '#5fd6f5'
              : state.toolMode === 'place' && state.selectedBlockId > 0
                ? isMerge
                  ? '#5fd6f5'
                  : state.canPlaceGhost
                    ? 'rgba(84, 209, 122, 0.72)'
                    : 'rgba(228, 87, 79, 0.85)'
                : state.layerMode === 'bg'
                  ? '#e38252'
                  : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx + 1, hy + 1, tilePx - 2, tilePx - 2);
    }

    if (state.miningTarget && state.miningTarget.progress > 0) {
      const mx = worldToScreenX(state.miningTarget.x);
      const my = worldToScreenY(state.miningTarget.y);
      const p = Math.min(1, state.miningTarget.progress);
      ctx.fillStyle = `rgba(0, 0, 0, ${(p * 0.45).toFixed(2)})`;
      ctx.fillRect(mx, my, tilePx, tilePx);
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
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

  private drawSkyAndParallax(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: World,
    state: RenderContextState,
  ): void {
    const biome = world.getBiomeAt(Math.floor(state.cameraX));
    const dt = state.dayTime; // 0=dawn, 0.25=noon, 0.5=dusk, 0.75=midnight
    const sunElev = Math.sin(dt * Math.PI * 2); // +1 noon, -1 midnight
    const sunFactor = Math.max(0, Math.min(1, 0.52 + sunElev * 0.65));

    const isDawn = dt < 0.1 || dt > 0.94;
    const isDusk = dt > 0.43 && dt < 0.58;
    const isNight = sunFactor < 0.34;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (isNight) {
      grad.addColorStop(0, '#070c18');
      grad.addColorStop(0.6, '#132038');
      grad.addColorStop(1, '#121722');
    } else if (isDawn) {
      grad.addColorStop(0, '#2a3d66');
      grad.addColorStop(0.55, '#c97b63');
      grad.addColorStop(0.85, '#f2b880');
      grad.addColorStop(1, '#262938');
    } else if (isDusk) {
      grad.addColorStop(0, '#212b4f');
      grad.addColorStop(0.52, '#b5524c');
      grad.addColorStop(0.84, '#eb9852');
      grad.addColorStop(1, '#1f2230');
    } else {
      grad.addColorStop(0, biome.skyTop);
      grad.addColorStop(0.75, biome.skyBottom);
      grad.addColorStop(1, '#1d2633');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars during Night / Twilight
    const starAlpha = Math.max(0, Math.min(1, (0.45 - sunFactor) * 2.2));
    if (starAlpha > 0.04) {
      const t = this.frameIndex * 0.05;
      for (const s of STARS) {
        const tw = 0.5 + 0.5 * Math.sin(t + s.phase);
        ctx.fillStyle = `rgba(235, 244, 255, ${(starAlpha * (0.45 + tw * 0.55)).toFixed(2)})`;
        ctx.fillRect(s.nx * w, s.ny * h, s.size, s.size);
      }
    }

    // Sun (with soft golden glow) or Moon (with crisp lunar halo)
    const celestialX = w * ((dt + 0.25) % 1);
    const celestialY = h * (0.28 - sunElev * 0.17);
    if (!isNight) {
      const sunR = isDawn || isDusk ? 46 : 40;
      const halo = ctx.createRadialGradient(celestialX, celestialY, 10, celestialX, celestialY, sunR * 2);
      halo.addColorStop(0, isDawn || isDusk ? 'rgba(255, 186, 110, 0.55)' : 'rgba(255, 245, 190, 0.45)');
      halo.addColorStop(1, 'rgba(255, 230, 150, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, sunR * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isDawn || isDusk ? '#ffd28a' : '#fff4bd';
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const moonHalo = ctx.createRadialGradient(celestialX, celestialY, 8, celestialX, celestialY, 54);
      moonHalo.addColorStop(0, 'rgba(190, 220, 255, 0.42)');
      moonHalo.addColorStop(1, 'rgba(160, 200, 255, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 54, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e4eefc';
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft drifting clouds
    const cloudOffset = (state.cameraX * 4.5 + this.frameIndex * 0.16) % (w + 260);
    ctx.fillStyle = isNight
      ? 'rgba(170, 195, 235, 0.12)'
      : isDawn || isDusk
        ? 'rgba(255, 208, 178, 0.34)'
        : 'rgba(255, 255, 255, 0.42)';
    for (let i = 0; i < 6; i++) {
      const cx = (((i * 250 - cloudOffset) % (w + 260)) + (w + 260)) % (w + 260) - 130;
      const cy = 44 + (i % 3) * 32;
      ctx.fillRect(cx, cy, 88, 17);
      ctx.fillRect(cx + 16, cy - 10, 52, 11);
    }

    // Two Soft Parallax Mountain / Hill Layers (only visible above underground depths)
    const verticalOffset = Math.max(-140, Math.min(180, (92 - state.cameraY) * 3.5));
    const horizonBase = h * 0.68 + verticalOffset;
    if (horizonBase < h + 140) {
      // Layer 1: Distant Mountain Peaks (slow parallax 0.12)
      ctx.fillStyle = isNight
        ? 'rgba(18, 28, 46, 0.78)'
        : isDawn || isDusk
          ? 'rgba(72, 54, 78, 0.56)'
          : 'rgba(64, 90, 116, 0.42)';
      this.drawParallaxRidge(ctx, w, h, horizonBase - 34, state.cameraX * 3.2, 62, 130, 0.0085);

      // Layer 2: Closer Soft Hills (medium parallax 0.28)
      ctx.fillStyle = isNight
        ? 'rgba(14, 22, 34, 0.86)'
        : isDawn || isDusk
          ? 'rgba(48, 44, 62, 0.68)'
          : 'rgba(46, 72, 82, 0.52)';
      this.drawParallaxRidge(ctx, w, h, horizonBase + 6, state.cameraX * 7.8, 38, 92, 0.013);
    }

    // Subtle atmospheric night tint
    if (sunFactor < 0.46) {
      ctx.fillStyle = `rgba(7, 12, 22, ${((0.46 - sunFactor) * 0.45).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawParallaxRidge(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    baseY: number,
    scrollX: number,
    amp1: number,
    stepPx: number,
    freq: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(0, h);
    const cols = Math.ceil(w / 28) + 2;
    for (let i = 0; i <= cols; i++) {
      const sx = i * 28;
      const wx = sx + scrollX;
      const y =
        baseY -
        Math.abs(Math.sin(wx * freq)) * amp1 -
        Math.sin(wx * (freq * 0.47) + stepPx) * (amp1 * 0.45);
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  private drawNetworkPill(
    ctx: CanvasRenderingContext2D,
    cx: number,
    topY: number,
    text: string,
    borderColor: string,
    textColor: string,
  ): void {
    ctx.font = '700 9px monospace';
    const tw = ctx.measureText(text).width;
    const pw = tw + 10;
    const ph = 14;
    const x = Math.round(cx - pw * 0.5);
    const y = Math.round(topY - ph);
    ctx.fillStyle = 'rgba(13, 17, 24, 0.86)';
    ctx.fillRect(x, y, pw, ph);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, pw, ph);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, y + 10);
    ctx.textAlign = 'left';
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
    const drawOverlayBadges = state.gogglesOn && state.zoom >= 0.82;
    let badgeBudget = 16; // Keep canvas ultra crisp & 60 FPS

    for (let wy = minY; wy <= maxY; wy++) {
      for (let wx = minX; wx <= maxX; wx++) {
        const id = world.getBlockId(wx, wy);
        if (id === ID.AIR) continue;
        const def = getBlock(id);
        const sx = worldToScreenX(wx);
        const sy = worldToScreenY(wy);

        // Animated rotating wheels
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

        // Mechanical Press animated ram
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
            const offset = (((node.angle * 4) % 1) + 1) % 1;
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

        // Warm dynamic light halo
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

        // Super Glue highlight outline
        if (world.getGlue(wx, wy) === 1 && (state.toolMode === 'glue' || state.toolMode === 'wrench')) {
          ctx.strokeStyle = 'rgba(118, 240, 108, 0.9)';
          ctx.fillStyle = 'rgba(118, 240, 108, 0.16)';
          ctx.lineWidth = 1.5;
          ctx.fillRect(sx + 1, sy + 1, tilePx - 2, tilePx - 2);
          ctx.strokeRect(sx + 1, sy + 1, tilePx - 2, tilePx - 2);
        }

        // World-Space Network Overlay Badges (Create RPM/SU, Mekanism FE, AE2/RS Channels)
        if (drawOverlayBadges && badgeBudget > 0) {
          if (kNode && (def.kinetic?.role === 'generator' || def.kinetic?.role === 'machine')) {
            badgeBudget--;
            const label = kNode.overstressed
              ? 'OVR!'
              : `${Math.abs(Math.round(kNode.effectiveRpm))} RPM`;
            this.drawNetworkPill(
              ctx,
              sx + tilePx * 0.5,
              sy - 2,
              label,
              kNode.overstressed ? '#e4574f' : '#e0ab44',
              kNode.overstressed ? '#ffa8a2' : '#ffe6ad',
            );
          } else if (
            state.networkHud &&
            def.mekanism &&
            (def.mekanism.role === 'generator' || def.mekanism.role === 'storage' || def.mekanism.role === 'reactor')
          ) {
            badgeBudget--;
            const label = `${formatCompactNum(state.networkHud.feStored)} FE`;
            this.drawNetworkPill(ctx, sx + tilePx * 0.5, sy - 2, label, '#4ce067', '#b8ffd0');
          } else if (
            state.networkHud &&
            def.storage &&
            (def.storage.role === 'controller' || def.storage.role === 'terminal')
          ) {
            badgeBudget--;
            const label = state.networkHud.channelModeAE2
              ? `${state.networkHud.channelsUsed}/${state.networkHud.channelsMax} CH`
              : 'ME/RS';
            this.drawNetworkPill(ctx, sx + tilePx * 0.5, sy - 2, label, '#7b68ee', '#d6d0ff');
          }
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

    const hx = worldToScreenX(ent.x + 0.5);
    const hy = worldToScreenY(ent.y - 0.35);
    const label = ent.hasBorehead ? 'TUNNELIER' : ent.hasOffroadWheels ? 'ROVER' : ent.hasLevitite ? 'LEVITITE' : 'DIRIGEABLE';
    this.drawNetworkPill(ctx, hx, hy, label, ent.hasLevitite ? '#b875ff' : '#d9a441', '#ffe4a3');
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    tilePx: number,
    worldToScreenX: (wx: number) => number,
    worldToScreenY: (wy: number) => number,
    gogglesOn: boolean,
    toolMode: ToolMode,
    miningActive: boolean,
  ): void {
    const px = worldToScreenX(p.x);
    const py = worldToScreenY(p.y);
    const u = tilePx / 16;

    const inAir = !p.onGround;
    const walkSwing = inAir ? 0 : Math.sin(p.walkPhase) * 3.4 * u;
    const bodyBob = inAir ? -1.2 * u : Math.abs(Math.sin(p.walkPhase)) * 0.7 * u;

    ctx.save();
    ctx.translate(px, py);

    // Ground shadow
    if (p.onGround) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(-5 * u, -1 * u, 10 * u, 2 * u);
    }

    // Legs (animated walk cycle or airborne jump tuck)
    ctx.fillStyle = '#2d394f';
    if (inAir) {
      ctx.fillRect(-4.2 * u, -9.5 * u, 3 * u, 8.2 * u);
      ctx.fillStyle = '#3a4a66';
      ctx.fillRect(1.2 * u, -11.2 * u, 3 * u, 8.2 * u);
    } else {
      ctx.fillRect(-3.5 * u + walkSwing * 0.5, -10 * u, 3 * u, 10 * u);
      ctx.fillStyle = '#3a4a66';
      ctx.fillRect(0.5 * u - walkSwing * 0.5, -10 * u, 3 * u, 10 * u);
    }

    // Torso (Create Engineer apron + brass buckle)
    ctx.fillStyle = '#8c5a32';
    ctx.fillRect(-4.5 * u, -20 * u - bodyBob, 9 * u, 10 * u);
    ctx.fillStyle = '#3d4c5c';
    ctx.fillRect(-4.5 * u, -20 * u - bodyBob, 9 * u, 3 * u);
    ctx.fillStyle = '#e0b143';
    ctx.fillRect(-1.5 * u, -12 * u - bodyBob, 3 * u, 2 * u);

    // Head
    ctx.fillStyle = '#e8be96';
    ctx.fillRect(-4 * u, -27.5 * u - bodyBob, 8 * u, 7.5 * u);
    // Engineer Cap
    ctx.fillStyle = '#4a321f';
    ctx.fillRect(-4.2 * u, -28.2 * u - bodyBob, 8.4 * u, 2.8 * u);

    // Eyes
    const eyeX = p.facing === 1 ? 1 * u : -3 * u;
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(eyeX, -24.2 * u - bodyBob, 1.8 * u, 1.8 * u);

    // Engineer's Brass Goggles
    if (gogglesOn) {
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(-4.4 * u, -25.6 * u - bodyBob, 8.8 * u, 2.4 * u);
      ctx.fillStyle = '#6fe6ff';
      ctx.fillRect(p.facing === 1 ? 0.2 * u : -3.4 * u, -25.1 * u - bodyBob, 3.2 * u, 1.5 * u);
    }

    // Front Arm with Jump Raise & Mining Swing Pivot
    const pivotX = p.facing === 1 ? 3.5 * u : -3.5 * u;
    const pivotY = -18.5 * u - bodyBob;
    let armAngle = inAir ? -0.55 * p.facing : -walkSwing * 0.06 * p.facing;
    if (miningActive) {
      armAngle = (-0.95 + Math.sin(this.frameIndex * 0.48) * 0.85) * p.facing;
    }

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(armAngle);
    ctx.fillStyle = '#734a28';
    ctx.fillRect(-1.5 * u, 0, 3 * u, 8.5 * u);

    // Held Tool Visual
    if (miningActive) {
      // Pickaxe handle + steel head
      ctx.fillStyle = '#7b532d';
      ctx.fillRect(0.4 * u * p.facing, 4.8 * u, 7.2 * u * p.facing, 1.5 * u);
      ctx.fillStyle = '#cfd9e6';
      ctx.fillRect(5.8 * u * p.facing, 2.5 * u, 2.2 * u * p.facing, 6.2 * u);
    } else if (toolMode === 'wrench') {
      ctx.fillStyle = '#e0b143';
      ctx.fillRect(0.5 * u * p.facing, 5.2 * u, 5.5 * u * p.facing, 2.1 * u);
    } else if (toolMode === 'glue') {
      ctx.fillStyle = '#6ce660';
      ctx.fillRect(0.5 * u * p.facing, 4.6 * u, 3.2 * u * p.facing, 4.2 * u);
    } else if (toolMode === 'configurator') {
      ctx.fillStyle = '#384654';
      ctx.fillRect(0.5 * u * p.facing, 5.0 * u, 5.2 * u * p.facing, 1.8 * u);
      ctx.fillStyle = '#5fd6f5';
      ctx.fillRect(4.8 * u * p.facing, 4.6 * u, 2.0 * u * p.facing, 2.6 * u);
    }
    ctx.restore();

    ctx.restore();
  }
}
