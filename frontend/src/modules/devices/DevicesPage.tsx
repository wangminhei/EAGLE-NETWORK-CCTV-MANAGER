import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Device } from 'shared';
import { Search, Play, Square, RefreshCw, Server, AlertCircle, Filter, Download } from 'lucide-react';

export const DevicesPage = () => {
  const navigate = useNavigate();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  
  // Filtering and Sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  
  const [scanStatus, setScanStatus] = useState<{isScanning: boolean, progress: number, message: string}>({
    isScanning: false,
    progress: 0,
    message: ''
  });

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/devices');
      const data = await res.json();
      if (data.status === 'success') {
        setDevices(data.data);
      }
    } catch (err) {
      setError('Failed to fetch devices');
    } finally {
      setLoading(false);
    }
  };

  const fetchScanStatus = async () => {
    try {
      const res = await fetch('/api/scanner/status');
      const data = await res.json();
      if (data.status === 'success') {
        setScanStatus(data.data);
        if (!data.data.isScanning) {
          fetchDevices();
        }
      }
    } catch (err) {
      // ignore status fetch errors
    }
  };

  useEffect(() => {
    fetchDevices();
    fetchScanStatus();
    const interval = setInterval(() => {
      fetchScanStatus();
    }, 2000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartScan = async () => {
    try {
      const netRes = await fetch('/api/network/current');
      const netData = await netRes.json();
      if (netData.status !== 'success' || !netData.data) {
        setError('Could not find active network interface to scan');
        return;
      }
      
      const res = await fetch('/api/scanner/start', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ networkInterface: netData.data })
      });
      const data = await res.json();
      if (data.status === 'error') {
        setError(data.message || 'Failed to start scan');
      } else {
        fetchScanStatus();
      }
    } catch (err) {
      setError('Failed to start scan due to network error');
    }
  };

  const handleStopScan = async () => {
    try {
      await fetch('/api/scanner/stop', { method: 'POST' });
      fetchScanStatus();
    } catch (err) {
      setError('Failed to stop scan');
    }
  };

  const handleRowClick = (device: Device) => {
    if (device.type === 'Camera' || device.type === 'NVR' || device.type === 'DVR') {
      navigate(`/cameras/${device.id}`);
    } else {
      navigate(`/devices/${device.id}`);
    }
  };

  // Process devices: search -> filter -> sort
  let processedDevices = devices.filter(d => 
    d.ip.includes(searchTerm) || 
    d.mac?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.vendor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.hostname?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (filterType !== 'All') {
    processedDevices = processedDevices.filter(d => d.type === filterType);
  }

  if (filterStatus !== 'All') {
    processedDevices = processedDevices.filter(d => d.status === filterStatus);
  }

  // Sort by IP numerically
  processedDevices.sort((a, b) => {
    const aParts = a.ip.split('.').map(Number);
    const bParts = b.ip.split('.').map(Number);
    for (let i = 0; i < 4; i++) {
      if (aParts[i] !== bParts[i]) return aParts[i] - bParts[i];
    }
    return 0;
  });

  const types = ['All', ...Array.from(new Set(devices.map(d => d.type)))];
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Network Devices</h1>
          <p className="text-sm text-slate-500">Discovered devices on your local network</p>
        </div>
        
        <div className="flex items-center gap-2">
          {scanStatus.isScanning ? (
            <button
              onClick={handleStopScan}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors shadow-sm"
            >
              <Square className="w-4 h-4" />
              Stop Scan
            </button>
          ) : (
            <button
              onClick={handleStartScan}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm"
            >
              <Play className="w-4 h-4" />
              Start Network Scan
            </button>
          )}
          
          <button
            onClick={fetchDevices}
            disabled={loading || scanStatus.isScanning}
            className="flex items-center justify-center p-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          
          <div className="relative group ml-2">
            <button className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors shadow-sm">
              <Download className="w-4 h-4" />
              Export
            </button>
            <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-md shadow-lg border border-slate-200 py-1 hidden group-hover:block z-10">
              <button onClick={() => window.location.href = '/api/export/devices?format=csv'} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">CSV (.csv)</button>
              <button onClick={() => window.location.href = '/api/export/devices?format=xlsx'} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Excel (.xlsx)</button>
              <button onClick={() => window.location.href = '/api/export/devices?format=json'} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">JSON (.json)</button>
            </div>
          </div>
        </div>
      </div>

      {scanStatus.isScanning && (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-blue-200">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-blue-800">Scanning Network...</span>
            <span className="text-blue-600 font-mono">{scanStatus.progress}%</span>
          </div>
          <div className="w-full bg-blue-100 rounded-full h-2.5">
            <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${scanStatus.progress}%` }}></div>
          </div>
          <div className="mt-2 text-xs text-slate-500">{scanStatus.message}</div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="relative w-full max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search IP, MAC, Hostname, Vendor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md leading-5 bg-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          
          <div className="flex gap-2 w-full md:w-auto">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select 
                value={filterType} 
                onChange={e => setFilterType(e.target.value)}
                className="block w-full pl-3 pr-8 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {types.map(t => <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>)}
              </select>
            </div>
            <select 
              value={filterStatus} 
              onChange={e => setFilterStatus(e.target.value)}
              className="block w-full pl-3 pr-8 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="All">All Status</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </select>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Device</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">IP / MAC</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Vendor</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Ports</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Last Seen</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {processedDevices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No devices found. Try scanning the network.
                  </td>
                </tr>
              ) : (
                processedDevices.map((device) => (
                  <tr key={device.id} onClick={() => handleRowClick(device)} className="hover:bg-slate-50 cursor-pointer transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-slate-100 rounded-lg text-slate-500">
                          <Server className="w-5 h-5" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-slate-900">{device.hostname || 'Unknown Host'}</div>
                          <div className="text-sm text-slate-500 flex gap-2 items-center">
                            <span>{device.type}</span>
                            {device.onvifSupport && (
                               <span className="px-1.5 py-0.5 inline-flex text-[10px] leading-4 font-bold rounded bg-purple-100 text-purple-800">
                                 ONVIF
                               </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-900 font-mono">{device.ip}</div>
                      <div className="text-sm text-slate-500 font-mono">{device.mac || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-900">{device.vendor || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                       <div className="flex gap-1 flex-wrap w-32 text-xs">
                         {device.openPorts?.split(',').map(port => (
                            <span key={port} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200">{port}</span>
                         ))}
                       </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        device.status === 'Online' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'
                      }`}>
                        {device.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {new Date(device.lastSeen).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
