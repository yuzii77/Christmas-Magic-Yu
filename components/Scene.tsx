import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sparkles, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useStore } from '../store';
import { HandGesture } from '../types';
import TreeParticles from './TreeParticles';
import FloatingPhotos from './FloatingPhotos';
import { FantasyCreatures } from './FantasyCreatures';

const GenerateSnowTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#FFFFFF'; // Pure White base
    context.fillRect(0, 0, 512, 512);
    
    // Subtle Neutral Noise (Clean White Look)
    for (let i = 0; i < 50000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const alpha = Math.random() * 0.05;
      context.fillStyle = `rgba(200, 200, 200, ${alpha})`; // Neutral gray noise
      context.fillRect(x, y, 2, 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(20, 20);
  return texture;
};

// New Texture for the Lake (Glossy Ice Look)
const GenerateIceTexture = () => {
  const width = 1024;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  
  if (context) {
    const centerX = width / 2;
    const centerY = height / 2;

    // 1. Gradient Background (Depth) - Replaces solid fill
    const grad = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, width / 1.4);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.4, '#FFF5F8'); // Soft Pink
    grad.addColorStop(1, '#FFE4E1');   // Slightly deeper pink at edges
    context.fillStyle = grad;
    context.fillRect(0, 0, width, height);
    
    // Helper for distance
    const distFromCenter = (x: number, y: number) => {
        return Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
    };

    // 2. Soft Snow Dusting (Edge only) - Smoother
    context.fillStyle = 'rgba(255, 255, 255, 0.6)';
    for (let i = 0; i < 80; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const dist = distFromCenter(x, y);
        
        if (dist > 300) { 
            const r = 10 + Math.random() * 40;
            context.beginPath();
            context.arc(x, y, r, 0, Math.PI * 2);
            context.fill();
        }
    }

    // 3. Ice Scratches - Pure White lines, varying opacity
    // Removed grey strokes to avoid concrete look
    context.lineWidth = 1.5;
    for(let i=0; i<60; i++) {
       const x = Math.random() * width;
       const y = Math.random() * height;
       if (distFromCenter(x, y) > 150) {
           context.beginPath();
           context.moveTo(x, y);
           const len = 30 + Math.random() * 50;
           const angle = Math.random() * Math.PI * 2;
           context.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
           context.strokeStyle = `rgba(255, 255, 255, ${0.2 + Math.random() * 0.4})`;
           context.stroke();
       }
    }

    // 4. Removed the heavy noise loop.
    // Replaced with very subtle large highlights for gloss
    context.fillStyle = 'rgba(255, 255, 255, 0.1)'; 
    for (let i = 0; i < 20; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const r = 50 + Math.random() * 100;
        context.beginPath();
        context.arc(x, y, r, 0, Math.PI * 2);
        context.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(1, 1); 
  return texture;
};

// Custom 3D Star Geometry Generator (Puffy Star)
const createStarGeometry = (innerRadius: number, outerRadius: number, depth: number) => {
  const vertices = [];
  const indices = [];
  const numPoints = 5;

  // 0: Center Front
  vertices.push(0, 0, depth);
  // 1: Center Back
  vertices.push(0, 0, -depth);

  // Perimeter points (on Z=0 plane)
  // 2..11
  for (let i = 0; i < numPoints * 2; i++) {
    const angle = (i / (numPoints * 2)) * Math.PI * 2 - Math.PI / 2; // -PI/2 to point up
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    vertices.push(x, y, 0);
  }

  const perimeterStart = 2;
  const numPerimeter = numPoints * 2;

  for (let i = 0; i < numPerimeter; i++) {
    const current = perimeterStart + i;
    const next = perimeterStart + ((i + 1) % numPerimeter);

    // Front Faces (Center Front -> Current -> Next)
    indices.push(0, current, next);
    
    // Back Faces (Center Back -> Next -> Current) - Reverse winding for back
    indices.push(1, next, current);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

const TopStar: React.FC<{ formationFactor: number }> = ({ formationFactor }) => {
  const ref = useRef<THREE.Group>(null);
  
  // Create geometry once
  const starGeometry = useMemo(() => {
      // Outer 1.8, Inner 0.8, Depth 0.6 for a puffy 3D star
      return createStarGeometry(0.8, 1.8, 0.6);
  }, []);

  useFrame((state) => {
    if (ref.current) {
      const time = state.clock.getElapsedTime();
      // Spin
      ref.current.rotation.y = time * 0.8;
      // Bob
      // Adjusted height to sit on top of new tree (Height 28 -> Top at 14)
      ref.current.position.y = 14.8 + Math.sin(time * 1.5) * 0.15;

      // Scale: 0 when Scattered (factor 0), 1 when Tree (factor 1)
      const targetScale = formationFactor; 
      const currentScale = ref.current.scale.x;
      const nextScale = THREE.MathUtils.lerp(currentScale, targetScale, 0.1);
      
      // Prevent 0 scale rendering issues
      if (nextScale < 0.001) {
          ref.current.visible = false;
          ref.current.scale.setScalar(0.001);
      } else {
          ref.current.visible = true;
          ref.current.scale.setScalar(nextScale);
      }
    }
  });

  return (
    <group ref={ref} position={[0, 14.8, 0]}>
      <mesh geometry={starGeometry}>
        <meshStandardMaterial 
            color="#FFD700" 
            emissive="#FFD700" 
            emissiveIntensity={0.8} 
            roughness={0.2}
            metalness={0.8}
            toneMapped={false}
        />
      </mesh>
      {/* Outer Glow Halo */}
      <mesh scale={[1.2, 1.2, 1.2]}>
         <sphereGeometry args={[1.5, 16, 16]} />
         <meshBasicMaterial color="#FFA500" transparent opacity={0.15} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

const PineTree: React.FC<{ x: number; y: number; z: number; scale: number }> = ({ x, y, z, scale }) => {
  const layers = [
    { y: 1.0, r: 1.8, h: 1.5 },
    { y: 1.8, r: 1.6, h: 1.5 },
    { y: 2.6, r: 1.4, h: 1.4 },
    { y: 3.4, r: 1.1, h: 1.4 },
    { y: 4.1, r: 0.8, h: 1.3 },
    { y: 4.7, r: 0.4, h: 1.0 },
  ];

  return (
    <group position={[x, y, z]} scale={[scale, scale, scale]}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.2, 0.4, 2]} />
        <meshStandardMaterial color="#3d201d" />
      </mesh>
      {layers.map((l, i) => (
        <mesh key={i} position={[0, l.y, 0]} castShadow>
          <coneGeometry args={[l.r, l.h, 16]} />
          {/* Restored to White */}
          <meshStandardMaterial color="#FFFFFF" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

const ForestStringLights: React.FC<{ trees: any[] }> = ({ trees }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { lightPositions, lightColors } = useMemo(() => {
    const positions: THREE.Vector3[] = [];
    const colors: THREE.Color[] = [];
    const tempColor = new THREE.Color();

    // Naive connection strategy
    const connections: [number, number][] = [];
    
    // Create connections between nearby trees
    for (let i = 0; i < trees.length; i++) {
        const neighbors = [];
        for (let j = i + 1; j < trees.length; j++) {
             const d = Math.sqrt(Math.pow(trees[i].x - trees[j].x, 2) + Math.pow(trees[i].z - trees[j].z, 2));
             // Connect trees within range, but not too close or too far
             if (d < 25) { 
                 neighbors.push({ idx: j, dist: d });
             }
        }
        neighbors.sort((a, b) => a.dist - b.dist);
        
        // Take closest 2 to form chains
        for (let k = 0; k < Math.min(2, neighbors.length); k++) {
             connections.push([i, neighbors[k].idx]);
        }
    }

    // Generate points along hanging curves (catenary/parabola approximation)
    for (const [i, j] of connections) {
        const t1 = trees[i];
        const t2 = trees[j];
        
        // Hang height: about mid-tree height relative to scale
        const h1 = t1.y + (t1.scale * 2.0);
        const h2 = t2.y + (t2.scale * 2.0);
        
        const start = new THREE.Vector3(t1.x, h1, t1.z);
        const end = new THREE.Vector3(t2.x, h2, t2.z);
        
        // Density of lights - SIGNIFICANTLY REDUCED
        const dist = start.distanceTo(end);
        // Approx 1 bulb every 2.5 units
        const numBulbs = Math.max(3, Math.floor(dist * 0.4)); 
        
        for (let k = 1; k < numBulbs; k++) { 
            const t = k / numBulbs;
            
            // Quadratic Bezier for "hanging" effect
            const mid = new THREE.Vector3().lerpVectors(start, end, 0.5);
            // Dip depends on distance (more sag for longer strings)
            mid.y -= dist * 0.15; 
            
            const a = new THREE.Vector3().lerpVectors(start, mid, t);
            const b = new THREE.Vector3().lerpVectors(mid, end, t);
            const pos = new THREE.Vector3().lerpVectors(a, b, t);
            
            positions.push(pos);
            
            // Varied Warm Colors
            const r = Math.random();
            if (r > 0.7) tempColor.set('#FFD700'); // Gold
            else if (r > 0.4) tempColor.set('#FFDEAD'); // NavajoWhite (Soft Orange-Pinkish)
            else tempColor.set('#FFFFF0'); // Ivory/Warm White
            
            colors.push(tempColor.clone());
        }
    }
    
    return { lightPositions: positions, lightColors: colors };
  }, [trees]);

  React.useLayoutEffect(() => {
      if (!meshRef.current) return;
      const dummy = new THREE.Object3D();
      
      lightPositions.forEach((pos, i) => {
          dummy.position.copy(pos);
          // Increased bulb size scale (was 0.5 + 0.5)
          dummy.scale.setScalar(0.9 + Math.random() * 0.6); 
          dummy.updateMatrix();
          meshRef.current!.setMatrixAt(i, dummy.matrix);
          meshRef.current!.setColorAt(i, lightColors[i]);
      });
      meshRef.current.instanceMatrix.needsUpdate = true;
      if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [lightPositions, lightColors]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, lightPositions.length]}>
        {/* Increased Sphere Radius from 0.08 to 0.15 */}
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial 
            emissive="#FFD700"
            emissiveIntensity={3.0}
            toneMapped={false}
            color="#FFD700"
            roughness={0.1}
        />
    </instancedMesh>
  );
};

const GradientSky = () => {
    // Large sphere with shader material for gradient
    // Horizon Color: #FFF0F5 (Lavender Blush)
    // Zenith Color: #FFFFFF (White)
    const shader = useMemo(() => ({
      uniforms: {
        bottomColor: { value: new THREE.Color('#FFF0F5') },
        topColor: { value: new THREE.Color('#FFFFFF') }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec2 vUv;
        void main() {
          // Sphere UV y goes 0 (bottom) to 1 (top). 
          // 0.5 is horizon.
          float t = smoothstep(0.45, 1.0, vUv.y); 
          gl_FragColor = vec4( mix( bottomColor, topColor, t ), 1.0 );
        }
      `
    }), []);
  
    return (
      <mesh>
        <sphereGeometry args={[400, 32, 16]} />
        <shaderMaterial 
          side={THREE.BackSide}
          uniforms={shader.uniforms}
          vertexShader={shader.vertexShader}
          fragmentShader={shader.fragmentShader}
          // Gradient Sky should not be affected by fog, or it will turn solid color of fog
          fog={false} 
        />
      </mesh>
    );
};

const shorelineDistortion = (angle: number) => {
    // Irregularity function: simple low frequency noise
    return Math.sin(angle * 3) * 4.0 + Math.cos(angle * 5) * 2.5 + Math.sin(angle * 9) * 1.0;
};

const NaturalSnowEnvironment = () => {
    // Terrain parameters
    const BASE_INNER_RADIUS = 30; 
    const OUTER_RADIUS = 120;
    const HEIGHT_SCALE = 15;
    const LAKE_LEVEL = -11;

    // 1. Generate Natural Terrain Geometry with Irregular Shoreline
    const terrainGeometry = useMemo(() => {
        // Use RingGeometry base but we will heavily distort it
        const geo = new THREE.RingGeometry(BASE_INNER_RADIUS, OUTER_RADIUS, 128, 64);
        const pos = geo.attributes.position;
        const v = new THREE.Vector3();
        
        for(let i=0; i < pos.count; i++){
            v.fromBufferAttribute(pos, i);
            
            // Current flat coordinates
            const currentR = Math.sqrt(v.x*v.x + v.y*v.y);
            const angle = Math.atan2(v.y, v.x);
            
            // Calculate normalization factor based on original perfect ring
            const normalizedDist = (currentR - BASE_INNER_RADIUS) / (OUTER_RADIUS - BASE_INNER_RADIUS);
            
            // Calculate distorted inner radius for this angle
            const distortion = shorelineDistortion(angle);
            const effectiveInner = BASE_INNER_RADIUS + distortion;
            
            // Remap R to start from the distorted inner radius
            // We keep Outer Radius fixed so it stays circular at the horizon
            const newR = effectiveInner + normalizedDist * (OUTER_RADIUS - effectiveInner);
            
            const newX = Math.cos(angle) * newR;
            const newY = Math.sin(angle) * newR;
            
            // Calculate Height
            // Quadratic rise
            let h = normalizedDist * normalizedDist * HEIGHT_SCALE;
            
            // Add terrain noise
            const n1 = Math.sin(newX * 0.05) * Math.cos(newY * 0.05) * 5;
            const n2 = Math.sin(newX * 0.15) * Math.cos(newY * 0.15) * 1.5;
            
            // Smooth blending: Start blending noise a bit further out (0.05) to leave a clean shoreline
            const noiseBlend = THREE.MathUtils.smoothstep(normalizedDist, 0.05, 0.25);
            
            const totalHeight = h + (n1 + n2) * noiseBlend;
            
            // Update Position
            // RingGeometry is created on XY plane, we'll rotate it later
            pos.setXYZ(i, newX, newY, Math.max(0, totalHeight));
        }
        
        geo.computeVertexNormals();
        return geo;
    }, []);

    const snowTexture = useMemo(() => GenerateSnowTexture(), []);
    const iceTexture = useMemo(() => GenerateIceTexture(), []);

    // 2. Height helper for tree placement (must match distorted geometry)
    const getHeightAt = (x: number, z: number) => {
         const dist = Math.sqrt(x*x + z*z);
         const angle = Math.atan2(z, x); // Note: Z is Y in generation logic
         
         const distortion = shorelineDistortion(angle);
         const effectiveInner = BASE_INNER_RADIUS + distortion;

         if (dist < effectiveInner) return LAKE_LEVEL;
         
         const normalizedDist = (dist - effectiveInner) / (OUTER_RADIUS - effectiveInner);
         
         // Clamp normalizedDist in case we are way outside (though generation handles it)
         if (normalizedDist < 0) return LAKE_LEVEL;

         let h = normalizedDist * normalizedDist * HEIGHT_SCALE;
         
         const n1 = Math.sin(x * 0.05) * Math.cos(z * 0.05) * 5;
         const n2 = Math.sin(x * 0.15) * Math.cos(z * 0.15) * 1.5;
         
         // Match the noise blend of the geometry
         const noiseBlend = THREE.MathUtils.smoothstep(normalizedDist, 0.05, 0.25);
         
         return LAKE_LEVEL + Math.max(0, h + (n1 + n2) * noiseBlend);
    };

    // 3. Place Trees on the Terrain
    const trees = useMemo(() => {
        const items = [];
        const numTrees = 80;
        for(let i=0; i < numTrees; i++) {
            const angle = (i / numTrees) * Math.PI * 2 + (Math.random() * 0.5);
            
            // Calculate effective start for this angle
            // Increased offset to +9 (was +2) to push trees further up the bank
            const distStart = BASE_INNER_RADIUS + shorelineDistortion(angle) + 9; 
            const distEnd = OUTER_RADIUS - 10;

            const r = distStart + Math.pow(Math.random(), 2) * (distEnd - distStart);
            
            const x = Math.cos(angle) * r;
            const z = Math.sin(angle) * r;
            
            const y = getHeightAt(x, z);
            const scale = 1.2 + Math.random() * 2.0;
            
            items.push({ x, y, z, scale });
        }
        return items;
    }, []);

    return (
        <group>
            {/* Frozen Lake Surface */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LAKE_LEVEL + 0.05, 0]} receiveShadow>
                <circleGeometry args={[BASE_INNER_RADIUS + 10, 64]} />
                {/* Updated Material for Glossy Ice Look */}
                <meshPhysicalMaterial 
                    map={iceTexture}
                    color="#FFFFFF"
                    roughness={0.05} // Very glossy
                    metalness={0.2}  // Subtle reflection
                    transmission={0} // No transmission (solid underneath) but physically based
                    thickness={0.1}
                    emissive="#FFF0F5"
                    emissiveIntensity={0.1} 
                    transparent={true}
                    opacity={0.92} // Slight transparency to lose solid concrete feel
                    envMapIntensity={1}
                />
            </mesh>
            
            {/* Natural Snowy Terrain with Irregular Shoreline */}
            <mesh geometry={terrainGeometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, LAKE_LEVEL, 0]} receiveShadow>
                <meshStandardMaterial 
                    map={snowTexture} 
                    color="#FFFFFF" 
                    roughness={1.0}
                    metalness={0.0}
                />
            </mesh>

            {/* Surrounding Forest */}
            {trees.map((t, i) => (
                <PineTree key={i} x={t.x} y={t.y} z={t.z} scale={t.scale} />
            ))}

            {/* Hanging String Lights */}
            <ForestStringLights trees={trees} />
            
            {/* Atmospheric Sparkles - Kept Pink for the "scene color" request */}
            <Sparkles count={2000} scale={[OUTER_RADIUS*2.5, 100, OUTER_RADIUS*2.5]} size={8} speed={0.4} opacity={0.4} color="#FFE6F2" position={[0, 20, 0]} />
            <Sparkles count={600} scale={[80, 60, 80]} size={15} speed={0.8} opacity={0.6} color="#FFD1DC" position={[0, 15, 0]} />
            <Sparkles count={100} scale={[35, 35, 35]} size={22} speed={1.5} opacity={0.8} color="#ffffff" position={[0, 10, 10]} />
            <Sparkles count={40} scale={[25, 20, 20]} size={30} speed={2.0} opacity={0.9} color="#ffffff" position={[0, 5, 35]} />
        </group>
    );
};

const SceneContent: React.FC = () => {
  const { gesture, cameraRotation, setFormationFactor, formationFactor, handSize } = useStore();
  const controlsRef = useRef<any>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);

  useFrame((state, delta) => {
    let targetFactor = 0; 
    
    if (gesture === HandGesture.OPEN_PALM || gesture === HandGesture.PINCH) {
      targetFactor = 0; 
    } else {
      targetFactor = 1; 
    }

    const newFactor = THREE.MathUtils.lerp(formationFactor, targetFactor, delta * 2);
    setFormationFactor(newFactor);

    if (controlsRef.current && gesture !== HandGesture.PINCH) {
        // Increased auto-rotation speed for more dynamic feel on start
        const autoRot = delta * 0.15;
        const handRot = cameraRotation * delta * 3.5;
        controlsRef.current.setAzimuthalAngle(controlsRef.current.getAzimuthalAngle() + autoRot + handRot);
        
        // Hand Proximity Zoom logic
        let targetDistance = 45; 
        
        if (handSize > 0.05) {
            const val = THREE.MathUtils.clamp(handSize, 0.15, 0.45);
            targetDistance = THREE.MathUtils.mapLinear(val, 0.15, 0.45, 45, 20);
        } else {
            // Idle breathing motion (zoom in/out slightly)
            targetDistance = 45 + Math.sin(state.clock.getElapsedTime() * 0.3) * 5;
        }

        const currentDist = controlsRef.current.getDistance();
        
        const dir = new THREE.Vector3().subVectors(state.camera.position, controlsRef.current.target).normalize();
        const nextDist = THREE.MathUtils.lerp(currentDist, targetDistance, delta * 2);
        
        state.camera.position.copy(controlsRef.current.target).add(dir.multiplyScalar(nextDist));

        controlsRef.current.update();
    }
  });

  // Fog Color matching the Horizon of Gradient Sky
  const fogColor = '#FFF0F5'; 

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 5, 45]} fov={50} />
      <OrbitControls 
        ref={controlsRef} 
        enablePan={false} 
        enableZoom={true} 
        minDistance={15} 
        maxDistance={80}
        rotateSpeed={0.5}
        maxPolarAngle={Math.PI / 2 - 0.05} 
      />

      <GradientSky />

      {/* Reduced Fog: Much lighter now, starting at 60 and ending at 350 */}
      <fog attach="fog" args={[fogColor, 60, 350]} />

      {/* Ambient Light returned to White/Near-White to keep trees white */}
      <ambientLight intensity={0.7} color="#FFFFFF" />
      
      <directionalLight 
        position={[30, 80, 50]} 
        intensity={1.2} 
        castShadow 
        shadow-mapSize={[2048, 2048]}
        color="#FFFFF0" 
      />
      {/* Point Light reduced saturation to be clean */}
      <pointLight position={[-30, 20, -30]} intensity={0.5} color="#FFE4E1" />

      <group position={[0, -2, 0]}>
        <TopStar formationFactor={formationFactor} />
        <TreeParticles formationFactor={formationFactor} />
        <FloatingPhotos formationFactor={formationFactor} gesture={gesture} />
        {/* ADDED FANTASY CREATURES */}
        <FantasyCreatures />
      </group>

      <NaturalSnowEnvironment />

      <EffectComposer enableNormalPass={false}>
        <Bloom 
            luminanceThreshold={0.9} 
            mipmapBlur 
            intensity={0.4} 
            radius={0.3}
        />
        <Vignette eskil={false} offset={0.1} darkness={0.25} />
      </EffectComposer>
    </>
  );
};

const Scene: React.FC = () => {
  return (
    <div className="w-full h-full">
      <Canvas shadows gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 }}>
        <SceneContent />
      </Canvas>
    </div>
  );
};

export default Scene;