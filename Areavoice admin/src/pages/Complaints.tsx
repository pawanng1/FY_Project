import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { Input } from '../components/ui/input';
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
import { ArrowUp, MoreVertical, Download, X, MapPin } from 'lucide-react';
import { getRelativeTime } from '../utils/mockData';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';

const statusColors = {
  Pending: 'bg-[#FEF3C7] text-[#F59E0B] border-[#FDE68A]',
  Verified: 'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]',
  Assigned: 'bg-[#CFFAFE] text-[#06B6D4] border-[#A5F3FC]',
  'In Progress': 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
  Resolved: 'bg-[#D1FAE5] text-[#10B981] border-[#A7F3D0]',
  Rejected: 'bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]',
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

const tabs = ['All', 'Pending', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];

export const Complaints = () => {
  const [activeTab, setActiveTab] = useState('All');
  const [selectedComplaints, setSelectedComplaints] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [complaints, setComplaints] = useState<any[]>([]);

  useEffect(() => {
    const fetchComplaints = async () => {
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        setComplaints(data);
      }
    };
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setComplaints(data);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from('complaints')
      .update({ status })
      .eq('id', id);
    if (!error) {
      await fetchComplaints();
    }
  };

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    if (checked === true) {
      setSelectedComplaints(complaints.map(c => c.id));
    } else {
      setSelectedComplaints([]);
    }
  };

  const handleSelectComplaint = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedComplaints([...selectedComplaints, id]);
    } else {
      setSelectedComplaints(selectedComplaints.filter(cid => cid !== id));
    }
  };

  const filteredComplaints = complaints.filter(complaint => {
    const matchesTab = activeTab === 'All' || complaint.status === activeTab;
    const matchesCategory = categoryFilter === 'all' || complaint.category === categoryFilter;
    const matchesSearch = !searchQuery || 
      complaint.complaint_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.citizen_name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesTab && matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1F2937]">Complaints Management</h1>
          <p className="text-[#6B7280] mt-1">View and manage all civic complaints</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
          <Button asChild className="bg-[#2563EB] hover:bg-[#1E40AF]">
            <Link to="/map">
              <MapPin className="w-4 h-4 mr-2" />
              Map View
            </Link>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-[#E5E7EB]">
        <div className="flex items-center gap-1 p-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 border border-[#E5E7EB]">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <Input
              placeholder="Search by ID, location, citizen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>
          <div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="Pothole">Pothole</SelectItem>
                <SelectItem value="Garbage">Garbage</SelectItem>
                <SelectItem value="Streetlight">Streetlight</SelectItem>
                <SelectItem value="Water Leakage">Water Leakage</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">Latest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="upvotes">Most Upvoted</SelectItem>
                <SelectItem value="priority">High Priority</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedComplaints.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#DBEAFE] border border-[#2563EB] rounded-xl p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-[#1F2937]">
              {selectedComplaints.length} complaint{selectedComplaints.length !== 1 ? 's' : ''} selected
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="bg-white">
                Approve All
              </Button>
              <Button size="sm" variant="outline" className="bg-white">
                Assign Department
              </Button>
              <Button size="sm" variant="outline" className="bg-white text-[#EF4444] border-[#EF4444]">
                Mark Fraudulent
              </Button>
            </div>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedComplaints([])}
          >
            <X className="w-4 h-4 mr-1" />
            Clear Selection
          </Button>
        </motion.div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-3 text-left">
                  <Checkbox
                    checked={selectedComplaints.length === filteredComplaints.length && filteredComplaints.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  ID & Photo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Citizen
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Upvotes
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  AI Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Submitted
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-[#E5E7EB]">
              {filteredComplaints.map((complaint) => (
                <motion.tr
                  key={complaint.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="hover:bg-[#F9FAFB] transition-colors"
                >
                  <td className="px-6 py-4">
                    <Checkbox
                      checked={selectedComplaints.includes(complaint.id)}
                      onCheckedChange={(checked: boolean | 'indeterminate') => handleSelectComplaint(complaint.id, checked === true)}
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <img
                        src={complaint.photo_url}
                        alt={complaint.category}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                      <Link
                        to={`/complaints/${complaint.id}`}
                        className="text-sm font-medium text-[#2563EB] hover:text-[#1E40AF]"
                      >
                        {complaint.complaint_number}
                      </Link>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge
                      variant="outline"
                    >
                      {categoryLabels[complaint.category] || complaint.category}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 max-w-xs">
                    <p className="text-sm text-[#1F2937] line-clamp-2">
                      {complaint.description}
                    </p>
                  </td>
                  <td className="px-6 py-4 max-w-xs">
                    <div className="text-sm text-[#1F2937] truncate" title={complaint.address}>
                      {complaint.address}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-[#1F2937]">{complaint.citizen_name}</div>
                    <div className="text-xs text-[#6B7280]">{complaint.citizen_phone}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <ArrowUp className="w-4 h-4 text-[#EF4444]" />
                      <span className="font-medium text-sm">{complaint.upvotes_count}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-full max-w-[60px] bg-[#E5E7EB] rounded-full h-2">
                        <div
                          className="bg-[#10B981] h-2 rounded-full"
                          style={{ width: `${(complaint.ai_confidence || 0.9) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-[#6B7280]">
                        {Math.round((complaint.ai_confidence || 0.9) * 100)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge
                      variant="outline"
                      className={statusColors[complaint.status as keyof typeof statusColors] || ''}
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
                          <Link to={`/complaints/${complaint.id}`}>View Full Details</Link>
                        </DropdownMenuItem>
                        {complaint.status === 'Pending' && (
                          <>
                            <DropdownMenuItem onClick={() => updateStatus(complaint.id, 'Verified')}>
                              Verify & Approve
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-[#EF4444]" onClick={() => updateStatus(complaint.id, 'Rejected')}>
                              Mark as Fraudulent
                            </DropdownMenuItem>
                          </>
                        )}
                        {complaint.status === 'Resolved' && (
                          <DropdownMenuItem onClick={() => updateStatus(complaint.id, 'Pending')}>
                            Reopen Complaint
                          </DropdownMenuItem>
                        )}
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
            Showing 1-{filteredComplaints.length} of {filteredComplaints.length} complaints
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
