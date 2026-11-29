import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://losdlzrnlahrmzdnqbnm.supabase.co';
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxvc2RsenJubGFocm16ZG5xYm5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzMTM5OTYsImV4cCI6MjEwMDg4OTk5Nn0.Fjrd4-MT9Dy11jaLnmumcdcgEy_EDMjv-2u623yuV20';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
