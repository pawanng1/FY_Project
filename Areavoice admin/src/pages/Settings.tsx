import { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';
import { User, Lock, Bell, Settings as SettingsIcon, Users as UsersIcon, Save } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner@2.0.3';

export const Settings = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState({
    newComplaints: true,
    overdueAlerts: true,
    fraudAlerts: true,
    dailySummary: false,
    weeklyReports: true,
  });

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

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-[#1F2937]">Settings</h1>
        <p className="text-[#6B7280] mt-1">Manage your account and system preferences</p>
      </div>

      {/* Settings Tabs */}
      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
          <TabsTrigger value="profile" className="gap-2">
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">Profile</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Lock className="w-4 h-4" />
            <span className="hidden sm:inline">Security</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="w-4 h-4" />
            <span className="hidden sm:inline">Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-2">
            <SettingsIcon className="w-4 h-4" />
            <span className="hidden sm:inline">System</span>
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-2">
            <UsersIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Users</span>
          </TabsTrigger>
        </TabsList>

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
                  onCheckedChange={(checked) => setNotifications({ ...notifications, newComplaints: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="font-medium text-[#1F2937]">Overdue Complaint Alerts</p>
                  <p className="text-sm text-[#6B7280]">Alerts for complaints exceeding resolution time</p>
                </div>
                <Switch
                  checked={notifications.overdueAlerts}
                  onCheckedChange={(checked) => setNotifications({ ...notifications, overdueAlerts: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="font-medium text-[#1F2937]">Fraudulent Complaint Alerts</p>
                  <p className="text-sm text-[#6B7280]">Get notified when fraud is detected</p>
                </div>
                <Switch
                  checked={notifications.fraudAlerts}
                  onCheckedChange={(checked) => setNotifications({ ...notifications, fraudAlerts: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3 border-b border-[#E5E7EB]">
                <div>
                  <p className="font-medium text-[#1F2937]">Daily Summary Email</p>
                  <p className="text-sm text-[#6B7280]">Receive a daily summary of all activities</p>
                </div>
                <Switch
                  checked={notifications.dailySummary}
                  onCheckedChange={(checked) => setNotifications({ ...notifications, dailySummary: checked })}
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-[#1F2937]">Weekly Reports</p>
                  <p className="text-sm text-[#6B7280]">Get weekly performance reports</p>
                </div>
                <Switch
                  checked={notifications.weeklyReports}
                  onCheckedChange={(checked) => setNotifications({ ...notifications, weeklyReports: checked })}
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
