import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, Trash2, CheckCircle2, Phone, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { FieldError, Station } from '../../types';

interface StationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (station: Station) => void;
  station?: Station | null;
}

interface ConnectorRow {
  id?: string;
  type: string;
  powerKw: number | string;
  pricePerKwh: number | string;
  totalCount: number | string;
  status?: string;
}

const CONNECTOR_TYPES = [
  { value: 'CCS2', label: 'CCS2 (DC)' },
  { value: 'TESLA_SUPERCHARGER', label: 'Tesla Supercharger (DC)' },
  { value: 'CHAdeMO', label: 'CHAdeMO (DC)' },
  { value: 'GB_T', label: 'GB/T (DC)' },
  { value: 'TYPE_2', label: 'Type 2 (AC)' },
];

const CITY_PRESETS: [string, string, string][] = [
  ['Riyadh', '24.7136', '46.6753'],
  ['Jeddah', '21.5433', '39.1728'],
  ['Dammam', '26.4207', '50.0888'],
  ['Dubai', '25.2048', '55.2708'],
];

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80';

const emptyForm = () => ({
  name: '',
  description: '',
  address: '',
  city: 'Riyadh',
  lat: '24.7136',
  lng: '46.6753',
  operator: 'Solis Energy',
  contactPhone: '',
  contactEmail: '',
  imageUrl: DEFAULT_IMAGE,
  amenities: 'Cafe, WiFi, Restroom, Lounge',
  parkingFee: 'Free with charging',
  powerCapacityKw: '1000',
  gridConnection: 'Medium Voltage 11kV',
});

const inputCls = (hasError: boolean) =>
  `w-full px-3 py-2 rounded-lg bg-voltix-bg border text-xs text-voltix-text focus:outline-none focus:bg-white ${
    hasError ? 'border-voltix-danger' : 'border-voltix-border focus:border-voltix-primary'
  }`;

const FormField: React.FC<{
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, error, children, className }) => (
  <div className={`space-y-1 ${className || ''}`}>
    <label className="text-xs font-medium text-voltix-muted">{label}</label>
    {children}
    {error && <p className="text-[11px] text-voltix-danger">{error}</p>}
  </div>
);

