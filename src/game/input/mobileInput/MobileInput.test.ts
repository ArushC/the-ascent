import { describe, expect, it, vi } from "vitest";
import {
  mapTiltToHorizontalIntent,
  MobileInput,
  TILT_CALIBRATION_SAMPLES,
  TILT_DEAD_ZONE_DEGREES,
  TILT_FULL_SCALE_DEGREES,
} from "./MobileInput";

type Listener = (event: never) => void;

class TestEventTarget {
  readonly listeners = new Map<string, Set<Listener>>();
  readonly setPointerCapture = vi.fn();

  addEventListener(type: string, listener: EventListener): void {
    const listeners = this.listeners.get(type) ?? new Set<Listener>();
    listeners.add(listener as Listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener as Listener);
  }

  dispatch(type: string, event: object): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event as never);
    }
  }
}

function createWindowTarget(options: {
  orientationSupported?: boolean;
  requestPermission?: () => Promise<"granted" | "denied">;
} = {}) {
  const target = new TestEventTarget();
  let timeout: (() => void) | null = null;
  const orientationConstructor = options.orientationSupported === false
    ? undefined
    : Object.assign(function DeviceOrientationEvent() {}, {
        requestPermission: options.requestPermission,
      });
  const windowTarget = Object.assign(target, {
    navigator: { maxTouchPoints: 1 },
    matchMedia: () => ({ matches: true }),
    DeviceOrientationEvent: orientationConstructor,
    setTimeout: (callback: () => void) => {
      timeout = callback;
      return 1;
    },
    clearTimeout: () => {
      timeout = null;
    },
  });

  return {
    target: windowTarget as unknown as Window,
    emitOrientation(gamma: number | null) {
      windowTarget.dispatch("deviceorientation", { gamma });
    },
    runTimeout() {
      const callback = timeout;
      timeout = null;
      callback?.();
    },
    listenerCount(type: string) {
      return windowTarget.listeners.get(type)?.size ?? 0;
    },
  };
}

function pointer(pointerId: number, clientX: number) {
  return { pointerId, clientX, preventDefault: vi.fn() };
}

function createInput(windowOptions: Parameters<typeof createWindowTarget>[0] = {}) {
  const surface = new TestEventTarget();
  const windowTarget = createWindowTarget(windowOptions);
  const onShoot = vi.fn();
  const onStatusChange = vi.fn();
  const input = new MobileInput(surface as unknown as HTMLCanvasElement, {
    onShoot,
    onStatusChange,
    windowTarget: windowTarget.target,
    touchCapable: true,
  });

  return { input, surface, windowTarget, onShoot, onStatusChange };
}

