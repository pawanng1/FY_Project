import { create } from 'zustand';
import { Complaint, WorkerTask, Notification, TaskStatus, ComplaintCategory } from '../types';
import { supabase } from '../utils/supabase';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';

// Helper: Map a Supabase complaint row to our Complaint type
const mapDbComplaint = (row: any, userUpvotes: Set<string> = new Set()): Complaint => ({
    id: row.id,
    complaintNumber: row.complaint_number,
    citizenId: row.citizen_id,
    category: row.category as ComplaintCategory,
    description: row.description || undefined,
    photoUrl: row.photo_url,
    latitude: row.latitude,
    longitude: row.longitude,
    address: row.address,
    status: row.status?.toLowerCase().replace(/ /g, '_') as any, // 'In Progress' -> 'in_progress'
    upvoteCount: row.upvotes_count || 0,
    assignedDepartment: row.department_assigned || undefined,
    assignedWorkerId: row.worker_id || undefined,
    estimatedResolutionAt: row.expected_resolution_at || undefined,
    resolutionProofUrl: row.resolution_proof_url || undefined,
    resolutionNotes: row.resolution_notes || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isUpvoted: userUpvotes.has(row.id),
});

// Helper: Map DB status to display status for inserts/updates
const mapStatusToDb = (status: string): string => {
    const map: Record<string, string> = {
        pending: 'Pending',
        verified: 'Verified',
        assigned: 'Assigned',
        in_progress: 'In Progress',
        resolved: 'Resolved',
        rejected: 'Rejected',
    };
    return map[status] || 'Pending';
};

interface AppState {
    complaints: Complaint[];
    workerTasks: WorkerTask[];
    notifications: Notification[];
    isLoading: boolean;
    fetchComplaints: (userId?: string) => Promise<void>;
    fetchWorkerTasks: (workerId: string) => Promise<void>;
    fetchNotifications: (userId: string) => Promise<void>;
    addComplaint: (c: Omit<Complaint, 'isUpvoted'>) => Promise<boolean>;
    toggleUpvote: (complaintId: string, userId: string) => Promise<void>;
    updateTaskStatus: (taskId: string, status: TaskStatus, notes?: string, proofPhotoUri?: string) => Promise<boolean>;
    markNotificationRead: (id: string) => Promise<void>;
    markAllNotificationsRead: (userId: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
    complaints: [],
    workerTasks: [],
    notifications: [],
    isLoading: false,

    fetchComplaints: async (userId?: string) => {
        set({ isLoading: true });
        try {
            const { data: rows, error } = await supabase
                .from('complaints')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) {
                console.error('fetchComplaints error:', error.message);
                set({ isLoading: false });
                return;
            }

            // Fetch user's upvotes if userId is provided
            let userUpvotes = new Set<string>();
            if (userId) {
                const { data: upvotes } = await supabase
                    .from('upvotes')
                    .select('complaint_id')
                    .eq('user_id', userId);
                if (upvotes) {
                    userUpvotes = new Set(upvotes.map((u: any) => u.complaint_id));
                }
            }

            const complaints = (rows || []).map((row: any) => mapDbComplaint(row, userUpvotes));
            set({ complaints, isLoading: false });
        } catch (e) {
            console.error('fetchComplaints error:', e);
            set({ isLoading: false });
        }
    },

    fetchWorkerTasks: async (workerId: string) => {
        set({ isLoading: true });
        try {
            const { data: rows, error } = await supabase
                .from('worker_tasks')
                .select('*, complaints(*)')
                .eq('worker_id', workerId)
                .order('assigned_at', { ascending: false });

            if (error) {
                console.error('fetchWorkerTasks error:', error.message);
                set({ isLoading: false });
                return;
            }

            const workerTasks: WorkerTask[] = (rows || []).map((row: any) => ({
                id: row.id,
                complaintId: row.complaint_id,
                complaint: mapDbComplaint(row.complaints),
                workerId: row.worker_id,
                status: row.status as TaskStatus,
                assignedAt: row.assigned_at,
                startedAt: row.started_at || undefined,
                completedAt: row.completed_at || undefined,
                notes: row.notes || undefined,
                priority: row.priority as 'high' | 'medium' | 'low',
            }));

            set({ workerTasks, isLoading: false });
        } catch (e) {
            console.error('fetchWorkerTasks error:', e);
            set({ isLoading: false });
        }
    },

