import { useState } from 'react';
import { Shield, Loader2, X, CheckCircle, XCircle } from 'lucide-react';
import { Device } from 'shared';

interface BulkAuthModalProps {
  devices: Device[];
  onClose: () => void;
  onSuccess: () => void;
}

export const BulkAuthModal = ({ devices, onClose, onSuccess }: BulkAuthModalProps) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [authType, setAuthType] = useState('HTTP');
  const [save, setSave] = useState(true);
  
  const [status, setStatus] = useState<'idle' | 'running' | 'done'>('idle');
  const [results, setResults] = useState<{id: string, status: 'success'|'error', message: string}[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    
    setStatus('running');
    try {
      const res = await fetch('/api/cameras/bulk/auth-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIds: devices.map(d => d.id),
          username,
          password,
          authType,
          save
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setResults(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStatus('done');
    }
  };

  const getSuccessCount = () => results.filter(r => r.status === 'success').length;
  const getFailCount = () => results.filter(r => r.status === 'error').length;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-xl">
          <div className="flex items-center gap-2 text-slate-800">
            <Shield className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-lg">Bulk Authentication Test</h2>
          </div>
          {status !== 'running' && (
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {status === 'idle' ? (
            <form id="bulkAuthForm" onSubmit={handleSubmit} className="space-y-4">
              <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm text-blue-800 mb-4">
                You are about to test authentication for <strong>{devices.length}</strong> devices.
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Authentication Type</label>
                <select
                  value={authType}
                  onChange={e => setAuthType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="HTTP">HTTP/API (Dahua/Hikvision)</option>
                  <option value="ONVIF">ONVIF WS-UsernameToken</option>
                  <option value="Generic">Generic Basic/Digest</option>
                </select>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input
                  type="checkbox"
                  id="saveCreds"
                  checked={save}
                  onChange={e => setSave(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="saveCreds" className="text-sm text-slate-700">
                  Save credentials securely on success
                </label>
              </div>
            </form>
          ) : status === 'running' ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
              <p className="text-slate-600 font-medium">Testing authentication on {devices.length} devices...</p>
              <p className="text-sm text-slate-400 mt-2">This may take a few moments. Please do not close the window.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1 bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-green-700">{getSuccessCount()}</div>
                  <div className="text-sm text-green-600 font-medium">Successful</div>
                </div>
                <div className="flex-1 bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-red-700">{getFailCount()}</div>
                  <div className="text-sm text-red-600 font-medium">Failed</div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden mt-6">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Device (IP)</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Status</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {devices.map(device => {
                      const res = results.find(r => r.id === device.id);
                      return (
                        <tr key={device.id}>
                          <td className="px-4 py-2 font-mono text-slate-700">{device.ip}</td>
                          <td className="px-4 py-2">
                            {res?.status === 'success' ? (
                              <span className="flex items-center gap-1 text-green-600"><CheckCircle className="w-4 h-4"/> OK</span>
                            ) : res?.status === 'error' ? (
                              <span className="flex items-center gap-1 text-red-600"><XCircle className="w-4 h-4"/> Failed</span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-slate-600">{res?.message || ''}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 rounded-b-xl">
          {status === 'idle' ? (
            <>
              <button onClick={onClose} className="px-4 py-2 text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium">
                Cancel
              </button>
              <button form="bulkAuthForm" type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
                Start Test
              </button>
            </>
          ) : status === 'done' ? (
            <button onClick={() => { onSuccess(); onClose(); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
              Close
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
