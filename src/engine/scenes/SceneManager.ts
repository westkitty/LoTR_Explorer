import * as THREE from 'three';
import { ARTIFACT_MAP } from '../../data/artifacts';
import { ENTITY_MAP } from '../../data/entities';
import { WorldStateStore } from '../../state/worldState';
import { ArtifactRenderHandle, buildArtifactModel } from '../ArtifactViewer';
import { AtmosphereSystem } from '../Atmosphere';
import { CameraRig } from '../CameraRig';
import { Engine } from '../Engine';
import { CosmologyScene } from './CosmologyScene';
import { MusicScene } from './MusicScene';
import { SettlementScene } from './SettlementScene';
import { ProjectedMarker, WorldMapScene } from './WorldMapScene';

export interface ProjectedHotspot {
  id: string;
  label: string;
  detail: string;
  sourceRef: string;
  screenX: number;
  screenY: number;
}

export class SceneManager {
  private engine: Engine;
  private cameraRig: CameraRig;
  private atmosphere: AtmosphereSystem;
  private store: WorldStateStore;

  private musicScene: MusicScene;
  private cosmologyScene: CosmologyScene;
  private worldMapScene: WorldMapScene;
  private settlementScene: SettlementScene;

  private artifactGroup = new THREE.Group();
  private artifactHandle: ArtifactRenderHandle | null = null;
  private activeKind: 'music' | 'cosmology' | 'world_map' | 'settlement' | 'artifact' = 'music';
  private settlementDarkened = false;

  private raycaster = new THREE.Raycaster();
  private pointerDownPos = { x: 0, y: 0 };
  private canvas: HTMLCanvasElement;
  private elapsed = 0;

  constructor(engine: Engine, cameraRig: CameraRig, store: WorldStateStore, canvas: HTMLCanvasElement) {
    this.engine = engine;
    this.cameraRig = cameraRig;
    this.store = store;
    this.canvas = canvas;

    this.atmosphere = new AtmosphereSystem(engine.scene);
    this.musicScene = new MusicScene();
    this.cosmologyScene = new CosmologyScene();
    this.worldMapScene = new WorldMapScene();
    this.settlementScene = new SettlementScene();

    engine.scene.add(
      this.musicScene.group,
      this.cosmologyScene.group,
      this.worldMapScene.group,
      this.settlementScene.group,
      this.artifactGroup
    );

    this.bindCanvasClick();
    this.syncFromStore(['epochId', 'scale', 'settings']);
  }

