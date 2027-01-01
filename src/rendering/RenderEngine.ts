import * as THREE from 'three';
import type { WeatherType } from '../core/types';

export class RenderEngine {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly sunLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly ambientLight: THREE.AmbientLight;
  readonly fog: THREE.Fog;
  readonly sunMesh: THREE.Mesh;
  readonly moonMesh: THREE.Mesh;
  readonly cloudsGroup: THREE.Group;
  readonly starsPoints: THREE.Points;
  readonly weatherPoints: THREE.Points;
  readonly highlightBox: THREE.LineSegments;
  readonly crackOverlay: THREE.Mesh;
  readonly heldLight: THREE.PointLight;
  readonly beaconLight: THREE.PointLight;

  private crackTextures: THREE.CanvasTexture[] = [];
  private activeCrackStage = -1;
  private weatherPos: Float32Array;
  private weatherMode: WeatherType = 'clear';
  private shadowEnabled = true;
  private sunOffset = new THREE.Vector3(45, 70, 35);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7fc8f0');
    this.fog = new THREE.Fog('#b8dcf0', 36, 95);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 220);

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight('#d6f0ff', '#6d624d', 0.85);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight('#ffffff', 0.25);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight('#fff2cf', 1.35);
    this.sunLight.position.copy(this.sunOffset);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 160;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0007;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Sun & Moon celestial voxels
    this.sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#fff3a8', fog: false })
    );
    this.scene.add(this.sunMesh);

    this.moonMesh = new THREE.Mesh(
      new THREE.BoxGeometry(7, 7, 7),
      new THREE.MeshBasicMaterial({ color: '#d8e9ff', fog: false })
    );
    this.scene.add(this.moonMesh);

    // Stars
    const starCount = 320;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.15 + Math.random() * 0.85);
      const r = 135;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsPoints = new THREE.Points(
      starGeom,
      new THREE.PointsMaterial({ color: '#ffffff', size: 1.4, transparent: true, opacity: 0, fog: false })
    );
    this.scene.add(this.starsPoints);

    // Stylized floating voxel clouds
    this.cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.82, fog: false });
    for (let i = 0; i < 24; i++) {
      const cluster = new THREE.Group();
      const puffs = 2 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const w = 6 + Math.random() * 9;
        const d = 5 + Math.random() * 7;
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4 + (p % 2) * 0.8, d), cloudMat);
        m.position.set((p - 1) * 4.5, (p % 2) * 0.6, (Math.random() - 0.5) * 3);
        cluster.add(m);
      }
      cluster.position.set(
        (Math.random() - 0.5) * 180,
        56 + Math.random() * 14,
        (Math.random() - 0.5) * 180
      );
      this.cloudsGroup.add(cluster);
    }
    this.scene.add(this.cloudsGroup);

    // Weather particles (rain / snow)
    const wCount = 700;
    this.weatherPos = new Float32Array(wCount * 3);
    for (let i = 0; i < wCount; i++) {
      this.weatherPos[i * 3] = (Math.random() - 0.5) * 44;
      this.weatherPos[i * 3 + 1] = Math.random() * 28;
      this.weatherPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const wGeom = new THREE.BufferGeometry();
    wGeom.setAttribute('position', new THREE.BufferAttribute(this.weatherPos, 3));
    this.weatherPoints = new THREE.Points(
      wGeom,
      new THREE.PointsMaterial({ color: '#cde8ff', size: 0.25, transparent: true, opacity: 0.75 })
    );
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // Targeted block wireframe highlight
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    this.highlightBox = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: '#111820', transparent: true, opacity: 0.78 })
    );
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    // Build 5 progressive procedural mining crack textures
    this.crackTextures = this.buildCrackTextures();
    this.crackOverlay = new THREE.Mesh(
      new THREE.BoxGeometry(1.022, 1.022, 1.022),
      new THREE.MeshBasicMaterial({
        map: this.crackTextures[0],
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    this.crackOverlay.visible = false;
    this.scene.add(this.crackOverlay);

    // Lightweight dynamic torch/crystal hand light + cottage crystal beacon light
    this.heldLight = new THREE.PointLight('#ffae4a', 0, 14, 1.6);
    this.scene.add(this.heldLight);

    this.beaconLight = new THREE.PointLight('#45f5c6', 1.4, 22, 1.4);
    this.beaconLight.position.set(6.5, 33, 6.5);
    this.scene.add(this.beaconLight);

    // Add camera to scene so first-person hand viewmodel renders in world space
    this.scene.add(this.camera);

    window.addEventListener('resize', this.handleResize);
  }

  private buildCrackTextures(): THREE.CanvasTexture[] {
    const out: THREE.CanvasTexture[] = [];
    const lines: Array<Array<[number, number, number, number]>> = [
      [[8, 8, 5, 5], [8, 8, 11, 6]],
      [[8, 8, 3, 2], [8, 8, 13, 4], [8, 8, 6, 13]],
      [[8, 8, 2, 1], [8, 8, 14, 3], [8, 8, 5, 15], [8, 8, 13, 12], [5, 5, 1, 9]],
      [[8, 8, 1, 1], [8, 8, 15, 2], [8, 8, 4, 15], [8, 8, 14, 14], [4, 5, 0, 11], [11, 6, 16, 9], [7, 11, 11, 16]],
      [[8, 8, 0, 0], [8, 8, 16, 1], [8, 8, 2, 16], [8, 8, 15, 15], [3, 4, 0, 12], [11, 5, 16, 9], [6, 11, 12, 16], [3, 2, 9, 0], [12, 12, 8, 16]],
    ];
    for (let s = 0; s < lines.length; s++) {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, 16, 16);
      ctx.strokeStyle = 'rgba(10, 14, 18, 0.9)';
      ctx.lineWidth = 1.2;
      for (const [x0, y0, x1, y1] of lines[s]) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 0.6;
      for (const [x0, y0, x1, y1] of lines[s]) {
        ctx.beginPath();
        ctx.moveTo(x0 + 0.6, y0 + 0.6);
        ctx.lineTo(x1 + 0.6, y1 + 0.6);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      out.push(tex);
    }
    return out;
  }

  handleResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  setFov(fov: number): void {
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  applyQuality(pixelRatio: number, shadows: boolean, renderDistanceChunks: number): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.shadowEnabled = shadows;
    this.renderer.shadowMap.enabled = shadows;
    this.sunLight.castShadow = shadows;
    const farDist = Math.max(40, renderDistanceChunks * 16 * 0.96);
    this.fog.near = farDist * 0.42;
    this.fog.far = farDist;
  }

  setWeather(weather: WeatherType): void {
    this.weatherMode = weather;
    const mat = this.weatherPoints.material as THREE.PointsMaterial;
    if (weather === 'clear') {
      this.weatherPoints.visible = false;
    } else if (weather === 'rain') {
      this.weatherPoints.visible = true;
      mat.color.set('#a8d8ff');
      mat.size = 0.2;
      mat.opacity = 0.65;
    } else {
      this.weatherPoints.visible = true;
      mat.color.set('#f4f9ff');
      mat.size = 0.32;
      mat.opacity = 0.85;
    }
  }

  updateEnvironment(dt: number, timeOfDay: number, playerX: number, playerY: number, playerZ: number, fogHexOverride?: string): void {
    // timeOfDay: 0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight
    const angle = timeOfDay * Math.PI * 2;
    const sunY = Math.sin(angle);
    const sunX = Math.cos(angle);
    const dayFactor = Math.max(0, Math.min(1, (sunY + 0.18) / 0.55));
    const twilight = Math.max(0, 1 - Math.abs(sunY) * 4.2);

    const skyDay = new THREE.Color('#6ec0f0');
    const skySunset = new THREE.Color('#e89962');
    const skyNight = new THREE.Color('#0c1729');
    const skyStorm = new THREE.Color('#5a6b7d');

    const sky = skyNight.clone().lerp(skyDay, dayFactor);
    if (twilight > 0) sky.lerp(skySunset, twilight * 0.55);
    if (this.weatherMode === 'rain') sky.lerp(skyStorm, 0.42 * dayFactor);
    if (this.weatherMode === 'snow') sky.lerp(new THREE.Color('#b8cad8'), 0.35 * dayFactor);

    this.scene.background = sky;
    const fogColor = fogHexOverride ? new THREE.Color(fogHexOverride).lerp(skyNight, 1 - dayFactor) : sky.clone().lerp(new THREE.Color('#e5f2fa'), 0.16 * dayFactor);
    this.fog.color.copy(fogColor);

    // Sun & Moon positions orbiting player
    const orbit = 120;
    this.sunMesh.position.set(playerX + sunX * orbit, playerY + sunY * orbit, playerZ + 25);
    this.moonMesh.position.set(playerX - sunX * orbit, playerY - sunY * orbit, playerZ - 25);
    this.starsPoints.position.set(playerX, playerY * 0.3, playerZ);
    (this.starsPoints.material as THREE.PointsMaterial).opacity = Math.max(0, (1 - dayFactor) * 0.92);

    // Lighting intensities
    const weatherDim = this.weatherMode === 'rain' ? 0.65 : this.weatherMode === 'snow' ? 0.8 : 1.0;
    if (sunY >= -0.08) {
      this.sunLight.intensity = (0.35 + dayFactor * 1.15) * weatherDim;
      this.sunLight.color.set('#fff1cc').lerp(new THREE.Color('#ffad68'), twilight * 0.65);
      this.sunOffset.set(sunX * 55, Math.max(22, sunY * 72), 30);
    } else {
      // Soft moonlight at night so world stays readable and atmospheric
      this.sunLight.intensity = 0.42;
      this.sunLight.color.set('#8db4eb');
      this.sunOffset.set(-sunX * 45, 52, -25);
    }
    this.sunLight.position.set(playerX + this.sunOffset.x, playerY + this.sunOffset.y, playerZ + this.sunOffset.z);
    this.sunLight.target.position.set(playerX, playerY, playerZ);
    this.sunLight.target.updateMatrixWorld();

    this.hemiLight.intensity = 0.28 + dayFactor * 0.62 * weatherDim;
    this.hemiLight.color.set('#d8f0ff').lerp(new THREE.Color('#274066'), 1 - dayFactor);
    this.ambientLight.intensity = 0.14 + dayFactor * 0.16;

    // Gentle cloud drift
    this.cloudsGroup.position.x = playerX + ((performance.now() * 0.0018) % 60) - 30;
    this.cloudsGroup.position.z = playerZ;
    (this.cloudsGroup.children[0] as THREE.Group | undefined)?.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
        child.material.color.set('#ffffff').lerp(new THREE.Color('#1d2a3d'), (1 - dayFactor) * 0.72);
      }
    });

    // Update weather particles around player
    if (this.weatherPoints.visible) {
      this.weatherPoints.position.set(playerX, playerY - 8, playerZ);
      const attr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const fallSpeed = this.weatherMode === 'rain' ? 26 : 3.2;
      const drift = this.weatherMode === 'snow' ? Math.sin(performance.now() * 0.0012) * 1.4 : 2.0;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += drift * dt;
        arr[i + 1] -= fallSpeed * dt;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 28;
          arr[i] = (Math.random() - 0.5) * 44;
          arr[i + 2] = (Math.random() - 0.5) * 44;
        }
      }
      attr.needsUpdate = true;
    }
  }

  updateHeldLight(pos: { x: number; y: number; z: number }, colorHex: string | null, intensity: number): void {
    if (!colorHex || intensity <= 0) {
      this.heldLight.intensity = 0;
      return;
    }
    this.heldLight.position.set(pos.x, pos.y, pos.z);
    this.heldLight.color.set(colorHex);
    const flicker = 0.92 + Math.sin(performance.now() * 0.011) * 0.08;
    this.heldLight.intensity = intensity * flicker;
  }

  setTargetHighlight(pos: { x: number; y: number; z: number } | null, miningProgress = 0): void {
    if (!pos) {
      this.highlightBox.visible = false;
      this.crackOverlay.visible = false;
      return;
    }
    this.highlightBox.visible = true;
    this.highlightBox.position.set(pos.x + 0.5, pos.y + 0.5, pos.z + 0.5);
    if (miningProgress > 0.02 && this.crackTextures.length > 0) {
      const stage = Math.min(this.crackTextures.length - 1, Math.floor(miningProgress * this.crackTextures.length));
      if (stage !== this.activeCrackStage) {
        this.activeCrackStage = stage;
        const mat = this.crackOverlay.material as THREE.MeshBasicMaterial;
        mat.map = this.crackTextures[stage];
        mat.needsUpdate = true;
      }
      this.crackOverlay.visible = true;
      this.crackOverlay.position.set(pos.x + 0.5, pos.y + 0.5, pos.z + 0.5);
    } else {
      this.crackOverlay.visible = false;
    }
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  isShadowsEnabled(): boolean {
    return this.shadowEnabled;
  }

  dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
