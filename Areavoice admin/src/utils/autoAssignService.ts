import { supabase } from './supabase';
import { analyzeComplaintWithGemma, AiTriageResult } from './aiTriageService';
import { computePriorityScore } from './deduplication';

export interface AutoAssignResult {
  success: boolean;
  complaintId: string;
  workerName: string;
  workerId: string;
  departmentName: string;
  priorityScore: number;
  severity: string;
  status: string;
  error?: string;
}

/**
 * Automatically triages and assigns a complaint to WRK-001 (Ramesh Kumar).
 */
export async function autoAssignComplaintToWorker(
  complaintId: string,
  existingData?: {
    category?: string;
    description?: string;
    photo_url?: string;
    complaint_number?: string;
    upvotes_count?: number;
    created_at?: string;
    ai_analysis?: any;
    priority_score?: number;
  }
): Promise<AutoAssignResult> {
  try {
    // 1. Fetch complaint if data not provided
    let cData = existingData;
    if (!cData || !cData.category) {
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .eq('id', complaintId)
        .single();
      if (error || !data) {
        return {
          success: false,
          complaintId,
          workerName: '',
          workerId: '',
          departmentName: '',
          priorityScore: 50,
          severity: 'Medium',
          status: 'Failed',
          error: error?.message || 'Complaint not found',
        };
      }
      cData = data;
    }

    // 2. Fetch WRK-001 worker profile
    const { data: worker, error: workerErr } = await supabase
      .from('profiles')
      .select('id, name, worker_id, department_id')
      .eq('worker_id', 'WRK-001')
      .maybeSingle();

    if (workerErr || !worker) {
      console.warn('Worker WRK-001 not found by worker_id, falling back to first worker profile');
    }

    // Fallback if WRK-001 not matched by code
    const fallbackWorker = worker || (await supabase
      .from('profiles')
      .select('id, name, worker_id, department_id')
      .eq('role', 'worker')
      .limit(1)
      .maybeSingle()).data;

    if (!fallbackWorker) {
      return {
        success: false,
        complaintId,
        workerName: '',
        workerId: '',
        departmentName: '',
        priorityScore: 50,
        severity: 'Medium',
        status: 'Failed',
        error: 'No active worker available in system',
      };
    }

    // 3. Find matching department or default to Public Works
    const { data: depts } = await supabase.from('departments').select('id, name, categories');
    const matchedDept = (depts || []).find((d: any) =>
      Array.isArray(d.categories) && d.categories.includes(cData.category)
    ) || (depts || []).find((d: any) => d.name === 'Public Works') || (depts && depts[0]);

    // 4. Run AI Triage if not already analyzed
    let aiRes: AiTriageResult | null = cData.ai_analysis || null;
    if (!aiRes) {
      try {
        aiRes = await analyzeComplaintWithGemma({
          category: cData.category || 'other',
          description: cData.description,
          photoUrl: cData.photo_url,
        });
      } catch (err) {
        console.warn('AI Triage error during auto-assign, using fallback:', err);
      }
    }

    // 5. Dynamic Priority Calculation
    const priorityScore = computePriorityScore({
      severityScore: aiRes?.severityScore || 3,
      duplicateCount: 0,
      upvotesCount: cData.upvotes_count || 0,
      createdAt: cData.created_at || new Date(),
    });

    const severity = aiRes?.severity || 'Medium';

    // 6. Update complaint in DB
    const updatePayload: any = {
      status: 'Assigned',
      worker_id: fallbackWorker.id,
      worker_assigned: fallbackWorker.name,
      department_id: matchedDept?.id || fallbackWorker.department_id,
      department_assigned: matchedDept?.name || 'Public Works',
      priority_score: priorityScore,
      severity,
    };

    if (aiRes) {
      updatePayload.ai_analysis = aiRes;
      updatePayload.ai_category = aiRes.detectedCategory || cData.category;
      updatePayload.ai_confidence = aiRes.confidence || 0.95;
      updatePayload.fraud_score = aiRes.fraudScore || 'Low';
    }

    const { error: updateErr } = await supabase
      .from('complaints')
      .update(updatePayload)
      .eq('id', complaintId);

    if (updateErr) {
      return {
        success: false,
        complaintId,
        workerName: fallbackWorker.name,
        workerId: fallbackWorker.id,
        departmentName: matchedDept?.name || '',
        priorityScore,
        severity,
        status: 'Failed',
        error: updateErr.message,
      };
    }

    // 7. Upsert worker_tasks record
    const { data: existingTask } = await supabase
      .from('worker_tasks')
      .select('id')
      .eq('complaint_id', complaintId)
      .maybeSingle();

    const taskPriority = priorityScore >= 75 ? 'high' : priorityScore >= 45 ? 'medium' : 'low';

    if (!existingTask) {
      await supabase.from('worker_tasks').insert({
        complaint_id: complaintId,
        worker_id: fallbackWorker.id,
        status: 'not_started',
        priority: taskPriority,
        notes: `AI Automated assignment to WRK-001 (${fallbackWorker.name}) - ${severity} Severity`,
        assigned_at: new Date().toISOString(),
      });
    } else {
      await supabase
        .from('worker_tasks')
        .update({
          worker_id: fallbackWorker.id,
          priority: taskPriority,
          status: 'not_started',
          notes: `AI Automated re-assignment to WRK-001 (${fallbackWorker.name})`,
        })
        .eq('id', existingTask.id);
    }

    // 8. Send notification to Worker
    await supabase.from('notifications').insert({
      user_id: fallbackWorker.id,
      title: `⚡ AI Auto-Assigned: ${cData.complaint_number || 'New Task'}`,
      body: `Priority score ${priorityScore} (${severity} severity) in ${matchedDept?.name || 'Public Works'}.`,
      type: 'assignment',
      complaint_id: complaintId,
    });

    return {
      success: true,
      complaintId,
      workerName: fallbackWorker.name,
      workerId: fallbackWorker.id,
      departmentName: matchedDept?.name || 'Public Works',
      priorityScore,
      severity,
      status: 'Assigned',
    };
  } catch (e: any) {
    console.error('autoAssignComplaintToWorker exception:', e);
    return {
      success: false,
      complaintId,
      workerName: '',
      workerId: '',
      departmentName: '',
      priorityScore: 50,
      severity: 'Medium',
      status: 'Failed',
      error: e.message,
    };
  }
}

/**
 * Batch auto-assign all unassigned or pending complaints to WRK-001
 */
export async function autoAssignAllPendingComplaints(): Promise<{
  totalProcessed: number;
  assignedCount: number;
  errors: string[];
}> {
  const { data: pending, error } = await supabase
    .from('complaints')
    .select('*')
    .or('status.eq.Pending,worker_id.is.null')
    .neq('status', 'Resolved')
    .neq('status', 'Rejected');

  if (error || !pending || pending.length === 0) {
    return { totalProcessed: 0, assignedCount: 0, errors: error ? [error.message] : [] };
  }

  let assignedCount = 0;
  const errors: string[] = [];

  for (const c of pending) {
    const res = await autoAssignComplaintToWorker(c.id, c);
    if (res.success) {
      assignedCount++;
    } else if (res.error) {
      errors.push(`${c.complaint_number}: ${res.error}`);
    }
  }

  return {
    totalProcessed: pending.length,
    assignedCount,
    errors,
  };
}
