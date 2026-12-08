import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.patch('/auth/profile', { full_name: fullName, phone });
      await refreshUser();
      showToast('Profile updated successfully');
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await api.patch('/auth/password', { current_password: currentPassword, new_password: newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully');
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update password', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Account Settings" subtitle="Manage your profile information and account security." />

      <div className="space-y-6">
        <form onSubmit={handleProfileSave} className="it-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#111827] border-b border-[#E2E8F0] pb-3">Personal Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="it-label">Full Name</label>
              <input className="it-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label className="it-label">Email Address</label>
              <input className="it-input bg-[#F8FAFC] text-[#64748B]" value={user?.email || ''} disabled />
            </div>
            <div>
              <label className="it-label">Phone Number</label>
              <input className="it-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="it-label">Role</label>
              <input className="it-input bg-[#F8FAFC] text-[#64748B] capitalize" value={user?.role || ''} disabled />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile} className="it-btn-primary">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <form onSubmit={handlePasswordSave} className="it-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#111827] border-b border-[#E2E8F0] pb-3">Security &amp; Password</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="it-label">Current Password</label>
              <input type="password" className="it-input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div>
              <label className="it-label">New Password</label>
              <input type="password" className="it-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} required />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingPwd} className="it-btn-navy">
              {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
