import React, { useRef, useMemo, useState, useEffect, useLayoutEffect } from 'react';
import { RigidBody, RapierRigidBody, InstancedRigidBodies } from '@react-three/rapier';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store';
import { effectsState } from './Effects';
import { GLTF } from 'three-stdlib';

type GLTFResult = GLTF & {
  nodes: Record<string, THREE.Mesh>;
  materials: Record<string, THREE.Material>;
};

export function Car() {
  const bodyRef = useRef<RapierRigidBody>(null);
  const { carVelocity, resetSignal, xrayMode } = useStore();
  
  // Load Ferrari Model
  const { nodes, materials } = useGLTF('/models/ferrari.glb') as unknown as GLTFResult;

  // Ultra-realistic Body Material
  const bodyMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#990000',
    metalness: 0.9,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 2.5,
    wireframe: xrayMode,
    transparent: xrayMode,
    opacity: xrayMode ? 0.6 : 1,
  }), [xrayMode]);

  useEffect(() => {
    // Enhance GLTF materials for maximum realism
    if (materials) {
      Object.values(materials).forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.envMapIntensity = 2.0;
        }
      });
      
      // Specifically target glass for realistic reflections and transmission
      if (materials.Glass_Gray && materials.Glass_Gray instanceof THREE.MeshStandardMaterial) {
        materials.Glass_Gray = new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          metalness: 0.9,
          roughness: 0.05,
          transmission: 1.0,
          ior: 1.5,
          thickness: 0.1,
          envMapIntensity: 2.0,
          transparent: true,
        });
      }
      
      if (materials.metal_chrome && materials.metal_chrome instanceof THREE.MeshStandardMaterial) {
        materials.metal_chrome.metalness = 1.0;
        materials.metal_chrome.roughness = 0.05;
        materials.metal_chrome.envMapIntensity = 3.0;
      }
      
      if (materials.metal_gray && materials.metal_gray instanceof THREE.MeshStandardMaterial) {
        materials.metal_gray.metalness = 0.9;
        materials.metal_gray.roughness = 0.4;
        materials.metal_gray.envMapIntensity = 1.5;
      }
    }
  }, [materials]);

  // Clone geometry so we can safely deform it without affecting other instances/cache
  const bodyGeometry = useMemo(() => {
    const geo = nodes.body.geometry.clone();
    if (geo.index) return geo.toNonIndexed(); // Important for face-level deformation!
    return geo;
  }, [nodes.body]);
  
  const initialVertices = useMemo(() => new Float32Array(bodyGeometry.attributes.position.array), [bodyGeometry]);
  
  const [detachedParts, setDetachedParts] = useState({ wheelFL: false, wheelFR: false, wheelRL: false, wheelRR: false });
  const [windshieldBroken, setWindshieldBroken] = useState(false);

  useLayoutEffect(() => {
    Object.values(materials).forEach((material: any) => {
      if (material.isMeshStandardMaterial || material.isMeshPhysicalMaterial) {
        material.envMapIntensity = 2.0;
        if (material.name.includes('Red') || material.name.includes('Paint') || material.name.includes('Body')) {
          if (!material.isMeshPhysicalMaterial) {
             material = new THREE.MeshPhysicalMaterial().copy(material);
          }
          material.clearcoat = 1.0;
          material.clearcoatRoughness = 0.1;
          material.roughness = 0.2;
        }
      }
    });
  }, [materials]);
  const [fuelTankRuptured, setFuelTankRuptured] = useState(false);

  const glassCount = 150;
  const glassInstances = useMemo(() => {
      return Array.from({ length: glassCount }, (_, i) => ({
          key: i,
          position: [
              (Math.random() - 0.5) * 1.6,
              1.0 + (Math.random() - 0.5) * 0.4,
              0.95 + (Math.random() - 0.5) * 0.1
          ] as [number, number, number]
      }));
  }, []);

  useEffect(() => {
    // Reset Car Physics State
    if (bodyRef.current) {
      bodyRef.current.setTranslation({ x: 0, y: 2, z: -15 }, true);
      bodyRef.current.setLinvel({ x: 0, y: 0, z: carVelocity }, true);
      bodyRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    
    // Reset Mesh Deformation
    const positions = bodyGeometry.attributes.position;
    for (let i = 0; i < initialVertices.length; i++) {
      positions.array[i] = initialVertices[i];
    }
    positions.needsUpdate = true;
    bodyGeometry.computeVertexNormals();

    const colors = bodyGeometry.attributes.color;
    if (colors) {
      for(let i=0; i<colors.count; i++) colors.setXYZ(i, 1, 1, 1);
      colors.needsUpdate = true;
    }
    
    setDetachedParts({ wheelFL: false, wheelFR: false, wheelRL: false, wheelRR: false });
    setWindshieldBroken(false);
    setFuelTankRuptured(false);
    effectsState.reset();
  }, [resetSignal, carVelocity, initialVertices, bodyGeometry]);

  useFrame(() => {
     if (fuelTankRuptured && bodyRef.current && !xrayMode) {
        const pos = bodyRef.current.translation();
        effectsState.emitFluid(new THREE.Vector3(pos.x, pos.y - 0.4, pos.z - 1.8), 2);
     }
  });

  const handleCollision = (e: any) => {
    if (!bodyRef.current) return;
    
    const vel = bodyRef.current.linvel();
    const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
    const impactForce = Math.abs(e.totalForceMagnitude || (carVelocity * 100)); 
    
    if (impactForce > 500) {
      const positions = bodyGeometry.attributes.position;
      const vertex = new THREE.Vector3();
      let deformed = false;

      // Procedural Soft-Body Deformation on the Ferrari body
      for (let i = 0; i < positions.count; i++) {
        vertex.fromBufferAttribute(positions, i);
        
        // Random crumple based on probability to simulate crash damage globally but weighted towards edges
        if (Math.random() > 0.8) {
          const deformationAmount = Math.min(impactForce / 8000, 0.4);
          vertex.x += (Math.random() - 0.5) * deformationAmount;
          vertex.y += (Math.random() - 0.5) * deformationAmount;
          vertex.z += (Math.random() - 0.5) * deformationAmount;
          
          positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
          deformed = true;
        }
      }

      if (deformed) {
        positions.needsUpdate = true;
        bodyGeometry.computeVertexNormals();
      }

      if (impactForce > 1500 && !windshieldBroken) setWindshieldBroken(true);
      if (impactForce > 2500 && !fuelTankRuptured) setFuelTankRuptured(true);
      if (impactForce > 3000 && !detachedParts.wheelFL) setDetachedParts(p => ({ ...p, wheelFL: true }));
      if (impactForce > 3500 && !detachedParts.wheelFR) setDetachedParts(p => ({ ...p, wheelFR: true }));
      if (impactForce > 4000 && !detachedParts.wheelRL) setDetachedParts(p => ({ ...p, wheelRL: true }));
      if (impactForce > 4500 && !detachedParts.wheelRR) setDetachedParts(p => ({ ...p, wheelRR: true }));
    }
    
    if (speed > 10 && impactForce > 200 && !xrayMode) {
       const normal = new THREE.Vector3((Math.random() - 0.5), Math.random(), (Math.random() - 0.5)).normalize();
       const pos = bodyRef.current.translation();
       pos.x += (Math.random() - 0.5) * 2; pos.y -= 0.5; pos.z += (Math.random() - 0.5) * 2;
       effectsState.emitSparks(new THREE.Vector3(pos.x, pos.y, pos.z), normal, Math.min(Math.floor(impactForce / 20), 100));
       useStore.getState().triggerCameraShake(impactForce);
    }
  };

  return (
    <>
      <RigidBody 
        ref={bodyRef} 
        position={[0, 2, -15]} 
        mass={1600} 
        colliders="cuboid"
        onCollisionEnter={handleCollision}
        linearDamping={0.5}
        angularDamping={0.5}
      >
        <group dispose={null} scale={1.2}>
          <group position={[0, 0.676, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
            <mesh geometry={nodes.trim.geometry} material={materials.Leather_red} position={[-0.379, -0.004, -0.016]} />
            <mesh geometry={nodes.lights_red.geometry} material={materials.Taillight_Glass} position={[0.913, -0.004, -0.006]} />
            <mesh geometry={nodes.plastic_gray.geometry} material={materials.plastic_gray} position={[0.108, -0.001, -0.029]} />
            <mesh geometry={nodes.metal.geometry} material={materials.metal_gray} position={[0.218, -0.005, -0.002]} />
            <mesh geometry={nodes.lights.geometry} material={materials.Projector_Glass} position={[-1.845, -0.002, -0.067]} />
            <mesh geometry={nodes.leds.geometry} material={materials.Turn_Signal_LED} position={[-1.265, -0.001, 0.022]} />
            <mesh geometry={nodes.leather.geometry} material={materials.Leather} position={[-0.348, -0.002, -0.031]} />
            <mesh geometry={nodes.interior_light.geometry} material={materials.Interior_dark} position={[0.005, -0.004, -0.004]} />
            <mesh geometry={nodes.grills.geometry} material={materials.Tires} position={[0.048, -0.007, -0.033]} />
            {!windshieldBroken && <mesh geometry={nodes.glass.geometry} material={materials.Glass_Gray} position={[0.001, -0.002, 0.194]} />}
            <mesh geometry={nodes.chrome.geometry} material={materials.metal_chrome} position={[0.033, 0, 0.007]} />
            <mesh geometry={nodes.carpet.geometry} material={materials.Carpet} position={[-0.281, -0.004, -0.235]} />
            <mesh geometry={nodes.carbon_fibre_trim.geometry} material={materials.Carbon_Fiber} position={[-0.177, -0.002, -0.04]} />
            <mesh geometry={nodes.carbon_fibre.geometry} material={materials.Carbon_Fiber} position={[-0.438, -0.346, 0.118]} />
            <mesh geometry={nodes.brakes.geometry} material={materials.Taillight_Glass} position={[1.989, -0.004, 0.2]} />
            <mesh geometry={nodes.interior_dark.geometry} material={materials.Interior_light} position={[0.003, 0, 0.011]} />
            <mesh geometry={bodyGeometry} material={bodyMaterial} position={[-0.005, 0, 0.022]} castShadow receiveShadow />
            <mesh geometry={nodes.blue.geometry} material={materials._0098_DodgerBlue} position={[-0.35, -0.435, 0.068]} />
            <mesh geometry={nodes.wipers.geometry} material={materials.Tires} position={[-1.089, 0.006, 0.11]} />
            <mesh geometry={nodes.yellow_trim.geometry} material={materials.Ferrari_Yellow} position={[-1.397, -0.003, 0.047]} />
          </group>

          {/* Wheel RR */}
          {!detachedParts.wheelRR && (
            <group position={[0.824, 0.358, 1.496]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh geometry={nodes.wheel.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
              <mesh geometry={nodes.tire.geometry} material={materials.Tires} position={[-0.005, 0, 0]} />
              <mesh geometry={nodes.rim_rr.geometry} material={materials.metal_gray} position={[0.125, 0, -0.001]} />
              <mesh geometry={nodes.centre.geometry} material={materials.Ferrari_Yellow} position={[0.113, 0, -0.001]} />
              <mesh geometry={nodes.brake.geometry} material={materials.metal_gray} position={[0.009, 0.001, -0.001]} />
              <mesh geometry={nodes.nuts.geometry} material={materials.Interior_dark} position={[0.103, 0, 0.006]} />
            </group>
          )}

          {/* Wheel RL */}
          {!detachedParts.wheelRL && (
            <group position={[-0.821, 0.358, 1.495]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh geometry={nodes.tire_1.geometry} material={materials.Tires} position={[0.006, 0, 0]} />
              <mesh geometry={nodes.brake_1.geometry} material={materials.metal_gray} position={[-0.018, -0.001, -0.001]} />
              <mesh geometry={nodes.centre_1.geometry} material={materials.Ferrari_Yellow} position={[-0.113, 0, -0.001]} />
              <mesh geometry={nodes.wheel_1.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
              <mesh geometry={nodes.rim_rl.geometry} material={materials.metal_gray} position={[-0.125, 0, -0.001]} />
              <mesh geometry={nodes.nuts_1.geometry} material={materials.Interior_dark} position={[-0.103, 0, 0.006]} />
            </group>
          )}

          {/* Wheel FL */}
          {!detachedParts.wheelFL && (
            <group position={[-0.843, 0.358, -1.155]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh geometry={nodes.rim_fl.geometry} material={materials.metal_gray} position={[-0.114, 0, -0.001]} />
              <mesh geometry={nodes.brake_2.geometry} material={materials.metal_gray} position={[-0.002, -0.001, -0.001]} />
              <mesh geometry={nodes.centre_2.geometry} material={materials.Ferrari_Yellow} position={[-0.102, 0, -0.001]} />
              <mesh geometry={nodes.nuts_2.geometry} material={materials.Interior_dark} position={[-0.094, 0, 0.006]} />
              <mesh geometry={nodes.wheel_2.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
              <mesh geometry={nodes.tire_2.geometry} material={materials.Tires} position={[0.005, 0, 0]} />
            </group>
          )}

          {/* Wheel FR */}
          {!detachedParts.wheelFR && (
            <group position={[0.829, 0.361, -1.154]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh geometry={nodes.brake_3.geometry} material={materials.metal_gray} position={[0.001, 0, -0.001]} />
              <mesh geometry={nodes.centre_3.geometry} material={materials.Ferrari_Yellow} position={[0.102, 0, -0.001]} />
              <mesh geometry={nodes.wheel_3.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
              <mesh geometry={nodes.rim_fr.geometry} material={materials.metal_gray} position={[0.114, 0, -0.001]} />
              <mesh geometry={nodes.tire_3.geometry} material={materials.Tires} position={[-0.005, 0, 0]} />
              <mesh geometry={nodes.nuts_3.geometry} material={materials.Interior_dark} position={[0.094, 0, 0.006]} />
            </group>
          )}
          
          {/* Steering */}
          <group position={[-0.346, 0.799, -0.346]} rotation={[-1.92, 0, 0]}>
            <mesh geometry={nodes.steering_carbon.geometry} material={materials.Carbon_Fiber} position={[0, 0.016, 0.006]} rotation={[Math.PI / 9, 0, 0]} />
            <mesh geometry={nodes.steering_centre.geometry} material={materials.Ferrari_Yellow} />
            <mesh geometry={nodes.steering_column.geometry} material={materials.Interior_dark} position={[0, 0.068, -0.015]} rotation={[Math.PI / 9, 0, 0]} />
            <mesh geometry={nodes.steering_leather.geometry} material={materials.Leather} position={[0, 0.015, 0.007]} rotation={[Math.PI / 9, 0, 0]} />
            <mesh geometry={nodes.steering_metal.geometry} material={materials.metal_gray} position={[0.086, 0.021, -0.066]} rotation={[Math.PI / 9, 0, 0]} />
            <mesh geometry={nodes.steering_red_lights.geometry} material={materials.Taillight_Glass} position={[0.006, 0.02, -0.072]} rotation={[Math.PI / 9, 0, 0]} />
            <mesh geometry={nodes.steering_trim.geometry} material={materials.Leather_red} position={[0, 0.016, -0.075]} rotation={[Math.PI / 9, 0, 0]} />
          </group>
        </group>
      </RigidBody>

      {/* DETACHED WHEELS */}
      {detachedParts.wheelRR && (
        <RigidBody position={[0.824, 0.358 + 1, bodyRef.current?.translation().z || 0 + 1.496]} mass={20} colliders="hull">
          <group rotation={[-Math.PI / 2, 0, 0]} scale={1.2}>
            <mesh geometry={nodes.wheel.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
            <mesh geometry={nodes.tire.geometry} material={materials.Tires} position={[-0.005, 0, 0]} />
            <mesh geometry={nodes.rim_rr.geometry} material={materials.metal_gray} position={[0.125, 0, -0.001]} />
            <mesh geometry={nodes.centre.geometry} material={materials.Ferrari_Yellow} position={[0.113, 0, -0.001]} />
          </group>
        </RigidBody>
      )}
      
      {detachedParts.wheelRL && (
        <RigidBody position={[-0.821, 0.358 + 1, bodyRef.current?.translation().z || 0 + 1.495]} mass={20} colliders="hull">
          <group rotation={[-Math.PI / 2, 0, 0]} scale={1.2}>
            <mesh geometry={nodes.tire_1.geometry} material={materials.Tires} position={[0.006, 0, 0]} />
            <mesh geometry={nodes.centre_1.geometry} material={materials.Ferrari_Yellow} position={[-0.113, 0, -0.001]} />
            <mesh geometry={nodes.wheel_1.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
            <mesh geometry={nodes.rim_rl.geometry} material={materials.metal_gray} position={[-0.125, 0, -0.001]} />
          </group>
        </RigidBody>
      )}

      {detachedParts.wheelFL && (
        <RigidBody position={[-0.843, 0.358 + 1, bodyRef.current?.translation().z || 0 - 1.155]} mass={20} colliders="hull">
          <group rotation={[-Math.PI / 2, 0, 0]} scale={1.2}>
            <mesh geometry={nodes.rim_fl.geometry} material={materials.metal_gray} position={[-0.114, 0, -0.001]} />
            <mesh geometry={nodes.centre_2.geometry} material={materials.Ferrari_Yellow} position={[-0.102, 0, -0.001]} />
            <mesh geometry={nodes.wheel_2.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
            <mesh geometry={nodes.tire_2.geometry} material={materials.Tires} position={[0.005, 0, 0]} />
          </group>
        </RigidBody>
      )}

      {detachedParts.wheelFR && (
        <RigidBody position={[0.829, 0.358 + 1, bodyRef.current?.translation().z || 0 - 1.154]} mass={20} colliders="hull">
          <group rotation={[-Math.PI / 2, 0, 0]} scale={1.2}>
            <mesh geometry={nodes.centre_3.geometry} material={materials.Ferrari_Yellow} position={[0.102, 0, -0.001]} />
            <mesh geometry={nodes.wheel_3.geometry} material={materials.metal_gray} position={[0, 0, -0.001]} />
            <mesh geometry={nodes.rim_fr.geometry} material={materials.metal_gray} position={[0.114, 0, -0.001]} />
            <mesh geometry={nodes.tire_3.geometry} material={materials.Tires} position={[-0.005, 0, 0]} />
          </group>
        </RigidBody>
      )}

      {windshieldBroken && !xrayMode && (
        <InstancedRigidBodies instances={glassInstances} colliders="cuboid" mass={0.01}>
          <instancedMesh args={[undefined as any, undefined as any, glassCount]} castShadow receiveShadow>
            <boxGeometry args={[0.06, 0.06, 0.06]} />
            <meshStandardMaterial color="#cbd5e1" transparent opacity={0.7} roughness={0.1} metalness={0.9} />
          </instancedMesh>
        </InstancedRigidBodies>
      )}
    </>
  );
}

useGLTF.preload('/models/ferrari.glb');
