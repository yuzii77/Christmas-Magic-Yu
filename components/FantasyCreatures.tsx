import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const Fairy = ({ offset, speed, color, radiusBase, heightBase }: any) => {
  const groupRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Mesh>(null);

  // Butterfly/Fairy Wing Shape
  const wingGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    // Start from center body
    shape.moveTo(0, 0);
    // Upper Wing (Petal shape)
    shape.bezierCurveTo(0.6, 0.6, 0.6, 1.6, 0, 1.3); 
    // Return to center
    shape.bezierCurveTo(-0.1, 0.8, -0.1, 0.4, 0, 0);
    // Lower Wing
    shape.bezierCurveTo(0.5, -0.6, 0.5, -1.4, 0, -1.1);
    // Return to center
    shape.bezierCurveTo(-0.1, -0.8, -0.1, -0.2, 0, 0);
    
    return new THREE.ShapeGeometry(shape);
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    const time = t * speed + offset;

    // Movement: Spiraling and bobbing
    const r = radiusBase + Math.sin(time * 0.8) * 4;
    const x = Math.cos(time) * r;
    const z = Math.sin(time) * r;
    // Add some vertical variation
    const y = heightBase + Math.sin(time * 1.5) * 2.5 + Math.cos(time * 0.4) * 1.5;

    // Smooth position update
    const targetPos = new THREE.Vector3(x, y, z);
    groupRef.current.position.lerp(targetPos, 0.1);
    
    // Rotation: Face forward along path
    const nextX = Math.cos(time + 0.1) * r;
    const nextZ = Math.sin(time + 0.1) * r;
    groupRef.current.lookAt(nextX, y, nextZ);

    // Animation: Flap wings
    if (leftWingRef.current && rightWingRef.current) {
        // Fast flutter
        const flap = Math.sin(t * 18) * 0.5; // +/- radians
        leftWingRef.current.rotation.y = flap; 
        rightWingRef.current.rotation.y = -flap;
    }
    
    // Animation: Body pulse
    if (bodyRef.current) {
        bodyRef.current.scale.setScalar(1 + Math.sin(t * 6) * 0.15);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Dynamic Point Light - Magical Glow */}
      <pointLight color={color} distance={15} intensity={1.5} decay={2.5} />
      
      {/* Body: Glowing Sphere */}
      <mesh ref={bodyRef}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive={color} emissiveIntensity={3} toneMapped={false} />
      </mesh>

      {/* Wings Container - Rotated so X-axis wings align with body sides */}
      <group rotation={[0, -Math.PI / 2, 0]}> 
        {/* Left Wing */}
        <mesh ref={leftWingRef} position={[0, 0, 0.05]} geometry={wingGeometry} rotation={[0, 0, 0]}>
             <meshStandardMaterial 
                color={color} 
                emissive={color}
                emissiveIntensity={0.6}
                transparent 
                opacity={0.8} 
                side={THREE.DoubleSide}
                metalness={0.1}
                roughness={0.2}
             />
        </mesh>
        {/* Right Wing - Mirrored */}
        <mesh ref={rightWingRef} position={[0, 0, -0.05]} geometry={wingGeometry} scale={[-1, 1, 1]} rotation={[0, 0, 0]}>
             <meshStandardMaterial 
                color={color} 
                emissive={color}
                emissiveIntensity={0.6}
                transparent 
                opacity={0.8} 
                side={THREE.DoubleSide}
                metalness={0.1}
                roughness={0.2}
             />
        </mesh>
      </group>

      {/* Magical Trail Particles (Static for performance, moving with group) */}
      <group position={[0, 0, -0.5]}>
         <mesh position={[0, 0.2, 0.5]}>
             <sphereGeometry args={[0.03]} />
             <meshBasicMaterial color={color} transparent opacity={0.6} />
         </mesh>
         <mesh position={[0.1, -0.1, 0.8]}>
             <sphereGeometry args={[0.02]} />
             <meshBasicMaterial color={color} transparent opacity={0.4} />
         </mesh>
      </group>
    </group>
  );
};

export const FantasyCreatures = () => {
    // A mix of magical colors appropriate for fairies
    const creatures = useMemo(() => [
        { color: '#FF69B4', speed: 0.3, offset: 0, r: 14, h: 10 },   // Hot Pink
        { color: '#E0FFFF', speed: 0.4, offset: 123, r: 18, h: 18 }, // Light Cyan
        { color: '#FFD700', speed: 0.25, offset: 200, r: 22, h: 8 },  // Gold
        { color: '#EE82EE', speed: 0.35, offset: 350, r: 16, h: 22 },// Violet
        { color: '#98FB98', speed: 0.5, offset: 410, r: 25, h: 14 }, // PaleGreen
        { color: '#FF1493', speed: 0.3, offset: 560, r: 12, h: 6 },  // DeepPink
        { color: '#FFFFFF', speed: 0.45, offset: 600, r: 20, h: 25 }, // White
    ], []);

    return (
        <group>
            {creatures.map((c, i) => (
                <Fairy 
                    key={i} 
                    color={c.color} 
                    speed={c.speed} 
                    offset={c.offset} 
                    radiusBase={c.r} 
                    heightBase={c.h} 
                />
            ))}
        </group>
    );
};