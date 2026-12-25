import * as THREE from 'three';
import { ENTITIES, ENTITY_MAP } from '../../data/entities';
import {
  distanceToPolyline2D,
  HISTORIC_ROADS,
  MOUNTAIN_RANGES,
  RIVER_SYSTEMS,
  SURVIVING_ANCHORS,
} from '../../data/geography';
import { ChronologyEntry, EpochId, HistoricalEntity } from '../../data/types';
import { PalimpsestState, QualityTier, WorldStateStore } from '../../state/worldState';
import { buildProceduralTerrain, fbm2 } from '../TerrainBuilder';
import { WaterSystem } from '../WaterSystem';

export interface ProjectedMarker {
  entity: HistoricalEntity;
  screenX: number;
  screenY: number;
  visible: boolean;
  presence: string;
}

function createStarNumenorGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const points = 10;
  const outerR = 11.5;
  const innerR = 5.4;
  for (let i = 0; i < points; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    // Orient Forostar pointing north (-Z in 3D after rotateX(-PI/2))
    const angle = (i / points) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.8,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.55,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function disposeGroupChildren(group: THREE.Group): void {
  while (group.children.length > 0) {
    const c = group.children[0];
    group.remove(c);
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

export class WorldMapScene {
  public readonly group = new THREE.Group();
  private water: WaterSystem;
  private mainTerrain: THREE.Mesh | null = null;
  private beleriandMesh: THREE.Mesh | null = null;
  private numenorGroup: THREE.Group | null = null;
  private numenorBodyMat: THREE.MeshStandardMaterial | null = null;
  private unwrittenVeil: THREE.Mesh;

  private riverGroup = new THREE.Group();
  private roadGroup = new THREE.Group();
  private realmGroup = new THREE.Group();
  private anchorGroup = new THREE.Group();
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

    this.group.add(
      this.riverGroup,
      this.roadGroup,
      this.realmGroup,
      this.anchorGroup,
      this.routeLinesGroup,
      this.markersGroup
    );
    this.rebuildTerrains('medium');
    this.buildMarkers();
  }

  public rebuildTerrains(quality: QualityTier): void {
    this.quality = quality;
    const seg = quality === 'low' ? 44 : quality === 'medium' ? 80 : 112;

    if (this.mainTerrain) {
      this.group.remove(this.mainTerrain);
      this.mainTerrain.geometry.dispose();
    }
    if (this.beleriandMesh) {
      this.group.remove(this.beleriandMesh);
      this.beleriandMesh.geometry.dispose();
    }
    if (this.numenorGroup) {
      this.group.remove(this.numenorGroup);
      disposeGroupChildren(this.numenorGroup);
    }

    const meRanges = MOUNTAIN_RANGES.filter((r) => r.region === 'middle_earth' || r.region === 'aman');
    const meRivers = RIVER_SYSTEMS.filter((r) => r.region === 'middle_earth');

    // Main Middle-earth & Aman relief driven by MOUNTAIN_RANGES & RIVER_SYSTEMS splines
    this.mainTerrain = buildProceduralTerrain({
      width: 210,
      depth: 140,
      segmentsX: seg,
      segmentsZ: Math.round(seg * 0.66),
      heightFn: (x, z) => {
        // Sundering Sea gap
        if (x >= -58 && x < -4) {
          return -3.2;
        }
        // Western Aman strip
        if (x < -58) {
          const pelori = meRanges.find((r) => r.id === 'pelori');
          const dPelori = pelori ? distanceToPolyline2D(x, z, pelori.points) : 99;
          const ridge = Math.exp(-Math.pow(dPelori / 4.2, 2)) * 11.5;
          const shore = Math.max(0, 1 - Math.abs(x + 76) / 22);
          return shore * 3.2 + ridge + fbm2(x * 0.08, z * 0.08) * 2.5 - 0.8;
        }

        // Middle-earth landmass
        const gulf = Math.exp(-((x + 2) * (x + 2) / 48 + (z + 10) * (z + 10) / 30)) * 5.2;
        const bayBelfalas = Math.exp(-((x - 32) * (x - 32) / 90 + (z - 42) * (z - 42) / 60)) * 4.8;

        let mountainBoost = 0;
        for (const r of meRanges) {
          if (r.region !== 'middle_earth') continue;
          const d = distanceToPolyline2D(x, z, r.points);
          mountainBoost = Math.max(mountainBoost, Math.exp(-Math.pow(d / r.ridgeWidth, 2)) * r.peakHeight);
        }

        let riverCarve = 0;
        for (const rv of meRivers) {
          const d = distanceToPolyline2D(x, z, rv.points);
          riverCarve = Math.max(riverCarve, Math.exp(-Math.pow(d / 2.2, 2)) * 0.9);
        }

        const base = 1.65 + fbm2(x * 0.05 + 4, z * 0.05 + 2) * 3.2;
        return base + mountainBoost - riverCarve - gulf - bayBelfalas;
      },
      colorFn: (x, y, z) => {
        if (y < 0.15) return new THREE.Color('#1a334d');
        if (x < -58) return y > 8.5 ? new THREE.Color('#e2e8f0') : new THREE.Color('#9fb58c');
        // Mordor ash plateau
        if (x > 50 && x < 69 && z > 14 && z < 34) return new THREE.Color('#3b3330');
        if (y > 9.0) return new THREE.Color('#e2e8f0');
        if (y > 5.8) return new THREE.Color('#64748b');
        return new THREE.Color('#476b43');
      },
    });
    this.group.add(this.mainTerrain);

    // Separate Beleriand relief driven by Ered Wethrin, Echoriath, Ered Gorgoroth & Sirion/Gelion
    const belRanges = MOUNTAIN_RANGES.filter((r) => r.region === 'beleriand');
    const belRivers = RIVER_SYSTEMS.filter((r) => r.region === 'beleriand');

    this.beleriandMesh = buildProceduralTerrain({
      width: 52,
      depth: 66,
      segmentsX: Math.round(seg * 0.44),
      segmentsZ: Math.round(seg * 0.5),
      heightFn: (lx, lz) => {
        const wx = lx - 26;
        const wz = lz - 22;
        const edge = Math.min(1, (26 - Math.abs(lx)) / 8.5) * Math.min(1, (33 - Math.abs(lz)) / 8.5);
        const thangorodrim = Math.exp(-((wx + 24) * (wx + 24) / 22 + (wz + 50) * (wz + 50) / 18)) * 12;

        let ridge = 0;
        for (const r of belRanges) {
          const d = distanceToPolyline2D(wx, wz, r.points);
          ridge = Math.max(ridge, Math.exp(-Math.pow(d / r.ridgeWidth, 2)) * r.peakHeight);
        }

        let riverCarve = 0;
        for (const rv of belRivers) {
          const d = distanceToPolyline2D(wx, wz, rv.points);
          riverCarve = Math.max(riverCarve, Math.exp(-Math.pow(d / 1.8, 2)) * 0.85);
        }

        return Math.max(-2.5, edge * (2.5 + fbm2(lx * 0.1, lz * 0.1) * 2.2) + thangorodrim + ridge - riverCarve - 0.4);
      },
      colorFn: (_x, y) => {
        if (y < 0.1) return new THREE.Color('#1b3650');
        if (y > 8.2) return new THREE.Color('#cbd5e1');
        if (y > 5.4) return new THREE.Color('#64748b');
        return new THREE.Color('#3d6142');
      },
    });
    this.beleriandMesh.position.set(-26, 0, -22);
    const belMat = this.beleriandMesh.material as THREE.MeshStandardMaterial;
    belMat.transparent = true;
    this.group.add(this.beleriandMesh);

    // 5-Pointed Star Númenor (Forostar, Andustar, Hyarnustar, Hyarrostar, Orrostar + Meneltarma)
    this.numenorGroup = new THREE.Group();
    this.numenorBodyMat = new THREE.MeshStandardMaterial({ color: '#5b7a53', roughness: 0.78, transparent: true });
    const starMesh = new THREE.Mesh(createStarNumenorGeometry(), this.numenorBodyMat);
    starMesh.position.y = -0.3;
    const meneltarma = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 3.2, 4.2, 8),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85, transparent: true })
    );
    meneltarma.position.y = 3.2;
    this.numenorGroup.add(starMesh, meneltarma);
    this.numenorGroup.position.set(-46, 0.2, 24);
    this.group.add(this.numenorGroup);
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
    }

    // Númenor 5-pointed star presence & Palimpsest
    if (this.numenorGroup && this.numenorBodyMat) {
      if (entry.numenorPresent) {
        this.numenorGroup.visible = true;
        this.numenorBodyMat.opacity = 1.0;
        this.numenorBodyMat.color.set(entry.epochId === 'numenor_shadow' ? '#4a3d3b' : '#5b7a53');
      } else if (palimpsest.enabled && (palimpsest.compareEpochId === 'numenor_zenith' || palimpsest.compareEpochId === 'numenor_shadow')) {
        this.numenorGroup.visible = true;
        this.numenorBodyMat.opacity = Math.max(0.28, palimpsest.blend * 0.78);
      } else {
        this.numenorGroup.visible = false;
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

    this.rebuildCartographicLayers(entry.epochId, palimpsest, state.atlasLayers);
    this.rebuildRoutes(entry.epochId);
  }

  private rebuildCartographicLayers(
    epochId: EpochId,
    palimpsest: PalimpsestState,
    layers: { rivers: boolean; roads: boolean; realms: boolean; anchors: boolean }
  ): void {
    disposeGroupChildren(this.riverGroup);
    disposeGroupChildren(this.roadGroup);
    disposeGroupChildren(this.realmGroup);
    disposeGroupChildren(this.anchorGroup);

    // 1. Rivers
    this.riverGroup.visible = layers.rivers;
    if (layers.rivers) {
      for (const rv of RIVER_SYSTEMS) {
        const active = rv.activeEpochs.includes(epochId);
        const ghost = palimpsest.enabled && palimpsest.compareEpochId && rv.activeEpochs.includes(palimpsest.compareEpochId);
        if (!active && !ghost) continue;

        const pts = rv.points.map(([x, z]) => new THREE.Vector3(x, 2.2, z));
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 24, rv.width * 0.42, 5, false);
        const mat = new THREE.MeshBasicMaterial({
          color: active ? '#38bdf8' : '#7dd3fc',
          transparent: true,
          opacity: active ? 0.78 : 0.42,
        });
        this.riverGroup.add(new THREE.Mesh(geo, mat));
      }
    }

    // 2. Historic Roads & Sea Lanes
    this.roadGroup.visible = layers.roads;
    if (layers.roads) {
      for (const rd of HISTORIC_ROADS) {
        const active = rd.activeEpochs.includes(epochId);
        const ghost = palimpsest.enabled && palimpsest.compareEpochId && rd.activeEpochs.includes(palimpsest.compareEpochId);
        if (!active && !ghost) continue;

        const pts = rd.points.map(([x, z]) => new THREE.Vector3(x, rd.kind === 'sea_lane' ? 0.65 : 2.6, z));
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        if (rd.kind === 'sea_lane' || rd.kind === 'ruined_road') {
          const line = new THREE.Line(
            geo,
            new THREE.LineDashedMaterial({
              color: rd.kind === 'sea_lane' ? '#fbbf24' : '#a3b18a',
              dashSize: 1.6,
              gapSize: 1.0,
              transparent: true,
              opacity: active ? 0.8 : 0.45,
            })
          );
          line.computeLineDistances();
          this.roadGroup.add(line);
        } else {
          this.roadGroup.add(
            new THREE.Line(
              geo,
              new THREE.LineBasicMaterial({
                color: '#eab308',
                transparent: true,
                opacity: active ? 0.85 : 0.45,
              })
            )
          );
        }
      }
    }

    // 3. Realm Boundary Rings
    this.realmGroup.visible = layers.realms;
    if (layers.realms) {
      for (const entity of ENTITIES) {
        if (entity.type !== 'realm' && entity.type !== 'forest') continue;
        if (!entity.existenceEpochs.includes(epochId)) continue;
        const ringGeo = new THREE.RingGeometry(5.5, 6.0, 28);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: entity.region === 'beleriand' ? '#7dd3fc' : '#dfc07c',
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(entity.coords.x, 3.0, entity.coords.z);
        this.realmGroup.add(ring);
      }
    }

    // 4. Surviving Beleriand Anchors (Tol Fuin & Himling)
    this.anchorGroup.visible = layers.anchors;
    if (layers.anchors) {
      for (const anc of SURVIVING_ANCHORS) {
        const isFirstAge = anc.firstAgeEpochs.includes(epochId);
        const isLater = anc.laterEpochs.includes(epochId);
        if (!isFirstAge && !isLater) continue;

        const isle = new THREE.Mesh(
          new THREE.ConeGeometry(1.9, isLater ? 2.6 : 1.4, 6),
          new THREE.MeshStandardMaterial({
            color: '#94a3b8',
            emissive: '#38bdf8',
            emissiveIntensity: 0.35,
            roughness: 0.7,
          })
        );
        isle.position.set(anc.coords[0], isLater ? 0.8 : anc.elevation, anc.coords[1]);
        this.anchorGroup.add(isle);
      }
    }
  }

  private rebuildRoutes(epochId: EpochId): void {
    disposeGroupChildren(this.routeLinesGroup);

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
