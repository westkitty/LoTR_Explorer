import { EPOCH_MAP, EPOCHS } from '../data/chronology';
import { ENTITIES, ENTITY_MAP } from '../data/entities';
import { ARTIFACT_MAP } from '../data/artifacts';
import {
  ChronologyEntry,
  EntityEpochState,
  EpochId,
  HistoricalEntity,
  InteractionMode,
  ScaleLevel,
} from '../data/types';

export type QualityTier = 'low' | 'medium' | 'high';
export type TextScale = 'normal' | 'large';
export type PalimpsestMode = 'dissolve' | 'toggle' | 'ghost';

export interface UserSettings {
  quality: QualityTier;
  migraineMode: boolean;
  reducedMotion: boolean;
  textScale: TextScale;
  masterVolume: number;
  musicVolume: number;
  ambientVolume: number;
  uiVolume: number;
  muted: boolean;
  showUncertaintyBadges: boolean;
  showDiagnostics: boolean;
}

export interface JournalRecord {
  visitedEpochs: EpochId[];
  visitedEntities: string[];
  inspectedArtifacts: string[];
  completedComparisons: string[];
  completedDiscoveries: string[];
  traversedLineages: string[];
  notes: string[];
}

export interface ViewpointAnchor {
  epochId: EpochId;
  scale: ScaleLevel;
  entityId: string | null;
  artifactId: string | null;
}

export interface PalimpsestState {
  enabled: boolean;
  compareEpochId: EpochId | null;
  blend: number; // 0 = current epoch, 1 = compareEpochId
  mode: PalimpsestMode;
}

export interface AtlasLayersState {
  rivers: boolean;
  roads: boolean;
  realms: boolean;
  anchors: boolean;
}

export interface WorldState {
  epochId: EpochId;
  scale: ScaleLevel;
  mode: InteractionMode;
  selectedEntityId: string | null;
  activeSettlementEntityId: string | null;
  selectedArtifactId: string | null;
  palimpsest: PalimpsestState;
  atlasLayers: AtlasLayersState;
  activeRevelationId: string | null;
  paused: boolean;
  musicSkipped: boolean;
  activeJourneyId: string | null;
  activeJourneyStep: number;
  experimentLabel: string | null;
  sightlineProbeActive: boolean;
  viewpointHistory: ViewpointAnchor[];
  settings: UserSettings;
  journal: JournalRecord;
}

export type WorldStateListener = (state: WorldState, changedKeys: string[]) => void;

const SETTINGS_STORAGE_KEY = 'arda_observatory_settings_v1';
const JOURNAL_STORAGE_KEY = 'arda_observatory_journal_v1';

function detectSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function defaultSettings(): UserSettings {
  const reduced = detectSystemReducedMotion();
  return {
    quality: 'medium',
    migraineMode: false,
    reducedMotion: reduced,
    textScale: 'normal',
    masterVolume: 0.65,
    musicVolume: 0.55,
    ambientVolume: 0.5,
    uiVolume: 0.4,
    muted: false,
    showUncertaintyBadges: true,
    showDiagnostics: false,
  };
}

function defaultJournal(): JournalRecord {
  return {
    visitedEpochs: ['ainulindale'],
    visitedEntities: [],
    inspectedArtifacts: [],
    completedComparisons: [],
    completedDiscoveries: [],
    traversedLineages: [],
    notes: [],
  };
}

function safeLoadJson<T>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function safeSaveJson(key: string, value: unknown): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Persistence failure must never prevent exploration.
  }
}

export class WorldStateStore {
  private state: WorldState;
  private listeners = new Set<WorldStateListener>();

  constructor(initialEpoch: EpochId = 'ainulindale') {
    const settings = safeLoadJson<UserSettings>(SETTINGS_STORAGE_KEY, defaultSettings());
    const journal = safeLoadJson<JournalRecord>(JOURNAL_STORAGE_KEY, defaultJournal());
    if (!journal.visitedEpochs.includes(initialEpoch)) {
      journal.visitedEpochs = [...journal.visitedEpochs, initialEpoch];
    }

    this.state = {
      epochId: initialEpoch,
      scale: initialEpoch === 'ainulindale' ? 'cosmological' : 'continental',
      mode: 'observe',
      selectedEntityId: null,
      activeSettlementEntityId: null,
      selectedArtifactId: null,
      palimpsest: {
        enabled: false,
        compareEpochId: null,
        blend: 0,
        mode: 'dissolve',
      },
      atlasLayers: {
        rivers: true,
        roads: true,
        realms: true,
        anchors: true,
      },
      activeRevelationId: null,
      paused: false,
      musicSkipped: initialEpoch !== 'ainulindale',
      activeJourneyId: null,
      activeJourneyStep: 0,
      experimentLabel: null,
      sightlineProbeActive: false,
      viewpointHistory: [],
      settings,
      journal,
    };
  }

