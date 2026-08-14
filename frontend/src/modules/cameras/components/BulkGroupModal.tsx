import { useState } from 'react';
import { FolderTree, X, Loader2 } from 'lucide-react';
import { Device } from 'shared';

interface BulkGroupModalProps {
  devices: Device[];
  onClose: () => void;
  onSuccess: () => void;
}

const PREDEFINED_GROUPS = [
  'Tầng 1', 'Tầng 2', 'Tầng 3', 'Khách sạn', 'Nhà hàng', 'Kho', 'Văn phòng', 'Bãi xe'
];

export const BulkGroupModal = ({ devices, onClose, onSuccess }: BulkGroupModalProps) => {
  const [group, setGroup] = useState('');
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group && !tags) {
      onClose();
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch('/api/devices/bulk/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIds: devices.map(d => d.id),
          group: group || undefined,
          tags: tags || undefined
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        onSuccess();
        onClose();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-xl">
          <div className="flex items-center gap-2 text-slate-800">
            <FolderTree className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-lg">Set Group & Tags</h2>
          </div>
          {!loading && (
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form id="bulkGroupForm" onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm text-blue-800">
            Updating settings for <strong>{devices.length}</strong> selected devices. Leave a field blank to keep its current value.
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Group Assignment</label>
            <select
              value={group}
              onChange={e => setGroup(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">-- No Change --</option>
              <option value="CLEAR">None (Remove from group)</option>
              {PREDEFINED_GROUPS.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Tags (Comma separated)</label>
            <input
              type="text"
              placeholder="e.g. sảnh, hành lang, camera chính"
              value={tags}
              onChange={e => setTags(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </form>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 rounded-b-xl">
          <button onClick={onClose} disabled={loading} className="px-4 py-2 text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium">
            Cancel
          </button>
          <button form="bulkGroupForm" type="submit" disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-70">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
