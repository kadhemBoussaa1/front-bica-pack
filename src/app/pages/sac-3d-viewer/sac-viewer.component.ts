import { 
  Component, 
  OnInit, 
  OnDestroy, 
  AfterViewInit, 
  Input, 
  ViewChild, 
  ElementRef,
  SimpleChanges,
  OnChanges
} from '@angular/core';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import * as THREE from 'three';

// Import OrbitControls
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { BagDimensions, DEFAULT_BAG_DIMENSIONS } from '../../models/sac-dimension.interface';
import { SacGeometrieService } from './services/sac-geometrie.service';
import { ThreeSceneService } from './services/three-scene.service';

@Component({
  selector: 'app-bag-viewer-3d',
  templateUrl: './sac-viewer.component.html',
  styleUrls: ['./sac-viewer.component.scss']
})
export class SacViewerComponent implements OnInit, AfterViewInit, OnDestroy, OnChanges {
  @ViewChild('canvas3d', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  
  @Input() dimensions: BagDimensions = DEFAULT_BAG_DIMENSIONS;
  @Input() showDimensions: boolean = false;
  @Input() autoUpdate: boolean = true;

  private currentBagMesh?: THREE.Group;
  private dimensionHelpers?: THREE.Group;
  private dimensionsSubject = new Subject<BagDimensions>();
  private resizeObserver?: ResizeObserver;

  isLoading = false;
  errorMessage = '';

  constructor(
    private sacGeometrie: SacGeometrieService,
    private sceneService: ThreeSceneService
  ) {}

  ngOnInit(): void {
    
    // Setup debounced dimension updates (300ms delay)
    this.dimensionsSubject
      .pipe(
        debounceTime(0),
        distinctUntilChanged((prev, curr) => this.areDimensionsEqual(prev, curr))
      )
      .subscribe(dims => {
        this.updateBagMesh(dims);
      });
  }

  ngAfterViewInit(): void {
    
    // Initialize Three.js scene
    setTimeout(() => {
      this.initThreeScene();
      
      // Setup resize observer
      this.setupResizeObserver();
      
      // Create initial bag
      console.log('🎒 Creating initial bag');
      this.updateBagMesh(this.dimensions);
    }, 100);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['dimensions'] && !changes['dimensions'].firstChange) {
      this.dimensionsSubject.next(this.dimensions);
    }

    if (changes['showDimensions'] && !changes['showDimensions'].firstChange) {
      this.toggleDimensionHelpers(this.showDimensions);
    }
  }

  ngOnDestroy(): void {
    console.log('🎨 SacViewerComponent ngOnDestroy');
    this.dimensionsSubject.complete();
    
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    
    this.sceneService.dispose();
  }

  /**
   * Initialize Three.js scene
   */
  private initThreeScene(): void {
    try {
      console.log('🚀 Initializing Three.js scene...');
      const canvas = this.canvasRef.nativeElement;
      
      if (!canvas) {
        console.error('❌ Canvas not found!');
        this.errorMessage = 'Canvas element introuvable';
        return;
      }
      
      console.log('✅ Canvas dimensions:', canvas.clientWidth, 'x', canvas.clientHeight);
      
      this.sceneService.initScene(canvas, OrbitControls);
      console.log('✅ Three.js scene initialized');
      this.errorMessage = '';
    } catch (error) {
      console.error('❌ Three.js init error:', error);
      this.errorMessage = 'Erreur initialisation 3D: ' + (error as Error).message;
    }
  }

  /**
   * Update bag mesh
   */
  private updateBagMesh(dims: BagDimensions): void {
    console.log('🎒 updateBagMesh called');
    
    if (!this.isValidDimensions(dims)) {
      console.warn('⚠️ Invalid dimensions');
      return;
    }

    this.isLoading = true;

    try {
      // Remove old mesh
      if (this.currentBagMesh) {
        console.log('🗑️ Removing old mesh');
        this.sceneService.removeFromScene(this.currentBagMesh);
      }

      // Create new mesh
      console.log('🏗️ Creating new bag mesh');
      this.currentBagMesh = this.sacGeometrie.createBagMesh(dims);
      
      // Enable shadows
      this.currentBagMesh.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      // Add to scene
      console.log('➕ Adding to scene');
      this.sceneService.addToScene(this.currentBagMesh);

      // Update helpers
      if (this.showDimensions) {
        this.updateDimensionHelpers(dims);
      }

      console.log('✅ Bag mesh updated');
      this.errorMessage = '';
    } catch (error) {
      console.error('❌ Update error:', error);
      this.errorMessage = 'Erreur création sac: ' + (error as Error).message;
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Update dimension helpers
   */
private updateDimensionHelpers(dims: BagDimensions): void {
  if (this.dimensionHelpers) {

    this.dimensionHelpers.traverse(obj => {
      if ('element' in obj) {
        (obj as any).element.remove();  
      }
    });

    this.sceneService.removeFromScene(this.dimensionHelpers);
    this.dimensionHelpers = undefined;
  }

  this.dimensionHelpers = this.sacGeometrie.createDimensionHelpers(dims);

  this.sceneService.addToScene(this.dimensionHelpers);
}

  /**
   * Toggle dimension helpers
   */
  private toggleDimensionHelpers(show: boolean): void {
    if (show && !this.dimensionHelpers) {
      this.updateDimensionHelpers(this.dimensions);
    } else if (!show && this.dimensionHelpers) {
      this.sceneService.removeFromScene(this.dimensionHelpers);
      this.dimensionHelpers = undefined;
    }
  }

  /**
   * Setup resize observer
   */
  private setupResizeObserver(): void {
    const canvas = this.canvasRef.nativeElement;
    const container = canvas.parentElement;

    if (!container) {
      console.warn('⚠️ Container not found');
      return;
    }

    console.log('👀 Setting up resize observer');
    this.resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        this.sceneService.onWindowResize(width, height);
      }
    });

    this.resizeObserver.observe(container);
  }

  /**
   * Validate dimensions
   */
  private isValidDimensions(dims: BagDimensions): boolean {
    return dims.largeur > 0 && 
           dims.longueur > 0 && 
           dims.soufflet >= 0 &&
           dims.grammage > 0;
  }

  /**
   * Compare dimensions
   */
  private areDimensionsEqual(a: BagDimensions, b: BagDimensions): boolean {
    return a.largeur === b.largeur &&
           a.longueur === b.longueur &&
           a.soufflet === b.soufflet &&
           a.pliL === b.pliL &&
           a.pliW === b.pliW &&
           a.grammage === b.grammage &&
           a.typeSac === b.typeSac;
  }

  /**
   * Reset camera
   */
  resetCamera(): void {
    console.log('📷 Resetting camera');
    this.sceneService.resetCamera();
  }

  /**
   * Manual refresh
   */
  refresh(): void {
    console.log('🔄 Manual refresh');
    this.updateBagMesh(this.dimensions);
  }
}