import { useState, useEffect } from 'react';
import { Inbox, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';
import { StatsCard } from '../components/dashboard/StatsCard';
import { ComplaintsTrendChart } from '../components/dashboard/ComplaintsTrendChart';
import { CategoryDistributionChart } from '../components/dashboard/CategoryDistributionChart';
import { RecentComplaintsTable } from '../components/dashboard/RecentComplaintsTable';
import { supabase } from '../utils/supabase';

export const Dashboard = () => {
  const [stats, setStats] = useState({
    totalComplaints: 0,
    pendingComplaints: 0,
    inProgress: 0,
    resolvedToday: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { count: total } = await supabase
          .from('complaints')
          .select('*', { count: 'exact', head: true });

        const { count: pending } = await supabase
          .from('complaints')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'Pending');

        const { count: inProgress } = await supabase
          .from('complaints')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'In Progress');

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const { count: resolvedToday } = await supabase
          .from('complaints')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'Resolved')
          .gte('resolved_at', today.toISOString());

        setStats({
          totalComplaints: total || 0,
          pendingComplaints: pending || 0,
          inProgress: inProgress || 0,
          resolvedToday: resolvedToday || 0,
        });
      } catch (e) {
        console.error('Error fetching stats:', e);
      }
    };

    fetchStats();

    const channel = supabase
      .channel('public:complaints')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, () => {
          fetchStats();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-[#1F2937]">Dashboard</h1>
        <p className="text-[#6B7280] mt-1">Welcome back! Here's an overview of civic complaints.</p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          icon={Inbox}
          label="Total Complaints"
          value={stats.totalComplaints}
          subtitle="All time"
          trend={0}
          iconColor="#2563EB"
          iconBgColor="#DBEAFE"
          delay={0}
        />
        <StatsCard
          icon={Clock}
          label="Pending Complaints"
          value={stats.pendingComplaints}
          subtitle="Awaiting action"
          trend={0}
          iconColor="#F59E0B"
          iconBgColor="#FEF3C7"
          delay={0.1}
        />
        <StatsCard
          icon={RefreshCw}
          label="In Progress"
          value={stats.inProgress}
          subtitle="Being resolved"
          trend={0}
          iconColor="#D97706"
          iconBgColor="#FEF3C7"
          delay={0.2}
        />
        <StatsCard
          icon={CheckCircle2}
          label="Resolved Today"
          value={stats.resolvedToday}
          subtitle="Completed today"
          trend={0}
          iconColor="#10B981"
          iconBgColor="#D1FAE5"
          delay={0.3}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ComplaintsTrendChart />
        </div>
        <div className="lg:col-span-1">
          <CategoryDistributionChart />
        </div>
      </div>

      {/* Recent Complaints Table */}
      <RecentComplaintsTable />
    </div>
  );
};
