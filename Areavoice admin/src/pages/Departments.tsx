import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { 
  Plus, 
  Users, 
  AlertCircle, 
  Clock, 
  Edit,
  Construction,
  Trash2,
  Droplet,
  Zap,
  Building
} from 'lucide-react';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';

const iconMap: Record<string, any> = {
  construction: Construction,
  trash: Trash2,
  droplet: Droplet,
  zap: Zap,
  building: Building,
};

export const Departments = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDepartments = async () => {
    setLoading(true);
    // 1. Fetch departments
    const { data: deptList } = await supabase.from('departments').select('*');
    if (!deptList) {
      setLoading(false);
      return;
    }

    // 2. Fetch workers
    const { data: workers } = await supabase
      .from('profiles')
      .select('id, department_id, name')
      .eq('role', 'worker');

    // 3. Fetch complaints
    const { data: complaints } = await supabase
      .from('complaints')
      .select('id, department_id, status, created_at, resolved_at');

    const allWorkers = workers || [];
    const allComplaints = complaints || [];

    // Aggregate metrics per department
    const enriched = deptList.map((dept: any) => {
      // Matching workers
      const deptWorkers = allWorkers.filter((w: any) => w.department_id === dept.id);
      
      // Matching complaints
      const deptComplaints = allComplaints.filter((c: any) => c.department_id === dept.id);
      
      // Active (not resolved, not rejected)
      const active = deptComplaints.filter((c: any) => {
        const s = (c.status || '').toLowerCase();
        return !['resolved', 'rejected'].includes(s);
      }).length;

      // Avg resolution time
      const resolved = deptComplaints.filter((c: any) => {
        const s = (c.status || '').toLowerCase();
        return s === 'resolved' && c.resolved_at;
      });

      let avgDays = 0;
      if (resolved.length > 0) {
        const totalMs = resolved.reduce((sum: number, c: any) => {
          return sum + (new Date(c.resolved_at).getTime() - new Date(c.created_at).getTime());
        }, 0);
        avgDays = Math.max(1, Math.round(totalMs / resolved.length / (1000 * 60 * 60 * 24)));
      }

      return {
        ...dept,
        worker_count: deptWorkers.length,
        active_complaints: active,
        avg_resolution_time: avgDays,
      };
    });

    setDepartments(enriched);
    setLoading(false);
  };

  useEffect(() => {
    fetchDepartments();

    // Live subscription to keep counts updated on changes
    const channel = supabase
      .channel('departments-complaints-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, () => {
        fetchDepartments();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredDepartments = departments.filter(dept =>
    dept.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1F2937]">Departments</h1>
          <p className="text-[#6B7280] mt-1">Manage civic departments, real-time workload, and assigned workers</p>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-md">
        <Input
          placeholder="Search departments..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Departments Grid */}
      {loading && departments.length === 0 ? (
        <div className="text-center py-12 text-[#6B7280]">
          <div className="w-8 h-8 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          Loading departments &amp; live workload...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDepartments.map((dept, index) => {
            const IconComponent = iconMap[dept.icon as keyof typeof iconMap] || Construction;
            const categories = dept.categories || [];
            
            return (
              <motion.div
                key={dept.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -4, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
                className="bg-white rounded-xl p-6 border border-[#E5E7EB] hover:border-[#2563EB]/20 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center">
                      <IconComponent className="w-7 h-7 text-white" />
                    </div>
                  </div>

                  <h3 className="text-xl font-semibold text-[#1F2937] mb-2">{dept.name}</h3>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    {categories.map((category: string) => (
                      <Badge key={category} variant="outline" className="text-xs">
                        {category}
                      </Badge>
                    ))}
                  </div>

                  <p className="text-sm text-[#6B7280] mb-4 line-clamp-2">
                    {dept.description || 'Department handling civic issues'}
                  </p>
                </div>

                <div>
                  <div className="space-y-3 mb-4 pt-3 border-t border-[#F3F4F6]">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <Users className="w-4 h-4 text-[#2563EB]" />
                        <span>Total Workers</span>
                      </div>
                      <span className="font-semibold text-[#1F2937]">{dept.worker_count}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <AlertCircle className="w-4 h-4 text-[#F59E0B]" />
                        <span>Active Complaints</span>
                      </div>
                      <span className="font-semibold text-[#F59E0B]">{dept.active_complaints}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 text-[#6B7280]">
                        <Clock className="w-4 h-4 text-[#10B981]" />
                        <span>Avg Resolution</span>
                      </div>
                      <span className="font-semibold text-[#1F2937]">
                        {dept.avg_resolution_time > 0 ? `${dept.avg_resolution_time} days` : 'Under 24h'}
                      </span>
                    </div>
                  </div>

                  <Button asChild variant="outline" className="w-full">
                    <Link to={`/departments/${dept.id}`}>View Details &amp; Workers</Link>
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
