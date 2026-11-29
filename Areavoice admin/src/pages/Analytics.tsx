import { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Download, TrendingUp, TrendingDown } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';

const CATEGORY_COLORS: Record<string, string> = {
  pothole: '#2563EB',
  garbage: '#10B981',
  broken_streetlight: '#F59E0B',
  water_leakage: '#06B6D4',
  damaged_road: '#EF4444',
  illegal_dumping: '#8B5CF6',
  other: '#6B7280',
};

const CATEGORY_LABELS: Record<string, string> = {
  pothole: 'Pothole',
  garbage: 'Garbage',
  broken_streetlight: 'Streetlight',
  water_leakage: 'Water Leakage',
  damaged_road: 'Damaged Road',
  illegal_dumping: 'Illegal Dumping',
  other: 'Other',
};

type Period = 'Last 7 Days' | 'Last Month' | 'Last 3 Months' | 'All Time';

export const Analytics = () => {
  const [timePeriod, setTimePeriod] = useState<Period>('All Time');
  const [loading, setLoading] = useState(true);

  // Summary metrics
  const [totalComplaints, setTotalComplaints] = useState(0);
  const [avgResolutionDays, setAvgResolutionDays] = useState(0);
  const [resolutionRate, setResolutionRate] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);

  // Chart data
  const [trendData, setTrendData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);
  const [departmentData, setDepartmentData] = useState<any[]>([]);
  const [workerLeaderboard, setWorkerLeaderboard] = useState<any[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);

      const now = new Date();
      let query = supabase.from('complaints').select('*');

      if (timePeriod === 'Last 7 Days') {
        const fromDate = new Date(now);
        fromDate.setDate(fromDate.getDate() - 7);
        query = query.gte('created_at', fromDate.toISOString());
      } else if (timePeriod === 'Last Month') {
        const fromDate = new Date(now);
        fromDate.setMonth(fromDate.getMonth() - 1);
        query = query.gte('created_at', fromDate.toISOString());
      } else if (timePeriod === 'Last 3 Months') {
        const fromDate = new Date(now);
        fromDate.setMonth(fromDate.getMonth() - 3);
        query = query.gte('created_at', fromDate.toISOString());
      }

      const { data: complaints } = await query;
      const allComplaints = complaints || [];

      const isResolved = (s: string) => (s || '').toLowerCase() === 'resolved';
      const isRejected = (s: string) => (s || '').toLowerCase() === 'rejected';
      const normStatus = (s: string) => (s || '').toLowerCase().replace(/ /g, '_');

      // === Key Metrics ===
      setTotalComplaints(allComplaints.length);
      setRejectedCount(allComplaints.filter(c => isRejected(c.status)).length);

      const resolved = allComplaints.filter(c => isResolved(c.status));
      const rate = allComplaints.length > 0
        ? Math.round((resolved.length / allComplaints.length) * 100)
        : 0;
      setResolutionRate(rate);

      const resolvedWithDates = resolved.filter(c => c.resolved_at);
      if (resolvedWithDates.length > 0) {
        const totalMs = resolvedWithDates.reduce((sum: number, c: any) =>
          sum + (new Date(c.resolved_at).getTime() - new Date(c.created_at).getTime()), 0);
        setAvgResolutionDays(Math.max(1, Math.round(totalMs / resolvedWithDates.length / (1000 * 60 * 60 * 24))));
      } else {
        setAvgResolutionDays(0);
      }

      // === Trend Chart (grouped by day/week/month) ===
      const trendMap = new Map<string, { registered: number; resolved: number; pending: number }>();
      const numPoints = timePeriod === 'Last 7 Days' ? 7 : timePeriod === 'Last Month' ? 8 : 12;

      if (timePeriod === 'Last 7 Days') {
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          trendMap.set(d.toISOString().split('T')[0], { registered: 0, resolved: 0, pending: 0 });
        }
        for (const c of allComplaints) {
          const key = new Date(c.created_at).toISOString().split('T')[0];
          if (trendMap.has(key)) {
            const e = trendMap.get(key)!;
            e.registered++;
            if (isResolved(c.status)) e.resolved++;
            else if (['pending', 'verified'].includes(normStatus(c.status))) e.pending++;
          }
        }
        const result = Array.from(trendMap.entries()).map(([k, v]) => ({
          month: new Date(k).toLocaleDateString('en-US', { weekday: 'short' }),
          ...v
        }));
        setTrendData(result);
      } else {
        for (let i = numPoints - 1; i >= 0; i--) {
          const d = new Date(now);
          d.setMonth(d.getMonth() - i);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          trendMap.set(key, { registered: 0, resolved: 0, pending: 0 });
        }
        for (const c of allComplaints) {
          const d = new Date(c.created_at);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          if (trendMap.has(key)) {
            const e = trendMap.get(key)!;
            e.registered++;
            if (isResolved(c.status)) e.resolved++;
            else if (['pending', 'verified'].includes(normStatus(c.status))) e.pending++;
          }
        }
        const result = Array.from(trendMap.entries()).map(([k, v]) => ({
          month: new Date(k + '-01').toLocaleDateString('en-US', { month: 'short' }),
          ...v
        }));
        setTrendData(result);
      }

      // === Category Breakdown ===
      const catMap = new Map<string, number>();
      for (const c of allComplaints) {
        const cat = c.category || 'other';
        catMap.set(cat, (catMap.get(cat) || 0) + 1);
      }
      setCategoryData(
        Array.from(catMap.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([cat, value]) => ({
            name: CATEGORY_LABELS[cat] || cat,
            value,
            color: CATEGORY_COLORS[cat] || '#6B7280',
          }))
      );

      // === Status Distribution ===
      const statusMap = new Map<string, number>();
      for (const c of allComplaints) {
        const ns = normStatus(c.status);
        statusMap.set(ns, (statusMap.get(ns) || 0) + 1);
      }
      setStatusData([
        { name: 'Resolved', value: statusMap.get('resolved') || 0, color: '#10B981' },
        { name: 'In Progress', value: statusMap.get('in_progress') || 0, color: '#F59E0B' },
        { name: 'Assigned', value: statusMap.get('assigned') || 0, color: '#06B6D4' },
        { name: 'Pending', value: statusMap.get('pending') || 0, color: '#EF4444' },
        { name: 'Verified', value: statusMap.get('verified') || 0, color: '#2563EB' },
        { name: 'Rejected', value: statusMap.get('rejected') || 0, color: '#9CA3AF' },
      ].filter(s => s.value > 0));

      // === Department Performance ===
      const { data: depts } = await supabase.from('departments').select('*');
      if (depts) {
        const deptStats = depts.map((dept: any) => {
          const deptComplaints = allComplaints.filter(c => c.department_id === dept.id);
          const resCount = deptComplaints.filter(c => isResolved(c.status)).length;
          const total = deptComplaints.length;
          const deptRate = total > 0 ? Math.round((resCount / total) * 100) : 0;
          return { name: dept.name, total, resolved: resCount, rate: deptRate };
        });
        setDepartmentData(deptStats);
      }

      // === Worker Leaderboard ===
      const { data: workerProfiles } = await supabase
        .from('profiles')
        .select('id, name, department_id, worker_id')
        .eq('role', 'worker');

      if (workerProfiles) {
        const filteredWorkers = workerProfiles.filter((w: any) => w.worker_id !== 'WRK-002');
        const leaderboard = filteredWorkers.map((w: any) => {
          const wComplaints = allComplaints.filter(c => c.worker_id === w.id);
          const completed = wComplaints.filter(c => isResolved(c.status)).length;
          const active = wComplaints.filter(c => !isResolved(c.status) && !isRejected(c.status)).length;
          return {
            ...w,
            completedCount: completed,
            activeCount: active,
          };
        });

        const sorted = leaderboard
          .sort((a, b) => b.completedCount - a.completedCount)
          .slice(0, 5);
        setWorkerLeaderboard(sorted);
      }

      setLoading(false);
    };

    fetchAll();

    const channel = supabase
      .channel('analytics-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, () => {
        fetchAll();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [timePeriod]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1F2937]">Analytics</h1>
          <p className="text-[#6B7280] mt-1">Live insights and performance metrics from the database</p>
        </div>
        <div className="flex gap-3">
          <div className="flex gap-2">
            {(['All Time', 'Last 7 Days', 'Last Month', 'Last 3 Months'] as Period[]).map((period) => (
              <Button
                key={period}
                variant={timePeriod === period ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTimePeriod(period)}
                className={timePeriod === period ? 'bg-[#2563EB] hover:bg-[#1E40AF]' : ''}
              >
                {period}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-[#6B7280]">Loading analytics from database...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
            >
              <p className="text-sm text-[#6B7280] mb-2">Total Complaints Registered</p>
              <p className="text-3xl font-bold text-[#1F2937] mb-2">{totalComplaints}</p>
              <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                <span>In selected period</span>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
            >
              <p className="text-sm text-[#6B7280] mb-2">Avg Resolution Time</p>
              <p className="text-3xl font-bold text-[#1F2937] mb-2">
                {avgResolutionDays > 0 ? (
                  <>{avgResolutionDays} <span className="text-lg">days</span></>
                ) : 'N/A'}
              </p>
              <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                <span>For resolved complaints</span>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
            >
              <p className="text-sm text-[#6B7280] mb-2">Resolution Rate</p>
              <p className="text-3xl font-bold text-[#1F2937] mb-2">{resolutionRate}%</p>
              <div className="flex items-center gap-1 text-sm">
                {resolutionRate >= 70 ? (
                  <>
                    <TrendingUp className="w-4 h-4 text-[#10B981]" />
                    <span className="text-[#10B981] font-medium">Good performance</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-4 h-4 text-[#EF4444]" />
                    <span className="text-[#EF4444] font-medium">Needs improvement</span>
                  </>
                )}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
            >
              <p className="text-sm text-[#6B7280] mb-2">Rejected / Fraudulent</p>
              <p className="text-3xl font-bold text-[#1F2937] mb-2">{rejectedCount}</p>
              <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                <span>{totalComplaints > 0 ? Math.round((rejectedCount / totalComplaints) * 100) : 0}% of total</span>
              </div>
            </motion.div>
          </div>

          {/* Multi-line Trends Chart */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
          >
            <h3 className="text-lg font-semibold text-[#1F2937] mb-6">Complaint Trends Overview</h3>
            {trendData.length === 0 ? (
              <div className="h-[350px] flex items-center justify-center text-[#6B7280]">
                No data for selected period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="month" stroke="#6B7280" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                  <Legend />
                  <Line type="monotone" dataKey="registered" stroke="#2563EB" strokeWidth={2} dot={{ fill: '#2563EB', r: 4 }} name="Registered" />
                  <Line type="monotone" dataKey="resolved" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981', r: 4 }} name="Resolved" />
                  <Line type="monotone" dataKey="pending" stroke="#F59E0B" strokeWidth={2} dot={{ fill: '#F59E0B', r: 4 }} name="Pending" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </motion.div>

          {/* Category & Status Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
              className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
            >
              <h3 className="text-lg font-semibold text-[#1F2937] mb-6">Complaints by Category</h3>
              {categoryData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-[#6B7280]">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="name" stroke="#6B7280" style={{ fontSize: '11px' }} />
                    <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px' }} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} name="Complaints">
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
            >
              <h3 className="text-lg font-semibold text-[#1F2937] mb-6">Resolution Status Distribution</h3>
              {statusData.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-[#6B7280]">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </motion.div>
          </div>

          {/* Department Performance Table */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]"
          >
            <div className="p-6 border-b border-[#E5E7EB]">
              <h3 className="text-lg font-semibold text-[#1F2937]">Department Performance</h3>
            </div>
            {departmentData.length === 0 ? (
              <div className="p-8 text-center text-[#6B7280]">No departments found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Department</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Total Assigned</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Resolved</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Resolution Rate</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Performance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {departmentData.map((dept) => (
                      <tr key={dept.name} className="hover:bg-[#F9FAFB] transition-colors">
                        <td className="px-6 py-4 font-medium text-[#1F2937]">{dept.name}</td>
                        <td className="px-6 py-4 text-[#1F2937]">{dept.total}</td>
                        <td className="px-6 py-4 text-[#10B981] font-semibold">{dept.resolved}</td>
                        <td className="px-6 py-4 text-[#1F2937]">{dept.rate}%</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-full max-w-[120px] bg-[#E5E7EB] rounded-full h-2">
                              <div
                                className="bg-[#10B981] h-2 rounded-full transition-all"
                                style={{ width: `${dept.rate}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium text-[#1F2937]">{dept.rate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>

          {/* Worker Leaderboard */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
            className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]"
          >
            <div className="p-6 border-b border-[#E5E7EB]">
              <h3 className="text-lg font-semibold text-[#1F2937]">Top Performing Workers</h3>
            </div>
            <div className="p-6">
              {workerLeaderboard.length === 0 ? (
                <div className="text-center text-[#6B7280] py-6">No worker data available</div>
              ) : (
                <div className="space-y-4">
                  {workerLeaderboard.map((worker, index) => (
                    <div
                      key={worker.id}
                      className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg hover:bg-[#F3F4F6] transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white font-medium">
                            {(worker.name || 'W').charAt(0)}
                          </div>
                          {index < 3 && (
                            <Badge
                              className={`absolute -top-1 -right-1 w-6 h-6 p-0 flex items-center justify-center text-xs ${
                                index === 0 ? 'bg-[#F59E0B]' : index === 1 ? 'bg-[#9CA3AF]' : 'bg-[#D97706]'
                              }`}
                            >
                              {index + 1}
                            </Badge>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-[#1F2937]">{worker.name}</p>
                          <p className="text-sm text-[#6B7280]">
                            {worker.activeCount} active task{worker.activeCount !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm text-[#6B7280]">Completed</p>
                          <p className="text-lg font-bold text-[#10B981]">{worker.completedCount}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
};
