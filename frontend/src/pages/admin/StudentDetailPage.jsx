import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Mail, Phone, GraduationCap, Briefcase, UserCheck, Award, Pencil, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { CertificatePreview } from '../../components/ui/CertificatePreview';

const TABS = ['Overview', 'Attendance', 'Tasks', 'Performance', 'Certificate', 'Timeline'];

export default function StudentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [qrUrl, setQrUrl] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [mentors, setMentors] = useState([]);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const loadStudent = () => {
    api.get(`/students/${id}`)
      .then(async (res) => {
        setData(res.data);
        if (res.data.certificate?.id) {
          const qr = await api.get(`/certificates/${res.data.certificate.id}/qr`);
          setQrUrl(qr.data.qrDataUrl);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStudent();
    if (user?.role === 'admin') {
      api.get('/mentors').then((res) => setMentors(res.data.data || [])).catch(() => {});
    }
  }, [id, user?.role]);

  const openEdit = () => {
    setEditForm({
      full_name: data.student.full_name || '',
      email: data.student.email || '',
      phone: data.student.phone || '',
      college: data.student.college || '',
      department: data.student.department || '',
      graduation_year: data.student.graduation_year || 2026,
      skills: data.student.skills || '',
      account_status: data.student.account_status || 'active',
      mentor_id: data.internship?.mentor_id || '',
      status: data.internship?.status || 'active',
      password: ''
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...editForm };
      if (!payload.password) delete payload.password;
      if (!payload.mentor_id) delete payload.mentor_id;
      await api.patch(`/students/${id}`, payload);
      showToast('Intern details updated');
      setEditOpen(false);
      loadStudent();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update details', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete ${data.student.full_name} and all their internship records?`)) return;
    try {
      await api.delete(`/students/${id}`);
      showToast('Intern deleted successfully');
      navigate('/admin/students');
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to delete intern', 'error');
    }
  };

  const downloadPdf = async (certId, certNumber) => {
    const res = await api.get(`/certificates/${certId}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${certNumber}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) return <div className="it-card p-8 text-sm text-[#64748B]">Loading student profile...</div>;
  if (!data?.student) return <div className="it-card p-8 text-sm text-[#DC2626]">Student not found.</div>;

  const { student, internship, attendanceSummary, attendanceRecords, tasks, evaluations, certificate, timeline } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/admin/students" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827] mb-3">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Students
        </Link>

        {/* Profile Header */}
        <div className="it-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-[#172554] text-white font-bold text-lg flex items-center justify-center shrink-0">
              {student.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold text-[#111827]">{student.full_name}</h1>
                <Badge status={internship?.status || 'active'} />
              </div>
              <p className="text-xs text-[#64748B] mt-1 font-mono">
                {student.student_code} &bull; {student.department} &bull; Class of {student.graduation_year}
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[#475569]">
                <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-[#94A3B8]" /> {student.email}</span>
                <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-[#94A3B8]" /> {student.phone || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="px-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center">
              <p className="text-[11px] text-[#64748B]">Attendance</p>
              <p className="text-lg font-bold text-[#172554]">{attendanceSummary.percentage}%</p>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center">
              <p className="text-[11px] text-[#64748B]">Tasks Done</p>
              <p className="text-lg font-bold text-[#16A34A]">
                {tasks.filter((t) => t.status === 'completed').length}/{tasks.length}
              </p>
            </div>
            {user?.role === 'admin' && (
              <>
                <button onClick={openEdit} className="it-btn-secondary">
                  <Pencil className="h-4 w-4" /> Edit Details
                </button>
                <button onClick={handleDelete} className="it-btn-danger">
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#E2E8F0] flex gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              tab === t
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-[#64748B] hover:text-[#111827]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="it-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#2563EB]" /> Academic Details
            </h2>
            <dl className="space-y-2 text-xs">
              <div><dt className="text-[#64748B]">College</dt><dd className="font-medium text-[#111827]">{student.college}</dd></div>
              <div><dt className="text-[#64748B]">Registration No.</dt><dd className="font-mono text-[#111827]">{student.registration_number}</dd></div>
              <div><dt className="text-[#64748B]">Department</dt><dd className="font-medium text-[#111827]">{student.department}</dd></div>
              <div><dt className="text-[#64748B]">Skills</dt><dd className="font-medium text-[#111827]">{student.skills || 'Not listed'}</dd></div>
            </dl>
          </div>

          <div className="it-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#2563EB]" /> Internship Details
            </h2>
            {internship ? (
              <dl className="space-y-2 text-xs">
                <div><dt className="text-[#64748B]">Program</dt><dd className="font-medium text-[#111827]">{internship.program_title}</dd></div>
                <div><dt className="text-[#64748B]">Domain</dt><dd className="font-medium text-[#2563EB]">{internship.domain}</dd></div>
                <div><dt className="text-[#64748B]">Batch</dt><dd className="font-medium text-[#111827]">{internship.batch_name || 'N/A'}</dd></div>
                <div><dt className="text-[#64748B]">Duration</dt><dd className="font-medium text-[#111827]">{internship.joining_date} to {internship.completion_date}</dd></div>
              </dl>
            ) : (
              <p className="text-xs text-[#64748B]">No active internship assigned.</p>
            )}
          </div>

          <div className="it-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#2563EB]" /> Assigned Mentor
            </h2>
            {internship?.mentor_name ? (
              <dl className="space-y-2 text-xs">
                <div><dt className="text-[#64748B]">Name</dt><dd className="font-medium text-[#111827]">{internship.mentor_name}</dd></div>
                <div><dt className="text-[#64748B]">Designation</dt><dd className="font-medium text-[#111827]">{internship.mentor_designation}</dd></div>
                <div><dt className="text-[#64748B]">Department</dt><dd className="font-medium text-[#111827]">{internship.mentor_department}</dd></div>
                <div><dt className="text-[#64748B]">Email</dt><dd className="font-medium text-[#111827]">{internship.mentor_email}</dd></div>
              </dl>
            ) : (
              <p className="text-xs text-[#64748B]">No mentor assigned yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'Attendance' && (
        <div className="it-card p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200"><p className="text-xs text-[#16A34A]">Present</p><p className="text-lg font-bold text-[#16A34A]">{attendanceSummary.present}</p></div>
            <div className="p-3 rounded-lg bg-red-50 border border-red-200"><p className="text-xs text-[#DC2626]">Absent</p><p className="text-lg font-bold text-[#DC2626]">{attendanceSummary.absent}</p></div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200"><p className="text-xs text-[#D97706]">Leave</p><p className="text-lg font-bold text-[#D97706]">{attendanceSummary.leave}</p></div>
            <div className="p-3 rounded-lg bg-slate-50 border border-[#E2E8F0]"><p className="text-xs text-[#64748B]">Holidays</p><p className="text-lg font-bold text-[#475569]">{attendanceSummary.holiday}</p></div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead><tr><th className="it-th">Date</th><th className="it-th">Status</th><th className="it-th">Remarks</th></tr></thead>
              <tbody>
                {attendanceRecords.map((a) => (
                  <tr key={a.id}>
                    <td className="it-td font-mono text-xs">{a.attendance_date}</td>
                    <td className="it-td"><Badge status={a.status} /></td>
                    <td className="it-td text-xs text-[#64748B]">{a.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Tasks' && (
        <div className="it-card overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead><tr><th className="it-th">Task Title</th><th className="it-th">Priority</th><th className="it-th">Due Date</th><th className="it-th">Status</th></tr></thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr><td colSpan={4} className="it-td text-center text-xs text-[#64748B]">No tasks assigned yet.</td></tr>
              ) : tasks.map((t) => (
                <tr key={t.id}>
                  <td className="it-td font-medium">{t.title}</td>
                  <td className="it-td"><Badge status={t.priority} /></td>
                  <td className="it-td text-xs text-[#64748B]">{t.due_date}</td>
                  <td className="it-td"><Badge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Performance' && (
        <div className="space-y-4">
          {evaluations.length === 0 ? (
            <div className="it-card p-6 text-xs text-[#64748B]">No performance evaluations recorded yet.</div>
          ) : evaluations.map((ev) => (
            <div key={ev.id} className="it-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#111827]">{ev.evaluation_period}</h3>
                  <p className="text-xs text-[#64748B]">Evaluated by {ev.evaluator_name}</p>
                </div>
                <span className="text-lg font-bold text-[#2563EB]">{ev.overall_score}/10</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs mb-3">
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">Technical: <b>{ev.technical_skills}</b></div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">Communication: <b>{ev.communication}</b></div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">Problem Solving: <b>{ev.problem_solving}</b></div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">Task Completion: <b>{ev.task_completion}</b></div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">Professionalism: <b>{ev.professionalism}</b></div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">Attendance: <b>{ev.attendance_score}</b></div>
              </div>
              <p className="text-sm text-[#334155]">{ev.feedback}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'Certificate' && (
        <div>
          {certificate ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-[#16A34A]" />
                  <span className="text-sm font-semibold text-[#111827]">Certificate {certificate.certificate_number}</span>
                  <Badge status={certificate.status} />
                </div>
                <button onClick={() => downloadPdf(certificate.id, certificate.certificate_number)} className="it-btn-primary">
                  <Download className="h-4 w-4" /> Download Official PDF
                </button>
              </div>
              <CertificatePreview certificate={certificate} qrDataUrl={qrUrl} />
            </div>
          ) : (
            <div className="it-card p-6 text-sm text-[#64748B]">
              No certificate has been issued for this student yet.
            </div>
          )}
        </div>
      )}

      {tab === 'Timeline' && (
        <div className="it-card p-5 space-y-3">
          {timeline.length === 0 ? (
            <p className="text-xs text-[#64748B]">No recent activity recorded.</p>
          ) : timeline.map((item, i) => (
            <div key={i} className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5 last:border-0 text-xs">
              <div>
                <span className="font-semibold text-[#111827]">{item.action.replace(/_/g, ' ')}</span>
                <span className="text-[#64748B] ml-2">by {item.actor_name}</span>
              </div>
              <span className="text-[#94A3B8]">{new Date(item.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Intern Details" maxWidth="max-w-2xl">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div><label className="it-label">Full Name *</label><input className="it-input" required value={editForm.full_name || ''} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} /></div>
            <div><label className="it-label">Email *</label><input type="email" className="it-input" required value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></div>
            <div><label className="it-label">Phone</label><input className="it-input" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></div>
            <div><label className="it-label">New Password (leave blank to keep)</label><input type="text" minLength={6} className="it-input" value={editForm.password || ''} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Min 6 characters" /></div>
            <div><label className="it-label">College</label><input className="it-input" value={editForm.college || ''} onChange={(e) => setEditForm({ ...editForm, college: e.target.value })} /></div>
            <div><label className="it-label">Department</label><input className="it-input" value={editForm.department || ''} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} /></div>
            <div><label className="it-label">Graduation Year</label><input type="number" className="it-input" value={editForm.graduation_year || 2026} onChange={(e) => setEditForm({ ...editForm, graduation_year: e.target.value })} /></div>
            <div><label className="it-label">Assigned Mentor</label>
              <select className="it-input" value={editForm.mentor_id || ''} onChange={(e) => setEditForm({ ...editForm, mentor_id: e.target.value })}>
                <option value="">Unassigned</option>
                {mentors.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
              </select>
            </div>
            <div><label className="it-label">Internship Status</label>
              <select className="it-input" value={editForm.status || 'active'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                <option value="onboarding">Onboarding</option>
                <option value="active">Active</option>
                <option value="pending_completion">Pending Completion</option>
                <option value="completed">Completed</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
            <div><label className="it-label">Account Status</label>
              <select className="it-input" value={editForm.account_status || 'active'} onChange={(e) => setEditForm({ ...editForm, account_status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
          <div><label className="it-label">Skills</label><input className="it-input" value={editForm.skills || ''} onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setEditOpen(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="it-btn-primary">{saving ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
