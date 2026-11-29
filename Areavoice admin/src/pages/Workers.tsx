import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { 
  Plus, 
  Search,
  Phone,
  Mail,
  MoreVertical
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Switch } from '../components/ui/switch';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';

export const Workers = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [workers, setWorkers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  useEffect(() => {
    const fetchWorkers = async () => {
      // 1. Fetch workers
      const { data: workerList } = await supabase
        .from('profiles')
        .select('*, departments(name)')
        .eq('role', 'worker');

      if (!workerList) return;
      const filteredWorkerList = workerList.filter((w: any) => w.worker_id !== 'WRK-002');

      // 2. Fetch all complaints
      const { data: allComplaints } = await supabase
        .from('complaints')
        .select('id, worker_id, status, created_at, resolved_at');

      const complaints = allComplaints || [];

      // 3. Enrich workers with real data
      const enriched = filteredWorkerList.map((w: any) => {
        const assigned = complaints.filter((c: any) => c.worker_id === w.id);
        const active = assigned.filter((c: any) => {
          const s = (c.status || '').toLowerCase();
          return !['resolved', 'rejected'].includes(s);
        }).length;
        const completed = assigned.filter((c: any) => (c.status || '').toLowerCase() === 'resolved');

        let avgDays = 0;
        if (completed.length > 0) {
          const totalMs = completed.reduce((sum: number, c: any) => {
            if (!c.resolved_at) return sum;
            return sum + (new Date(c.resolved_at).getTime() - new Date(c.created_at).getTime());
          }, 0);
          const withDates = completed.filter((c: any) => c.resolved_at).length;
          if (withDates > 0) {
            avgDays = Math.max(1, Math.round(totalMs / withDates / (1000 * 60 * 60 * 24)));
          }
        }

        const total = assigned.length;
        const perf = total > 0 ? Math.round((completed.length / total) * 100) : (w.performance_score || 95);

        return {
          ...w,
          active_complaints: active,
          completed_complaints: completed.length,
          avg_resolution_time: avgDays,
          performance_score: perf,
        };
      });

      setWorkers(enriched);
    };

    const fetchDepartments = async () => {
      const { data } = await supabase.from('departments').select('*');
      if (data) setDepartments(data);
    };

    fetchWorkers();
    fetchDepartments();

    // Live sync
    const channel = supabase
      .channel('workers-complaints-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, () => {
        fetchWorkers();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredWorkers = workers.filter(worker => {
    const deptName = worker.departments?.name || '';
    const matchesSearch = !searchQuery || 
      worker.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      worker.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDepartment = departmentFilter === 'all' || deptName === departmentFilter;
    
    return matchesSearch && matchesDepartment;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1F2937]">Workers</h1>
          <p className="text-[#6B7280] mt-1">Manage field workers and track their performance</p>
        </div>
        <Button className="bg-[#2563EB] hover:bg-[#1E40AF] gap-2">
          <Plus className="w-4 h-4" />
          Add Worker
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 border border-[#E5E7EB]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              <SelectItem value="Public Works">Public Works</SelectItem>
              <SelectItem value="Sanitation Department">Sanitation Department</SelectItem>
              <SelectItem value="Water Department">Water Department</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Workers Table */}
      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Worker
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Active
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Completed
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Avg Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Performance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-[#E5E7EB]">
              {filteredWorkers.map((worker, index) => (
                <motion.tr
                  key={worker.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-[#F9FAFB] transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white font-medium">
                        {worker.name.charAt(0)}
                      </div>
                      <div>
                        <Link 
                          to={`/workers/${worker.id}`}
                          className="font-medium text-[#1F2937] hover:text-[#2563EB]"
                        >
                          {worker.name}
                        </Link>
                        <p className="text-xs text-[#6B7280]">ID: {worker.worker_id || worker.id.slice(0, 8)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <Phone className="w-3 h-3" />
                        {worker.phone}
                      </div>
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <Mail className="w-3 h-3" />
                        {worker.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant="outline">{worker.departments?.name || 'General'}</Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-semibold text-[#F59E0B]">{worker.active_complaints || 0}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-semibold text-[#10B981]">{worker.completed_complaints || 0}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-[#1F2937]">{worker.avg_resolution_time || 0} days</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-full max-w-[80px] bg-[#E5E7EB] rounded-full h-2">
                        <div
                          className="bg-[#10B981] h-2 rounded-full transition-all"
                          style={{ width: `${worker.performance_score || 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-[#1F2937]">{worker.performance_score || 100}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Switch checked={worker.status === 'Active'} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link to={`/workers/${worker.id}`}>View Details</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem>Edit Info</DropdownMenuItem>
                        <DropdownMenuItem>View Assigned Complaints</DropdownMenuItem>
                        <DropdownMenuItem className="text-[#EF4444]">
                          Deactivate
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-between">
          <div className="text-sm text-[#6B7280]">
            Showing 1-{filteredWorkers.length} of {filteredWorkers.length} workers
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
