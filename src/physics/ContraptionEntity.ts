// ============================================================================
// ContraptionEntity.ts — Grid <-> Flying Airship Contraption Physics Engine
// ============================================================================

import { ID, getBlock, getBlockCollisionBoxes } from '../blocks/BlockRegistry';
import { WORLD_HEIGHT, World } from '../world/WorldGenerator';

export interface ContraptionBlock {
  rx: number; // Integer offset relative to helm (0, 0)
  ry: number;
  blockId: number;
  meta: number;
}

export interface FlightInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface SerializedContraption {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hoverLock: boolean;
  blocks: ContraptionBlock[];
}

const MAX_CONTRAPTION_BLOCKS = 180;

const DIRS: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export class ContraptionEntity {
  public id: number;
  public x: number; // World float X of local (0,0) helm tile top-left
  public y: number; // World float Y of local (0,0) helm tile top-left
  public vx = 0;
  public vy = 0;
  public hoverLock = true;
  public blocks: ContraptionBlock[];

  // Derived physical properties
  public totalMass = 1;
  public liftCapacity = 0;
  public thrustPower = 0;
  public ballastPower = 0;
  public minRx = 0;
  public maxRx = 0;
  public minRy = 0;
  public maxRy = 0;
  public rotorAngle = 0;
  public drillCooldown = 0;

  constructor(id: number, x: number, y: number, blocks: ContraptionBlock[]) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.blocks = blocks;
    this.recomputeStats();
  }

  public recomputeStats(): void {
    let mass = 0;
    let lift = 0;
    let thrust = 0;
    let ballast = 0;
    let minRx = 0;
    let maxRx = 0;
    let minRy = 0;
    let maxRy = 0;

    for (const cb of this.blocks) {
      const def = getBlock(cb.blockId);
      mass += Math.max(0.1, def.mass);
      if (def.contraption) {
        lift += def.contraption.lift ?? 0;
        thrust += def.contraption.thrust ?? 0;
        ballast += def.contraption.ballast ?? 0;
      }
      if (cb.rx < minRx) minRx = cb.rx;
      if (cb.rx > maxRx) maxRx = cb.rx;
      if (cb.ry < minRy) minRy = cb.ry;
      if (cb.ry > maxRy) maxRy = cb.ry;
    }

    this.totalMass = Math.max(0.5, mass);
    this.liftCapacity = lift;
    this.thrustPower = thrust;
    this.ballastPower = Math.max(4, ballast);
    this.minRx = minRx;
    this.maxRx = maxRx;
    this.minRy = minRy;
    this.maxRy = maxRy;
  }

  public getLiftPercent(): number {
    return Math.round((this.liftCapacity / Math.max(1, this.totalMass)) * 100);
  }

  public getThrustPercent(): number {
    return Math.min(200, Math.round((this.thrustPower / Math.max(1, this.totalMass * 0.4)) * 100));
  }

  /**
   * Assembles all glued / chassis-bound blocks around an Airship Helm into a flying entity.
   */
  public static assembleFromWorld(
    world: World,
    helmX: number,
    helmY: number,
    entityId: number,
  ): ContraptionEntity | null {
    if (world.getBlockId(helmX, helmY) !== ID.AIRSHIP_HELM) return null;

    const visited = new Set<string>([`${helmX},${helmY}`]);
    const queue: Array<[number, number]> = [[helmX, helmY]];
    const collected: Array<{ wx: number; wy: number; blockId: number; meta: number }> = [];

    const isAutoAttachable = (bId: number): boolean => {
      const d = getBlock(bId);
      return Boolean(d.contraption || d.kinetic?.role === 'contraption' || bId === ID.WINDMILL_SAIL);
    };

    while (queue.length > 0 && collected.length < MAX_CONTRAPTION_BLOCKS) {
      const [cx, cy] = queue.shift()!;
      const bId = world.getBlockId(cx, cy);
      if (bId === ID.AIR || bId === ID.BEDROCK) continue;

      const def = getBlock(bId);
      const meta = world.getMeta(cx, cy);
      collected.push({ wx: cx, wy: cy, blockId: bId, meta });

      const curGlued = world.getGlue(cx, cy) === 1;
      const isChassis = Boolean(def.contraption?.isChassis);
      const isHelm = Boolean(def.contraption?.isHelm);

      for (const [dx, dy] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        const k = `${nx},${ny}`;
        if (visited.has(k)) continue;
        if (ny < 1 || ny >= WORLD_HEIGHT - 2) continue;

        const nbId = world.getBlockId(nx, ny);
        if (nbId === ID.AIR || nbId === ID.BEDROCK) continue;
        const nbDef = getBlock(nbId);
        if (nbDef.shape === 'fluid') continue;

        const nbGlued = world.getGlue(nx, ny) === 1;
        // Connect if either block is glued, chassis, helm-adjacent airship part, or both are contraption parts
        const canConnect =
          nbGlued ||
          (curGlued && isAutoAttachable(nbId)) ||
          (isChassis && nbDef.category !== 'natural') ||
          ((isHelm || isAutoAttachable(bId)) && isAutoAttachable(nbId));

        if (canConnect) {
          visited.add(k);
          queue.push([nx, ny]);
        }
      }
    }

    if (collected.length === 0) return null;

    // Remove blocks from world grid and build local contraption coordinates
    const localBlocks: ContraptionBlock[] = [];
    for (const c of collected) {
      world.setBlock(c.wx, c.wy, ID.AIR, 0, true);
      world.setGlue(c.wx, c.wy, 0);
      localBlocks.push({
        rx: c.wx - helmX,
        ry: c.wy - helmY,
        blockId: c.blockId,
        meta: c.meta,
      });
    }

    return new ContraptionEntity(entityId, helmX, helmY, localBlocks);
  }

  /**
   * Re-integrates all contraption blocks cleanly onto the static world grid.
   */
  public disassembleToWorld(world: World): { helmX: number; helmY: number } {
    const baseX = Math.round(this.x);
    let baseY = Math.round(this.y);

    // Ensure every block fits inside vertical world bounds
    if (baseY + this.minRy < 2) baseY = 2 - this.minRy;
    if (baseY + this.maxRy > WORLD_HEIGHT - 4) baseY = WORLD_HEIGHT - 4 - this.maxRy;

    // Try slight upward shift if hull overlaps solid ground
    for (let liftTry = 0; liftTry <= 4; liftTry++) {
      let overlaps = false;
      for (const cb of this.blocks) {
        const tx = baseX + cb.rx;
        const ty = baseY - liftTry + cb.ry;
        if (getBlock(world.getBlockId(tx, ty)).solid) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        baseY -= liftTry;
        break;
      }
    }

    for (const cb of this.blocks) {
      const tx = baseX + cb.rx;
      const ty = baseY + cb.ry;
      world.setBlock(tx, ty, cb.blockId, cb.meta, true);
      world.setGlue(tx, ty, 1); // Keep glued so player can tweak & re-launch effortlessly!
    }

    return { helmX: baseX, helmY: baseY };
  }

  /**
   * Steps 2D flight physics, terrain collision, and onboard Create drills/machines.
   */
  public update(
    world: World,
    dt: number,
    input: FlightInput | null,
    onMineBlock: (blockId: number, wx: number, wy: number) => void,
    onEmitParticle: (x: number, y: number, color: string, vx: number, vy: number) => void,
  ): { dx: number; dy: number } {
    const prevX = this.x;
    const prevY = this.y;

    const accelX = 5.5 + (this.thrustPower / this.totalMass) * 5.2;
    const maxSpeedX = Math.min(14, 3.8 + (this.thrustPower / this.totalMass) * 2.8);

    const liftRatio = this.liftCapacity / Math.max(1, this.totalMass);
    const climbAuthority = 4.2 + (this.ballastPower / this.totalMass) * 4.5 + Math.min(4, liftRatio * 2.2);
    const maxSpeedY = Math.min(9.5, 3.2 + liftRatio * 2.4);

    // Horizontal propulsion
    if (input?.left) {
      this.vx -= accelX * dt;
    } else if (input?.right) {
      this.vx += accelX * dt;
    } else {
      // Smooth aerodynamic damping
      this.vx *= Math.max(0, 1 - dt * 3.2);
      if (Math.abs(this.vx) < 0.03) this.vx = 0;
    }
    this.vx = Math.max(-maxSpeedX, Math.min(maxSpeedX, this.vx));

    // Vertical ballast & buoyancy
    if (input?.up) {
      this.vy -= climbAuthority * dt;
    } else if (input?.down) {
      this.vy += climbAuthority * dt;
    } else if (this.hoverLock && liftRatio >= 0.45) {
      this.vy *= Math.max(0, 1 - dt * 4.8);
      if (Math.abs(this.vy) < 0.03) this.vy = 0;
    } else {
      // Gentle gravity if heavily overloaded or stabilizer disabled
      const netGravity = Math.max(0, 1.0 - liftRatio) * 5.5;
      this.vy += netGravity * dt;
      this.vy *= Math.max(0, 1 - dt * 1.4);
    }
    this.vy = Math.max(-maxSpeedY, Math.min(maxSpeedY, this.vy));

    // Onboard Drills & Saws mine terrain ahead while flying!
    this.drillCooldown = Math.max(0, this.drillCooldown - dt);
    if (this.drillCooldown <= 0) {
      this.runOnboardDrills(world, onMineBlock, onEmitParticle);
    }

    // Move horizontally with collision check
    const targetX = this.x + this.vx * dt;
    if (!this.collidesWorld(world, targetX, this.y)) {
      this.x = targetX;
    } else {
      this.vx = 0;
    }

    // Move vertically with collision check & ceiling clamp
    const targetY = Math.max(4 - this.minRy, Math.min(WORLD_HEIGHT - 5 - this.maxRy, this.y + this.vy * dt));
    if (!this.collidesWorld(world, this.x, targetY)) {
      this.y = targetY;
    } else {
      this.vy = 0;
    }

    // Visual rotor & thruster animations + steam/propeller particles
    const speedMag = Math.hypot(this.vx, this.vy);
    this.rotorAngle += (5.5 + speedMag * 1.8) * dt;

    if (speedMag > 0.6 && Math.random() < dt * 14) {
      for (const cb of this.blocks) {
        if (cb.blockId === ID.STEAM_THRUSTER || cb.blockId === ID.KINETIC_PROPELLER) {
          onEmitParticle(
            this.x + cb.rx + 0.5,
            this.y + cb.ry + 0.5,
            cb.blockId === ID.STEAM_THRUSTER ? '#e8f1f5' : '#ffe199',
            -this.vx * 0.4 + (Math.random() - 0.5),
            -0.5 + (Math.random() - 0.5),
          );
        }
      }
    }

    return { dx: this.x - prevX, dy: this.y - prevY };
  }

  private runOnboardDrills(
    world: World,
    onMineBlock: (blockId: number, wx: number, wy: number) => void,
    onEmitParticle: (x: number, y: number, color: string, vx: number, vy: number) => void,
  ): void {
    const dirX = Math.abs(this.vx) > 0.15 ? Math.sign(this.vx) : 1;
    for (const cb of this.blocks) {
      const def = getBlock(cb.blockId);
      if (!def.contraption?.drill) continue;

      const wx = Math.floor(this.x + cb.rx + 0.5 + dirX * 0.9);
      const wy = Math.floor(this.y + cb.ry + 0.5);
      const targetId = world.getBlockId(wx, wy);
      const targetDef = getBlock(targetId);

      if (targetId !== ID.AIR && targetDef.hardness >= 0 && targetDef.shape !== 'fluid') {
        world.setBlock(wx, wy, ID.AIR, 0, true);
        onMineBlock(targetId, wx, wy);
        for (let i = 0; i < 4; i++) {
          onEmitParticle(wx + 0.5, wy + 0.5, targetDef.color, -dirX * 2 + (Math.random() - 0.5), -1.5);
        }
        this.drillCooldown = 0.08;
      }
    }
  }

  private collidesWorld(world: World, testX: number, testY: number): boolean {
    const pad = 0.08;
    for (const cb of this.blocks) {
      const def = getBlock(cb.blockId);
      if (!def.solid) continue;
      const wx0 = Math.floor(testX + cb.rx + pad);
      const wx1 = Math.floor(testX + cb.rx + 1 - pad);
      const wy0 = Math.floor(testY + cb.ry + pad);
      const wy1 = Math.floor(testY + cb.ry + 1 - pad);

      for (let wy = wy0; wy <= wy1; wy++) {
        for (let wx = wx0; wx <= wx1; wx++) {
          const wId = world.getBlockId(wx, wy);
          if (wId === ID.AIR) continue;
          const wDef = getBlock(wId);
          if (!wDef.solid) continue;
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Returns all world-space collision AABBs of this flying contraption for player deck walking.
   */
  public getWorldCollisionBoxes(): Array<{ x0: number; y0: number; x1: number; y1: number }> {
    const out: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    for (const cb of this.blocks) {
      const def = getBlock(cb.blockId);
      if (!def.solid) continue;
      // Don't collide player with helm or lanterns so player can walk right through helm & torches on deck
      if (cb.blockId === ID.AIRSHIP_HELM || def.pattern === 'lantern') continue;
      const locals = getBlockCollisionBoxes(def, cb.meta);
      for (const b of locals) {
        out.push({
          x0: this.x + cb.rx + b.x0,
          y0: this.y + cb.ry + b.y0,
          x1: this.x + cb.rx + b.x1,
          y1: this.y + cb.ry + b.y1,
        });
      }
    }
    return out;
  }

  public getHelmWorldCenter(): { x: number; y: number } {
    return { x: this.x + 0.5, y: this.y + 0.5 };
  }

  public serialize(): SerializedContraption {
    return {
      id: this.id,
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      hoverLock: this.hoverLock,
      blocks: this.blocks.map((b) => ({ ...b })),
    };
  }

  public static deserialize(data: SerializedContraption): ContraptionEntity {
    const ent = new ContraptionEntity(data.id, data.x, data.y, data.blocks);
    ent.vx = data.vx;
    ent.vy = data.vy;
    ent.hoverLock = data.hoverLock;
    return ent;
  }
}
