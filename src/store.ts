import { create } from 'zustand';

interface SandboxState {
  obstacles: Array<{ id: string; type: 'box' | 'ramp' | 'pillar'; position: [number, number, number] }>;
  carVelocity: number;
  resetSignal: number;
  xrayMode: boolean;
  cameraShakeImpact: number;
  addObstacle: (type: 'box' | 'ramp' | 'pillar') => void;
  setCarVelocity: (v: number) => void;
  resetScene: () => void;
  toggleXrayMode: () => void;
  triggerCameraShake: (impact: number) => void;
}

export const useStore = create<SandboxState>((set) => ({
  obstacles: [
    { id: 'initial-ramp', type: 'ramp', position: [0, -1, 5] },
    { id: 'initial-box1', type: 'box', position: [0, 1, 15] },
    { id: 'initial-box2', type: 'box', position: [0, 3, 15] },
    { id: 'initial-pillar', type: 'pillar', position: [3, 3, 20] },
    { id: 'initial-pillar2', type: 'pillar', position: [-3, 3, 20] },
  ],
  carVelocity: 50,
  resetSignal: 0,
  xrayMode: false,
  cameraShakeImpact: 0,
  addObstacle: (type) =>
    set((state) => ({
      obstacles: [
        ...state.obstacles,
        {
          id: Math.random().toString(36).substring(7),
          type,
          position: [(Math.random() - 0.5) * 10, type === 'pillar' ? 3 : 5, Math.random() * 20 + 5],
        },
      ],
    })),
  setCarVelocity: (v) => set({ carVelocity: v }),
  resetScene: () => set((state) => ({ resetSignal: state.resetSignal + 1 })),
  toggleXrayMode: () => set((state) => ({ xrayMode: !state.xrayMode })),
  triggerCameraShake: (impact) => set({ cameraShakeImpact: impact }),
}));
