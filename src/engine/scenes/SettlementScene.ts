import * as THREE from 'three';
import { HistoricalEntity } from '../../data/types';
import { PalimpsestState, QualityTier, WorldStateStore } from '../../state/worldState';
import { buildSettlementArchitecture } from '../Architecture';
import { LivingWorldController } from '../LivingWorld';
import { createTwoTrees, TwoTreesHandle } from '../TwoTrees';
import { WaterSystem } from '../WaterSystem';

export class SettlementScene {
  public readonly group = new THREE.Group();
  private primaryGroup = new THREE.Group();
  private compareGroup = new THREE.Group();
  private livingWorld = new LivingWorldController();
  private water: WaterSystem;
  private twoTreesPrimary: TwoTreesHandle | null = null;
  private sightlineProbe: THREE.Group | null = null;

  constructor() {
    this.water = new WaterSystem(220, 220, 36);
    this.water.mesh.position.y = -0.35;
    this.group.add(this.water.mesh);
    this.group.add(this.primaryGroup);
    this.group.add(this.compareGroup);
    this.group.add(this.livingWorld.group);
  }

  public buildForEntity(
    entity: HistoricalEntity,
    store: WorldStateStore,
    palimpsest: PalimpsestState,
    quality: QualityTier
  ): { darkened: boolean; inhabitantCount: number } {
    this.clearContent();
    const state = store.getState();
    const eState = store.getEntityStateInEpoch(entity, state.epochId);
    const key = entity.settlementKey ?? entity.id;

    // Water visibility
    this.water.mesh.visible =
      key === 'numenor' || key === 'grey_havens' || key === 'almaren' || eState.presence === 'submerged';

    let darkened = Boolean(eState.darkened);

    if (key === 'two_trees') {
      const isDark = state.epochId === 'trees_darkened' || (palimpsest.enabled && palimpsest.blend > 0.5 && palimpsest.compareEpochId === 'trees_darkened');
      darkened = isDark;
      this.twoTreesPrimary = createTwoTrees(isDark);
      this.primaryGroup.add(this.twoTreesPrimary.group);

      this.livingWorld.populate({
        policy: isDark ? 'sparse' : eState.inhabitantPolicy,
        waypoints: [new THREE.Vector3(-4, 0, 9), new THREE.Vector3(4, 0, 9), new THREE.Vector3(0, 0, 12)],
        cloakColor: '#e2e8f0',
        quality,
        birdsCount: isDark ? 0 : 4,
        particleMode: isDark ? 'none' : 'petals',
        particleOrigin: new THREE.Vector3(0, 5, 0),
      });
    } else {
      const built = buildSettlementArchitecture(key, eState);
      this.primaryGroup.add(built.group);
      this.sightlineProbe = built.sightlineProbeGroup ?? null;
      if (this.sightlineProbe) {
        this.sightlineProbe.visible = state.sightlineProbeActive;
      }

      // Palimpsest overlay / dissolve
      if (palimpsest.enabled && palimpsest.compareEpochId) {
        const cmpState = store.getEntityStateInEpoch(entity, palimpsest.compareEpochId);
        const cmpBuilt = buildSettlementArchitecture(key, cmpState);
        this.compareGroup.add(cmpBuilt.group);
        this.applyGroupOpacity(this.primaryGroup, 1 - palimpsest.blend);
        this.applyGroupOpacity(this.compareGroup, palimpsest.blend);
        this.compareGroup.visible = palimpsest.blend > 0.02;
        this.primaryGroup.visible = palimpsest.blend < 0.98;
        darkened = palimpsest.blend > 0.5 ? Boolean(cmpState.darkened) : darkened;
      } else {
        this.compareGroup.visible = false;
        this.primaryGroup.visible = true;
      }

      const activePolicy =
        palimpsest.enabled && palimpsest.compareEpochId && palimpsest.blend > 0.5
          ? store.getEntityStateInEpoch(entity, palimpsest.compareEpochId).inhabitantPolicy
          : eState.inhabitantPolicy;

      const cloak =
        key === 'shire'
          ? '#65a30d'
          : key === 'khazad_dum'
          ? '#94a3b8'
          : key === 'minas_tirith' || key === 'numenor'
          ? '#e2e8f0'
          : '#cbd5e1';

      this.livingWorld.populate({
        policy: activePolicy,
        waypoints: built.waypoints,
        cloakColor: cloak,
        quality,
        vesselsCount: key === 'numenor' && eState.presence !== 'submerged' ? 3 : key === 'grey_havens' ? 2 : 0,
        hasDepartureShip: key === 'grey_havens' && state.epochId === 'fourth_age_havens',
        birdsCount: eState.presence === 'active' && key !== 'khazad_dum' ? 4 : 0,
        particleMode:
          key === 'khazad_dum' && activePolicy === 'inhabited'
            ? 'embers'
            : key === 'shire'
            ? 'smoke'
            : eState.corrupted
            ? 'ash'
            : 'none',
        particleOrigin: key === 'shire' ? new THREE.Vector3(1.8, 6.5, -4.5) : new THREE.Vector3(0, 3, 0),
      });
    }

    return { darkened, inhabitantCount: this.livingWorld.getInhabitantCount() };
  }

  public setSightlineProbeVisible(visible: boolean): void {
    if (this.sightlineProbe) {
      this.sightlineProbe.visible = visible;
    }
  }

  private applyGroupOpacity(root: THREE.Group, opacity: number): void {
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.material) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        mat.transparent = opacity < 0.99;
        mat.opacity = Math.max(0.02, opacity);
      }
    });
  }

  public getInhabitantCount(): number {
    return this.livingWorld.getInhabitantCount();
  }

  public update(dt: number, elapsed: number, paused: boolean, migraineMode: boolean, darkened: boolean): void {
    this.water.update(elapsed, migraineMode);
    this.livingWorld.update(dt, elapsed, paused, migraineMode);
    if (this.twoTreesPrimary) {
      this.twoTreesPrimary.update(elapsed, darkened, migraineMode);
    }
  }

  public clearContent(): void {
    this.twoTreesPrimary = null;
    this.sightlineProbe = null;
    this.livingWorld.clear();
    for (const g of [this.primaryGroup, this.compareGroup]) {
      while (g.children.length > 0) {
        const c = g.children[0];
        g.remove(c);
        c.traverse((o) => {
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
}
