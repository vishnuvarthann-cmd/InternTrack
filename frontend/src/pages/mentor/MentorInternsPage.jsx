import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';

export default function MentorInternsPage() {
  const [interns, setInterns] = useState([]);

  useEffect(() => {
    api.get('/dashboard/mentor').then((res) => setInterns(res.data.interns || []));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="My Assigned Interns" subtitle="Students currently under your mentorship and supervision." />

      <div className="it-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="it-th">Intern</th>
                <th className="it-th">Program &amp; Domain</th>
                <th className="it-th">Timeline</th>
                <th className="it-th">Attendance</th>
                <th className="it-th">Tasks</th>
                <th className="it-th">Status</th>
                <th className="it-th text-right">Profile</th>
              </tr>
            </thead>
            <tbody>
              {interns.map((i) => (
                <tr key={i.internship_id} className="hover:bg-[#F8FAFC]">
                  <td className="it-td font-medium">{i.full_name} <span className="block text-xs text-[#64748B]">{i.email}</span></td>
                  <td className="it-td text-xs">{i.program_title} <span className="block text-[#2563EB]">{i.domain}</span></td>
                  <td className="it-td text-xs text-[#64748B]">{i.joining_date} &rarr; {i.completion_date}</td>
                  <td className="it-td text-xs font-semibold">{i.attendancePct}%</td>
                  <td className="it-td text-xs">{i.completed_tasks}/{i.total_tasks}</td>
                  <td className="it-td"><Badge status={i.status} /></td>
                  <td className="it-td text-right">
                    <Link to={`/mentor/interns/${i.student_id}`} className="it-btn-ghost text-xs">View Details</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
