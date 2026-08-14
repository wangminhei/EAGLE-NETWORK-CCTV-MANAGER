import { useState, useEffect } from 'react';
import { Device } from 'shared';
import { Server, Camera, Video, Activity, Zap, WifiOff, AlertTriangle } from 'lucide-react';

export const DeviceStatsCard = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/devices')
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setDevices(data.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-4 text-center text-slate-500">Loading statistics...</div>;
  }

  const online = devices.filter(d => d.status === 'Online').length;
  const offline = devices.filter(d => d.status === 'Offline').length;
  
  const cameras = devices.filter(d => d.type === 'Camera').length;
  const nvrs = devices.filter(d => d.type === 'NVR' || d.type === 'DVR').length;
  const unknown = devices.filter(d => d.type === 'Unknown').length;
  const network = devices.filter(d => !['Camera', 'NVR', 'DVR', 'Unknown'].includes(d.type)).length;

  const statCards = [
    { title: 'Total Devices', value: devices.length, icon: Server, color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Online', value: online, icon: Activity, color: 'text-green-600', bg: 'bg-green-100' },
    { title: 'Offline', value: offline, icon: WifiOff, color: 'text-red-600', bg: 'bg-red-100' },
  ];

  const categories = [
    { label: 'Cameras', count: cameras, icon: Camera, color: 'text-purple-600' },
    { label: 'NVR / DVR', count: nvrs, icon: Video, color: 'text-indigo-600' },
    { label: 'Network & PC', count: network, icon: Zap, color: 'text-yellow-600' },
    { label: 'Unknown', count: unknown, icon: AlertTriangle, color: 'text-slate-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {statCards.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">{stat.title}</p>
              <h3 className="text-3xl font-bold text-slate-800">{stat.value}</h3>
            </div>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${stat.bg}`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Device Breakdown</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map((cat, idx) => (
            <div key={idx} className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-lg border border-slate-100">
              <cat.icon className={`w-8 h-8 mb-2 ${cat.color}`} />
              <span className="text-2xl font-bold text-slate-800">{cat.count}</span>
              <span className="text-sm text-slate-500 text-center">{cat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
