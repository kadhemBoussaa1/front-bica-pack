import { Injectable, NgZone } from '@angular/core';
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

@Injectable({
  providedIn: 'root'
})
export class ThreeSceneService {
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private labelRenderer!: CSS2DRenderer;
  private controls: any;
  private animationId?: number;

  constructor(private ngZone: NgZone) {}

  initScene(canvas: HTMLCanvasElement, OrbitControls: any): void {
    console.log('🚀 Initializing Three.js scene...');
    
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf5f5f5);

    const aspect = canvas.clientWidth / canvas.clientHeight;
    this.camera = new THREE.PerspectiveCamera(35, aspect, 0.1, 1000);
    this.camera.position.set(60, 50, 60);
    this.camera.lookAt(0, 15, 0);

    // --- WEBGL RENDERER ---
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;

    // --- CSS2D RENDERER (for labels) ---
    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0px';
    canvas.parentElement?.appendChild(this.labelRenderer.domElement);

    // Orbit controls
    this.controls = new OrbitControls(this.camera, this.labelRenderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 15, 0);
    this.controls.update();

    this.setupLighting();
    this.addGroundGrid();
    this.animate();

    console.log('✅ Three.js scene initialized');
  }

  private setupLighting(): void {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));

    const mainLight = new THREE.DirectionalLight(0xffffff, 0.8);
    mainLight.position.set(10, 20, 10);
    mainLight.castShadow = true;
    this.scene.add(mainLight);
  }

  private addGroundGrid(): void {
    this.scene.add(new THREE.GridHelper(100, 20, 0xcccccc, 0xe0e0e0));
  }

  private animate(): void {
    this.ngZone.runOutsideAngular(() => {
      const loop = () => {
        this.animationId = requestAnimationFrame(loop);

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.labelRenderer.render(this.scene, this.camera);
      };
      loop();
    });
  }

  addToScene(object: THREE.Object3D): void {
    this.scene.add(object);
  }

  removeFromScene(object: THREE.Object3D): void {
    this.scene.remove(object);
  }

  onWindowResize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
    this.labelRenderer.setSize(width, height);
  }

  resetCamera(): void {
    this.camera.position.set(60, 50, 60);
    this.controls.target.set(0, 15, 0);
    this.controls.update();
  }

  dispose(): void {
    cancelAnimationFrame(this.animationId || 0);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
