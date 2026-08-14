import { useEffect, useState } from 'react';
import { NetworkInterface } from 'shared';
import { RefreshCw, Monitor, Wifi, ShieldAlert, Globe } from 'lucide-react';

export const NetworkInfoCard = () => {
  const [interfaces, setInterfaces] = useState<NetworkInterface[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const fetchNetworkData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch all interfaces
      const res = await fetch('/api/network/interfaces');
      const data = await res.json();
      
      if (data.status === 'success') {
        setInterfaces(data.data);
        
        // Fetch current active interface
        const currentRes = await fetch('/api/network/current');
        const currentData = await currentRes.json();
        if (currentData.status === 'success' && currentData.data) {
          setSelectedId(currentData.data.id);
        } else if (data.data.length > 0) {
          setSelectedId(data.data[0].id);
        }
      } else {
        throw new Error(data.message || 'Failed to fetch interfaces');
      }
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message || 'An error occurred while fetching network info');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNetworkData();
  }, []);

  const selectedIface = interfaces.find(i => i.id === selectedId);

  return (
    <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 border-b border-slate-200 p-4 flex justify-between items-center">
        <div className="flex items-center gap-2 text-slate-700">
          <Globe className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold">Network Information</h2>
        </div>
        <button 
          onClick={fetchNetworkData} 
          disabled={loading}
          className="flex items-center gap-2 text-sm bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="p-4 md:p-6">
        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        ) : loading && interfaces.length === 0 ? (
          <div className="py-8 text-center text-slate-500 animate-pulse">
            Scanning network interfaces...
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <label htmlFor="interface-select" className="block text-sm font-medium text-slate-700 mb-1">
                Select Interface
              </label>
              <select
                id="interface-select"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="block w-full rounded-md border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border bg-white"
              >
                {interfaces.map(iface => (
                  <option key={iface.id} value={iface.id}>
                    {iface.name} - {iface.ipv4} {iface.gateway ? '(Default)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedIface && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem label="Interface" value={selectedIface.description || selectedIface.name} icon={selectedIface.name.toLowerCase().includes('wi-fi') ? Wifi : Monitor} />
                <InfoItem label="Status" value={selectedIface.status} badge={selectedIface.status === 'Up' ? 'green' : 'red'} />
                
                <InfoItem label="IPv4 Address" value={selectedIface.ipv4} />
                <InfoItem label="MAC Address" value={selectedIface.mac || 'N/A'} />
                
                <InfoItem label="Subnet Mask" value={selectedIface.subnet} />
                <InfoItem label="CIDR Notation" value={selectedIface.cidr} />
                
                <InfoItem label="Network Address" value={selectedIface.network} />
                <InfoItem label="Broadcast Address" value={selectedIface.broadcast} />
                
                <InfoItem label="Default Gateway" value={selectedIface.gateway || 'None'} highlight={!!selectedIface.gateway} />
                <InfoItem label="DNS Servers" value={selectedIface.dns ? selectedIface.dns.join(', ') : 'None'} />
                
                <div className="md:col-span-2 mt-2">
                  <div className="bg-slate-50 p-3 rounded border border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">IP Range</span>
                    <span className="text-sm font-mono text-slate-800">
                      {selectedIface.range.start} - {selectedIface.range.end}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const InfoItem = ({ label, value, icon: Icon, badge, highlight }: { label: string, value: string, icon?: React.ElementType, badge?: 'green'|'red', highlight?: boolean }) => (
  <div className={`p-3 rounded-md border flex flex-col gap-1 ${highlight ? 'bg-blue-50 border-blue-100' : 'bg-white border-slate-100'}`}>
    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
    <div className="flex items-center gap-2">
      {Icon && <Icon className="w-4 h-4 text-slate-400" />}
      {badge ? (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
          badge === 'green' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          {value}
        </span>
      ) : (
        <span className="text-sm font-medium text-slate-800 truncate">{value}</span>
      )}
    </div>
  </div>
);
