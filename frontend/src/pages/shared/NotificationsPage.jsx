import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setItems((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  };

  const markOneRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on internship assignments, attendance, evaluations, and certificates."
        actions={
          items.some((n) => !n.is_read) && (
            <button onClick={markAllRead} className="it-btn-secondary">
              <CheckCheck className="h-4 w-4" />
              <span>Mark All as Read</span>
            </button>
          )
        }
      />

      {loading ? (
        <div className="it-card p-6 text-sm text-[#64748B]">Loading notifications...</div>
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You are all caught up." />
      ) : (
        <div className="it-card divide-y divide-[#E2E8F0]">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 flex items-start justify-between gap-4 ${n.is_read ? 'bg-white' : 'bg-blue-50/30'}`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111827]">{n.title}</span>
                  <Badge status={n.category} />
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#2563EB]" />}
                </div>
                <p className="text-sm text-[#64748B]">{n.message}</p>
                <p className="text-xs text-[#94A3B8]">{new Date(n.created_at).toLocaleString()}</p>
              </div>
              {!n.is_read && (
                <button onClick={() => markOneRead(n.id)} className="it-btn-ghost text-xs shrink-0">
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
