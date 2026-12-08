import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

export default function BatchesPage() {
  const { showToast } = useToast();
  const [batches, setBatches] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    program_id: '', name: '', batch_code: '', start_date: '2026-12-15', end_date: '2027-03-15', capacity: 25, status: 'active'
  });

  const load = () => {
    api.get('/programs/batches/all').then((res) => setBatches(res.data.data || []));
  };

  useEffect(() => {
    load();
    api.get('/programs').then((res) => {
      const p = res.data.data || [];
      setPrograms(p);
      if (p.length) setForm((f) => ({ ...f, program_id: p[0].id }));
    });
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/programs/batches', form);
      showToast('Batch created');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to create batch', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Internship Batches"
        subtitle="Organize intern cohorts by intake term, capacity, and program schedule."
        actions={<button onClick={() => setModalOpen(true)} className="it-btn-primary"><Plus className="h-4 w-4" /> Create Batch</button>}
      />

      <div className="it-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="it-th">Batch Name</th>
                <th className="it-th">Code</th>
                <th className="it-th">Program</th>
                <th className="it-th">Schedule</th>
                <th className="it-th">Enrolled</th>
                <th className="it-th">Status</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-[#F8FAFC]">
                  <td className="it-td font-medium">{b.name}</td>
                  <td className="it-td font-mono text-xs text-[#475569]">{b.batch_code}</td>
                  <td className="it-td text-xs text-[#475569]">{b.program_title}</td>
                  <td className="it-td text-xs text-[#64748B]">{b.start_date} &rarr; {b.end_date}</td>
                  <td className="it-td text-xs font-semibold">{b.enrolled_count} / {b.capacity}</td>
                  <td className="it-td"><Badge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Internship Batch">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="it-label">Internship Program *</label>
            <select className="it-input" required value={form.program_id} onChange={(e) => setForm({ ...form, program_id: e.target.value })}>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="it-label">Batch Name *</label>
              <input className="it-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Winter 2027 Cohort" />
            </div>
            <div>
              <label className="it-label">Batch Code *</label>
              <input className="it-input" required value={form.batch_code} onChange={(e) => setForm({ ...form, batch_code: e.target.value })} placeholder="WIN-2027-SWE" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="it-label">Start Date</label>
              <input type="date" className="it-input" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div>
              <label className="it-label">End Date</label>
              <input type="date" className="it-input" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
            <div>
              <label className="it-label">Capacity</label>
              <input type="number" className="it-input" required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Create Batch</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
