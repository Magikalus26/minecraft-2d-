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
  drillsEnabled?: boolean;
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
  public drillsEnabled = true;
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
  public cogX = 0;
  public cogY = 0;
  public hasLevitite = false;
  public hasWings = false;
  public hasGyro = false;
  public hasOffroadWheels = false;
  public hasBorehead = false;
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
    let sumMx = 0;
    let sumMy = 0;
    let lift = 0;
    let thrust = 0;
    let ballast = 0;
    let hasBurner = false;
    let hasBalloon = false;
    let hasLevitite = false;
    let hasWings = false;
    let hasGyro = false;
    let hasWheels = false;
    let hasBorehead = false;
    let minRx = 0;
    let maxRx = 0;
    let minRy = 0;
    let maxRy = 0;

    for (const cb of this.blocks) {
      const def = getBlock(cb.blockId);
      const m = Math.max(0.05, def.mass);
      mass += m;
      sumMx += m * cb.rx;
      sumMy += m * cb.ry;
      if (def.pattern === 'balloon') hasBalloon = true;
      if (def.contraption) {
        lift += def.contraption.lift ?? 0;
        thrust += def.contraption.thrust ?? 0;
        ballast += def.contraption.ballast ?? 0;
        if (def.contraption.isBurner) hasBurner = true;
        if (def.contraption.isLevitite) hasLevitite = true;
        if (def.contraption.isWing) hasWings = true;
        if (def.contraption.isGyro) hasGyro = true;
        if (def.contraption.isOffroadWheel) hasWheels = true;
        if (def.contraption.isBorehead) hasBorehead = true;
      }
      if (cb.rx < minRx) minRx = cb.rx;
      if (cb.rx > maxRx) maxRx = cb.rx;
      if (cb.ry < minRy) minRy = cb.ry;
      if (cb.ry > maxRy) maxRy = cb.ry;
    }

    if (hasBurner && hasBalloon) lift *= 1.35;

    this.totalMass = Math.max(0.5, mass);
    this.cogX = sumMx / this.totalMass;
    this.cogY = sumMy / this.totalMass;
    this.liftCapacity = lift;
    this.thrustPower = thrust;
    this.ballastPower = Math.max(4, ballast);
    this.hasLevitite = hasLevitite;
    this.hasWings = hasWings;
    this.hasGyro = hasGyro;
    this.hasOffroadWheels = hasWheels;
    this.hasBorehead = hasBorehead;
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

  public getPitchDeg(): number {
    const raw = -this.vy * 2.4 + this.cogX * 0.65;
    return Math.max(-25, Math.min(25, Math.round(raw)));
  }

  /**
   * Assembles all glued / chassis-bound blocks around an Airship Helm, Physics Assembler,
   * Steering Wheel, or Pilot Seat into a free 2D rigid contraption entity.
   */
  public static assembleFromWorld(
    world: World,
    helmX: number,
    helmY: number,
    entityId: number,
  ): ContraptionEntity | null {
    const rootDef = getBlock(world.getBlockId(helmX, helmY));
    if (!rootDef.contraption?.isHelm && !rootDef.contraption?.isAssembler) return null;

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
      const isHelm = Boolean(def.contraption?.isHelm || def.contraption?.isAssembler);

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

    if (baseY + this.minRy < 2) baseY = 2 - this.minRy;
    if (baseY + this.maxRy > WORLD_HEIGHT - 4) baseY = WORLD_HEIGHT - 4 - this.maxRy;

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
      world.setGlue(tx, ty, 1);
    }

    return { helmX: baseX, helmY: baseY };
  }

  /**
   * Steps 2D Aeronautics flight, Offroad Rover traction, Tunnelier boring & terrain collisions.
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
    const maxSpeedX = Math.min(16, 4.0 + (this.thrustPower / this.totalMass) * 3.0);

    // Aerofoil wings add dynamic aerodynamic lift proportional to horizontal airspeed
    const wingBonus = this.hasWings ? Math.abs(this.vx) * 2.5 : 0;
    const effectiveLift = this.liftCapacity + wingBonus;
    const liftRatio = effectiveLift / Math.max(1, this.totalMass);
    const climbAuthority = 4.2 + (this.ballastPower / this.totalMass) * 4.5 + Math.min(5, liftRatio * 2.2);
    const maxSpeedY = Math.min(10.5, 3.2 + liftRatio * 2.4);

    // Horizontal propulsion
    if (input?.left) {
      this.vx -= accelX * dt;
    } else if (input?.right) {
      this.vx += accelX * dt;
    } else {
      const damping = this.hasGyro ? 4.4 : 3.2;
      this.vx *= Math.max(0, 1 - dt * damping);
      if (Math.abs(this.vx) < 0.03) this.vx = 0;
    }
    this.vx = Math.max(-maxSpeedX, Math.min(maxSpeedX, this.vx));

    // Vertical ballast, Levitite anti-gravity, Gyro stabilization, or Offroad ground gravity
    if (input?.up) {
      this.vy -= climbAuthority * dt;
    } else if (input?.down) {
      this.vy += climbAuthority * dt;
    } else if ((this.hoverLock || this.hasLevitite || this.hasGyro) && liftRatio >= 0.45) {
      this.vy *= Math.max(0, 1 - dt * (this.hasGyro ? 6.5 : 4.8));
      if (Math.abs(this.vy) < 0.03) this.vy = 0;
    } else if (this.hasOffroadWheels && liftRatio < 0.8) {
      // Ground rover gravity pulls gently onto terrain
      this.vy = Math.min(12, this.vy + 14 * dt);
    } else {
      const netGravity = Math.max(0, 1.0 - liftRatio) * 5.5;
      this.vy += netGravity * dt;
      this.vy *= Math.max(0, 1 - dt * 1.4);
    }
    this.vy = Math.max(-maxSpeedY, Math.min(maxSpeedY, this.vy));

    // Onboard Drills, Saws & Borehead Tunneliers mine terrain ahead!
    this.drillCooldown = Math.max(0, this.drillCooldown - dt);
    if (this.drillCooldown <= 0) {
      this.runOnboardDrills(world, onMineBlock, onEmitParticle);
    }

    // Move horizontally with Offroad Rover 1-block slope climbing!
    const targetX = this.x + this.vx * dt;
    if (!this.collidesWorld(world, targetX, this.y)) {
      this.x = targetX;
    } else if (this.hasOffroadWheels && !this.collidesWorld(world, targetX, this.y - 1.05)) {
      // Smoothly climb 1-block terrain steps on Offroad Tires
      this.x = targetX;
      this.y -= 1.02;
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

    // Visual rotor, borehead & wheel animations + exhaust particles
    const speedMag = Math.hypot(this.vx, this.vy);
    this.rotorAngle += (5.5 + speedMag * 2.0) * dt;

    if (speedMag > 0.5 && Math.random() < dt * 14) {
      for (const cb of this.blocks) {
        const d = getBlock(cb.blockId);
        if (cb.blockId === ID.STEAM_THRUSTER || cb.blockId === ID.KINETIC_PROPELLER || d.contraption?.isBurner || d.contraption?.isLevitite) {
          const col = d.contraption?.isLevitite ? '#c8a6ff' : d.contraption?.isBurner ? '#ff9836' : '#e8f1f5';
          onEmitParticle(
            this.x + cb.rx + 0.5,
            this.y + cb.ry + 0.5,
            col,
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
    if (!this.drillsEnabled) return;
    const dirX = Math.abs(this.vx) > 0.15 ? Math.sign(this.vx) : 1;
    for (const cb of this.blocks) {
      const def = getBlock(cb.blockId);
      if (!def.contraption?.drill && !def.contraption?.isBorehead) continue;

      const boreOffsets = def.contraption.isBorehead ? [-1, 0, 1] : [0];
      for (const oy of boreOffsets) {
        const wx = Math.floor(this.x + cb.rx + 0.5 + dirX * 0.95);
        const wy = Math.floor(this.y + cb.ry + 0.5 + oy);
        if (wy < 1 || wy >= WORLD_HEIGHT - 2) continue;
        const targetId = world.getBlockId(wx, wy);
        const targetDef = getBlock(targetId);

        if (targetId !== ID.AIR && targetDef.hardness >= 0 && targetDef.shape !== 'fluid') {
          world.setBlock(wx, wy, ID.AIR, 0, true);
          onMineBlock(targetId, wx, wy);
          for (let i = 0; i < 3; i++) {
            onEmitParticle(wx + 0.5, wy + 0.5, targetDef.color, -dirX * 2 + (Math.random() - 0.5), -1.5);
          }
          this.drillCooldown = 0.07;
        }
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
   * Returns all world-space collision AABBs of this contraption for walking on deck.
   */
  public getWorldCollisionBoxes(): Array<{ x0: number; y0: number; x1: number; y1: number }> {
    const out: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    for (const cb of this.blocks) {
      const def = getBlock(cb.blockId);
      if (!def.solid) continue;
      if (def.contraption?.isHelm || def.contraption?.isAssembler || def.pattern === 'lantern') continue;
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
      drillsEnabled: this.drillsEnabled,
      blocks: this.blocks.map((b) => ({ ...b })),
    };
  }

  public static deserialize(data: SerializedContraption): ContraptionEntity {
    const ent = new ContraptionEntity(data.id, data.x, data.y, data.blocks);
    ent.vx = data.vx;
    ent.vy = data.vy;
    ent.hoverLock = data.hoverLock;
    ent.drillsEnabled = data.drillsEnabled ?? true;
    return ent;
  }
}
