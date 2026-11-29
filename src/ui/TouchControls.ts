// ============================================================================
// TouchControls.ts — iPhone 16e Multi-Touch Stick, Pinch-Zoom, Flight HUD & Keyboard/Mouse
// ============================================================================

import { FlightInput } from '../physics/ContraptionEntity';
import { MoveInput } from '../physics/PlayerPhysics';

export type ToolMode = 'mine' | 'place' | 'wrench' | 'glue';
export type LayerMode = 'fg' | 'bg';

export interface ControlsCallbacks {
  onModeChange: (mode: ToolMode) => void;
  onLayerToggle: (layer: LayerMode) => void;
  onRotate: (meta: number) => void;
  onZoomChange: (zoom: number) => void;
  onCanvasActionStart: (screenX: number, screenY: number, button: number) => void;
  onCanvasActionMove: (screenX: number, screenY: number) => void;
  onCanvasActionEnd: () => void;
  onContextActionHold: (active: boolean) => void;
  onFlightToggleHover: () => void;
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

  public toolMode: ToolMode = 'mine';
  public layerMode: LayerMode = 'fg';
  public placeMeta = 0;
  public zoom = 1.05;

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

  // Airship flight buttons state
  private flightBtnState: FlightInput = { left: false, right: false, up: false, down: false };

  // DOM references
  private joyBase: HTMLElement;
  private joyKnob: HTMLElement;
  private touchLeft: HTMLElement;
  private touchRight: HTMLElement;
  private flightHud: HTMLElement;
  private btnLayer: HTMLElement;
  private btnRotate: HTMLElement;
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
    this.actionMainIcon = document.getElementById('action-main-icon')!;
    this.actionMainLabel = document.getElementById('action-main-label')!;

    this.bindJoystick();
    this.bindActionButtons();
    this.bindFlightControls();
    this.bindCanvasPointers();
    this.bindKeyboard();
  }

  public setToolMode(mode: ToolMode): void {
    this.toolMode = mode;
    document.querySelectorAll<HTMLElement>('.touch-mode').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    const map: Record<ToolMode, [string, string]> = {
      mine: ['⛏', 'MINER'],
      place: ['▣', 'POSER'],
      wrench: ['🔧', 'CLÉ'],
      glue: ['🧪', 'GLUE'],
    };
    this.actionMainIcon.textContent = map[mode][0];
    this.actionMainLabel.textContent = map[mode][1];
    this.cb.onModeChange(mode);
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
    altitude: number,
    speed: number,
    mass: number,
    liftPct: number,
    thrustPct: number,
    hoverLock: boolean,
  ): void {
    document.getElementById('flight-alt')!.textContent = `${altitude}m`;
    document.getElementById('flight-spd')!.textContent = speed.toFixed(1);
    document.getElementById('flight-mass')!.textContent = `${mass.toFixed(1)}t`;
    document.getElementById('flight-lift')!.textContent = `${liftPct}%`;
    document.getElementById('flight-thrust')!.textContent = `${thrustPct}%`;
    const btnHover = document.getElementById('btn-flight-hover')!;
    btnHover.classList.toggle('active', hoverLock);
    btnHover.textContent = hoverLock ? 'STAB ON' : 'STAB OFF';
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
    const maxR = 36;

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
    document.querySelectorAll<HTMLElement>('.touch-mode').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mode = btn.dataset.mode as ToolMode;
        if (mode) this.setToolMode(mode);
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

    const btnMain = document.getElementById('btn-context-action')!;
    btnMain.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      btnMain.classList.add('pressed');
      this.cb.onContextActionHold(true);
    });
    const endMain = () => {
      btnMain.classList.remove('pressed');
      this.cb.onContextActionHold(false);
    };
    btnMain.addEventListener('pointerup', endMain);
    btnMain.addEventListener('pointercancel', endMain);
    btnMain.addEventListener('pointerleave', endMain);
  }

  public cycleRotation(): void {
    this.placeMeta = (this.placeMeta + 1) & 3;
    const deg = this.placeMeta * 90;
    this.btnRotate.textContent = `↻ ${deg}°`;
    this.cb.onRotate(this.placeMeta);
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

    document.getElementById('btn-flight-hover')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onFlightToggleHover();
    });
    document.getElementById('btn-flight-walk')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onFlightExitToDeck();
    });
    document.getElementById('btn-flight-disassemble')!.addEventListener('click', (e) => {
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
        // Begin pinch-to-zoom!
        this.isPinching = true;
        this.cb.onCanvasActionEnd();
        const pts = Array.from(this.activeCanvasPointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartZoom = this.zoom;
        return;
      }

      if (!this.isPinching && this.activeCanvasPointers.size === 1) {
        this.cb.onCanvasActionStart(e.clientX, e.clientY, e.button);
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
      this.activeCanvasPointers.delete(e.pointerId);
      if (this.activeCanvasPointers.size < 2) {
        this.isPinching = false;
      }
      if (this.activeCanvasPointers.size === 0) {
        this.cb.onCanvasActionEnd();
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

      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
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
