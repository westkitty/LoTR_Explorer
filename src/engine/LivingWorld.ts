import * as THREE from 'three';
import { InhabitantPolicy } from '../data/types';
import { QualityTier } from '../state/worldState';

export type AgentActivityState = 'idle' | 'travel' | 'work' | 'gather' | 'rest' | 'return';

interface InhabitantAgent {
  home: THREE.Vector3;
  target: THREE.Vector3;
  pos: THREE.Vector3;
  state: AgentActivityState;
  timer: number;
  speed: number;
  yaw: number;
}

interface VesselAgent {
  basePos: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  phase: number;
  isDepartureShip?: boolean;
}

export class LivingWorldController {
  public readonly group = new THREE.Group();
  private bodyMesh: THREE.InstancedMesh | null = null;
  private headMesh: THREE.InstancedMesh | null = null;
  private agents: InhabitantAgent[] = [];
  private vessels: Array<{ mesh: THREE.Group; data: VesselAgent }> = [];
  private birds: Array<{ mesh: THREE.Mesh; center: THREE.Vector3; radius: number; phase: number; speed: number }> = [];
  private particles: THREE.Points | null = null;
  private particleVel: Float32Array | null = null;
  private dummy = new THREE.Object3D();

  public populate(opts: {
    policy: InhabitantPolicy;
    waypoints: THREE.Vector3[];
    cloakColor: string;
    quality: QualityTier;
    vesselsCount?: number;
    hasDepartureShip?: boolean;
    birdsCount?: number;
    particleMode?: 'petals' | 'embers' | 'ash' | 'smoke' | 'none';
    particleOrigin?: THREE.Vector3;
  }): void {
    this.clear();

    // Strict rule: abandoned or none -> 0 ordinary inhabitants
    if (opts.policy === 'inhabited' || opts.policy === 'sparse') {
      const mult = opts.quality === 'low' ? 0.45 : opts.quality === 'medium' ? 0.75 : 1.0;
      const baseCount = opts.policy === 'inhabited' ? 28 : 8;
      const count = Math.max(2, Math.round(baseCount * mult));
      const pts = opts.waypoints.length > 0 ? opts.waypoints : [new THREE.Vector3(0, 0, 0)];

      const bodyGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.95, 6);
      bodyGeo.translate(0, 0.475, 0);
      const headGeo = new THREE.SphereGeometry(0.15, 6, 5);
      headGeo.translate(0, 1.08, 0);

      const bodyMat = new THREE.MeshStandardMaterial({ color: opts.cloakColor, roughness: 0.8 });
      const headMat = new THREE.MeshStandardMaterial({ color: '#e6c9a8', roughness: 0.7 });

      this.bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
      this.headMesh = new THREE.InstancedMesh(headGeo, headMat, count);
      this.bodyMesh.castShadow = opts.quality !== 'low';
      this.group.add(this.bodyMesh, this.headMesh);

      for (let i = 0; i < count; i++) {
        const home = pts[i % pts.length].clone().add(new THREE.Vector3(((i * 7) % 5) - 2, 0, ((i * 11) % 5) - 2));
        const target = pts[(i + 2) % pts.length].clone();
        this.agents.push({
          home: home.clone(),
          target,
          pos: home.clone(),
          state: i % 3 === 0 ? 'work' : 'travel',
          timer: (i % 7) * 0.8,
          speed: 1.1 + (i % 4) * 0.25,
          yaw: 0,
        });
      }
      this.syncInhabitantMatrices(0);
    }

    // Vessels
    const vesselCount = opts.vesselsCount ?? 0;
    for (let i = 0; i < vesselCount; i++) {
      const isDeparture = Boolean(opts.hasDepartureShip && i === 0);
      const ship = this.createShipMesh(isDeparture);
      const basePos = isDeparture
        ? new THREE.Vector3(-4, 0.15, 0)
        : new THREE.Vector3(-14 + i * 8, 0.12, 12 + (i % 2) * 5);
      ship.position.copy(basePos);
      this.group.add(ship);
      this.vessels.push({
        mesh: ship,
        data: {
          basePos,
          dir: new THREE.Vector3(-1, 0, 0.08).normalize(),
          speed: isDeparture ? 1.4 : 0.6,
          phase: i * 1.3,
          isDepartureShip: isDeparture,
        },
      });
    }

