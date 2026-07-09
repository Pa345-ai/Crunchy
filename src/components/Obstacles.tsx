import React, { useMemo } from 'react';
import { RigidBody } from '@react-three/rapier';
import { useStore } from '../store';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import rustyMetalImage from '../assets/images/rusty_metal_1783527161044.jpg';

export function Obstacles() {
  const { obstacles } = useStore();
  const metalTexture = useTexture(rustyMetalImage);

  useMemo(() => {
    metalTexture.wrapS = metalTexture.wrapT = THREE.RepeatWrapping;
  }, [metalTexture]);

  return (
    <>
      {obstacles.map((obs) => {
        if (obs.type === 'box') {
          return (
            <RigidBody key={obs.id} position={obs.position} mass={50} colliders="cuboid">
              <mesh castShadow receiveShadow>
                <boxGeometry args={[2, 2, 2]} />
                <meshStandardMaterial map={metalTexture} metalness={0.7} roughness={0.6} />
              </mesh>
            </RigidBody>
          );
        }
        if (obs.type === 'pillar') {
          return (
            <RigidBody key={obs.id} position={obs.position} mass={5000} type="fixed" colliders="cuboid">
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[1, 1, 8, 16]} />
                <meshStandardMaterial map={metalTexture} metalness={0.8} roughness={0.5} />
              </mesh>
            </RigidBody>
          );
        }
        if (obs.type === 'ramp') {
          return (
            <RigidBody key={obs.id} position={obs.position} rotation={[Math.PI / 8, 0, 0]} type="fixed" colliders="cuboid">
              <mesh castShadow receiveShadow>
                <boxGeometry args={[8, 1, 12]} />
                <meshStandardMaterial map={metalTexture} color="#ef4444" metalness={0.5} roughness={0.6} />
              </mesh>
            </RigidBody>
          );
        }
        return null;
      })}
    </>
  );
}
