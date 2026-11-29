// Mock data for the AREAVOICE admin portal

export interface Complaint {
  id: string;
  photo: string;
  category: string;
  aiCategory?: string;
  description: string;
  location: string;
  coordinates: { lat: number; lng: number };
  citizenName: string;
  citizenPhone: string;
  citizenEmail: string;
  upvotes: number;
  views: number;
  status: 'Pending' | 'Verified' | 'Assigned' | 'In Progress' | 'Resolved' | 'Rejected';
  departmentAssigned?: string;
  workerAssigned?: string;
  aiConfidence: number;
  fraudScore: 'Low' | 'Medium' | 'High';
  submittedDate: Date;
  expectedResolution?: Date;
  resolvedDate?: Date;
}

export interface Department {
  id: string;
  name: string;
  icon: string;
  categories: string[];
  workerCount: number;
  activeComplaints: number;
  avgResolutionTime: number;
  description: string;
}

export interface Worker {
  id: string;
  name: string;
  phone: string;
  email: string;
  department: string;
  avatar: string;
  activeComplaints: number;
  completedComplaints: number;
  avgResolutionTime: number;
  performanceScore: number;
  status: 'Active' | 'Inactive';
}

// Generate mock complaints
export const mockComplaints: Complaint[] = [
  {
    id: 'C12345',
    photo: 'https://images.unsplash.com/photo-1581922814484-1f2c4c3d5eee?w=400',
    category: 'Pothole',
    aiCategory: 'Pothole',
    description: 'Large pothole on Main Street causing traffic hazards. Multiple vehicles have been damaged.',
    location: '123 Main Street, Downtown',
    coordinates: { lat: 40.7128, lng: -74.0060 },
    citizenName: 'John Smith',
    citizenPhone: '+1 234-567-8901',
    citizenEmail: 'john.smith@email.com',
    upvotes: 45,
    views: 128,
    status: 'Pending',
    aiConfidence: 0.95,
    fraudScore: 'Low',
    submittedDate: new Date(Date.now() - 2 * 60 * 60 * 1000),
  },
  {
    id: 'C12344',
    photo: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=400',
    category: 'Garbage',
    aiCategory: 'Garbage',
    description: 'Overflowing garbage bins at the park entrance. Attracting pests and causing bad odor.',
    location: 'Central Park, North Entrance',
    coordinates: { lat: 40.7829, lng: -73.9654 },
    citizenName: 'Sarah Johnson',
    citizenPhone: '+1 234-567-8902',
    citizenEmail: 'sarah.j@email.com',
    upvotes: 32,
    views: 89,
    status: 'Verified',
    departmentAssigned: 'Sanitation Department',
    aiConfidence: 0.92,
    fraudScore: 'Low',
    submittedDate: new Date(Date.now() - 5 * 60 * 60 * 1000),
  },
  {
    id: 'C12343',
    photo: 'https://images.unsplash.com/photo-1518893063132-36e46dbe2428?w=400',
    category: 'Streetlight',
    aiCategory: 'Streetlight',
    description: 'Streetlight not working on Oak Avenue for the past 3 days. Safety concern at night.',
    location: '456 Oak Avenue, Westside',
    coordinates: { lat: 40.7489, lng: -73.9680 },
    citizenName: 'Michael Chen',
    citizenPhone: '+1 234-567-8903',
    citizenEmail: 'mchen@email.com',
    upvotes: 28,
    views: 67,
    status: 'Assigned',
    departmentAssigned: 'Public Works',
    workerAssigned: 'David Martinez',
    aiConfidence: 0.88,
    fraudScore: 'Low',
    submittedDate: new Date(Date.now() - 8 * 60 * 60 * 1000),
    expectedResolution: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'C12342',
    photo: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400',
    category: 'Water Leakage',
    aiCategory: 'Water Leakage',
    description: 'Water main leak causing flooding on residential street. Urgent attention needed.',
    location: '789 Elm Street, Eastside',
    coordinates: { lat: 40.7589, lng: -73.9851 },
    citizenName: 'Emily Davis',
    citizenPhone: '+1 234-567-8904',
    citizenEmail: 'emily.davis@email.com',
    upvotes: 67,
    views: 234,
    status: 'In Progress',
    departmentAssigned: 'Water Department',
    workerAssigned: 'James Wilson',
    aiConfidence: 0.97,
    fraudScore: 'Low',
    submittedDate: new Date(Date.now() - 12 * 60 * 60 * 1000),
    expectedResolution: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'C12341',
    photo: 'https://images.unsplash.com/photo-1581922814484-1f2c4c3d5eee?w=400',
    category: 'Pothole',
    aiCategory: 'Pothole',
    description: 'Small pothole near school crossing. Fixed promptly.',
    location: '321 School Lane, North District',
    coordinates: { lat: 40.7789, lng: -73.9751 },
    citizenName: 'Robert Brown',
    citizenPhone: '+1 234-567-8905',
    citizenEmail: 'rbrown@email.com',
    upvotes: 12,
    views: 45,
    status: 'Resolved',
    departmentAssigned: 'Public Works',
    workerAssigned: 'David Martinez',
    aiConfidence: 0.94,
    fraudScore: 'Low',
    submittedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    expectedResolution: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    resolvedDate: new Date(Date.now() - 6 * 60 * 60 * 1000),
  },
];

