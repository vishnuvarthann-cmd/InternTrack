import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Briefcase, Users, UserCheck, Calendar, Eye } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

export default function ProgramsPage() {
  const { showToast } = useToast();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '', domain: 'Software Engineering', description: '',
    duration_weeks: 12, working_days: 'Mon,Tue,Wed,Thu,Fri', min_attendance_pct: 75,
    start_date: '2026-12-15', end_date: '2027-03-15', status: 'active'
  });

  const load = () => {
    setLoading(true);
    api.get('/programs').then((res) => setPrograms(res.data.data || [])).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/programs', form);
      showToast('Internship program created');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to create program', 'error');
    }
  };

  const toggleStatus = async (prog) => {
    const next = prog.status === 'active' ? 'closed' : 'active';
    await api.patch(`/programs/${prog.id}`, { status: next });
    showToast(`Program ${next === 'active' ? 'activated' : 'closed'}`);
    load();
  };

  return (
    <div>
      <PageHeader
        title="Internship Programs"
        subtitle="Create and manage structured corporate internship tracks, timelines, and attendance policies."
        actions={
          <button onClick={() => setModalOpen(true)} className="it-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Create Program</span>
          </button>
        }
      />

      {loading ? (
        <div className="it-card p-8 text-sm text-[#64748B]">Loading programs...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {programs.map((p) => {
            const pct = p.student_count > 0 ? Math.round((p.completed_count / p.student_count) * 100) : 0;
            return (
              <div key={p.id} className="it-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-9 w-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <Badge status={p.status} />
                  </div>
                  <h2 className="mt-3 text-base font-bold text-[#111827]">{p.title}</h2>
                  <p className="text-xs font-medium text-[#2563EB] mt-0.5">{p.domain} &bull; {p.duration_weeks} Weeks</p>
                  <p className="mt-2 text-xs text-[#64748B] line-clamp-2">{p.description}</p>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-[#475569]">
                    <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-[#94A3B8]" /> {p.student_count} Students</div>
                    <div className="flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5 text-[#94A3B8]" /> {p.mentor_count} Mentors</div>
                    <div className="col-span-2 flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-[#94A3B8]" /> {p.start_date} &rarr; {p.end_date}</div>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-[11px] text-[#64748B] mb-1">
                      <span>Completion Progress</span>
                      <span className="font-semibold text-[#111827]">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  <Link to={`/admin/programs/${p.id}`} className="it-btn-secondary text-xs px-3 py-1.5">
                    <Eye className="h-3.5 w-3.5" /> View Details
                  </Link>
                  <button onClick={() => toggleStatus(p)} className="it-btn-ghost text-xs px-3 py-1.5">
                    {p.status === 'active' ? 'Close Program' : 'Activate'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Internship Program">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="it-label">Program Title *</label>
            <input className="it-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="it-label">Domain *</label>
              <input className="it-input" required value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} />
            </div>
            <div>
              <label className="it-label">Duration (Weeks) *</label>
              <input type="number" className="it-input" required min={1} max={104} value={form.duration_weeks} onChange={(e) => setForm({ ...form, duration_weeks: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="it-label">Description</label>
            <textarea rows={3} className="it-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="it-label">Start Date *</label>
              <input type="date" className="it-input" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div>
              <label className="it-label">End Date *</label>
              <input type="date" className="it-input" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="it-label">Working Days</label>
              <input className="it-input" value={form.working_days} onChange={(e) => setForm({ ...form, working_days: e.target.value })} />
            </div>
            <div>
              <label className="it-label">Min Attendance %</label>
              <input type="number" className="it-input" value={form.min_attendance_pct} onChange={(e) => setForm({ ...form, min_attendance_pct: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Create Program</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
