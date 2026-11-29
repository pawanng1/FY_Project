/**
 * Spatiotemporal Deduplication & Smart Prioritization Algorithm
 * 
 * 1. Haversine Distance Calculation (Earth surface geodesic distance)
 * 2. Cluster Detection: Matches reports within 50 meters of the same category
 * 3. Dynamic Priority Scoring:
 *    Priority = (Severity * 12) + (ReportCount * 8 capped at 32) + (AgeHours * 0.5 capped at 15)
 */

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  masterComplaintId?: string;
  distanceMeters?: number;
}

/**
 * Checks if a new report matches an existing open issue within threshold meters
 */
export function findNearbyDuplicate(
  newLat: number,
  newLon: number,
  category: string,
  existingComplaints: any[],
  radiusMeters: number = 50
): DuplicateCheckResult {
  const openComplaints = existingComplaints.filter((c) => {
    const status = (c.status || '').toLowerCase();
    const cat = (c.category || '').toLowerCase();
    return (
      !['resolved', 'rejected'].includes(status) &&
      cat === category.toLowerCase() &&
      c.latitude &&
      c.longitude
    );
  });

  for (const comp of openComplaints) {
    const dist = calculateDistanceMeters(newLat, newLon, comp.latitude, comp.longitude);
    if (dist <= radiusMeters) {
      // Return the master ID (or this complaint's ID if it is the master)
      const masterId = comp.parent_complaint_id || comp.id;
      return {
        isDuplicate: true,
        masterComplaintId: masterId,
        distanceMeters: Math.round(dist),
      };
    }
  }

  return { isDuplicate: false };
}

/**
 * Calculates a dynamic 0-100 priority score
 */
export function computePriorityScore(params: {
  severityScore?: number; // 1 to 5
  duplicateCount?: number;
  upvotesCount?: number;
  createdAt?: string | Date;
}): number {
  const severity = params.severityScore || 3;
  const count = (params.duplicateCount || 0) + (params.upvotesCount || 0);

  // Age in hours
  let ageHours = 0;
  if (params.createdAt) {
    const created = new Date(params.createdAt).getTime();
    const now = Date.now();
    ageHours = Math.max(0, (now - created) / (1000 * 60 * 60));
  }

  // Base score from severity (12 to 60)
  const severityComponent = severity * 12;

  // Volume score: logarithmic/capped scaling (up to 30 points)
  const volumeComponent = Math.min(count * 6, 30);

  // Aging bonus: older unresolved issues gain priority (up to 10 points)
  const ageComponent = Math.min(ageHours * 0.2, 10);

  const total = Math.min(100, Math.round(severityComponent + volumeComponent + ageComponent));
  return Math.max(10, total);
}

export function getPriorityBadge(score: number): {
  label: 'Critical' | 'High' | 'Medium' | 'Low';
  color: string;
  bgColor: string;
} {
  if (score >= 80) return { label: 'Critical', color: '#DC2626', bgColor: '#FEE2E2' };
  if (score >= 60) return { label: 'High', color: '#D97706', bgColor: '#FEF3C7' };
  if (score >= 40) return { label: 'Medium', color: '#2563EB', bgColor: '#DBEAFE' };
  return { label: 'Low', color: '#4B5563', bgColor: '#F3F4F6' };
}
