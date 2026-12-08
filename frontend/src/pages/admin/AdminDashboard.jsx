import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Award, CalendarCheck, Plus, ArrowUpRight,
  AlertCircle, CheckCircle2, FileDown
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { PageSkeleton } from '../../components/ui/Skeleton';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/admin')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const { stats, charts, sections } = data;
  const pendingCount = (sections.pendingCompletions?.length || 0) + (sections.pendingEvaluations?.length || 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company Internship Overview"
        subtitle="Manage your company's interns, daily attendance, and completion certificates."
        actions={
          <>
            <Link to="/admin/attendance" className="it-btn-secondary">
              <CalendarCheck className="h-4 w-4" />
              <span>Mark Attendance</span>
            </Link>
            <Link to="/admin/students?new=1" className="it-btn-primary">
              <Plus className="h-4 w-4" />
              <span>Add Intern</span>
            </Link>
          </>
        }
      />

      {/* 4 Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Interns"
          value={stats.activeInterns}
          icon={Users}
          accent="blue"
          subtitle={`${stats.totalStudents} total registered`}
        />
        <StatCard
          title="Average Attendance"
          value={`${stats.averageAttendance}%`}
          icon={CalendarCheck}
          accent="navy"
          subtitle="Across working days"
        />
        <StatCard
          title="Needs Attention"
          value={pendingCount}
          icon={AlertCircle}
          accent="amber"
          subtitle="Approvals & task reviews"
        />
        <StatCard
          title="Certificates Issued"
          value={stats.certificatesIssued}
          icon={Award}
          accent="green"
          subtitle={`${stats.completedInternships} completed`}
        />
      </div>

      {/* Quick Company Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link to="/admin/students?new=1" className="it-card px-4 py-3 flex items-center gap-3 hover:border-[#2563EB] transition-colors">
          <div className="h-8 w-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Plus className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold text-[#111827]">Register Intern</span>
        </Link>
        <Link to="/admin/attendance" className="it-card px-4 py-3 flex items-center gap-3 hover:border-[#2563EB] transition-colors">
          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-[#16A34A] flex items-center justify-center shrink-0">
            <CalendarCheck className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold text-[#111827]">Daily Attendance</span>
        </Link>
        <Link to="/admin/completion" className="it-card px-4 py-3 flex items-center gap-3 hover:border-[#2563EB] transition-colors">
          <div className="h-8 w-8 rounded-lg bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
            <Award className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold text-[#111827]">Issue Certificate</span>
        </Link>
        <Link to="/admin/reports" className="it-card px-4 py-3 flex items-center gap-3 hover:border-[#2563EB] transition-colors">
          <div className="h-8 w-8 rounded-lg bg-slate-100 text-[#172554] flex items-center justify-center shrink-0">
            <FileDown className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold text-[#111827]">Export Report</span>
        </Link>
      </div>

      {/* 2 Clean Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="it-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#111827]">Attendance Overview</h2>
            <p className="text-xs text-[#64748B]">Recent daily attendance across your company</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.attendanceOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Bar dataKey="present" name="Present" fill="#16A34A" radius={[3, 3, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#DC2626" radius={[3, 3, 0, 0]} />
                <Bar dataKey="on_leave" name="Leave" fill="#D97706" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="it-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#111827]">Interns by Department / Track</h2>
            <p className="text-xs text-[#64748B]">Distribution across company teams</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.domainDistribution} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis type="category" dataKey="domain" width={130} tick={{ fontSize: 11, fill: '#111827' }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Bar dataKey="count" name="Interns" fill="#172554" radius={[0, 4, 4, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 2 Focused Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="it-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#111827]">Recent Interns</h2>
            <Link to="/admin/students" className="text-xs font-medium text-[#2563EB] hover:underline flex items-center gap-1">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Name</th>
                  <th className="it-th">Intern ID</th>
                  <th className="it-th">Track</th>
                  <th className="it-th">Status</th>
                </tr>
              </thead>
              <tbody>
                {sections.recentStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="it-td">
                      <Link to={`/admin/students/${s.id}`} className="font-medium text-[#111827] hover:text-[#2563EB]">
                        {s.full_name}
                      </Link>
                      <span className="block text-xs text-[#64748B]">{s.email}</span>
                    </td>
                    <td className="it-td font-mono text-xs text-[#475569]">{s.student_code}</td>
                    <td className="it-td text-xs text-[#475569]">{s.domain || 'Unassigned'}</td>
                    <td className="it-td"><Badge status={s.internship_status || 'active'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="it-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#111827]">Needs Attention</h2>

          {sections.pendingCompletions.length === 0 &&
           sections.pendingEvaluations.length === 0 &&
           sections.lowAttendanceStudents.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B] flex flex-col items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-[#16A34A]" />
              <span>Everything is up to date.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {sections.pendingCompletions.map((c) => (
                <Link key={c.id} to="/admin/completion" className="block rounded-lg border border-amber-200 bg-amber-50/40 p-3 hover:bg-amber-50 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827]">{c.student_name}</span>
                    <Badge status="pending_completion" label="Ready for Certificate" />
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1">{c.domain} &bull; Approve completion</p>
                </Link>
              ))}

              {sections.pendingEvaluations.slice(0, 3).map((t) => (
                <Link key={t.id} to="/admin/tasks" className="block rounded-lg border border-[#E2E8F0] p-3 hover:bg-[#F8FAFC] transition">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111827] truncate">{t.title}</span>
                    <Badge status={t.status} />
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1">Submitted by {t.student_name}</p>
                </Link>
              ))}

              {sections.lowAttendanceStudents.slice(0, 2).map((s) => (
                <Link key={s.id} to={`/admin/students/${s.id}`} className="block rounded-lg border border-red-200 bg-red-50/30 p-3 hover:bg-red-50/60 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827]">{s.full_name}</span>
                    <span className="text-xs font-bold text-[#DC2626]">{s.percentage}% att.</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1">Low attendance alert</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
