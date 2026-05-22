'use client';

import { useStore } from '@/lib/store';
import { format } from 'date-fns';
import { Layers } from 'lucide-react';

export default function AuditLogView() {
  const { auditLogs } = useStore();

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-slate-50 shrink-0">
        <h2 className="text-lg font-semibold text-slate-900">Activity & Movement Logs</h2>
        <p className="text-sm text-slate-500">Immutable record of all cross-module activities.</p>
      </div>

      <div className="flex-1 overflow-auto p-0">
        {auditLogs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <Layers className="h-12 w-12 mb-4 opacity-20" />
            <p>No audit logs generated yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-6 py-3 font-medium">Timestamp</th>
                <th className="px-6 py-3 font-medium">User</th>
                <th className="px-6 py-3 font-medium">Action</th>
                <th className="px-6 py-3 font-medium">Details</th>
                <th className="px-6 py-3 font-medium">Entity ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map(log => (
                <tr key={log.id} className="bg-white hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-slate-500 font-mono text-xs">
                    {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-900">{log.user}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-md ${
                      log.action.includes('Ingestion') ? 'bg-blue-50 text-blue-700' :
                      log.action.includes('Processed') ? 'bg-emerald-50 text-emerald-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {log.action.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600 max-w-sm truncate">{log.details}</td>
                  <td className="px-6 py-4 text-slate-400 font-mono text-xs">{log.entityId.slice(0,8)}...</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