// Stats data
export const statsData = {
  totalComplaints: 1247,
  pendingComplaints: 156,
  inProgress: 89,
  resolvedToday: 23,
  trends: {
    total: 5.2,
    pending: -12.3,
    inProgress: 8.7,
    resolved: 15.4,
  }
};

// Chart data for trends
export const complaintsTrendData = [
  { date: 'Mon', complaints: 45, resolved: 38 },
  { date: 'Tue', complaints: 52, resolved: 42 },
  { date: 'Wed', complaints: 48, resolved: 45 },
  { date: 'Thu', complaints: 61, resolved: 48 },
  { date: 'Fri', complaints: 55, resolved: 52 },
  { date: 'Sat', complaints: 38, resolved: 35 },
  { date: 'Sun', complaints: 42, resolved: 40 },
];

// Category distribution data
export const categoryDistributionData = [
  { name: 'Pothole', value: 385, color: '#2563EB' },
  { name: 'Garbage', value: 298, color: '#10B981' },
  { name: 'Streetlight', value: 234, color: '#F59E0B' },
  { name: 'Water Leakage', value: 187, color: '#06B6D4' },
  { name: 'Other', value: 143, color: '#6B7280' },
];

// Mock departments
export const mockDepartments: Department[] = [
  {
    id: 'D001',
    name: 'Public Works',
    icon: 'construction',
    categories: ['Pothole', 'Streetlight'],
    workerCount: 45,
    activeComplaints: 67,
    avgResolutionTime: 3.5,
    description: 'Responsible for road maintenance, street lighting, and infrastructure repairs.',
  },
  {
    id: 'D002',
    name: 'Sanitation Department',
    icon: 'trash',
    categories: ['Garbage'],
    workerCount: 38,
    activeComplaints: 52,
    avgResolutionTime: 2.1,
    description: 'Handles waste management, garbage collection, and street cleaning.',
  },
  {
    id: 'D003',
    name: 'Water Department',
    icon: 'droplet',
    categories: ['Water Leakage'],
    workerCount: 28,
    activeComplaints: 34,
    avgResolutionTime: 4.2,
    description: 'Manages water supply, leak repairs, and drainage systems.',
  },
];

// Mock workers
export const mockWorkers: Worker[] = [
  {
    id: 'W001',
    name: 'David Martinez',
    phone: '+1 234-567-8910',
    email: 'david.m@municipal.gov',
    department: 'Public Works',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=David',
    activeComplaints: 12,
    completedComplaints: 156,
    avgResolutionTime: 3.2,
    performanceScore: 94,
    status: 'Active',
  },
  {
    id: 'W002',
    name: 'James Wilson',
    phone: '+1 234-567-8911',
    email: 'james.w@municipal.gov',
    department: 'Water Department',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=James',
    activeComplaints: 8,
    completedComplaints: 142,
    avgResolutionTime: 4.1,
    performanceScore: 91,
    status: 'Active',
  },
  {
    id: 'W003',
    name: 'Maria Garcia',
    phone: '+1 234-567-8912',
    email: 'maria.g@municipal.gov',
    department: 'Sanitation Department',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria',
    activeComplaints: 15,
    completedComplaints: 198,
    avgResolutionTime: 1.9,
    performanceScore: 96,
    status: 'Active',
  },
];

// Helper function to get relative time safely
export const getRelativeTime = (inputDate: Date | string | number | null | undefined): string => {
  if (!inputDate) return 'Recently';
  const date = typeof inputDate === 'string' || typeof inputDate === 'number' ? new Date(inputDate) : inputDate;
  if (!date || isNaN(date.getTime())) return 'Recently';

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// Helper function to format date safely
export const formatDate = (inputDate: Date | string | number | null | undefined): string => {
  if (!inputDate) return 'N/A';
  const date = typeof inputDate === 'string' || typeof inputDate === 'number' ? new Date(inputDate) : inputDate;
  if (!date || isNaN(date.getTime())) return 'N/A';

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};
