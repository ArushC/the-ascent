import type { HorizontalIntent } from "../keyboardInput/KeyboardInput";

const TILT_DEAD_ZONE_DEGREES = 4;
const TILT_SMOOTHING = 0.25;
const DRAG_THRESHOLD_PX = 12;
const ORIENTATION_READING_TIMEOUT_MS = 1500;

export type MobileInputStatus = "inactive" | "waiting" | "tilt" | "fallback";

type PermissionResult = "granted" | "denied";
type OrientationEventConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<PermissionResult>;
};
type OrientationWindow = Window & {
  DeviceOrientationEvent?: OrientationEventConstructor;
};

type PointerState = {
  startX: number;
  currentX: number;
};

export type MobileInputOptions = {
  onShoot: () => void;
  onStatusChange: (status: MobileInputStatus) => void;
  windowTarget?: Window;
  touchCapable?: boolean;
  orientationTimeoutMs?: number;
};

/**
 * Mobile-only gesture input. Tilt is relative to the first usable reading of
 * each run; pointer gestures become steering only when tilt cannot be used.
 */
export class MobileInput {
  private readonly surface: HTMLCanvasElement;
  private readonly onShoot: () => void;
  private readonly onStatusChange: (status: MobileInputStatus) => void;
  private readonly windowTarget: Window;
  private readonly touchCapable: boolean;
  private readonly orientationTimeoutMs: number;
  private status: MobileInputStatus = "inactive";
  private horizontalIntent: HorizontalIntent = 0;
  private active = false;
  private orientationListening = false;
  private neutralGamma: number | null = null;
  private smoothedGamma: number | null = null;
  private readingTimeoutId: number | null = null;
  private permission: "unknown" | "granted" | "denied" = "unknown";
  private primaryPointerId: number | null = null;
  private readonly pointers = new Map<number, PointerState>();

  constructor(surface: HTMLCanvasElement, options: MobileInputOptions) {
    this.surface = surface;
    this.onShoot = options.onShoot;
    this.onStatusChange = options.onStatusChange;
    this.windowTarget = options.windowTarget ?? window;
    this.touchCapable =
      options.touchCapable ??
      (this.windowTarget.navigator.maxTouchPoints > 0 ||
        this.windowTarget.matchMedia?.("(pointer: coarse)").matches === true);
    this.orientationTimeoutMs =
      options.orientationTimeoutMs ?? ORIENTATION_READING_TIMEOUT_MS;

    if (this.touchCapable) {
      this.surface.addEventListener("pointerdown", this.handlePointerDown);
      this.surface.addEventListener("pointermove", this.handlePointerMove);
      this.surface.addEventListener("pointerup", this.handlePointerUp);
      this.surface.addEventListener("pointercancel", this.handlePointerCancel);
    }
  }

  getHorizontalIntent(): HorizontalIntent {
    return this.horizontalIntent;
  }

  getStatus(): MobileInputStatus {
    return this.status;
  }

  /** Must be called directly from the Start/Restart user gesture. */
  startRun(): Promise<void> {
    this.active = true;
    this.resetRunState();

    if (!this.touchCapable) return Promise.resolve();

    const orientationConstructor = (this.windowTarget as OrientationWindow)
      .DeviceOrientationEvent;
    if (!orientationConstructor || this.permission === "denied") {
      this.useFallback();
      return Promise.resolve();
    }

    if (this.permission === "granted") {
      this.listenForOrientation();
      return Promise.resolve();
    }

    if (!orientationConstructor.requestPermission) {
      this.permission = "granted";
      this.listenForOrientation();
      return Promise.resolve();
    }

    let permissionRequest: Promise<PermissionResult>;
    try {
      permissionRequest = orientationConstructor.requestPermission.call(
        orientationConstructor,
      );
    } catch {
      this.permission = "denied";
      this.useFallback();
      return Promise.resolve();
    }

    this.setStatus("waiting");
    return permissionRequest
      .then((result) => {
        if (!this.active) return;
        this.permission = result === "granted" ? "granted" : "denied";
        if (this.permission === "granted") {
          this.listenForOrientation();
        } else {
          this.useFallback();
        }
      })
      .catch(() => {
        if (!this.active) return;
        this.permission = "denied";
        this.useFallback();
      });
  }

  endRun(): void {
    this.active = false;
    this.horizontalIntent = 0;
    this.clearPointers();
    this.clearReadingTimeout();
    this.stopListeningForOrientation();
    this.setStatus("inactive");
  }

