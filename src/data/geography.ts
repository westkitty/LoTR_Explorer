import { ConfidenceLevel, EpochId, ScaleLevel } from './types';

export type Point2D = [number, number]; // [x, z] in project-local coordinates

export interface MountainRangeSpec {
  id: string;
  name: string;
  region: 'aman' | 'beleriand' | 'middle_earth';
  points: Point2D[];
  ridgeWidth: number;
  peakHeight: number;
  activeEpochs: EpochId[];
  sourceRef: string;
}

export interface RiverSpec {
  id: string;
  name: string;
  region: 'beleriand' | 'middle_earth';
  points: Point2D[];
  width: number;
  activeEpochs: EpochId[];
  sourceRef: string;
}

export interface RoadSpec {
  id: string;
  name: string;
  kind: 'road' | 'sea_lane' | 'ruined_road';
  points: Point2D[];
  activeEpochs: EpochId[];
  description: string;
  sourceRef: string;
}

export interface SurvivingAnchorSpec {
  id: string;
  name: string;
  firstAgeName: string;
  coords: Point2D;
  elevation: number;
  firstAgeEpochs: EpochId[];
  laterEpochs: EpochId[];
  description: string;
  sourceRef: string;
}

export interface CartographicRevelation {
  id: string;
  title: string;
  anomalyLabel: string;
  presentEpochId: EpochId;
  earlierEpochId: EpochId;
  entityId: string;
  scale: ScaleLevel;
  anomalyDetail: string;
  revealedTruth: string;
  sourceRef: string;
  confidence: ConfidenceLevel;
}

const ALL_MIDDLE_EARTH_POST_LAMPS: EpochId[] = [
  'trees_bloom',
  'trees_darkened',
  'beleriand_high',
  'beleriand_ruin',
  'beleriand_sunken',
  'numenor_zenith',
  'numenor_shadow',
  'numenor_downfall',
  'third_age_peace',
  'war_of_the_ring',
  'fourth_age_havens',
];

const BELERIAND_EPOCHS: EpochId[] = ['trees_bloom', 'trees_darkened', 'beleriand_high', 'beleriand_ruin'];
const POST_WRATH_EPOCHS: EpochId[] = [
  'beleriand_sunken',
  'numenor_zenith',
  'numenor_shadow',
  'numenor_downfall',
  'third_age_peace',
  'war_of_the_ring',
  'fourth_age_havens',
];

