import { useEffect, useState } from 'react';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/reports/audit-logs').then((res) => setLogs(res.data.data || []));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Logs" subtitle="Immutable security and administrative action trail across the platform." />

      <div className="it-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="it-th">Timestamp</th>
                <th className="it-th">Actor</th>
                <th className="it-th">Role</th>
                <th className="it-th">Action</th>
                <th className="it-th">Entity</th>
                <th className="it-th">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#F8FAFC]">
                  <td className="it-td text-xs text-[#64748B] whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="it-td text-xs font-medium">{l.actor_name}</td>
                  <td className="it-td"><Badge status={l.actor_role || 'system'} /></td>
                  <td className="it-td font-mono text-xs font-semibold text-[#172554]">{l.action}</td>
                  <td className="it-td text-xs text-[#475569]">{l.entity_type} {l.entity_id ? `(${l.entity_id.slice(0, 14)})` : ''}</td>
                  <td className="it-td font-mono text-xs text-[#64748B]">{l.ip_address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