    fetchNotifications: async (userId: string) => {
        try {
            const { data: rows, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('fetchNotifications error:', error.message);
                return;
            }

            const notifications: Notification[] = (rows || []).map((row: any) => ({
                id: row.id,
                userId: row.user_id,
                title: row.title,
                body: row.body,
                type: row.type,
                complaintId: row.complaint_id || undefined,
                isRead: row.is_read,
                createdAt: row.created_at,
            }));

            set({ notifications });
        } catch (e) {
            console.error('fetchNotifications error:', e);
        }
    },

            addComplaint: async (c) => {
        try {
            // Upload photo to Supabase Storage if it's a local file URI
            let photoUrl = c.photoUrl;
            if (c.photoUrl.startsWith('file://') || c.photoUrl.startsWith('content://') || c.photoUrl.startsWith('/')) {
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
                const filePath = `complaints/${fileName}`;

                // Read the file as base64 and decode to array buffer
                const base64 = await FileSystem.readAsStringAsync(c.photoUrl, { encoding: 'base64' as any });
                const arrayBuffer = decode(base64);

                const { error: uploadError } = await supabase.storage
                    .from('complaint-photos')
                    .upload(filePath, arrayBuffer, {
                        contentType: 'image/jpeg',
                        upsert: false,
                    });

                if (uploadError) {
                    console.error('Photo upload error:', uploadError.message);
                    return false;
                }

                const { data: urlData } = supabase.storage
                    .from('complaint-photos')
                    .getPublicUrl(filePath);
                photoUrl = urlData.publicUrl;
            }

            // Get citizen profile info
            const { data: { session } } = await supabase.auth.getSession();
            const userId = session?.user?.id;

            const { data: profile } = await supabase
                .from('profiles')
                .select('name, email, phone')
                .eq('id', userId)
                .single();

            const { error } = await supabase.from('complaints').insert({
                complaint_number: c.complaintNumber,
                citizen_id: userId,
                citizen_name: profile?.name || 'Anonymous',
                citizen_phone: profile?.phone || null,
                citizen_email: profile?.email || null,
                category: c.category,
                ai_category: c.category, // Same as category for now
                description: c.description || null,
                photo_url: photoUrl,
                latitude: c.latitude,
                longitude: c.longitude,
                address: c.address,
                status: 'Pending',
            });

            if (error) {
                console.error('addComplaint error:', error.message);
                return false;
            }

            // Refresh complaints
            await get().fetchComplaints(userId);
            return true;
        } catch (e) {
            console.error('addComplaint error:', e);
            return false;
        }
    },

    toggleUpvote: async (complaintId: string, userId: string) => {
        try {
            const complaints = get().complaints;
            const complaint = complaints.find((c) => c.id === complaintId);
            if (!complaint) return;

            if (complaint.isUpvoted) {
                // Remove upvote
                await supabase
                    .from('upvotes')
                    .delete()
                    .eq('complaint_id', complaintId)
                    .eq('user_id', userId);
            } else {
                // Add upvote
                await supabase.from('upvotes').insert({
                    complaint_id: complaintId,
                    user_id: userId,
                });
            }

            // Optimistic update
            set({
                complaints: complaints.map((c) =>
                    c.id === complaintId
                        ? {
                            ...c,
                            isUpvoted: !c.isUpvoted,
                            upvoteCount: c.isUpvoted ? c.upvoteCount - 1 : c.upvoteCount + 1,
                        }
                        : c
                ),
            });
        } catch (e) {
            console.error('toggleUpvote error:', e);
        }
    },

