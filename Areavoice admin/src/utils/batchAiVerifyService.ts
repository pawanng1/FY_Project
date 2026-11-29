import { supabase } from './supabase';
import { analyzeComplaintWithGemma } from './aiTriageService';
import { computePriorityScore } from './deduplication';

export interface BatchVerifyResult {
  verifiedCount: number;
  flaggedCount: number;
  totalProcessed: number;
  errors: string[];
}

/**
 * Batch AI Verification:
 * Automatically inspects and verifies all pending complaints using AI triage.
 * Evaluates defects, checks fraud risk, sets dynamic priority, and marks complaints as "Verified".
 */
export async function batchVerifyAllComplaints(): Promise<BatchVerifyResult> {
  const result: BatchVerifyResult = {
    verifiedCount: 0,
    flaggedCount: 0,
    totalProcessed: 0,
    errors: [],
  };

  try {
    // 1. Fetch all complaints currently in Pending status
    const { data: pendingComplaints, error: fetchError } = await supabase
      .from('complaints')
      .select('*')
      .or('status.eq.Pending,status.eq.pending')
      .order('created_at', { ascending: false });

    if (fetchError) {
      result.errors.push(`Failed to fetch pending complaints: ${fetchError.message}`);
      return result;
    }

    if (!pendingComplaints || pendingComplaints.length === 0) {
      return result; // 0 processed
    }

    result.totalProcessed = pendingComplaints.length;

    for (const c of pendingComplaints) {
      try {
        let aiResult = c.ai_analysis;

        // If not analyzed yet, run AI triage
        if (!aiResult || Object.keys(aiResult).length === 0) {
          aiResult = await analyzeComplaintWithGemma({
            category: c.category,
            description: c.description,
            photoUrl: c.photo_url,
          });
        }

        const isGenuine = !aiResult || (aiResult.isValidCivicIssue !== false && aiResult.fraudScore !== 'High');

        if (isGenuine) {
          const priorityScore = computePriorityScore({
            severityScore: aiResult?.severityScore || 3,
            duplicateCount: c.duplicate_count || 0,
            upvotesCount: c.upvotes_count || 0,
            createdAt: new Date(c.created_at || Date.now()),
          });

          const updatePayload: any = {
            status: 'Verified',
            severity: aiResult?.severity || c.severity || 'Medium',
            priority_score: priorityScore,
            ai_category: aiResult?.detectedCategory || c.category,
            ai_confidence: aiResult?.confidence || 0.95,
            fraud_score: aiResult?.fraudScore || 'Low',
            ai_analysis: aiResult,
            updated_at: new Date().toISOString(),
          };

          const { error: updateError } = await supabase
            .from('complaints')
            .update(updatePayload)
            .eq('id', c.id);

          if (updateError) {
            result.errors.push(`Complaint ${c.complaint_number}: ${updateError.message}`);
          } else {
            result.verifiedCount++;
          }
        } else {
          // Flagged as fraud / invalid
          const { error: fraudErr } = await supabase
            .from('complaints')
            .update({
              status: 'Rejected',
              is_fraud_flagged: true,
              fraud_score: 'High',
              updated_at: new Date().toISOString(),
            })
            .eq('id', c.id);

          if (!fraudErr) {
            result.flaggedCount++;
          }
        }
      } catch (err: any) {
        result.errors.push(`Complaint ${c.complaint_number}: ${err.message || String(err)}`);
      }
    }

    return result;
  } catch (err: any) {
    result.errors.push(`Batch verification error: ${err.message || String(err)}`);
    return result;
  }
}
