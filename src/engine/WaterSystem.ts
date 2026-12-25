import * as THREE from 'three';

export class WaterSystem {
  public readonly mesh: THREE.Mesh;
  private uniforms: {
    uTime: { value: number };
    uDeepColor: { value: THREE.Color };
    uShallowColor: { value: THREE.Color };
    uWaveAmp: { value: number };
  };

  constructor(width = 360, depth = 260, segments = 64) {
    this.uniforms = {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color('#0c2238') },
      uShallowColor: { value: new THREE.Color('#1f5373') },
      uWaveAmp: { value: 0.22 },
    };

    const geo = new THREE.PlaneGeometry(width, depth, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: this.uniforms,
      vertexShader: `
        uniform float uTime;
        uniform float uWaveAmp;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float w = sin(pos.x * 0.16 + uTime * 1.1) * cos(pos.z * 0.14 + uTime * 0.9);
          pos.y += w * uWaveAmp;
          vWave = w;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          float fresnel = clamp(vWave * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(uDeepColor, uShallowColor, fresnel * 0.65);
          float crest = smoothstep(0.68, 0.98, fresnel) * 0.14;
          col += vec3(crest);
          gl_FragColor = vec4(col, 0.92);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.y = 0;
  }

  public setMood(deepHex: string, shallowHex: string): void {
    this.uniforms.uDeepColor.value.set(deepHex);
    this.uniforms.uShallowColor.value.set(shallowHex);
  }

  public update(elapsed: number, migraineMode: boolean): void {
    this.uniforms.uWaveAmp.value = migraineMode ? 0.03 : 0.22;
    this.uniforms.uTime.value = migraineMode ? elapsed * 0.15 : elapsed;
  }
}
