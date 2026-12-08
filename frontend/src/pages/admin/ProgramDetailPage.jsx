import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import { Badge } from '../../components/ui/Badge';

export default function ProgramDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/programs/${id}`).then((res) => setData(res.data));
  }, [id]);

  if (!data) return <div className="it-card p-8 text-sm text-[#64748B]">Loading program details...</div>;
  const { program, batches, students } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/admin/programs" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827] mb-3">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Programs
        </Link>
        <div className="it-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-[#111827]">{program.title}</h1>
              <Badge status={program.status} />
            </div>
            <p className="text-sm text-[#64748B] mt-1">{program.description}</p>
            <p className="text-xs text-[#475569] mt-2">
              Domain: <b>{program.domain}</b> &bull; Duration: <b>{program.duration_weeks} weeks</b> &bull; Working Days: <b>{program.working_days}</b>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="it-card p-5">
          <h2 className="text-sm font-semibold text-[#111827] mb-3">Program Batches ({batches.length})</h2>
          <div className="space-y-2.5">
            {batches.map((b) => (
              <div key={b.id} className="rounded-lg border border-[#E2E8F0] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827]">{b.name}</span>
                  <Badge status={b.status} />
                </div>
                <p className="text-[11px] font-mono text-[#64748B] mt-1">{b.batch_code} &bull; Cap: {b.capacity}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="it-card p-5 lg:col-span-2 overflow-hidden">
          <h2 className="text-sm font-semibold text-[#111827] mb-3">Enrolled Interns ({students.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead><tr><th className="it-th">Student</th><th className="it-th">Mentor</th><th className="it-th">Tasks</th><th className="it-th">Status</th></tr></thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.internship_id}>
                    <td className="it-td">
                      <Link to={`/admin/students/${s.student_id}`} className="font-medium text-[#111827] hover:text-[#2563EB]">{s.full_name}</Link>
                      <span className="block text-xs font-mono text-[#64748B]">{s.student_code}</span>
                    </td>
                    <td className="it-td text-xs text-[#475569]">{s.mentor_name || 'Unassigned'}</td>
                    <td className="it-td text-xs">{s.completed_tasks}/{s.total_tasks}</td>
                    <td className="it-td"><Badge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
