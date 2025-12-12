import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ParticleData } from '../types';

const COUNT = 4000; 
const RADIUS = 45; // Significantly increased scatter radius to reduce density when scattered
const TREE_HEIGHT = 28; 
const TREE_BASE_RADIUS = 11; 

interface Props {
  formationFactor: number;
}

const ParticleMesh = ({ type, data, formationFactor }: { type: number, data: ParticleData[], formationFactor: number }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const tempObject = new THREE.Object3D();
  const tempColor = new THREE.Color();

  // 1. Simplified Snowflake Geometry (Type 2)
  const snowflakeGeometry = useMemo(() => {
    if (type !== 2) return null;
    
    const shape = new THREE.Shape();
    // Simplified to 6 points (classic hex shape)
    const points = 6;
    const outerRadius = 0.22;
    const innerRadius = 0.10;
    
    for (let i = 0; i < points * 2; i++) {
        const angle = (i / (points * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    
    // Extrude thinner, no bevel for cleaner look
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
    geo.center(); 
    return geo;
  }, [type]);

  // 2. 4-Point Star Geometry (Type 5 & 6) - Replaces Heart
  const star4Geometry = useMemo(() => {
    if (type !== 5 && type !== 6) return null;

    const shape = new THREE.Shape();
    const points = 4;
    // Slightly larger scale to match previous presence
    const outerRadius = 0.25; 
    const innerRadius = 0.08; // Deep inset for sharp 4-point star
    
    for (let i = 0; i < points * 2; i++) {
        const angle = (i / (points * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
    geo.center();
    return geo;
  }, [type]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const time = state.clock.getElapsedTime();

    // Special behavior for 4-point stars (Type 5 & 6) when scattered: Scale them up
    let scatterBoost = 1.0;
    if (type === 5 || type === 6) {
        // formationFactor 0 = Scattered. formationFactor 1 = Tree.
        // We want boost when formationFactor is near 0.
        // Lerp from 1.5 (Scattered) to 1.0 (Tree)
        scatterBoost = THREE.MathUtils.lerp(1.5, 1.0, formationFactor);
    }

    data.forEach((d, i) => {
      // Interpolate Position
      const floatX = Math.sin(time + d.sx) * 0.2 * (1 - formationFactor);
      const floatY = Math.cos(time * 0.8 + d.sy) * 0.2 * (1 - formationFactor);
      const floatZ = Math.sin(time * 0.5 + d.sz) * 0.2 * (1 - formationFactor);

      const x = THREE.MathUtils.lerp(d.sx + floatX, d.tx, formationFactor);
      const y = THREE.MathUtils.lerp(d.sy + floatY, d.ty, formationFactor);
      const z = THREE.MathUtils.lerp(d.sz + floatZ, d.tz, formationFactor);

      tempObject.position.set(x, y, z);
      
      // Rotate
      tempObject.rotation.set(d.rot + time * 0.2, d.rot + time * 0.2, d.rot);
      
      // Scale logic
      let s = d.scale * (1 + 0.3 * Math.sin(time * 3 + i));
      
      // Apply scatter boost for stars
      if (type === 5 || type === 6) {
          s *= scatterBoost;
      }

      tempObject.scale.set(s, s, s);

      tempObject.updateMatrix();
      meshRef.current!.setMatrixAt(i, tempObject.matrix);

      // Colors 
      if (type === 0) tempColor.set('#FFB7C5'); // Sakura Pink Crystal
      if (type === 1) tempColor.set('#FFD700'); // Gold Star
      if (type === 2) tempColor.set('#FFF0F5'); // Lavender Blush / Pinkish White Snowflake
      if (type === 3) tempColor.set('#FFFFFF'); // Snow Dust (Pure White)
      if (type === 4) tempColor.set('#FFFFFF'); // Shining White Snow Crystal
      if (type === 5) tempColor.set('#FFFACD'); // Light Yellow (LemonChiffon) - Matte
      if (type === 6) tempColor.set('#FFFFE0'); // Light Yellow - Shiny

      meshRef.current!.setColorAt(i, tempColor);
    });
    
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  // Select Geometry based on type
  let geometryElement;
  if (type === 0 || type === 4) {
      // Crystal/Ornament: Icosahedron (Shared by Pink and Shining White)
      geometryElement = <icosahedronGeometry args={[0.18, 0]} />; 
  }
  else if (type === 1) {
      // Star: Octahedron
      geometryElement = <octahedronGeometry args={[0.22, 0]} />;
  }
  else if (type === 2) {
      // Snowflake: Custom Extruded
      geometryElement = <primitive object={snowflakeGeometry} attach="geometry" />;
  }
  else if (type === 5 || type === 6) {
      // 4-Point Star: Custom Extruded
      geometryElement = <primitive object={star4Geometry} attach="geometry" />;
  }
  else {
      // Type 3: Simple Snow Dust (Small Sphere)
      geometryElement = <sphereGeometry args={[0.06, 8, 8]} />;
  }

  // Material Settings
  let emissiveColor = '#000000';
  let emissiveIntensity = 0;
  let roughness = 0.5;
  let metalness = 0.5;

  if (type === 0) { // Crystal (Pink)
      metalness = 0.5;
      roughness = 0.1;
      emissiveColor = '#FFB7C5'; // Pink Glow
      emissiveIntensity = 0.4;
  }
  if (type === 1) { // Gold
      metalness = 1.0;
      roughness = 0.2;
      emissiveColor = '#FFD700';
      emissiveIntensity = 0.8;
  }
  if (type === 2) { // Snowflake (White/Pink Shiny)
      metalness = 0.9; 
      roughness = 0.1;
      emissiveColor = '#FFF0F5'; // Pinkish white glow
      emissiveIntensity = 0.8; 
  }
  if (type === 3) { // Snow Dust
      metalness = 0.1;
      roughness = 0.9;
      emissiveColor = '#FFFFFF';
      emissiveIntensity = 0.5;
  }
  if (type === 4) { // Shining White Snow Crystal
      metalness = 0.9;
      roughness = 0.05; // Very smooth
      emissiveColor = '#FFFFFF';
      emissiveIntensity = 1.2; // Extra shining
  }
  if (type === 5) { // 4-Point Star (Light Yellow - Soft)
      metalness = 0.5;
      roughness = 0.3;
      emissiveColor = '#FFFFE0'; 
      emissiveIntensity = 0.5;
  }
  if (type === 6) { // 4-Point Star (SHINY)
      metalness = 1.0;
      roughness = 0.0; // Mirror like
      emissiveColor = '#FFFFF0'; // Ivory glow
      emissiveIntensity = 2.0; // High glow
  }

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, data.length]}>
      {geometryElement}
      <meshStandardMaterial 
        toneMapped={false}
        roughness={roughness}
        metalness={metalness}
        emissive={emissiveColor}
        emissiveIntensity={emissiveIntensity}
      />
    </instancedMesh>
  );
};

const TreeParticles: React.FC<Props> = ({ formationFactor }) => {
  const { type0, type1, type2, type3, type4, type5, type6 } = useMemo(() => {
    const t0: ParticleData[] = [];
    const t1: ParticleData[] = [];
    const t2: ParticleData[] = [];
    const t3: ParticleData[] = [];
    const t4: ParticleData[] = [];
    const t5: ParticleData[] = [];
    const t6: ParticleData[] = [];

    for (let i = 0; i < COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = Math.cbrt(Math.random()) * RADIUS;
      
      const sx = r * Math.sin(phi) * Math.cos(theta);
      const sy = r * Math.sin(phi) * Math.sin(theta);
      const sz = r * Math.cos(phi);

      const hNorm = Math.random(); 
      const ty = (hNorm * TREE_HEIGHT) - (TREE_HEIGHT / 2);
      const coneR = TREE_BASE_RADIUS * (1 - hNorm);
      const angle = Math.random() * Math.PI * 2;
      
      const tx = coneR * Math.cos(angle);
      const tz = coneR * Math.sin(angle);

      // Distribution Logic
      const rand = Math.random();
      let type = 3;
      
      // Type distribution strategy:
      // REDUCED Star Probabilities by ~20%
      if (rand < 0.10) { // Reduced from 0.12 (Gold Star)
          type = 1; 
      } else if (rand < 0.50) { // Shifted threshold to accommodate change
          // Ornaments block
          const subRand = Math.random();
          // Reduced from 0.32 to 0.25 (4-Point Stars)
          if (subRand < 0.25) { 
             type = 5; // 4-Point Star
             if (Math.random() < 0.5) {
                 type = 6;
             }
          } else if (subRand < 0.7) {
             type = 4; // Shining White 
          } else {
             type = 0; // Pink Crystal 
          }
      } else if (rand < 0.85) { 
          type = 2; // Snowflakes
      } else {
          type = 3; // Snow Dust
      }
      
      // Determine Scale
      let scale = 0.8 + Math.random() * 1.5;
      
      // Vary 4-Point Star Size significantly
      if (type === 5 || type === 6) {
          // Range: 0.5 to 2.5
          scale = 0.5 + Math.random() * 2.0; 
      }
      
      const pData = {
        sx, sy, sz,
        tx, ty, tz,
        rot: Math.random() * Math.PI,
        scale, 
        type
      };

      if (type === 0) t0.push(pData);
      else if (type === 1) t1.push(pData);
      else if (type === 2) t2.push(pData);
      else if (type === 3) t3.push(pData);
      else if (type === 4) t4.push(pData);
      else if (type === 5) t5.push(pData);
      else if (type === 6) t6.push(pData);
    }
    return { type0: t0, type1: t1, type2: t2, type3: t3, type4: t4, type5: t5, type6: t6 };
  }, []);

  return (
    <group>
      <ParticleMesh type={0} data={type0} formationFactor={formationFactor} />
      <ParticleMesh type={1} data={type1} formationFactor={formationFactor} />
      <ParticleMesh type={2} data={type2} formationFactor={formationFactor} />
      <ParticleMesh type={3} data={type3} formationFactor={formationFactor} />
      <ParticleMesh type={4} data={type4} formationFactor={formationFactor} />
      <ParticleMesh type={5} data={type5} formationFactor={formationFactor} />
      <ParticleMesh type={6} data={type6} formationFactor={formationFactor} />
    </group>
  );
};

export default TreeParticles;