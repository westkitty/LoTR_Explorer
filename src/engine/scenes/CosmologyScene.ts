import * as THREE from 'three';
import { ChronologyEntry } from '../../data/types';

/**
 * Scale 1 — Cosmological Representation
 * Visualizes Flat Arda (before Akallabêth) vs. Round Arda + the Straight Road (after S.A. 3319),
 * clearly source-qualified per Silmarillion / Akallabêth vs. HoME X.
 */
export class CosmologyScene {
  public readonly group = new THREE.Group();
  private flatDisc: THREE.Group;
  private roundSphere: THREE.Group;
  private straightRoad: THREE.Line;

  constructor() {
    this.flatDisc = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 1.2, 48),
      new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.7 })
    );
    const middleLand = new THREE.Mesh(
      new THREE.CylinderGeometry(9.5, 10.5, 1.5, 24),
      new THREE.MeshStandardMaterial({ color: '#3f623a', roughness: 0.85 })
    );
    middleLand.position.set(4, 0.25, 0);
    const amanLand = new THREE.Mesh(
      new THREE.CylinderGeometry(4.5, 5.0, 1.5, 16),
      new THREE.MeshStandardMaterial({ color: '#e2c88c', roughness: 0.55 })
    );
    amanLand.position.set(-12, 0.3, 0);
    this.flatDisc.add(disc, middleLand, amanLand);
    this.group.add(this.flatDisc);

    this.roundSphere = new THREE.Group();
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(11.5, 36, 24),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.65 })
    );
    const cont = new THREE.Mesh(
      new THREE.SphereGeometry(11.65, 24, 18, 0.4, 1.6, 0.7, 1.4),
      new THREE.MeshStandardMaterial({ color: '#3f623a', roughness: 0.85 })
    );
    this.roundSphere.add(globe, cont);
    this.group.add(this.roundSphere);

    // The Straight Road tangent departing from the bent sphere toward Aman
    const roadPts = [new THREE.Vector3(-4, 10.8, 0), new THREE.Vector3(-24, 17, 0)];
    const roadGeo = new THREE.BufferGeometry().setFromPoints(roadPts);
    this.straightRoad = new THREE.Line(
      roadGeo,
      new THREE.LineDashedMaterial({ color: '#fde68a', dashSize: 0.9, gapSize: 0.5 })
    );
    this.straightRoad.computeLineDistances();
    this.group.add(this.straightRoad);
  }

  public syncEpoch(entry: ChronologyEntry): void {
    const isRound = entry.cosmologyMode === 'round_arda';
    this.flatDisc.visible = !isRound;
    this.roundSphere.visible = isRound;
    this.straightRoad.visible = isRound;
  }

  public update(dt: number, paused: boolean, migraineMode: boolean): void {
    if (paused || migraineMode) return;
    this.flatDisc.rotation.y += dt * 0.08;
    this.roundSphere.rotation.y += dt * 0.08;
  }
}