export const MOUNTAIN_RANGES: MountainRangeSpec[] = [
  {
    id: 'pelori',
    name: 'The Pelóri',
    region: 'aman',
    points: [
      [-74, -48],
      [-72, -22],
      [-73, -2],
      [-72, 22],
      [-75, 48],
    ],
    ridgeWidth: 4.5,
    peakHeight: 11.5,
    activeEpochs: ['trees_bloom', 'trees_darkened', 'beleriand_high', 'numenor_zenith', 'numenor_shadow'],
    sourceRef: 'silm_ch1_trees',
  },
  {
    id: 'ered_luin',
    name: 'Ered Luin (Blue Mountains)',
    region: 'middle_earth',
    points: [
      [-4, -44],
      [-2, -24],
      [-1, -12],
      [-2, 2],
      [-3, 14],
    ],
    ridgeWidth: 3.2,
    peakHeight: 7.5,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'silm_ch14_beleriand',
  },
  {
    id: 'hithaeglir',
    name: 'Hithaeglir (Misty Mountains)',
    region: 'middle_earth',
    points: [
      [33, -40],
      [31, -24],
      [29, -12],
      [28, -4],
      [27, 8],
    ],
    ridgeWidth: 3.8,
    peakHeight: 10.5,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'lotr_fellowship',
  },
  {
    id: 'ered_mithrin',
    name: 'Ered Mithrin (Grey Mountains)',
    region: 'middle_earth',
    points: [
      [33, -36],
      [44, -35],
      [56, -34],
    ],
    ridgeWidth: 3.0,
    peakHeight: 7.8,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'hobbit_erebor',
  },
  {
    id: 'ered_nimrais',
    name: 'Ered Nimrais (White Mountains)',
    region: 'middle_earth',
    points: [
      [18, 22],
      [28, 20],
      [36, 19],
      [44, 22],
    ],
    ridgeWidth: 3.4,
    peakHeight: 8.8,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'lotr_return',
  },
  {
    id: 'mordor_walls',
    name: 'Ered Lithui & Ephel Dúath (Mountains of Mordor)',
    region: 'middle_earth',
    points: [
      [50, 14],
      [68, 14],
      [69, 34],
      [50, 34],
      [50, 14],
    ],
    ridgeWidth: 3.0,
    peakHeight: 8.2,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'lotr_two_towers',
  },
  // Beleriand ranges (coordinates relative to WorldMapScene main frame)
  {
    id: 'ered_wethrin',
    name: 'Ered Wethrin (Mountains of Shadow)',
    region: 'beleriand',
    points: [
      [-42, -32],
      [-34, -30],
      [-28, -36],
      [-26, -42],
    ],
    ridgeWidth: 2.8,
    peakHeight: 7.2,
    activeEpochs: BELERIAND_EPOCHS,
    sourceRef: 'silm_ch14_beleriand',
  },
  {
    id: 'echoriath',
    name: 'Echoriath (Encircling Mountains)',
    region: 'beleriand',
    points: [
      [-24, -32],
      [-20, -34],
      [-16, -30],
      [-20, -26],
      [-24, -32],
    ],
    ridgeWidth: 2.0,
    peakHeight: 7.5,
    activeEpochs: BELERIAND_EPOCHS,
    sourceRef: 'silm_ch15_gondolin',
  },
  {
    id: 'ered_gorgoroth',
    name: 'Ered Gorgoroth (Mountains of Terror)',
    region: 'beleriand',
    points: [
      [-23, -24],
      [-17, -23],
      [-12, -24],
    ],
    ridgeWidth: 2.2,
    peakHeight: 6.4,
    activeEpochs: BELERIAND_EPOCHS,
    sourceRef: 'silm_ch14_beleriand',
  },
];

export const RIVER_SYSTEMS: RiverSpec[] = [
  // First Age Beleriand
  {
    id: 'sirion',
    name: 'River Sirion',
    region: 'beleriand',
    points: [
      [-27, -38],
      [-25, -26],
      [-23, -16],
      [-24, -6],
      [-24, 2],
    ],
    width: 0.75,
    activeEpochs: BELERIAND_EPOCHS,
    sourceRef: 'silm_ch14_beleriand',
  },
  {
    id: 'narog',
    name: 'River Narog',
    region: 'beleriand',
    points: [
      [-35, -28],
      [-33, -18],
      [-30, -12],
      [-26, -3],
    ],
    width: 0.55,
    activeEpochs: BELERIAND_EPOCHS,
    sourceRef: 'silm_ch14_beleriand',
  },
  {
    id: 'teiglin',
    name: 'River Teiglin',
    region: 'beleriand',
    points: [
      [-32, -24],
      [-27, -21],
      [-23, -18],
    ],
    width: 0.45,
    activeEpochs: BELERIAND_EPOCHS,
    sourceRef: 'silm_ch14_beleriand',
  },
  {
    id: 'gelion',
    name: 'River Gelion (Ossiriand)',
    region: 'beleriand',
    points: [
      [-8, -30],
      [-7, -20],
      [-7, -10],
      [-11, 2],
    ],
    width: 0.65,
    activeEpochs: BELERIAND_EPOCHS,
    sourceRef: 'silm_ch14_beleriand',
  },
  // Second–Fourth Age Middle-earth
  {
    id: 'anduin',
    name: 'Anduin the Great',
    region: 'middle_earth',
    points: [
      [38, -32],
      [37, -18],
      [36, -4],
      [40, 8],
      [46, 20],
      [44, 28],
      [40, 36],
    ],
    width: 0.9,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'lotr_fellowship',
  },
  {
    id: 'baranduin',
    name: 'Baranduin (Brandywine)',
    region: 'middle_earth',
    points: [
      [12, -22],
      [9, -15],
      [8, -9],
      [5, 4],
    ],
    width: 0.55,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'lotr_fellowship',
  },
  {
    id: 'gwathlo',
    name: 'Gwathló (Greyflood)',
    region: 'middle_earth',
    points: [
      [25, -12],
      [19, -2],
      [14, 10],
    ],
    width: 0.6,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'ut_numenor',
  },
  {
    id: 'celduin',
    name: 'Celduin (River Running)',
    region: 'middle_earth',
    points: [
      [56, -24],
      [58, -14],
      [62, -2],
    ],
    width: 0.5,
    activeEpochs: ALL_MIDDLE_EARTH_POST_LAMPS,
    sourceRef: 'hobbit_erebor',
  },
];

