import { useState, useEffect } from 'react';
import { Device } from 'shared';
import { Search, Camera, Video, AlertCircle, RefreshCw, Download } from 'lucide-react';
import { BulkOperationsToolbar } from './components/BulkOperationsToolbar';
import { BulkAuthModal } from './components/BulkAuthModal';
import { BulkPasswordModal } from './components/BulkPasswordModal';
import { BulkGroupModal } from './components/BulkGroupModal';

export const CamerasPage = () => {
  const [cameras, setCameras] = useState<Device[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalMode, setModalMode] = useState<'none' | 'group' | 'auth' | 'password'>('none');

  const fetchCameras = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/devices');
      const data = await res.json();
      if (data.status === 'success') {
        const camList = data.data.filter((d: Device) => d.type === 'Camera' || d.type === 'NVR' || d.type === 'DVR');
        setCameras(camList);
      }
    } catch (err) {
      setError('Failed to load cameras');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCameras();
  }, []);

  const filteredCameras = cameras.filter(c => 
    c.ip.includes(searchTerm) || 
    c.mac?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.vendor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.group?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.tags?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredCameras.map(c => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelect = (e: React.ChangeEvent<HTMLInputElement>, id: string) => {
    e.stopPropagation();
    if (e.target.checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(v => v !== id));
    }
  };

  const handleRowClick = (e: React.MouseEvent, id: string) => {
    // If the click is on checkbox, it will be handled by toggleSelect
    // Otherwise, redirect
    if ((e.target as HTMLElement).closest('.checkbox-cell')) return;
    window.location.href = `/cameras/${id}`;
  };

  const selectedDevices = cameras.filter(c => selectedIds.includes(c.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Cameras & NVRs</h1>
          <p className="text-sm text-slate-500">Manage surveillance devices discovered on your network</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchCameras}
            disabled={loading}
            className="flex items-center justify-center p-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          
          <div className="relative group">
            <button className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors shadow-sm">
              <Download className="w-4 h-4" />
              Export
            </button>
            <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-md shadow-lg border border-slate-200 py-1 hidden group-hover:block z-10">
              <button onClick={() => window.location.href = '/api/export/cameras?format=csv'} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">CSV (.csv)</button>
              <button onClick={() => window.location.href = '/api/export/cameras?format=xlsx'} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Excel (.xlsx)</button>
              <button onClick={() => window.location.href = '/api/export/cameras?format=json'} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">JSON (.json)</button>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      <BulkOperationsToolbar
        selectedCount={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onSetGroup={() => setModalMode('group')}
        onAuthTest={() => setModalMode('auth')}
        onChangePassword={() => setModalMode('password')}
      />

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="relative w-full max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search IP, Vendor, Group, Tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md leading-5 bg-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          <div className="text-sm text-slate-500">
            {filteredCameras.length} devices found
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-4 py-3 text-left w-12">
                  <input 
                    type="checkbox"
                    checked={selectedIds.length > 0 && selectedIds.length === filteredCameras.length}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Device</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Network</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Group/Tags</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Ports</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {filteredCameras.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No cameras found. Go to Devices tab to scan the network.
                  </td>
                </tr>
              ) : (
                filteredCameras.map((device) => (
                  <tr key={device.id} 
                      onClick={(e) => handleRowClick(e, device.id)}
                      className={`hover:bg-slate-50 cursor-pointer transition-colors ${selectedIds.includes(device.id) ? 'bg-blue-50/50' : ''}`}>
                    <td className="px-4 py-4 whitespace-nowrap checkbox-cell">
                      <input 
                        type="checkbox"
                        checked={selectedIds.includes(device.id)}
                        onChange={(e) => toggleSelect(e, device.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-blue-50 rounded-lg text-blue-600">
                          {device.type === 'NVR' || device.type === 'DVR' ? <Video className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-slate-900">{device.vendor || 'Unknown Brand'}</div>
                          <div className="text-xs text-slate-500">{device.type} {device.model ? `- ${device.model}` : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-900 font-mono">{device.ip}</div>
                      <div className="text-sm text-slate-500 font-mono">{device.mac || 'N/A'}</div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-900 font-medium">{device.group || '-'}</div>
                      {device.tags && (
                        <div className="flex gap-1 flex-wrap mt-1 w-40">
                          {device.tags.split(',').map(tag => (
                            <span key={tag} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] border border-slate-200 uppercase">{tag.trim()}</span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                       <div className="flex gap-1 flex-wrap w-24">
                         {device.httpPort ? <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-xs border border-slate-200">HTTP {device.httpPort}</span> : null}
                         {device.httpsPort ? <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-xs border border-slate-200">HTTPS {device.httpsPort}</span> : null}
                       </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          device.status === 'Online' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'
                        }`}>
                          {device.status}
                        </span>
                        {device.onvifSupport && (
                          <span className="px-1.5 py-0.5 inline-flex text-[10px] leading-4 font-bold rounded bg-purple-100 text-purple-800">
                            ONVIF
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalMode === 'group' && (
        <BulkGroupModal 
          devices={selectedDevices} 
          onClose={() => setModalMode('none')} 
          onSuccess={() => { fetchCameras(); setSelectedIds([]); }} 
        />
      )}
      
      {modalMode === 'auth' && (
        <BulkAuthModal 
          devices={selectedDevices} 
          onClose={() => setModalMode('none')} 
          onSuccess={() => { fetchCameras(); setSelectedIds([]); }} 
        />
      )}

      {modalMode === 'password' && (
        <BulkPasswordModal 
          devices={selectedDevices} 
          onClose={() => setModalMode('none')} 
          onSuccess={() => { fetchCameras(); setSelectedIds([]); }} 
        />
      )}
    </div>
  );
};