  destroy(): void {
    this.endRun();
    this.surface.removeEventListener("pointerdown", this.handlePointerDown);
    this.surface.removeEventListener("pointermove", this.handlePointerMove);
    this.surface.removeEventListener("pointerup", this.handlePointerUp);
    this.surface.removeEventListener("pointercancel", this.handlePointerCancel);
    this.stopListeningForOrientation();
  }

  private resetRunState(): void {
    this.horizontalIntent = 0;
    this.neutralGamma = null;
    this.smoothedGamma = null;
    this.clearPointers();
    this.clearReadingTimeout();
  }

  private listenForOrientation(): void {
    if (!this.orientationListening) {
      this.windowTarget.addEventListener(
        "deviceorientation",
        this.handleOrientation,
      );
      this.orientationListening = true;
    }

    this.setStatus("waiting");
    this.clearReadingTimeout();
    this.readingTimeoutId = this.windowTarget.setTimeout(() => {
      if (this.status === "waiting") this.useFallback();
    }, this.orientationTimeoutMs);
  }

  private stopListeningForOrientation(): void {
    if (!this.orientationListening) return;
    this.windowTarget.removeEventListener(
      "deviceorientation",
      this.handleOrientation,
    );
    this.orientationListening = false;
  }

  private handleOrientation = (event: DeviceOrientationEvent): void => {
    if (!this.active || typeof event.gamma !== "number") return;

    if (this.neutralGamma === null) {
      this.neutralGamma = event.gamma;
      this.smoothedGamma = event.gamma;
      this.horizontalIntent = 0;
      this.clearReadingTimeout();
      this.setStatus("tilt");
      return;
    }

    this.smoothedGamma =
      (this.smoothedGamma ?? event.gamma) * (1 - TILT_SMOOTHING) +
      event.gamma * TILT_SMOOTHING;
    const relativeGamma = this.smoothedGamma - this.neutralGamma;
    this.horizontalIntent =
      Math.abs(relativeGamma) < TILT_DEAD_ZONE_DEGREES
        ? 0
        : relativeGamma < 0
          ? -1
          : 1;
  };

  private useFallback(): void {
    this.stopListeningForOrientation();
    this.clearReadingTimeout();
    this.horizontalIntent = 0;
    this.setStatus("fallback");
  }

  private handlePointerDown = (event: PointerEvent): void => {
    if (!this.active) return;
    event.preventDefault();
    this.surface.setPointerCapture?.(event.pointerId);
    this.pointers.set(event.pointerId, {
      startX: event.clientX,
      currentX: event.clientX,
    });
    if (this.primaryPointerId === null) {
      this.primaryPointerId = event.pointerId;
    }
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const pointer = this.pointers.get(event.pointerId);
    if (!this.active || !pointer) return;
    event.preventDefault();
    pointer.currentX = event.clientX;

    if (this.status !== "fallback" || event.pointerId !== this.primaryPointerId) {
      return;
    }

    const distance = pointer.currentX - pointer.startX;
    this.horizontalIntent =
      Math.abs(distance) < DRAG_THRESHOLD_PX ? 0 : distance < 0 ? -1 : 1;
  };

  private handlePointerUp = (event: PointerEvent): void => {
    this.finishPointer(event, true);
  };

  private handlePointerCancel = (event: PointerEvent): void => {
    this.finishPointer(event, false);
  };

  private finishPointer(event: PointerEvent, allowShoot: boolean): void {
    const pointer = this.pointers.get(event.pointerId);
    if (!this.active || !pointer) return;
    event.preventDefault();
    const distance = event.clientX - pointer.startX;
    const wasTap = Math.abs(distance) < DRAG_THRESHOLD_PX;
    const wasPrimary = event.pointerId === this.primaryPointerId;

    this.pointers.delete(event.pointerId);
    if (wasPrimary) {
      this.primaryPointerId = this.pointers.keys().next().value ?? null;
      this.horizontalIntent = 0;
    }
    if (allowShoot && wasTap) this.onShoot();
  }

  private clearPointers(): void {
    this.pointers.clear();
    this.primaryPointerId = null;
  }

  private clearReadingTimeout(): void {
    if (this.readingTimeoutId === null) return;
    this.windowTarget.clearTimeout(this.readingTimeoutId);
    this.readingTimeoutId = null;
  }

  private setStatus(status: MobileInputStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.onStatusChange(status);
  }
}
