import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '../store';
import * as THREE from 'three';

export function SpringCameraShake() {
  const camera = useThree((state) => state.camera);
  const impact = useStore(state => state.cameraShakeImpact);
  
  // Spring state
  const offset = useRef(new THREE.Vector3());
  const velocity = useRef(new THREE.Vector3());
  const rotOffset = useRef(new THREE.Vector3());
  const rotVelocity = useRef(new THREE.Vector3());
  
  // Spring constants
  const stiffness = 800; // high stiffness for sharp impact
  const damping = 30; // underdamped to allow ringing
  
  const rotStiffness = 1000;
  const rotDamping = 35;

  useEffect(() => {
    if (impact > 0) {
      // Apply impulse based on impact force
      const force = Math.min(impact / 200, 15); // capped
      
      // Randomize direction
      velocity.current.set(
        (Math.random() - 0.5) * force,
        (Math.random() - 0.5) * force,
        (Math.random() - 0.5) * force
      );
      
      // Rotational impulse
      rotVelocity.current.set(
        (Math.random() - 0.5) * force * 0.1,
        (Math.random() - 0.5) * force * 0.1,
        (Math.random() - 0.5) * force * 0.1
      );
      
      // Reset impact in store so it can be triggered again
      useStore.setState({ cameraShakeImpact: 0 });
    }
  }, [impact]);

  useFrame((state, delta) => {
    // Clamp delta to prevent explosion on lag spikes
    const dt = Math.min(delta, 0.1);
    
    // Position Spring (Hooke's law: F = -kx - cv)
    const forceX = -stiffness * offset.current.x - damping * velocity.current.x;
    const forceY = -stiffness * offset.current.y - damping * velocity.current.y;
    const forceZ = -stiffness * offset.current.z - damping * velocity.current.z;
    
    velocity.current.x += forceX * dt;
    velocity.current.y += forceY * dt;
    velocity.current.z += forceZ * dt;
    
    offset.current.x += velocity.current.x * dt;
    offset.current.y += velocity.current.y * dt;
    offset.current.z += velocity.current.z * dt;

    // Rotation Spring
    const rForceX = -rotStiffness * rotOffset.current.x - rotDamping * rotVelocity.current.x;
    const rForceY = -rotStiffness * rotOffset.current.y - rotDamping * rotVelocity.current.y;
    const rForceZ = -rotStiffness * rotOffset.current.z - rotDamping * rotVelocity.current.z;
    
    rotVelocity.current.x += rForceX * dt;
    rotVelocity.current.y += rForceY * dt;
    rotVelocity.current.z += rForceZ * dt;
    
    rotOffset.current.x += rotVelocity.current.x * dt;
    rotOffset.current.y += rotVelocity.current.y * dt;
    rotOffset.current.z += rotVelocity.current.z * dt;

    // Apply offsets directly to camera
    // Since this hook runs after OrbitControls, it offsets the final camera transform
    camera.position.add(offset.current);
    camera.rotation.x += rotOffset.current.x;
    camera.rotation.y += rotOffset.current.y;
    camera.rotation.z += rotOffset.current.z;
  });

  return null;
}
