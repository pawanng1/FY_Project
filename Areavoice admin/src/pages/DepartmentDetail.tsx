import { useParams, useNavigate, Link } from 'react-router';
import { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ArrowLeft, Users, AlertCircle, Clock, Phone, Mail, CheckCircle2 } from 'lucide-react';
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

export const DepartmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [department, setDepartment] = useState<any>(null);
  const [workers, setWorkers] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ workerCount: 0, activeComplaints: 0, avgResolutionDays: 0 });

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);

      // Fetch department
      const { data: dept } = await supabase
        .from('departments')
        .select('*')
        .eq('id', id)
        .single();

      if (dept) {
        setDepartment(dept);

        // Fetch workers for this department
        const { data: workerData } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'worker')
          .eq('department_id', id);

        // Also try fetching all workers if department_id isn't linked
        let resolvedWorkers = workerData || [];
        if (resolvedWorkers.length === 0) {
          // Fallback: show workers by department_name match
          const { data: allWorkers } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'worker');
          resolvedWorkers = (allWorkers || []).filter(
            (w: any) => w.department_name === dept.name || w.department_id === id
          );
        }
        setWorkers(resolvedWorkers.filter((w: any) => w.worker_id !== 'WRK-002'));

        // Fetch complaints assigned to this department
        const { data: complaintData } = await supabase
          .from('complaints')
          .select('*')
          .eq('department_id', id)
          .order('created_at', { ascending: false });

        const allComplaints = complaintData || [];
        setComplaints(allComplaints);

        // Compute stats with case-insensitivity
        const activeComplaints = allComplaints.filter(
          (c: any) => !['resolved', 'rejected'].includes((c.status || '').toLowerCase())
        ).length;

        // Avg resolution time in days (for resolved complaints)
        const resolvedComplaints = allComplaints.filter(
          (c: any) => (c.status || '').toLowerCase() === 'resolved' && c.resolved_at
        );
        let avgDays = 0;
        if (resolvedComplaints.length > 0) {
          const totalMs = resolvedComplaints.reduce((sum: number, c: any) => {
            return sum + (new Date(c.resolved_at).getTime() - new Date(c.created_at).getTime());
          }, 0);
          avgDays = Math.max(1, Math.round(totalMs / resolvedComplaints.length / (1000 * 60 * 60 * 24)));
        }

        setStats({
          workerCount: resolvedWorkers.length,
          activeComplaints,
          avgResolutionDays: avgDays,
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
          <p className="text-[#6B7280]">Loading department...</p>
        </div>
      </div>
    );
  }

  if (!department) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#1F2937] mb-2">Department Not Found</h2>
          <Button onClick={() => navigate('/departments')} className="bg-[#2563EB] hover:bg-[#1E40AF]">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Departments
          </Button>
        </div>
      </div>
    );
  }

  const activeComplaints = complaints.filter(c => !['resolved', 'rejected'].includes(c.status));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => navigate('/departments')} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-[#1F2937]">{department.name}</h1>
            <p className="text-[#6B7280] mt-1">{department.description || 'Civic department'}</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#DBEAFE] flex items-center justify-center">
              <Users className="w-5 h-5 text-[#2563EB]" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Total Workers</p>
              <p className="text-2xl font-bold text-[#1F2937]">{stats.workerCount}</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-[#F59E0B]" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Active Complaints</p>
              <p className="text-2xl font-bold text-[#1F2937]">{stats.activeComplaints}</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-6 border border-[#E5E7EB]"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#D1FAE5] flex items-center justify-center">
              <Clock className="w-5 h-5 text-[#10B981]" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Avg Resolution Time</p>
              <p className="text-2xl font-bold text-[#1F2937]">
                {stats.avgResolutionDays > 0 ? `${stats.avgResolutionDays} days` : 'N/A'}
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Categories */}
      {department.categories && department.categories.length > 0 && (
        <div className="bg-white rounded-xl p-6 border border-[#E5E7EB]">
          <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Handled Categories</h3>
          <div className="flex flex-wrap gap-2">
            {department.categories.map((category: string) => (
              <Badge key={category} variant="outline" className="text-sm px-4 py-2">
                {category}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Workers Table */}
      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]">
        <div className="p-6 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#1F2937]">Assigned Workers</h3>
          <Badge className="bg-[#2563EB] text-white">{workers.length}</Badge>
        </div>
        {workers.length === 0 ? (
          <div className="p-8 text-center text-[#6B7280]">
            <Users className="w-10 h-10 mx-auto mb-3 text-[#E5E7EB]" />
            <p className="font-medium">No workers assigned to this department yet.</p>
            <p className="text-sm mt-1">Assign workers from the Workers section.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Worker</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Worker ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {workers.map((worker) => (
                  <tr key={worker.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white font-medium">
                          {(worker.name || 'W').charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-[#1F2937]">{worker.name}</p>
                          <Badge className="text-xs" variant="outline">Active</Badge>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-sm">
                        {worker.phone && (
                          <div className="flex items-center gap-2 text-[#6B7280]">
                            <Phone className="w-3 h-3" />
                            {worker.phone}
                          </div>
                        )}
                        {worker.email && (
                          <div className="flex items-center gap-2 text-[#6B7280]">
                            <Mail className="w-3 h-3" />
                            {worker.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-mono text-[#6B7280]">
                        {worker.worker_id || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/workers/${worker.id}`}>View Profile</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Active Complaints */}
      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]">
        <div className="p-6 border-b border-[#E5E7EB] flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#1F2937]">Complaints Assigned to This Department</h3>
          <Badge className="bg-[#F59E0B] text-white">{activeComplaints.length} Active</Badge>
        </div>
        <div className="p-6">
          {complaints.length === 0 ? (
            <div className="text-center text-[#6B7280] py-6">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-[#E5E7EB]" />
              <p>No complaints assigned to this department yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {complaints.map((complaint) => (
                <div
                  key={complaint.id}
                  className="flex items-center justify-between p-4 bg-[#F9FAFB] rounded-lg hover:bg-[#F3F4F6] transition-colors"
                >
                  <div className="flex items-center gap-4">
                    {complaint.photo_url ? (
                      <img
                        src={complaint.photo_url}
                        alt={complaint.category}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-[#E5E7EB] flex items-center justify-center text-[#6B7280] text-xs">
                        No Photo
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-[#1F2937]">{complaint.complaint_number || complaint.id.slice(0, 8)}</p>
                      <p className="text-sm text-[#6B7280]">{complaint.address || complaint.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className={statusColors[complaint.status] || ''}>
                      {getStatusLabel(complaint.status)}
                    </Badge>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/complaints/${complaint.id}`}>View</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
