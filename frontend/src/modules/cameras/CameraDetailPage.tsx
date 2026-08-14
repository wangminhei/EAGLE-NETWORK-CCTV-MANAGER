import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Device } from 'shared';
import { ArrowLeft, Loader2, Shield, Info, Settings, Video, FileJson, Lock, Key } from 'lucide-react';

export const CameraDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [device, setDevice] = useState<Device | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [activeTab, setActiveTab] = useState<'overview' | 'auth' | 'security' | 'onvif' | 'services' | 'profiles'>('overview');
  
  // ONVIF Fetch State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fetchingOnvif, setFetchingOnvif] = useState(false);

  // Auth State (Phase 7)
  const [authType, setAuthType] = useState('ONVIF');
  const [saveAuth, setSaveAuth] = useState(false);
  const [authStatus, setAuthStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [authMessage, setAuthMessage] = useState('');
  
  // Security State (Phase 8)
  const [deviceCapabilities, setDeviceCapabilities] = useState<{supportsPasswordChange: boolean, reason: string} | null>(null);
  const [secUsername, setSecUsername] = useState('');
  const [secCurrentPassword, setSecCurrentPassword] = useState('');
  const [secNewPassword, setSecNewPassword] = useState('');
  const [secConfirmPassword, setSecConfirmPassword] = useState('');
  const [secStatus, setSecStatus] = useState<'idle' | 'testing' | 'changing' | 'success' | 'error'>('idle');
  const [secMessage, setSecMessage] = useState('');
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [onvifCapabilities, setOnvifCapabilities] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [services, setServices] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [profiles, setProfiles] = useState<any[]>([]);

  useEffect(() => {
    const fetchDevice = async () => {
      try {
        const res = await fetch('/api/devices');
        const data = await res.json();
        const found = data.data.find((d: Device) => d.id === id);
        if (found) {
          setDevice(found);
          // Set security username if already saved
          if (found.authUsername) {
            setSecUsername(found.authUsername);
          }
          
          // Fetch capabilities for Phase 8
          try {
            const capRes = await fetch(`/api/cameras/${id}/capabilities`);
            const capData = await capRes.json();
            if (capData.status === 'success') {
              setDeviceCapabilities(capData.data);
            }
          } catch (e) {
            // ignore
          }

          // Load existing ONVIF data if any
          const onvifRes = await fetch(`/api/onvif/${id}`);
          const onvifData = await onvifRes.json();
          if (onvifData.status === 'success') {
            setOnvifCapabilities(onvifData.data.capabilities);
            setServices(onvifData.data.services);
            setProfiles(onvifData.data.profiles || []);
          }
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

  const handleFetchOnvif = async (e: React.FormEvent) => {
    e.preventDefault();
    setFetchingOnvif(true);
    setError('');
    
    try {
      const res = await fetch(`/api/onvif/${id}/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      
      if (data.status === 'success') {
        setOnvifCapabilities(data.data.onvifCapabilities || onvifCapabilities);
        setServices(data.data.onvifServices);
        setProfiles(data.data.onvifProfiles || []);
        setDevice(prev => prev ? {
          ...prev,
          vendor: data.data.manufacturer || prev.vendor,
          model: data.data.model || prev.model,
          firmware: data.data.firmware || prev.firmware,
          serialNumber: data.data.serialNumber || prev.serialNumber,
          hardwareId: data.data.hardwareId || prev.hardwareId
        } : null);
      } else {
        setError(data.message || 'Failed to authenticate and fetch ONVIF data');
      }
    } catch (err) {
      setError('Network error while connecting to ONVIF service');
    } finally {
      setFetchingOnvif(false);
    }
  };

  const handleTestAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthStatus('testing');
    setAuthMessage('');
    try {
      const res = await fetch(`/api/cameras/${id}/test-auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, authType, save: saveAuth })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setAuthStatus('success');
        setAuthMessage('✓ Authentication successful');
      } else {
        setAuthStatus('error');
        setAuthMessage('✗ Authentication failed');
      }
    } catch (err) {
      setAuthStatus('error');
      setAuthMessage('✗ Network error');
    }
  };

  const handleTestCurrentLogin = async () => {
    if (!secUsername || !secCurrentPassword) {
      setSecStatus('error');
      setSecMessage('Please enter username and current password');
      return;
    }
    setSecStatus('testing');
    setSecMessage('');
    try {
      const res = await fetch(`/api/cameras/${id}/test-auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: secUsername, password: secCurrentPassword, authType: 'ONVIF', save: false })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setSecStatus('success');
        setSecMessage('✓ Current login is valid');
      } else {
        setSecStatus('error');
        setSecMessage('✗ Current login failed');
      }
    } catch (err) {
      setSecStatus('error');
      setSecMessage('✗ Network error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secNewPassword !== secConfirmPassword) {
      setSecStatus('error');
      setSecMessage('New passwords do not match');
      return;
    }
    if (!window.confirm('WARNING: Changing the camera password might disconnect it from other systems (NVR, VMS). Are you sure you want to proceed?')) {
      return;
    }

    setSecStatus('changing');
    setSecMessage('');
    try {
      const res = await fetch(`/api/cameras/${id}/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: secUsername, currentPassword: secCurrentPassword, newPassword: secNewPassword })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setSecStatus('success');
        setSecMessage('✓ Password changed successfully');
        setSecCurrentPassword(secNewPassword);
        setSecNewPassword('');
        setSecConfirmPassword('');
      } else {
        setSecStatus('error');
        setSecMessage(`✗ Password change failed: ${data.message}`);
      }
    } catch (err) {
      setSecStatus('error');
      setSecMessage('✗ Network error');
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>;
  if (error && !device) return <div className="p-8 text-red-500">{error}</div>;
  if (!device) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/cameras')} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            {device.vendor || 'Unknown Camera'} {device.model}
            {device.onvifSupport && <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-xs rounded uppercase font-bold">ONVIF</span>}
          </h1>
          <p className="text-sm text-slate-500">{device.ip} • {device.mac || 'No MAC'}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 bg-slate-50 overflow-x-auto">
          {[
            { id: 'overview', icon: Info, label: 'Overview' },
            { id: 'auth', icon: Lock, label: 'Authentication' },
            { id: 'security', icon: Key, label: 'Security' },
            { id: 'onvif', icon: Settings, label: 'ONVIF Config' },
            { id: 'services', icon: FileJson, label: 'Services' },
            { id: 'profiles', icon: Video, label: 'Media Profiles' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'overview' | 'auth' | 'onvif' | 'services' | 'profiles')}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id 
                  ? 'border-blue-500 text-blue-600 bg-white' 
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
        
        <div className="p-6">
          {error && activeTab !== 'overview' && activeTab !== 'auth' && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-700 border-b pb-2">Device Info</h3>
                <dl className="space-y-2 text-sm">
                  <div className="grid grid-cols-3"><dt className="text-slate-500">IP Address</dt><dd className="col-span-2 font-mono">{device.ip}</dd></div>
                  <div className="grid grid-cols-3"><dt className="text-slate-500">MAC Address</dt><dd className="col-span-2 font-mono">{device.mac || '-'}</dd></div>
                  <div className="grid grid-cols-3"><dt className="text-slate-500">Manufacturer</dt><dd className="col-span-2">{device.vendor || '-'}</dd></div>
                  <div className="grid grid-cols-3"><dt className="text-slate-500">Model</dt><dd className="col-span-2">{device.model || '-'}</dd></div>
                  <div className="grid grid-cols-3"><dt className="text-slate-500">Firmware</dt><dd className="col-span-2">{device.firmware || '-'}</dd></div>
                  <div className="grid grid-cols-3"><dt className="text-slate-500">Serial Number</dt><dd className="col-span-2">{device.serialNumber || '-'}</dd></div>
                  <div className="grid grid-cols-3"><dt className="text-slate-500">Hardware ID</dt><dd className="col-span-2">{device.hardwareId || '-'}</dd></div>
                  <div className="grid grid-cols-3"><dt className="text-slate-500">Status</dt><dd className="col-span-2">{device.status}</dd></div>
                </dl>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-700 border-b pb-2">Network Ports</h3>
                <div className="flex flex-wrap gap-2">
                  {device.httpPort && <span className="px-3 py-1 bg-slate-100 border border-slate-200 rounded text-sm font-medium">HTTP: {device.httpPort}</span>}
                  {device.httpsPort && <span className="px-3 py-1 bg-slate-100 border border-slate-200 rounded text-sm font-medium">HTTPS: {device.httpsPort}</span>}
                  {device.rtspPort && <span className="px-3 py-1 bg-slate-100 border border-slate-200 rounded text-sm font-medium">RTSP: {device.rtspPort}</span>}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'auth' && (
            <div className="max-w-md mx-auto py-8">
              <form onSubmit={handleTestAuth} className="bg-slate-50 border border-slate-200 p-6 rounded-lg shadow-sm space-y-4">
                <div className="text-center mb-6">
                  <Lock className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <h3 className="text-lg font-semibold text-slate-800">Camera Authentication</h3>
                  <p className="text-sm text-slate-500">Test or manage credentials for this device.</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Auth Type</label>
                  <select value={authType} onChange={e => setAuthType(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500">
                    <option value="ONVIF">ONVIF Authentication</option>
                    <option value="HTTP">HTTP/API Basic Auth</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                  <input type="text" required value={username} onChange={e => setUsername(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
                
                <div className="flex items-center gap-2 pt-2">
                  <input type="checkbox" id="saveAuth" checked={saveAuth} onChange={e => setSaveAuth(e.target.checked)} className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500" />
                  <label htmlFor="saveAuth" className="text-sm text-slate-700">Save credentials securely (AES-256)</label>
                </div>

                {authStatus !== 'idle' && (
                  <div className={`p-3 rounded-md text-sm font-medium ${
                    authStatus === 'success' ? 'bg-green-100 text-green-800 border border-green-200' :
                    authStatus === 'error' ? 'bg-red-100 text-red-800 border border-red-200' :
                    'bg-blue-50 text-blue-800 border border-blue-100'
                  }`}>
                    {authStatus === 'testing' ? 'Testing authentication...' : authMessage}
                  </div>
                )}

                <button type="submit" disabled={authStatus === 'testing'} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition-colors flex items-center justify-center gap-2 mt-4">
                  {authStatus === 'testing' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {authStatus === 'testing' ? 'Testing...' : 'Test Authentication'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="max-w-md mx-auto py-8">
              {!deviceCapabilities?.supportsPasswordChange ? (
                <div className="bg-yellow-50 border border-yellow-200 p-6 rounded-lg shadow-sm text-center">
                  <Shield className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-yellow-800 mb-2">Password Change Not Supported</h3>
                  <p className="text-sm text-yellow-700">{deviceCapabilities?.reason || 'This device does not support remote password changes.'}</p>
                </div>
              ) : (
                <form onSubmit={handleChangePassword} className="bg-slate-50 border border-slate-200 p-6 rounded-lg shadow-sm space-y-4">
                  <div className="text-center mb-6">
                    <Key className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                    <h3 className="text-lg font-semibold text-slate-800">Change Camera Password</h3>
                    <p className="text-sm text-slate-500">Update the device administrator password.</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                    <input type="text" required value={secUsername} onChange={e => setSecUsername(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
                    <input type="password" required value={secCurrentPassword} onChange={e => setSecCurrentPassword(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div className="pt-2">
                    <button type="button" onClick={handleTestCurrentLogin} disabled={secStatus === 'testing'} className="w-full bg-slate-200 hover:bg-slate-300 text-slate-800 font-medium py-2 px-4 rounded transition-colors text-sm">
                      {secStatus === 'testing' ? 'Testing...' : 'Test Current Login'}
                    </button>
                  </div>
                  
                  <hr className="my-4 border-slate-200" />

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                    <input type="password" required value={secNewPassword} onChange={e => setSecNewPassword(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Confirm New Password</label>
                    <input type="password" required value={secConfirmPassword} onChange={e => setSecConfirmPassword(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>

                  {secStatus !== 'idle' && (
                    <div className={`p-3 rounded-md text-sm font-medium ${
                      secStatus === 'success' ? 'bg-green-100 text-green-800 border border-green-200' :
                      secStatus === 'error' ? 'bg-red-100 text-red-800 border border-red-200' :
                      'bg-blue-50 text-blue-800 border border-blue-100'
                    }`}>
                      {secStatus === 'changing' ? 'Changing password...' : secMessage}
                    </div>
                  )}

                  <button type="submit" disabled={secStatus === 'changing'} className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded transition-colors flex items-center justify-center gap-2 mt-4">
                    {secStatus === 'changing' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    {secStatus === 'changing' ? 'Changing...' : 'Change Password'}
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab !== 'overview' && activeTab !== 'auth' && activeTab !== 'security' && (!onvifCapabilities || !profiles.length) && (
            <div className="max-w-md mx-auto py-8">
              <form onSubmit={handleFetchOnvif} className="bg-slate-50 border border-slate-200 p-6 rounded-lg shadow-sm space-y-4">
                <div className="text-center mb-6">
                  <Lock className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <h3 className="text-lg font-semibold text-slate-800">ONVIF Authentication</h3>
                  <p className="text-sm text-slate-500">Provide credentials to fetch deep information from the device. Credentials are NOT saved.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                  <input type="text" required value={username} onChange={e => setUsername(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
                <button type="submit" disabled={fetchingOnvif} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition-colors flex items-center justify-center gap-2">
                  {fetchingOnvif ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {fetchingOnvif ? 'Connecting...' : 'Fetch Device Info'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'profiles' && profiles.length > 0 && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-slate-800">Media Profiles</h3>
                <button onClick={() => setProfiles([])} className="text-sm text-blue-600 hover:underline">Re-authenticate</button>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {profiles.map((p, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 p-4 rounded-lg shadow-sm space-y-3">
                    <h4 className="font-bold text-slate-800">{p.name} <span className="text-xs text-slate-400 font-normal ml-2">({p.token})</span></h4>
                    
                    {p.videoEncoderConfiguration && (
                      <div className="bg-slate-50 p-3 rounded text-sm">
                        <div className="font-semibold text-slate-700 mb-1">Video Encoder</div>
                        <ul className="grid grid-cols-2 gap-y-1">
                          <li><span className="text-slate-500">Encoding:</span> {p.videoEncoderConfiguration.encoding}</li>
                          <li><span className="text-slate-500">Resolution:</span> {p.videoEncoderConfiguration.resolution?.width}x{p.videoEncoderConfiguration.resolution?.height}</li>
                          <li><span className="text-slate-500">Framerate:</span> {p.videoEncoderConfiguration.rateControl?.frameRateLimit} fps</li>
                          <li><span className="text-slate-500">Bitrate:</span> {p.videoEncoderConfiguration.rateControl?.bitrateLimit} kbps</li>
                        </ul>
                      </div>
                    )}
                    
                    {p.streamUri && (
                      <div className="bg-blue-50 border border-blue-100 p-3 rounded text-sm overflow-x-auto">
                        <div className="font-semibold text-blue-800 mb-1">RTSP Stream URI</div>
                        <code className="text-blue-600 break-all">{p.streamUri}</code>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'onvif' && onvifCapabilities && (
            <div className="space-y-4">
               <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-slate-800">ONVIF Capabilities</h3>
                <button onClick={() => setOnvifCapabilities(null)} className="text-sm text-blue-600 hover:underline">Re-authenticate</button>
              </div>
              <pre className="bg-slate-900 text-slate-300 p-4 rounded-lg overflow-x-auto text-xs font-mono">
                {JSON.stringify(onvifCapabilities, null, 2)}
              </pre>
            </div>
          )}

          {activeTab === 'services' && services && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-slate-800">ONVIF Services</h3>
                <button onClick={() => setServices(null)} className="text-sm text-blue-600 hover:underline">Re-authenticate</button>
              </div>
              <pre className="bg-slate-900 text-slate-300 p-4 rounded-lg overflow-x-auto text-xs font-mono">
                {JSON.stringify(services, null, 2)}
              </pre>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
