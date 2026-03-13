import { shaderMaterial } from '@react-three/drei';
import { extend, useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { trackerState } from './store';

const FractalMaterial = shaderMaterial(
  {
    u_time: 0,
    u_resolution: new THREE.Vector2(),
    u_entropy: 0,
    u_intensity: 0,
    u_rotation: 0,
  },
  // vertex shader
  `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position, 1.0);
    }
  `,
  // fragment shader
  `
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform float u_entropy;
    uniform float u_intensity;
    uniform float u_rotation;

    varying vec2 vUv;

    #define MAX_STEPS 80
    #define MAX_DIST 20.0
    #define SURF_DIST 0.005

    mat2 rot(float a) {
        float s = sin(a), c = cos(a);
        return mat2(c, -s, s, c);
    }

    float sdGyroid(vec3 p, float scale, float thickness, float bias) {
        p *= scale;
        return abs(dot(sin(p), cos(p.zxy)) + bias) / scale - thickness;
    }

    float map(vec3 p) {
        // Rotate space based on head tilt and time
        p.xz *= rot(u_rotation * 0.5 + u_time * 0.05);
        p.xy *= rot(u_time * 0.03);
        
        // Singularity distortion (Mouth opening)
        float d2 = dot(p, p);
        float pull = u_intensity * 2.0;
        if (pull > 0.0) {
            p += normalize(p) * (pull / (d2 + 0.5));
        }

        // Base structural complexity driven by entropy (Movement)
        float scale = 1.5 + u_entropy * 1.5;
        float d1 = sdGyroid(p, scale, 0.03, 0.0);
        float d2_gyr = sdGyroid(p, scale * 2.13, 0.03, 0.0);
        float d3 = sdGyroid(p, scale * 4.37, 0.03, 0.0);
        
        float d = d1 * 0.8 + d2_gyr * 0.3 + d3 * 0.1;
        
        // Contain within a sphere to create a central object
        float sphere = length(p) - 3.0;
        d = max(d, sphere);
        
        return d;
    }

    vec3 getNormal(vec3 p) {
        vec2 e = vec2(0.01, 0);
        vec3 n = map(p) - vec3(
            map(p - e.xyy),
            map(p - e.yxy),
            map(p - e.yyx)
        );
        return normalize(n);
    }

    vec3 render(vec2 uv) {
        vec3 ro = vec3(0.0, 0.0, -6.0);
        vec3 rd = normalize(vec3(uv, 1.5));
        
        float d0 = 0.0;
        vec3 p;
        float steps = 0.0;
        
        for(int i = 0; i < MAX_STEPS; i++) {
            p = ro + rd * d0;
            float dS = map(p);
            d0 += dS;
            steps += 1.0;
            if(d0 > MAX_DIST || abs(dS) < SURF_DIST) break;
        }
        
        vec3 col = vec3(0.0);
        
        if(d0 < MAX_DIST) {
            vec3 n = getNormal(p);
            vec3 v = -rd;
            
            // --- YIN / YANG SEPARATION ---
            // Re-evaluate the base gyroid field at the surface to determine which side we are on
            float scale = 1.5 + u_entropy * 1.5;
            vec3 rp = p;
            rp.xz *= rot(u_rotation * 0.5 + u_time * 0.05);
            rp.xy *= rot(u_time * 0.03);
            float field = dot(sin(rp * scale), cos(rp.zxy));
            
            // yy = 0.0 (Yin/Dark), yy = 1.0 (Yang/Light)
            float yy = smoothstep(-0.1, 0.1, field);
            
            // Lighting setup
            vec3 lightDir = normalize(vec3(1.0, 2.0, -2.0));
            vec3 lightColor = vec3(1.0, 0.98, 0.95);
            float dif = max(dot(n, lightDir), 0.0);
            vec3 h = normalize(lightDir + v);
            float fresnel = pow(1.0 - max(dot(n, v), 0.0), 5.0);
            
            // YIN MATERIAL (The Void - Absorbing, glossy obsidian)
            vec3 yinBase = vec3(0.02, 0.02, 0.03);
            float yinSpec = pow(max(dot(n, h), 0.0), 64.0) * 2.0;
            vec3 yinFresnel = fresnel * vec3(0.3, 0.4, 0.5);
            vec3 yinCol = yinBase * dif * lightColor + yinSpec + yinFresnel;
            
            // YANG MATERIAL (The Light - Emissive, scattering pearl)
            vec3 yangBase = vec3(0.9, 0.92, 0.95);
            float yangSpec = pow(max(dot(n, h), 0.0), 16.0) * 0.5;
            vec3 yangFresnel = fresnel * vec3(1.0);
            vec3 yangGlow = vec3(0.8, 0.85, 0.9) * (0.3 + 0.3 * sin(p.y * 3.0 - u_time * 2.0));
            vec3 yangCol = yangBase * dif * lightColor + yangSpec + yangFresnel + yangGlow;
            
            // Combine based on Yin/Yang field
            col = mix(yinCol, yangCol, yy);
            
            // Singularity Energy (Mouth opening merges the duality)
            vec3 energyColor = mix(vec3(0.1, 0.5, 1.0), vec3(1.0, 0.3, 0.1), yy);
            col += energyColor * u_intensity * smoothstep(3.0, 0.0, length(p));
            
            // Subsurface scattering approximation
            float sss = steps / float(MAX_STEPS);
            col += sss * mix(vec3(0.0), vec3(0.2, 0.25, 0.3), yy);
        }
        
        // Background / Fog
        // Background also reflects the duality based on rotation
        vec3 bgYin = vec3(0.01, 0.01, 0.015);
        vec3 bgYang = vec3(0.8, 0.85, 0.9);
        float bgBlend = smoothstep(-1.0, 1.0, sin(u_rotation + uv.x * 2.0));
        vec3 bg = mix(bgYin, bgYang, bgBlend * 0.1); // Keep it mostly dark, subtle light bleed
        
        col = mix(col, bg, smoothstep(0.0, MAX_DIST, d0));
        
        return col;
    }

    void main() {
        vec2 uv = vUv * 2.0 - 1.0;
        uv.x *= u_resolution.x / u_resolution.y;
        
        // Chromatic Aberration based on entropy
        float ca = u_entropy * 0.02;
        vec3 col;
        col.r = render(uv + vec2(ca, 0.0)).r;
        col.g = render(uv).g;
        col.b = render(uv - vec2(ca, 0.0)).b;
        
        // Vignette
        float vig = 1.0 - dot(uv, uv) * 0.3;
        col *= vig;
        
        // Tonemapping (ACES approximation)
        col = clamp((col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14), 0.0, 1.0);
        
        gl_FragColor = vec4(col, 1.0);
    }
  `
);

extend({ FractalMaterial });

export function FractalCanvas() {
  const materialRef = useRef<any>(null);
  const { size } = useThree();

  useFrame((state) => {
    if (!materialRef.current) return;

    // Interpolate values
    trackerState.entropy += (trackerState.targetEntropy - trackerState.entropy) * 0.1;
    trackerState.rotation += (trackerState.targetRotation - trackerState.rotation) * 0.05;
    trackerState.intensity += (trackerState.targetIntensity - trackerState.intensity) * 0.1;

    materialRef.current.u_time = state.clock.elapsedTime;
    materialRef.current.u_resolution.set(size.width, size.height);
    materialRef.current.u_entropy = trackerState.entropy;
    materialRef.current.u_intensity = trackerState.intensity;
    materialRef.current.u_rotation = trackerState.rotation;
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      {/* @ts-ignore */}
      <fractalMaterial ref={materialRef} />
    </mesh>
  );
}