export const HISTORIC_ROADS: RoadSpec[] = [
  {
    id: 'men_i_naugrim',
    name: 'Men-i-Naugrim (Dwarf-road)',
    kind: 'road',
    points: [
      [-3, -18],
      [-10, -18],
      [-19, -18],
      [-30, -12],
    ],
    activeEpochs: ['beleriand_high', 'beleriand_ruin'],
    description: 'Ancient stone road linking Nogrod and Belegost in Ered Luin across Beleriand.',
    sourceRef: 'silm_ch14_beleriand',
  },
  {
    id: 'numenor_sea_lanes',
    name: 'Númenórean Maritime Lanes',
    kind: 'sea_lane',
    points: [
      [-46, 24],
      [-22, 26],
      [14, 10],
      [40, 36],
    ],
    activeEpochs: ['numenor_zenith', 'numenor_shadow'],
    description: 'Voyages from Rómenna to Tharbad (Gwathló) and Pelargir.',
    sourceRef: 'ut_numenor',
  },
  {
    id: 'greenway_active',
    name: 'The North–South Royal Road (Arnor–Gondor)',
    kind: 'road',
    points: [
      [14, -22],
      [14, -12],
      [19, -2],
      [28, 12],
      [34, 16],
      [44, 22],
    ],
    activeEpochs: ['numenor_downfall'],
    description: 'Paved Númenórean highway linking Annúminas and Fornost in Arnor to Minas Anor in Gondor.',
    sourceRef: 'lotr_fellowship',
  },
  {
    id: 'greenway_ruined',
    name: 'The Greenway (Overgrown North Road)',
    kind: 'ruined_road',
    points: [
      [14, -22],
      [14, -12],
      [19, -2],
      [28, 12],
    ],
    activeEpochs: ['third_age_peace', 'war_of_the_ring'],
    description: 'By the Third Age, the stone road between ruined Arnor and Gondor is grass-grown and forgotten.',
    sourceRef: 'lotr_fellowship',
  },
  {
    id: 'great_east_road',
    name: 'The Great East Road',
    kind: 'road',
    points: [
      [-2, -10],
      [6, -12],
      [14, -12],
      [28, -16],
    ],
    activeEpochs: ['numenor_downfall', 'third_age_peace', 'war_of_the_ring', 'fourth_age_havens'],
    description: 'Ancient highway running from the Grey Havens through the Shire and Bree to Rivendell.',
    sourceRef: 'lotr_fellowship',
  },
];

