import React from 'react';
import { useStore } from '../store';
import { Play, RotateCcw, Box, Triangle, AlignCenterVertical, Activity } from 'lucide-react';
import crashIcon from '../assets/images/crash_icon_1783523512720.jpg';

export function UI() {
  const { addObstacle, carVelocity, setCarVelocity, resetScene, xrayMode, toggleXrayMode } = useStore();

  return (
    <div className="absolute top-0 left-0 w-full p-6 z-10 pointer-events-none select-none flex justify-between">
      <div className="flex flex-col gap-6 max-w-sm pointer-events-auto">
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/50 p-5 rounded-2xl text-white shadow-2xl">
          <h1 className="text-2xl font-black mb-1 text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-red-500 to-rose-600 uppercase tracking-widest drop-shadow-sm">
            CrunchEngine
          </h1>
          <p className="text-xs text-slate-400 mb-6 font-mono font-medium tracking-wide">Car Crash Physics Sandbox</p>

          
          <div className="space-y-6">
            <div>
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex justify-between items-center">
                <span>Impact Velocity</span>
                <span className="text-orange-400 bg-orange-400/10 px-2 py-1 rounded-md">{carVelocity} km/h</span>
              </label>
              <input 
                type="range" 
                min="10" 
                max="200" 
                step="5"
                value={carVelocity} 
                onChange={(e) => setCarVelocity(parseInt(e.target.value))}
                className="w-full accent-orange-500 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer hover:accent-orange-400 transition-all"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={resetScene}
                className="flex items-center justify-center gap-2 bg-gradient-to-br from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white py-3 px-4 rounded-xl font-black tracking-wide shadow-lg hover:shadow-orange-500/20 transition-all active:scale-95"
              >
                <Play size={18} fill="currentColor" /> LAUNCH
              </button>
              <button 
                onClick={resetScene}
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white py-3 px-4 rounded-xl font-bold tracking-wide border border-slate-700 transition-all active:scale-95"
              >
                <RotateCcw size={18} /> RESET
              </button>
            </div>
            <button 
              onClick={toggleXrayMode}
              className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold tracking-wide border transition-all active:scale-95 ${xrayMode ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'}`}
            >
              <Activity size={18} /> {xrayMode ? 'STRUCTURAL X-RAY: ON' : 'STRUCTURAL X-RAY: OFF'}
            </button>
          </div>
        </div>

        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/50 p-5 rounded-2xl text-white shadow-2xl">
          <h2 className="text-xs font-black mb-4 text-slate-400 uppercase tracking-widest">
            Sandbox Tools
          </h2>
          <div className="grid grid-cols-3 gap-3">
            <button 
              onClick={() => addObstacle('box')}
              className="flex flex-col items-center justify-center gap-3 bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 py-4 px-2 rounded-xl transition-all group active:scale-95 hover:border-amber-500/30 hover:shadow-[0_0_15px_rgba(245,158,11,0.1)]"
            >
              <Box size={24} className="text-amber-400 group-hover:scale-110 transition-transform duration-300" />
              <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider">Box</span>
            </button>
            <button 
              onClick={() => addObstacle('ramp')}
              className="flex flex-col items-center justify-center gap-3 bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 py-4 px-2 rounded-xl transition-all group active:scale-95 hover:border-red-500/30 hover:shadow-[0_0_15px_rgba(239,68,68,0.1)]"
            >
              <Triangle size={24} className="text-red-400 group-hover:scale-110 transition-transform duration-300" fill="currentColor" fillOpacity={0.2} />
              <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider">Ramp</span>
            </button>
            <button 
              onClick={() => addObstacle('pillar')}
              className="flex flex-col items-center justify-center gap-3 bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 py-4 px-2 rounded-xl transition-all group active:scale-95 hover:border-slate-300/30 hover:shadow-[0_0_15px_rgba(203,213,225,0.1)]"
            >
              <AlignCenterVertical size={24} className="text-slate-300 group-hover:scale-110 transition-transform duration-300" />
              <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider">Pillar</span>
            </button>
          </div>
        </div>
      </div>

      <div className="pointer-events-auto hidden md:block">
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/50 p-2 rounded-2xl shadow-2xl relative group overflow-hidden">
           <img 
              src={crashIcon} 
              alt="Game Promo Thumbnail" 
              className="w-48 h-48 object-cover rounded-xl border border-slate-600 transition-transform duration-500 group-hover:scale-105" 
           />
           <div className="absolute bottom-4 left-4 right-4 text-center bg-black/60 backdrop-blur-md py-1 rounded-lg border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
              <p className="text-[10px] font-bold text-white uppercase tracking-widest">Store Thumbnail Preview</p>
           </div>
        </div>
      </div>
    </div>
  );
}
