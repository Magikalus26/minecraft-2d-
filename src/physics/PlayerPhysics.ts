// ============================================================================
// PlayerPhysics.ts — Smooth AABB, Horizontal/Vertical Slabs, 4-Way Stairs & Airship Deck Riding
// ============================================================================

import { ID, getBlock, getBlockCollisionBoxes } from '../blocks/BlockRegistry';
import { WORLD_HEIGHT, World } from '../world/WorldGenerator';
import { ContraptionEntity } from './ContraptionEntity';

export interface PlayerState {
  x: number;         // Center X in world blocks
  y: number;         // Feet Y in world blocks (bounding box spans [x-w/2, x+w/2] x [y-h, y])
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  onGround: boolean;
  inFluid: boolean;
  onLadder: boolean;
  walkPhase: number;
  pilotingId: number | null;
  standingOnContraptionId: number | null;
}

export interface MoveInput {
  moveX: number;     // -1 .. +1 analog
  moveY: number;     // -1 up .. +1 down analog
  jump: boolean;
}

interface WorldBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function createPlayer(spawnX: number, spawnY: number): PlayerState {
  return {
    x: spawnX + 0.5,
    y: spawnY,
    vx: 0,
    vy: 0,
    width: 0.64,
    height: 1.72,
    facing: 1,
    onGround: false,
    inFluid: false,
    onLadder: false,
    walkPhase: 0,
    pilotingId: null,
    standingOnContraptionId: null,
  };
}

function gatherNearbyBoxes(
  world: World,
  contraptions: ContraptionEntity[],
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): WorldBox[] {
  const boxes: WorldBox[] = [];
  const x0 = Math.floor(minX) - 1;
  const x1 = Math.floor(maxX) + 1;
  const y0 = Math.max(0, Math.floor(minY) - 1);
  const y1 = Math.min(WORLD_HEIGHT - 1, Math.floor(maxY) + 1);

  for (let wy = y0; wy <= y1; wy++) {
    for (let wx = x0; wx <= x1; wx++) {
      const id = world.getBlockId(wx, wy);
      if (id === ID.AIR) continue;
      const def = getBlock(id);
      if (!def.solid) continue;
      const meta = world.getMeta(wx, wy);
      const locals = getBlockCollisionBoxes(def, meta);
      for (const lb of locals) {
        boxes.push({
          x0: wx + lb.x0,
          y0: wy + lb.y0,
          x1: wx + lb.x1,
          y1: wy + lb.y1,
        });
      }
    }
  }

  for (const ent of contraptions) {
    // Quick broadphase reject
    if (
      ent.x + ent.maxRx + 2 < minX ||
      ent.x + ent.minRx - 2 > maxX ||
      ent.y + ent.maxRy + 2 < minY ||
      ent.y + ent.minRy - 2 > maxY
    ) {
      continue;
    }
    const cBoxes = ent.getWorldCollisionBoxes();
    for (const b of cBoxes) boxes.push(b);
  }

  return boxes;
}

function intersects(px0: number, py0: number, px1: number, py1: number, b: WorldBox): boolean {
  const eps = 1e-4;
  return px0 + eps < b.x1 && px1 - eps > b.x0 && py0 + eps < b.y1 && py1 - eps > b.y0;
}

