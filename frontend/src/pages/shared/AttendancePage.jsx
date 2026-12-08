import { useEffect, useState, useCallback } from 'react';
import { CalendarCheck, Check, X, Clock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

const STATUS_DOT = {
  present: 'bg-[#16A34A] text-white',
  absent: 'bg-[#DC2626] text-white',
  leave: 'bg-[#D97706] text-white',
  holiday: 'bg-slate-400 text-white'
};

export default function AttendancePage() {
  const { user, profileData } = useAuth();
  const { showToast } = useToast();
  const canMark = user?.role === 'admin' || user?.role === 'mentor';

  const [tab, setTab] = useState(canMark ? 'daily' : 'calendar');
  const [date, setDate] = useState('2026-12-04');
  const [month, setMonth] = useState('2026-11');
  const [records, setRecords] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);

  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ start_date: '2026-12-10', end_date: '2026-12-11', reason: '' });

  const loadData = useCallback(async () => {
    const [attRes, leaveRes] = await Promise.all([
      api.get('/attendance', { params: { month: tab === 'calendar' ? month : undefined } }),
      api.get('/attendance/leaves')
    ]);
    setRecords(attRes.data.records || []);
    setSummaries(attRes.data.summaries || []);
    setLeaves(leaveRes.data.data || []);

    // Pre-fill daily marks for selected date
    const dayMap = {};
    (attRes.data.summaries || []).forEach((s) => {
      const existing = (attRes.data.records || []).find(
        (r) => r.student_internship_id === s.student_internship_id && r.attendance_date === date
      );
      dayMap[s.student_internship_id] = existing?.status || 'present';
    });
    setMarks(dayMap);
  }, [date, month, tab]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSaveAttendance = async () => {
    setSaving(true);
    try {
      const payload = Object.entries(marks).map(([student_internship_id, status]) => ({
        student_internship_id,
        attendance_date: date,
        status
      }));
      await api.post('/attendance/mark', { records: payload });
      showToast(`Attendance saved for ${date}`);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to save attendance', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLeaveAction = async (id, status) => {
    await api.patch(`/attendance/leaves/${id}`, { status });
    showToast(`Leave request ${status}`);
    loadData();
  };

  const handleRequestLeave = async (e) => {
    e.preventDefault();
    const siId = profileData?.activeInternship?.id;
    if (!siId) return;
    try {
      await api.post('/attendance/leaves', { student_internship_id: siId, ...leaveForm });
      showToast('Leave request submitted');
      setLeaveModal(false);
      setLeaveForm({ start_date: '2026-12-10', end_date: '2026-12-11', reason: '' });
      loadData();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to submit leave request', 'error');
    }
  };

  // Calendar grid for selected month
  const [yr, mo] = month.split('-').map(Number);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const dayStr = `${month}-${String(i + 1).padStart(2, '0')}`;
    const dayRecs = records.filter((r) => r.attendance_date === dayStr);
    return { day: i + 1, date: dayStr, recs: dayRecs };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        subtitle={canMark ? 'Mark daily intern attendance, review monthly calendars, and process leave requests.' : 'Track your daily attendance percentage, monthly calendar, and leave requests.'}
        actions={
          user?.role === 'student' && (
            <button onClick={() => setLeaveModal(true)} className="it-btn-primary">
              Request Leave
            </button>
          )
        }
      />

      {/* Tabs */}
      <div className="border-b border-[#E2E8F0] flex gap-2 overflow-x-auto">
        {canMark && (
          <button onClick={() => setTab('daily')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'daily' ? 'border-[#2563EB] text-[#2563EB]' : 'border-transparent text-[#64748B]'}`}>
            Daily Attendance
          </button>
        )}
        <button onClick={() => setTab('calendar')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'calendar' ? 'border-[#2563EB] text-[#2563EB]' : 'border-transparent text-[#64748B]'}`}>
          Monthly Calendar
        </button>
        <button onClick={() => setTab('summary')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'summary' ? 'border-[#2563EB] text-[#2563EB]' : 'border-transparent text-[#64748B]'}`}>
          Attendance Summary
        </button>
        <button onClick={() => setTab('leaves')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'leaves' ? 'border-[#2563EB] text-[#2563EB]' : 'border-transparent text-[#64748B]'}`}>
          Leave Requests ({leaves.filter((l) => l.status === 'pending').length})
        </button>
      </div>

      {tab === 'daily' && canMark && (
        <div className="it-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CalendarCheck className="h-5 w-5 text-[#2563EB]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">Mark Daily Attendance</h2>
                <p className="text-xs text-[#64748B]">Select a date and update status for each intern.</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="it-input w-auto" />
              <button onClick={handleSaveAttendance} disabled={saving} className="it-btn-primary">
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Student</th>
                  <th className="it-th">Domain</th>
                  <th className="it-th">Overall %</th>
                  <th className="it-th">Status for {date}</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((s) => (
                  <tr key={s.student_internship_id} className="hover:bg-[#F8FAFC]">
                    <td className="it-td">
                      <p className="font-medium text-[#111827]">{s.student_name}</p>
                      <p className="text-xs font-mono text-[#64748B]">{s.student_code}</p>
                    </td>
                    <td className="it-td text-xs text-[#475569]">{s.domain}</td>
                    <td className="it-td text-xs font-semibold">{s.percentage}%</td>
                    <td className="it-td">
                      <div className="flex flex-wrap gap-1.5">
                        {['present', 'absent', 'leave', 'holiday'].map((st) => {
                          const active = marks[s.student_internship_id] === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setMarks((m) => ({ ...m, [s.student_internship_id]: st }))}
                              className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize border transition ${
                                active
                                  ? STATUS_DOT[st] + ' border-transparent'
                                  : 'bg-white text-[#64748B] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="it-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" /> Present</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Absent</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" /> Leave</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Holiday</span>
            </div>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="it-input w-auto" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {calendarDays.map((c) => {
              const singleStatus = user?.role === 'student' ? c.recs[0]?.status : null;
              return (
                <div key={c.date} className="rounded-lg border border-[#E2E8F0] p-2.5 min-h-[76px] bg-white flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827]">{c.day}</span>
                    {singleStatus && <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[singleStatus]?.split(' ')[0]}`} />}
                  </div>
                  {user?.role === 'student' ? (
                    singleStatus ? (
                      <Badge status={singleStatus} />
                    ) : (
                      <span className="text-[10px] text-[#94A3B8]">—</span>
                    )
                  ) : (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {c.recs.slice(0, 6).map((r) => (
                        <span
                          key={r.id}
                          title={`${r.student_name}: ${r.status}`}
                          className={`h-2 w-2 rounded-full ${STATUS_DOT[r.status]?.split(' ')[0]}`}
                        />
                      ))}
                      {c.recs.length > 6 && <span className="text-[10px] text-[#64748B]">+{c.recs.length - 6}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'summary' && (
        <div className="it-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Student</th>
                  <th className="it-th">Present</th>
                  <th className="it-th">Absent</th>
                  <th className="it-th">Leave</th>
                  <th className="it-th">Applicable Days</th>
                  <th className="it-th">Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((s) => (
                  <tr key={s.student_internship_id} className="hover:bg-[#F8FAFC]">
                    <td className="it-td font-medium">{s.student_name} <span className="block text-xs font-mono text-[#64748B]">{s.student_code}</span></td>
                    <td className="it-td text-[#16A34A] font-semibold">{s.present_days}</td>
                    <td className="it-td text-[#DC2626] font-semibold">{s.absent_days}</td>
                    <td className="it-td text-[#D97706] font-semibold">{s.leave_days}</td>
                    <td className="it-td">{s.applicable_days}</td>
                    <td className="it-td font-bold text-[#172554]">{s.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'leaves' && (
        <div className="it-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Student</th>
                  <th className="it-th">Dates</th>
                  <th className="it-th">Reason</th>
                  <th className="it-th">Status</th>
                  {canMark && <th className="it-th text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {leaves.length === 0 ? (
                  <tr><td colSpan={5} className="it-td text-center text-xs text-[#64748B]">No leave requests found.</td></tr>
                ) : leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="it-td font-medium">{l.student_name} <span className="block text-xs font-mono text-[#64748B]">{l.student_code}</span></td>
                    <td className="it-td text-xs">{l.start_date} &rarr; {l.end_date}</td>
                    <td className="it-td text-xs text-[#475569]">{l.reason}</td>
                    <td className="it-td"><Badge status={l.status} /></td>
                    {canMark && (
                      <td className="it-td text-right">
                        {l.status === 'pending' ? (
                          <div className="flex justify-end gap-1.5">
                            <button onClick={() => handleLeaveAction(l.id, 'approved')} className="it-btn-secondary text-xs px-2.5 py-1 text-[#16A34A]">
                              <Check className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button onClick={() => handleLeaveAction(l.id, 'rejected')} className="it-btn-secondary text-xs px-2.5 py-1 text-[#DC2626]">
                              <X className="h-3.5 w-3.5" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#94A3B8] inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Processed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={leaveModal} onClose={() => setLeaveModal(false)} title="Submit Leave Request">
        <form onSubmit={handleRequestLeave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="it-label">Start Date</label><input type="date" className="it-input" required value={leaveForm.start_date} onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })} /></div>
            <div><label className="it-label">End Date</label><input type="date" className="it-input" required value={leaveForm.end_date} onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })} /></div>
          </div>
          <div><label className="it-label">Reason *</label><textarea rows={3} className="it-input" required value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Academic exam, medical appointment, etc." /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeaveModal(false)} className="it-btn-secondary">Cancel</button>
            <button type="submit" className="it-btn-primary">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
