import * as THREE from 'three';

export interface CameraTarget {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

/**
 * Predictable, damped orbit/pan/zoom camera rig with:
 * - Floor clamping to prevent ground/water clipping
 * - Smooth glide transitions that immediately yield to user input
 * - Reduced motion / Migraine Mode support
 */
export class CameraRig {
  private camera: THREE.PerspectiveCamera;
  private domElement: HTMLElement;

  private target = new THREE.Vector3(0, 0, 0);
  private spherical = new THREE.Spherical(82, 0.92, 0.15);
  private goalTarget = new THREE.Vector3(0, 0, 0);
  private goalSpherical = new THREE.Spherical(82, 0.92, 0.15);

  private minRadius = 3.0;
  private maxRadius = 210.0;
  private minPhi = 0.22;
  private maxPhi = 1.42;
  private minTargetY = -2.0;

  private dragging = false;
  private dragButton = 0;
  private lastX = 0;
  private lastY = 0;
  private reducedMotion = false;
  private transitioning = false;

  private listeners: Array<{ target: EventTarget; type: string; fn: EventListenerOrEventListenerObject }> = [];

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.bindEvents();
    this.syncCameraImmediate();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public setBounds(opts: { minRadius?: number; maxRadius?: number; minPhi?: number; maxPhi?: number; minTargetY?: number }): void {
    if (opts.minRadius !== undefined) this.minRadius = opts.minRadius;
    if (opts.maxRadius !== undefined) this.maxRadius = opts.maxRadius;
    if (opts.minPhi !== undefined) this.minPhi = opts.minPhi;
    if (opts.maxPhi !== undefined) this.maxPhi = opts.maxPhi;
    if (opts.minTargetY !== undefined) this.minTargetY = opts.minTargetY;
    this.clampGoal();
  }

  public flyTo(lookAt: THREE.Vector3, position: THREE.Vector3, immediate = false): void {
    const offset = position.clone().sub(lookAt);
    const sph = new THREE.Spherical().setFromVector3(offset);
    this.goalTarget.copy(lookAt);
    this.goalSpherical.copy(sph);
    this.clampGoal();
    if (immediate || this.reducedMotion) {
      this.target.copy(this.goalTarget);
      this.spherical.copy(this.goalSpherical);
      this.transitioning = false;
      this.syncCameraImmediate();
    } else {
      this.transitioning = true;
    }
  }

  public update(dt: number): void {
    const factor = this.reducedMotion ? 1.0 : Math.min(1.0, dt * (this.transitioning ? 4.5 : 8.5));
    this.target.lerp(this.goalTarget, factor);
    this.spherical.radius = THREE.MathUtils.lerp(this.spherical.radius, this.goalSpherical.radius, factor);
    this.spherical.phi = THREE.MathUtils.lerp(this.spherical.phi, this.goalSpherical.phi, factor);

    // Shortest-angle theta interpolation
    let deltaTheta = this.goalSpherical.theta - this.spherical.theta;
    while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
    while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;
    this.spherical.theta += deltaTheta * factor;

    if (
      this.transitioning &&
      this.target.distanceTo(this.goalTarget) < 0.1 &&
      Math.abs(this.spherical.radius - this.goalSpherical.radius) < 0.1
    ) {
      this.transitioning = false;
    }

    this.syncCameraImmediate();
  }

  public nudgeOrbit(dTheta: number, dPhi: number, dZoom = 0): void {
    this.transitioning = false;
    this.goalSpherical.theta += dTheta;
    this.goalSpherical.phi += dPhi;
    this.goalSpherical.radius += dZoom;
    this.clampGoal();
  }

  public panBy(dx: number, dz: number): void {
    this.transitioning = false;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    this.goalTarget.addScaledVector(right, dx);
    this.goalTarget.addScaledVector(forward, dz);
    this.clampGoal();
  }

