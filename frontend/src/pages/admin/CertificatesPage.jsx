import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Clock, XCircle, Eye, Download, RotateCcw, Ban, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { CertificatePreview } from '../../components/ui/CertificatePreview';

export default function CertificatesPage({ defaultTab = 'certificates' }) {
  const { showToast } = useToast();
  const [tab, setTab] = useState(defaultTab);
  const [certs, setCerts] = useState([]);
  const [pending, setPending] = useState([]);
  const [stats, setStats] = useState({ total: 0, issued: 0, pending: 0, revoked: 0 });
  const [previewCert, setPreviewCert] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [issuingId, setIssuingId] = useState(null);

  const load = async () => {
    const { data } = await api.get('/certificates');
    setCerts(data.data || []);
    setPending(data.pendingApprovals || []);
    if (data.stats) setStats(data.stats);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { setTab(defaultTab); }, [defaultTab]);

  const openPreview = async (cert) => {
    setPreviewCert(cert);
    setQrUrl('');
    try {
      const { data } = await api.get(`/certificates/${cert.id}/qr`);
      setQrUrl(data.qrDataUrl);
    } catch {
      // ignore
    }
  };

  const downloadPdf = async (cert) => {
    const res = await api.get(`/certificates/${cert.id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cert.certificate_number}-${cert.student_name.replace(/\s+/g, '_')}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleIssue = async (studentInternshipId) => {
    setIssuingId(studentInternshipId);
    try {
      const { data } = await api.post('/certificates/issue', { student_internship_id: studentInternshipId });
      showToast(`Certificate ${data.certificate.certificate_number} issued!`);
      await load();
      setTab('certificates');
      openPreview(data.certificate);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to issue certificate', 'error');
    } finally {
      setIssuingId(null);
    }
  };

  const handleRevoke = async (cert) => {
    const reason = window.prompt(`Enter revocation reason for ${cert.certificate_number}:`, 'Administrative correction');
    if (reason === null) return;
    await api.patch(`/certificates/${cert.id}/revoke`, { reason });
    showToast('Certificate revoked');
    load();
  };

  const handleReissue = async (cert) => {
    await api.patch(`/certificates/${cert.id}/reissue`);
    showToast('Certificate reissued');
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tab === 'approvals' ? 'Internship Completion Approvals' : 'Digital Certificate Management'}
        subtitle="Approve completed internships, generate official PDF certificates with QR verification, and manage issued credentials."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Certificates" value={stats.total} icon={Award} accent="navy" />
        <StatCard title="Issued" value={stats.issued} icon={CheckCircle2} accent="green" />
        <StatCard title="Pending Approvals" value={stats.pending} icon={Clock} accent="amber" />
        <StatCard title="Revoked" value={stats.revoked} icon={XCircle} accent="blue" />
      </div>

      <div className="border-b border-[#E2E8F0] flex gap-2">
        <button onClick={() => setTab('certificates')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'certificates' ? 'border-[#2563EB] text-[#2563EB]' : 'border-transparent text-[#64748B]'}`}>
          Issued &amp; Managed Certificates ({certs.length})
        </button>
        <button onClick={() => setTab('approvals')} className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'approvals' ? 'border-[#2563EB] text-[#2563EB]' : 'border-transparent text-[#64748B]'}`}>
          Completion Approvals &amp; Generation ({pending.length})
        </button>
      </div>

      {tab === 'certificates' && (
        <div className="it-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Certificate ID</th>
                  <th className="it-th">Student Name</th>
                  <th className="it-th">Internship Domain</th>
                  <th className="it-th">Issue Date</th>
                  <th className="it-th">Status</th>
                  <th className="it-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {certs.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="it-td font-mono text-xs font-semibold text-[#172554]">{c.certificate_number}</td>
                    <td className="it-td font-medium">{c.student_name} <span className="block text-xs text-[#64748B]">{c.student_code}</span></td>
                    <td className="it-td text-xs text-[#475569]">{c.internship_domain} ({c.internship_duration})</td>
                    <td className="it-td text-xs text-[#64748B]">{c.issue_date}</td>
                    <td className="it-td"><Badge status={c.status} /></td>
                    <td className="it-td text-right">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => openPreview(c)} className="it-btn-ghost text-xs px-2 py-1" title="Preview">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => downloadPdf(c)} className="it-btn-ghost text-xs px-2 py-1 text-[#2563EB]" title="Download PDF">
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <Link to={`/verify/${c.verification_code}`} className="it-btn-ghost text-xs px-2 py-1 text-[#16A34A]" title="Verify Public Link">
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </Link>
                        {c.status === 'issued' ? (
                          <button onClick={() => handleRevoke(c)} className="it-btn-ghost text-xs px-2 py-1 text-[#DC2626]" title="Revoke">
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button onClick={() => handleReissue(c)} className="it-btn-ghost text-xs px-2 py-1 text-[#D97706]" title="Reissue">
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'approvals' && (
        <div className="it-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="it-th">Student</th>
                  <th className="it-th">Program &amp; Domain</th>
                  <th className="it-th">Attendance</th>
                  <th className="it-th">Avg Evaluation</th>
                  <th className="it-th">Status</th>
                  <th className="it-th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((p) => (
                  <tr key={p.student_internship_id} className="hover:bg-[#F8FAFC]">
                    <td className="it-td font-medium">{p.student_name} <span className="block text-xs font-mono text-[#64748B]">{p.student_code}</span></td>
                    <td className="it-td text-xs">{p.program_title} <span className="block text-[#64748B]">{p.domain} ({p.duration_weeks} wks)</span></td>
                    <td className="it-td text-xs font-semibold">{p.attendance_pct}%</td>
                    <td className="it-td text-xs font-semibold">{p.avg_score ? `${p.avg_score}/10` : 'Pending'}</td>
                    <td className="it-td"><Badge status={p.status} /></td>
                    <td className="it-td text-right">
                      <button
                        disabled={issuingId === p.student_internship_id}
                        onClick={() => handleIssue(p.student_internship_id)}
                        className="it-btn-primary text-xs px-3 py-1.5"
                      >
                        <Award className="h-3.5 w-3.5" />
                        <span>{issuingId === p.student_internship_id ? 'Issuing...' : 'Approve & Issue Certificate'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        open={!!previewCert}
        onClose={() => setPreviewCert(null)}
        title={`Certificate Preview — ${previewCert?.certificate_number || ''}`}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          <CertificatePreview certificate={previewCert} qrDataUrl={qrUrl} />
          <div className="flex justify-end gap-2.5">
            <Link to={`/verify/${previewCert?.verification_code}`} className="it-btn-secondary">
              <ShieldCheck className="h-4 w-4" /> Open Public Verification
            </Link>
            <button onClick={() => downloadPdf(previewCert)} className="it-btn-primary">
              <Download className="h-4 w-4" /> Download Official PDF
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
