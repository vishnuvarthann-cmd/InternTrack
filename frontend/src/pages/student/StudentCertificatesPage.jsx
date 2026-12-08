import { useEffect, useState } from 'react';
import { Award, Download, Eye, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { CertificatePreview } from '../../components/ui/CertificatePreview';

export default function StudentCertificatesPage() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    api.get('/certificates').then((res) => setCerts(res.data.data || [])).finally(() => setLoading(false));
  }, []);

  const openPreview = async (c) => {
    setPreview(c);
    setQrUrl('');
    try {
      const { data } = await api.get(`/certificates/${c.id}/qr`);
      setQrUrl(data.qrDataUrl);
    } catch {
      // ignore
    }
  };

  const downloadPdf = async (c) => {
    const res = await api.get(`/certificates/${c.id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${c.certificate_number}-${c.student_name.replace(/\s+/g, '_')}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Certificates"
        subtitle="View and download your officially issued digital internship completion certificates."
      />

      {loading ? (
        <div className="it-card p-8 text-sm text-[#64748B]">Loading certificates...</div>
      ) : certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates issued yet"
          description="Your digital certificate will appear here once you complete your internship and it is approved by the administrator."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {certs.map((c) => (
            <div key={c.id} className="it-card p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between">
                  <div className="h-10 w-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                    <Award className="h-5 w-5" />
                  </div>
                  <Badge status={c.status} />
                </div>
                <h2 className="mt-3 text-base font-bold text-[#111827]">{c.internship_domain} Internship</h2>
                <p className="text-xs text-[#64748B] mt-0.5">{c.company_name}</p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">
                  <div><span className="text-[#64748B] block">Certificate ID</span><b className="font-mono text-[#172554]">{c.certificate_number}</b></div>
                  <div><span className="text-[#64748B] block">Issue Date</span><b>{c.issue_date}</b></div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                <button onClick={() => openPreview(c)} className="it-btn-secondary text-xs">
                  <Eye className="h-3.5 w-3.5" /> View Certificate
                </button>
                <button onClick={() => downloadPdf(c)} className="it-btn-primary text-xs">
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={`Certificate ${preview?.certificate_number || ''}`} maxWidth="max-w-4xl">
        <div className="space-y-4">
          <CertificatePreview certificate={preview} qrDataUrl={qrUrl} />
          <div className="flex justify-end gap-2">
            <Link to={`/verify/${preview?.verification_code}`} className="it-btn-secondary">
              <ShieldCheck className="h-4 w-4" /> Public Verification Page
            </Link>
            <button onClick={() => downloadPdf(preview)} className="it-btn-primary">
              <Download className="h-4 w-4" /> Download Official PDF
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
