import { Shield, Key, FolderTree } from 'lucide-react';

interface BulkOperationsToolbarProps {
  selectedCount: number;
  onClear: () => void;
  onSetGroup: () => void;
  onAuthTest: () => void;
  onChangePassword: () => void;
}

export const BulkOperationsToolbar = ({
  selectedCount,
  onClear,
  onSetGroup,
  onAuthTest,
  onChangePassword
}: BulkOperationsToolbarProps) => {
  if (selectedCount === 0) return null;

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center justify-between mb-4 shadow-sm animate-in fade-in slide-in-from-top-4">
      <div className="flex items-center gap-4">
        <span className="font-semibold text-blue-800 bg-blue-100 px-2.5 py-1 rounded-full text-sm">
          {selectedCount} selected
        </span>
        <button onClick={onClear} className="text-sm text-blue-600 hover:text-blue-800 font-medium">
          Clear selection
        </button>
      </div>
      
      <div className="flex gap-2">
        <button
          onClick={onSetGroup}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 text-sm shadow-sm transition-colors"
        >
          <FolderTree className="w-4 h-4 text-slate-500" />
          Set Group/Tags
        </button>
        <button
          onClick={onAuthTest}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 text-sm shadow-sm transition-colors"
        >
          <Shield className="w-4 h-4 text-slate-500" />
          Test Auth
        </button>
        <button
          onClick={onChangePassword}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm shadow-sm transition-colors"
        >
          <Key className="w-4 h-4" />
          Change Password
        </button>
      </div>
    </div>
  );
};
