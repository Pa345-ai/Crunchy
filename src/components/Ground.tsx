import React, { useMemo } from 'react';
import { RigidBody } from '@react-three/rapier';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

import asphaltImage from '../assets/images/asphalt_texture_1783527107160.jpg';
import grassImage from '../assets/images/realistic_grass_1783569868506.jpg';

export function Ground() {
  const texture = useTexture(asphaltImage);
  const grassTexture = useTexture(grassImage);
  
  useMemo(() => {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 80);
    texture.anisotropy = 16;
    texture.colorSpace = THREE.SRGBColorSpace;
    
    grassTexture.wrapS = grassTexture.wrapT = THREE.RepeatWrapping;
    grassTexture.repeat.set(40, 80);
    grassTexture.anisotropy = 16;
    grassTexture.colorSpace = THREE.SRGBColorSpace;
  }, [texture, grassTexture]);

  const grassMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      map: grassTexture,
      roughness: 0.9,
      metalness: 0.05,
    });
  }, [grassTexture]);

  return (
    <group>
      {/* Central Road */}
      <RigidBody type="fixed" colliders="cuboid" friction={1.2}>
        <mesh receiveShadow position={[0, -0.5, 0]}>
          <boxGeometry args={[30, 1, 400]} />
          <meshStandardMaterial 
            map={texture} 
            color="#555555"
            roughness={0.8} 
            metalness={0.1}
          />
        </mesh>
      </RigidBody>

      {/* Center Dashed Line */}
      {Array.from({ length: 100 }).map((_, i) => (
        <mesh key={i} receiveShadow position={[0, 0.01, -200 + i * 4 + 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.3, 2]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.2} />
        </mesh>
      ))}

      {/* Side Solid Lines */}
      <mesh receiveShadow position={[-14.5, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 400]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>
      <mesh receiveShadow position={[14.5, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 400]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>

      {/* Side Grass Areas */}
      <RigidBody type="fixed" colliders="cuboid" friction={1.5}>
        <mesh receiveShadow position={[-115, -0.5, 0]}>
          <boxGeometry args={[200, 1, 400]} />
          <primitive object={grassMaterial} attach="material" />
        </mesh>
      </RigidBody>
      
      <RigidBody type="fixed" colliders="cuboid" friction={1.5}>
        <mesh receiveShadow position={[115, -0.5, 0]}>
          <boxGeometry args={[200, 1, 400]} />
          <primitive object={grassMaterial} attach="material" />
        </mesh>
      </RigidBody>
    </group>
  );
}
