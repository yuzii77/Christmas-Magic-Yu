import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Image } from '@react-three/drei';
import * as THREE from 'three';
import { HandGesture } from '../types';
import { useStore } from '../store';

interface Props {
  formationFactor: number;
  gesture: HandGesture;
}

const PHOTO_COUNT = 16;
const RADIUS = 16; // Increased Scatter
const TREE_HEIGHT = 26; // Increased from 16
const TREE_BASE_RADIUS = 10.5; // Increased from 6.5

interface PhotoInstanceProps {
  id: number;
  data: any;
  formationFactor: number;
  gesture: HandGesture;
  isActive: boolean;
  setRef: (el: THREE.Group | null) => void;
}

const PhotoInstance: React.FC<PhotoInstanceProps> = ({ data, formationFactor, gesture, isActive, setRef }) => {
  const scaleRef = useRef(1);
  const localRef = useRef<THREE.Group>(null);

  // Sync local ref to parent
  React.useLayoutEffect(() => {
    setRef(localRef.current);
  }, [setRef]);

  useFrame((state, delta) => {
    if (!localRef.current) return;

    // Strict Screen Alignment: Always copy camera quaternion.
    // This ensures the photos are always "horizontal and vertical" relative to the screen,
    // avoiding any tilt even when floating or zooming.
    localRef.current.quaternion.copy(state.camera.quaternion);

    if (isActive) {
        // Zoom Logic: Calculate position and scale to fit screen
        const cam = state.camera as THREE.PerspectiveCamera;
        const camPos = cam.position;
        const camDir = new THREE.Vector3();
        cam.getWorldDirection(camDir);
        
        // Target distance in front of camera
        // Using a distance that is safely within near/far planes
        const distance = 8; 
        const targetPos = camPos.clone().add(camDir.multiplyScalar(distance));
        
        // Calculate the visible height at this distance
        // h = 2 * d * tan(fov / 2)
        const vFov = THREE.MathUtils.degToRad(cam.fov);
        const visibleHeight = 2 * Math.tan(vFov / 2) * distance;
        const visibleWidth = visibleHeight * cam.aspect;

        // Determine max scale to fit within 80% of the screen (padding)
        // The base frame size is approx 1.05. 
        const padding = 0.8;
        const maxDimension = Math.min(visibleWidth, visibleHeight);
        // We want (scale * 1.05) <= (maxDimension * padding)
        const targetScale = (maxDimension * padding) / 1.05;

        // Snap/Lerp to target
        localRef.current.position.lerp(targetPos, delta * 10);

        // Lerp Scale
        scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, delta * 5);
        localRef.current.scale.setScalar(scaleRef.current);

    } else {
        // Normal Behavior
        // Position Lerp
        const x = THREE.MathUtils.lerp(data.sx, data.tx, formationFactor);
        const y = THREE.MathUtils.lerp(data.sy, data.ty, formationFactor);
        const z = THREE.MathUtils.lerp(data.sz, data.tz, formationFactor);
        
        // Add floating motion
        const time = state.clock.getElapsedTime();
        const hoverY = Math.sin(time + data.id) * 0.2;

        const targetX = x;
        const targetY = y + hoverY;
        const targetZ = z;

        localRef.current.position.x = THREE.MathUtils.lerp(localRef.current.position.x, targetX, delta * 2);
        localRef.current.position.y = THREE.MathUtils.lerp(localRef.current.position.y, targetY, delta * 2);
        localRef.current.position.z = THREE.MathUtils.lerp(localRef.current.position.z, targetZ, delta * 2);

        // Scale Logic - Bigger Base Sizes
        let targetScale = 1;
        if (formationFactor > 0.8) {
            targetScale = 1.5; // Increased from 0.8
        } else {
            targetScale = 1.8; // Increased from 1.2
        }

        scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, delta * 3);
        localRef.current.scale.setScalar(scaleRef.current);
    }
  });

  return (
    <group ref={localRef}>
      {/* Removed Billboard to use manual camera alignment for better control */}
      <Image 
        url={data.url} 
        transparent 
        opacity={0.9} 
        side={THREE.DoubleSide}
      />
      {/* Frame: Minimalist Silver/White */}
      <mesh position={[0,0,-0.01]}>
        <planeGeometry args={[1.05, 1.05]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.4} metalness={0.1} />
      </mesh>
    </group>
  );
};

const FloatingPhotos: React.FC<Props> = ({ formationFactor, gesture }) => {
  const { userPhotos } = useStore();
  const [activeId, setActiveId] = useState<number | null>(null);
  const photoRefs = useRef<(THREE.Group | null)[]>([]);

  // Track pinching state to lock selection
  const isPinchingRef = useRef(false);

  // Generate random stable data
  const photos = useMemo(() => {
    return new Array(PHOTO_COUNT).fill(0).map((_, i) => {
      // Scatter pos
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = RADIUS * 0.8;
      
      const sx = r * Math.sin(phi) * Math.cos(theta);
      const sy = r * Math.sin(phi) * Math.sin(theta);
      const sz = r * Math.cos(phi);

      // Tree pos (spiral distribution)
      const hNorm = (i / PHOTO_COUNT); 
      const ty = (hNorm * TREE_HEIGHT) - (TREE_HEIGHT / 2);
      const coneR = TREE_BASE_RADIUS * (1 - hNorm) + 0.5; 
      const angle = i * (Math.PI / 2); 
      
      const tx = coneR * Math.cos(angle);
      const tz = coneR * Math.sin(angle);

      // Determine URL
      let url;
      if (userPhotos && userPhotos.length > 0) {
        url = userPhotos[i % userPhotos.length];
      } else {
        url = `https://picsum.photos/id/${10 + i}/300/300`;
      }

      return {
        id: i,
        sx, sy, sz,
        tx, ty, tz,
        url
      };
    });
  }, [userPhotos]);

  useFrame((state) => {
    const isPinching = gesture === HandGesture.PINCH;
    
    // Start of pinch: Find closest photo to screen center
    if (isPinching && !isPinchingRef.current) {
        let minDist = Infinity;
        let bestId: number | null = null;
        
        photoRefs.current.forEach((group, i) => {
            if (group) {
                // Project 3D position to 2D normalized screen coords (-1 to +1)
                const pos = group.position.clone();
                pos.project(state.camera);
                
                // Calculate distance to center (0,0)
                const dist = Math.sqrt(pos.x * pos.x + pos.y * pos.y);
                
                // Pick front-facing objects near center
                if (pos.z < 1 && dist < minDist) {
                    minDist = dist;
                    bestId = i;
                }
            }
        });
        
        if (bestId !== null && minDist < 0.8) {
            setActiveId(bestId);
        }
    }
    
    // Release pinch
    if (!isPinching && isPinchingRef.current) {
        setActiveId(null);
    }

    isPinchingRef.current = isPinching;
  });

  return (
    <group>
      {photos.map((data, i) => (
        <PhotoInstance 
          key={`${data.id}-${data.url}`} 
          id={i}
          data={data} 
          formationFactor={formationFactor} 
          gesture={gesture}
          isActive={activeId === i}
          setRef={(el) => (photoRefs.current[i] = el)}
        />
      ))}
    </group>
  );
};

export default FloatingPhotos;