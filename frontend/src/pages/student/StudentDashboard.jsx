import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Clock, Award, Download, Briefcase, UserCheck } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { PageSkeleton } from '../../components/ui/Skeleton';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/student').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data?.internship) {
    return (
      <div className="it-card p-8 text-center">
        <h2 className="text-base font-semibold text-[#111827]">No Active Internship Found</h2>
        <p className="text-sm text-[#64748B] mt-1">Contact HR or your program administrator for enrollment details.</p>
      </div>
    );
  }

  const { companyName, internship, stats, tasks, evaluations, certificate, recentAttendance } = data;

  // Timeline progress %
  const startMs = new Date(internship.joining_date).getTime();
  const endMs = new Date(internship.completion_date).getTime();
  const nowMs = Date.now();
  const timelinePct = endMs > startMs
    ? Math.min(100, Math.max(0, Math.round(((nowMs - startMs) / (endMs - startMs)) * 100)))
    : 100;

  const downloadCert = async () => {
    const res = await api.get(`/certificates/${certificate.id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${certificate.certificate_number}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.full_name}`}
        subtitle={`${companyName} • ${internship.program_title} (${internship.domain})`}
      />

      {/* Current Internship Summary Card */}
      <div className="it-card p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">{internship.domain}</span>
              <Badge status={internship.status} />
            </div>
            <h2 className="text-lg font-bold text-[#111827]">{internship.program_title}</h2>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#64748B] pt-1">
              <span className="flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" /> {companyName}</span>
              <span className="flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5" /> Mentor: <b className="text-[#111827]">{internship.mentor_name || 'Unassigned'}</b></span>
              <span>Start: <b>{internship.joining_date}</b></span>
              <span>Expected Completion: <b>{internship.completion_date}</b></span>
            </div>
          </div>

          <div className="w-full lg:w-64">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-medium text-[#64748B]">Internship Timeline</span>
              <span className="font-bold text-[#172554]">{timelinePct}%</span>
            </div>
            <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
              <div className="h-full bg-[#2563EB] rounded-full transition-all" style={{ width: `${timelinePct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Attendance" value={`${stats.attendancePercentage}%`} icon={CalendarCheck} accent="blue" subtitle="Applicable working days" />
        <StatCard title="Present Days" value={stats.presentDays} icon={CheckCircle2} accent="green" subtitle={`${stats.leaveDays} leave • ${stats.absentDays} absent`} />
        <StatCard title="Completed Tasks" value={stats.completedTasks} icon={CheckCircle2} accent="navy" subtitle="Approved deliverables" />
        <StatCard title="Pending Tasks" value={stats.pendingTasks} icon={Clock} accent="amber" subtitle="In progress or review" />
      </div>

      {/* Certificate Banner */}
      {certificate ? (
        <div className="it-card p-5 sm:p-6 border-emerald-200 bg-emerald-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Official Internship Certificate Issued</h3>
              <p className="text-xs text-[#475569] mt-0.5">
                Certificate ID: <span className="font-mono font-semibold">{certificate.certificate_number}</span> &bull; Issued on {certificate.issue_date}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/student/certificates" className="it-btn-secondary text-xs">View Certificate</Link>
            <button onClick={downloadCert} className="it-btn-primary text-xs">
              <Download className="h-3.5 w-3.5" /> Download PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="it-card p-4 flex items-center justify-between text-xs text-[#64748B]">
          <span>Digital Certificate Status: <b className="text-[#111827]">Available upon internship completion &amp; administrator approval</b>.</span>
          <Badge status={internship.status} />
        </div>
      )}

      {/* Lower Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="it-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#111827]">Upcoming &amp; Recent Tasks</h2>
            <Link to="/student/tasks" className="text-xs text-[#2563EB] hover:underline">Manage tasks</Link>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {tasks.slice(0, 5).map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#111827]">{t.title}</p>
                  <p className="text-xs text-[#64748B]">Due: {t.due_date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge status={t.priority} />
                  <Badge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="it-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#111827]">Recent Attendance</h2>
              <Link to="/student/attendance" className="text-xs text-[#2563EB] hover:underline">Calendar</Link>
            </div>
            <div className="space-y-2">
              {recentAttendance.slice(0, 5).map((a) => (
                <div key={a.attendance_date} className="flex items-center justify-between text-xs py-1">
                  <span className="font-mono text-[#475569]">{a.attendance_date}</span>
                  <Badge status={a.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="it-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#111827]">Mentor Feedback</h2>
              <Link to="/student/progress" className="text-xs text-[#2563EB] hover:underline">Details</Link>
            </div>
            {evaluations.length === 0 ? (
              <p className="text-xs text-[#64748B]">No published evaluations yet.</p>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-[#111827]">{evaluations[0].evaluation_period}</span>
                  <span className="text-sm font-bold text-[#2563EB]">{evaluations[0].overall_score}/10</span>
                </div>
                <p className="text-xs text-[#475569]">{evaluations[0].feedback}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
