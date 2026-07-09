cat << 'APP_EOF' > src/App.tsx
import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { OrbitControls, Environment, ContactShadows, useTexture, BakeShadows } from '@react-three/drei';
import { EffectComposer, Bloom, N8AO, DepthOfField, Vignette, SMAA } from '@react-three/postprocessing';
import { Car } from './components/Car';
import { Ground } from './components/Ground';
import { Trees } from './components/Trees';
import { Obstacles } from './components/Obstacles';
import { UI } from './components/UI';
import { Effects } from './components/Effects';
import { SpringCameraShake } from './components/SpringCameraShake';

import skyImage from './assets/images/realistic_sky_1783569802192.jpg';
import * as THREE from 'three';

function Skybox() {
  const texture = useTexture(skyImage);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return <Environment map={texture} background />;
}

export default function App() {
  return (
    <div className="w-screen h-screen overflow-hidden bg-slate-950 relative font-sans">
      <UI />
      
      {/* 
        The Zero-UI Direct Sandbox View 
        Spawns the player directly into the physics simulation without clunky menus.
      */}
      <Canvas 
        shadows 
        camera={{ position: [15, 12, -25], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          {/* Environmental Lighting & Sky */}
          <Skybox />
          <ambientLight intensity={0.6} color="#e0f0ff" />
          <directionalLight
            castShadow
            position={[50, 80, -30]}
            intensity={3.5}
            color="#ffeedd"
            shadow-mapSize={[4096, 4096]}
            shadow-camera-left={-100}
            shadow-camera-right={100}
            shadow-camera-top={100}
            shadow-camera-bottom={-100}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          
          {/* Core Physics Engine Loop */}
          <Physics gravity={[0, -9.81, 0]}>
            <Car />
            <Obstacles />
            <Ground />
          </Physics>

          <Trees />
          
          <ContactShadows position={[0, -0.49, 0]} opacity={0.7} scale={150} blur={2.5} far={15} resolution={2048} color="#000000" />
          
          <Effects />
          
          <EffectComposer multisampling={0} disableNormalPass>
            <N8AO aoRadius={3} intensity={2} halfRes />
            <Bloom luminanceThreshold={1.2} mipmapBlur intensity={1.5} />
            <DepthOfField focusDistance={0.01} focalLength={0.05} bokehScale={2} height={480} />
            <SMAA />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>
          
          <OrbitControls 
            makeDefault 
            target={[0, 0, 0]} 
            minPolarAngle={0} 
            maxPolarAngle={Math.PI / 2 - 0.05}
            maxDistance={80}
            enableDamping
          />
          
          <SpringCameraShake />
        </Suspense>
      </Canvas>
    </div>
  );
}
APP_EOF
