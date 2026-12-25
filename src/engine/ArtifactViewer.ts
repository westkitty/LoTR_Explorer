import * as THREE from 'three';

export interface ArtifactRenderHandle {
  group: THREE.Group;
  update: (elapsed: number, migraineMode: boolean) => void;
}

export function buildArtifactModel(artifactId: string): ArtifactRenderHandle {
  const group = new THREE.Group();

  if (artifactId === 'white_tree') {
    const barkMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 });
    const leafMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#dbeafe',
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.2, 10), barkMat);
    trunk.position.y = 0.2;
    group.add(trunk);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.1, 7), barkMat);
      b.position.set(Math.cos(a) * 0.32, 1.15, Math.sin(a) * 0.32);
      b.rotation.z = -Math.cos(a) * 0.55;
      b.rotation.x = Math.sin(a) * 0.55;
      const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), leafMat);
      blossom.position.set(Math.cos(a) * 0.62, 1.55, Math.sin(a) * 0.62);
      group.add(b, blossom);
    }

    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), leafMat);
    crown.position.y = 1.85;
    group.add(crown);

    const light = new THREE.PointLight('#dbeafe', 18, 12);
    light.position.set(0, 2.2, 1.5);
    group.add(light);

    return {
      group,
      update: (elapsed, migraineMode) => {
        if (!migraineMode) group.rotation.y = elapsed * 0.22;
      },
    };
  }

  if (artifactId === 'one_ring') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#f5c451',
      metalness: 0.92,
      roughness: 0.16,
      emissive: '#f97316',
      emissiveIntensity: 0.22,
    });
    const torus = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.2, 24, 64), goldMat);
    torus.rotation.x = 0.45;
    group.add(torus);

    const glow = new THREE.PointLight('#fb923c', 14, 10);
    glow.position.set(0, 1.2, 1.5);
    group.add(glow);

    return {
      group,
      update: (elapsed, migraineMode) => {
        if (!migraineMode) {
          group.rotation.y = elapsed * 0.35;
          goldMat.emissiveIntensity = 0.18 + Math.sin(elapsed * 1.8) * 0.12;
        }
      },
    };
  }

  if (artifactId === 'narsil') {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.22 });
    const hiltMat = new THREE.MeshStandardMaterial({ color: '#d4a44a', metalness: 0.7, roughness: 0.3 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.04), steelMat);
    blade.position.y = 0.4;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 0.1), hiltMat);
    guard.position.y = -0.8;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), hiltMat);
    grip.position.y = -1.1;
    group.add(blade, guard, grip);

    return {
      group,
      update: (elapsed, migraineMode) => {
        if (!migraineMode) group.rotation.y = elapsed * 0.28;
      },
    };
  }

  if (artifactId === 'silmarils') {
    const jewelMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#fef08a',
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.25,
    });
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), jewelMat);
    group.add(jewel);
    const light = new THREE.PointLight('#fef3c7', 26, 12);
    light.position.set(0, 1.5, 1.5);
    group.add(light);

    return {
      group,
      update: (elapsed, migraineMode) => {
        if (!migraineMode) {
          group.rotation.y = elapsed * 0.4;
          group.rotation.x = Math.sin(elapsed * 0.7) * 0.15;
        }
      },
    };
  }

  // Palantír
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.35,
    roughness: 0.1,
    emissive: '#38bdf8',
    emissiveIntensity: 0.28,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.85, 32, 24), stoneMat);
  group.add(sphere);
  const light = new THREE.PointLight('#38bdf8', 16, 10);
  light.position.set(0, 1.4, 1.6);
  group.add(light);

  return {
    group,
    update: (elapsed, migraineMode) => {
      if (!migraineMode) {
        stoneMat.emissiveIntensity = 0.22 + Math.sin(elapsed * 1.3) * 0.1;
      }
    },
  };
}
