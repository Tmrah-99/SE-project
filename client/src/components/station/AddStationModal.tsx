import React, { useState } from 'react';
import { X, Building2, Zap, MapPin, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { Station } from '../../types';

interface AddStationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStationAdded: (station: Station) => void;
}

export const AddStationModal: React.FC<AddStationModalProps> = ({
  isOpen,
  onClose,
  onStationAdded,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Riyadh');
  const [lat, setLat] = useState('24.7500');
  const [lng, setLng] = useState('46.6700');
  const [operator, setOperator] = useState('Voltix Network Hub');
  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80'
  );
  const [amenities, setAmenities] = useState('Cafe, WiFi, Restroom, Lounge');
  const [is24Hours, setIs24Hours] = useState(true);
  const [connectors, setConnectors] = useState([
    { type: 'CCS2', powerKw: 350, pricePerKwh: 0.32, totalCount: 6, availableCount: 5 },
    { type: 'TYPE_2', powerKw: 22, pricePerKwh: 0.18, totalCount: 4, availableCount: 3 },
  ]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAddConnector = () => {
    setConnectors([
      ...connectors,
      { type: 'CCS2', powerKw: 150, pricePerKwh: 0.28, totalCount: 4, availableCount: 4 },
    ]);
  };

  const handleRemoveConnector = (idx: number) => {
    setConnectors(connectors.filter((_, i) => i !== idx));
  };

  const handleQuickCity = (cityName: string, defaultLat: string, defaultLng: string) => {
    setCity(cityName);
    setLat(defaultLat);
    setLng(defaultLng);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !address) return;

    try {
      setLoading(true);
      const res = await api.post('/stations', {
        name,
        description,
        address,
        city,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        operator,
        imageUrl,
        amenities,
        is24Hours,
        connectors,
      });

      if (res.data.success) {
        onStationAdded(res.data.station);
        onClose();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create station');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-voltix-card border border-voltix-border rounded-3xl shadow-glow-card overflow-hidden p-6 sm:p-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Add New Charging Station
              </h2>
              <p className="text-xs text-voltix-dim">
                Station Manager Console • Provision new charging infrastructure
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-voltix-bg text-voltix-muted hover:text-white flex items-center justify-center border border-voltix-border"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Coordinates Presets */}
        <div className="flex items-center space-x-2 text-xs">
          <span className="text-voltix-dim font-bold uppercase text-[10px]">Quick City Preset:</span>
          <button
            type="button"
            onClick={() => handleQuickCity('Riyadh', '24.7136', '46.6753')}
            className="px-2.5 py-1 rounded-lg bg-voltix-bg border border-voltix-border text-slate-300 hover:text-voltix-primary text-xs"
          >
            Riyadh
          </button>
          <button
            type="button"
            onClick={() => handleQuickCity('Jeddah', '21.5433', '39.1728')}
            className="px-2.5 py-1 rounded-lg bg-voltix-bg border border-voltix-border text-slate-300 hover:text-voltix-primary text-xs"
          >
            Jeddah
          </button>
          <button
            type="button"
            onClick={() => handleQuickCity('Dubai', '25.2048', '55.2708')}
            className="px-2.5 py-1 rounded-lg bg-voltix-bg border border-voltix-border text-slate-300 hover:text-voltix-primary text-xs"
          >
            Dubai
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-voltix-dim uppercase">Station Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Voltix UltraHub Olaya"
                className="w-full px-3.5 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-voltix-dim uppercase">Operator Network</label>
              <input
                type="text"
                value={operator}
                onChange={(e) => setOperator(e.target.value)}
                placeholder="e.g. Voltix SuperCharge"
                className="w-full px-3.5 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-voltix-dim uppercase">Address</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. King Fahd Road, Gate 3"
                className="w-full px-3.5 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-voltix-dim uppercase">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-voltix-dim uppercase">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-voltix-dim uppercase">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Connectors Configurator */}
          <div className="space-y-2 pt-2 border-t border-voltix-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-voltix-dim uppercase">
                Charging Connectors & Rates
              </span>
              <button
                type="button"
                onClick={handleAddConnector}
                className="px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-xs font-semibold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Connector</span>
              </button>
            </div>

            <div className="space-y-2">
              {connectors.map((c, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl bg-voltix-bg border border-voltix-border grid grid-cols-2 sm:grid-cols-5 gap-2 items-center text-xs"
                >
                  <select
                    value={c.type}
                    onChange={(e) => {
                      const updated = [...connectors];
                      updated[idx].type = e.target.value;
                      setConnectors(updated);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-voltix-card border border-voltix-border text-white text-xs"
                  >
                    <option value="CCS2">CCS2</option>
                    <option value="TESLA_SUPERCHARGER">Tesla Supercharger</option>
                    <option value="TYPE_2">Type 2</option>
                    <option value="CHAdeMO">CHAdeMO</option>
                    <option value="GB_T">GB/T</option>
                  </select>

                  <input
                    type="number"
                    value={c.powerKw}
                    placeholder="kW"
                    onChange={(e) => {
                      const updated = [...connectors];
                      updated[idx].powerKw = parseFloat(e.target.value);
                      setConnectors(updated);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-voltix-card border border-voltix-border text-white text-xs"
                  />

                  <input
                    type="number"
                    step="0.01"
                    value={c.pricePerKwh}
                    placeholder="$/kWh"
                    onChange={(e) => {
                      const updated = [...connectors];
                      updated[idx].pricePerKwh = parseFloat(e.target.value);
                      setConnectors(updated);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-voltix-card border border-voltix-border text-white text-xs"
                  />

                  <input
                    type="number"
                    value={c.totalCount}
                    placeholder="Total Plugs"
                    onChange={(e) => {
                      const updated = [...connectors];
                      updated[idx].totalCount = parseInt(e.target.value, 10);
                      updated[idx].availableCount = parseInt(e.target.value, 10);
                      setConnectors(updated);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-voltix-card border border-voltix-border text-white text-xs"
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={connectors.length === 1}
                      onClick={() => handleRemoveConnector(idx)}
                      className="p-1.5 text-slate-400 hover:text-red-400 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-blue-900/40 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{loading ? 'Publishing Station...' : 'Create & Publish Station'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
