import * as THREE from 'three';
import { getBarkTexture, getGroundTexture } from './ProceduralTextures';

export interface TwoTreesHandle {
  group: THREE.Group;
  telperionLight: THREE.PointLight;
  laurelinLight: THREE.PointLight;
  update: (elapsed: number, darkened: boolean, migraineMode: boolean) => void;
}

function buildBranchingTree(opts: {
  trunkColor: string;
  leafColor: string;
  emissiveColor: string;
  height: number;
  spread: number;
  asymmetry: number;
  seed: number;
}): { root: THREE.Group; foliageMat: THREE.MeshStandardMaterial } {
  const root = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: opts.trunkColor,
    map: getBarkTexture(),
    roughness: 0.65,
    metalness: 0.1,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: opts.leafColor,
    emissive: opts.emissiveColor,
    emissiveIntensity: 0.9,
    roughness: 0.45,
    metalness: 0.15,
  });

  // Main trunk
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.72, opts.height, 10);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = opts.height * 0.5;
  trunk.castShadow = true;
  root.add(trunk);

  // Distinct primary boughs
  const boughGeo = new THREE.CylinderGeometry(0.12, 0.28, opts.height * 0.55, 7);
  const canopyGeo = new THREE.DodecahedronGeometry(opts.spread * 0.34, 1);

  const boughCount = 6;
  for (let i = 0; i < boughCount; i++) {
    const angle = (i / boughCount) * Math.PI * 2 + opts.seed;
    const tilt = 0.45 + ((i % 2) * 0.22 + opts.asymmetry);
    const bough = new THREE.Mesh(boughGeo, trunkMat);
    bough.position.set(
      Math.cos(angle) * opts.spread * 0.28,
      opts.height * (0.68 + (i % 3) * 0.08),
      Math.sin(angle) * opts.spread * 0.28
    );
    bough.rotation.z = -Math.cos(angle) * tilt;
    bough.rotation.x = Math.sin(angle) * tilt;
    bough.castShadow = true;
    root.add(bough);

    const canopy = new THREE.Mesh(canopyGeo, foliageMat);
    canopy.position.set(
      Math.cos(angle) * opts.spread * 0.56,
      opts.height * (0.86 + (i % 2) * 0.14),
      Math.sin(angle) * opts.spread * 0.56
    );
    canopy.scale.set(1.15, 0.72 + (i % 2) * 0.25, 1.05);
    root.add(canopy);
  }

  // Crown cluster
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(opts.spread * 0.45, 1), foliageMat);
  crown.position.y = opts.height * 1.06;
  crown.scale.set(1.1, 0.78, 1.1);
  root.add(crown);

  return { root, foliageMat };
}

export function createTwoTrees(darkened = false): TwoTreesHandle {
  const group = new THREE.Group();

  // Ezellohar green mound
  const moundGeo = new THREE.SphereGeometry(14, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42);
  const moundMat = new THREE.MeshStandardMaterial({
    color: darkened ? '#1b211d' : '#2e5735',
    map: getGroundTexture(),
    roughness: 0.9,
  });
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.position.y = -4.2;
  mound.receiveShadow = true;
  group.add(mound);

  // Telperion: taller, slender, silver-white
  const telperion = buildBranchingTree({
    trunkColor: darkened ? '#2a2d33' : '#cbd5e1',
    leafColor: darkened ? '#1e242b' : '#e2e8f0',
    emissiveColor: '#b8d8f8',
    height: 11.2,
    spread: 4.8,
    asymmetry: 0.05,
    seed: 0.4,
  });
  telperion.root.position.set(-5.2, 4.1, -1.0);
  group.add(telperion.root);

  // Laurelin: slightly broader, warm gold
  const laurelin = buildBranchingTree({
    trunkColor: darkened ? '#2a2520' : '#85582b',
    leafColor: darkened ? '#231f1a' : '#f5c451',
    emissiveColor: '#fbbf24',
    height: 9.8,
    spread: 5.5,
    asymmetry: 0.14,
    seed: 1.7,
  });
  laurelin.root.position.set(5.2, 4.1, 1.0);
  group.add(laurelin.root);

  const telperionLight = new THREE.PointLight('#cfe7ff', darkened ? 0 : 120, 65, 1.6);
  telperionLight.position.set(-5.2, 13.5, -1.0);
  group.add(telperionLight);

  const laurelinLight = new THREE.PointLight('#ffd269', darkened ? 0 : 120, 65, 1.6);
  laurelinLight.position.set(5.2, 12.2, 1.0);
  group.add(laurelinLight);

  const update = (elapsed: number, isDarkened: boolean, migraineMode: boolean) => {
    if (isDarkened) {
      telperion.foliageMat.emissiveIntensity = 0.02;
      laurelin.foliageMat.emissiveIntensity = 0.02;
      telperionLight.intensity = 0;
      laurelinLight.intensity = 0;
      moundMat.color.set('#1b211d');
      return;
    }

    moundMat.color.set('#2e5735');
    // Twelve-hour Mingling of the Lights cycle (compressed smoothly, frozen in Migraine Mode)
    const phase = migraineMode ? 0.5 : (Math.sin(elapsed * 0.35) + 1) * 0.5;
    const silverBoost = 0.55 + (1 - phase) * 0.85;
    const goldBoost = 0.55 + phase * 0.85;

    telperion.foliageMat.emissiveIntensity = silverBoost * 0.9;
    laurelin.foliageMat.emissiveIntensity = goldBoost * 0.9;
    telperionLight.intensity = silverBoost * 110;
    laurelinLight.intensity = goldBoost * 110;
  };

  update(0, darkened, false);

  return { group, telperionLight, laurelinLight, update };
}
