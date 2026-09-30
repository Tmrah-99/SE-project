import React, { useState } from 'react';
import { TripPlannerModal } from '../components/trip/TripPlannerModal';
import { Navigation2, Sparkles, MapPin, Zap, Battery, Clock, Compass } from 'lucide-react';

export const TripPlannerPage: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(true);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="p-8 rounded-3xl bg-gradient-to-r from-voltix-card via-[#121B2F] to-voltix-card border border-voltix-border flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-voltix-accent/10 border border-voltix-accent/30 text-voltix-accent text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Route & Charging Corridor Optimizer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Intercity EV Trip Planner
          </h1>
          <p className="text-xs text-voltix-dim max-w-xl">
            Never experience range anxiety. We calculate real-world highway consumption, vehicle aerodynamics, and reserve high-speed 350kW liquid-cooled stops along your path.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-6 py-3.5 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-xs font-black uppercase tracking-wider shadow-glow-primary transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
        >
          <Navigation2 className="w-4 h-4 fill-voltix-bg" />
          <span>Launch Trip Planner</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white">Dynamic Highway Corridor</h3>
          <p className="text-xs text-voltix-dim leading-relaxed">
            Identifies charging stations directly along major transit arteries including Riyadh-Jeddah, Riyadh-Qassim, and Dubai-Abu Dhabi.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-voltix-primary/20 text-voltix-primary flex items-center justify-center border border-voltix-primary/30">
            <Battery className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white">Arrival SOC Buffer</h3>
          <p className="text-xs text-voltix-dim leading-relaxed">
            Maintains a strict safety buffer to prevent stranding and estimates optimal charge targets (typically 80%) for maximum turnaround speed.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-voltix-card border border-voltix-border space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white">Accurate Turnaround Times</h3>
          <p className="text-xs text-voltix-dim leading-relaxed">
            Calculates exact minutes needed at 350kW vs 150kW stations so you can plan coffee breaks and work pods efficiently.
          </p>
        </div>
      </div>

      <TripPlannerModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