    updateTaskStatus: async (taskId: string, status: TaskStatus, notes?: string, proofPhotoUri?: string) => {
        try {
            let resolutionProofUrl;
            if (proofPhotoUri) {
                const fileName = `proof_${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
                const filePath = `resolution-proofs/${fileName}`;

                const base64 = await FileSystem.readAsStringAsync(proofPhotoUri, { encoding: 'base64' as any });
                const arrayBuffer = decode(base64);

                const { error: uploadError } = await supabase.storage
                    .from('complaint-photos')
                    .upload(filePath, arrayBuffer, {
                        contentType: 'image/jpeg',
                        upsert: false,
                    });

                if (uploadError) {
                    console.error('Proof photo upload error:', uploadError.message);
                    return false;
                }
                const { data: urlData } = supabase.storage
                    .from('complaint-photos')
                    .getPublicUrl(filePath);
                resolutionProofUrl = urlData.publicUrl;
            }

            const updateData: any = { status };
            if (notes) updateData.notes = notes;
            if (status === 'in_progress') updateData.started_at = new Date().toISOString();
            if (status === 'completed') updateData.completed_at = new Date().toISOString();

            const { error } = await supabase
                .from('worker_tasks')
                .update(updateData)
                .eq('id', taskId);

            if (error) {
                console.error('updateTaskStatus error:', error.message);
                return false;
            }

            // Also update the complaint status
            const task = get().workerTasks.find((t) => t.id === taskId);
            if (task) {
                const complaintStatus = status === 'in_progress' ? 'In Progress' : status === 'completed' ? 'Resolved' : 'Assigned';
                const complaintUpdate: any = { status: complaintStatus };
                if (status === 'completed') {
                    complaintUpdate.resolved_at = new Date().toISOString();
                    if (notes) complaintUpdate.resolution_notes = notes;
                    if (resolutionProofUrl) complaintUpdate.resolution_proof_url = resolutionProofUrl;
                }

                await supabase
                    .from('complaints')
                    .update(complaintUpdate)
                    .eq('id', task.complaintId);

                // Create notification for citizen
                const { data: complaint } = await supabase
                    .from('complaints')
                    .select('citizen_id, complaint_number')
                    .eq('id', task.complaintId)
                    .single();

                if (complaint) {
                    await supabase.from('notifications').insert({
                        user_id: complaint.citizen_id,
                        title: status === 'completed' ? 'Complaint Resolved' : 'Status Updated',
                        body: `Your complaint ${complaint.complaint_number} is now ${complaintStatus}`,
                        type: 'status_update',
                        complaint_id: task.complaintId,
                    });
                }
            }

            // Optimistic local update
            set({
                workerTasks: get().workerTasks.map((t) =>
                    t.id === taskId
                        ? {
                            ...t,
                            status,
                            notes: notes || t.notes,
                            startedAt: status === 'in_progress' ? new Date().toISOString() : t.startedAt,
                            completedAt: status === 'completed' ? new Date().toISOString() : t.completedAt,
                        }
                        : t
                ),
            });
            return true;
        } catch (e) {
            console.error('updateTaskStatus error:', e);
            return false;
        }
    },

    markNotificationRead: async (id: string) => {
        try {
            await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('id', id);

            set({
                notifications: get().notifications.map((n) =>
                    n.id === id ? { ...n, isRead: true } : n
                ),
            });
        } catch (e) {
            console.error('markNotificationRead error:', e);
        }
    },

    markAllNotificationsRead: async (userId: string) => {
        try {
            await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('user_id', userId)
                .eq('is_read', false);

            set({
                notifications: get().notifications.map((n) => ({ ...n, isRead: true })),
            });
        } catch (e) {
            console.error('markAllNotificationsRead error:', e);
        }
    },
}));
