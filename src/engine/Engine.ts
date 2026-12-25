import * as THREE from 'three';
import { QualityTier } from '../state/worldState';

export interface EngineDiagnostics {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      if (Array.isArray(mat)) {
        for (const m of mat) disposeMaterial(m);
      } else {
        disposeMaterial(mat);
      }
    }
  });
}

function disposeMaterial(mat: THREE.Material): void {
  const std = mat as THREE.MeshStandardMaterial;
  if (std.map && !std.map.userData?.shared) std.map.dispose();
  if (std.normalMap && !std.normalMap.userData?.shared) std.normalMap.dispose();
  if (std.roughnessMap && !std.roughnessMap.userData?.shared) std.roughnessMap.dispose();
  if (std.emissiveMap && !std.emissiveMap.userData?.shared) std.emissiveMap.dispose();
  mat.dispose();
}

export class Engine {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private quality: QualityTier = 'medium';
  private frameCount = 0;
  private fpsAccum = 0;
  private lastTime = performance.now();
  private diagnostics: EngineDiagnostics = {
    fps: 60,
    frameTimeMs: 16.6,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
  };
  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / Math.max(1, window.innerHeight), 0.25, 900);
    this.camera.position.set(0, 58, 72);

    this.applyQuality('medium');
    this.handleResize();

    this.resizeHandler = () => this.handleResize();
    window.addEventListener('resize', this.resizeHandler);
  }

  public applyQuality(tier: QualityTier): void {
    this.quality = tier;
    const dpr = window.devicePixelRatio || 1;
    if (tier === 'low') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
      this.renderer.shadowMap.enabled = false;
    } else if (tier === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.handleResize();
  }

  public getQuality(): QualityTier {
    return this.quality;
  }

  public handleResize(): void {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  public renderFrame(now: number): number {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.renderer.render(this.scene, this.camera);

    this.frameCount++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.4) {
      const fps = Math.round(this.frameCount / this.fpsAccum);
      const info = this.renderer.info;
      this.diagnostics = {
        fps,
        frameTimeMs: Number((1000 / Math.max(1, fps)).toFixed(1)),
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
      };
      this.frameCount = 0;
      this.fpsAccum = 0;
    }

    return dt;
  }

  public getDiagnostics(): EngineDiagnostics {
    return this.diagnostics;
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
    disposeObjectTree(this.scene);
    this.renderer.dispose();
  }
}
