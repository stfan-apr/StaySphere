import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Plus, Trash2, User, History, Settings } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, PageHeader, SkeletonGrid, statusTone } from '../../components/ui/Primitives';

export function RemindersPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [dueAt, setDueAt] = useState(new Date(Date.now() + 3600000).toISOString().slice(0, 16));

  const { data, isLoading } = useQuery({
    queryKey: ['notifications-center'],
    queryFn: () => apiRequest('/notifications'),
  });

  const readAll = useMutation({
    mutationFn: () => apiRequest('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications-center'] }),
  });

  const clearHistory = useMutation({
    mutationFn: () => apiRequest('/notifications/history', { method: 'DELETE' }),
    onSuccess: () => {
      toast.info('Cleared read notifications');
      qc.invalidateQueries({ queryKey: ['notifications-center'] });
    },
  });

  const addReminder = useMutation({
    mutationFn: () => apiRequest('/notifications/reminders', { method: 'POST', json: { title, dueAt: new Date(dueAt).toISOString() } }),
    onSuccess: () => {
      toast.success('Reminder added');
      setTitle('');
      qc.invalidateQueries({ queryKey: ['notifications-center'] });
    },
  });

  const toggleReminder = useMutation({
    mutationFn: (id: string) => apiRequest(`/notifications/reminders/${id}/toggle`, { method: 'PATCH' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications-center'] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications & Reminders"
        description="Centralized updates for laundry turns, bookings, parcels, notices, and personal reminders."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => readAll.mutate()}>Mark All Read</Button>
            <Button variant="ghost" size="sm" onClick={() => clearHistory.mutate()}>
              <Trash2 className="h-3.5 w-3.5" /> Clear Read
            </Button>
          </>
        }
      />

      {isLoading ? (
        <SkeletonGrid count={2} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h2 className="font-display text-base font-bold text-charcoal mb-4">Notification Feed</h2>
            {(data?.notifications ?? []).length === 0 ? (
              <EmptyState icon={<Bell className="h-6 w-6" />} title="All caught up" description="No notifications at the moment." />
            ) : (
              <div className="space-y-2.5">
                {data.notifications.map((n: any) => (
                  <Link
                    key={n.id}
                    to={n.link}
                    className={`block rounded-xl border p-3.5 transition ${
                      n.isRead ? 'border-border bg-white opacity-75' : 'border-accent/40 bg-[#FFF8F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Badge tone={n.isRead ? 'neutral' : 'accent'}>{n.category}</Badge>
                      <span className="text-[11px] text-muted">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-charcoal">{n.title}</p>
                    <p className="text-xs text-muted">{n.message}</p>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6 lg:col-span-5">
            <h2 className="font-display text-base font-bold text-charcoal mb-4">Personal Reminders</h2>
            <div className="flex gap-2 mb-4">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add reminder..."
                className="flex-1 rounded-xl border border-border px-3 py-2 text-xs"
              />
              <Button size="sm" disabled={title.trim().length < 2} onClick={() => addReminder.mutate()}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="mb-4 w-full rounded-xl border border-border px-3 py-1.5 text-xs text-muted"
            />
            <div className="space-y-2">
              {(data?.reminders ?? []).map((r: any) => (
                <button
                  key={r.id}
                  onClick={() => toggleReminder.mutate(r.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-border p-3 text-left text-xs hover:bg-sand/40"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className={`h-4 w-4 ${r.isCompleted ? 'text-success' : 'text-muted'}`} />
                    <span className={r.isCompleted ? 'line-through text-muted' : 'font-medium text-charcoal'}>{r.title}</span>
                  </div>
                  <span className="text-[11px] text-muted">{new Date(r.dueAt).toLocaleDateString()}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [bio, setBio] = useState(user?.studentProfile?.bio ?? '');
  const [dietaryPreference, setDietaryPreference] = useState(user?.studentProfile?.dietaryPreference ?? 'VEG');

  const saveMutation = useMutation({
    mutationFn: () => apiRequest('/auth/profile', { method: 'PATCH', json: { fullName, bio, dietaryPreference } }),
    onSuccess: async () => {
      await refreshUser();
      toast.success('Profile updated');
    },
  });

  const room = user?.studentProfile?.room;

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" description="Manage your resident details, bio, and mess dietary preferences." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold text-white" style={{ backgroundColor: user?.avatarColor || '#FF7138' }}>
              {user?.fullName.charAt(0)}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">{user?.fullName}</h2>
              <p className="text-xs text-muted">{user?.email}</p>
            </div>
          </div>
          <div className="mt-5 space-y-2 border-t border-border pt-4 text-xs">
            <p><span className="text-muted">Student Code:</span> <strong>{user?.studentProfile?.studentCode}</strong></p>
            <p><span className="text-muted">Department:</span> <strong>{user?.studentProfile?.department}</strong></p>
            <p><span className="text-muted">Room:</span> <strong>{room ? `${room.floor.block.name} · ${room.roomNumber}` : 'Unassigned'}</strong></p>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-accent" />
            <h2 className="font-display text-base font-bold text-charcoal">Edit Details</h2>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Dietary Preference</label>
            <select value={dietaryPreference} onChange={(e) => setDietaryPreference(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
              {['VEG', 'NON_VEG', 'VEGAN', 'JAIN'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Bio</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          </div>
          <Button onClick={() => saveMutation.mutate()}>Save Changes</Button>
        </Card>
      </div>
    </div>
  );
}

export function ActivityPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-activity'],
    queryFn: () => apiRequest('/notifications/activity/mine'),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="My Activity" description="Unified timeline across your facility bookings, laundry cycles, complaints, parcels, and events." />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-display text-base font-bold mb-3 flex items-center gap-2"><History className="h-4 w-4 text-accent" /> Recent Bookings</h2>
            <div className="space-y-2 text-xs">
              {(data?.bookings ?? []).map((b: any) => (
                <div key={b.id} className="flex justify-between rounded-xl border border-border p-2.5">
                  <span>{b.facility?.name} ({b.date})</span>
                  <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-base font-bold mb-3">Laundry & Parcels</h2>
            <div className="space-y-2 text-xs">
              {(data?.queues ?? []).slice(0, 5).map((q: any) => (
                <div key={q.id} className="flex justify-between rounded-xl border border-border p-2.5">
                  <span>{q.machine?.name}</span>
                  <Badge tone={statusTone(q.action)}>{q.action}</Badge>
                </div>
              ))}
              {(data?.parcels ?? []).slice(0, 5).map((p: any) => (
                <div key={p.id} className="flex justify-between rounded-xl border border-border p-2.5">
                  <span>Parcel {p.trackingCode} ({p.courier})</span>
                  <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [notifyEmail, setNotifyEmail] = useState(user?.studentProfile?.notifyEmail ?? true);
  const [notifyInApp, setNotifyInApp] = useState(user?.studentProfile?.notifyInApp ?? true);
  const [reducedMotion, setReducedMotion] = useState(user?.studentProfile?.reducedMotion ?? false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const savePrefs = useMutation({
    mutationFn: () => apiRequest('/auth/profile', { method: 'PATCH', json: { notifyEmail, notifyInApp, reducedMotion } }),
    onSuccess: async () => {
      await refreshUser();
      toast.success('Preferences saved');
    },
  });

  const changePwd = useMutation({
    mutationFn: () =>
      apiRequest('/auth/reset-password', {
        method: 'POST',
        json: { email: user?.email, currentPassword, newPassword },
      }),
    onSuccess: () => {
      toast.success('Password updated');
      setCurrentPassword('');
      setNewPassword('');
    },
    onError: (err: any) => toast.error('Password update failed', err.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Account Settings" description="Notification preferences, accessibility reduced-motion mode, and password security." />
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6 space-y-4">
          <h2 className="font-display text-base font-bold flex items-center gap-2"><Settings className="h-4 w-4 text-accent" /> Preferences</h2>
          <label className="flex items-center justify-between text-sm">
            <span>In-app notifications</span>
            <input type="checkbox" checked={notifyInApp} onChange={(e) => setNotifyInApp(e.target.checked)} className="accent-[#FF7138]" />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Email alerts</span>
            <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} className="accent-[#FF7138]" />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Reduce interface animations</span>
            <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} className="accent-[#FF7138]" />
          </label>
          <Button onClick={() => savePrefs.mutate()}>Save Preferences</Button>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-display text-base font-bold">Change Password</h2>
          <input type="password" placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input type="password" placeholder="New password (min 8 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <Button disabled={newPassword.length < 8} onClick={() => changePwd.mutate()}>Update Password</Button>
        </Card>
      </div>
    </div>
  );
}
