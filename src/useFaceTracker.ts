import { useEffect, useRef } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { trackerState } from './store';

export function useFaceTracker(hasStarted: boolean) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!hasStarted) return;

    let landmarker: FaceLandmarker;
    let animationFrameId: number;
    let isMounted = true;

    async function init() {
      try {
        trackerState.status = 'LOADING MODEL...';
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );
        if (!isMounted) return;

        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
            delegate: 'GPU'
          },
          outputFaceBlendshapes: true,
          runningMode: 'VIDEO',
          numFaces: 1
        });

        if (!isMounted) {
          landmarker.close();
          return;
        }

        trackerState.status = 'ONLINE';

        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (!isMounted) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            trackerState.isTracking = true;
            trackerState.status = 'TRACKING';
            processVideo();
          };
        }
      } catch (e) {
        trackerState.status = 'LINK FAILED';
        console.error(e);
      }
    }

    function processVideo() {
      if (!isMounted || !videoRef.current || !landmarker) return;

      const now = performance.now();
      const results = landmarker.detectForVideo(videoRef.current, now);

      if (results.faceLandmarks && results.faceLandmarks.length > 0) {
        const landmarks = results.faceLandmarks[0];

        // 1. ENTROPY
        const nose = landmarks[1];
        const dx = nose.x - trackerState.lastHeadPos.x;
        const dy = nose.y - trackerState.lastHeadPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        trackerState.targetEntropy = Math.min(Math.max(dist * 100.0, 0), 1.5);
        trackerState.lastHeadPos.x = nose.x;
        trackerState.lastHeadPos.y = nose.y;

        // 2. ROTATION
        const leftEye = landmarks[33];
        const rightEye = landmarks[263];
        const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
        trackerState.targetRotation = angle * 2.0;

        // 3. INTENSITY
        if (results.faceBlendshapes && results.faceBlendshapes.length > 0) {
          const cats = results.faceBlendshapes[0].categories;
          const jawOpen = cats.find(c => c.categoryName === 'jawOpen')?.score || 0;
          trackerState.targetIntensity = jawOpen;
        }
      } else {
        trackerState.targetEntropy *= 0.95; // Decay
      }

      animationFrameId = requestAnimationFrame(processVideo);
    }

    init();

    return () => {
      isMounted = false;
      cancelAnimationFrame(animationFrameId);
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
      if (landmarker) {
        landmarker.close();
      }
    };
  }, [hasStarted]);

  return videoRef;
}
