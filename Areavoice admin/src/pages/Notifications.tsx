import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Bell,
  AlertCircle,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  X,
  Eye,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../utils/supabase';

const getRelativeTime = (dateStr: string): string => {
  if (!dateStr) return 'Recently';
  const now = new Date();
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 'Recently';
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return date.toLocaleDateString();
};

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'assignment':
      return { icon: Bell, color: '#2563EB', bg: '#DBEAFE' };
    case 'escalation':
      return { icon: AlertCircle, color: '#EF4444', bg: '#FEE2E2' };
    case 'fraud':
      return { icon: AlertTriangle, color: '#F59E0B', bg: '#FEF3C7' };
    case 'resolved':
    case 'status_update':
      return { icon: CheckCircle, color: '#10B981', bg: '#D1FAE5' };
    default:
      return { icon: RefreshCw, color: '#06B6D4', bg: '#CFFAFE' };
  }
};

export const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    // Fetch all notifications (admin sees all system notifications)
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (!error && data) {
      setNotifications(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchNotifications();

    // Real-time subscription for new notifications
    const channel = supabase
      .channel('admin-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
        fetchNotifications();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleMarkAsRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    if (!error) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
    if (unreadIds.length === 0) return;

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('id', unreadIds);
    if (!error) {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id);
    if (!error) {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unread') return !n.is_read;
    return false;
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1F2937]">Notifications</h1>
          <p className="text-[#6B7280] mt-1">
            {loading ? 'Loading...' : unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`
              : 'All caught up!'}
          </p>
        </div>
        <div className="flex gap-3">
          {unreadCount > 0 && (
            <Button variant="outline" onClick={handleMarkAllAsRead}>
              <Eye className="w-4 h-4 mr-2" />
              Mark All as Read
            </Button>
          )}
          <Button variant="outline" onClick={fetchNotifications} size="sm">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">
            All
            <Badge variant="outline" className="ml-2">{notifications.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            {unreadCount > 0 && (
              <Badge className="ml-2 bg-[#EF4444] text-white">{unreadCount}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            {loading ? (
              <div className="p-12 text-center">
                <Loader2 className="w-8 h-8 text-[#2563EB] mx-auto mb-4 animate-spin" />
                <p className="text-[#6B7280]">Loading notifications from database...</p>
              </div>
            ) : (
              <AnimatePresence>
                {filteredNotifications.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="p-12 text-center"
                  >
                    <Bell className="w-12 h-12 text-[#E5E7EB] mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-[#1F2937] mb-2">No Notifications</h3>
                    <p className="text-[#6B7280]">
                      {activeTab === 'unread'
                        ? 'All notifications have been read'
                        : 'No notifications yet. Notifications appear here when complaints are assigned to workers.'}
                    </p>
                  </motion.div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB]">
                    {filteredNotifications.map((notification, index) => {
                      const { icon: Icon, color, bg } = getNotificationIcon(notification.type);
                      const isRead = notification.is_read;

                      return (
                        <motion.div
                          key={notification.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          transition={{ delay: index * 0.03 }}
                          className={`p-6 hover:bg-[#F9FAFB] transition-colors relative group ${
                            !isRead ? 'bg-[#F9FAFB]' : ''
                          }`}
                        >
                          <div className="flex items-start gap-4">
                            {/* Icon */}
                            <div
                              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                              style={{ backgroundColor: bg }}
                            >
                              <Icon className="w-5 h-5" style={{ color }} />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-semibold text-[#1F2937]">
                                      {notification.title}
                                    </h4>
                                    {!isRead && (
                                      <div className="w-2 h-2 bg-[#2563EB] rounded-full flex-shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-sm text-[#6B7280] mb-2">
                                    {notification.body || notification.message}
                                  </p>
                                  <div className="flex items-center gap-4">
                                    <span className="text-xs text-[#6B7280]">
                                      {getRelativeTime(notification.created_at)}
                                    </span>
                                    {notification.complaint_id && (
                                      <button
                                        onClick={() => navigate(`/complaints/${notification.complaint_id}`)}
                                        className="text-xs text-[#2563EB] hover:text-[#1E40AF] font-medium"
                                      >
                                        View Complaint →
                                      </button>
                                    )}
                                    <Badge variant="outline" className="text-xs capitalize">
                                      {notification.type?.replace('_', ' ') || 'Notification'}
                                    </Badge>
                                  </div>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  {!isRead && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleMarkAsRead(notification.id)}
                                      className="h-8 w-8 p-0"
                                      title="Mark as read"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(notification.id)}
                                    className="h-8 w-8 p-0 text-[#EF4444] hover:text-[#EF4444] hover:bg-[#FEE2E2]"
                                    title="Delete notification"
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </AnimatePresence>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
