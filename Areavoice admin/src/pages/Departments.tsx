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
  Droplet
} from 'lucide-react';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';

const iconMap = {
  construction: Construction,
  trash: Trash2,
  droplet: Droplet,
};

export const Departments = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departments, setDepartments] = useState<any[]>([]);

  useEffect(() => {
    const fetchDepartments = async () => {
      const { data, error } = await supabase
        .from('departments')
        .select('*');
      if (!error && data) {
        setDepartments(data);
      }
    };
    fetchDepartments();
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
          <p className="text-[#6B7280] mt-1">Manage civic departments and their workers</p>
        </div>
        <Button className="bg-[#2563EB] hover:bg-[#1E40AF] gap-2">
          <Plus className="w-4 h-4" />
          Add Department
        </Button>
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
              className="bg-white rounded-xl p-6 border border-[#E5E7EB] hover:border-[#2563EB]/20 transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center">
                  <IconComponent className="w-7 h-7 text-white" />
                </div>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Edit className="w-4 h-4 text-[#6B7280]" />
                </Button>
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

              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-[#6B7280]">
                    <Users className="w-4 h-4" />
                    <span>Total Workers</span>
                  </div>
                  <span className="font-semibold text-[#1F2937]">{dept.worker_count || 0}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-[#6B7280]">
                    <AlertCircle className="w-4 h-4" />
                    <span>Active Complaints</span>
                  </div>
                  <span className="font-semibold text-[#F59E0B]">{dept.active_complaints || 0}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-[#6B7280]">
                    <Clock className="w-4 h-4" />
                    <span>Avg Resolution</span>
                  </div>
                  <span className="font-semibold text-[#1F2937]">{dept.avg_resolution_time || 0} days</span>
                </div>
              </div>

              <Button asChild variant="outline" className="w-full">
                <Link to={`/departments/${dept.id}`}>View Details</Link>
              </Button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
