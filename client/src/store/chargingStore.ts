import { create } from 'zustand';
import api from '../services/api';
import { ChargingSession, Station, Connector } from '../types';

interface ChargingState {
  activeSession: ChargingSession | null;
  isModalOpen: boolean;
  selectedStation: Station | null;
  selectedConnector: Connector | null;
  isStarting: boolean;
  lastReceipt: any | null;

  openChargingModal: (station?: Station, connector?: Connector) => Promise<void>;
  closeChargingModal: () => void;
  clearActiveSession: () => void;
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
  isStarting: false,
  lastReceipt: null,

  openChargingModal: async (station, connector) => {
    // If re-opening an existing live session without selecting a new plug
    if (!station || !connector) {
      if (get().activeSession || get().lastReceipt) {
        set({ isModalOpen: true });
      }
      return;
    }

    // If the driver already has an active session in progress, show it instead of starting a duplicate
    if (get().activeSession && get().activeSession?.status === 'CHARGING') {
      set({ isModalOpen: true });
      return;
    }

    set({
      selectedStation: station,
      selectedConnector: connector,
      isStarting: true,
      lastReceipt: null,
    });

    const ok = await get().startSession(station.id, connector.id, 20, 80);
    set({ isStarting: false });
    if (ok) {
      set({ isModalOpen: true });
    }
  },

  closeChargingModal: () => {
    set({ isModalOpen: false });
  },

  clearActiveSession: () => {
    set({
      activeSession: null,
      isModalOpen: false,
      selectedStation: null,
      selectedConnector: null,
      lastReceipt: null,
    });
  },

  clearReceipt: () => {
    set({ lastReceipt: null });
  },

  fetchActiveSession: async () => {
    const token = localStorage.getItem('voltix_token');
    if (!token) {
      set({ activeSession: null });
      return;
    }
    try {
      const res = await api.get('/sessions/active');
      if (res.data.success && res.data.hasActiveSession) {
        set({ activeSession: res.data.session });
      } else {
        set({ activeSession: null });
      }
    } catch {
      set({ activeSession: null });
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
      alert(err.response?.data?.message || 'Could not start charging session. Please sign in as a Car Owner.');
      return false;
    }
  },

  updateLiveTelemetry: async (currentSoc, kwhDelivered) => {
    const session = get().activeSession;
    if (!session || session.status !== 'CHARGING') return;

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
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to stop charging session');
      return null;
    }
  },
}));
