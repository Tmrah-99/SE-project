import React, { useMemo, useState } from 'react';
import { Search, Edit2, Trash2, SlidersHorizontal, ArrowUpDown, Clock, Wrench } from 'lucide-react';
import { Station } from '../../types';
import { StatusBadge } from './StatusBadge';

interface StationInventoryProps {
  stations: Station[];
  onEdit: (station: Station) => void;
  onDelete: (station: Station) => void;
  onOperations: (station: Station) => void;
}

type SortKey = 'name' | 'city' | 'plugs' | 'power' | 'status';

const plugsOf = (s: Station) => s.connectors.filter((c) => c.status !== 'OUT_OF_SERVICE').reduce((a, c) => a + c.totalCount, 0);
const freeOf = (s: Station) => s.connectors.filter((c) => c.status !== 'OUT_OF_SERVICE').reduce((a, c) => a + c.availableCount, 0);
const maxPowerOf = (s: Station) => Math.max(0, ...s.connectors.map((c) => c.powerKw));

export const StationInventory: React.FC<StationInventoryProps> = ({ stations, onEdit, onDelete, onOperations }) => {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ALL');
  const [city, setCity] = useState('ALL');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 });

  const cities = useMemo(() => [...new Set(stations.map((s) => s.city))].sort(), [stations]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const value = (s: Station): string | number =>
      sort.key === 'plugs' ? plugsOf(s) : sort.key === 'power' ? maxPowerOf(s) : sort.key === 'city' ? s.city : sort.key === 'status' ? s.status : s.name.toLowerCase();
    return stations
      .filter((s) => status === 'ALL' || s.status === status)
      .filter((s) => city === 'ALL' || s.city === city)
      .filter((s) => !q || [s.name, s.address, s.city, s.operator].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => {
        const va = value(a);
        const vb = value(b);
        return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
      });
  }, [stations, query, status, city, sort]);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  const SortHeader: React.FC<{ k: SortKey; children: React.ReactNode; className?: string }> = ({ k, children, className }) => (
    <th className={`pb-3 ${className || ''}`}>
      <button onClick={() => toggleSort(k)} className={`inline-flex items-center gap-1 uppercase hover:text-white ${sort.key === k ? 'text-white' : ''}`}>
        {children}
        <ArrowUpDown className="w-3 h-3" />
      </button>
    </th>
  );

  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-voltix-card border border-voltix-border space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Station Inventory</h2>
          <p className="text-xs text-voltix-dim">
            {rows.length} of {stations.length} stations · search, filter and manage your network
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-voltix-dim" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, address, operator…"
              aria-label="Search stations"
              className="pl-8 pr-3 py-2 w-56 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white">
            <option value="ALL">All statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="OFFLINE">Offline</option>
          </select>
          <select aria-label="Filter by city" value={city} onChange={(e) => setCity(e.target.value)} className="px-3 py-2 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-white">
            <option value="ALL">All cities</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-voltix-border text-voltix-dim text-[10px] tracking-wider">
              <SortHeader k="name">Station & location</SortHeader>
              <th className="pb-3 uppercase">Chargers</th>
              <SortHeader k="plugs">Plugs free</SortHeader>
              <SortHeader k="power">Max power</SortHeader>
              <th className="pb-3 uppercase">Hours</th>
              <SortHeader k="status">Status</SortHeader>
              <th className="pb-3 uppercase text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-voltix-border/60">
            {rows.map((st) => (
              <tr key={st.id} className="hover:bg-voltix-cardHover transition-colors">
                <td className="py-3.5 pr-3">
                  <p className="font-bold text-white text-sm">{st.name}</p>
                  <p className="text-[11px] text-voltix-dim">{st.address}, {st.city}</p>
                  {st.contactPhone && <p className="text-[10px] text-voltix-dim">☎ {st.contactPhone}</p>}
                </td>
                <td className="py-3.5 pr-3">
                  <div className="flex flex-wrap gap-1">
                    {st.connectors.map((c) => (
                      <span
                        key={c.id}
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${
                          c.status === 'OUT_OF_SERVICE' ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 line-through' : 'bg-voltix-bg border-voltix-border text-slate-300'
                        }`}
                        title={`${c.powerKw} kW · $${c.pricePerKwh}/kWh`}
                      >
                        {c.type} {c.powerKw}kW
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3.5 font-bold text-white tabular-nums">{freeOf(st)} / {plugsOf(st)}</td>
                <td className="py-3.5 font-bold text-voltix-primary tabular-nums">{maxPowerOf(st)} kW</td>
                <td className="py-3.5 pr-3 text-[11px] text-slate-300 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-voltix-dim" />
                    {st.is24Hours ? '24/7' : `${st.openingTime}–${st.closingTime}`}
                  </span>
                </td>
                <td className="py-3.5">
                  <StatusBadge status={st.status} />
                  {st.status === 'MAINTENANCE' && st.maintenanceReason && (
                    <p className="text-[10px] text-voltix-dim mt-1 max-w-[160px] truncate" title={st.maintenanceReason}>
                      <Wrench className="w-3 h-3 inline mr-0.5" />{st.maintenanceReason}
                    </p>
                  )}
                </td>
                <td className="py-3.5 text-right whitespace-nowrap">
                  <button onClick={() => onOperations(st)} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10" title="Operations, availability & pricing" aria-label={`Operations for ${st.name}`}>
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                  <button onClick={() => onEdit(st)} className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10" title="Edit station" aria-label={`Edit ${st.name}`}>
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => onDelete(st)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10" title="Delete station" aria-label={`Delete ${st.name}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-voltix-dim">No stations match your filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
