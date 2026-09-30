import React, { useEffect, useState } from 'react';
import { useChargingStore } from '../../store/chargingStore';
import {
  Zap,
  X,
  BatteryCharging,
  DollarSign,
  Leaf,
  Timer,
  CheckCircle2,
  Share2,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const LiveChargingModal: React.FC = () => {
  const {
    activeSession,
    isModalOpen,
    closeChargingModal,
    updateLiveTelemetry,
    stopSession,
    lastReceipt,
    clearReceipt,
  } = useChargingStore();

  const [simulatedSoc, setSimulatedSoc] = useState(activeSession?.currentSoc || 24);
  const [simulatedKwh, setSimulatedKwh] = useState(activeSession?.kwhDelivered || 0);
  const [isStopping, setIsStopping] = useState(false);

  // Sync state when active session changes
  useEffect(() => {
    if (activeSession) {
      setSimulatedSoc(activeSession.currentSoc);
      setSimulatedKwh(activeSession.kwhDelivered);
    }
  }, [activeSession]);

  // Live energy delivery ticker simulation
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'CHARGING') return;

    const interval = setInterval(() => {
      setSimulatedSoc((prevSoc) => {
        if (prevSoc >= activeSession.targetSoc) return prevSoc;
        const nextSoc = Math.min(activeSession.targetSoc, Math.round((prevSoc + 0.5) * 10) / 10);
        return nextSoc;
      });

      setSimulatedKwh((prevKwh) => {
        const nextKwh = Math.round((prevKwh + 0.35) * 100) / 100;
        return nextKwh;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [activeSession]);

  // Push telemetry periodically
  useEffect(() => {
    if (!activeSession) return;
    const saveTimer = setTimeout(() => {
      updateLiveTelemetry(simulatedSoc, simulatedKwh);
    }, 4000);
    return () => clearTimeout(saveTimer);
  }, [simulatedSoc, simulatedKwh]);

  if (!isModalOpen) return null;

  const handleStopCharging = async () => {
    setIsStopping(true);
    const receipt = await stopSession(simulatedKwh, simulatedSoc);
    setIsStopping(false);

    if (receipt) {
      // Fire celebratory confetti!
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10B981', '#06B6D4', '#3B82F6', '#F59E0B'],
      });
    }
  };

  const handleClose = () => {
    clearReceipt();
    closeChargingModal();
  };

  const pricePerKwh = activeSession?.connector?.pricePerKwh || 0.28;
  const currentCost = Math.round(simulatedKwh * pricePerKwh * 100) / 100;
  const co2SavedKg = Math.round(simulatedKwh * 0.45 * 10) / 10;
  const powerKw = activeSession?.chargingPowerKw || 150;

  // Battery circle circumference
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (simulatedSoc / 100) * circumference;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-voltix-card border border-voltix-border rounded-3xl shadow-glow-card overflow-hidden p-6 sm:p-8">
        
        {/* Close Icon */}
        <button
          onClick={handleClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-voltix-bg text-voltix-muted hover:text-white flex items-center justify-center border border-voltix-border transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* RECEIPT VIEW IF FINISHED */}
        {lastReceipt ? (
          <div className="text-center space-y-6 py-4 animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center shadow-glow-primary">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[11px] font-bold text-voltix-primary uppercase tracking-widest">
                Charging Session Complete
              </span>
              <h2 className="text-2xl font-extrabold text-white mt-1">
                Digital Energy Invoice
              </h2>
              <p className="text-xs text-voltix-dim mt-0.5">
                {lastReceipt.stationName}
              </p>
            </div>

            {/* Receipt Summary Grid */}
            <div className="p-4 rounded-2xl bg-voltix-bg border border-voltix-border divide-y divide-voltix-border/70 text-left text-xs">
              <div className="flex justify-between py-2 text-slate-300">
                <span className="text-voltix-dim">Energy Delivered</span>
                <span className="font-bold text-slate-100">{lastReceipt.kwhDelivered} kWh</span>
              </div>
              <div className="flex justify-between py-2 text-slate-300">
                <span className="text-voltix-dim">Rate</span>
                <span className="font-bold text-slate-100">${lastReceipt.pricePerKwh} / kWh</span>
              </div>
              <div className="flex justify-between py-2 text-slate-300">
                <span className="text-voltix-dim">Charging Speed</span>
                <span className="font-bold text-slate-100">{lastReceipt.powerKw} kW DC</span>
              </div>
              <div className="flex justify-between py-2 text-slate-300">
                <span className="text-voltix-dim">CO₂ Emissions Prevented</span>
                <span className="font-bold text-emerald-400">+{lastReceipt.co2SavedKg} kg CO₂</span>
              </div>
              <div className="flex justify-between py-3 text-sm font-black text-white">
                <span>Total Amount Charged</span>
                <span className="text-voltix-primary text-base">${lastReceipt.totalCost}</span>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="w-full py-3 rounded-2xl bg-voltix-primary hover:bg-voltix-primaryHover text-voltix-bg text-sm font-bold shadow-glow-primary transition-all"
            >
              Done & Return to Map
            </button>
          </div>
        ) : (
          /* ACTIVE CHARGING VIEW */
          <div className="text-center space-y-6">
            
            {/* Header */}
            <div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-voltix-primary/10 border border-voltix-primary/30 text-voltix-primary text-xs font-bold animate-pulse">
                <span className="w-2 h-2 rounded-full bg-voltix-primary animate-ping" />
                <span>HyperCharge In Progress</span>
              </div>
              <h3 className="text-xl font-extrabold text-white mt-2">
                {activeSession?.station?.name || 'Voltix Charging Station'}
              </h3>
              <p className="text-xs text-voltix-dim">
                {activeSession?.connector?.type?.replace('_', ' ') || 'CCS2'} • {powerKw} kW Super-DC
              </p>
            </div>

            {/* Circular Gauge */}
            <div className="relative w-56 h-56 mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 220 220">
                {/* Background Ring */}
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  className="text-voltix-bg"
                  strokeWidth="14"
                  stroke="currentColor"
                  fill="transparent"
                />
                {/* Glow Progress Ring */}
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  stroke="#10B981"
                  strokeWidth="14"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                  style={{
                    filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.7))',
                  }}
                />
              </svg>

              {/* Inside Gauge Info */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Zap className="w-6 h-6 text-voltix-primary animate-bounce fill-voltix-primary" />
                <span className="text-4xl font-black text-white tracking-tighter mt-1">
                  {Math.round(simulatedSoc)}%
                </span>
                <span className="text-[11px] font-semibold text-voltix-dim uppercase tracking-wider">
                  Target: {activeSession?.targetSoc || 80}%
                </span>
              </div>
            </div>

            {/* Telemetry Metrics Grid */}
            <div className="grid grid-cols-3 gap-2 text-left">
              <div className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-col">
                <span className="text-[10px] font-bold text-voltix-dim uppercase flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-voltix-primary" />
                  <span>Speed</span>
                </span>
                <span className="text-base font-black text-slate-100 mt-1">
                  {powerKw} <span className="text-[10px] text-voltix-dim font-normal">kW</span>
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-col">
                <span className="text-[10px] font-bold text-voltix-dim uppercase flex items-center space-x-1">
                  <BatteryCharging className="w-3 h-3 text-voltix-accent" />
                  <span>Energy</span>
                </span>
                <span className="text-base font-black text-slate-100 mt-1">
                  {simulatedKwh} <span className="text-[10px] text-voltix-dim font-normal">kWh</span>
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border flex flex-col">
                <span className="text-[10px] font-bold text-voltix-dim uppercase flex items-center space-x-1">
                  <DollarSign className="w-3 h-3 text-amber-400" />
                  <span>Cost</span>
                </span>
                <span className="text-base font-black text-voltix-primary mt-1">
                  ${currentCost}
                </span>
              </div>
            </div>

            {/* Eco Impact Live Pill */}
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs text-emerald-400">
              <div className="flex items-center space-x-2">
                <Leaf className="w-4 h-4 fill-emerald-400" />
                <span className="font-semibold">CO₂ Offset this session</span>
              </div>
              <span className="font-black text-sm">+{co2SavedKg} kg</span>
            </div>

            {/* Stop Charging Button */}
            <button
              onClick={handleStopCharging}
              disabled={isStopping}
              className="w-full py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-rose-900/40 transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <span>{isStopping ? 'Finalizing Invoice...' : 'Stop Charging & Disconnect'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
