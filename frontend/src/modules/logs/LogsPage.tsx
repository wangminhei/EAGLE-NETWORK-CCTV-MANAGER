import { useState, useEffect } from 'react';
import { Download, CheckCircle, XCircle } from 'lucide-react';
import { Log } from 'shared';

export const LogsPage = () => {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);

  // Filters
  const [action, setAction] = useState('');
  const [result, setResult] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(action && { action }),
        ...(result && { result }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate })
      });
      const res = await fetch(`/api/logs?${query.toString()}`);
      const data = await res.json();
      if (data.status === 'success') {
        setLogs(data.data);
        setTotal(data.meta.total);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, action, result, startDate, endDate]);

  const handleExport = (format: string) => {
    window.location.href = `/api/export/logs?format=${format}`;
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Audit Logs</h1>
          <p className="text-sm text-slate-500">Track system events and configuration changes</p>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative group">
            <button className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm font-medium transition-colors shadow-sm">
              <Download className="w-4 h-4" />
              Export Logs
            </button>
            <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-md shadow-lg border border-slate-200 py-1 hidden group-hover:block z-10">
              <button onClick={() => handleExport('csv')} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">CSV (.csv)</button>
              <button onClick={() => handleExport('xlsx')} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Excel (.xlsx)</button>
              <button onClick={() => handleExport('json')} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">JSON (.json)</button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 flex gap-4 flex-wrap">
            <div className="min-w-[150px]">
              <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Action</label>
              <select value={action} onChange={e => setAction(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-sm">
                <option value="">All Actions</option>
                <option value="PASSWORD_CHANGE">Password Change</option>
                <option value="AUTH_TEST">Auth Test</option>
                <option value="BULK_PASSWORD_CHANGE">Bulk Password</option>
              </select>
            </div>
            <div className="min-w-[150px]">
              <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Result</label>
              <select value={result} onChange={e => setResult(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-sm">
                <option value="">All Results</option>
                <option value="Success">Success</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Start Date</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">End Date</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-sm" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Timestamp</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">User</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Action</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Device</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Result</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Message</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No logs found</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-700">
                      {log.user || 'system'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 inline-flex text-[11px] leading-5 font-semibold rounded-full bg-slate-100 text-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 font-mono text-xs">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {(log as any).device?.ip || log.deviceId || '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {log.result === 'Success' ? (
                        <span className="flex items-center gap-1 text-green-600"><CheckCircle className="w-4 h-4"/> Success</span>
                      ) : log.result === 'Failed' ? (
                        <span className="flex items-center gap-1 text-red-600"><XCircle className="w-4 h-4"/> Failed</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-md truncate" title={log.message}>
                      {log.message}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
            <div className="text-sm text-slate-500">
              Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} entries
            </div>
            <div className="flex gap-2">
              <button 
                disabled={page === 1} 
                onClick={() => setPage(p => p - 1)}
                className="px-3 py-1 bg-white border border-slate-300 rounded text-sm disabled:opacity-50 hover:bg-slate-50"
              >
                Previous
              </button>
              <button 
                disabled={page === totalPages} 
                onClick={() => setPage(p => p + 1)}
                className="px-3 py-1 bg-white border border-slate-300 rounded text-sm disabled:opacity-50 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
