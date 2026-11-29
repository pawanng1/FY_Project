import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { ArrowUp, MoreVertical } from 'lucide-react';
import { getRelativeTime } from '../../utils/mockData';
import { supabase } from '../../utils/supabase';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

const statusColors: Record<string, string> = {
  Pending: 'bg-[#FEF3C7] text-[#F59E0B] border-[#FDE68A]',
  Verified: 'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]',
  Assigned: 'bg-[#CFFAFE] text-[#06B6D4] border-[#A5F3FC]',
  'In Progress': 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
  Resolved: 'bg-[#D1FAE5] text-[#10B981] border-[#A7F3D0]',
  Rejected: 'bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]',
};

const categoryColors: Record<string, string> = {
  pothole: 'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]',
  garbage: 'bg-[#D1FAE5] text-[#10B981] border-[#A7F3D0]',
  broken_streetlight: 'bg-[#FEF3C7] text-[#F59E0B] border-[#FDE68A]',
  water_leakage: 'bg-[#CFFAFE] text-[#06B6D4] border-[#A5F3FC]',
  damaged_road: 'bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]',
  illegal_dumping: 'bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]',
  other: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]',
};

const categoryLabels: Record<string, string> = {
  pothole: 'Pothole',
  garbage: 'Garbage',
  broken_streetlight: 'Streetlight',
  water_leakage: 'Water Leakage',
  damaged_road: 'Damaged Road',
  illegal_dumping: 'Illegal Dumping',
  other: 'Other',
};

export const RecentComplaintsTable = () => {
  const [complaints, setComplaints] = useState<any[]>([]);

  useEffect(() => {
    const fetchComplaints = async () => {
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (!error && data) {
        setComplaints(data);
      }
    };
    fetchComplaints();
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB]">
      <div className="p-6 border-b border-[#E5E7EB]">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#1F2937]">Recent Complaints</h3>
          <Button asChild variant="outline" size="sm">
            <Link to="/complaints">View All</Link>
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Photo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Location</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Submitted By</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Upvotes</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[#E5E7EB]">
            {complaints.map((complaint) => (
              <tr key={complaint.id} className="hover:bg-[#F9FAFB] transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <Link
                    to={`/complaints/${complaint.id}`}
                    className="text-sm font-medium text-[#2563EB] hover:text-[#1E40AF]"
                  >
                    {complaint.complaint_number}
                  </Link>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <img
                    src={complaint.photo_url}
                    alt={complaint.category}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Badge
                    variant="outline"
                    className={categoryColors[complaint.category] || categoryColors.other}
                  >
                    {categoryLabels[complaint.category] || complaint.category}
                  </Badge>
                </td>
                <td className="px-6 py-4 max-w-xs">
                  <div className="text-sm text-[#1F2937] truncate" title={complaint.address}>
                    {complaint.address}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-[#1F2937]">{complaint.citizen_name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-1 text-sm text-[#6B7280]">
                    <ArrowUp className="w-4 h-4 text-[#EF4444]" />
                    <span className="font-medium text-[#1F2937]">{complaint.upvotes_count}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Badge
                    variant="outline"
                    className={statusColors[complaint.status] || ''}
                  >
                    {complaint.status}
                  </Badge>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-[#6B7280]">
                  {getRelativeTime(new Date(complaint.created_at))}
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
                        <Link to={`/complaints/${complaint.id}`}>View Details</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem>Assign Department</DropdownMenuItem>
                      <DropdownMenuItem className="text-[#EF4444]">Mark as Fraud</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
            {complaints.length === 0 && (
              <tr>
                <td colSpan={9} className="px-6 py-12 text-center text-[#6B7280]">
                  No complaints yet. They will appear here once citizens submit reports.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
