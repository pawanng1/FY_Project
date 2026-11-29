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

async function createAdmin() {
  console.log('Creating admin user...');
  
  // Create user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: 'admin@nagarseva.com',
    password: 'AdminPassword123!',
    options: {
      data: {
        name: 'Super Admin',
        role: 'admin'
      }
    }
  });

  if (authError) {
    console.error('Error creating user:', authError.message);
    return;
  }

  console.log('Admin user created successfully:', authData.user?.id);
  
  // Wait a moment for trigger to create profile
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Update role to admin (the trigger might default to citizen)
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', authData.user?.id);
    
  if (profileError) {
    console.error('Error updating profile role:', profileError.message);
  } else {
    console.log('Profile successfully updated to admin role.');
  }
}

createAdmin();