export const SURVIVING_ANCHORS: SurvivingAnchorSpec[] = [
  {
    id: 'tol_fuin',
    name: 'Tol Fuin',
    firstAgeName: 'Highlands of Dorthonion (Taur-nu-Fuin)',
    coords: [-16, -27],
    elevation: 5.5,
    firstAgeEpochs: BELERIAND_EPOCHS,
    laterEpochs: POST_WRATH_EPOCHS,
    description: 'Pine-clad northern plateau of Dorthonion whose highest summit remained above Belegaer as the Isle of Gloom.',
    sourceRef: 'silm_ch24_wrath',
  },
  {
    id: 'himling',
    name: 'Isle of Himling',
    firstAgeName: 'Hill of Himring (Citadel of Maedhros)',
    coords: [-10, -32],
    elevation: 6.0,
    firstAgeEpochs: BELERIAND_EPOCHS,
    laterEpochs: POST_WRATH_EPOCHS,
    description: 'Maedhros’s eastern hill-fortress; its peak survived the drowning of Beleriand as a barren western isle.',
    sourceRef: 'silm_ch24_wrath',
  },
];

export const CARTOGRAPHIC_REVELATIONS: CartographicRevelation[] = [
  {
    id: 'rev_tol_fuin',
    title: 'Isles That Remember a Continent',
    anomalyLabel: 'Isolated western isles (Tol Fuin & Himling) off Lindon',
    presentEpochId: 'beleriand_sunken',
    earlierEpochId: 'beleriand_high',
    entityId: 'himring',
    scale: 'continental',
    anomalyDetail: 'Why do two rocky peaks stand alone in the northern sea west of the Blue Mountains?',
    revealedTruth:
      'Aligning Tol Fuin and Himling with First Age Dorthonion and Himring proves they are mountain-summits of drowned Beleriand.',
    sourceRef: 'silm_ch24_wrath',
    confidence: 'canonical',
  },
  {
    id: 'rev_greenway',
    title: 'The Grass-Grown Imperial Highway',
    anomalyLabel: 'The Greenway cutting empty Eriador',
    presentEpochId: 'war_of_the_ring',
    earlierEpochId: 'numenor_downfall',
    entityId: 'arnor',
    scale: 'continental',
    anomalyDetail: 'An overgrown track crosses Bree-land leading nowhere—why was it once paved for armies and trade?',
    revealedTruth:
      'In the early Exiled Kingdoms, the North–South Road united Arnor and Gondor across Tharbad; Arnor’s ruin left it a grass-grown memory.',
    sourceRef: 'lotr_fellowship',
    confidence: 'canonical',
  },
  {
    id: 'rev_romenna_firth',
    title: 'The Star-Shaped Harbor of Exile',
    anomalyLabel: 'Númenor’s Firth of Rómenna & Five Peninsulas',
    presentEpochId: 'numenor_downfall',
    earlierEpochId: 'numenor_zenith',
    entityId: 'numenor_armenelos',
    scale: 'settlement',
    anomalyDetail: 'Why did Pelargir and Gondor build stone quays and monumental towers so suddenly after S.A. 3319?',
    revealedTruth:
      'Elendil’s Nine Ships carried the harbor-engineering and stone-craft of Rómenna and Armenelos directly across the Sundering Sea.',
    sourceRef: 'ut_numenor',
    confidence: 'canonical',
  },
  {
    id: 'rev_mindolluin_keel',
    title: 'The Keel of Stone on Mindolluin',
    anomalyLabel: 'Minas Tirith’s seven-tiered rock prow',
    presentEpochId: 'war_of_the_ring',
    earlierEpochId: 'numenor_downfall',
    entityId: 'minas_tirith',
    scale: 'settlement',
    anomalyDetail: 'Why does a colossal ship-keel of living rock divide the seven circles of Minas Tirith?',
    revealedTruth:
      'Carved by Númenórean exiles so each ascending gate faces a different compass point—echoing the sea-prows of lost Andor.',
    sourceRef: 'lotr_return',
    confidence: 'canonical',
  },
];

export function distanceToSegment2D(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(wx, wz);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

export function distanceToPolyline2D(px: number, pz: number, points: Point2D[]): number {
  let minD = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const d = distanceToSegment2D(px, pz, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
    if (d < minD) minD = d;
  }
  return minD;
}