export const StationFormModal: React.FC<StationFormModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  station,
}) => {
  const isEdit = Boolean(station);
  const [form, setForm] = useState(emptyForm());
  const [connectors, setConnectors] = useState<ConnectorRow[]>([]);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors([]);
    if (station) {
      setForm({
        name: station.name,
        description: station.description || '',
        address: station.address,
        city: station.city,
        lat: String(station.lat),
        lng: String(station.lng),
        operator: station.operator || '',
        contactPhone: station.contactPhone || '',
        contactEmail: station.contactEmail || '',
        imageUrl: station.imageUrl || '',
        amenities: station.amenities || '',
        parkingFee: station.parkingFee || '',
        powerCapacityKw: String(station.powerCapacityKw ?? 1000),
        gridConnection: station.gridConnection || '',
      });
      setConnectors(
        station.connectors.map((c) => ({
          id: c.id,
          type: c.type,
          powerKw: c.powerKw,
          pricePerKwh: c.pricePerKwh,
          totalCount: c.totalCount,
          status: c.status,
        }))
      );
    } else {
      setForm(emptyForm());
      setConnectors([
        { type: 'CCS2', powerKw: 350, pricePerKwh: 0.32, totalCount: 6 },
        { type: 'TYPE_2', powerKw: 22, pricePerKwh: 0.18, totalCount: 4 },
      ]);
    }
  }, [isOpen, station]);

  const specs = useMemo(() => {
    const rows = connectors.map((c) => ({ kw: Number(c.powerKw) || 0, n: Number(c.totalCount) || 0 }));
    const installedKw = rows.reduce((a, r) => a + r.kw * r.n, 0);
    const plugs = rows.reduce((a, r) => a + r.n, 0);
    const capacity = Number(form.powerCapacityKw) || 0;
    return { installedKw, plugs, capacity, ratio: capacity > 0 ? installedKw / capacity : 0 };
  }, [connectors, form.powerCapacityKw]);

  if (!isOpen) return null;

  const errorFor = (field: string) =>
    errors.find((e) => e.field === field || e.field.startsWith(`${field}.`))?.message;

  const set =
    (key: keyof ReturnType<typeof emptyForm>) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const updateConnector = (idx: number, patch: Partial<ConnectorRow>) =>
    setConnectors((rows) => rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    const payload = {
      ...form,
      lat: Number(form.lat),
      lng: Number(form.lng),
      powerCapacityKw: Number(form.powerCapacityKw),
      connectors: connectors.map((c) => ({
        ...(c.id && { id: c.id }),
        type: c.type,
        powerKw: Number(c.powerKw),
        pricePerKwh: Number(c.pricePerKwh),
        totalCount: Number(c.totalCount),
        ...(c.status && { status: c.status }),
      })),
    };

    try {
      setLoading(true);
      const res = isEdit
        ? await api.put(`/stations/${station!.id}`, payload)
        : await api.post('/stations', payload);
      if (res.data.success) {
        onSaved(res.data.station);
        onClose();
      }
    } catch (err: any) {
      const data = err.response?.data;
      setErrors(
        data?.errors?.length
          ? data.errors
          : [{ field: 'body', message: data?.message || 'Failed to save station' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const generalErrors = errors.filter((e) => ['body', 'connectors'].includes(e.field));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/35 flex items-start sm:items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-white border border-voltix-border rounded-2xl shadow-surface-lg p-6 space-y-6 my-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-voltix-text">
              {isEdit ? 'Edit station' : 'Register station'}
            </h2>
            <p className="text-xs text-voltix-dim mt-0.5">
              {isEdit ? station!.name : 'Station details, location, contact, and chargers'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg border border-voltix-border text-voltix-muted hover:text-voltix-text hover:bg-voltix-cardHover"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {generalErrors.length > 0 && (
          <div className="p-3 rounded-xl bg-[#FEE2E2] text-xs text-voltix-danger flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              {generalErrors.map((e, i) => (
                <p key={i}>{e.message}</p>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-voltix-text uppercase tracking-wide">
              Station information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormField label="Station name *" error={errorFor('name')}>
                <input
                  value={form.name}
                  onChange={set('name')}
                  placeholder="Solis UltraHub Olaya"
                  className={inputCls(!!errorFor('name'))}
                />
              </FormField>
              <FormField label="Operator network" error={errorFor('operator')}>
                <input value={form.operator} onChange={set('operator')} className={inputCls(!!errorFor('operator'))} />
              </FormField>
              <FormField label="Description" error={errorFor('description')} className="sm:col-span-2">
                <textarea value={form.description} onChange={set('description')} rows={2} className={inputCls(!!errorFor('description'))} />
              </FormField>
              <FormField label="Amenities" error={errorFor('amenities')}>
                <input value={form.amenities} onChange={set('amenities')} className={inputCls(!!errorFor('amenities'))} />
              </FormField>
              <FormField label="Parking fee" error={errorFor('parkingFee')}>
                <input value={form.parkingFee} onChange={set('parkingFee')} className={inputCls(!!errorFor('parkingFee'))} />
              </FormField>
              <FormField label="Image URL" error={errorFor('imageUrl')} className="sm:col-span-2">
                <input value={form.imageUrl} onChange={set('imageUrl')} className={inputCls(!!errorFor('imageUrl'))} />
              </FormField>
            </div>
          </section>

          <section className="space-y-3 pt-4 border-t border-voltix-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-voltix-text uppercase tracking-wide">
                Location & contact
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-voltix-dim text-[11px]">Preset:</span>
                {CITY_PRESETS.map(([city, lat, lng]) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, city, lat, lng }))}
                    className="px-2 py-0.5 rounded-md bg-voltix-surface text-voltix-muted hover:text-voltix-primary font-medium"
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormField label="Address *" error={errorFor('address')}>
                <input value={form.address} onChange={set('address')} placeholder="King Fahd Road, Gate 3" className={inputCls(!!errorFor('address'))} />
              </FormField>
              <FormField label="City *" error={errorFor('city')}>
                <input value={form.city} onChange={set('city')} className={inputCls(!!errorFor('city'))} />
              </FormField>
              <FormField label="Latitude *" error={errorFor('lat')}>
                <input type="number" step="any" value={form.lat} onChange={set('lat')} className={inputCls(!!errorFor('lat'))} />
              </FormField>
              <FormField label="Longitude *" error={errorFor('lng')}>
                <input type="number" step="any" value={form.lng} onChange={set('lng')} className={inputCls(!!errorFor('lng'))} />
              </FormField>
              <FormField label="Contact phone" error={errorFor('contactPhone')}>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 absolute left-3 top-2.5 text-voltix-dim" />
                  <input value={form.contactPhone} onChange={set('contactPhone')} placeholder="+966 5x xxx xxxx" className={`${inputCls(!!errorFor('contactPhone'))} pl-8`} />
                </div>
              </FormField>
              <FormField label="Contact email" error={errorFor('contactEmail')}>
                <input type="email" value={form.contactEmail} onChange={set('contactEmail')} placeholder="ops@voltix.io" className={inputCls(!!errorFor('contactEmail'))} />
              </FormField>
            </div>
          </section>

          <section className="space-y-3 pt-4 border-t border-voltix-border">
            <h3 className="text-xs font-semibold text-voltix-text uppercase tracking-wide">
              Technical specifications & chargers
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <FormField label="Grid capacity (kW) *" error={errorFor('powerCapacityKw')}>
                <input type="number" min={1} value={form.powerCapacityKw} onChange={set('powerCapacityKw')} className={inputCls(!!errorFor('powerCapacityKw'))} />
              </FormField>
              <FormField label="Grid connection" error={errorFor('gridConnection')}>
                <input value={form.gridConnection} onChange={set('gridConnection')} placeholder="Medium Voltage 11kV" className={inputCls(!!errorFor('gridConnection'))} />
              </FormField>
              <div className="p-3 rounded-xl bg-voltix-bg border border-voltix-border text-xs text-voltix-muted space-y-0.5 tabular-nums">
                <p>
                  <strong className="text-voltix-text">{specs.plugs}</strong> plugs ·{' '}
                  <strong className="text-voltix-text">{specs.installedKw.toLocaleString()}</strong> kW installed
                </p>
                <p>
                  Load ratio{' '}
                  <strong className={specs.ratio > 1 ? 'text-voltix-warning' : 'text-voltix-primary'}>
                    {(specs.ratio * 100).toFixed(0)}%
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-medium text-voltix-muted">Connectors</span>
              <button
                type="button"
                onClick={() =>
                  setConnectors((rows) => [
                    ...rows,
                    { type: 'CCS2', powerKw: 150, pricePerKwh: 0.28, totalCount: 4 },
                  ])
                }
                className="px-2.5 py-1 rounded-lg bg-voltix-primarySoft text-voltix-primary hover:bg-[#DCF0E6] text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add charger</span>
              </button>
            </div>

            <div className="space-y-2">
              {connectors.map((c, idx) => (
                <div key={c.id || `new-${idx}`} className="p-3 rounded-xl bg-voltix-bg border border-voltix-border space-y-1">
                  <div className="grid grid-cols-2 sm:grid-cols-[1.4fr_1fr_1fr_1fr_auto] gap-2 items-center text-xs">
                    <select
                      aria-label="Connector type"
                      value={c.type}
                      onChange={(e) => updateConnector(idx, { type: e.target.value })}
                      className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-voltix-border text-voltix-text text-xs"
                    >
                      {CONNECTOR_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Power kW"
                      type="number"
                      min={1}
                      value={c.powerKw}
                      onChange={(e) => updateConnector(idx, { powerKw: e.target.value })}
                      className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-voltix-border text-voltix-text text-xs"
                    />
                    <input
                      aria-label="Price per kWh"
                      type="number"
                      step="0.01"
                      min={0}
                      value={c.pricePerKwh}
                      onChange={(e) => updateConnector(idx, { pricePerKwh: e.target.value })}
                      className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-voltix-border text-voltix-text text-xs"
                    />
                    <input
                      aria-label="Plug count"
                      type="number"
                      min={1}
                      value={c.totalCount}
                      onChange={(e) => updateConnector(idx, { totalCount: e.target.value })}
                      className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-voltix-border text-voltix-text text-xs"
                    />
                    <button
                      type="button"
                      aria-label="Remove charger"
                      disabled={connectors.length === 1}
                      onClick={() => setConnectors((rows) => rows.filter((_, i) => i !== idx))}
                      className="p-1.5 text-voltix-dim hover:text-voltix-danger disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {errorFor(`connectors.${idx}`) && (
                    <p className="text-[11px] text-voltix-danger">{errorFor(`connectors.${idx}`)}</p>
                  )}
                  {c.status === 'OUT_OF_SERVICE' && (
                    <p className="text-[11px] text-voltix-warning">
                      Out of service — manage availability from Operations.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end gap-2 pt-2 border-t border-voltix-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-voltix-border text-xs font-medium text-voltix-muted hover:text-voltix-text"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-voltix-primary hover:bg-voltix-primaryHover text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Saving...' : isEdit ? 'Save changes' : 'Create station'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
