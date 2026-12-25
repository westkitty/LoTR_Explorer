export type ConfidenceLevel =
  | 'canonical'
  | 'supplementary'
  | 'variant_account'
  | 'artistic_reconstruction'
  | 'uncertain'
  | 'unknown';

export type ChapterId =
  | 'ch0_music'
  | 'ch1_shaping'
  | 'ch2_trees'
  | 'ch3_beleriand'
  | 'ch4_numenor'
  | 'ch5_third_age'
  | 'ch6_fourth_age';

export type EpochId =
  | 'ainulindale'
  | 'lamps_lit'
  | 'lamps_fallen'
  | 'trees_bloom'
  | 'trees_darkened'
  | 'beleriand_high'
  | 'beleriand_ruin'
  | 'beleriand_sunken'
  | 'numenor_zenith'
  | 'numenor_shadow'
  | 'numenor_downfall'
  | 'third_age_peace'
  | 'war_of_the_ring'
  | 'fourth_age_havens';

export type ScaleLevel =
  | 'cosmological'
  | 'continental'
  | 'regional'
  | 'settlement'
  | 'personal'
  | 'artifact';

export type InteractionMode =
  | 'explore'
  | 'observe'
  | 'investigate'
  | 'compare'
  | 'trace'
  | 'archive'
  | 'guided_journey'
  | 'experiment';

export type ArchitecturalFamily =
  | 'primordial'
  | 'valinorean'
  | 'hidden_elven'
  | 'woodland_elven'
  | 'dwarven_monumental'
  | 'numenorean'
  | 'gondorian'
  | 'arnorian'
  | 'rohirric'
  | 'hobbit'
  | 'corrupted_industrial'
  | 'coastal_haven';

export type EntityType =
  | 'realm'
  | 'settlement'
  | 'landmark'
  | 'fortress'
  | 'haven'
  | 'forest'
  | 'artifact'
  | 'region_unknown';

export type EntityPresenceState =
  | 'active'
  | 'ruined'
  | 'submerged'
  | 'hidden'
  | 'transformed'
  | 'unbuilt';

export type InhabitantPolicy = 'inhabited' | 'sparse' | 'abandoned' | 'none';

export interface SourceRef {
  id: string;
  work: string;
  section: string;
  note?: string;
}

export interface ChronologyEntry {
  epochId: EpochId;
  chapterId: ChapterId;
  order: number;
  title: string;
  subtitle: string;
  chronologicalSystem: string;
  dateLabel: string;
  precision: 'mythological_timeless' | 'valian_reckoning' | 'solar_approximate' | 'solar_documented';
  summary: string;
  theme: string;
  catastrophe?: string;
  atmospherePreset:
    | 'void_harmony'
    | 'primordial_lamps'
    | 'primordial_dark'
    | 'trees_mingling'
    | 'trees_darkened'
    | 'first_age_high'
    | 'first_age_ash'
    | 'first_age_sunken'
    | 'numenor_golden'
    | 'numenor_shadow'
    | 'numenor_storm'
    | 'third_age_autumn'
    | 'war_shadow'
    | 'fourth_age_clear';
  sourceRefs: string[];
  confidence: ConfidenceLevel;
  uncertaintyNote?: string;
  cosmologyMode: 'timeless' | 'flat_arda' | 'round_arda';
  beleriandPresent: boolean;
  numenorPresent: boolean;
}

export interface EntityEpochState {
  presence: EntityPresenceState;
  inhabitantPolicy: InhabitantPolicy;
  label: string;
  description: string;
  architecturalOverride?: ArchitecturalFamily;
  corrupted?: boolean;
  darkened?: boolean;
}

export interface HistoricalEntity {
  id: string;
  name: string;
  altNames?: string[];
  type: EntityType;
  architecturalFamily: ArchitecturalFamily;
  /** Normalized map coordinates: x in [-100, 100] (west-east), z in [-70, 70] (north-south) */
  coords: { x: number; z: number; elevation?: number };
  region: 'valinor' | 'beleriand' | 'numenor' | 'eriador' | 'rhovanion' | 'gondor_mordor' | 'unknown_east_south';
  existenceEpochs: EpochId[];
  states: Partial<Record<EpochId, EntityEpochState>>;
  defaultState: EntityEpochState;
  palimpsestPairs?: [EpochId, EpochId][];
  relatedEntities: string[];
  relatedArtifacts: string[];
  sourceRefs: string[];
  confidence: ConfidenceLevel;
  uncertaintyNote: string;
  hasSettlementScene: boolean;
  settlementKey?: string;
  personalScaleNote?: string;
}

export interface HistoricalTransition {
  id: string;
  title: string;
  fromEpoch: EpochId;
  toEpoch: EpochId;
  dateLabel: string;
  affectedEntities: string[];
  geographicalChange: string;
  environmentalChange: string;
  canonicalConsequences: string[];
  reconstructionNote: string;
  sourceRefs: string[];
  confidence: ConfidenceLevel;
}

export interface ArtifactHotspot {
  id: string;
  label: string;
  position: [number, number, number];
  detail: string;
  sourceRef: string;
}

export interface LineageNode {
  id: string;
  name: string;
  relationKind: 'origin' | 'symbolic_derivation' | 'botanical_descent' | 'forging' | 'corruption' | 'inheritance' | 'destruction';
  relationLabel: string;
  epochId: EpochId;
  entityId: string;
  description: string;
  sourceRef: string;
  confidence: ConfidenceLevel;
}

export interface ArtifactSpec {
  id: string;
  name: string;
  subtitle: string;
  category: 'tree_lineage' | 'ring_network' | 'blade' | 'jewel' | 'seeing_stone';
  summary: string;
  ownershipHistory: { bearer: string; period: string; note: string }[];
  hotspots: ArtifactHotspot[];
  lineage: LineageNode[];
  associatedEntities: string[];
  sourceRefs: string[];
  confidence: ConfidenceLevel;
  uncertaintyNote: string;
}

export interface SignatureExperience {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  theme: string;
  epochId: EpochId;
  compareEpochId?: EpochId;
  scale: ScaleLevel;
  targetEntityId?: string;
  targetArtifactId?: string;
  interactionInstruction: string;
  meaningOutcome: string;
  sourceRefs: string[];
}

export interface GuidedJourney {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  stops: {
    title: string;
    epochId: EpochId;
    compareEpochId?: EpochId;
    scale: ScaleLevel;
    entityId?: string;
    artifactId?: string;
    narrative: string;
  }[];
}

export interface WitnessSpan {
  id: string;
  name: string;
  title: string;
  lifespanNote: string;
  epochsWitnessed: EpochId[];
  keyLocations: string[];
  documentedAssociations: string[];
  sourceRefs: string[];
}
