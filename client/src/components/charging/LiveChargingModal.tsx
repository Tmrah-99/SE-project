import React, { useEffect, useRef, useState } from 'react';
import { useChargingStore } from '../../store/chargingStore';
import { Zap, X, Leaf, CheckCircle2 } from 'lucide-react';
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

  const [simulatedSoc, setSimulatedSoc] = useState(activeSession?.currentSoc ?? 20);
  const [simulatedKwh, setSimulatedKwh] = useState(activeSession?.kwhDelivered ?? 0);
  const [isStopping, setIsStopping] = useState(false);

  const socRef = useRef(simulatedSoc);
  const kwhRef = useRef(simulatedKwh);
  const lastSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    socRef.current = simulatedSoc;
    kwhRef.current = simulatedKwh;
  }, [simulatedSoc, simulatedKwh]);

  useEffect(() => {
    if (activeSession && activeSession.id !== lastSessionIdRef.current) {
      lastSessionIdRef.current = activeSession.id;
      setSimulatedSoc(activeSession.currentSoc);
      setSimulatedKwh(activeSession.kwhDelivered);
      socRef.current = activeSession.currentSoc;
      kwhRef.current = activeSession.kwhDelivered;
    }
    if (!activeSession) {
      lastSessionIdRef.current = null;
    }
  }, [activeSession]);

  useEffect(() => {
    if (!activeSession || activeSession.status !== 'CHARGING') return;

    const target = activeSession.targetSoc;
    const maxKwh = activeSession.station?.maxKwhPerSession ?? 150;

    const tickInterval = window.setInterval(() => {
      if (socRef.current >= target || kwhRef.current >= maxKwh) return;

      const nextSoc = Math.min(target, Math.round((socRef.current + 0.5) * 10) / 10);
      const nextKwh = Math.min(maxKwh, Math.round((kwhRef.current + 0.35) * 100) / 100);
      socRef.current = nextSoc;
      kwhRef.current = nextKwh;
      setSimulatedSoc(nextSoc);
      setSimulatedKwh(nextKwh);
    }, 2000);

    const syncInterval = window.setInterval(() => {
      void updateLiveTelemetry(socRef.current, kwhRef.current);
    }, 6000);

    return () => {
      window.clearInterval(tickInterval);
      window.clearInterval(syncInterval);
    };
  }, [
    activeSession?.id,
    activeSession?.status,
    activeSession?.targetSoc,
    activeSession?.station?.maxKwhPerSession,
    updateLiveTelemetry,
  ]);

  if (!isModalOpen) return null;

  const handleStopCharging = async () => {
    setIsStopping(true);
    const receipt = await stopSession(kwhRef.current, socRef.current);
    setIsStopping(false);

    if (receipt) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#0D7A52', '#1D4ED8', '#9A4A06'],
      });
    }
  };

  const handleClose = () => {
    clearReceipt();
    closeChargingModal();
  };

  const pricePerKwh = activeSession?.pricePerKwh ?? activeSession?.connector?.pricePerKwh ?? 0.28;
  const currentCost = Math.round(simulatedKwh * pricePerKwh * 100) / 100;
  const co2SavedKg = Math.round(simulatedKwh * 0.45 * 10) / 10;
  const powerKw = activeSession?.chargingPowerKw || 150;
  const targetSoc = activeSession?.targetSoc || 80;
  const targetReached = simulatedSoc >= targetSoc;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (simulatedSoc / 100) * circumference;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/35 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label={lastReceipt ? 'Charging receipt' : 'Active charging session'}
        className="relative w-full max-w-md bg-white border border-voltix-border rounded-2xl shadow-surface-lg overflow-hidden p-6"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close charging modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg border border-voltix-border text-voltix-muted hover:text-voltix-text hover:bg-voltix-cardHover"
        >
          <X className="w-4 h-4" />
        </button>

        {lastReceipt ? (
          <div className="space-y-5 pt-2">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-voltix-primarySoft text-voltix-primary mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-voltix-text">Charging complete</h2>
              <p className="text-xs text-voltix-dim">{lastReceipt.stationName}</p>
            </div>

            <div className="rounded-xl bg-voltix-bg border border-voltix-border divide-y divide-voltix-border text-xs tabular-nums">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-voltix-dim">Energy delivered</span>
                <span className="font-semibold text-voltix-text">{lastReceipt.kwhDelivered} kWh</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-voltix-dim">Locked rate</span>
                <span className="font-semibold text-voltix-text">${lastReceipt.pricePerKwh} / kWh</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-voltix-dim">Charger speed</span>
                <span className="font-semibold text-voltix-text">{lastReceipt.powerKw} kW</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-voltix-dim">CO₂ avoided</span>
                <span className="font-semibold text-voltix-primary">+{lastReceipt.co2SavedKg} kg</span>
              </div>
              <div className="flex justify-between px-4 py-3 text-sm font-semibold text-voltix-text bg-white rounded-b-xl">
                <span>Total charged</span>
                <span className="text-voltix-primary">${lastReceipt.totalCost}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold transition-colors"
            >
              Done
            </button>
          </div>
        ) : activeSession ? (
          <div className="space-y-5">
            <div className="pr-8">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-voltix-primarySoft text-voltix-primary text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-voltix-primary animate-pulse" />
                <span>{targetReached ? 'Target reached' : 'Charging in progress'}</span>
              </div>
              <h3 className="text-lg font-semibold text-voltix-text mt-1.5">
                {activeSession.station?.name || 'Charging Station'}
              </h3>
              <p className="text-xs text-voltix-dim tabular-nums">
                {activeSession.connector?.type?.replace('_', ' ') || 'CCS2'} · {powerKw} kW · ${pricePerKwh}/kWh locked
              </p>
            </div>

            <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  stroke="#EFF2EE"
                  strokeWidth="12"
                  fill="transparent"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  stroke="#0D7A52"
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <Zap className="w-5 h-5 text-voltix-primary fill-voltix-primary" />
                <span className="text-3xl font-bold text-voltix-text mt-1">{Math.round(simulatedSoc)}%</span>
                <span className="text-[11px] text-voltix-dim">Target {targetSoc}%</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
                <p className="text-[11px] text-voltix-dim">Power</p>
                <p className="text-sm font-semibold text-voltix-text mt-0.5">{powerKw} kW</p>
              </div>
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
                <p className="text-[11px] text-voltix-dim">Energy</p>
                <p className="text-sm font-semibold text-voltix-text mt-0.5">{simulatedKwh} kWh</p>
              </div>
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border">
                <p className="text-[11px] text-voltix-dim">Cost</p>
                <p className="text-sm font-semibold text-voltix-primary mt-0.5">${currentCost.toFixed(2)}</p>
              </div>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-voltix-primarySoft text-voltix-primary flex items-center justify-between text-xs tabular-nums">
              <span className="flex items-center gap-1.5 font-medium">
                <Leaf className="w-4 h-4" />
                <span>CO₂ avoided this session</span>
              </span>
              <span className="font-semibold">+{co2SavedKg} kg</span>
            </div>

            <button
              type="button"
              onClick={handleStopCharging}
              disabled={isStopping}
              className="w-full py-2.5 rounded-lg bg-voltix-danger hover:bg-[#991B1B] text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isStopping ? 'Finalizing invoice...' : 'Stop charging & disconnect'}
            </button>
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-voltix-dim">
            No active charging session. Select an available charger on the map to start.
          </div>
        )}
      </div>
    </div>
  );
};
