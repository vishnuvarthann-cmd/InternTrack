import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';

export default function StudentProfilePage() {
  const { user, profileData } = useAuth();
  const sp = profileData?.studentProfile;
  const si = profileData?.activeInternship;

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader title="My Profile" subtitle="Personal, academic, and internship enrollment details." />

      <div className="it-card p-6 flex items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-[#172554] text-white font-bold text-lg flex items-center justify-center">
          {user?.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#111827]">{user?.full_name}</h2>
            <Badge status={user?.account_status} />
          </div>
          <p className="text-xs text-[#64748B] font-mono mt-0.5">{sp?.student_code} &bull; {user?.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="it-card p-5 space-y-2.5 text-xs">
          <h3 className="text-sm font-semibold text-[#111827] mb-2">Academic Details</h3>
          <p><span className="text-[#64748B]">College:</span> <b>{sp?.college}</b></p>
          <p><span className="text-[#64748B]">Registration No:</span> <b className="font-mono">{sp?.registration_number}</b></p>
          <p><span className="text-[#64748B]">Department:</span> <b>{sp?.department}</b></p>
          <p><span className="text-[#64748B]">Graduation Year:</span> <b>{sp?.graduation_year}</b></p>
          <p><span className="text-[#64748B]">Skills:</span> <b>{sp?.skills || '—'}</b></p>
        </div>

        <div className="it-card p-5 space-y-2.5 text-xs">
          <h3 className="text-sm font-semibold text-[#111827] mb-2">Internship Assignment</h3>
          <p><span className="text-[#64748B]">Program:</span> <b>{si?.program_title}</b></p>
          <p><span className="text-[#64748B]">Domain:</span> <b className="text-[#2563EB]">{si?.domain}</b></p>
          <p><span className="text-[#64748B]">Batch:</span> <b>{si?.batch_name || '—'}</b></p>
          <p><span className="text-[#64748B]">Mentor:</span> <b>{si?.mentor_name || 'Unassigned'}</b></p>
          <p><span className="text-[#64748B]">Period:</span> <b>{si?.joining_date} to {si?.completion_date}</b></p>
        </div>
      </div>
    </div>
  );
}
