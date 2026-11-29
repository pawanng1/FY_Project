import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, 'Areavoice admin/.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase URL or Key');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function createWorkers() {
    console.log('Creating worker users...');
    const { data: depts } = await supabase.from('departments').select('id, name');
    
    if (!depts || depts.length === 0) {
        console.error('No departments found. Make sure schema is seeded.');
        return;
    }

    const workers = [
        { name: 'Ramesh Kumar', email: 'ramesh.worker@nagarseva.com', worker_id: 'WRK-001', dept_name: 'Public Works' },
        { name: 'Suresh Singh', email: 'suresh.worker@nagarseva.com', worker_id: 'WRK-002', dept_name: 'Sanitation Department' },
        { name: 'Mahesh Patel', email: 'mahesh.worker@nagarseva.com', worker_id: 'WRK-003', dept_name: 'Water Department' },
    ];

    for (const w of workers) {
        const dept = depts.find(d => d.name === w.dept_name);
        if (!dept) {
            console.warn('Department not found for worker:', w.name);
            continue;
        }

        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: w.email,
            password: 'worker1234',
            options: {
                data: {
                    name: w.name,
                    role: 'worker',
                    worker_id: w.worker_id
                }
            }
        });

        if (authError) {
            console.error('Error creating worker:', w.name, authError.message);
            continue;
        }
        
        console.log(`Auth user created for ${w.name} (${authData.user?.id}). Waiting for trigger...`);
        await new Promise(resolve => setTimeout(resolve, 2000));

        const { error: profileError } = await supabase.from('profiles').update({
            role: 'worker',
            worker_id: w.worker_id,
            department_id: dept.id
        }).eq('id', authData.user?.id);
        
        if (profileError) {
            console.error('Error updating profile for worker:', w.name, profileError.message);
        } else {
            console.log('Worker successfully created and profile updated:', w.name);
        }
    }
}

createWorkers();
