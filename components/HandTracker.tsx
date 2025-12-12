import React, { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { AppState, HandGesture } from '../types';
import { detectGesture } from '../services/gestureService';

const HandTracker: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const setAppState = useStore((state) => state.setAppState);
  const setGesture = useStore((state) => state.setGesture);
  const setHandPosition = useStore((state) => state.setHandPosition);
  const setCameraRotation = useStore((state) => state.setCameraRotation);
  const setHandSize = useStore((state) => state.setHandSize);
  
  // Get current gesture for UI feedback
  const gesture = useStore((state) => state.gesture);

  useEffect(() => {
    let camera: any = null;
    let hands: any = null;

    const onResults = (results: any) => {
      setAppState(AppState.READY);
      
      // Draw Trace on Canvas
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          const width = canvasRef.current.width;
          const height = canvasRef.current.height;

          ctx.save();
          ctx.clearRect(0, 0, width, height);
          
          // Draw the video frame first
          ctx.drawImage(results.image, 0, 0, width, height);
          
          if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
             const landmarks = results.multiHandLandmarks[0];
             
             // Draw Skeleton
             if (window.drawConnectors && window.HAND_CONNECTIONS) {
                // Changed color to White as requested
                window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, { color: '#FFFFFF', lineWidth: 4 });
             }
             if (window.drawLandmarks) {
                window.drawLandmarks(ctx, landmarks, { color: '#FF0000', lineWidth: 2, radius: 4 });
             }

             // Logic Updates
             // Detect Gesture
             let gesture = detectGesture(landmarks);
             
             // Rule: PINCH only allowed if particles are spread (formationFactor near 0)
             // We can access current state via useStore.getState().formationFactor to avoid stale closures/dependency loops
             const currentFormationFactor = useStore.getState().formationFactor;

             // If we are currently a Tree (factor > 0.5) and gesture is PINCH, ignore it (treat as NONE)
             // This prevents "pinch to scatter" and ensures pinch only works on existing scatter.
             if (gesture === HandGesture.PINCH && currentFormationFactor > 0.5) {
                gesture = HandGesture.NONE;
             }
     
             setGesture(gesture);
     
             // Track Hand Position (using Wrist 0)
             const x = (1 - landmarks[0].x) * 2 - 1; 
             const y = (1 - landmarks[0].y) * 2 - 1; 
             setHandPosition({ x, y });
             setCameraRotation(x * 2); 
     
             // Track Hand Proximity/Size for Zoom
             const wx = landmarks[0].x;
             const wy = landmarks[0].y;
             const mx = landmarks[12].x;
             const my = landmarks[12].y;
             const dist = Math.sqrt(Math.pow(mx - wx, 2) + Math.pow(my - wy, 2));
             setHandSize(dist);

          } else {
             setGesture(HandGesture.NONE);
             setHandSize(0);
          }
          ctx.restore();
        }
      }
    };

    const loadMediaPipe = async () => {
      if (!window.Hands) {
        console.error("MediaPipe Hands script not loaded");
        setAppState(AppState.ERROR);
        return;
      }

      hands = new window.Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        },
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      hands.onResults(onResults);

      if (videoRef.current) {
        camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current && hands) {
              await hands.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480,
        });
        camera.start();
      }
    };

    loadMediaPipe();

    return () => {
      if (camera) camera.stop();
      if (hands) hands.close();
    };
  }, [setAppState, setGesture, setHandPosition, setCameraRotation, setHandSize]);

  const getGestureLabel = () => {
    switch(gesture) {
        case HandGesture.FIST: return 'Fist Captured';
        case HandGesture.OPEN_PALM: return 'Palm Captured';
        case HandGesture.PINCH: return 'Pinch Captured';
        default: return null;
    }
  };

  const label = getGestureLabel();

  return (
    <div className="absolute top-16 right-4 z-50 flex flex-col items-center">
      <div className="w-32 h-24 rounded-lg overflow-hidden border border-slate-600 shadow-xl bg-black">
        {/* Video is hidden, we draw onto canvas instead for the 'trace' effect */}
        <video
            ref={videoRef}
            className="hidden"
            playsInline
        />
        <canvas
            ref={canvasRef}
            width={640}
            height={480}
            className="w-full h-full object-cover transform scale-x-[-1]"
        />
      </div>
      
      {/* Gesture Feedback Text */}
      <div className="mt-2 h-5 flex items-center justify-center">
        {label && (
           <div className="transition-all">
              <span className="text-[10px] font-light tracking-[0.15em] uppercase text-slate-800">
                {label}
              </span>
           </div>
        )}
      </div>
    </div>
  );
};

export default HandTracker;