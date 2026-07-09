import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const MAX_SPARKS = 2000;
const MAX_FIRE = 1000;
const MAX_FLUID = 2000;

export const effectsState = {
  sparks: new Float32Array(MAX_SPARKS * 8),
  sparksCount: 0,
  fire: new Float32Array(MAX_FIRE * 8),
  fireCount: 0,
  fluid: new Float32Array(MAX_FLUID * 8),
  fluidCount: 0,
  
  emitSparks: (pos: THREE.Vector3, normal: THREE.Vector3, amount: number) => {
    for(let i = 0; i < amount; i++) {
      let idx = -1;
      if (effectsState.sparksCount < MAX_SPARKS) {
        idx = effectsState.sparksCount * 8;
        effectsState.sparksCount++;
      } else {
        for(let j=0; j<MAX_SPARKS; j++) {
           if (effectsState.sparks[j*8+6] >= effectsState.sparks[j*8+7]) {
              idx = j*8;
              break;
           }
        }
      }
      if (idx === -1) idx = Math.floor(Math.random() * MAX_SPARKS) * 8;
      
      effectsState.sparks[idx] = pos.x;
      effectsState.sparks[idx+1] = pos.y;
      effectsState.sparks[idx+2] = pos.z;
      
      effectsState.sparks[idx+3] = normal.x * (Math.random() * 8 + 2) + (Math.random() - 0.5) * 15;
      effectsState.sparks[idx+4] = normal.y * (Math.random() * 8 + 2) + Math.random() * 15;
      effectsState.sparks[idx+5] = normal.z * (Math.random() * 8 + 2) + (Math.random() - 0.5) * 15;
      
      effectsState.sparks[idx+6] = 0; // life
      effectsState.sparks[idx+7] = Math.random() * 0.6 + 0.1; // maxLife
    }
  },

  emitFire: (pos: THREE.Vector3, amount: number) => {
    for(let i = 0; i < amount; i++) {
      let idx = -1;
      if (effectsState.fireCount < MAX_FIRE) {
        idx = effectsState.fireCount * 8;
        effectsState.fireCount++;
      } else {
        for(let j=0; j<MAX_FIRE; j++) {
           if (effectsState.fire[j*8+6] >= effectsState.fire[j*8+7]) {
              idx = j*8;
              break;
           }
        }
      }
      if (idx === -1) idx = Math.floor(Math.random() * MAX_FIRE) * 8;
      
      effectsState.fire[idx] = pos.x + (Math.random() - 0.5) * 1.5;
      effectsState.fire[idx+1] = pos.y + (Math.random() - 0.5) * 0.5;
      effectsState.fire[idx+2] = pos.z + (Math.random() - 0.5) * 1.5;
      
      effectsState.fire[idx+3] = (Math.random() - 0.5) * 2;
      effectsState.fire[idx+4] = Math.random() * 4 + 1; // rise up
      effectsState.fire[idx+5] = (Math.random() - 0.5) * 2;
      
      effectsState.fire[idx+6] = 0;
      effectsState.fire[idx+7] = Math.random() * 1.0 + 0.5;
    }
  },

  emitFluid: (pos: THREE.Vector3, amount: number) => {
    for(let i = 0; i < amount; i++) {
      let idx = -1;
      if (effectsState.fluidCount < MAX_FLUID) {
        idx = effectsState.fluidCount * 8;
        effectsState.fluidCount++;
      } else {
         for(let j=0; j<MAX_FLUID; j++) {
           if (effectsState.fluid[j*8+6] >= effectsState.fluid[j*8+7]) {
              idx = j*8;
              break;
           }
        }
      }
      if (idx === -1) idx = Math.floor(Math.random() * MAX_FLUID) * 8;
      
      effectsState.fluid[idx] = pos.x + (Math.random() - 0.5) * 0.5;
      effectsState.fluid[idx+1] = pos.y;
      effectsState.fluid[idx+2] = pos.z + (Math.random() - 0.5) * 0.5;
      
      effectsState.fluid[idx+3] = (Math.random() - 0.5) * 2;
      effectsState.fluid[idx+4] = -Math.random() * 2; // fall down
      effectsState.fluid[idx+5] = (Math.random() - 0.5) * 2;
      
      effectsState.fluid[idx+6] = 0;
      effectsState.fluid[idx+7] = 8.0; // stays on ground for a while
    }
  },

  reset: () => {
    effectsState.sparksCount = 0;
    effectsState.fireCount = 0;
    effectsState.fluidCount = 0;
    for(let i=0; i<effectsState.sparks.length; i+=8) effectsState.sparks[i+6] = 999;
    for(let i=0; i<effectsState.fire.length; i+=8) effectsState.fire[i+6] = 999;
    for(let i=0; i<effectsState.fluid.length; i+=8) effectsState.fluid[i+6] = 999;
  }
};

