// Complete sac-geometrie.service.ts with handles

import { Injectable } from '@angular/core';
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BagDimensions } from '../../../models/sac-dimension.interface';

@Injectable({
  providedIn: 'root'
})
export class SacGeometrieService {

  // ============================================================
  // PUBLIC API
  // ============================================================

  createBagMesh(dim: BagDimensions): THREE.Group {
    const W = dim.largeur;    // front width
    const H = dim.longueur;   // height
    const G = dim.soufflet;   // total depth

    const mat = this.createKraftMaterial();

    const construction = new THREE.Group();

    this.buildFront(construction, W, H, G, mat);
    this.buildBack(construction, W, H, G, mat);
    this.buildBottom(construction, W, G, mat);
    this.buildSideGussets(construction, W, H, G, mat);

    const welded = this.weld(construction, mat);

    const final = new THREE.Group();
    final.add(welded);

    // Add handles
    const handles = this.createHandles(W, H, G);
    final.add(handles);

    return final;
  }

  // dimension helpers used by viewer
  createDimensionHelpers(dim: BagDimensions): THREE.Group {
    const helpers = new THREE.Group();
    const color = 0xff6600;

    const W = dim.largeur;
    const H = dim.longueur;
    const G = dim.soufflet;

    // WIDTH
    helpers.add(this.createLine(
      new THREE.Vector3(-W / 2, H + 8, 0),
      new THREE.Vector3(W / 2, H + 8, 0),
      color
    ));
    helpers.add(this.createLabel(`Width (${W} cm)`, new THREE.Vector3(0, H + 10, 0)));

    // HEIGHT
    helpers.add(this.createLine(
      new THREE.Vector3(-W / 2 - 8, 0, 0),
      new THREE.Vector3(-W / 2 - 8, H, 0),
      color
    ));
    helpers.add(this.createLabel(`Height (${H} cm)`, new THREE.Vector3(-W / 2 - 10, H / 2, 0)));

    // GUSSET
    helpers.add(this.createLine(
      new THREE.Vector3(W / 2 + 8, H / 2, -G / 2),
      new THREE.Vector3(W / 2 + 8, H / 2,  G / 2),
      color
    ));
    helpers.add(this.createLabel(`Gusset (${G} cm)`, new THREE.Vector3(W / 2 + 10, H / 2, 0)));

    return helpers;
  }

  // ============================================================
  // PANELS
  // ============================================================

