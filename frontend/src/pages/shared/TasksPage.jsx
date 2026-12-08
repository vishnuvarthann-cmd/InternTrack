import { useEffect, useState, useCallback } from 'react';
import { Plus, Upload, MessageSquare, ExternalLink, CheckSquare } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';

export default function TasksPage({ submissionsOnly = false }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canCreate = user?.role === 'admin' || user?.role === 'mentor';

  const [tasks, setTasks] = useState([]);
  const [interns, setInterns] = useState([]);
  const [statusFilter, setStatusFilter] = useState(submissionsOnly ? 'submitted' : '');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [submitTask, setSubmitTask] = useState(null);
  const [reviewTask, setReviewTask] = useState(null);

  const [createForm, setCreateForm] = useState({
    student_internship_id: '', title: '', description: '', priority: 'medium', due_date: '2026-12-15'
  });
  const [attachFile, setAttachFile] = useState(null);

  const [submitForm, setSubmitForm] = useState({ submission_notes: '', submission_url: '' });
  const [submitFile, setSubmitFile] = useState(null);

  const [reviewForm, setReviewForm] = useState({ status: 'completed', mentor_feedback: '', rating: 5 });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tasks', { params: { status: statusFilter || undefined } });
      setTasks(data.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  useEffect(() => {
    if (canCreate) {
      api.get('/students', { params: { limit: 50 } }).then((res) => {
        const list = (res.data.data || []).filter((s) => s.internship_id);
        setInterns(list);
        if (list.length) setCreateForm((f) => ({ ...f, student_internship_id: list[0].internship_id }));
      });
    }
  }, [canCreate]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(createForm).forEach(([k, v]) => fd.append(k, v));
      if (attachFile) fd.append('attachment', attachFile);
      await api.post('/tasks', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Task assigned successfully');
      setCreateOpen(false);
      setAttachFile(null);
      loadTasks();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to create task', 'error');
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('submission_notes', submitForm.submission_notes);
      if (submitForm.submission_url) fd.append('submission_url', submitForm.submission_url);
      if (submitFile) fd.append('file', submitFile);
      await api.post(`/tasks/${submitTask.id}/submit`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Work submitted for mentor review');
      setSubmitTask(null);
      setSubmitFile(null);
      setSubmitForm({ submission_notes: '', submission_url: '' });
      loadTasks();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to submit work', 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/tasks/${reviewTask.id}/review`, reviewForm);
      showToast('Task review saved');
      setReviewTask(null);
      loadTasks();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to save review', 'error');
    }
  };

  const markInProgress = async (taskId) => {
    await api.patch(`/tasks/${taskId}/status`, { status: 'in_progress' });
    showToast('Task marked as In Progress');
    loadTasks();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={submissionsOnly ? 'Task Submissions & Reviews' : 'Tasks & Assignments'}
        subtitle={canCreate ? 'Assign deliverables, set deadlines, and review intern submissions.' : 'Track your assigned deliverables, submit work, and view mentor feedback.'}
        actions={
          canCreate && (
            <button onClick={() => setCreateOpen(true)} className="it-btn-primary">
              <Plus className="h-4 w-4" /> Assign Task
            </button>
          )
        }
      />

      <div className="flex flex-wrap gap-2">
        {['', 'assigned', 'in_progress', 'submitted', 'under_review', 'completed', 'revision_required'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              statusFilter === st
                ? 'bg-[#172554] text-white border-[#172554]'
                : 'bg-white text-[#64748B] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            {st ? st.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'All Tasks'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="it-card p-8 text-sm text-[#64748B]">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title="No tasks match this filter" description="Tasks assigned to interns will appear here." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map((t) => (
            <div key={t.id} className="it-card p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge status={t.status} />
                    <Badge status={t.priority} />
                  </div>
                  <span className="text-xs text-[#64748B]">Due: <b>{t.due_date}</b></span>
                </div>
                <h2 className="mt-3 text-base font-bold text-[#111827]">{t.title}</h2>
                <p className="mt-1 text-xs text-[#475569]">{t.description}</p>
                <p className="mt-2 text-xs text-[#64748B]">
                  Intern: <b className="text-[#111827]">{t.student_name}</b> ({t.student_code})
                </p>

                {t.latest_submission && (
                  <div className="mt-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs space-y-1">
                    <p className="font-semibold text-[#172554]">Latest Submission:</p>
                    <p className="text-[#475569]">{t.latest_submission.submission_notes}</p>
                    {t.latest_submission.submission_url && (
                      <a href={t.latest_submission.submission_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#2563EB] hover:underline">
                        View Deliverable <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {t.latest_submission.mentor_feedback && (
                      <p className="pt-1 border-t border-[#E2E8F0] text-[#16A34A] font-medium">
                        Feedback: {t.latest_submission.mentor_feedback}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                {user?.role === 'student' && t.status === 'assigned' && (
                  <button onClick={() => markInProgress(t.id)} className="it-btn-secondary text-xs">
                    Start Task
                  </button>
                )}
                {user?.role === 'student' && ['assigned', 'in_progress', 'revision_required'].includes(t.status) && (
                  <button onClick={() => setSubmitTask(t)} className="it-btn-primary text-xs">
                    <Upload className="h-3.5 w-3.5" /> Submit Work
                  </button>
                )}
                {canCreate && ['submitted', 'under_review', 'in_progress'].includes(t.status) && (
                  <button onClick={() => { setReviewTask(t); setReviewForm({ status: 'completed', mentor_feedback: '', rating: 5 }); }} className="it-btn-navy text-xs">
                    <MessageSquare className="h-3.5 w-3.5" /> Review &amp; Feedback
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assign Task Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Assign New Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="it-label">Assign to Intern *</label>
            <select className="it-input" required value={createForm.student_internship_id} onChange={(e) => setCreateForm({ ...createForm, student_internship_id: e.target.value })}>
              {interns.map((i) => <option key={i.internship_id} value={i.internship_id}>{i.full_name} ({i.student_code})</option>)}
            </select>
          </div>
          <div><label className="it-label">Task Title *</label><input className="it-input" required value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} /></div>
          <div><label className="it-label">Description *</label><textarea rows={3} className="it-input" required value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="it-label">Priority</label>
              <select className="it-input" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
              </select>
            </div>
            <div><label className="it-label">Due Date *</label><input type="date" className="it-input" required value={createForm.due_date} onChange={(e) => setCreateForm({ ...createForm, due_date: e.target.value })} /></div>
          </div>
          <div>
            <label className="it-label">Attachment (Optional)</label>
            <input type="file" onChange={(e) => setAttachFile(e.target.files?.[0] || null)} className="text-xs text-[#64748B]" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Assign Task</button>
          </div>
        </form>
      </Modal>

      {/* Student Submit Modal */}
      <Modal open={!!submitTask} onClose={() => setSubmitTask(null)} title={`Submit Work: ${submitTask?.title || ''}`}>
        <form onSubmit={handleStudentSubmit} className="space-y-4">
          <div><label className="it-label">Submission Notes *</label><textarea rows={3} className="it-input" required value={submitForm.submission_notes} onChange={(e) => setSubmitForm({ ...submitForm, submission_notes: e.target.value })} placeholder="Summarize your implementation or deliverable..." /></div>
          <div><label className="it-label">Repository / Demo URL</label><input type="url" className="it-input" value={submitForm.submission_url} onChange={(e) => setSubmitForm({ ...submitForm, submission_url: e.target.value })} placeholder="https://github.com/..." /></div>
          <div><label className="it-label">Upload Document (PDF, ZIP, etc.)</label><input type="file" onChange={(e) => setSubmitFile(e.target.files?.[0] || null)} className="text-xs text-[#64748B]" /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubmitTask(null)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Submit Deliverable</button>
          </div>
        </form>
      </Modal>

      {/* Mentor Review Modal */}
      <Modal open={!!reviewTask} onClose={() => setReviewTask(null)} title={`Review: ${reviewTask?.title || ''}`}>
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="it-label">Decision</label>
              <select className="it-input" value={reviewForm.status} onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}>
                <option value="completed">Approve (Completed)</option>
                <option value="revision_required">Request Revision</option>
                <option value="under_review">Mark Under Review</option>
              </select>
            </div>
            <div>
              <label className="it-label">Rating (1–5)</label>
              <input type="number" min={1} max={5} className="it-input" value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })} />
            </div>
          </div>
          <div><label className="it-label">Written Feedback *</label><textarea rows={3} className="it-input" required value={reviewForm.mentor_feedback} onChange={(e) => setReviewForm({ ...reviewForm, mentor_feedback: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewTask(null)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-navy">Save Review</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
