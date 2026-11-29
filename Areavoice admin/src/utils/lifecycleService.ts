/**
 * AreaVoice Admin - Lifecycle Deletion Service
 * Handles:
 *   1. Auto-deletion of Resolved complaints after 2 days
 *   2. AI-fraud-flagged complaints → instant deletion
 *   3. Deletion of linked photos from Supabase Storage
 *   4. Clean cascade removal of worker_tasks, notifications, upvotes
 */
import { supabase } from './supabase';

export interface LifecycleStats {
  checkedAt: string;
  deletedComplaints: number;
  deletedPhotos: number;
  fraudDeleted: number;
  resolvedExpired: number;
  errors: string[];
}

/**
 * Delete a photo from Supabase Storage given its full URL or storage path.
 */
async function deleteStoragePhoto(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    const marker = '/complaint-photos/';
    const idx = url.indexOf(marker);
    if (idx === -1) return false;
    const storagePath = url.slice(idx + marker.length);
    const { error } = await supabase.storage
      .from('complaint-photos')
      .remove([storagePath]);
    if (error) {
      console.warn(`Storage delete failed for ${storagePath}:`, error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn('deleteStoragePhoto error:', e);
    return false;
  }
}

/**
 * Run full lifecycle cleanup:
 * - Delete fraud-flagged complaints immediately
 * - Delete resolved complaints past their auto_delete_at (2 days after resolution)
 * - Remove associated photos from storage
 */
export async function runLifecycleCleanup(): Promise<LifecycleStats> {
  const stats: LifecycleStats = {
    checkedAt: new Date().toISOString(),
    deletedComplaints: 0,
    deletedPhotos: 0,
    fraudDeleted: 0,
    resolvedExpired: 0,
    errors: [],
  };

  try {
    // 1. Fetch fraud-flagged complaints (instant deletion eligible)
    const { data: fraudComplaints, error: fraudErr } = await supabase
      .from('complaints')
      .select('id, photo_url, resolution_proof_url, complaint_number')
      .eq('is_fraud_flagged', true);

    if (fraudErr) {
      stats.errors.push(`Fraud fetch: ${fraudErr.message}`);
    } else if (fraudComplaints && fraudComplaints.length > 0) {
      for (const c of fraudComplaints) {
        if (c.photo_url) {
          const ok = await deleteStoragePhoto(c.photo_url);
          if (ok) stats.deletedPhotos++;
        }
        if (c.resolution_proof_url) {
          const ok = await deleteStoragePhoto(c.resolution_proof_url);
          if (ok) stats.deletedPhotos++;
        }
      }

      const ids = fraudComplaints.map((c: any) => c.id);

      // Clean child records first
      await supabase.from('worker_tasks').delete().in('complaint_id', ids);
      await supabase.from('notifications').delete().in('complaint_id', ids);
      await supabase.from('upvotes').delete().in('complaint_id', ids);
      await supabase.from('complaints').update({ parent_complaint_id: null }).in('parent_complaint_id', ids);

      // Delete complaints
      const { error: delErr } = await supabase
        .from('complaints')
        .delete()
        .in('id', ids);

      if (delErr) {
        stats.errors.push(`Fraud delete: ${delErr.message}`);
      } else {
        stats.fraudDeleted = ids.length;
        stats.deletedComplaints += ids.length;
      }
    }

    // 2. Fetch resolved complaints past their auto_delete_at (2 days)
    const { data: expiredComplaints, error: expiredErr } = await supabase
      .from('complaints')
      .select('id, photo_url, resolution_proof_url, complaint_number')
      .ilike('status', 'resolved')
      .not('auto_delete_at', 'is', null)
      .lte('auto_delete_at', new Date().toISOString());

    if (expiredErr) {
      stats.errors.push(`Resolved expired fetch: ${expiredErr.message}`);
    } else if (expiredComplaints && expiredComplaints.length > 0) {
      for (const c of expiredComplaints) {
        if (c.photo_url) {
          const ok = await deleteStoragePhoto(c.photo_url);
          if (ok) stats.deletedPhotos++;
        }
        if (c.resolution_proof_url) {
          const ok = await deleteStoragePhoto(c.resolution_proof_url);
          if (ok) stats.deletedPhotos++;
        }
      }

      const ids = expiredComplaints.map((c: any) => c.id);

      // Clean child records first
      await supabase.from('worker_tasks').delete().in('complaint_id', ids);
      await supabase.from('notifications').delete().in('complaint_id', ids);
      await supabase.from('upvotes').delete().in('complaint_id', ids);
      await supabase.from('complaints').update({ parent_complaint_id: null }).in('parent_complaint_id', ids);

      const { error: delErr } = await supabase
        .from('complaints')
        .delete()
        .in('id', ids);

      if (delErr) {
        stats.errors.push(`Expired delete: ${delErr.message}`);
      } else {
        stats.resolvedExpired = ids.length;
        stats.deletedComplaints += ids.length;
      }
    }
  } catch (e: any) {
    stats.errors.push(`Lifecycle cleanup exception: ${e.message}`);
  }

  console.log('[LifecycleCleanup] Stats:', JSON.stringify(stats, null, 2));
  return stats;
}

/**
 * Flag a single complaint as fraudulent and immediately delete it.
 * Deletes photos from storage, child records (tasks, notifications, upvotes), and the complaint itself.
 */
export async function flagAndDeleteFraudComplaint(complaintId: string): Promise<boolean> {
  try {
    const { data: complaint, error: fetchErr } = await supabase
      .from('complaints')
      .select('id, photo_url, resolution_proof_url')
      .eq('id', complaintId)
      .single();

    if (fetchErr || !complaint) {
      console.warn('Complaint not found for fraud deletion:', fetchErr?.message);
    }

    // 1. Delete storage photos
    if (complaint?.photo_url) {
      await deleteStoragePhoto(complaint.photo_url);
    }
    if (complaint?.resolution_proof_url) {
      await deleteStoragePhoto(complaint.resolution_proof_url);
    }

    // 2. Cascade delete dependent rows in correct order
    await supabase.from('worker_tasks').delete().eq('complaint_id', complaintId);
    await supabase.from('notifications').delete().eq('complaint_id', complaintId);
    await supabase.from('upvotes').delete().eq('complaint_id', complaintId);
    await supabase.from('complaints').update({ parent_complaint_id: null }).eq('parent_complaint_id', complaintId);

    // 3. Delete the complaint record
    const { error: delErr } = await supabase
      .from('complaints')
      .delete()
      .eq('id', complaintId);

    if (delErr) {
      console.error('Failed to delete complaint record:', delErr.message);
      return false;
    }

    return true;
  } catch (e) {
    console.error('flagAndDeleteFraudComplaint error:', e);
    return false;
  }
}

/**
 * Schedule a resolved complaint for deletion in 2 days.
 * Called automatically when a complaint is resolved; this is a backup if the DB trigger isn't applied.
 */
export async function scheduleResolvedDeletion(complaintId: string): Promise<boolean> {
  const deleteAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase
    .from('complaints')
    .update({ auto_delete_at: deleteAt, resolved_at: new Date().toISOString() })
    .eq('id', complaintId);
  return !error;
}
