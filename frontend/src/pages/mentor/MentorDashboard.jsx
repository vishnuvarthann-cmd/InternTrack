import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardList, TrendingUp, Briefcase } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { PageSkeleton } from '../../components/ui/Skeleton';

export default function MentorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/mentor').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const { stats, interns, pendingSubmissions, recentEvaluations } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.full_name}`}
        subtitle="Monitor your assigned interns, review task submissions, and submit performance evaluations."
        actions={
          <>
            <Link to="/mentor/attendance" className="it-btn-secondary">Mark Attendance</Link>
            <Link to="/mentor/tasks" className="it-btn-primary">Assign Task</Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Assigned Interns" value={stats.assignedInterns || 0} icon={Users} accent="navy" />
        <StatCard title="Active Interns" value={stats.activeInterns || 0} icon={Briefcase} accent="blue" />
        <StatCard title="Pending Reviews" value={stats.pendingReviews || 0} icon={ClipboardList} accent="amber" />
        <StatCard title="Evaluations" value={stats.evaluationsSubmitted || 0} icon={TrendingUp} accent="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="it-card p-5 lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#111827]">Assigned Interns</h2>
            <Link to="/mentor/interns" className="text-xs text-[#2563EB] hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Intern</th>
                  <th className="it-th">Domain</th>
                  <th className="it-th">Attendance</th>
                  <th className="it-th">Tasks</th>
                  <th className="it-th">Status</th>
                </tr>
              </thead>
              <tbody>
                {interns.map((i) => (
                  <tr key={i.internship_id} className="hover:bg-[#F8FAFC]">
                    <td className="it-td font-medium">{i.full_name} <span className="block text-xs font-mono text-[#64748B]">{i.student_code}</span></td>
                    <td className="it-td text-xs">{i.domain}</td>
                    <td className="it-td text-xs font-semibold">{i.attendancePct}%</td>
                    <td className="it-td text-xs">{i.completed_tasks}/{i.total_tasks}</td>
                    <td className="it-td"><Badge status={i.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="it-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#111827]">Submissions Awaiting Review</h2>
              <Link to="/mentor/submissions" className="text-xs text-[#2563EB] hover:underline">Review</Link>
            </div>
            {pendingSubmissions.length === 0 ? (
              <p className="text-xs text-[#64748B]">No pending task submissions.</p>
            ) : (
              <div className="space-y-2.5">
                {pendingSubmissions.map((s) => (
                  <Link key={s.submission_id} to="/mentor/submissions" className="block rounded-lg border border-[#E2E8F0] p-3 hover:bg-[#F8FAFC]">
                    <p className="text-xs font-semibold text-[#111827]">{s.task_title}</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">{s.student_name}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="it-card p-5">
            <h2 className="text-sm font-semibold text-[#111827] mb-3">Recent Evaluations</h2>
            {recentEvaluations.length === 0 ? (
              <p className="text-xs text-[#64748B]">No evaluations submitted yet.</p>
            ) : (
              <div className="space-y-2.5">
                {recentEvaluations.map((ev) => (
                  <div key={ev.id} className="rounded-lg border border-[#E2E8F0] p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">{ev.student_name}</p>
                      <p className="text-[11px] text-[#64748B]">{ev.evaluation_period}</p>
                    </div>
                    <span className="text-sm font-bold text-[#2563EB]">{ev.overall_score}/10</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