    // Birds
    const birdCount = opts.quality === 'low' ? 0 : (opts.birdsCount ?? 0);
    const birdGeo = new THREE.ConeGeometry(0.16, 0.55, 3);
    birdGeo.rotateX(Math.PI / 2);
    const birdMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 });
    for (let i = 0; i < birdCount; i++) {
      const mesh = new THREE.Mesh(birdGeo, birdMat);
      this.group.add(mesh);
      this.birds.push({
        mesh,
        center: new THREE.Vector3((i % 3) * 4 - 4, 11 + (i % 4) * 2, (i % 2) * 4 - 2),
        radius: 6 + (i % 5) * 2.5,
        phase: i * 1.1,
        speed: 0.35 + (i % 3) * 0.1,
      });
    }

    // Contextual particles (bounded pool)
    if (opts.particleMode && opts.particleMode !== 'none') {
      const pCount = opts.quality === 'low' ? 24 : opts.quality === 'medium' ? 60 : 110;
      const positions = new Float32Array(pCount * 3);
      this.particleVel = new Float32Array(pCount * 3);
      const origin = opts.particleOrigin ?? new THREE.Vector3(0, 4, 0);

      for (let i = 0; i < pCount; i++) {
        positions[i * 3] = origin.x + (Math.random() - 0.5) * 26;
        positions[i * 3 + 1] = origin.y + Math.random() * 12;
        positions[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 26;

        const rise = opts.particleMode === 'embers' || opts.particleMode === 'smoke';
        this.particleVel[i * 3] = (Math.random() - 0.5) * 0.4;
        this.particleVel[i * 3 + 1] = rise ? 0.6 + Math.random() * 0.8 : -0.35 - Math.random() * 0.45;
        this.particleVel[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pColor =
        opts.particleMode === 'embers'
          ? '#fb923c'
          : opts.particleMode === 'ash'
          ? '#94a3b8'
          : opts.particleMode === 'smoke'
          ? '#cbd5e1'
          : '#f8fafc';
      const pMat = new THREE.PointsMaterial({
        color: pColor,
        size: opts.particleMode === 'smoke' ? 0.6 : 0.24,
        transparent: true,
        opacity: opts.particleMode === 'smoke' ? 0.35 : 0.72,
        depthWrite: false,
      });
      this.particles = new THREE.Points(pGeo, pMat);
      this.group.add(this.particles);
    }
  }

  private createShipMesh(whiteShip: boolean): THREE.Group {
    const g = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: whiteShip ? '#e2e8f0' : '#7c5533', roughness: 0.7 });
    const sailMat = new THREE.MeshStandardMaterial({ color: whiteShip ? '#f8fafc' : '#e5d3b3', roughness: 0.6, side: THREE.DoubleSide });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 3.2), hullMat);
    hull.position.y = 0.2;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 6), hullMat);
    mast.position.y = 1.5;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), sailMat);
    sail.position.set(0, 1.65, 0.1);
    sail.rotation.y = Math.PI / 2;
    g.add(hull, mast, sail);
    return g;
  }

  public update(dt: number, elapsed: number, paused: boolean, migraineMode: boolean): void {
    if (paused) return;
    const simDt = migraineMode ? dt * 0.25 : dt;

    // Inhabitant state machine
    if (this.agents.length > 0 && this.bodyMesh && this.headMesh) {
      for (let i = 0; i < this.agents.length; i++) {
        const a = this.agents[i];
        a.timer -= simDt;
        if (a.state === 'travel' || a.state === 'return') {
          const dest = a.state === 'return' ? a.home : a.target;
          const dir = dest.clone().sub(a.pos);
          dir.y = 0;
          const dist = dir.length();
          if (dist < 0.35) {
            a.state = a.state === 'return' ? 'rest' : 'work';
            a.timer = 2.0 + (i % 4);
          } else {
            dir.normalize();
            a.pos.addScaledVector(dir, a.speed * simDt);
            a.yaw = Math.atan2(dir.x, dir.z);
          }
        } else if (a.timer <= 0) {
          if (a.state === 'work') {
            a.state = 'gather';
            a.timer = 1.5;
          } else if (a.state === 'gather') {
            a.state = 'return';
          } else if (a.state === 'rest' || a.state === 'idle') {
            a.state = 'travel';
          }
        }
      }
      this.syncInhabitantMatrices(elapsed);
    }

    // Vessels
    for (const v of this.vessels) {
      if (v.data.isDepartureShip) {
        v.mesh.position.addScaledVector(v.data.dir, v.data.speed * simDt);
        if (v.mesh.position.x < -55) {
          v.mesh.position.copy(v.data.basePos);
        }
      } else {
        v.mesh.position.x = v.data.basePos.x + Math.sin(elapsed * 0.18 + v.data.phase) * 7;
      }
      if (!migraineMode) {
        v.mesh.rotation.z = Math.sin(elapsed * 1.4 + v.data.phase) * 0.03;
      }
    }

    // Birds
    if (!migraineMode) {
      for (const b of this.birds) {
        const ang = elapsed * b.speed + b.phase;
        b.mesh.position.set(
          b.center.x + Math.cos(ang) * b.radius,
          b.center.y + Math.sin(ang * 2) * 0.5,
          b.center.z + Math.sin(ang) * b.radius
        );
        b.mesh.rotation.y = -ang;
      }
    }

    // Particles
    if (this.particles && this.particleVel && !migraineMode) {
      const posAttr = this.particles.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let x = posAttr.getX(i) + this.particleVel[i * 3] * simDt;
        let y = posAttr.getY(i) + this.particleVel[i * 3 + 1] * simDt;
        let z = posAttr.getZ(i) + this.particleVel[i * 3 + 2] * simDt;
        if (y < 0.2) y = 14;
        if (y > 18) y = 1;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }
  }

  private syncInhabitantMatrices(elapsed: number): void {
    if (!this.bodyMesh || !this.headMesh) return;
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      const bob = a.state === 'travel' || a.state === 'return' ? Math.abs(Math.sin(elapsed * 6 + i)) * 0.06 : 0;
      this.dummy.position.set(a.pos.x, a.pos.y + bob, a.pos.z);
      this.dummy.rotation.set(0, a.yaw, 0);
      this.dummy.updateMatrix();
      this.bodyMesh.setMatrixAt(i, this.dummy.matrix);
      this.headMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.headMesh.instanceMatrix.needsUpdate = true;
  }

  public getInhabitantCount(): number {
    return this.agents.length;
  }

  public clear(): void {
    this.agents = [];
    this.vessels = [];
    this.birds = [];
    this.particles = null;
    this.particleVel = null;
    this.bodyMesh = null;
    this.headMesh = null;
    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      this.group.remove(child);
      child.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
    }
  }
}
