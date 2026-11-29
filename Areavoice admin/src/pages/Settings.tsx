import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { User, Lock, Bell, Settings as SettingsIcon, Users as UsersIcon, Save, Trash2, ShieldAlert, Clock, CheckCircle, CheckCircle2, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { runLifecycleCleanup, LifecycleStats } from '../utils/lifecycleService';

export const Settings = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'profile';

  const [notifications, setNotifications] = useState({
    newComplaints: true,
    overdueAlerts: true,
    fraudAlerts: true,
    dailySummary: false,
    weeklyReports: true,
  });

  // Lifecycle state
  const [lifecycleRunning, setLifecycleRunning] = useState(false);
  const [lifecycleStats, setLifecycleStats] = useState<LifecycleStats | null>(null);

  const handleSaveProfile = () => {
    toast.success('Profile updated successfully!');
  };

  const handleChangePassword = () => {
    toast.success('Password changed successfully!');
  };

  const handleSaveNotifications = () => {
    toast.success('Notification preferences saved!');
  };

  const handleSaveSystemSettings = () => {
    toast.success('System settings updated!');
  };

  const handleRunCleanup = async () => {
    setLifecycleRunning(true);
    setLifecycleStats(null);
    try {
      const stats = await runLifecycleCleanup();
      setLifecycleStats(stats);
      if (stats.deletedComplaints > 0) {
        toast.success(`Cleanup complete: Deleted ${stats.deletedComplaints} expired complaints and ${stats.deletedPhotos} photos.`);
      } else {
        toast.success('Cleanup complete. No expired complaints found.');
      }
    } catch (e: any) {
      toast.error('Lifecycle cleanup failed: ' + e.message);
    } finally {
      setLifecycleRunning(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-[#1F2937]">Settings &amp; Administration</h1>
        <p className="text-[#6B7280] mt-1">Manage portal preferences, security credentials, and autonomous lifecycle policies.</p>
      </div>

      {/* Settings Tabs */}
      <Tabs value={currentTab} onValueChange={(val: string) => setSearchParams({ tab: val })} className="space-y-6">
        <div className="bg-[#F3F4F6] p-1.5 rounded-2xl border border-[#E5E7EB] shadow-xs">
          <TabsList className="flex flex-wrap items-center gap-2 bg-transparent h-auto p-0 w-full justify-start">
            <TabsTrigger
              value="profile"
              className="gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#2563EB] data-[state=active]:shadow-sm"
            >
              <User className="w-4 h-4" />
              <span>Profile</span>
            </TabsTrigger>
            <TabsTrigger
              value="security"
              className="gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#2563EB] data-[state=active]:shadow-sm"
            >
              <Lock className="w-4 h-4" />
              <span>Security</span>
            </TabsTrigger>
            <TabsTrigger
              value="notifications"
              className="gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#2563EB] data-[state=active]:shadow-sm"
            >
              <Bell className="w-4 h-4" />
              <span>Notifications</span>
            </TabsTrigger>
            <TabsTrigger
              value="system"
              className="gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#2563EB] data-[state=active]:shadow-sm"
            >
              <SettingsIcon className="w-4 h-4" />
              <span>System</span>
            </TabsTrigger>
            <TabsTrigger
              value="lifecycle"
              className="gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#DC2626] data-[state=active]:shadow-sm border border-transparent data-[state=active]:border-red-200"
            >
              <Trash2 className="w-4 h-4 text-[#EF4444]" />
              <span className="font-bold text-[#991B1B]">Lifecycle</span>
              <span className="bg-[#FEE2E2] text-[#DC2626] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                Auto
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="users"
              className="gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#2563EB] data-[state=active]:shadow-sm"
            >
              <UsersIcon className="w-4 h-4" />
              <span>Users</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Profile Tab */}
        <TabsContent value="profile">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB] space-y-6"
          >
            <div>
              <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Profile Information</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white text-2xl font-medium">
                    {user?.name.charAt(0)}
                  </div>
                  <div>
                    <Button variant="outline" size="sm">Change Photo</Button>
                    <p className="text-xs text-[#6B7280] mt-2">JPG or PNG. Max size 2MB.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" defaultValue={user?.name} className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" defaultValue={user?.email} disabled className="mt-1 bg-[#F9FAFB]" />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input id="phone" type="tel" placeholder="+1 234-567-8900" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="role">Role</Label>
                    <Input id="role" defaultValue={user?.role} disabled className="mt-1 bg-[#F9FAFB]" />
                  </div>
                </div>

                <Button onClick={handleSaveProfile} className="bg-[#2563EB] hover:bg-[#1E40AF]">
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB] space-y-6"
          >
            <div>
              <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Change Password</h3>
              <div className="space-y-4 max-w-md">
                <div>
                  <Label htmlFor="current-password">Current Password</Label>
                  <Input id="current-password" type="password" className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="new-password">New Password</Label>
                  <Input id="new-password" type="password" className="mt-1" />
                  <p className="text-xs text-[#6B7280] mt-1">Minimum 8 characters with uppercase, lowercase, and numbers</p>
                </div>
                <div>
                  <Label htmlFor="confirm-password">Confirm New Password</Label>
                  <Input id="confirm-password" type="password" className="mt-1" />
                </div>
                <Button onClick={handleChangePassword} className="bg-[#2563EB] hover:bg-[#1E40AF]">
                  Change Password
                </Button>
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] pt-6">
              <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Two-Factor Authentication</h3>
              <div className="flex items-center justify-between max-w-md">
                <div>
                  <p className="font-medium text-[#1F2937]">Enable 2FA</p>
                  <p className="text-sm text-[#6B7280]">Add an extra layer of security to your account</p>
                </div>
                <Switch />
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
          >
            <h3 className="text-lg font-semibold text-[#1F2937] mb-6">Notification Preferences</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="font-medium text-[#1F2937]">New Complaint Notifications</p>
                  <p className="text-sm text-[#6B7280]">Get notified when new complaints are submitted</p>
                </div>
                <Switch
                  checked={notifications.newComplaints}
                  onCheckedChange={(checked: boolean) => setNotifications({ ...notifications, newComplaints: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="font-medium text-[#1F2937]">Overdue Complaint Alerts</p>
                  <p className="text-sm text-[#6B7280]">Alerts for complaints exceeding resolution time</p>
                </div>
                <Switch
                  checked={notifications.overdueAlerts}
                  onCheckedChange={(checked: boolean) => setNotifications({ ...notifications, overdueAlerts: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="font-medium text-[#1F2937]">Fraudulent Complaint Alerts</p>
                  <p className="text-sm text-[#6B7280]">Get notified when fraud is detected</p>
                </div>
                <Switch
                  checked={notifications.fraudAlerts}
                  onCheckedChange={(checked: boolean) => setNotifications({ ...notifications, fraudAlerts: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="font-medium text-[#1F2937]">Daily Summary Email</p>
                  <p className="text-sm text-[#6B7280]">Receive a daily summary of all activities</p>
                </div>
                <Switch
                  checked={notifications.dailySummary}
                  onCheckedChange={(checked: boolean) => setNotifications({ ...notifications, dailySummary: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-[#1F2937]">Weekly Reports</p>
                  <p className="text-sm text-[#6B7280]">Get weekly performance reports</p>
                </div>
                <Switch
                  checked={notifications.weeklyReports}
                  onCheckedChange={(checked: boolean) => setNotifications({ ...notifications, weeklyReports: checked })}
                />
              </div>

              <Button onClick={handleSaveNotifications} className="bg-[#2563EB] hover:bg-[#1E40AF] mt-4">
                <Save className="w-4 h-4 mr-2" />
                Save Preferences
              </Button>
            </div>
          </motion.div>
        </TabsContent>

        {/* System Settings Tab */}
        <TabsContent value="system">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
          >
            <h3 className="text-lg font-semibold text-[#1F2937] mb-6">System Configuration</h3>
            
            <div className="space-y-6">
              <div>
                <h4 className="font-medium text-[#1F2937] mb-4">Default Resolution Times (in days)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="pothole-time">Pothole</Label>
                    <Input id="pothole-time" type="number" defaultValue="3" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="garbage-time">Garbage</Label>
                    <Input id="garbage-time" type="number" defaultValue="2" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="streetlight-time">Streetlight</Label>
                    <Input id="streetlight-time" type="number" defaultValue="4" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="water-time">Water Leakage</Label>
                    <Input id="water-time" type="number" defaultValue="5" className="mt-1" />
                  </div>
                  <div>
                    <Label htmlFor="other-time">Other</Label>
                    <Input id="other-time" type="number" defaultValue="7" className="mt-1" />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E5E7EB] pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-medium text-[#1F2937]">Auto-Assignment Rules</p>
                    <p className="text-sm text-[#6B7280]">Automatically assign complaints to departments based on category</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>

              <div className="border-t border-[#E5E7EB] pt-6">
                <h4 className="font-medium text-[#1F2937] mb-4">Fraud Detection Sensitivity</h4>
                <div className="flex gap-3">
                  {['Low', 'Medium', 'High'].map((level) => (
                    <Button
                      key={level}
                      variant={level === 'Medium' ? 'default' : 'outline'}
                      className={level === 'Medium' ? 'bg-[#2563EB] hover:bg-[#1E40AF]' : ''}
                    >
                      {level}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E5E7EB] pt-6">
                <div>
                  <Label htmlFor="escalation-buffer">Escalation Time Buffer (days)</Label>
                  <Input
                    id="escalation-buffer"
                    type="number"
                    defaultValue="2"
                    className="mt-1 max-w-xs"
                  />
                  <p className="text-sm text-[#6B7280] mt-1">Days before automatic escalation after expected resolution</p>
                </div>
              </div>

              <Button onClick={handleSaveSystemSettings} className="bg-[#2563EB] hover:bg-[#1E40AF]">
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </Button>
            </div>
          </motion.div>
        </TabsContent>

        {/* Lifecycle Management Tab */}
        <TabsContent value="lifecycle">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Header info banner */}
            <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-xs flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse" />
                  <h3 className="text-lg font-bold text-[#1F2937]">Automated Data Retention &amp; Privacy Lifecycle</h3>
                </div>
                <p className="text-sm text-[#6B7280] mt-1 max-w-2xl">
                  AreaVoice automatically enforces municipal data privacy rules and storage optimization. Resolved complaints and verified fraud records are permanently wiped per retention schedules.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> System Active
                </span>
              </div>
            </div>

            {/* Policy Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-xs border-t-4 border-t-[#F59E0B]">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#FEF3C7] rounded-xl flex items-center justify-center text-[#D97706]">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#1F2937]">Resolved Issues (48-Hour Purge)</h4>
                    <span className="text-xs text-[#9CA3AF]">Retention Schedule</span>
                  </div>
                </div>
                <p className="text-sm text-[#4B5563] leading-relaxed">
                  Complaints marked as <span className="font-semibold text-[#10B981]">Resolved</span> are automatically purged from both the database and cloud photo storage <span className="font-semibold text-[#1F2937]">2 days (48 hours)</span> after field completion. This ensures citizen privacy and keeps municipal maps uncluttered.
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-xs border-t-4 border-t-[#EF4444]">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#FEE2E2] rounded-xl flex items-center justify-center text-[#DC2626]">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#1F2937]">Fraud &amp; Spam (Instant Deletion)</h4>
                    <span className="text-xs text-[#9CA3AF]">Zero-Tolerance Rule</span>
                  </div>
                </div>
                <p className="text-sm text-[#4B5563] leading-relaxed">
                  Any complaint flagged as <span className="font-semibold text-[#DC2626]">Fraud</span> by Gemma 4 AI or manually by admins is <span className="font-semibold text-[#1F2937]">immediately deleted</span> alongside uploaded photos. Prevents database bloating and denies fraudulent activity footprint.
                </p>
              </div>
            </div>

            {/* Manual Maintenance Action Card */}
            <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-xs space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h4 className="text-base font-semibold text-[#1F2937]">On-Demand Maintenance Pass</h4>
                  <p className="text-sm text-[#6B7280] mt-0.5">
                    Trigger an immediate scan to identify and purge any overdue resolved cases or flagged entries.
                  </p>
                </div>
                <Button
                  onClick={handleRunCleanup}
                  disabled={lifecycleRunning}
                  className="bg-[#EF4444] hover:bg-[#DC2626] active:bg-[#B91C1C] text-white gap-2 shadow-xs"
                >
                  {lifecycleRunning ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Running Cleanup...</>
                  ) : (
                    <><RefreshCw className="w-4 h-4" /> Run Cleanup Now</>
                  )}
                </Button>
              </div>

              {/* Stats after cleanup */}
              {lifecycleStats && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-[#F9FAFB] rounded-xl p-5 border border-[#E5E7EB] space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-[#10B981]" />
                      <h5 className="font-semibold text-[#1F2937]">Last Cleanup Results</h5>
                    </div>
                    <span className="text-xs text-[#6B7280]">
                      {new Date(lifecycleStats.checkedAt).toLocaleTimeString()} · {new Date(lifecycleStats.checkedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { label: 'Total Deleted', value: lifecycleStats.deletedComplaints, color: '#EF4444' },
                      { label: 'Fraud Removed', value: lifecycleStats.fraudDeleted, color: '#8B5CF6' },
                      { label: 'Resolved Expired', value: lifecycleStats.resolvedExpired, color: '#F59E0B' },
                      { label: 'Photos Removed', value: lifecycleStats.deletedPhotos, color: '#2563EB' },
                    ].map(stat => (
                      <div key={stat.label} className="bg-white rounded-xl p-3.5 border border-[#E5E7EB] text-center shadow-2xs">
                        <div className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</div>
                        <div className="text-xs font-medium text-[#6B7280] mt-1">{stat.label}</div>
                      </div>
                    ))}
                  </div>
                  {lifecycleStats.errors.length > 0 && (
                    <div className="p-3 bg-[#FEE2E2] rounded-lg">
                      <div className="flex items-center gap-2 text-[#991B1B] text-xs font-medium mb-1">
                        <AlertTriangle className="w-4 h-4" /> Errors reported:
                      </div>
                      {lifecycleStats.errors.map((err, i) => (
                        <p key={i} className="text-xs text-[#B91C1C]">{err}</p>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {/* Architecture Architecture Sync Box */}
            <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-xs border-l-4 border-l-[#10B981]">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-5 h-5 text-[#059669]" />
                <h4 className="font-semibold text-[#1F2937]">PostgreSQL Lifecycle Architecture</h4>
              </div>
              <p className="text-sm text-[#4B5563] mb-4">
                Row-level security, cascade policies, and 48-hour scheduled resolution triggers operate autonomously at the database level:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-[#F9FAFB] rounded-xl p-4 border border-[#E5E7EB]">
                  <span className="font-semibold text-[#1F2937] text-sm block">Instant Fraud Removal</span>
                  <p className="text-xs text-[#6B7280] mt-1">Photos and metadata flagged as fraud are removed immediately from Supabase storage and tables.</p>
                </div>
                <div className="bg-[#F9FAFB] rounded-xl p-4 border border-[#E5E7EB]">
                  <span className="font-semibold text-[#1F2937] text-sm block">48h Resolution Purge</span>
                  <p className="text-xs text-[#6B7280] mt-1">Resolved civic issues auto-expire 2 days after field verification by workers.</p>
                </div>
                <div className="bg-[#F9FAFB] rounded-xl p-4 border border-[#E5E7EB]">
                  <span className="font-semibold text-[#1F2937] text-sm block">Database Row Cascade</span>
                  <p className="text-xs text-[#6B7280] mt-1">All linked worker tasks, upvotes, and notifications cascade-delete cleanly.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* User Management Tab */}
        <TabsContent value="users">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-[#1F2937]">Admin Users</h3>
              <Button className="bg-[#2563EB] hover:bg-[#1E40AF]">
                <UsersIcon className="w-4 h-4 mr-2" />
                Add Admin User
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Last Login</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  <tr className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-4 font-medium text-[#1F2937]">{user?.name}</td>
                    <td className="px-6 py-4 text-[#6B7280]">{user?.email}</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-[#DBEAFE] text-[#2563EB] rounded-full text-xs font-medium">
                        {user?.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[#6B7280]">2 hours ago</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-[#D1FAE5] text-[#10B981] rounded-full text-xs font-medium">
                        Active
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Button variant="outline" size="sm">Edit Role</Button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
