import * as THREE from 'three';
import { ChronologyEntry } from '../data/types';

interface AtmospherePalette {
  zenith: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  fogDensity: number;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  starIntensity: number;
}

const PRESETS: Record<ChronologyEntry['atmospherePreset'], AtmospherePalette> = {
  void_harmony: {
    zenith: new THREE.Color('#04060d'),
    horizon: new THREE.Color('#0f172a'),
    fog: new THREE.Color('#070b14'),
    fogDensity: 0.0025,
    sunColor: new THREE.Color('#e2c88c'),
    sunIntensity: 0.9,
    hemiSky: new THREE.Color('#93c5fd'),
    hemiGround: new THREE.Color('#1e1b2e'),
    hemiIntensity: 0.45,
    starIntensity: 1.0,
  },
  primordial_lamps: {
    zenith: new THREE.Color('#1a2b44'),
    horizon: new THREE.Color('#d8c08b'),
    fog: new THREE.Color('#5a5a58'),
    fogDensity: 0.0032,
    sunColor: new THREE.Color('#fff2c6'),
    sunIntensity: 1.7,
    hemiSky: new THREE.Color('#fde68a'),
    hemiGround: new THREE.Color('#2c3a2b'),
    hemiIntensity: 0.85,
    starIntensity: 0.15,
  },
  primordial_dark: {
    zenith: new THREE.Color('#0a0c12'),
    horizon: new THREE.Color('#3b2220'),
    fog: new THREE.Color('#1e1618'),
    fogDensity: 0.0055,
    sunColor: new THREE.Color('#d97757'),
    sunIntensity: 0.85,
    hemiSky: new THREE.Color('#64748b'),
    hemiGround: new THREE.Color('#1a1414'),
    hemiIntensity: 0.45,
    starIntensity: 0.7,
  },
  trees_mingling: {
    zenith: new THREE.Color('#152036'),
    horizon: new THREE.Color('#d9c48e'),
    fog: new THREE.Color('#3c4352'),
    fogDensity: 0.0028,
    sunColor: new THREE.Color('#ffe8a3'),
    sunIntensity: 1.6,
    hemiSky: new THREE.Color('#e2e8f0'),
    hemiGround: new THREE.Color('#293828'),
    hemiIntensity: 0.95,
    starIntensity: 0.45,
  },
  trees_darkened: {
    zenith: new THREE.Color('#04050a'),
    horizon: new THREE.Color('#161b29'),
    fog: new THREE.Color('#0b0e17'),
    fogDensity: 0.0058,
    sunColor: new THREE.Color('#7c8da6'),
    sunIntensity: 0.42,
    hemiSky: new THREE.Color('#334155'),
    hemiGround: new THREE.Color('#0b0d12'),
    hemiIntensity: 0.35,
    starIntensity: 0.95,
  },
  first_age_high: {
    zenith: new THREE.Color('#1e3a5f'),
    horizon: new THREE.Color('#b6c9d6'),
    fog: new THREE.Color('#4a6173'),
    fogDensity: 0.0026,
    sunColor: new THREE.Color('#fff5db'),
    sunIntensity: 1.75,
    hemiSky: new THREE.Color('#bfdbfe'),
    hemiGround: new THREE.Color('#2d3a2c'),
    hemiIntensity: 0.8,
    starIntensity: 0.05,
  },
  first_age_ash: {
    zenith: new THREE.Color('#1f191c'),
    horizon: new THREE.Color('#7c4a3a'),
    fog: new THREE.Color('#3a2926'),
    fogDensity: 0.0046,
    sunColor: new THREE.Color('#e08d67'),
    sunIntensity: 1.15,
    hemiSky: new THREE.Color('#9a7b72'),
    hemiGround: new THREE.Color('#1f1a18'),
    hemiIntensity: 0.5,
    starIntensity: 0.1,
  },
  first_age_sunken: {
    zenith: new THREE.Color('#18293b'),
    horizon: new THREE.Color('#758a99'),
    fog: new THREE.Color('#374957'),
    fogDensity: 0.0034,
    sunColor: new THREE.Color('#dbeafe'),
    sunIntensity: 1.3,
    hemiSky: new THREE.Color('#94a3b8'),
    hemiGround: new THREE.Color('#1b2a36'),
    hemiIntensity: 0.65,
    starIntensity: 0.15,
  },
  numenor_golden: {
    zenith: new THREE.Color('#183b63'),
    horizon: new THREE.Color('#e6c88a'),
    fog: new THREE.Color('#5a6f82'),
    fogDensity: 0.0022,
    sunColor: new THREE.Color('#ffebc2'),
    sunIntensity: 1.9,
    hemiSky: new THREE.Color('#fde68a'),
    hemiGround: new THREE.Color('#2e3d34'),
    hemiIntensity: 0.85,
    starIntensity: 0.05,
  },
  numenor_shadow: {
    zenith: new THREE.Color('#1c1b29'),
    horizon: new THREE.Color('#8c5a44'),
    fog: new THREE.Color('#382b2e'),
    fogDensity: 0.0042,
    sunColor: new THREE.Color('#e59866'),
    sunIntensity: 1.2,
    hemiSky: new THREE.Color('#8a7b82'),
    hemiGround: new THREE.Color('#1d1b1d'),
    hemiIntensity: 0.55,
    starIntensity: 0.2,
  },
  numenor_storm: {
    zenith: new THREE.Color('#0c1420'),
    horizon: new THREE.Color('#475569'),
    fog: new THREE.Color('#1e293b'),
    fogDensity: 0.005,
    sunColor: new THREE.Color('#cbd5e1'),
    sunIntensity: 0.85,
    hemiSky: new THREE.Color('#64748b'),
    hemiGround: new THREE.Color('#111827'),
    hemiIntensity: 0.45,
    starIntensity: 0.35,
  },
  third_age_autumn: {
    zenith: new THREE.Color('#244363'),
    horizon: new THREE.Color('#c9bda3'),
    fog: new THREE.Color('#5a6670'),
    fogDensity: 0.0027,
    sunColor: new THREE.Color('#ffeed0'),
    sunIntensity: 1.65,
    hemiSky: new THREE.Color('#cbd5e1'),
    hemiGround: new THREE.Color('#2f3829'),
    hemiIntensity: 0.78,
    starIntensity: 0.05,
  },
  war_shadow: {
    zenith: new THREE.Color('#181b24'),
    horizon: new THREE.Color('#6e5544'),
    fog: new THREE.Color('#2d292a'),
    fogDensity: 0.0044,
    sunColor: new THREE.Color('#d9a77e'),
    sunIntensity: 1.05,
    hemiSky: new THREE.Color('#78716c'),
    hemiGround: new THREE.Color('#1c1917'),
    hemiIntensity: 0.5,
    starIntensity: 0.15,
  },
  fourth_age_clear: {
    zenith: new THREE.Color('#2a557c'),
    horizon: new THREE.Color('#dfd7c4'),
    fog: new THREE.Color('#6f828f'),
    fogDensity: 0.002,
    sunColor: new THREE.Color('#fff9eb'),
    sunIntensity: 1.75,
    hemiSky: new THREE.Color('#e0f2fe'),
    hemiGround: new THREE.Color('#34422f'),
    hemiIntensity: 0.85,
    starIntensity: 0.02,
  },
};

