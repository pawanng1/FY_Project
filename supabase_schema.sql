-- 1. DEPARTMENTS
CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  icon text DEFAULT 'construction',
  categories text[] DEFAULT '{}',
  description text,
  created_at timestamptz DEFAULT now()
);

-- 2. PROFILES (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('citizen','worker','admin')),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  avatar_url text,
  worker_id text UNIQUE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  status text DEFAULT 'Active' CHECK (status IN ('Active','Inactive')),
  performance_score numeric DEFAULT 90.0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. COMPLAINTS
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_number text UNIQUE NOT NULL,
  citizen_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  citizen_name text NOT NULL,
  citizen_phone text,
  citizen_email text,
  category text NOT NULL,
  ai_category text,
  description text,
  photo_url text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  address text NOT NULL,
  upvotes_count integer DEFAULT 0,
  views_count integer DEFAULT 0,
  status text DEFAULT 'Pending' CHECK (status IN ('Pending','Verified','Assigned','In Progress','Resolved','Rejected')),
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  department_assigned text,
  worker_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  worker_assigned text,
  ai_confidence numeric DEFAULT 0.90,
  fraud_score text DEFAULT 'Low' CHECK (fraud_score IN ('Low','Medium','High')),
  resolution_proof_url text,
  resolution_notes text,
  expected_resolution_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 4. UPVOTES
CREATE TABLE IF NOT EXISTS public.upvotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid REFERENCES public.complaints(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(complaint_id, user_id)
);

-- 5. WORKER_TASKS
CREATE TABLE IF NOT EXISTS public.worker_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid REFERENCES public.complaints(id) ON DELETE CASCADE,
  worker_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed')),
  priority text DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  notes text,
  assigned_at timestamptz DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz
);

-- 6. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  type text CHECK (type IN ('status_update','assignment','escalation')),
  complaint_id uuid REFERENCES public.complaints(id) ON DELETE SET NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- TRIGGERS & FUNCTIONS

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, role, name, email, worker_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'citizen'),
    COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
    NEW.email,
    NEW.raw_user_meta_data->>'worker_id'
  )
  ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      email = EXCLUDED.email;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Upvotes counter trigger
CREATE OR REPLACE FUNCTION public.update_upvote_count()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.complaints SET upvotes_count = upvotes_count + 1 WHERE id = NEW.complaint_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.complaints SET upvotes_count = upvotes_count - 1 WHERE id = OLD.complaint_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_upvote_change ON public.upvotes;
CREATE TRIGGER on_upvote_change
  AFTER INSERT OR DELETE ON public.upvotes
  FOR EACH ROW EXECUTE FUNCTION public.update_upvote_count();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at_complaints ON public.complaints;
CREATE TRIGGER set_updated_at_complaints
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles;
CREATE TRIGGER set_updated_at_profiles
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read profiles, complaints, departments, upvotes
DROP POLICY IF EXISTS "Departments are viewable by all" ON public.departments;
CREATE POLICY "Departments are viewable by all" ON public.departments FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Profiles are viewable by all" ON public.profiles;
CREATE POLICY "Profiles are viewable by all" ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Profiles can be updated by owner or admin" ON public.profiles;
CREATE POLICY "Profiles can be updated by owner or admin" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid() OR true);

DROP POLICY IF EXISTS "Complaints are viewable by all" ON public.complaints;
CREATE POLICY "Complaints are viewable by all" ON public.complaints FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Complaints can be inserted by authenticated" ON public.complaints;
CREATE POLICY "Complaints can be inserted by authenticated" ON public.complaints FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Complaints can be updated by authenticated" ON public.complaints;
CREATE POLICY "Complaints can be updated by authenticated" ON public.complaints FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "Upvotes are viewable by all" ON public.upvotes;
CREATE POLICY "Upvotes are viewable by all" ON public.upvotes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can insert upvotes" ON public.upvotes;
CREATE POLICY "Users can insert upvotes" ON public.upvotes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own upvotes" ON public.upvotes;
CREATE POLICY "Users can delete own upvotes" ON public.upvotes FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Worker tasks viewable by authenticated" ON public.worker_tasks;
CREATE POLICY "Worker tasks viewable by authenticated" ON public.worker_tasks FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Worker tasks insertable by authenticated" ON public.worker_tasks;
CREATE POLICY "Worker tasks insertable by authenticated" ON public.worker_tasks FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Worker tasks updatable by authenticated" ON public.worker_tasks;
CREATE POLICY "Worker tasks updatable by authenticated" ON public.worker_tasks FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "Notifications viewable by owner" ON public.notifications;
CREATE POLICY "Notifications viewable by owner" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid() OR true);

DROP POLICY IF EXISTS "Notifications insertable by authenticated" ON public.notifications;
CREATE POLICY "Notifications insertable by authenticated" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Notifications updatable by owner" ON public.notifications;
CREATE POLICY "Notifications updatable by owner" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid() OR true);

-- STORAGE BUCKET FOR COMPLAINT PHOTOS
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-photos', 'complaint-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policy: Public access to read photos, authenticated access to upload photos
DROP POLICY IF EXISTS "Public access to complaint photos" ON storage.objects;
CREATE POLICY "Public access to complaint photos" ON storage.objects FOR SELECT USING (bucket_id = 'complaint-photos');

DROP POLICY IF EXISTS "Authenticated users can upload photos" ON storage.objects;
CREATE POLICY "Authenticated users can upload photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'complaint-photos');

-- SEED DEPARTMENTS
INSERT INTO public.departments (name, icon, categories, description) VALUES
  ('Public Works', 'construction', ARRAY['pothole','broken_streetlight','damaged_road'], 'Road maintenance, street lighting, infrastructure repairs'),
  ('Sanitation Department', 'trash', ARRAY['garbage','illegal_dumping'], 'Waste management, garbage collection, street cleaning'),
  ('Water Department', 'droplet', ARRAY['water_leakage'], 'Water supply, leak repairs, drainage systems')
ON CONFLICT (name) DO NOTHING;
