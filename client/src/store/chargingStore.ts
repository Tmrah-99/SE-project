import { create } from 'zustand';
import api from '../services/api';
import { ChargingSession, Station, Connector } from '../types';

interface ChargingState {
  activeSession: ChargingSession | null;
  isModalOpen: boolean;
  selectedStation: Station | null;
  selectedConnector: Connector | null;
  isSimulating: boolean;
  lastReceipt: any | null;

  openChargingModal: (station?: Station, connector?: Connector) => void;
  closeChargingModal: () => void;
  startSession: (stationId: string, connectorId: string, startSoc?: number, targetSoc?: number) => Promise<boolean>;
  updateLiveTelemetry: (currentSoc: number, kwhDelivered: number) => Promise<void>;
  stopSession: (finalKwh?: number, finalSoc?: number) => Promise<any>;
  fetchActiveSession: () => Promise<void>;
  clearReceipt: () => void;
}

export const useChargingStore = create<ChargingState>((set, get) => ({
  activeSession: null,
  isModalOpen: false,
  selectedStation: null,
  selectedConnector: null,
  isSimulating: false,
  lastReceipt: null,

  openChargingModal: (station, connector) => {
    set({
      isModalOpen: true,
      selectedStation: station || null,
      selectedConnector: connector || null,
    });
  },

  closeChargingModal: () => {
    set({ isModalOpen: false });
  },

  clearReceipt: () => {
    set({ lastReceipt: null });
  },

  fetchActiveSession: async () => {
    try {
      const res = await api.get('/sessions/active');
      if (res.data.success && res.data.hasActiveSession) {
        set({ activeSession: res.data.session });
      } else {
        set({ activeSession: null });
      }
    } catch (err) {
      console.warn('No active session found or unauthorized');
    }
  },

  startSession: async (stationId, connectorId, startSoc = 20, targetSoc = 80) => {
    try {
      const res = await api.post('/sessions/start', {
        stationId,
        connectorId,
        startSoc,
        targetSoc,
      });

      if (res.data.success) {
        set({
          activeSession: res.data.session,
          isModalOpen: true,
          lastReceipt: null,
        });
        return true;
      }
      return false;
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not start charging session');
      return false;
    }
  },

  updateLiveTelemetry: async (currentSoc, kwhDelivered) => {
    const session = get().activeSession;
    if (!session) return;

    try {
      const res = await api.patch(`/sessions/${session.id}/telemetry`, {
        currentSoc,
        kwhDelivered,
      });

      if (res.data.success) {
        set({ activeSession: res.data.session });
      }
    } catch (err) {
      console.error('Failed to update telemetry', err);
    }
  },

  stopSession: async (finalKwh, finalSoc) => {
    const session = get().activeSession;
    if (!session) return null;

    try {
      const res = await api.post(`/sessions/${session.id}/stop`, {
        finalKwh,
        finalSoc,
      });

      if (res.data.success) {
        set({
          activeSession: null,
          lastReceipt: res.data.receipt,
        });
        return res.data.receipt;
      }
      return null;
    } catch (err) {
      console.error('Failed to stop session', err);
      return null;
    }
  },
}));
