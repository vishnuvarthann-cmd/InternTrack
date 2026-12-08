import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Eye, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';

export default function StudentsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [department, setDepartment] = useState('');
  const [domain, setDomain] = useState('');
  const [status, setStatus] = useState('');
  const [gradYear, setGradYear] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [programs, setPrograms] = useState([]);
  const [batches, setBatches] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    full_name: '', email: '', phone: '',
    college: '', registration_number: '', department: 'Computer Science', graduation_year: 2026, skills: '',
    program_id: '', batch_id: '', mentor_id: '', joining_date: '2026-12-01', completion_date: '2027-03-01',
    password: 'Password123!', account_status: 'active'
  });
  const [avatarFile, setAvatarFile] = useState(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/students', {
        params: { search, department, domain, status, graduation_year: gradYear, sort, page, limit: 8 }
      });
      setStudents(data.data || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [search, department, domain, status, gradYear, sort, page]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  useEffect(() => {
    Promise.all([api.get('/programs'), api.get('/programs/batches/all'), api.get('/mentors')])
      .then(([pRes, bRes, mRes]) => {
        const progs = pRes.data.data || [];
        setPrograms(progs);
        setBatches(bRes.data.data || []);
        setMentors(mRes.data.data || []);
        if (progs.length && !form.program_id) {
          setForm((f) => ({ ...f, program_id: progs[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, v);
      });
      if (avatarFile) fd.append('avatar', avatarFile);

      await api.post('/students', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Student registered successfully');
      setModalOpen(false);
      setSearchParams({});
      fetchStudents();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to register student', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Student Management"
        subtitle="Manage registered interns and monitor their internship activities."
        actions={
          <button onClick={() => setModalOpen(true)} className="it-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Add Student</span>
          </button>
        }
      />

      {/* Filters */}
      <div className="it-card p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, ID, or email..."
            className="it-input pl-9"
          />
        </div>
        <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="it-input">
          <option value="">All Departments</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Software Engineering">Software Engineering</option>
          <option value="Data Science">Data Science</option>
          <option value="Information Technology">Information Technology</option>
        </select>
        <select value={domain} onChange={(e) => { setDomain(e.target.value); setPage(1); }} className="it-input">
          <option value="">All Domains</option>
          <option value="Software Engineering">Software Engineering</option>
          <option value="Data Science">Data Science</option>
          <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="it-input">
          <option value="">All Statuses</option>
          <option value="onboarding">Onboarding</option>
          <option value="active">Active</option>
          <option value="pending_completion">Pending Completion</option>
          <option value="completed">Completed</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="it-input">
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name_asc">Name (A–Z)</option>
          <option value="name_desc">Name (Z–A)</option>
        </select>
      </div>

      {/* Data Table */}
      {loading ? (
        <div className="it-card p-8 text-center text-sm text-[#64748B]">Loading students...</div>
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="Try adjusting your search or filter criteria, or register a new intern."
          action={<button onClick={() => setModalOpen(true)} className="it-btn-primary">Add Student</button>}
        />
      ) : (
        <div className="it-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Student</th>
                  <th className="it-th">Student ID</th>
                  <th className="it-th">Department</th>
                  <th className="it-th">Internship Domain</th>
                  <th className="it-th">Assigned Mentor</th>
                  <th className="it-th">Duration</th>
                  <th className="it-th">Status</th>
                  <th className="it-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="it-td">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-[#EFF6FF] text-[#2563EB] text-xs font-bold flex items-center justify-center shrink-0">
                          {s.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-[#111827]">{s.full_name}</p>
                          <p className="text-xs text-[#64748B]">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="it-td font-mono text-xs text-[#475569]">{s.student_code}</td>
                    <td className="it-td text-xs text-[#475569]">{s.department} ({s.graduation_year})</td>
                    <td className="it-td text-xs font-medium text-[#111827]">{s.domain || '—'}</td>
                    <td className="it-td text-xs text-[#475569]">{s.mentor_name || 'Unassigned'}</td>
                    <td className="it-td text-xs text-[#64748B]">{s.duration_weeks ? `${s.duration_weeks} wks` : '—'}</td>
                    <td className="it-td"><Badge status={s.internship_status || 'active'} /></td>
                    <td className="it-td text-right">
                      <Link to={`/admin/students/${s.id}`} className="it-btn-ghost text-xs px-2.5 py-1.5">
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
            <span>Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} students)</span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="it-btn-secondary px-2.5 py-1 text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="it-btn-secondary px-2.5 py-1 text-xs"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Section Add Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSearchParams({}); }}
        title="Register New Student Intern"
        subtitle="Create student profile, academic record, internship assignment, and login credentials."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-6">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172554] mb-3">1. Personal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="it-label">Full Name *</label>
                <input className="it-input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <label className="it-label">Email Address *</label>
                <input type="email" className="it-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="it-label">Phone Number *</label>
                <input className="it-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="it-label">Profile Image (Optional)</label>
                <input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} className="text-xs text-[#64748B] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#EFF6FF] file:text-[#2563EB]" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172554] mb-3">2. Academic Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="it-label">College / University *</label>
                <input className="it-input" required value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} />
              </div>
              <div>
                <label className="it-label">Registration Number *</label>
                <input className="it-input" required value={form.registration_number} onChange={(e) => setForm({ ...form, registration_number: e.target.value })} />
              </div>
              <div>
                <label className="it-label">Department *</label>
                <input className="it-input" required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </div>
              <div>
                <label className="it-label">Graduation Year *</label>
                <input type="number" className="it-input" required min={2020} max={2035} value={form.graduation_year} onChange={(e) => setForm({ ...form, graduation_year: e.target.value })} />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172554] mb-3">3. Internship Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="it-label">Internship Program *</label>
                <select className="it-input" required value={form.program_id} onChange={(e) => setForm({ ...form, program_id: e.target.value })}>
                  {programs.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.domain})</option>)}
                </select>
              </div>
              <div>
                <label className="it-label">Batch</label>
                <select className="it-input" value={form.batch_id} onChange={(e) => setForm({ ...form, batch_id: e.target.value })}>
                  <option value="">Select Batch (Optional)</option>
                  {batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.batch_code})</option>)}
                </select>
              </div>
              <div>
                <label className="it-label">Assigned Mentor</label>
                <select className="it-input" value={form.mentor_id} onChange={(e) => setForm({ ...form, mentor_id: e.target.value })}>
                  <option value="">Select Mentor (Optional)</option>
                  {mentors.map((m) => <option key={m.id} value={m.id}>{m.full_name} — {m.department}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="it-label">Joining Date *</label>
                  <input type="date" className="it-input" required value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} />
                </div>
                <div>
                  <label className="it-label">Completion Date *</label>
                  <input type="date" className="it-input" required value={form.completion_date} onChange={(e) => setForm({ ...form, completion_date: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172554] mb-3">4. Account Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="it-label">Initial Login Password *</label>
                <input type="text" className="it-input" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div>
                <label className="it-label">Account Status</label>
                <select className="it-input" value={form.account_status} onChange={(e) => setForm({ ...form, account_status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setModalOpen(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="it-btn-primary">
              {submitting ? 'Registering...' : 'Register Student'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
