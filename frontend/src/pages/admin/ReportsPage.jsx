import { useEffect, useState, useCallback } from 'react';
import { Download, Printer } from 'lucide-react';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';

export default function ReportsPage() {
  const [rows, setRows] = useState([]);
  const [domain, setDomain] = useState('');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports/summary', { params: { domain, department } });
      setRows(data.data || []);
    } finally {
      setLoading(false);
    }
  }, [domain, department]);

  useEffect(() => { load(); }, [load]);

  const exportCsv = async () => {
    const res = await api.get('/reports/export/csv', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'interntrack-analytics-report.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Comprehensive cohort participation, attendance, task completion, and certification reports."
        actions={
          <>
            <button onClick={() => window.print()} className="it-btn-secondary">
              <Printer className="h-4 w-4" /> Print / Save PDF
            </button>
            <button onClick={exportCsv} className="it-btn-primary">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </>
        }
      />

      <div className="it-card p-4 flex flex-wrap gap-3">
        <select value={domain} onChange={(e) => setDomain(e.target.value)} className="it-input w-56">
          <option value="">All Domains</option>
          <option value="Software Engineering">Software Engineering</option>
          <option value="Data Science">Data Science</option>
          <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
        </select>
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="it-input w-56">
          <option value="">All Departments</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Software Engineering">Software Engineering</option>
          <option value="Data Science">Data Science</option>
          <option value="Information Technology">Information Technology</option>
        </select>
      </div>

      <div className="it-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="it-th">Student</th>
                <th className="it-th">Domain</th>
                <th className="it-th">Mentor</th>
                <th className="it-th">Attendance</th>
                <th className="it-th">Tasks</th>
                <th className="it-th">Avg Eval</th>
                <th className="it-th">Status</th>
                <th className="it-th">Certificate</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="it-td text-center text-xs text-[#64748B]">Loading report...</td></tr>
              ) : rows.map((r) => (
                <tr key={r.student_code} className="hover:bg-[#F8FAFC]">
                  <td className="it-td font-medium">{r.student_name} <span className="block text-xs font-mono text-[#64748B]">{r.student_code}</span></td>
                  <td className="it-td text-xs">{r.domain}</td>
                  <td className="it-td text-xs text-[#475569]">{r.mentor_name || '—'}</td>
                  <td className="it-td text-xs font-semibold">{r.attendance_pct}%</td>
                  <td className="it-td text-xs">{r.completed_tasks}/{r.total_tasks}</td>
                  <td className="it-td text-xs font-semibold">{r.avg_performance ? `${r.avg_performance}/10` : '—'}</td>
                  <td className="it-td"><Badge status={r.internship_status} /></td>
                  <td className="it-td font-mono text-xs">{r.certificate_number || 'Pending'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
