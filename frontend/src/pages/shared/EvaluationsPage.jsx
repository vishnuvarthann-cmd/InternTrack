import { useEffect, useState } from 'react';
import { Plus, TrendingUp } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';

export default function EvaluationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canEvaluate = user?.role === 'admin' || user?.role === 'mentor';

  const [evaluations, setEvaluations] = useState([]);
  const [interns, setInterns] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    student_internship_id: '', evaluation_period: 'Final Evaluation (Dec 2026)',
    technical_skills: 8.5, communication: 8.5, problem_solving: 8.5,
    task_completion: 9.0, professionalism: 9.0, attendance_score: 9.0,
    feedback: '', is_published: true
  });

  const load = () => api.get('/evaluations').then((res) => setEvaluations(res.data.data || []));
  useEffect(() => {
    load();
    if (canEvaluate) {
      api.get('/students', { params: { limit: 50 } }).then((res) => {
        const list = (res.data.data || []).filter((s) => s.internship_id);
        setInterns(list);
        if (list.length) setForm((f) => ({ ...f, student_internship_id: list[0].internship_id }));
      });
    }
  }, [canEvaluate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/evaluations', form);
      showToast('Performance evaluation saved');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to save evaluation', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Evaluations"
        subtitle={canEvaluate ? 'Evaluate intern competencies across technical, communication, and professionalism metrics.' : 'Review your published mentor performance evaluations and competency scores.'}
        actions={canEvaluate && <button onClick={() => setModalOpen(true)} className="it-btn-primary"><Plus className="h-4 w-4" /> New Evaluation</button>}
      />

      {evaluations.length === 0 ? (
        <EmptyState icon={TrendingUp} title="No evaluations yet" description="Published performance evaluations will appear here." />
      ) : (
        <div className="space-y-4">
          {evaluations.map((ev) => (
            <div key={ev.id} className="it-card p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">{ev.student_name} <span className="text-xs font-mono text-[#64748B]">({ev.student_code})</span></h2>
                  <p className="text-xs text-[#64748B]">{ev.evaluation_period} &bull; Evaluated by {ev.evaluator_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#64748B]">Overall Score</span>
                  <span className="px-3 py-1 rounded-lg bg-[#EFF6FF] text-[#2563EB] text-base font-bold">{ev.overall_score} / 10</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 my-4">
                {[
                  ['Technical Skills', ev.technical_skills],
                  ['Communication', ev.communication],
                  ['Problem Solving', ev.problem_solving],
                  ['Task Completion', ev.task_completion],
                  ['Professionalism', ev.professionalism],
                  ['Attendance', ev.attendance_score]
                ].map(([label, score]) => (
                  <div key={label} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <p className="text-[11px] text-[#64748B]">{label}</p>
                    <p className="text-sm font-bold text-[#172554] mt-0.5">{score} / 10</p>
                  </div>
                ))}
              </div>

              <p className="text-sm text-[#334155]">{ev.feedback}</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Performance Evaluation" maxWidth="max-w-xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="it-label">Intern *</label>
              <select className="it-input" required value={form.student_internship_id} onChange={(e) => setForm({ ...form, student_internship_id: e.target.value })}>
                {interns.map((i) => <option key={i.internship_id} value={i.internship_id}>{i.full_name} ({i.student_code})</option>)}
              </select>
            </div>
            <div>
              <label className="it-label">Evaluation Period *</label>
              <input className="it-input" required value={form.evaluation_period} onChange={(e) => setForm({ ...form, evaluation_period: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              ['technical_skills', 'Technical Skills'],
              ['communication', 'Communication'],
              ['problem_solving', 'Problem Solving'],
              ['task_completion', 'Task Completion'],
              ['professionalism', 'Professionalism'],
              ['attendance_score', 'Attendance']
            ].map(([key, label]) => (
              <div key={key}>
                <label className="it-label">{label} (1–10)</label>
                <input type="number" step="0.5" min={1} max={10} className="it-input" required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              </div>
            ))}
          </div>

          <div><label className="it-label">Written Feedback *</label><textarea rows={3} className="it-input" required value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-xs font-medium text-[#111827]">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} className="rounded border-[#E2E8F0]" />
            Publish immediately to student portal
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Save Evaluation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
