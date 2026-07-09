import React, { useRef, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import treeImage from '../assets/images/realistic_tree_1783569783667.jpg';

export function Trees() {
  const treeTexture = useTexture(treeImage);
  
  const mesh1Ref = useRef<THREE.InstancedMesh>(null);
  const mesh2Ref = useRef<THREE.InstancedMesh>(null);
  
  const treeCount = 800;
  
  useLayoutEffect(() => {
    if (mesh1Ref.current && mesh2Ref.current) {
      const dummy1 = new THREE.Object3D();
      const dummy2 = new THREE.Object3D();
      
      for (let i = 0; i < treeCount; i++) {
        // Place trees on either side of the road
        const side = Math.random() > 0.5 ? 1 : -1;
        // Increase distance from road and spread
        const x = side * (25 + Math.random() * 180);
        const z = (Math.random() - 0.5) * 500;
        
        // Tree scale
        const scale = 12 + Math.random() * 10;
        
        // Base position (offset Y so bottom of texture is near ground)
        dummy1.position.set(x, scale / 2, z);
        const rotY = Math.random() * Math.PI;
        
        dummy1.rotation.set(0, rotY, 0);
        dummy1.scale.set(scale, scale, scale);
        dummy1.updateMatrix();
        mesh1Ref.current.setMatrixAt(i, dummy1.matrix);
        
        dummy2.position.copy(dummy1.position);
        dummy2.rotation.set(0, rotY + Math.PI / 2, 0);
        dummy2.scale.set(scale, scale, scale);
        dummy2.updateMatrix();
        mesh2Ref.current.setMatrixAt(i, dummy2.matrix);
      }
      
      mesh1Ref.current.instanceMatrix.needsUpdate = true;
      mesh2Ref.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      map: treeTexture,
      roughness: 0.8,
      side: THREE.DoubleSide,
      alphaTest: 0.5,
    });
    
    // Inject chroma key discard logic
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #ifdef USE_MAP
          vec4 texelColor = texture2D( map, vMapUv );
          diffuseColor *= texelColor;
          
          // Calculate distance to bright green
          vec3 chromaKey = vec3(0.0, 1.0, 0.0);
          float diff = length(texelColor.rgb - chromaKey);
          
          // Tweak the threshold to remove green background
          if (diff < 0.75 && texelColor.g > texelColor.r * 1.5 && texelColor.g > texelColor.b * 1.5) {
            discard;
          }
          
          // Additional pass for dark green/black bleeding from JPG artifacts
          if (texelColor.g > 0.6 && texelColor.r < 0.4 && texelColor.b < 0.4) {
            discard;
          }
        #endif
        `
      );
    };
    
    // Make sure it doesn't get culled if alpha drops
    mat.customProgramCacheKey = () => 'chromaKeyTree';
    
    return mat;
  }, [treeTexture]);

  return (
    <group>
      <instancedMesh ref={mesh1Ref} args={[undefined as any, undefined as any, treeCount]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <primitive object={material} attach="material" />
      </instancedMesh>
      <instancedMesh ref={mesh2Ref} args={[undefined as any, undefined as any, treeCount]} castShadow receiveShadow>
        <planeGeometry args={[1, 1]} />
        <primitive object={material} attach="material" />
      </instancedMesh>
    </group>
  );
}

