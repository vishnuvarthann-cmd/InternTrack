import { useEffect, useState } from 'react';
import { Plus, Mail, Briefcase, Users, Pencil, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

export default function MentorsPage() {
  const { showToast } = useToast();
  const [mentors, setMentors] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMentor, setEditingMentor] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', employee_id: '', department: 'Engineering',
    designation: 'Senior Software Engineer', expertise: '', max_interns: 8, password: 'Password123!'
  });

  const load = () => api.get('/mentors').then((res) => setMentors(res.data.data || []));
  useEffect(() => { load(); }, []);

  const openEdit = (m) => {
    setEditingMentor(m);
    setEditForm({
      full_name: m.full_name || '',
      email: m.email || '',
      phone: m.phone || '',
      department: m.department || '',
      designation: m.designation || '',
      expertise: m.expertise || '',
      max_interns: m.max_interns || 8,
      account_status: m.account_status || 'active',
      password: ''
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...editForm };
      if (!payload.password) delete payload.password;
      await api.patch(`/mentors/${editingMentor.id}`, payload);
      showToast('Mentor updated successfully');
      setEditingMentor(null);
      load();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update mentor', 'error');
    }
  };

  const handleDelete = async (m) => {
    if (!window.confirm(`Permanently delete mentor ${m.full_name}? Their assigned interns will be unassigned.`)) return;
    try {
      await api.delete(`/mentors/${m.id}`);
      showToast('Mentor deleted successfully');
      load();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to delete mentor', 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/mentors', form);
      showToast('Mentor added successfully');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to add mentor', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Mentor Directory"
        subtitle="Manage engineering and domain supervisors assigned to guide interns."
        actions={<button onClick={() => setModalOpen(true)} className="it-btn-primary"><Plus className="h-4 w-4" /> Add Mentor</button>}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {mentors.map((m) => (
          <div key={m.id} className="it-card p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#172554] text-white text-xs font-bold flex items-center justify-center">
                  {m.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">{m.full_name}</h2>
                  <p className="text-xs text-[#64748B]">{m.designation}</p>
                </div>
              </div>
              <Badge status={m.account_status} />
            </div>

            <div className="text-xs text-[#475569] space-y-1.5 pt-1">
              <p className="flex items-center gap-2"><Briefcase className="h-3.5 w-3.5 text-[#94A3B8]" /> {m.department} ({m.employee_id})</p>
              <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-[#94A3B8]" /> {m.email}</p>
              <p className="flex items-center gap-2"><Users className="h-3.5 w-3.5 text-[#94A3B8]" /> {m.active_interns_count} active / {m.max_interns} max capacity</p>
            </div>

            <div className="pt-2 border-t border-[#E2E8F0] flex items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">Expertise</p>
                <p className="text-xs text-[#111827] mt-0.5">{m.expertise}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => openEdit(m)} className="it-btn-ghost text-xs px-2.5 py-1.5">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button onClick={() => handleDelete(m)} className="it-btn-ghost text-xs px-2.5 py-1.5 text-[#DC2626] hover:bg-red-50">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Mentor / Supervisor">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Full Name *</label><input className="it-input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div><label className="it-label">Employee ID *</label><input className="it-input" required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} placeholder="EMP-1200" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Email *</label><input type="email" className="it-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className="it-label">Phone *</label><input className="it-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Department *</label><input className="it-input" required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
            <div><label className="it-label">Designation *</label><input className="it-input" required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
          </div>
          <div><label className="it-label">Expertise *</label><input className="it-input" required value={form.expertise} onChange={(e) => setForm({ ...form, expertise: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Max Interns</label><input type="number" className="it-input" value={form.max_interns} onChange={(e) => setForm({ ...form, max_interns: e.target.value })} /></div>
            <div><label className="it-label">Initial Password</label><input type="text" className="it-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Create Mentor</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!editingMentor} onClose={() => setEditingMentor(null)} title={`Edit Mentor — ${editingMentor?.full_name || ''}`}>
        <form onSubmit={handleUpdate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Full Name *</label><input className="it-input" required value={editForm.full_name || ''} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} /></div>
            <div><label className="it-label">Email *</label><input type="email" className="it-input" required value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Phone</label><input className="it-input" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></div>
            <div><label className="it-label">New Password (optional)</label><input type="text" minLength={6} className="it-input" value={editForm.password || ''} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave blank to keep" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Department *</label><input className="it-input" required value={editForm.department || ''} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} /></div>
            <div><label className="it-label">Designation *</label><input className="it-input" required value={editForm.designation || ''} onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })} /></div>
          </div>
          <div><label className="it-label">Expertise *</label><input className="it-input" required value={editForm.expertise || ''} onChange={(e) => setEditForm({ ...editForm, expertise: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Max Interns</label><input type="number" className="it-input" value={editForm.max_interns || 8} onChange={(e) => setEditForm({ ...editForm, max_interns: e.target.value })} /></div>
            <div><label className="it-label">Account Status</label>
              <select className="it-input" value={editForm.account_status || 'active'} onChange={(e) => setEditForm({ ...editForm, account_status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingMentor(null)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Save Changes</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
