// ============================================================================
// TouchControls.ts — iPhone 16e Multi-Touch Stick, Separated Mine/Action,
// Compact Tool Sidebar, Pinch/Preset Zoom, Flight HUD & Keyboard/Mouse
// ============================================================================

import { BlockShape } from '../blocks/BlockRegistry';
import { FlightInput } from '../physics/ContraptionEntity';
import { MoveInput } from '../physics/PlayerPhysics';

export type ToolMode = 'place' | 'wrench' | 'glue' | 'configurator';
export type LayerMode = 'fg' | 'bg';
export type OrientationLock = 'auto' | 0 | 1 | 2 | 3;

const ZOOM_PRESETS = [0.75, 1.05, 1.45, 1.95];

export interface ControlsCallbacks {
  onModeChange: (mode: ToolMode) => void;
  onLayerToggle: (layer: LayerMode) => void;
  onRotate: (lock: OrientationLock, label: string) => void;
  onZoomChange: (zoom: number) => void;
  onCanvasActionStart: (screenX: number, screenY: number, button: number, pointerType: string) => void;
  onCanvasActionMove: (screenX: number, screenY: number) => void;
  onCanvasActionEnd: (cancelled: boolean) => void;
  onMineHold: (active: boolean) => void;
  onPrimaryActionHold: (active: boolean) => void;
  onOpenWirelessGrid: () => void;
  onFlightToggleHover: () => void;
  onFlightToggleDrills: () => void;
  onFlightExitToDeck: () => void;
  onFlightDisassemble: () => void;
  onHotbarKey: (slot: number) => void;
  onDropItemKey: () => void;
  onToggleInventoryKey: () => void;
  onTogglePonderKey: () => void;
  onToggleGogglesKey: () => void;
}

export class TouchControls {
  private canvas: HTMLCanvasElement;
  private cb: ControlsCallbacks;

  public toolMode: ToolMode = 'place';
  public layerMode: LayerMode = 'fg';
  public orientationLock: OrientationLock = 'auto';
  public placeMeta = 0;
  public zoom = 1.05;
  private selectedShape: BlockShape = 'full';

  // Virtual Joystick state
  private stickPointerId: number | null = null;
  private stickCenterX = 0;
  private stickCenterY = 0;
  private stickX = 0;
  private stickY = 0;
  private jumpButtonHeld = false;

  // Multi-touch Canvas & Pinch-to-Zoom tracking
  private activeCanvasPointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 1.05;
  private isPinching = false;

  // Keyboard state
  private keys = new Set<string>();

  // Vehicle flight buttons state
  private flightBtnState: FlightInput = { left: false, right: false, up: false, down: false };

  // DOM references
  private joyBase: HTMLElement;
  private joyKnob: HTMLElement;
  private touchLeft: HTMLElement;
  private touchRight: HTMLElement;
  private flightHud: HTMLElement;
  private btnLayer: HTMLElement;
  private btnRotate: HTMLElement;
  private btnAction: HTMLElement;
  private actionMainIcon: HTMLElement;
  private actionMainLabel: HTMLElement;

  constructor(canvas: HTMLCanvasElement, callbacks: ControlsCallbacks) {
    this.canvas = canvas;
    this.cb = callbacks;

    this.joyBase = document.getElementById('joystick-base')!;
    this.joyKnob = document.getElementById('joystick-knob')!;
    this.touchLeft = document.getElementById('touch-left')!;
    this.touchRight = document.getElementById('touch-right')!;
    this.flightHud = document.getElementById('flight-hud')!;
    this.btnLayer = document.getElementById('btn-layer')!;
    this.btnRotate = document.getElementById('btn-rotate')!;
    this.btnAction = document.getElementById('btn-action')!;
    this.actionMainIcon = document.getElementById('action-main-icon')!;
    this.actionMainLabel = document.getElementById('action-main-label')!;

    this.bindJoystick();
    this.bindActionButtons();
    this.bindFlightControls();
    this.bindCanvasPointers();
    this.bindKeyboard();
    this.refreshActionAppearance();
    this.refreshOrientationButton();
  }

  public setToolMode(mode: ToolMode, silent = false): void {
    this.toolMode = mode;
    this.refreshActionAppearance();
    if (!silent) this.cb.onModeChange(mode);
  }

