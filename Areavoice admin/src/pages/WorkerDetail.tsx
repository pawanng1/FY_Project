import { useParams, useNavigate, Link } from 'react-router';
import { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ArrowLeft, Phone, Mail, MapPin, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';

const statusColors: Record<string, string> = {
  pending: 'bg-[#FEF3C7] text-[#F59E0B]',
  verified: 'bg-[#DBEAFE] text-[#2563EB]',
  assigned: 'bg-[#CFFAFE] text-[#06B6D4]',
  in_progress: 'bg-[#FEF3C7] text-[#D97706]',
  resolved: 'bg-[#D1FAE5] text-[#10B981]',
  rejected: 'bg-[#FEE2E2] text-[#EF4444]',
};

const getStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    pending: 'Pending', verified: 'Verified', assigned: 'Assigned',
    in_progress: 'In Progress', resolved: 'Resolved', rejected: 'Rejected',
  };
  return labels[status] || status;
};

export const WorkerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [worker, setWorker] = useState<any>(null);
  const [department, setDepartment] = useState<any>(null);
  const [activeComplaints, setActiveComplaints] = useState<any[]>([]);
  const [resolvedComplaints, setResolvedComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    activeCount: 0,
    completedCount: 0,
    avgResolutionDays: 0,
    performanceScore: 100,
  });

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);

      // Fetch worker profile
      const { data: workerData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (workerData) {
        setWorker(workerData);

        // Fetch department if linked
        if (workerData.department_id) {
          const { data: deptData } = await supabase
            .from('departments')
            .select('*')
            .eq('id', workerData.department_id)
            .single();
          setDepartment(deptData);
        }

        // Fetch complaints assigned to this worker
        const { data: complaintData } = await supabase
          .from('complaints')
          .select('*')
          .eq('worker_id', id)
          .order('created_at', { ascending: false });

        const allComplaints = complaintData || [];

        const active = allComplaints.filter((c: any) => !['resolved', 'rejected'].includes((c.status || '').toLowerCase()));
        const resolved = allComplaints.filter((c: any) => (c.status || '').toLowerCase() === 'resolved');

        setActiveComplaints(active);
        setResolvedComplaints(resolved);

        // Compute avg resolution time
        let avgDays = 0;
        if (resolved.length > 0) {
          const totalMs = resolved.reduce((sum: number, c: any) => {
            if (!c.resolved_at) return sum;
            return sum + (new Date(c.resolved_at).getTime() - new Date(c.created_at).getTime());
          }, 0);
          const countWithDates = resolved.filter((c: any) => c.resolved_at).length;
          if (countWithDates > 0) {
            avgDays = Math.round(totalMs / countWithDates / (1000 * 60 * 60 * 24));
          }
        }

        // Performance score: higher if more resolved, lower if more pending
        const total = allComplaints.length;
        const perf = total > 0 ? Math.round((resolved.length / total) * 100) : 100;

        setStats({
          activeCount: active.length,
          completedCount: resolved.length,
          avgResolutionDays: avgDays,
          performanceScore: perf,
        });
      }

      setLoading(false);
    };

    if (id) fetchAll();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#6B7280]">Loading worker profile...</p>
        </div>
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#1F2937] mb-2">Worker Not Found</h2>
          <Button onClick={() => navigate('/workers')} className="bg-[#2563EB] hover:bg-[#1E40AF]">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Workers
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => navigate('/workers')} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </div>
      </div>

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl p-8 border border-[#E5E7EB]"
      >
        <div className="flex items-start gap-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white text-3xl font-medium">
            {(worker.name || 'W').charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold text-[#1F2937] mb-2">{worker.name}</h1>
                <Badge variant="outline" className="mb-3">
                  {department?.name || worker.department_name || 'No Department Assigned'}
                </Badge>
                <div className="space-y-2">
                  {worker.phone && (
                    <div className="flex items-center gap-2 text-[#6B7280]">
                      <Phone className="w-4 h-4" />
                      <span>{worker.phone}</span>
                    </div>
                  )}
                  {worker.email && (
                    <div className="flex items-center gap-2 text-[#6B7280]">
                      <Mail className="w-4 h-4" />
                      <span>{worker.email}</span>
                    </div>
                  )}
                  {worker.worker_id && (
                    <div className="flex items-center gap-2 text-[#6B7280]">
                      <span className="text-sm font-mono">Worker ID: {worker.worker_id}</span>
                    </div>
                  )}
                </div>
              </div>
              <Badge className="bg-[#10B981] text-white">Active</Badge>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-[#F59E0B]" />
            </div>
          </div>
          <p className="text-sm text-[#6B7280] mb-1">Active Complaints</p>
          <p className="text-3xl font-bold text-[#F59E0B]">{stats.activeCount}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#D1FAE5] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
            </div>
          </div>
          <p className="text-sm text-[#6B7280] mb-1">Total Completed</p>
          <p className="text-3xl font-bold text-[#10B981]">{stats.completedCount}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#DBEAFE] flex items-center justify-center">
              <Clock className="w-5 h-5 text-[#2563EB]" />
            </div>
          </div>
          <p className="text-sm text-[#6B7280] mb-1">Avg Resolution Time</p>
          <p className="text-3xl font-bold text-[#2563EB]">
            {stats.avgResolutionDays > 0 ? (
              <>{stats.avgResolutionDays} <span className="text-lg">days</span></>
            ) : 'N/A'}
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
        >
          <p className="text-sm text-[#6B7280] mb-1">Performance Score</p>
          <div className="flex items-center gap-3">
            <p className="text-3xl font-bold text-[#1F2937]">{stats.performanceScore}%</p>
            <div className="w-full max-w-[100px] bg-[#E5E7EB] rounded-full h-2">
              <div
                className="bg-[#10B981] h-2 rounded-full transition-all"
                style={{ width: `${stats.performanceScore}%` }}
              />
            </div>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">Based on resolved/total</p>
        </motion.div>
      </div>

      {/* Active Complaints Table */}
      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]">
        <div className="p-6 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#1F2937]">Active Complaints</h3>
          <Badge className="bg-[#F59E0B] text-white">{activeComplaints.length}</Badge>
        </div>
        {activeComplaints.length === 0 ? (
          <div className="p-8 text-center text-[#6B7280]">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-[#E5E7EB]" />
            <p>No active complaints assigned to this worker.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Complaint</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {activeComplaints.map((complaint) => (
                  <tr key={complaint.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        {complaint.photo_url ? (
                          <img src={complaint.photo_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#E5E7EB] flex items-center justify-center text-xs text-[#6B7280]">
                            —
                          </div>
                        )}
                        <span className="font-medium text-[#2563EB]">{complaint.complaint_number || complaint.id.slice(0, 8)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant="outline">
                        {(complaint.category || 'other').replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="w-4 h-4 text-[#6B7280]" />
                        <span className="text-[#1F2937] max-w-xs truncate">{complaint.address || 'Unknown'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant="outline" className={statusColors[complaint.status] || ''}>
                        {getStatusLabel(complaint.status)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/complaints/${complaint.id}`}>View Details</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Resolved Complaints History */}
      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]">
        <div className="p-6 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#1F2937]">Recent Resolved Complaints</h3>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
            <Badge className="bg-[#10B981] text-white">{resolvedComplaints.length}</Badge>
          </div>
        </div>
        {resolvedComplaints.length === 0 ? (
          <div className="p-8 text-center text-[#6B7280]">
            <p>No resolved complaints yet.</p>
          </div>
        ) : (
          <div className="p-6">
            <div className="space-y-3">
              {resolvedComplaints.slice(0, 10).map((complaint) => (
                <div
                  key={complaint.id}
                  className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg hover:bg-[#F3F4F6] transition-colors"
                >
                  <div className="flex items-center gap-4">
                    {complaint.photo_url ? (
                      <img src={complaint.photo_url} alt="" className="w-12 h-12 rounded-lg object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-[#E5E7EB] flex items-center justify-center text-xs text-[#6B7280]">
                        —
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-[#1F2937]">
                        {complaint.complaint_number || complaint.id.slice(0, 8)} — {(complaint.category || '').replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                      </p>
                      <p className="text-sm text-[#6B7280]">{complaint.address || 'Location not specified'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-[#10B981]">Resolved</p>
                      {complaint.resolved_at && (
                        <p className="text-xs text-[#6B7280]">
                          {new Date(complaint.resolved_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/complaints/${complaint.id}`}>View</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
