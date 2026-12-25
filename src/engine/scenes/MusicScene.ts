import * as THREE from 'three';

/**
 * Chapter 0 — The Music of the Ainur
 * Symbolic representation of Harmony, Melkor's Discord, and the Vision of Eä.
 */
export class MusicScene {
  public readonly group = new THREE.Group();
  private rings: THREE.Mesh[] = [];
  private discordParticles: THREE.Points;
  private coreSphere: THREE.Mesh;
  private phase = 0; // 0 = harmony, 1 = discord, 2 = vision

  constructor() {
    const coreGeo = new THREE.SphereGeometry(2.4, 24, 18);
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#e2c88c',
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    this.coreSphere = new THREE.Mesh(coreGeo, coreMat);
    this.group.add(this.coreSphere);

    for (let i = 0; i < 5; i++) {
      const ringGeo = new THREE.TorusGeometry(4.5 + i * 2.4, 0.06, 12, 72);
      const ringMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#e2c88c' : '#93c5fd',
        transparent: true,
        opacity: 0.72,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = i * 0.42;
      ring.rotation.y = i * 0.31;
      this.rings.push(ring);
      this.group.add(ring);
    }

    const pCount = 260;
    const pos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 18;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = Math.sin(theta) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({ color: '#e2c88c', size: 0.22, transparent: true, opacity: 0.75 });
    this.discordParticles = new THREE.Points(pGeo, pMat);
    this.group.add(this.discordParticles);
  }

  public setPhase(phase: number): void {
    this.phase = phase;
    const pMat = this.discordParticles.material as THREE.PointsMaterial;
    const coreMat = this.coreSphere.material as THREE.MeshStandardMaterial;
    if (phase === 0) {
      pMat.color.set('#e2c88c');
      coreMat.emissive.set('#e2c88c');
    } else if (phase === 1) {
      pMat.color.set('#ef4444');
      coreMat.emissive.set('#f97316');
    } else {
      pMat.color.set('#60a5fa');
      coreMat.emissive.set('#38bdf8');
    }
  }

  public update(dt: number, elapsed: number, paused: boolean, migraineMode: boolean): void {
    if (paused || migraineMode) return;
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const wobble = this.phase === 1 ? Math.sin(elapsed * 2.4 + i) * 0.45 : 0;
      r.rotation.z += dt * (0.14 + i * 0.04) * (i % 2 === 0 ? 1 : -1);
      r.rotation.x += dt * 0.07 + wobble * dt;
    }
    this.discordParticles.rotation.y += dt * (this.phase === 1 ? 0.22 : 0.06);
  }
}