export class AtmosphereSystem {
  public readonly group = new THREE.Group();
  public readonly sunLight: THREE.DirectionalLight;
  public readonly rimLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  private skyMesh: THREE.Mesh;
  private skyUniforms: {
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uStarIntensity: { value: number };
    uTime: { value: number };
  };
  private fog: THREE.FogExp2;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.fog = new THREE.FogExp2('#3c4352', 0.0026);
    scene.fog = this.fog;

    this.sunLight = new THREE.DirectionalLight('#fff5db', 1.6);
    this.sunLight.position.set(55, 78, 42);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.camera.left = -95;
    this.sunLight.shadow.camera.right = 95;
    this.sunLight.shadow.camera.top = 95;
    this.sunLight.shadow.camera.bottom = -95;
    this.sunLight.shadow.bias = -0.0005;
    this.group.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight('#cbd5e1', '#2f3829', 0.78);
    this.group.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.38);
    this.rimLight.position.set(-55, 36, -48);
    this.group.add(this.rimLight);

    this.skyUniforms = {
      uZenith: { value: new THREE.Color('#1e3a5f') },
      uHorizon: { value: new THREE.Color('#b6c9d6') },
      uStarIntensity: { value: 0.2 },
      uTime: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(420, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform float uStarIntensity;
        uniform float uTime;
        varying vec3 vWorldPos;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          float skyT = smoothstep(0.42, 0.92, h);
          vec3 col = mix(uHorizon, uZenith, skyT);

          if (uStarIntensity > 0.01 && dir.y > 0.03) {
            vec3 cell = floor(dir * 210.0);
            float n = hash(cell);
            if (n > 0.9945) {
              float twinkle = 0.7 + 0.3 * sin(uTime * 1.4 + n * 100.0);
              col += vec3(0.92, 0.95, 1.0) * uStarIntensity * twinkle * smoothstep(0.03, 0.25, dir.y);
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyMesh);
    this.scene.add(this.group);
  }

  public applyEpoch(entry: ChronologyEntry, darkenedOverride = false, migraineMode = false): void {
    const presetKey = darkenedOverride ? 'trees_darkened' : entry.atmospherePreset;
    const p = PRESETS[presetKey] ?? PRESETS.third_age_autumn;

    this.skyUniforms.uZenith.value.copy(p.zenith);
    this.skyUniforms.uHorizon.value.copy(p.horizon);
    this.skyUniforms.uStarIntensity.value = migraineMode ? p.starIntensity * 0.5 : p.starIntensity;

    this.fog.color.copy(p.fog);
    this.fog.density = p.fogDensity;

    this.sunLight.color.copy(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.rimLight.color.copy(p.hemiSky);
    this.rimLight.intensity = p.sunIntensity * 0.24;
    this.hemiLight.color.copy(p.hemiSky);
    this.hemiLight.groundColor.copy(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
  }

  public setShadowEnabled(enabled: boolean): void {
    this.sunLight.castShadow = enabled;
  }

  public update(elapsed: number, migraineMode: boolean): void {
    this.skyUniforms.uTime.value = migraineMode ? 0 : elapsed;
  }
}
