import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Device } from 'shared';
import { ArrowLeft, Loader2, Server, Network, Clock, Shield } from 'lucide-react';

export const DeviceDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [device, setDevice] = useState<Device | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDevice = async () => {
      try {
        const res = await fetch('/api/devices');
        const data = await res.json();
        const found = data.data.find((d: Device) => d.id === id);
        if (found) {
          setDevice(found);
        } else {
          setError('Device not found');
        }
      } catch (err) {
        setError('Failed to fetch device details');
      } finally {
        setLoading(false);
      }
    };
    fetchDevice();
  }, [id]);

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>;
  if (error || !device) return <div className="p-8 text-red-500">{error || 'Device not found'}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/devices')} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            {device.hostname || 'Unknown Device'}
            <span className={`px-2 py-0.5 text-xs font-bold rounded uppercase ${
              device.status === 'Online' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'
            }`}>
              {device.status}
            </span>
          </h1>
          <p className="text-sm text-slate-500">{device.ip} • {device.mac || 'No MAC'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Network className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold text-slate-800">Network Information</h3>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="grid grid-cols-3"><dt className="text-slate-500">IP Address</dt><dd className="col-span-2 font-mono text-slate-900">{device.ip}</dd></div>
            <div className="grid grid-cols-3"><dt className="text-slate-500">MAC Address</dt><dd className="col-span-2 font-mono text-slate-900">{device.mac || '-'}</dd></div>
            <div className="grid grid-cols-3"><dt className="text-slate-500">Device Type</dt><dd className="col-span-2 text-slate-900">{device.type}</dd></div>
            <div className="grid grid-cols-3"><dt className="text-slate-500">Response Time</dt><dd className="col-span-2 text-slate-900">{device.responseTime ? `${device.responseTime}ms` : '-'}</dd></div>
          </dl>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Server className="w-5 h-5 text-purple-500" />
            <h3 className="text-lg font-semibold text-slate-800">Hardware & System</h3>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="grid grid-cols-3"><dt className="text-slate-500">Vendor</dt><dd className="col-span-2 text-slate-900">{device.vendor || '-'}</dd></div>
            <div className="grid grid-cols-3"><dt className="text-slate-500">Model</dt><dd className="col-span-2 text-slate-900">{device.model || '-'}</dd></div>
            <div className="grid grid-cols-3"><dt className="text-slate-500">Firmware</dt><dd className="col-span-2 text-slate-900">{device.firmware || '-'}</dd></div>
            <div className="grid grid-cols-3"><dt className="text-slate-500">Hostname</dt><dd className="col-span-2 text-slate-900">{device.hostname || '-'}</dd></div>
          </dl>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Shield className="w-5 h-5 text-green-500" />
            <h3 className="text-lg font-semibold text-slate-800">Open Ports & Services</h3>
          </div>
          {device.openPorts ? (
            <div className="flex flex-wrap gap-2">
              {device.openPorts.split(',').map(port => (
                <span key={port} className="px-3 py-1 bg-slate-100 text-slate-700 border border-slate-200 rounded-md font-mono text-sm">
                  Port {port}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No open ports detected.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Clock className="w-5 h-5 text-orange-500" />
            <h3 className="text-lg font-semibold text-slate-800">Activity</h3>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="grid grid-cols-3"><dt className="text-slate-500">First Seen</dt><dd className="col-span-2 text-slate-900">{new Date(device.firstSeen).toLocaleString()}</dd></div>
            <div className="grid grid-cols-3"><dt className="text-slate-500">Last Seen</dt><dd className="col-span-2 text-slate-900">{new Date(device.lastSeen).toLocaleString()}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
};
