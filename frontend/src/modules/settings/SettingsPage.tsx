import { Settings } from 'lucide-react';

export const SettingsPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
          <p className="text-sm text-slate-500">System configuration</p>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-8 text-center flex flex-col items-center justify-center text-slate-500">
        <Settings className="w-12 h-12 mb-4 opacity-20" />
        <p>Settings module is under construction.</p>
      </div>
    </div>
  );
};
