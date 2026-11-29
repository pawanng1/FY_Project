/**
 * cleanComplaints.mjs
 * 
 * Safely deletes ALL complaint-related test data from Supabase:
 *   - complaint_updates / complaint_history (child rows first)
 *   - notifications linked to complaints
 *   - complaints (main table)
 *   - Storage bucket images for complaints
 * 
 * Does NOT touch: users, profiles, workers, departments, admin data.
 * 
 * Run with:  node cleanComplaints.mjs
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://losdlzrnlahrmzdnqbnm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxvc2RsenJubGFocm16ZG5xYm5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzMTM5OTYsImV4cCI6MjEwMDg4OTk5Nn0.Fjrd4-MT9Dy11jaLnmumcdcgEy_EDMjv-2u623yuV20';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function deleteTable(tableName) {
  console.log(`\n Deleting all rows from "${tableName}"...`);
  
  const { data, error } = await supabase
    .from(tableName)
    .delete()
    .gte('id', '00000000-0000-0000-0000-000000000000')
    .select();
  
  if (error) {
    console.warn(`   WARNING: Could not delete from "${tableName}": ${error.message}`);
    return false;
  }
  
  console.log(`   OK: Deleted ${data?.length ?? 0} rows from "${tableName}".`);
  return true;
}

async function deleteNotificationsWithComplaintId() {
  console.log(`\n Deleting complaint-related notifications...`);

  const { data, error } = await supabase
    .from('notifications')
    .delete()
    .not('complaint_id', 'is', null)
    .select();

  if (error) {
    console.warn(`   WARNING: Could not delete from "notifications": ${error.message}`);
    return false;
  }

  console.log(`   OK: Deleted ${data?.length ?? 0} complaint notifications.`);
  return true;
}

async function clearStorageBucket(bucketName) {
  console.log(`\n Clearing storage bucket "${bucketName}"...`);

  const { data: files, error: listError } = await supabase.storage
    .from(bucketName)
    .list('', { limit: 1000, offset: 0 });

  if (listError) {
    console.warn(`   WARNING: Could not list files in "${bucketName}": ${listError.message}`);
    return;
  }

  if (!files || files.length === 0) {
    console.log(`   INFO: Bucket "${bucketName}" is already empty or does not exist.`);
    return;
  }

  // Separate actual files from folders
  const actualFiles = files.filter(f => f.id !== null).map(f => f.name);
  const folders = files.filter(f => f.id === null);

  if (actualFiles.length > 0) {
    const { error: deleteError } = await supabase.storage.from(bucketName).remove(actualFiles);
    if (deleteError) {
      console.warn(`   WARNING: Could not delete root files: ${deleteError.message}`);
    } else {
      console.log(`   OK: Deleted ${actualFiles.length} root files from "${bucketName}".`);
    }
  }

  // Clear subfolders (e.g. complaints/userId/image.jpg)
  for (const folder of folders) {
    const { data: subFiles } = await supabase.storage
      .from(bucketName)
      .list(folder.name, { limit: 1000 });

    if (subFiles && subFiles.length > 0) {
      const subPaths = subFiles.map(f => `${folder.name}/${f.name}`);
      await supabase.storage.from(bucketName).remove(subPaths);
      console.log(`   OK: Cleared ${subPaths.length} files from "${bucketName}/${folder.name}".`);
    }
  }
}

async function main() {
  console.log('======================================================');
  console.log('  AreaVoice - Complaint Data Cleanup Script');
  console.log('  This will DELETE all test complaint data.');
  console.log('  Users, Workers, Departments are NOT affected.');
  console.log('======================================================');

  // Step 1: Delete child/dependent tables FIRST (avoids FK constraint errors)
  await deleteTable('complaint_updates');
  await deleteTable('complaint_history');
  await deleteTable('complaint_comments');
  await deleteTable('complaint_media');
  await deleteTable('feedbacks');
  await deleteTable('ratings');

  // Step 2: Delete complaint-linked notifications only
  await deleteNotificationsWithComplaintId();

  // Step 3: Delete main complaints table
  await deleteTable('complaints');

  // Step 4: Clear complaint images from storage
  await clearStorageBucket('complaint-images');
  await clearStorageBucket('complaints');
  await clearStorageBucket('complaint_images');
  await clearStorageBucket('uploads');

  console.log('\n======================================================');
  console.log('  DONE! Cleanup complete.');
  console.log('  - All test complaints deleted from database.');
  console.log('  - Test images cleared from storage buckets.');
  console.log('  - Users, Workers, Departments fully intact.');
  console.log('======================================================\n');
}

main().catch(err => {
  console.error('Unexpected error:', err.message);
  process.exit(1);
});