  private buildFront(group: THREE.Group, W: number, H: number, G: number, mat: THREE.Material) {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0);
    s.lineTo(W / 2, 0);
    s.lineTo(W / 2, H);
    s.lineTo(-W / 2, H);
    s.closePath();

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
    mesh.position.z = G / 2;
    group.add(mesh);
  }

  private buildBack(group: THREE.Group, W: number, H: number, G: number, mat: THREE.Material) {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0);
    s.lineTo(W / 2, 0);
    s.lineTo(W / 2, H);
    s.lineTo(-W / 2, H);
    s.closePath();

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
    mesh.rotation.y = Math.PI;
    mesh.position.z = -G / 2;
    group.add(mesh);
  }

  private buildBottom(group: THREE.Group, W: number, G: number, mat: THREE.Material) {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, -G / 2);
    s.lineTo(W / 2, -G / 2);
    s.lineTo(W / 2,  G / 2);
    s.lineTo(-W / 2,  G / 2);
    s.closePath();

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0;
    group.add(mesh);
  }

  private buildSideGussets(
    group: THREE.Group,
    W: number,
    H: number,
    G: number,
    mat: THREE.Material
  ) {
    const halfW = W / 2;
    const halfG = G / 2;

    const triH = Math.min(H * 0.15, G * 0.4);
    const insetAmount = halfG * 0.3;

    const points: THREE.Vector3[] = [];
    
    const bottomCenter = new THREE.Vector3(-halfW, 0, 0);
    const bottomFront = new THREE.Vector3(-halfW, triH, halfG);
    const bottomBack = new THREE.Vector3(-halfW, triH, -halfG);
    const topFront = new THREE.Vector3(-halfW, H, halfG);
    const topBack = new THREE.Vector3(-halfW, H, -halfG);
    const bottomInnerFront = new THREE.Vector3(-halfW + insetAmount, triH, halfG - insetAmount);
    const bottomInnerBack = new THREE.Vector3(-halfW + insetAmount, triH, -halfG + insetAmount);
    const topInnerFront = new THREE.Vector3(-halfW + insetAmount, H, halfG - insetAmount);
    const topInnerBack = new THREE.Vector3(-halfW + insetAmount, H, -halfG + insetAmount);

    const leftGussetGeom = new THREE.BufferGeometry();
    const vertices: number[] = [];
    
    vertices.push(
      bottomCenter.x, bottomCenter.y, bottomCenter.z,
      bottomFront.x, bottomFront.y, bottomFront.z,
      bottomInnerFront.x, bottomInnerFront.y, bottomInnerFront.z
    );
    
    vertices.push(
      bottomFront.x, bottomFront.y, bottomFront.z,
      topFront.x, topFront.y, topFront.z,
      topInnerFront.x, topInnerFront.y, topInnerFront.z
    );
    vertices.push(
      bottomFront.x, bottomFront.y, bottomFront.z,
      topInnerFront.x, topInnerFront.y, topInnerFront.z,
      bottomInnerFront.x, bottomInnerFront.y, bottomInnerFront.z
    );
    
    vertices.push(
      bottomCenter.x, bottomCenter.y, bottomCenter.z,
      bottomInnerBack.x, bottomInnerBack.y, bottomInnerBack.z,
      bottomBack.x, bottomBack.y, bottomBack.z
    );
    
    vertices.push(
      bottomBack.x, bottomBack.y, bottomBack.z,
      bottomInnerBack.x, bottomInnerBack.y, bottomInnerBack.z,
      topInnerBack.x, topInnerBack.y, topInnerBack.z
    );
    vertices.push(
      bottomBack.x, bottomBack.y, bottomBack.z,
      topInnerBack.x, topInnerBack.y, topInnerBack.z,
      topBack.x, topBack.y, topBack.z
    );
    
    vertices.push(
      bottomInnerFront.x, bottomInnerFront.y, bottomInnerFront.z,
      bottomInnerBack.x, bottomInnerBack.y, bottomInnerBack.z,
      topInnerBack.x, topInnerBack.y, topInnerBack.z
    );
    vertices.push(
      bottomInnerFront.x, bottomInnerFront.y, bottomInnerFront.z,
      topInnerBack.x, topInnerBack.y, topInnerBack.z,
      topInnerFront.x, topInnerFront.y, topInnerFront.z
    );

    leftGussetGeom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    leftGussetGeom.computeVertexNormals();
    
    const leftGusset = new THREE.Mesh(leftGussetGeom, mat);
    group.add(leftGusset);

    const rightGussetGeom = new THREE.BufferGeometry();
    const rightVertices: number[] = [];
    
    for (let i = 0; i < vertices.length; i += 3) {
      rightVertices.push(
        -vertices[i],
        vertices[i + 1],
        vertices[i + 2]
      );
    }
    
    rightGussetGeom.setAttribute('position', new THREE.Float32BufferAttribute(rightVertices, 3));
    rightGussetGeom.computeVertexNormals();
    
    const rightGusset = new THREE.Mesh(rightGussetGeom, mat);
    group.add(rightGusset);
  }

  // ============================================================
  // HANDLES
  // ============================================================

  private createHandles(W: number, H: number, G: number): THREE.Group {
    const handlesGroup = new THREE.Group();

    // Handle parameters
    const ropeRadius = 0.3;            // Thickness of rope
    const handleHeight = H * 0.3;      // How high the handle arcs above bag
    const handleWidth = W * 0.4;       // Width between attachment points

    // Rope material (brown twisted rope look)
    const ropeMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,  // Saddle brown
      roughness: 0.9,
      metalness: 0.0
    });

    // Create front handle - attached directly to FRONT face
    const frontHandle = this.createSingleHandle(
      handleWidth,
      handleHeight,
      ropeRadius,
      ropeMaterial
    );
    frontHandle.position.set(0, H, G / 2);  // Exactly at front face
    handlesGroup.add(frontHandle);

    // Create back handle - attached directly to BACK face
    const backHandle = this.createSingleHandle(
      handleWidth,
      handleHeight,
      ropeRadius,
      ropeMaterial
    );
    backHandle.position.set(0, H, -G / 2);  // Exactly at back face
    handlesGroup.add(backHandle);

    return handlesGroup;
  }

  private createSingleHandle(
    width: number,
    height: number,
    radius: number,
    material: THREE.Material
  ): THREE.Group {
    const handleGroup = new THREE.Group();

    // Create the curved path for the handle
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-width / 2, 0, 0),      // Left attachment
      new THREE.Vector3(0, height, 0),           // Peak of handle
      new THREE.Vector3(width / 2, 0, 0)         // Right attachment
    );

    // Create tube geometry along the curve
    const tubeGeometry = new THREE.TubeGeometry(
      curve,
      32,      // segments along the curve
      radius,  // radius of tube
      8,       // radial segments
      false    // not closed
    );

    const handleMesh = new THREE.Mesh(tubeGeometry, material);
    handleGroup.add(handleMesh);

    // Add small attachment cylinders at both ends
    const attachmentGeometry = new THREE.CylinderGeometry(
      radius * 1.5,  // slightly wider
      radius * 1.5,
      radius * 3,    // short cylinder
      8
    );

    // Left attachment
    const leftAttachment = new THREE.Mesh(attachmentGeometry, material);
    leftAttachment.position.set(-width / 2, 0, 0);
    leftAttachment.rotation.x = Math.PI / 2;
    handleGroup.add(leftAttachment);

    // Right attachment
    const rightAttachment = new THREE.Mesh(attachmentGeometry, material);
    rightAttachment.position.set(width / 2, 0, 0);
    rightAttachment.rotation.x = Math.PI / 2;
    handleGroup.add(rightAttachment);

    return handleGroup;
  }

  // ============================================================
  // WELDING
  // ============================================================

  private weld(root: THREE.Group, mat: THREE.Material): THREE.Mesh {
    const geoms: THREE.BufferGeometry[] = [];

    root.updateMatrixWorld(true);

    root.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        let g = obj.geometry.clone();
        g.applyMatrix4(obj.matrixWorld);

        if (g.index) g = g.toNonIndexed();
        if (!g.getAttribute('normal')) g.computeVertexNormals();
        if (!g.getAttribute('uv')) {
          const pos = g.getAttribute('position');
          const uv = new Float32Array(pos.count * 2);
          g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        }

        geoms.push(g);
      }
    });

    if (geoms.length === 0) return new THREE.Mesh(new THREE.BufferGeometry(), mat);

    let merged = mergeGeometries(geoms, false);
    merged = mergeVertices(merged);
    merged.computeVertexNormals();
    merged.computeBoundingBox();
    merged.computeBoundingSphere();

    return new THREE.Mesh(merged, mat);
  }

  // ============================================================
  // HELPERS
  // ============================================================

  private createLabel(text: string, pos: THREE.Vector3): CSS2DObject {
    const div = document.createElement('div');
    div.textContent = text;
    div.style.padding = '4px 8px';
    div.style.background = 'rgba(0,0,0,0.75)';
    div.style.color = 'white';
    div.style.fontSize = '12px';
    div.style.borderRadius = '4px';
    div.style.whiteSpace = 'nowrap';

    const label = new CSS2DObject(div);
    label.position.copy(pos);
    return label;
  }

  private createLine(a: THREE.Vector3, b: THREE.Vector3, color: number): THREE.Line {
    const geom = new THREE.BufferGeometry().setFromPoints([a, b]);
    return new THREE.Line(geom, new THREE.LineBasicMaterial({ color }));
  }

  private createKraftMaterial() {
    return new THREE.MeshStandardMaterial({
      color: 0xD4A574,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
  }
}