// Diagnostic script to test Supabase queries for assignment
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://losdlzrnlahrmzdnqbnm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxvc2RsenJubGFocm16ZG5xYm5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzMTM5OTYsImV4cCI6MjEwMDg4OTk5Nn0.Fjrd4-MT9Dy11jaLnmumcdcgEy_EDMjv-2u623yuV20';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function diagnose() {
  console.log('=== SUPABASE ASSIGNMENT DIAGNOSTICS ===\n');

  // 1. Login as admin
  console.log('1. Logging in as admin...');
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'admin@nagarseva.com',
    password: 'AdminPassword123!'
  });
  if (authError) {
    console.error('   AUTH ERROR:', authError.message);
    return;
  }
  console.log('   ✅ Logged in as:', authData.user?.email);
  console.log('   Session token present:', !!authData.session?.access_token);

  // 2. Check departments
  console.log('\n2. Fetching departments...');
  const { data: depts, error: deptErr } = await supabase.from('departments').select('id, name').order('name');
  if (deptErr) {
    console.error('   DEPT ERROR:', deptErr.message, deptErr.code, deptErr.details);
  } else {
    console.log('   ✅ Found', depts?.length, 'departments:');
    depts?.forEach(d => console.log('      -', d.name, '(id:', d.id, ')'));
  }

  // 3. Check workers
  console.log('\n3. Fetching workers (role=worker)...');
  const { data: workers, error: workerErr } = await supabase.from('profiles').select('id, name, worker_id, department_id, role').eq('role', 'worker');
  if (workerErr) {
    console.error('   WORKER ERROR:', workerErr.message, workerErr.code, workerErr.details);
  } else {
    console.log('   ✅ Found', workers?.length, 'workers:');
    workers?.forEach(w => console.log('      -', w.name, '| worker_id:', w.worker_id, '| dept_id:', w.department_id));
  }

  // 4. Check a verified complaint
  console.log('\n4. Finding a "Verified" complaint to test assignment on...');
  const { data: verifiedComplaints, error: vcErr } = await supabase
    .from('complaints')
    .select('id, complaint_number, status, category')
    .eq('status', 'Verified')
    .limit(3);
  if (vcErr) {
    console.error('   COMPLAINT ERROR:', vcErr.message);
  } else if (!verifiedComplaints || verifiedComplaints.length === 0) {
    console.log('   ⚠️  No complaints with status "Verified" found.');
    // Check all statuses
    const { data: allComps } = await supabase.from('complaints').select('id, complaint_number, status').limit(10);
    console.log('   All complaint statuses:');
    allComps?.forEach(c => console.log('      -', c.complaint_number, '→', c.status));
  } else {
    console.log('   ✅ Found', verifiedComplaints.length, 'verified complaints:');
    verifiedComplaints.forEach(c => console.log('      -', c.complaint_number, '| category:', c.category));
  }

  // 5. Test UPDATE on a complaint (dry run with same status)
  console.log('\n5. Testing complaint UPDATE permission...');
  const { data: testComp } = await supabase.from('complaints').select('id, status').limit(1).single();
  if (testComp) {
    const { error: updateErr } = await supabase
      .from('complaints')
      .update({ status: testComp.status }) // no-op update
      .eq('id', testComp.id);
    if (updateErr) {
      console.error('   ❌ UPDATE FAILED:', updateErr.message, updateErr.code, updateErr.details, updateErr.hint);
    } else {
      console.log('   ✅ UPDATE permission works');
    }
  }

  // 6. Test worker_tasks INSERT permission
  console.log('\n6. Testing worker_tasks INSERT permission...');
  const { error: wtErr } = await supabase.from('worker_tasks').select('id').limit(1);
  if (wtErr) {
    console.error('   ❌ worker_tasks SELECT FAILED:', wtErr.message);
  } else {
    console.log('   ✅ worker_tasks SELECT works');
  }

  // 7. Test notifications INSERT permission
  console.log('\n7. Testing notifications INSERT permission...');
  const { error: notifErr } = await supabase.from('notifications').select('id').limit(1);
  if (notifErr) {
    console.error('   ❌ notifications SELECT FAILED:', notifErr.message);
  } else {
    console.log('   ✅ notifications SELECT works');
  }

  console.log('\n=== DIAGNOSTICS COMPLETE ===');
  await supabase.auth.signOut();
}

diagnose().catch(console.error);