  private refreshActionAppearance(): void {
    document.querySelectorAll<HTMLElement>('.touch-mode').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === this.toolMode);
    });
    const map: Record<ToolMode, [string, string]> = {
      place: ['▣', 'POSER'],
      wrench: ['🔧', 'CLÉ'],
      glue: ['🧪', 'GLUE'],
      configurator: ['⚙', 'CFG'],
    };
    this.actionMainIcon.textContent = map[this.toolMode][0];
    this.actionMainLabel.textContent = map[this.toolMode][1];
    this.btnAction.classList.toggle('mode-special', this.toolMode !== 'place');
  }

  public cycleZoomPreset(): number {
    let nextIdx = 0;
    for (let i = 0; i < ZOOM_PRESETS.length; i++) {
      if (ZOOM_PRESETS[i] > this.zoom + 0.08) {
        nextIdx = i;
        break;
      }
    }
    this.zoom = ZOOM_PRESETS[nextIdx];
    this.cb.onZoomChange(this.zoom);
    return this.zoom;
  }

  public setPilotingUI(active: boolean): void {
    this.flightHud.classList.toggle('hidden', !active);
    this.touchLeft.classList.toggle('hidden', active);
    this.touchRight.classList.toggle('hidden', active);
    if (!active) {
      this.flightBtnState = { left: false, right: false, up: false, down: false };
    }
  }

  public updateFlightTelemetry(
    vehicleName: string,
    altitude: number,
    vSpeed: number,
    hSpeed: number,
    pitchDeg: number,
    mass: number,
    liftPct: number,
    hoverLock: boolean,
    drillsEnabled: boolean,
  ): void {
    const titleEl = document.getElementById('flight-vehicle-name');
    if (titleEl) titleEl.textContent = `⚙ ${vehicleName}`;
    const altEl = document.getElementById('flight-alt');
    if (altEl) altEl.textContent = `${altitude}m`;
    const vEl = document.getElementById('flight-vspd');
    if (vEl) vEl.textContent = `${vSpeed >= 0 ? '+' : ''}${vSpeed.toFixed(1)}`;
    const hEl = document.getElementById('flight-hspd');
    if (hEl) hEl.textContent = Math.abs(hSpeed).toFixed(1);
    const pEl = document.getElementById('flight-pitch');
    if (pEl) pEl.textContent = `${pitchDeg >= 0 ? '+' : ''}${pitchDeg}°`;
    const lEl = document.getElementById('flight-lift');
    if (lEl) lEl.textContent = `${liftPct}%`;
    const mEl = document.getElementById('flight-mass');
    if (mEl) mEl.textContent = `${mass.toFixed(1)}t`;

    const btnHover = document.getElementById('btn-flight-hover');
    if (btnHover) {
      btnHover.classList.toggle('active', hoverLock);
      btnHover.textContent = hoverLock ? 'STAB ON' : 'STAB OFF';
    }
    const btnDrills = document.getElementById('btn-flight-drills');
    if (btnDrills) {
      btnDrills.classList.toggle('active', drillsEnabled);
      btnDrills.textContent = drillsEnabled ? '⛏ FORAGE ON' : '⛏ FORAGE OFF';
    }
  }

  public getMoveInput(): MoveInput {
    let moveX = this.stickX;
    let moveY = this.stickY;

    if (this.keys.has('KeyA') || this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('KeyZ') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;

    moveX = Math.max(-1, Math.min(1, moveX));
    moveY = Math.max(-1, Math.min(1, moveY));

    const jump =
      this.jumpButtonHeld ||
      this.stickY < -0.72 ||
      this.keys.has('Space') ||
      this.keys.has('KeyW') ||
      this.keys.has('KeyZ') ||
      this.keys.has('ArrowUp');

    return { moveX, moveY, jump };
  }

  public getFlightInput(): FlightInput {
    return {
      left: this.flightBtnState.left || this.keys.has('KeyA') || this.keys.has('KeyQ') || this.keys.has('ArrowLeft'),
      right: this.flightBtnState.right || this.keys.has('KeyD') || this.keys.has('ArrowRight'),
      up: this.flightBtnState.up || this.keys.has('KeyW') || this.keys.has('KeyZ') || this.keys.has('ArrowUp') || this.keys.has('Space'),
      down: this.flightBtnState.down || this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.keys.has('ShiftLeft'),
    };
  }

  private bindJoystick(): void {
    const maxR = 34;

    const updateStick = (clientX: number, clientY: number) => {
      const dx = clientX - this.stickCenterX;
      const dy = clientY - this.stickCenterY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;
      this.joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;

      const normX = kx / maxR;
      const normY = ky / maxR;
      this.stickX = Math.abs(normX) < 0.14 ? 0 : normX;
      this.stickY = Math.abs(normY) < 0.14 ? 0 : normY;
    };

    const resetStick = () => {
      this.stickPointerId = null;
      this.stickX = 0;
      this.stickY = 0;
      this.joyKnob.style.transform = 'translate(0px, 0px)';
    };

    this.joyBase.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.stickPointerId !== null) return;
      this.stickPointerId = e.pointerId;
      this.joyBase.setPointerCapture(e.pointerId);
      const rect = this.joyBase.getBoundingClientRect();
      this.stickCenterX = rect.left + rect.width * 0.5;
      this.stickCenterY = rect.top + rect.height * 0.5;
      updateStick(e.clientX, e.clientY);
    });

    this.joyBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stickPointerId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });

    this.joyBase.addEventListener('pointerup', (e) => {
      if (e.pointerId === this.stickPointerId) resetStick();
    });
    this.joyBase.addEventListener('pointercancel', (e) => {
      if (e.pointerId === this.stickPointerId) resetStick();
    });

    const btnJump = document.getElementById('btn-jump')!;
    btnJump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.jumpButtonHeld = true;
      btnJump.classList.add('pressed');
    });
    const endJump = () => {
      this.jumpButtonHeld = false;
      btnJump.classList.remove('pressed');
    };
    btnJump.addEventListener('pointerup', endJump);
    btnJump.addEventListener('pointercancel', endJump);
    btnJump.addEventListener('pointerleave', endJump);
  }

  private bindActionButtons(): void {
    // Special tool sidebar toggles (clicking an active special tool returns cleanly to 'place')
    document.querySelectorAll<HTMLElement>('.touch-mode').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mode = btn.dataset.mode as ToolMode;
        if (!mode) return;
        this.setToolMode(this.toolMode === mode ? 'place' : mode);
      });
    });

    this.btnLayer.addEventListener('click', (e) => {
      e.stopPropagation();
      this.layerMode = this.layerMode === 'fg' ? 'bg' : 'fg';
      this.btnLayer.textContent = this.layerMode === 'fg' ? 'AVANT' : 'FOND';
      this.btnLayer.classList.toggle('active-bg', this.layerMode === 'bg');
      this.cb.onLayerToggle(this.layerMode);
    });

    this.btnRotate.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleRotation();
    });

    document.getElementById('btn-wireless-grid')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onOpenWirelessGrid();
    });

    // Dedicated MINER button (never accidentally places)
    const btnMine = document.getElementById('btn-mine')!;
    btnMine.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      btnMine.classList.add('pressed');
      this.cb.onMineHold(true);
    });
    const endMine = () => {
      btnMine.classList.remove('pressed');
      this.cb.onMineHold(false);
    };
    btnMine.addEventListener('pointerup', endMine);
    btnMine.addEventListener('pointercancel', endMine);
    btnMine.addEventListener('pointerleave', endMine);

    // Dedicated POSER / ACTION button (places or applies active Wrench/Glue/Configurator — never mines)
    this.btnAction.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.btnAction.classList.add('pressed');
      this.cb.onPrimaryActionHold(true);
    });
    const endAction = () => {
      this.btnAction.classList.remove('pressed');
      this.cb.onPrimaryActionHold(false);
    };
    this.btnAction.addEventListener('pointerup', endAction);
    this.btnAction.addEventListener('pointercancel', endAction);
    this.btnAction.addEventListener('pointerleave', endAction);
  }

  public setSelectedShape(shape: BlockShape): void {
    if (this.selectedShape === shape) return;
    this.selectedShape = shape;
    // Clamp locked orientation if switching from 4-way stairs to 2-way slab
    if ((shape === 'hslab' || shape === 'vslab') && typeof this.orientationLock === 'number' && this.orientationLock > 1) {
      this.orientationLock = (this.orientationLock & 1) as 0 | 1;
      this.placeMeta = this.orientationLock;
    }
    this.refreshOrientationButton();
  }

  public getOrientationLabel(): string {
    if (this.orientationLock === 'auto') return '◎ AUTO';
    const v = this.orientationLock;
    if (this.selectedShape === 'hslab') return v === 0 ? '▬ BAS' : '▀ HAUT';
    if (this.selectedShape === 'vslab') return v === 0 ? '▌ GAUCHE' : '▐ DROITE';
    if (this.selectedShape === 'stairs') {
      if (v === 0) return '◢ BAS-G';
      if (v === 1) return '◣ BAS-D';
      if (v === 3) return '◤ HAUT-G';
      return '◥ HAUT-D';
    }
    return `↻ ${v * 90}°`;
  }

  public refreshOrientationButton(): void {
    this.btnRotate.textContent = this.getOrientationLabel();
    this.btnRotate.classList.toggle('active', this.orientationLock !== 'auto');
  }

  public cycleRotation(): void {
    let seq: OrientationLock[];
    if (this.selectedShape === 'hslab' || this.selectedShape === 'vslab') {
      seq = ['auto', 0, 1];
    } else if (this.selectedShape === 'stairs') {
      seq = ['auto', 0, 1, 3, 2];
    } else {
      seq = ['auto', 0, 1, 2, 3];
    }
    const curIdx = seq.indexOf(this.orientationLock);
    this.orientationLock = seq[(curIdx + 1) % seq.length];
    this.placeMeta = this.orientationLock === 'auto' ? 0 : this.orientationLock;
    this.refreshOrientationButton();
    this.cb.onRotate(this.orientationLock, this.getOrientationLabel());
  }

  private bindFlightControls(): void {
    const bindHold = (id: string, prop: keyof FlightInput) => {
      const el = document.getElementById(id)!;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.flightBtnState[prop] = true;
        el.classList.add('pressed');
      });
      const release = () => {
        this.flightBtnState[prop] = false;
        el.classList.remove('pressed');
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
    };

    bindHold('btn-flight-up', 'up');
    bindHold('btn-flight-down', 'down');
    bindHold('btn-flight-left', 'left');
    bindHold('btn-flight-right', 'right');

    document.getElementById('btn-flight-hover')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onFlightToggleHover();
    });
    document.getElementById('btn-flight-drills')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onFlightToggleDrills();
    });
    document.getElementById('btn-flight-walk')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onFlightExitToDeck();
    });
    document.getElementById('btn-flight-disassemble')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onFlightDisassemble();
    });
  }

  private bindCanvasPointers(): void {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      this.activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activeCanvasPointers.size === 2) {
        this.isPinching = true;
        this.cb.onCanvasActionEnd(true);
        const pts = Array.from(this.activeCanvasPointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartZoom = this.zoom;
        return;
      }

      if (!this.isPinching && this.activeCanvasPointers.size === 1) {
        this.cb.onCanvasActionStart(e.clientX, e.clientY, e.button, e.pointerType || 'mouse');
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.activeCanvasPointers.has(e.pointerId)) {
        this.activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.isPinching && this.activeCanvasPointers.size >= 2) {
        const pts = Array.from(this.activeCanvasPointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.pinchStartDist > 10) {
          this.zoom = Math.max(0.55, Math.min(2.4, this.pinchStartZoom * (dist / this.pinchStartDist)));
          this.cb.onZoomChange(this.zoom);
        }
        return;
      }

      this.cb.onCanvasActionMove(e.clientX, e.clientY);
    });

    const onUp = (e: PointerEvent) => {
      const wasPinching = this.isPinching;
      this.activeCanvasPointers.delete(e.pointerId);
      if (this.activeCanvasPointers.size < 2) {
        this.isPinching = false;
      }
      if (this.activeCanvasPointers.size === 0) {
        this.cb.onCanvasActionEnd(wasPinching || e.type === 'pointercancel');
      }
    };
    this.canvas.addEventListener('pointerup', onUp);
    this.canvas.addEventListener('pointercancel', onUp);

    // Desktop scroll wheel zoom
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        this.zoom = Math.max(0.55, Math.min(2.4, this.zoom * factor));
        this.cb.onZoomChange(this.zoom);
      },
      { passive: false },
    );
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      this.keys.add(e.code);

      if (e.code >= 'Digit1' && e.code <= 'Digit8') {
        this.cb.onHotbarKey(Number(e.code.slice(5)) - 1);
      } else if (e.code === 'KeyR') {
        this.cycleRotation();
      } else if (e.code === 'KeyB') {
        this.btnLayer.click();
      } else if (e.code === 'KeyE') {
        this.cb.onToggleInventoryKey();
      } else if (e.code === 'KeyP') {
        this.cb.onTogglePonderKey();
      } else if (e.code === 'KeyG') {
        this.cb.onToggleGogglesKey();
      } else if (e.code === 'KeyF') {
        this.cb.onDropItemKey();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }
}
