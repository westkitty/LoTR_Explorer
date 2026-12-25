import * as THREE from 'three';
import { EntityEpochState } from '../data/types';
import { getBarkTexture, getGroundTexture, getStoneTexture } from './ProceduralTextures';

export interface BuiltSettlementArchitecture {
  group: THREE.Group;
  waypoints: THREE.Vector3[];
  sightlineProbeGroup?: THREE.Group;
}

function makeMat(
  color: string,
  roughness = 0.72,
  metalness = 0.08,
  emissive?: string,
  emissiveIntensity = 0,
  map?: THREE.Texture
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    map: map ?? null,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color('#000000'),
    emissiveIntensity,
  });
}

function createStarPromontoryGeometry(outerR: number, innerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.5,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function buildSettlementArchitecture(
  settlementKey: string,
  state: EntityEpochState
): BuiltSettlementArchitecture {
  const group = new THREE.Group();
  const waypoints: THREE.Vector3[] = [];
  const isRuined = state.presence === 'ruined' || state.presence === 'submerged';
  const isCorrupted = Boolean(state.corrupted);
  const isDarkened = Boolean(state.darkened);

  if (settlementKey === 'khazad_dum') {
    // Twenty-first Hall (Seventh Level): octagonal beveled pillars, vaulted arch ribs, Chamber of Mazarbul portal, chasm bridge
    const stoneTex = getStoneTexture();
    const stoneMat = makeMat(isRuined ? '#2c3038' : '#585c66', 0.85, 0.12, undefined, 0, stoneTex);
    const floorMat = makeMat(isRuined ? '#1b1e24' : '#3a3e47', 0.9, 0.08, undefined, 0, stoneTex);
    const goldTrim = makeMat(
      isRuined ? '#3b352c' : '#d4a44a',
      0.4,
      0.6,
      isRuined ? undefined : '#fb923c',
      isRuined ? 0 : 0.35
    );

    const floor = new THREE.Mesh(new THREE.BoxGeometry(36, 1, 46), floorMat);
    floor.position.y = -0.5;
    floor.receiveShadow = true;
    group.add(floor);

    const pillarGeo = new THREE.CylinderGeometry(1.05, 1.25, 13, 8);
    const plinthGeo = new THREE.BoxGeometry(2.6, 1.1, 2.6);
    const archGeo = new THREE.BoxGeometry(15.5, 1.1, 1.3);
    const lampGeo = new THREE.SphereGeometry(0.45, 8, 8);

    for (let row = -2; row <= 2; row++) {
      const pz = row * 7.5;
      for (const side of [-1, 1]) {
        const px = side * 7.5;
        const plinth = new THREE.Mesh(plinthGeo, stoneMat);
        plinth.position.set(px, 0.55, pz);
        const pillar = new THREE.Mesh(pillarGeo, stoneMat);
        pillar.position.set(px, 6.5, pz);
        pillar.castShadow = true;
        group.add(plinth, pillar);

        const lamp = new THREE.Mesh(lampGeo, goldTrim);
        lamp.position.set(px - side * 1.2, 4.8, pz);
        group.add(lamp);

        if (!isRuined && side === 1) {
          const light = new THREE.PointLight('#ffb26b', 28, 22, 1.5);
          light.position.set(0, 5.5, pz);
          group.add(light);
        }
      }
      // Vaulted ceiling arch rib spanning the hall
      const rib = new THREE.Mesh(archGeo, stoneMat);
      rib.position.set(0, 13.0, pz);
      group.add(rib);

      waypoints.push(new THREE.Vector3(0, 0, row * 6));
    }

    // Chamber of Mazarbul (Chamber of Records) doorway on northern east wall
    const mazarbulFrame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.2, 3.6), stoneMat);
    mazarbulFrame.position.set(14.5, 2.6, -15);
    group.add(mazarbulFrame);

    // Bridge of Khazad-dûm span at far end
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 11), stoneMat);
    bridge.position.set(0, 0.1, -26);
    group.add(bridge);

    // Pale vertical shaft of daylight/silence in abandoned Moria
    if (isRuined) {
      const shaftMat = new THREE.MeshBasicMaterial({
        color: '#94a3b8',
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4.2, 16, 12, 1, true), shaftMat);
      shaft.position.set(2, 8, -4);
      group.add(shaft);
    }
    return { group, waypoints };
  }

  if (settlementKey === 'minas_ithil') {
    const wallColor = isCorrupted ? '#3b4240' : isRuined ? '#474c52' : '#d8dde3';
    const glowColor = isCorrupted ? '#7ef29d' : '#cfe7ff';
    const wallMat = makeMat(wallColor, 0.65, 0.1, isCorrupted ? '#34d399' : undefined, isCorrupted ? 0.28 : 0);
    const bridgeMat = makeMat(isCorrupted ? '#434a46' : '#e2e8f0', 0.6);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(16, 19, 3, 12), wallMat);
    base.position.y = 1.5;
    group.add(base);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 16, 8), wallMat);
    tower.position.set(0, 10, -4);
    tower.castShadow = true;
    group.add(tower);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.5, 8), wallMat);
    crown.position.set(0, 20, -4);
    group.add(crown);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 16), bridgeMat);
    bridge.position.set(0, 1.8, 12);
    group.add(bridge);

    const beacon = new THREE.PointLight(glowColor, isRuined ? 5 : 45, 45, 1.5);
    beacon.position.set(0, 14, 0);
    group.add(beacon);

    waypoints.push(new THREE.Vector3(0, 2.2, 10), new THREE.Vector3(0, 3.0, 2), new THREE.Vector3(-4, 3.0, 0));
    return { group, waypoints };
  }

  if (settlementKey === 'gondolin') {
    // Hidden Elven city on Amon Gwareth inside Tumladen, ringed by Echoriath with hidden ravine
    const marbleMat = makeMat(isRuined ? '#4b4e54' : '#e8edf2', 0.55, 0.1, undefined, 0, getStoneTexture());
    const spireMat = makeMat(isRuined ? '#33363b' : '#cbd5e1', 0.45, 0.25, undefined, 0, getStoneTexture());
    const mountainMat = makeMat('#475569', 0.92);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(23, 32), makeMat(isRuined ? '#2b2d2f' : '#3a5f40', 0.9));
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    // Encircling Mountains (Echoriath) with a narrow hidden ravine at index 11
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const isRavine = i === 11;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(isRavine ? 5.5 : 9.5, isRavine ? 12 : 20 + (i % 3) * 4, 6),
        mountainMat
      );
      peak.position.set(Math.cos(ang) * 27, isRavine ? 5.5 : 9.5, Math.sin(ang) * 27);
      peak.castShadow = true;
      group.add(peak);
    }

    // Amon Gwareth terraced hill & Tower of Turgon
    const lowerTerrace = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 11.2, 2.0, 14), marbleMat);
    lowerTerrace.position.y = 1.0;
    const upperTerrace = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 8.2, 2.0, 12), marbleMat);
    upperTerrace.position.y = 3.0;
    group.add(lowerTerrace, upperTerrace);

    const towerHeight = isRuined ? 5.5 : 15.0;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.0, towerHeight, 10), spireMat);
    tower.position.set(0, 4.0 + towerHeight * 0.5, 0);
    tower.castShadow = true;
    group.add(tower);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const house = new THREE.Mesh(new THREE.BoxGeometry(2.2, isRuined ? 1.1 : 2.6, 2.2), marbleMat);
      house.position.set(Math.cos(a) * 5.0, 4.6, Math.sin(a) * 5.0);
      group.add(house);
      waypoints.push(new THREE.Vector3(Math.cos(a) * 4.5, 4.0, Math.sin(a) * 4.5));
    }

    // Terrain Concealment Sightline Probe
    const sightlineProbeGroup = new THREE.Group();
    sightlineProbeGroup.visible = false;
    const rayMat = new THREE.LineBasicMaterial({ color: '#f59e0b' });
    const blockedMat = new THREE.LineBasicMaterial({ color: '#ef4444' });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const outer = new THREE.Vector3(Math.cos(a) * 38, 6, Math.sin(a) * 38);
      const ridge = new THREE.Vector3(Math.cos(a) * 26, 15, Math.sin(a) * 26);
      const geo = new THREE.BufferGeometry().setFromPoints([outer, ridge]);
      sightlineProbeGroup.add(new THREE.Line(geo, blockedMat));

      const innerGeo = new THREE.BufferGeometry().setFromPoints([ridge, new THREE.Vector3(0, 10, 0)]);
      sightlineProbeGroup.add(new THREE.Line(innerGeo, rayMat));
    }
    group.add(sightlineProbeGroup);

    return { group, waypoints, sightlineProbeGroup };
  }

  if (settlementKey === 'doriath') {
    const barkMat = makeMat(isRuined ? '#2c2724' : '#4a3728', 0.85);
    const leafMat = makeMat(isRuined ? '#2b302b' : '#2d6a4f', 0.78);
    const mistMat = new THREE.MeshBasicMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: isRuined ? 0.0 : 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 32), makeMat('#243b28', 0.92));
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 6 + (i % 3) * 5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 7, 7), barkMat);
      trunk.position.set(Math.cos(a) * r, 3.5, Math.sin(a) * r);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), leafMat);
      crown.position.set(Math.cos(a) * r, 7.5, Math.sin(a) * r);
      group.add(trunk, crown);
      if (i % 3 === 0) waypoints.push(new THREE.Vector3(Math.cos(a) * 5, 0, Math.sin(a) * 5));
    }

    if (!isRuined) {
      for (const r of [15, 19]) {
        const veil = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 7, 32, 1, true), mistMat);
        veil.position.y = 3.5;
        group.add(veil);
      }
    }
    return { group, waypoints };
  }

  if (settlementKey === 'numenor') {
    if (state.presence === 'submerged') {
      const ghostMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.28 });
      const ghostIsland = new THREE.Mesh(createStarPromontoryGeometry(20, 9.5, 1.5), ghostMat);
      ghostIsland.position.y = -1.2;
      group.add(ghostIsland);
      return { group, waypoints };
    }

    const stoneMat = makeMat(isCorrupted ? '#3b3736' : '#e5dec9', 0.65, 0.08, undefined, 0, getStoneTexture());
    const domeMat = makeMat(isCorrupted ? '#7f1d1d' : '#d4a44a', 0.4, 0.5);

    // 5-pointed star landmass (Forostar, Andustar, Hyarnustar, Hyarrostar, Orrostar)
    const island = new THREE.Mesh(createStarPromontoryGeometry(22, 10.5, 2.0), makeMat('#4b6b4c', 0.88));
    island.position.y = -0.2;
    island.receiveShadow = true;
    group.add(island);

    // Central flat-topped Meneltarma ("Pillar of Heaven")
    const meneltarma = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 6.2, 11.5, 10), makeMat('#64748b', 0.88));
    meneltarma.position.set(0, 7.2, 0);
    group.add(meneltarma);

    // Armenelos: Tower of Elros + White Tree Nimloth (or Sauron's dark domed temple when corrupted)
    const armenelosBase = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 5.5), stoneMat);
    armenelosBase.position.set(7.5, 3.4, 2.5);
    group.add(armenelosBase);

    if (isCorrupted) {
      const templeDome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10), domeMat);
      templeDome.position.set(7.5, 5.8, 2.5);
      group.add(templeDome);
    } else {
      const elrosTower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 6.5, 10), stoneMat);
      elrosTower.position.set(6.5, 6.5, 2.5);
      const nimloth = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), makeMat('#f8fafc', 0.4, 0.1, '#dbeafe', 0.35));
      nimloth.position.set(9.2, 5.8, 2.5);
      group.add(elrosTower, nimloth);
    }

    // Forostar northern star-watching tower of Tar-Meneldur
    const starTower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 5.0, 8), stoneMat);
    starTower.position.set(0, 4.2, -16);
    group.add(starTower);

    // Firth of Rómenna eastern harbor quays
    const pierNorth = new THREE.Mesh(new THREE.BoxGeometry(9, 1.0, 2.2), stoneMat);
    pierNorth.position.set(14, 1.4, 4.5);
    const pierSouth = new THREE.Mesh(new THREE.BoxGeometry(9, 1.0, 2.2), stoneMat);
    pierSouth.position.set(14, 1.4, 8.5);
    group.add(pierNorth, pierSouth);

    waypoints.push(new THREE.Vector3(7.5, 1.8, 5.5), new THREE.Vector3(12, 1.8, 6.5), new THREE.Vector3(4, 1.8, 1));
    return { group, waypoints };
  }

  if (settlementKey === 'minas_tirith') {
    // Seven concentric ascending white stone tiers + keel-shaped rock bastion + White Tower + White Tree
    const stoneTex = getStoneTexture();
    const whiteStone = makeMat('#e6e4dc', 0.62, 0.08, undefined, 0, stoneTex);
    const rockMat = makeMat('#64748b', 0.88, 0.05, undefined, 0, stoneTex);

    // Pelennor plain base
    const pelennor = new THREE.Mesh(new THREE.CircleGeometry(32, 32), makeMat('#3a5534', 0.92, 0.02, undefined, 0, getGroundTexture()));
    pelennor.rotation.x = -Math.PI / 2;
    pelennor.receiveShadow = true;
    group.add(pelennor);

    // Mount Mindolluin backdrop behind western wall
    const mindolluin = new THREE.Mesh(new THREE.ConeGeometry(16, 26, 8), rockMat);
    mindolluin.position.set(-14, 13, 0);
    group.add(mindolluin);

    for (let tier = 0; tier < 7; tier++) {
      const r = 15.5 - tier * 1.75;
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.45, 2.0, 20), whiteStone);
      wall.position.y = 1.0 + tier * 1.85;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
    }

    // Colossal keel-shaped rock bastion thrusting eastward through tiers 2–7
    const keel = new THREE.Mesh(new THREE.BoxGeometry(11.5, 11.0, 2.6), rockMat);
    keel.position.set(7.5, 6.6, 0);
    keel.castShadow = true;
    group.add(keel);

    // White Tower of Ecthelion on the Seventh Level (Citadel)
    const ecthelionTower = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.45, 10.5, 10), whiteStone);
    ecthelionTower.position.set(-1.5, 18.2, -1.0);
    group.add(ecthelionTower);

    // Subtle warm watchfire / beacon accents along tiers
    const brazierMat = makeMat('#fbbf24', 0.4, 0.2, '#f59e0b', 0.8);
    for (let t = 0; t < 4; t++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), brazierMat);
      b.position.set(14.5 - t * 2.2, 2.2 + t * 1.85, (t % 2 === 0 ? 1 : -1) * 2.2);
      group.add(b);
    }

    // White Tree in Court of the Fountain
    const treeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 2.6, 7), makeMat('#cbd5e1', 0.5));
    treeTrunk.position.set(1.2, 14.2, 2.0);
    const blossomMat = makeMat(isDarkened ? '#64748b' : '#f8fafc', 0.4, 0.1, '#e2e8f0', isDarkened ? 0 : 0.35);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), blossomMat);
    crown.position.set(1.2, 15.8, 2.0);
    group.add(treeTrunk, crown);

    waypoints.push(new THREE.Vector3(2.5, 13.0, 2.2), new THREE.Vector3(-2.5, 13.0, 2.2), new THREE.Vector3(0, 11.2, 5.5));
    return { group, waypoints };
  }

  if (settlementKey === 'shire') {
    const grass = new THREE.Mesh(new THREE.CircleGeometry(24, 32), makeMat('#4b7f3e', 0.92));
    grass.rotation.x = -Math.PI / 2;
    group.add(grass);

    const hill = new THREE.Mesh(new THREE.SphereGeometry(7.5, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), makeMat('#3f7035', 0.9));
    hill.position.set(0, -1.2, -5);
    group.add(hill);

    const door = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 16), makeMat('#2f7d44', 0.5));
    door.rotation.x = Math.PI / 2;
    door.position.set(0, 2.1, 1.9);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 2.2, 8), makeMat('#a85d44', 0.85));
    chimney.position.set(1.8, 5.6, -4.5);
    group.add(door, chimney);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 5.5), makeMat('#7c5533', 0.85));
    bridge.position.set(-4, 0.4, 9);
    group.add(bridge);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 4.5, 8), makeMat('#5c4033', 0.85, 0.02, undefined, 0, getBarkTexture()));
    trunk.position.set(7, 2.2, 6);
    const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), makeMat('#4a8f3d', 0.75));
    leaves.position.set(7, 5.0, 6);
    group.add(trunk, leaves);

    waypoints.push(new THREE.Vector3(-4, 0.6, 9), new THREE.Vector3(0, 0, 5), new THREE.Vector3(5, 0, 6));
    return { group, waypoints };
  }

  if (settlementKey === 'arnor') {
    const stone = makeMat(isRuined ? '#646b70' : '#d6d3c9', 0.82);
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(13, 15, 1.8, 12), makeMat('#3f5e3a', 0.9));
    terrace.position.y = 0.9;
    group.add(terrace);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const h = isRuined ? 1.4 + (i % 3) * 0.8 : 4.8;
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, 1.6), stone);
      col.position.set(Math.cos(a) * 7, 1.8 + h * 0.5, Math.sin(a) * 7);
      group.add(col);
    }
    if (!isRuined) {
      waypoints.push(new THREE.Vector3(0, 1.8, 3), new THREE.Vector3(4, 1.8, -2));
    }
    return { group, waypoints };
  }

  if (settlementKey === 'grey_havens') {
    const quayMat = makeMat('#cbd5e1', 0.68);
    const quay = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 5), quayMat);
    quay.position.set(6, 0.7, 0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 2.6), quayMat);
    pier.position.set(-4, 0.45, 0);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 11, 10), quayMat);
    tower.position.set(9, 6.2, -3);
    const beacon = new THREE.PointLight('#fde68a', 40, 40, 1.5);
    beacon.position.set(9, 11.8, -3);
    group.add(quay, pier, tower, beacon);

    waypoints.push(new THREE.Vector3(4, 1.4, 0), new THREE.Vector3(-2, 0.9, 0));
    return { group, waypoints };
  }

  // Fallback / Almaren primordial isle
  const isle = new THREE.Mesh(new THREE.CylinderGeometry(12, 16, 2.5, 16), makeMat(isRuined ? '#334155' : '#4a7c59', 0.85));
  isle.position.y = isRuined ? -1.4 : 1.0;
  group.add(isle);
  if (!isRuined) {
    const shrine = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 4, 8), makeMat('#e2c88c', 0.45));
    shrine.position.y = 4.2;
    group.add(shrine);
  }
  return { group, waypoints };
}
