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
import {
  ArrowUp,
  MoreVertical,
  Download,
  X,
  MapPin,
  Layers,
  Bot,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { getRelativeTime } from '../utils/mockData';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';
import { getPriorityBadge } from '../utils/deduplication';
import { flagAndDeleteFraudComplaint } from '../utils/lifecycleService';
import { batchVerifyAllComplaints } from '../utils/batchAiVerifyService';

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
  const [sortBy, setSortBy] = useState('priority');
  const [complaints, setComplaints] = useState<any[]>([]);
  const [toastMsg, setToastMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [aiVerifying, setAiVerifying] = useState(false);

  const fetchComplaints = async () => {
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setComplaints(data);
    }
  };

  useEffect(() => {
    fetchComplaints();

    const channel = supabase
      .channel('complaints-table-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, () => {
        fetchComplaints();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from('complaints')
      .update({ status })
      .eq('id', id);
    if (!error) {
      setToastMsg(`Status updated to ${status}`);
      setTimeout(() => setToastMsg(''), 3000);
      await fetchComplaints();
    }
  };

  const handleDeleteFraud = async (id: string, num: string) => {
    if (!window.confirm(`⚠️ FLAG AS FRAUD & DELETE\n\nPermanently delete complaint ${num} and its photos immediately? This cannot be undone.`)) {
      return;
    }
    const ok = await flagAndDeleteFraudComplaint(id);
    if (ok) {
      setToastMsg(`✅ Complaint ${num} deleted successfully.`);
      fetchComplaints();
      setTimeout(() => setToastMsg(''), 4000);
    } else {
      setErrorMsg('Failed to delete fraud complaint.');
      setTimeout(() => setErrorMsg(''), 4000);
    }
  };

  const handleBatchAiVerify = async () => {
    setAiVerifying(true);
    const res = await batchVerifyAllComplaints();
    if (res.verifiedCount > 0) {
      setToastMsg(`✨ AI Batch Verified ${res.verifiedCount} complaint(s) successfully!`);
      fetchComplaints();
      setTimeout(() => setToastMsg(''), 5000);
    } else if (res.totalProcessed === 0) {
      setToastMsg('All complaints are already verified or assigned.');
      setTimeout(() => setToastMsg(''), 3000);
    } else {
      setErrorMsg(`AI verification finished with issues: ${res.errors.join(', ')}`);
      setTimeout(() => setErrorMsg(''), 5000);
    }
    setAiVerifying(false);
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

  const filteredComplaints = complaints
    .filter(complaint => {
      const normStatus = (complaint.status || '').toLowerCase().replace(/[_\s]+/g, '');
      const normTab = activeTab.toLowerCase().replace(/[_\s]+/g, '');
      const matchesTab = activeTab === 'All' || normStatus === normTab;
      const matchesCategory =
        categoryFilter === 'all' ||
        (complaint.category || '').toLowerCase() === categoryFilter.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        complaint.complaint_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        complaint.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        complaint.citizen_name?.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesTab && matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'priority') {
        return (b.priority_score || 50) - (a.priority_score || 50);
      }
      if (sortBy === 'upvotes') {
        return (b.upvotes_count || 0) - (a.upvotes_count || 0);
      }
      if (sortBy === 'oldest') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  return (
    <div className="space-y-6">
      {/* Toast Notifications */}
      {toastMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#D1FAE5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm flex items-center gap-2 shadow-sm"
        >
          <CheckCircle className="w-5 h-5 shrink-0 text-[#10B981]" />
          <span>{toastMsg}</span>
        </motion.div>
      )}

      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] rounded-xl px-4 py-3 text-sm flex items-center gap-2 shadow-sm"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 text-[#EF4444]" />
          <span>{errorMsg}</span>
        </motion.div>
      )}

      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#1F2937]">Complaints Management</h1>
          <p className="text-[#6B7280] mt-1">Autonomous AI Triage, Dynamic Priority &amp; Department Routing</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            onClick={handleBatchAiVerify}
            disabled={aiVerifying}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white shadow-sm gap-2"
          >
            {aiVerifying ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Verifying All by AI...</>
            ) : (
              <><Sparkles className="w-4 h-4" /> ⚡ AI Verify All Complaints</>
            )}
          </Button>
          <Button asChild variant="outline">
            <Link to="/map">
              <MapPin className="w-4 h-4 mr-2 text-[#2563EB]" />
              Map View
            </Link>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-xs">
        <div className="flex items-center gap-1 p-1.5 overflow-x-auto">
          {tabs.map((tab) => {
            const count = tab === 'All'
              ? complaints.length
              : complaints.filter(c => c.status === tab).length;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap flex items-center gap-2 ${
                  activeTab === tab
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937] active:bg-[#E5E7EB]'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${
                    activeTab === tab
                      ? 'bg-white/20 text-white'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 border border-[#E5E7EB] shadow-xs">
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
                <SelectItem value="pothole">Pothole</SelectItem>
                <SelectItem value="garbage">Garbage</SelectItem>
                <SelectItem value="broken_streetlight">Streetlight</SelectItem>
                <SelectItem value="water_leakage">Water Leakage</SelectItem>
                <SelectItem value="damaged_road">Damaged Road</SelectItem>
                <SelectItem value="illegal_dumping">Illegal Dumping</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="priority">🔥 High Priority First</SelectItem>
                <SelectItem value="latest">Latest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="upvotes">Most Upvoted</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-end text-xs text-[#6B7280] font-medium pr-1">
            Showing {filteredComplaints.length} of {complaints.length} complaints
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-3 text-left">
                  <Checkbox
                    checked={
                      selectedComplaints.length === complaints.length &&
                      complaints.length > 0
                    }
                    onCheckedChange={handleSelectAll}
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Complaint ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Dynamic Priority
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Assigned Worker
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Citizen
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Upvotes
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredComplaints.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center text-[#6B7280]">
                    No complaints found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredComplaints.map((complaint) => {
                  const priorityScore = complaint.priority_score ?? (
                    complaint.category === 'water_leakage' || complaint.category === 'damaged_road' ? 75 :
                    complaint.category === 'pothole' || complaint.category === 'broken_streetlight' ? 65 : 45
                  );
                  const priority = getPriorityBadge(priorityScore);
                  const isAssigned = !!complaint.worker_assigned;
                  return (
                    <motion.tr
                      key={complaint.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-[#F9FAFB] transition-colors"
                    >
                      <td className="px-6 py-4">
                        <Checkbox
                          checked={selectedComplaints.includes(complaint.id)}
                          onCheckedChange={(checked: boolean | 'indeterminate') =>
                            handleSelectComplaint(complaint.id, checked === true)
                          }
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <img
                            src={complaint.photo_url}
                            alt={complaint.category}
                            className="w-12 h-12 rounded-lg object-cover border border-[#E5E7EB]"
                            onError={(e: any) => {
                              e.target.style.display = 'none';
                            }}
                          />
                          <div>
                            <Link
                              to={`/complaints/${complaint.id}`}
                              className="text-sm font-semibold text-[#2563EB] hover:text-[#1E40AF]"
                            >
                              {complaint.complaint_number}
                            </Link>
                            {complaint.is_master && complaint.duplicate_count > 0 && (
                              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#8B5CF6]">
                                <Layers className="w-3 h-3" /> Master ({complaint.duplicate_count + 1})
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold w-fit shadow-xs"
                            style={{ color: priority.color, backgroundColor: priority.bgColor }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
                            {priority.label} Priority
                          </span>
                          {complaint.severity && (
                            <span className="text-[10px] text-[#6B7280] pl-1 font-medium">
                              Severity: {complaint.severity}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant="outline">
                          {categoryLabels[complaint.category] || complaint.category}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <p className="text-sm text-[#1F2937] line-clamp-2">
                          {complaint.description || 'No description provided'}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={statusColors[complaint.status as keyof typeof statusColors] || ''}
                        >
                          {complaint.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {isAssigned ? (
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white text-xs font-bold">
                              {complaint.worker_assigned?.charAt(0) || 'W'}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-[#1F2937]">
                                {complaint.worker_assigned}
                              </p>
                              <p className="text-[11px] text-[#6B7280]">
                                {complaint.department_assigned || 'Public Works'}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center text-xs text-[#6B7280] font-medium bg-[#F3F4F6] px-2.5 py-1 rounded-md">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm text-[#1F2937] font-medium">
                          {complaint.citizen_name || 'Anonymous'}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-sm font-medium text-[#1F2937]">
                          <ArrowUp className="w-4 h-4 text-[#EF4444]" />
                          <span>{complaint.upvotes_count || 0}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#6B7280]">
                        {getRelativeTime(complaint.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem asChild>
                              <Link to={`/complaints/${complaint.id}`}>View Full Details</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateStatus(complaint.id, 'Verified')}>
                              Verify Complaint
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateStatus(complaint.id, 'Resolved')}>
                              Mark as Resolved
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteFraud(complaint.id, complaint.complaint_number)}
                              className="text-[#EF4444] focus:text-[#DC2626] font-medium"
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Flag Fraud &amp; Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