const dummy = new THREE.Object3D();
const colorA = new THREE.Color("#fbbf24");
const colorB = new THREE.Color("#ef4444");

export function Effects() {
  const sparksRef = useRef<THREE.InstancedMesh>(null);
  const fireRef = useRef<THREE.InstancedMesh>(null);
  const fluidRef = useRef<THREE.InstancedMesh>(null);
  const pointLightRef = useRef<THREE.PointLight>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);

  useFrame((state, delta) => {
    let activeSparks = 0;
    let activeFire = 0;
    let sparkLightIntensity = 0;
    
    // Sparks
    if (sparksRef.current) {
      for (let i = 0; i < MAX_SPARKS; i++) {
        const idx = i * 8;
        if (effectsState.sparks[idx + 6] < effectsState.sparks[idx + 7]) {
          effectsState.sparks[idx + 6] += delta;
          
          // Physics
          effectsState.sparks[idx + 4] -= 9.81 * delta; // gravity
          effectsState.sparks[idx] += effectsState.sparks[idx + 3] * delta;
          effectsState.sparks[idx + 1] += effectsState.sparks[idx + 4] * delta;
          effectsState.sparks[idx + 2] += effectsState.sparks[idx + 5] * delta;
          
          // Bounce off ground
          if (effectsState.sparks[idx + 1] < 0) {
            effectsState.sparks[idx + 1] = 0;
            effectsState.sparks[idx + 4] *= -0.5;
            effectsState.sparks[idx + 3] *= 0.8;
            effectsState.sparks[idx + 5] *= 0.8;
          }

          dummy.position.set(effectsState.sparks[idx], effectsState.sparks[idx + 1], effectsState.sparks[idx + 2]);
          const lifeRatio = effectsState.sparks[idx + 6] / effectsState.sparks[idx + 7];
          const scale = Math.max(0, 1 - lifeRatio);
          dummy.scale.set(scale * 0.05, scale * 0.05, scale * 0.3);
          
          // Look at direction of velocity
          if (Math.abs(effectsState.sparks[idx+3]) > 0.1 || Math.abs(effectsState.sparks[idx+4]) > 0.1) {
             dummy.lookAt(
                effectsState.sparks[idx] + effectsState.sparks[idx+3],
                effectsState.sparks[idx+1] + effectsState.sparks[idx+4],
                effectsState.sparks[idx+2] + effectsState.sparks[idx+5]
             );
          }
          
          dummy.updateMatrix();
          sparksRef.current.setMatrixAt(i, dummy.matrix);
          activeSparks++;
          sparkLightIntensity += scale;
          
          if (activeSparks === 1 && pointLightRef.current) {
             pointLightRef.current.position.copy(dummy.position);
          }
        } else {
          dummy.position.set(0, -100, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          sparksRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      sparksRef.current.instanceMatrix.needsUpdate = true;
    }
    
    if (pointLightRef.current) {
       pointLightRef.current.intensity = Math.min(sparkLightIntensity * 0.05, 3);
    }

    // Fire
    if (fireRef.current) {
      for (let i = 0; i < MAX_FIRE; i++) {
        const idx = i * 8;
        if (effectsState.fire[idx + 6] < effectsState.fire[idx + 7]) {
          effectsState.fire[idx + 6] += delta;
          
          effectsState.fire[idx] += effectsState.fire[idx + 3] * delta;
          effectsState.fire[idx + 1] += effectsState.fire[idx + 4] * delta;
          effectsState.fire[idx + 2] += effectsState.fire[idx + 5] * delta;

          dummy.position.set(effectsState.fire[idx], effectsState.fire[idx + 1], effectsState.fire[idx + 2]);
          const lifeRatio = effectsState.fire[idx + 6] / effectsState.fire[idx + 7];
          const scale = Math.max(0, 1 - lifeRatio) * 1.5;
          dummy.scale.set(scale, scale, scale);
          dummy.rotation.set(lifeRatio * Math.PI, lifeRatio * Math.PI, 0);
          dummy.updateMatrix();
          fireRef.current.setMatrixAt(i, dummy.matrix);
          
          // Color interpolate
          fireRef.current.setColorAt(i, colorA.clone().lerp(colorB, lifeRatio));
          activeFire++;
          
          if (activeFire === 1 && fireLightRef.current) {
             fireLightRef.current.position.copy(dummy.position);
          }
        } else {
          dummy.position.set(0, -100, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          fireRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      fireRef.current.instanceMatrix.needsUpdate = true;
      if (fireRef.current.instanceColor) fireRef.current.instanceColor.needsUpdate = true;
    }
    
    if (fireLightRef.current) {
       fireLightRef.current.intensity = Math.min(activeFire * 0.05, 5);
       fireLightRef.current.position.y += Math.sin(state.clock.elapsedTime * 10) * 0.1; // flicker
    }

    // Fluid
    if (fluidRef.current) {
      for (let i = 0; i < MAX_FLUID; i++) {
        const idx = i * 8;
        if (effectsState.fluid[idx + 6] < effectsState.fluid[idx + 7]) {
          effectsState.fluid[idx + 6] += delta;
          
          if (effectsState.fluid[idx + 1] > 0.05) {
             effectsState.fluid[idx + 4] -= 9.81 * delta;
             effectsState.fluid[idx] += effectsState.fluid[idx + 3] * delta;
             effectsState.fluid[idx + 1] += effectsState.fluid[idx + 4] * delta;
             effectsState.fluid[idx + 2] += effectsState.fluid[idx + 5] * delta;
             if (effectsState.fluid[idx + 1] <= 0.05) {
                effectsState.fluid[idx + 1] = 0.05; // rest on ground
             }
          }

          dummy.position.set(effectsState.fluid[idx], effectsState.fluid[idx + 1], effectsState.fluid[idx + 2]);
          
          let scaleX = 0.15;
          let scaleY = 0.15;
          let scaleZ = 0.15;
          
          if (effectsState.fluid[idx + 1] <= 0.05) {
             // puddle
             scaleY = 0.02;
             scaleX = 0.2 + (effectsState.fluid[idx + 6] * 0.05);
             scaleZ = scaleX;
             
             // Ignition from sparks or fire
             if (activeFire > 0 || sparkLightIntensity > 2) {
                // simple proximity ignition probability
                if (Math.random() < 0.02) {
                    // Start fire at this fluid puddle
                    effectsState.emitFire(new THREE.Vector3(effectsState.fluid[idx], 0.1, effectsState.fluid[idx+2]), 2);
                    // accelerate fluid consumption
                    effectsState.fluid[idx+6] += delta * 10;
                }
             }
          }
          
          const lifeScale = Math.max(0, 1 - (effectsState.fluid[idx + 6] / effectsState.fluid[idx + 7]));
          
          dummy.scale.set(scaleX * lifeScale, scaleY * lifeScale, scaleZ * lifeScale);
          dummy.updateMatrix();
          fluidRef.current.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.position.set(0, -100, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          fluidRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      fluidRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <pointLight ref={pointLightRef} color="#fef08a" distance={15} decay={2} intensity={0} castShadow />
      <pointLight ref={fireLightRef} color="#fb923c" distance={20} decay={2} intensity={0} castShadow />
      
      <instancedMesh ref={sparksRef} args={[undefined, undefined, MAX_SPARKS]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#fef08a" />
      </instancedMesh>

      <instancedMesh ref={fireRef} args={[undefined, undefined, MAX_FIRE]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.8} blending={THREE.AdditiveBlending} />
      </instancedMesh>

      <instancedMesh ref={fluidRef} args={[undefined, undefined, MAX_FLUID]} frustumCulled={false} receiveShadow>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.0} metalness={0.9} transparent opacity={0.9} />
      </instancedMesh>
    </>
  );
}
