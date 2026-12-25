import * as THREE from 'three';
import { ENTITIES, ENTITY_MAP } from '../../data/entities';
import { ChronologyEntry, EpochId, HistoricalEntity } from '../../data/types';
import { PalimpsestState, QualityTier } from '../../state/worldState';
import { buildProceduralTerrain, fbm2 } from '../TerrainBuilder';
import { WaterSystem } from '../WaterSystem';
import { WorldStateStore } from '../../state/worldState';

export interface ProjectedMarker {
  entity: HistoricalEntity;
  screenX: number;
  screenY: number;
  visible: boolean;
  presence: string;
}

export class WorldMapScene {
  public readonly group = new THREE.Group();
  private water: WaterSystem;
  private mainTerrain: THREE.Mesh | null = null;
  private beleriandMesh: THREE.Mesh | null = null;
  private numenorMesh: THREE.Mesh | null = null;
  private unwrittenVeil: THREE.Mesh;
  private routeLinesGroup = new THREE.Group();
  private markerMeshes = new Map<string, THREE.Mesh>();
  private markersGroup = new THREE.Group();
  private quality: QualityTier = 'medium';

  constructor() {
    this.water = new WaterSystem(260, 180, 48);
    this.group.add(this.water.mesh);

    // Veiled Unwritten World in the distant East & South
    const veilGeo = new THREE.CircleGeometry(28, 32);
    veilGeo.rotateX(-Math.PI / 2);
    const veilMat = new THREE.MeshBasicMaterial({
      color: '#1e293b',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.unwrittenVeil = new THREE.Mesh(veilGeo, veilMat);
    this.unwrittenVeil.position.set(78, 3.2, 26);
    this.group.add(this.unwrittenVeil);

    this.group.add(this.routeLinesGroup);
    this.group.add(this.markersGroup);
    this.rebuildTerrains('medium');
    this.buildMarkers();
  }

  public rebuildTerrains(quality: QualityTier): void {
    this.quality = quality;
    const seg = quality === 'low' ? 40 : quality === 'medium' ? 72 : 104;

    if (this.mainTerrain) {
      this.group.remove(this.mainTerrain);
      this.mainTerrain.geometry.dispose();
    }
    if (this.beleriandMesh) {
      this.group.remove(this.beleriandMesh);
      this.beleriandMesh.geometry.dispose();
    }
    if (this.numenorMesh) {
      this.group.remove(this.numenorMesh);
      this.numenorMesh.geometry.dispose();
    }

    // Main Middle-earth & Aman relief
    this.mainTerrain = buildProceduralTerrain({
      width: 210,
      depth: 140,
      segmentsX: seg,
      segmentsZ: Math.round(seg * 0.66),
      heightFn: (x, z) => {
        // Western Aman strip
        if (x < -58) {
          const ridge = Math.exp(-Math.pow((x + 73) / 6, 2)) * 11;
          const shore = Math.max(0, 1 - Math.abs(x + 76) / 22);
          return (shore * 3.5 + ridge + fbm2(x * 0.08, z * 0.08) * 3.2) - 0.8;
        }
        // Sundering Sea gap
        if (x >= -58 && x < -4) {
          return -3.2;
        }
        // Middle-earth landmass (east of x = -4, Gulf of Lune around x=-2, z=-10)
        const gulf = Math.exp(-((x + 2) * (x + 2) / 48 + (z + 10) * (z + 10) / 30)) * 5.2;
        const mistyMts = Math.exp(-Math.pow((x - 28 + z * 0.12) / 4.2, 2)) * 9.5 * (z < 18 && z > -42 ? 1 : 0.2);
        const mordorRing = Math.exp(-Math.pow((x - 58) / 14, 2) - Math.pow((z - 24) / 12, 2)) * 5.5;
        const base = 1.6 + fbm2(x * 0.05 + 4, z * 0.05 + 2) * 3.8;
        return base + mistyMts + mordorRing - gulf;
      },
      colorFn: (x, y, z) => {
        if (y < 0.15) return new THREE.Color('#1a334d');
        if (x < -58) return y > 8 ? new THREE.Color('#e2e8f0') : new THREE.Color('#9fb58c');
        if (x > 48 && z > 14 && z < 36) return new THREE.Color('#3b3330'); // Mordor ash
        if (y > 8.5) return new THREE.Color('#cbd5e1');
        if (y > 5.0) return new THREE.Color('#64748b');
        return new THREE.Color('#476b43');
      },
    });
    this.group.add(this.mainTerrain);

    // Separate Beleriand relief (west of Ered Luin, x in [-48, -4], z in [-52, 8])
    this.beleriandMesh = buildProceduralTerrain({
      width: 52,
      depth: 66,
      segmentsX: Math.round(seg * 0.4),
      segmentsZ: Math.round(seg * 0.45),
      heightFn: (lx, lz) => {
        const edge = Math.min(1, (26 - Math.abs(lx)) / 9) * Math.min(1, (33 - Math.abs(lz)) / 9);
        const thangorodrim = Math.exp(-((lx + 2) * (lx + 2) / 28 + (lz + 24) * (lz + 24) / 24)) * 12;
        const echoriath = Math.exp(-Math.pow((Math.hypot(lx - 2, lz + 4) - 7) / 2.2, 2)) * 6.5;
        return Math.max(-2.5, edge * (2.6 + fbm2(lx * 0.1, lz * 0.1) * 2.5) + thangorodrim + echoriath - 0.5);
      },
      colorFn: (_x, y) => {
        if (y < 0.1) return new THREE.Color('#1b3650');
        if (y > 8.5) return new THREE.Color('#94a3b8');
        return new THREE.Color('#3d6142');
      },
    });
    this.beleriandMesh.position.set(-26, 0, -22);
    const belMat = this.beleriandMesh.material as THREE.MeshStandardMaterial;
    belMat.transparent = true;
    this.group.add(this.beleriandMesh);

    // Separate Star-shaped Númenor relief
    this.numenorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 10.5, 2.2, 5),
      new THREE.MeshStandardMaterial({ color: '#5b7a53', roughness: 0.78, transparent: true })
    );
    this.numenorMesh.position.set(-46, 0.7, 24);
    this.group.add(this.numenorMesh);
  }