describe("MobileInput", () => {
  it("uses drag steering and tap shooting when orientation is unsupported", async () => {
    const { input, surface, onShoot } = createInput({
      orientationSupported: false,
    });

    await input.startRun();
    expect(input.getStatus()).toBe("fallback");

    surface.dispatch("pointerdown", pointer(1, 100));
    surface.dispatch("pointermove", pointer(1, 70));
    expect(input.getHorizontalIntent()).toBe(-1);
    surface.dispatch("pointerup", pointer(1, 70));
    expect(input.getHorizontalIntent()).toBe(0);
    expect(onShoot).not.toHaveBeenCalled();

    surface.dispatch("pointerdown", pointer(2, 100));
    surface.dispatch("pointerup", pointer(2, 104));
    expect(onShoot).toHaveBeenCalledOnce();
  });

  it("requests permission from startRun and falls back when denied", async () => {
    const requestPermission = vi.fn().mockResolvedValue("denied" as const);
    const { input } = createInput({ requestPermission });

    const start = input.startRun();
    expect(requestPermission).toHaveBeenCalledOnce();
    await start;

    expect(input.getStatus()).toBe("fallback");
  });

  it("averages several samples for neutral calibration", async () => {
    const { input, windowTarget } = createInput();

    await input.startRun();
    expect(input.getStatus()).toBe("waiting");
    for (const gamma of [8, 10, 12, 11]) {
      windowTarget.emitOrientation(gamma);
    }
    expect(input.getStatus()).toBe("waiting");

    windowTarget.emitOrientation(9);
    expect(input.getStatus()).toBe("tilt");
    expect(input.getHorizontalIntent()).toBe(0);
    expect(TILT_CALIBRATION_SAMPLES).toBe(5);
  });

  it("returns smooth analog steering after calibration", async () => {
    const { input, windowTarget } = createInput();

    await input.startRun();
    for (let index = 0; index < TILT_CALIBRATION_SAMPLES; index += 1) {
      windowTarget.emitOrientation(10);
    }

    windowTarget.emitOrientation(30);
    expect(input.getHorizontalIntent()).toBeCloseTo(0.5238, 3);
    windowTarget.emitOrientation(-20);
    expect(input.getHorizontalIntent()).toBeCloseTo(-0.4238, 3);
  });

  it("filters small sensor noise around calibrated neutral", async () => {
    const { input, windowTarget } = createInput();

    await input.startRun();
    for (let index = 0; index < TILT_CALIBRATION_SAMPLES; index += 1) {
      windowTarget.emitOrientation(10);
    }

    windowTarget.emitOrientation(13);
    expect(input.getHorizontalIntent()).toBe(0);
    windowTarget.emitOrientation(7);
    expect(input.getHorizontalIntent()).toBe(0);
  });

  it("falls back when no usable reading arrives", async () => {
    const { input, windowTarget } = createInput();

    await input.startRun();
    windowTarget.runTimeout();

    expect(input.getStatus()).toBe("fallback");
  });

  it("allows a second pointer tap to shoot while the first steers", async () => {
    const { input, surface, onShoot } = createInput({
      orientationSupported: false,
    });
    await input.startRun();

    surface.dispatch("pointerdown", pointer(1, 100));
    surface.dispatch("pointermove", pointer(1, 140));
    surface.dispatch("pointerdown", pointer(2, 200));
    surface.dispatch("pointerup", pointer(2, 202));

    expect(input.getHorizontalIntent()).toBe(1);
    expect(onShoot).toHaveBeenCalledOnce();
  });

  it("cleans up pointer, orientation, and timeout listeners", async () => {
    const { input, surface, windowTarget } = createInput();
    await input.startRun();
    expect(windowTarget.listenerCount("deviceorientation")).toBe(1);

    input.destroy();

    expect(windowTarget.listenerCount("deviceorientation")).toBe(0);
    expect(surface.listeners.get("pointerdown")?.size ?? 0).toBe(0);
    windowTarget.runTimeout();
    expect(input.getStatus()).toBe("inactive");
  });
});

describe("mapTiltToHorizontalIntent", () => {
  it("keeps readings in the neutral dead zone at zero", () => {
    expect(mapTiltToHorizontalIntent(TILT_DEAD_ZONE_DEGREES)).toBe(0);
    expect(mapTiltToHorizontalIntent(-TILT_DEAD_ZONE_DEGREES)).toBe(0);
  });

  it("maps tilt continuously between the dead zone and full scale", () => {
    const halfwayTilt =
      (TILT_DEAD_ZONE_DEGREES + TILT_FULL_SCALE_DEGREES) / 2;

    expect(mapTiltToHorizontalIntent(halfwayTilt)).toBeCloseTo(0.5);
    expect(mapTiltToHorizontalIntent(-halfwayTilt)).toBeCloseTo(-0.5);
  });

  it("clamps large tilt readings to the normalized range", () => {
    expect(mapTiltToHorizontalIntent(TILT_FULL_SCALE_DEGREES)).toBe(1);
    expect(mapTiltToHorizontalIntent(-TILT_FULL_SCALE_DEGREES)).toBe(-1);
    expect(mapTiltToHorizontalIntent(90)).toBe(1);
    expect(mapTiltToHorizontalIntent(-90)).toBe(-1);
  });
});