  public getState(): Readonly<WorldState> {
    return this.state;
  }

  public getCurrentEpoch(): ChronologyEntry {
    return EPOCH_MAP[this.state.epochId] ?? EPOCHS[0];
  }

  public subscribe(listener: WorldStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(changedKeys: string[]): void {
    for (const listener of this.listeners) {
      listener(this.state, changedKeys);
    }
  }

  private pushHistory(): ViewpointAnchor[] {
    const current: ViewpointAnchor = {
      epochId: this.state.epochId,
      scale: this.state.scale,
      entityId: this.state.activeSettlementEntityId ?? this.state.selectedEntityId,
      artifactId: this.state.selectedArtifactId,
    };
    const next = [...this.state.viewpointHistory, current];
    return next.length > 20 ? next.slice(next.length - 20) : next;
  }

  public setEpoch(epochId: EpochId, options?: { preserveLocation?: boolean; skipHistory?: boolean }): void {
    if (!EPOCH_MAP[epochId]) return;
    const prevEpoch = this.state.epochId;
    const history = options?.skipHistory ? this.state.viewpointHistory : this.pushHistory();

    let nextScale = this.state.scale;
    if (epochId === 'ainulindale') {
      nextScale = 'cosmological';
    } else if (prevEpoch === 'ainulindale' && nextScale === 'cosmological') {
      nextScale = 'continental';
    }

    let nextSettlement = options?.preserveLocation === false ? null : this.state.activeSettlementEntityId;
    if (nextSettlement) {
      const entity = ENTITY_MAP[nextSettlement];
      if (!entity || !entity.hasSettlementScene) {
        nextSettlement = null;
      }
    }

    if (!this.state.journal.visitedEpochs.includes(epochId)) {
      this.state.journal.visitedEpochs = [...this.state.journal.visitedEpochs, epochId];
      safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
    }

    this.state = {
      ...this.state,
      epochId,
      scale: nextScale,
      activeSettlementEntityId: nextSettlement,
      musicSkipped: epochId !== 'ainulindale' ? true : this.state.musicSkipped,
      sightlineProbeActive: false,
      viewpointHistory: history,
    };
    this.emit(['epochId', 'scale', 'activeSettlementEntityId', 'journal']);
  }

  public enterObservatoryFromMusic(): void {
    this.state = {
      ...this.state,
      musicSkipped: true,
      epochId: 'trees_bloom',
      scale: 'continental',
      mode: 'explore',
    };
    if (!this.state.journal.visitedEpochs.includes('trees_bloom')) {
      this.state.journal.visitedEpochs = [...this.state.journal.visitedEpochs, 'trees_bloom'];
      safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
    }
    this.emit(['epochId', 'scale', 'mode', 'musicSkipped', 'journal']);
  }

  public setScale(scale: ScaleLevel, entityId?: string | null): void {
    const history = this.pushHistory();
    let activeSettlement = this.state.activeSettlementEntityId;
    let selectedEntity = entityId !== undefined ? entityId : this.state.selectedEntityId;
    let selectedArtifact = this.state.selectedArtifactId;

    if (scale === 'cosmological' || scale === 'continental' || scale === 'regional') {
      activeSettlement = null;
      selectedArtifact = null;
      if (entityId === undefined) selectedEntity = null;
    } else if (scale === 'settlement' || scale === 'personal') {
      const targetId = selectedEntity ?? activeSettlement;
      if (targetId && ENTITY_MAP[targetId]?.hasSettlementScene) {
        activeSettlement = targetId;
        selectedEntity = targetId;
      }
      selectedArtifact = null;
    } else if (scale === 'artifact') {
      if (!selectedArtifact) {
        selectedArtifact = 'white_tree';
      }
    }

    this.state = {
      ...this.state,
      scale,
      selectedEntityId: selectedEntity,
      activeSettlementEntityId: activeSettlement,
      selectedArtifactId: selectedArtifact,
      viewpointHistory: history,
    };
    this.emit(['scale', 'selectedEntityId', 'activeSettlementEntityId', 'selectedArtifactId']);
  }

  public selectEntity(entityId: string | null): void {
    if (entityId && !ENTITY_MAP[entityId]) return;
    const changed = ['selectedEntityId'];
    if (entityId && !this.state.journal.visitedEntities.includes(entityId)) {
      this.state.journal.visitedEntities = [...this.state.journal.visitedEntities, entityId];
      safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
      changed.push('journal');
    }
    this.state = {
      ...this.state,
      selectedEntityId: entityId,
    };
    this.emit(changed);
  }

  public enterSettlement(entityId: string, scale: 'settlement' | 'personal' = 'settlement'): void {
    const entity = ENTITY_MAP[entityId];
    if (!entity || !entity.hasSettlementScene) return;
    const history = this.pushHistory();

    // Auto-suggest palimpsest pair if available
    const pair = entity.palimpsestPairs?.[0];
    const compareEpoch = pair
      ? pair[0] === this.state.epochId
        ? pair[1]
        : pair[0]
      : this.state.palimpsest.compareEpochId;

    if (!this.state.journal.visitedEntities.includes(entityId)) {
      this.state.journal.visitedEntities = [...this.state.journal.visitedEntities, entityId];
      safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
    }

    this.state = {
      ...this.state,
      scale,
      mode: 'explore',
      selectedEntityId: entityId,
      activeSettlementEntityId: entityId,
      selectedArtifactId: null,
      sightlineProbeActive: false,
      palimpsest: {
        ...this.state.palimpsest,
        compareEpochId: compareEpoch ?? null,
      },
      viewpointHistory: history,
    };
    this.emit(['scale', 'mode', 'selectedEntityId', 'activeSettlementEntityId', 'palimpsest', 'journal']);
  }

  public inspectArtifact(artifactId: string): void {
    if (!ARTIFACT_MAP[artifactId]) return;
    const history = this.pushHistory();
    if (!this.state.journal.inspectedArtifacts.includes(artifactId)) {
      this.state.journal.inspectedArtifacts = [...this.state.journal.inspectedArtifacts, artifactId];
      safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
    }
    this.state = {
      ...this.state,
      scale: 'artifact',
      mode: 'investigate',
      selectedArtifactId: artifactId,
      viewpointHistory: history,
    };
    this.emit(['scale', 'mode', 'selectedArtifactId', 'journal']);
  }

  public setMode(mode: InteractionMode): void {
    this.state = {
      ...this.state,
      mode,
      experimentLabel: mode === 'experiment' ? 'Hypothetical Non-Canonical View (Does Not Alter Canon)' : null,
    };
    this.emit(['mode', 'experimentLabel']);
  }

  public setPalimpsest(partial: Partial<PalimpsestState>): void {
    const next: PalimpsestState = {
      ...this.state.palimpsest,
      ...partial,
      blend: Math.max(0, Math.min(1, partial.blend ?? this.state.palimpsest.blend)),
    };
    const changed = ['palimpsest'];
    if (next.enabled && next.compareEpochId) {
      const compKey = `${this.state.epochId}->${next.compareEpochId}`;
      if (!this.state.journal.completedComparisons.includes(compKey)) {
        this.state.journal.completedComparisons = [...this.state.journal.completedComparisons, compKey];
        safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
        changed.push('journal');
      }
    }
    this.state = {
      ...this.state,
      palimpsest: next,
      mode: next.enabled ? 'compare' : this.state.mode === 'compare' ? 'explore' : this.state.mode,
    };
    this.emit(changed);
  }

  public togglePause(): void {
    this.state = { ...this.state, paused: !this.state.paused };
    this.emit(['paused']);
  }

  public toggleAtlasLayer(layer: keyof AtlasLayersState): void {
    this.state = {
      ...this.state,
      atlasLayers: {
        ...this.state.atlasLayers,
        [layer]: !this.state.atlasLayers[layer],
      },
    };
    this.emit(['atlasLayers']);
  }

  public triggerRevelation(revelationId: string): void {
    this.state = { ...this.state, activeRevelationId: revelationId };
    this.emit(['activeRevelationId']);
  }

  public clearRevelation(): void {
    this.state = { ...this.state, activeRevelationId: null };
    this.emit(['activeRevelationId']);
  }

  public toggleSightlineProbe(): void {
    this.state = { ...this.state, sightlineProbeActive: !this.state.sightlineProbeActive };
    this.emit(['sightlineProbeActive']);
  }

  public popViewpoint(): boolean {
    if (this.state.viewpointHistory.length === 0) return false;
    const prev = this.state.viewpointHistory[this.state.viewpointHistory.length - 1];
    const remaining = this.state.viewpointHistory.slice(0, -1);
    this.state = {
      ...this.state,
      epochId: prev.epochId,
      scale: prev.scale,
      selectedEntityId: prev.entityId,
      activeSettlementEntityId:
        prev.scale === 'settlement' || prev.scale === 'personal' ? prev.entityId : null,
      selectedArtifactId: prev.artifactId,
      viewpointHistory: remaining,
    };
    this.emit(['epochId', 'scale', 'selectedEntityId', 'activeSettlementEntityId', 'selectedArtifactId']);
    return true;
  }

  public startGuidedJourney(journeyId: string): void {
    this.state = {
      ...this.state,
      activeJourneyId: journeyId,
      activeJourneyStep: 0,
      mode: 'guided_journey',
    };
    this.emit(['activeJourneyId', 'activeJourneyStep', 'mode']);
  }

  public setGuidedJourneyStep(step: number): void {
    this.state = {
      ...this.state,
      activeJourneyStep: Math.max(0, step),
    };
    this.emit(['activeJourneyStep']);
  }

  public exitGuidedJourney(): void {
    this.state = {
      ...this.state,
      activeJourneyId: null,
      activeJourneyStep: 0,
      mode: 'explore',
    };
    this.emit(['activeJourneyId', 'mode']);
  }

  public recordDiscovery(discoveryId: string): void {
    if (this.state.journal.completedDiscoveries.includes(discoveryId)) return;
    this.state.journal.completedDiscoveries = [...this.state.journal.completedDiscoveries, discoveryId];
    safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
    this.emit(['journal']);
  }

  public recordLineageTraversal(artifactId: string): void {
    if (this.state.journal.traversedLineages.includes(artifactId)) return;
    this.state.journal.traversedLineages = [...this.state.journal.traversedLineages, artifactId];
    safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
    this.emit(['journal']);
  }

  public resetJournal(): void {
    this.state = {
      ...this.state,
      journal: {
        ...defaultJournal(),
        visitedEpochs: [this.state.epochId],
      },
    };
    safeSaveJson(JOURNAL_STORAGE_KEY, this.state.journal);
    this.emit(['journal']);
  }

  public exportJournalJson(): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        currentEpoch: this.state.epochId,
        journal: this.state.journal,
      },
      null,
      2
    );
  }

  public updateSettings(partial: Partial<UserSettings>): void {
    const next: UserSettings = { ...this.state.settings, ...partial };
    if (partial.migraineMode === true) {
      next.reducedMotion = true;
    }
    this.state = { ...this.state, settings: next };
    safeSaveJson(SETTINGS_STORAGE_KEY, next);
    this.emit(['settings']);
  }

  // === AUTHORITATIVE QUERIES ===
  public getEntityStateInEpoch(entity: HistoricalEntity, epochId: EpochId = this.state.epochId): EntityEpochState {
    if (entity.states[epochId]) {
      return entity.states[epochId]!;
    }
    if (!entity.existenceEpochs.includes(epochId)) {
      const firstIdx = EPOCHS.findIndex((e) => entity.existenceEpochs.includes(e.epochId));
      const curIdx = EPOCHS.findIndex((e) => e.epochId === epochId);
      if (firstIdx !== -1 && curIdx < firstIdx) {
        return {
          presence: 'unbuilt',
          inhabitantPolicy: 'none',
          label: 'Not Yet Arisen',
          description: `${entity.name} has not yet been established in this historical period.`,
        };
      }
      return entity.defaultState;
    }
    return entity.defaultState;
  }

  public getActiveEntitiesForEpoch(epochId: EpochId = this.state.epochId): HistoricalEntity[] {
    return ENTITIES.filter((entity) => {
      const st = this.getEntityStateInEpoch(entity, epochId);
      return st.presence === 'active' || st.presence === 'transformed' || st.presence === 'ruined';
    });
  }

  public getLostEntitiesForEpoch(epochId: EpochId = this.state.epochId): HistoricalEntity[] {
    return ENTITIES.filter((entity) => {
      const st = this.getEntityStateInEpoch(entity, epochId);
      return st.presence === 'submerged' || st.presence === 'hidden' || st.presence === 'ruined';
    });
  }
}
