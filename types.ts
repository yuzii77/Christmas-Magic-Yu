import React from 'react';

export enum AppState {
  LOADING = 'LOADING',
  READY = 'READY',
  ERROR = 'ERROR'
}

export enum HandGesture {
  NONE = 'NONE',
  OPEN_PALM = 'OPEN_PALM', // Scatter
  FIST = 'FIST', // Tree form
  PINCH = 'PINCH', // Interaction/Zoom
}

export interface ParticleData {
  // Scatter Position
  sx: number;
  sy: number;
  sz: number;
  // Tree Position
  tx: number;
  ty: number;
  tz: number;
  // Rotation and Scale
  rot: number;
  scale: number;
  // Color type (0: Green, 1: Red, 2: Gold)
  type: number; 
}

// MediaPipe global types injection
declare global {
  interface Window {
    Hands: any;
    Camera: any;
    drawConnectors: any;
    drawLandmarks: any;
    HAND_CONNECTIONS: any;
  }

  // Global JSX namespace augmentation
  namespace JSX {
    interface IntrinsicElements {
      // Three.js elements
      group: any;
      mesh: any;
      instancedMesh: any;
      primitive: any;
      meshStandardMaterial: any;
      meshBasicMaterial: any;
      meshPhysicalMaterial: any;
      shaderMaterial: any;
      pointLight: any;
      ambientLight: any;
      directionalLight: any;
      color: any;
      fog: any;
      planeGeometry: any;
      sphereGeometry: any;
      cylinderGeometry: any;
      coneGeometry: any;
      icosahedronGeometry: any;
      octahedronGeometry: any;
      circleGeometry: any;
      ringGeometry: any;

      // HTML elements
      div: any;
      span: any;
      h1: any;
      h2: any;
      p: any;
      button: any;
      input: any;
      video: any;
      canvas: any;

      // SVG elements
      svg: any;
      path: any;
      rect: any;
      line: any;
      polyline: any;
      circle: any;
    }
  }
}