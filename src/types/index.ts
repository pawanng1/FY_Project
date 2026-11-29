export type UserRole = 'citizen' | 'worker' | 'admin';
export type ComplaintStatus = 'pending' | 'verified' | 'assigned' | 'in_progress' | 'resolved' | 'rejected';
export type ComplaintCategory = 'pothole' | 'garbage' | 'broken_streetlight' | 'damaged_road' | 'water_leakage' | 'illegal_dumping' | 'other';
export type TaskStatus = 'not_started' | 'in_progress' | 'completed';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone?: string;
  profilePhotoUrl?: string;
  workerId?: string;
  departmentId?: string;
}

export interface Complaint {
  id: string;
  complaintNumber: string;
  citizenId: string;
  category: ComplaintCategory;
  description?: string;
  photoUrl: string;
  latitude: number;
  longitude: number;
  address: string;
  status: ComplaintStatus;
  upvoteCount: number;
  assignedDepartment?: string;
  assignedWorkerId?: string;
  estimatedResolutionAt?: string;
  resolutionProofUrl?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
  isUpvoted?: boolean;
}

export interface WorkerTask {
  id: string;
  complaintId: string;
  complaint: Complaint;
  workerId: string;
  status: TaskStatus;
  assignedAt: string;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'status_update' | 'assignment' | 'escalation';
  complaintId?: string;
  isRead: boolean;
  createdAt: string;
}

export const CATEGORY_CONFIG: Record<ComplaintCategory, { label: string; icon: string; color: string }> = {
  pothole: { label: 'Pothole', icon: '⚠️', color: '#F59E0B' },
  garbage: { label: 'Garbage', icon: '🗑️', color: '#10B981' },
  broken_streetlight: { label: 'Streetlight', icon: '💡', color: '#2563EB' },
  damaged_road: { label: 'Damaged Road', icon: '🛣️', color: '#EF4444' },
  water_leakage: { label: 'Water Leak', icon: '💧', color: '#3B82F6' },
  illegal_dumping: { label: 'Illegal Dump', icon: '🚯', color: '#EF4444' },
  other: { label: 'Other', icon: '📋', color: '#6B7280' },
};

export const STATUS_CONFIG: Record<ComplaintStatus, { label: string; bgColor: string; textColor: string }> = {
  pending: { label: 'Pending', bgColor: '#FEF3C7', textColor: '#92400E' },
  verified: { label: 'Verified', bgColor: '#DBEAFE', textColor: '#1E40AF' },
  assigned: { label: 'Assigned', bgColor: '#DBEAFE', textColor: '#1E40AF' },
  in_progress: { label: 'In Progress', bgColor: '#FEF3C7', textColor: '#92400E' },
  resolved: { label: 'Resolved', bgColor: '#D1FAE5', textColor: '#065F46' },
  rejected: { label: 'Rejected', bgColor: '#FEE2E2', textColor: '#991B1B' },
};