export function stepPlayerPhysics(
  player: PlayerState,
  world: World,
  contraptions: ContraptionEntity[],
  contraptionDeltas: Map<number, { dx: number; dy: number }>,
  input: MoveInput,
  dt: number,
): void {
  // If piloting an airship, smoothly lock player to the helm position
  if (player.pilotingId !== null) {
    const ship = contraptions.find((c) => c.id === player.pilotingId);
    if (ship) {
      const helm = ship.getHelmWorldCenter();
      player.x = helm.x;
      player.y = helm.y + 0.5;
      player.vx = ship.vx;
      player.vy = ship.vy;
      player.onGround = true;
      return;
    } else {
      player.pilotingId = null;
    }
  }

  // If standing on a flying contraption deck, carry the player seamlessly with its displacement!
  if (player.standingOnContraptionId !== null) {
    const delta = contraptionDeltas.get(player.standingOnContraptionId);
    if (delta) {
      player.x += delta.dx;
      player.y += delta.dy;
    }
  }

  const centerBlockId = world.getBlockId(Math.floor(player.x), Math.floor(player.y - 0.5));
  const feetBlockId = world.getBlockId(Math.floor(player.x), Math.floor(player.y - 0.1));
  const centerDef = getBlock(centerBlockId);
  const feetDef = getBlock(feetBlockId);

  player.inFluid = centerDef.shape === 'fluid' || feetDef.shape === 'fluid';
  player.onLadder = centerBlockId === ID.AIR ? feetBlockId === 361 : centerBlockId === 361 || feetBlockId === 361;

  // Horizontal velocity from stick/keyboard
  const maxRunSpeed = player.inFluid ? 4.4 : 7.4;
  const targetVx = input.moveX * maxRunSpeed;
  const accel = player.onGround ? 46 : 26;
  player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);
  if (Math.abs(input.moveX) > 0.08) {
    player.facing = input.moveX > 0 ? 1 : -1;
  }

  // Gravity, Swimming, Ladder Climbing, Jump
  if (player.onLadder) {
    player.vy = input.moveY * 5.2;
    if (input.jump) player.vy = -5.6;
  } else if (player.inFluid) {
    player.vy += 9.5 * dt;
    if (input.jump || input.moveY < -0.35) {
      player.vy = Math.max(-5.2, player.vy - 24 * dt);
    }
    player.vy *= Math.max(0, 1 - dt * 3.2);
  } else {
    player.vy = Math.min(26, player.vy + 29.5 * dt);
    if (input.jump && player.onGround) {
      player.vy = -11.2;
      player.onGround = false;
    }
  }

  const hw = player.width * 0.5;
  const h = player.height;

  // Gather candidate collision boxes around swept player trajectory
  const boxes = gatherNearbyBoxes(
    world,
    contraptions,
    Math.min(player.x, player.x + player.vx * dt) - hw - 0.5,
    Math.min(player.y, player.y + player.vy * dt) - h - 0.8,
    Math.max(player.x, player.x + player.vx * dt) + hw + 0.5,
    Math.max(player.y, player.y + player.vy * dt) + 0.8,
  );

  // 1. Resolve Horizontal Movement with Smooth Auto-Step for Bottom Slabs & Normal Stairs (<= 0.56 block step!)
  const nextX = player.x + player.vx * dt;
  let blockedX = false;
  let stepTargetY = player.y;
  let hasStepCandidate = false;

  for (const b of boxes) {
    if (intersects(nextX - hw, player.y - h, nextX + hw, player.y, b)) {
      const stepHeight = player.y - b.y0;
      if (player.onGround && stepHeight > 0 && stepHeight <= 0.56) {
        stepTargetY = Math.min(stepTargetY, b.y0);
        hasStepCandidate = true;
      } else {
        blockedX = true;
      }
    }
  }

  // Try stepping up onto a bottom slab or stair tread (also handles sprinting into 2-step stairs cleanly)
  if (hasStepCandidate && stepTargetY < player.y) {
    const canClearAt = (testX: number, testY: number): boolean => {
      for (const b of boxes) {
        if (intersects(testX - hw, testY - h, testX + hw, testY, b)) return false;
      }
      return true;
    };

    if (canClearAt(nextX, stepTargetY)) {
      player.x = nextX;
      player.y = stepTargetY;
      blockedX = false;
    } else if (blockedX) {
      // Check if we can step up halfway (onto lower stair step) before hitting the upper riser
      const midX = player.x + (nextX - player.x) * 0.5;
      if (canClearAt(midX, stepTargetY)) {
        player.x = midX;
        player.y = stepTargetY;
        blockedX = false;
      }
    } else {
      blockedX = true;
    }
  } else if (!blockedX) {
    player.x = nextX;
  }

  if (blockedX) {
    // Push flush against nearest blocking wall
    let resolvedX = nextX;
    for (const b of boxes) {
      if (intersects(resolvedX - hw, player.y - h, resolvedX + hw, player.y, b)) {
        if (player.vx > 0) {
          resolvedX = Math.min(resolvedX, b.x0 - hw);
        } else if (player.vx < 0) {
          resolvedX = Math.max(resolvedX, b.x1 + hw);
        }
      }
    }
    player.x = resolvedX;
    player.vx = 0;
  }

  // 2. Resolve Vertical Movement
  const nextY = player.y + player.vy * dt;
  player.onGround = false;
  let resolvedY = nextY;

  for (const b of boxes) {
    if (intersects(player.x - hw, resolvedY - h, player.x + hw, resolvedY, b)) {
      if (player.vy >= 0) {
        resolvedY = Math.min(resolvedY, b.y0);
        player.vy = 0;
        player.onGround = true;
      } else {
        resolvedY = Math.max(resolvedY, b.y1 + h);
        player.vy = 0;
      }
    }
  }

  player.y = Math.max(h + 1, Math.min(WORLD_HEIGHT - 2, resolvedY));

  // Detect if player is currently standing on a flying contraption deck
  player.standingOnContraptionId = null;
  if (player.onGround) {
    for (const ent of contraptions) {
      const cBoxes = ent.getWorldCollisionBoxes();
      for (const b of cBoxes) {
        if (
          player.x + hw > b.x0 &&
          player.x - hw < b.x1 &&
          Math.abs(player.y - b.y0) < 0.12
        ) {
          player.standingOnContraptionId = ent.id;
          break;
        }
      }
      if (player.standingOnContraptionId !== null) break;
    }
  }

  // Walk animation cycle
  if (Math.abs(player.vx) > 0.3 && player.onGround) {
    player.walkPhase += Math.abs(player.vx) * dt * 2.2;
  } else {
    player.walkPhase *= 0.85;
  }
}
