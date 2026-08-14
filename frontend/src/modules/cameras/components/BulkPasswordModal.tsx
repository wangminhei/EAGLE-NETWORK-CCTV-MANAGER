import { useState, useEffect } from 'react';
import { Key, Loader2, X, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Device } from 'shared';

interface BulkPasswordModalProps {
  devices: Device[];
  onClose: () => void;
  onSuccess: () => void;
}

export const BulkPasswordModal = ({ devices, onClose, onSuccess }: BulkPasswordModalProps) => {
  const [username, setUsername] = useState('admin');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [step, setStep] = useState<'preview' | 'confirm' | 'running' | 'done'>('preview');
  const [previewLoading, setPreviewLoading] = useState(true);
  const [capabilities, setCapabilities] = useState<Record<string, {supported: boolean, reason: string}>>({});
  
  const [results, setResults] = useState<{id: string, status: 'success'|'error', message: string}[]>([]);

  useEffect(() => {
    const checkCaps = async () => {
      const caps: Record<string, {supported: boolean, reason: string}> = {};
      for (const d of devices) {
        try {
          const res = await fetch(`/api/cameras/${d.id}/capabilities`);
          const data = await res.json();
          if (data.status === 'success') {
            caps[d.id] = data.data;
          } else {
            caps[d.id] = { supported: false, reason: 'Failed to fetch capabilities' };
          }
        } catch {
          caps[d.id] = { supported: false, reason: 'Network error' };
        }
      }
      setCapabilities(caps);
      setPreviewLoading(false);
    };
    checkCaps();
  }, [devices]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    setStep('confirm');
  };

  const handleRun = async () => {
    setStep('running');
    try {
      const res = await fetch('/api/cameras/bulk/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIds: devices.filter(d => capabilities[d.id]?.supported).map(d => d.id),
          username,
          currentPassword,
          newPassword
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setResults(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStep('done');
    }
  };

  const getSuccessCount = () => results.filter(r => r.status === 'success').length;
  const getFailCount = () => results.filter(r => r.status === 'error').length;
  const supportedCount = devices.filter(d => capabilities[d.id]?.supported).length;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-xl">
          <div className="flex items-center gap-2 text-slate-800">
            <Key className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-lg">Bulk Change Password</h2>
          </div>
          {step !== 'running' && (
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {previewLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
              <span className="ml-3 text-slate-600">Checking device capabilities...</span>
            </div>
          ) : step === 'preview' ? (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-800">Preview & Capabilities Check</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Only <strong>{supportedCount} of {devices.length}</strong> selected devices support remote password change. 
                    Unsupported devices will be skipped.
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Device (IP)</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Vendor</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Support Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {devices.map(device => {
                      const cap = capabilities[device.id];
                      return (
                        <tr key={device.id} className={!cap?.supported ? 'bg-slate-50 opacity-75' : ''}>
                          <td className="px-4 py-2 font-mono text-slate-700">{device.ip}</td>
                          <td className="px-4 py-2 text-slate-700">{device.vendor || '-'}</td>
                          <td className="px-4 py-2">
                            {cap?.supported ? (
                              <span className="text-green-600 font-medium flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Supported</span>
                            ) : (
                              <div className="text-amber-600">
                                <div className="font-medium flex items-center gap-1"><XCircle className="w-4 h-4" /> Not Supported</div>
                                <div className="text-xs mt-0.5 opacity-80">{cap?.reason}</div>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {supportedCount > 0 && (
                <form id="bulkPassForm" onSubmit={handleSubmit} className="border-t border-slate-200 pt-6 space-y-4">
                  <h4 className="font-medium text-slate-800">Provide Credentials for {supportedCount} Supported Devices</h4>
                  <div className="grid grid-cols-3 gap-4">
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
                      <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={e => setCurrentPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </form>
              )}
            </div>
          ) : step === 'confirm' ? (
            <div className="flex flex-col items-center justify-center py-8 text-center max-w-md mx-auto">
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Are you absolutely sure?</h3>
              <p className="text-slate-600 mb-6">
                You are about to change the password for <strong>{supportedCount} devices</strong> simultaneously. 
                If any NVRs or VMS are connected to these cameras, they will immediately lose connection until their settings are updated.
              </p>
              <div className="flex gap-4 w-full">
                <button onClick={() => setStep('preview')} className="flex-1 py-3 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium">
                  Go Back
                </button>
                <button onClick={handleRun} className="flex-1 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium shadow-sm shadow-red-200">
                  Yes, Change Passwords
                </button>
              </div>
            </div>
          ) : step === 'running' ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
              <p className="text-slate-600 font-medium">Changing passwords on {supportedCount} devices...</p>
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
                    {devices.filter(d => capabilities[d.id]?.supported).map(device => {
                      const res = results.find(r => r.id === device.id);
                      return (
                        <tr key={device.id}>
                          <td className="px-4 py-2 font-mono text-slate-700">{device.ip}</td>
                          <td className="px-4 py-2">
                            {res?.status === 'success' ? (
                              <span className="flex items-center gap-1 text-green-600"><CheckCircle className="w-4 h-4"/> Changed</span>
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
          {step === 'preview' ? (
            <>
              <button onClick={onClose} className="px-4 py-2 text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium">
                Cancel
              </button>
              {supportedCount > 0 && (
                <button form="bulkPassForm" type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
                  Continue
                </button>
              )}
            </>
          ) : step === 'done' ? (
            <button onClick={() => { onSuccess(); onClose(); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
              Close
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