  private bindCanvasClick(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;
      if (this.activeKind !== 'world_map') return;

      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.engine.camera);
      const hits = this.raycaster.intersectObjects(this.worldMapScene.getInteractableMarkers(), false);
      if (hits.length > 0) {
        const entityId = hits[0].object.userData.entityId as string | undefined;
        if (entityId) {
          this.store.selectEntity(entityId);
        }
      }
    });
  }

  public syncFromStore(changedKeys: string[]): void {
    const state = this.store.getState();
    const entry = this.store.getCurrentEpoch();

    if (changedKeys.includes('settings')) {
      this.engine.applyQuality(state.settings.quality);
      this.cameraRig.setReducedMotion(state.settings.reducedMotion || state.settings.migraineMode);
      this.atmosphere.setShadowEnabled(state.settings.quality !== 'low');
      if (this.activeKind === 'world_map') {
        this.worldMapScene.rebuildTerrains(state.settings.quality);
      }
    }

    if (changedKeys.includes('sightlineProbeActive')) {
      this.settlementScene.setSightlineProbeVisible(state.sightlineProbeActive);
    }

    // Determine active scene kind
    let nextKind: typeof this.activeKind = 'world_map';
    if (state.epochId === 'ainulindale' && !state.musicSkipped) {
      nextKind = 'music';
    } else if (state.scale === 'artifact' && state.selectedArtifactId) {
      nextKind = 'artifact';
    } else if (state.scale === 'cosmological') {
      nextKind = 'cosmology';
    } else if ((state.scale === 'settlement' || state.scale === 'personal') && state.activeSettlementEntityId) {
      nextKind = 'settlement';
    } else {
      nextKind = 'world_map';
    }

    const kindChanged = nextKind !== this.activeKind;
    this.activeKind = nextKind;

    this.musicScene.group.visible = nextKind === 'music';
    this.cosmologyScene.group.visible = nextKind === 'cosmology';
    this.worldMapScene.group.visible = nextKind === 'world_map';
    this.settlementScene.group.visible = nextKind === 'settlement';
    this.artifactGroup.visible = nextKind === 'artifact';

    this.settlementDarkened = false;

    if (nextKind === 'music') {
      this.cameraRig.setBounds({ minRadius: 14, maxRadius: 65, minPhi: 0.3, maxPhi: 1.4 });
      if (kindChanged) this.cameraRig.flyTo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 12, 28));
    } else if (nextKind === 'cosmology') {
      this.cosmologyScene.syncEpoch(entry);
      this.cameraRig.setBounds({ minRadius: 18, maxRadius: 70, minPhi: 0.25, maxPhi: 1.45 });
      if (kindChanged) this.cameraRig.flyTo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 22, 34));
    } else if (nextKind === 'world_map') {
      this.worldMapScene.syncWorldState(this.store, entry, state.palimpsest);
      this.cameraRig.setBounds({ minRadius: 24, maxRadius: 195, minPhi: 0.28, maxPhi: 1.32 });
      if (kindChanged) {
        this.cameraRig.flyTo(new THREE.Vector3(0, 0, -6), new THREE.Vector3(0, 108, 128));
      } else if (changedKeys.includes('selectedEntityId') && state.selectedEntityId) {
        const ent = ENTITY_MAP[state.selectedEntityId];
        if (ent) {
          this.cameraRig.flyTo(
            new THREE.Vector3(ent.coords.x, 1, ent.coords.z),
            new THREE.Vector3(ent.coords.x, 34, ent.coords.z + 38)
          );
        }
      }
    } else if (nextKind === 'settlement' && state.activeSettlementEntityId) {
      const entity = ENTITY_MAP[state.activeSettlementEntityId];
      if (entity) {
        const res = this.settlementScene.buildForEntity(entity, this.store, state.palimpsest, state.settings.quality);
        this.settlementDarkened = res.darkened;
        this.cameraRig.setBounds({ minRadius: 6, maxRadius: 68, minPhi: 0.22, maxPhi: 1.42 });
        if (kindChanged || changedKeys.includes('activeSettlementEntityId') || changedKeys.includes('scale')) {
          if (state.scale === 'personal') {
            this.cameraRig.flyTo(new THREE.Vector3(0, 2.5, 0), new THREE.Vector3(0, 4.5, 13));
          } else {
            this.cameraRig.flyTo(new THREE.Vector3(0, 4, 0), new THREE.Vector3(24, 18, 28));
          }
        }
      }
    } else if (nextKind === 'artifact' && state.selectedArtifactId) {
      this.rebuildArtifact(state.selectedArtifactId);
      this.cameraRig.setBounds({ minRadius: 2.5, maxRadius: 12, minPhi: 0.25, maxPhi: 1.45 });
      if (kindChanged || changedKeys.includes('selectedArtifactId')) {
        this.cameraRig.flyTo(new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 1.4, 4.6));
      }
    }

    this.atmosphere.applyEpoch(entry, this.settlementDarkened, state.settings.migraineMode);
  }

  private rebuildArtifact(artifactId: string): void {
    while (this.artifactGroup.children.length > 0) {
      const c = this.artifactGroup.children[0];
      this.artifactGroup.remove(c);
    }
    this.artifactHandle = buildArtifactModel(artifactId);
    this.artifactGroup.add(this.artifactHandle.group);
  }

  public setMusicPhase(phase: number): void {
    this.musicScene.setPhase(phase);
  }

  public getActiveKind(): typeof this.activeKind {
    return this.activeKind;
  }

  public getSettlementInhabitantCount(): number {
    return this.settlementScene.getInhabitantCount();
  }

  public getProjectedMarkers(): ProjectedMarker[] {
    if (this.activeKind !== 'world_map') return [];
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    return this.worldMapScene.projectMarkers(this.engine.camera, w, h, this.store);
  }

  public getProjectedHotspots(): ProjectedHotspot[] {
    if (this.activeKind !== 'artifact') return [];
    const id = this.store.getState().selectedArtifactId;
    if (!id || !ARTIFACT_MAP[id]) return [];
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const v = new THREE.Vector3();
    return ARTIFACT_MAP[id].hotspots.map((hs) => {
      v.set(hs.position[0], hs.position[1], hs.position[2]).project(this.engine.camera);
      return {
        id: hs.id,
        label: hs.label,
        detail: hs.detail,
        sourceRef: hs.sourceRef,
        screenX: (v.x * 0.5 + 0.5) * w,
        screenY: (-v.y * 0.5 + 0.5) * h,
      };
    });
  }

  public update(dt: number): void {
    const state = this.store.getState();
    const migraine = state.settings.migraineMode;
    if (!state.paused) {
      this.elapsed += dt;
    }

    this.cameraRig.update(dt);
    this.atmosphere.update(this.elapsed, migraine);

    if (this.activeKind === 'music') {
      this.musicScene.update(dt, this.elapsed, state.paused, migraine);
    } else if (this.activeKind === 'cosmology') {
      this.cosmologyScene.update(dt, state.paused, migraine);
    } else if (this.activeKind === 'world_map') {
      this.worldMapScene.update(this.elapsed, migraine);
    } else if (this.activeKind === 'settlement') {
      this.settlementScene.update(dt, this.elapsed, state.paused, migraine, this.settlementDarkened);
    } else if (this.activeKind === 'artifact' && this.artifactHandle) {
      this.artifactHandle.update(this.elapsed, migraine);
    }
  }
}