  private buildMarkers(): void {
    const geo = new THREE.OctahedronGeometry(0.95, 0);
    for (const entity of ENTITIES) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#e2c88c',
        emissive: '#e2c88c',
        emissiveIntensity: 0.35,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(entity.coords.x, (entity.coords.elevation ?? 3) + 1.4, entity.coords.z);
      mesh.userData = { entityId: entity.id };
      this.markerMeshes.set(entity.id, mesh);
      this.markersGroup.add(mesh);
    }
  }

  public syncWorldState(store: WorldStateStore, entry: ChronologyEntry, palimpsest: PalimpsestState): void {
    const state = store.getState();

    // Beleriand presence & Palimpsest ghosting
    if (this.beleriandMesh) {
      const belMat = this.beleriandMesh.material as THREE.MeshStandardMaterial;
      const compareEntry = palimpsest.compareEpochId ? store.getCurrentEpoch() : null;
      const showGhost = palimpsest.enabled && !entry.beleriandPresent && palimpsest.compareEpochId?.startsWith('beleriand');
      if (entry.beleriandPresent) {
        this.beleriandMesh.visible = true;
        this.beleriandMesh.position.y = 0;
        belMat.opacity = 1.0;
      } else if (showGhost || (palimpsest.enabled && palimpsest.blend > 0.05 && palimpsest.compareEpochId === 'beleriand_high')) {
        this.beleriandMesh.visible = true;
        this.beleriandMesh.position.y = 0.25;
        belMat.opacity = Math.max(0.28, palimpsest.blend * 0.78);
      } else {
        this.beleriandMesh.visible = false;
      }
      void compareEntry;
    }

    // Númenor presence & Palimpsest
    if (this.numenorMesh) {
      const numMat = this.numenorMesh.material as THREE.MeshStandardMaterial;
      if (entry.numenorPresent) {
        this.numenorMesh.visible = true;
        this.numenorMesh.position.y = 0.7;
        numMat.opacity = 1.0;
        numMat.color.set(entry.epochId === 'numenor_shadow' ? '#4a3d3b' : '#5b7a53');
      } else if (palimpsest.enabled && (palimpsest.compareEpochId === 'numenor_zenith' || palimpsest.compareEpochId === 'numenor_shadow')) {
        this.numenorMesh.visible = true;
        this.numenorMesh.position.y = 0.7;
        numMat.opacity = Math.max(0.25, palimpsest.blend * 0.75);
      } else {
        this.numenorMesh.visible = false;
      }
    }

    // Markers reflect authoritative epoch state
    for (const entity of ENTITIES) {
      const mesh = this.markerMeshes.get(entity.id);
      if (!mesh) continue;
      const eState = store.getEntityStateInEpoch(entity, entry.epochId);
      const mat = mesh.material as THREE.MeshStandardMaterial;

      const isSelected = state.selectedEntityId === entity.id;
      const visible =
        eState.presence === 'active' ||
        eState.presence === 'transformed' ||
        eState.presence === 'ruined' ||
        (palimpsest.enabled && eState.presence === 'submerged');

      mesh.visible = visible;
      if (!visible) continue;

      if (eState.presence === 'ruined') {
        mat.color.set('#94a3b8');
        mat.emissive.set('#475569');
      } else if (eState.presence === 'submerged') {
        mat.color.set('#38bdf8');
        mat.emissive.set('#0284c7');
      } else if (eState.corrupted) {
        mat.color.set('#f87171');
        mat.emissive.set('#dc2626');
      } else if (entity.type === 'region_unknown') {
        mat.color.set('#64748b');
        mat.emissive.set('#334155');
      } else {
        mat.color.set('#fde68a');
        mat.emissive.set('#d97706');
      }

      const scale = isSelected ? 1.55 : entity.hasSettlementScene ? 1.15 : 0.85;
      mesh.scale.setScalar(scale);
    }

    this.rebuildRoutes(entry.epochId);
  }

  private rebuildRoutes(epochId: EpochId): void {
    while (this.routeLinesGroup.children.length > 0) {
      const c = this.routeLinesGroup.children[0] as THREE.Line;
      this.routeLinesGroup.remove(c);
      c.geometry.dispose();
    }

    const addRoute = (ids: string[], color: string) => {
      const pts: THREE.Vector3[] = [];
      for (const id of ids) {
        const e = ENTITY_MAP[id];
        if (e) pts.push(new THREE.Vector3(e.coords.x, (e.coords.elevation ?? 3) + 1.2, e.coords.z));
      }
      if (pts.length < 2) return;
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.65 }));
      this.routeLinesGroup.add(line);
    };

    if (epochId === 'trees_bloom') {
      addRoute(['cuivienen', 'tol_eressea', 'tirion'], '#fde68a');
    } else if (epochId === 'beleriand_high' || epochId === 'beleriand_ruin') {
      addRoute(['hithlum', 'gondolin', 'doriath', 'sirion_havens'], '#93c5fd');
    } else if (epochId === 'numenor_downfall') {
      addRoute(['numenor_armenelos', 'pelargir', 'minas_tirith'], '#fbbf24');
      addRoute(['numenor_armenelos', 'arnor'], '#fbbf24');
    } else if (epochId === 'war_of_the_ring' || epochId === 'fourth_age_havens') {
      addRoute(['shire', 'rivendell', 'lothlorien', 'edoras', 'minas_tirith', 'mordor'], '#f59e0b');
      addRoute(['shire', 'grey_havens'], '#cbd5e1');
    }
  }

  public getInteractableMarkers(): THREE.Object3D[] {
    return Array.from(this.markerMeshes.values()).filter((m) => m.visible);
  }

  public projectMarkers(camera: THREE.Camera, width: number, height: number, store: WorldStateStore): ProjectedMarker[] {
    const out: ProjectedMarker[] = [];
    const v = new THREE.Vector3();
    for (const entity of ENTITIES) {
      const mesh = this.markerMeshes.get(entity.id);
      if (!mesh || !mesh.visible) continue;
      v.copy(mesh.position).project(camera);
      if (v.z > 1) continue;
      const screenX = (v.x * 0.5 + 0.5) * width;
      const screenY = (-v.y * 0.5 + 0.5) * height;
      const st = store.getEntityStateInEpoch(entity);
      out.push({
        entity,
        screenX,
        screenY,
        visible: screenX >= -40 && screenX <= width + 40 && screenY >= -40 && screenY <= height + 40,
        presence: st.presence,
      });
    }
    return out;
  }

  public update(elapsed: number, migraineMode: boolean): void {
    this.water.update(elapsed, migraineMode);
    if (!migraineMode) {
      for (const m of this.markerMeshes.values()) {
        if (m.visible) m.rotation.y = elapsed * 0.7;
      }
    }
    void this.quality;
  }
}