  private clampGoal(): void {
    this.goalSpherical.radius = THREE.MathUtils.clamp(this.goalSpherical.radius, this.minRadius, this.maxRadius);
    this.goalSpherical.phi = THREE.MathUtils.clamp(this.goalSpherical.phi, this.minPhi, this.maxPhi);
    this.goalTarget.y = Math.max(this.minTargetY, this.goalTarget.y);
    this.goalTarget.x = THREE.MathUtils.clamp(this.goalTarget.x, -135, 135);
    this.goalTarget.z = THREE.MathUtils.clamp(this.goalTarget.z, -100, 100);
  }

  private syncCameraImmediate(): void {
    const offset = new THREE.Vector3().setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(offset);
    if (this.camera.position.y < 0.8) {
      this.camera.position.y = 0.8;
    }
    this.camera.lookAt(this.target);
  }

  private addListener(target: EventTarget, type: string, fn: EventListenerOrEventListenerObject, opts?: AddEventListenerOptions): void {
    target.addEventListener(type, fn, opts);
    this.listeners.push({ target, type, fn });
  }

  private bindEvents(): void {
    this.addListener(this.domElement, 'pointerdown', (e) => {
      const pe = e as PointerEvent;
      this.dragging = true;
      this.dragButton = pe.button;
      this.lastX = pe.clientX;
      this.lastY = pe.clientY;
      this.transitioning = false;
    });

    this.addListener(window, 'pointermove', (e) => {
      if (!this.dragging) return;
      const pe = e as PointerEvent;
      const dx = pe.clientX - this.lastX;
      const dy = pe.clientY - this.lastY;
      this.lastX = pe.clientX;
      this.lastY = pe.clientY;

      if (this.dragButton === 2 || pe.shiftKey) {
        const scale = this.spherical.radius * 0.0014;
        this.panBy(-dx * scale, dy * scale);
      } else {
        this.goalSpherical.theta -= dx * 0.0065;
        this.goalSpherical.phi -= dy * 0.0055;
        this.clampGoal();
      }
    });

    this.addListener(window, 'pointerup', () => {
      this.dragging = false;
    });

    this.addListener(this.domElement, 'contextmenu', (e) => e.preventDefault());

    this.addListener(
      this.domElement,
      'wheel',
      (e) => {
        const we = e as WheelEvent;
        we.preventDefault();
        this.transitioning = false;
        const step = we.deltaY * 0.0011 * this.goalSpherical.radius;
        this.goalSpherical.radius += step;
        this.clampGoal();
      },
      { passive: false }
    );

    this.addListener(this.domElement, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      const panStep = Math.max(1.2, this.spherical.radius * 0.08);
      if (ke.key === 'ArrowLeft' || ke.key === 'a' || ke.key === 'A') {
        this.panBy(-panStep, 0);
      } else if (ke.key === 'ArrowRight' || ke.key === 'd' || ke.key === 'D') {
        this.panBy(panStep, 0);
      } else if (ke.key === 'ArrowUp' || ke.key === 'w' || ke.key === 'W') {
        this.panBy(0, panStep);
      } else if (ke.key === 'ArrowDown' || ke.key === 's' || ke.key === 'S') {
        this.panBy(0, -panStep);
      } else if (ke.key === '=' || ke.key === '+') {
        this.nudgeOrbit(0, 0, -panStep * 1.4);
      } else if (ke.key === '-' || ke.key === '_') {
        this.nudgeOrbit(0, 0, panStep * 1.4);
      } else if (ke.key === 'q' || ke.key === 'Q') {
        this.nudgeOrbit(-0.18, 0, 0);
      } else if (ke.key === 'e' || ke.key === 'E') {
        this.nudgeOrbit(0.18, 0, 0);
      }
    });
  }

  public dispose(): void {
    for (const l of this.listeners) {
      l.target.removeEventListener(l.type, l.fn);
    }
    this.listeners = [];
  }
}
