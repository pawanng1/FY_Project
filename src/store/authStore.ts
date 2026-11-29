import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';
import { supabase } from '../utils/supabase';

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    _hasHydrated: boolean;
    setHasHydrated: (state: boolean) => void;
    login: (email: string, password: string) => Promise<boolean>;
    loginAsWorker: (workerId: string, password: string) => Promise<boolean>;
    signup: (name: string, email: string, password: string, phone?: string) => Promise<{ success: boolean; error?: string }>;
    signOut: () => void;
    restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            _hasHydrated: false,
            setHasHydrated: (state) => set({ _hasHydrated: state }),

            login: async (email: string, password: string) => {
                set({ isLoading: true });
                try {
                    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
                    if (error || !data.user) {
                        console.error('Login auth error:', error?.message);
                        set({ isLoading: false });
                        return false;
                    }
                    // Fetch profile from profiles table
                    const { data: profile, error: profileError } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', data.user.id)
                        .single();

                    if (profileError || !profile) {
                        console.error('Login profile error:', profileError?.message);
                        set({ isLoading: false });
                        return false;
                    }

                    const appUser: User = {
                        id: profile.id,
                        role: profile.role,
                        name: profile.name,
                        email: profile.email,
                        phone: profile.phone || undefined,
                        profilePhotoUrl: profile.avatar_url || undefined,
                        workerId: profile.worker_id || undefined,
                        departmentId: profile.department_id || undefined,
                    };
                    set({ user: appUser, isAuthenticated: true, isLoading: false });
                    return true;
                } catch (e) {
                    console.error('Login error:', e);
                    set({ isLoading: false });
                    return false;
                }
            },

            loginAsWorker: async (workerId: string, password: string) => {
                set({ isLoading: true });
                try {
                    // Find the worker profile by worker_id to get their email
                    const { data: profile, error: profileFindError } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('worker_id', workerId.trim())
                        .eq('role', 'worker')
                        .single();

                    if (profileFindError || !profile) {
                        console.error('Worker profile lookup error:', profileFindError?.message, 'workerId:', workerId);
                        set({ isLoading: false });
                        return false;
                    }

                    // Sign in with their email and password
                    const { data, error } = await supabase.auth.signInWithPassword({
                        email: profile.email,
                        password,
                    });

                    if (error || !data.user) {
                        console.error('Worker auth error:', error?.message);
                        set({ isLoading: false });
                        return false;
                    }

                    const appUser: User = {
                        id: profile.id,
                        role: profile.role,
                        name: profile.name,
                        email: profile.email,
                        phone: profile.phone || undefined,
                        profilePhotoUrl: profile.avatar_url || undefined,
                        workerId: profile.worker_id || undefined,
                        departmentId: profile.department_id || undefined,
                    };
                    set({ user: appUser, isAuthenticated: true, isLoading: false });
                    return true;
                } catch (e) {
                    console.error('Worker login error:', e);
                    set({ isLoading: false });
                    return false;
                }
            },

            signup: async (name: string, email: string, password: string, phone?: string) => {
                set({ isLoading: true });
                try {
                    const { data, error } = await supabase.auth.signUp({
                        email,
                        password,
                        options: {
                            data: { name, role: 'citizen' },
                        },
                    });

                    if (error) {
                        console.error('Signup error:', error.message);
                        set({ isLoading: false });
                        // Return a user-friendly error
                        if (error.message.includes('rate limit') || error.message.includes('too many')) {
                            return { success: false, error: 'Too many signup attempts. Please wait a few minutes and try again.' };
                        }
                        if (error.message.includes('already registered') || error.message.includes('already been registered')) {
                            return { success: false, error: 'This email is already registered. Please try logging in instead.' };
                        }
                        return { success: false, error: error.message };
                    }

                    if (!data.user) {
                        set({ isLoading: false });
                        return { success: false, error: 'Signup failed. Please try again.' };
                    }

                    // Email confirmation is disabled — wait briefly for the DB trigger to create the profile
                    let profile = null;
                    for (let i = 0; i < 8; i++) {
                        await new Promise((r) => setTimeout(r, 1000));
                        const { data: profileCheck } = await supabase
                            .from('profiles')
                            .select('*')
                            .eq('id', data.user.id)
                            .single();
                        if (profileCheck) {
                            profile = profileCheck;
                            break;
                        }
                    }

                    if (phone && profile) {
                        await supabase
                            .from('profiles')
                            .update({ phone })
                            .eq('id', data.user.id);
                    }

                    const appUser: User = {
                        id: data.user.id,
                        role: 'citizen',
                        name: profile?.name || name,
                        email: profile?.email || email,
                        phone,
                    };
                    set({ user: appUser, isAuthenticated: true, isLoading: false });
                    return { success: true };
                } catch (e) {
                    console.error('Signup error:', e);
                    set({ isLoading: false });
                    return { success: false, error: 'An unexpected error occurred. Please try again.' };
                }
            },

            signOut: async () => {
                await supabase.auth.signOut();
                set({ user: null, isAuthenticated: false, isLoading: false });
            },

            restoreSession: async () => {
                try {
                    const { data: { session }, error } = await supabase.auth.getSession();
                    if (error) {
                        console.error('Session restore auth error:', error.message);
                        set({ user: null, isAuthenticated: false });
                        return;
                    }
                    if (session?.user) {
                        const { data: profile, error: profileError } = await supabase
                            .from('profiles')
                            .select('*')
                            .eq('id', session.user.id)
                            .single();

                        if (profile) {
                            const appUser: User = {
                                id: profile.id,
                                role: profile.role,
                                name: profile.name,
                                email: profile.email,
                                phone: profile.phone || undefined,
                                profilePhotoUrl: profile.avatar_url || undefined,
                                workerId: profile.worker_id || undefined,
                                departmentId: profile.department_id || undefined,
                            };
                            set({ user: appUser, isAuthenticated: true });
                        } else {
                            console.error('Session restore: Profile not found', profileError?.message);
                            set({ user: null, isAuthenticated: false });
                        }
                    } else {
                        set({ user: null, isAuthenticated: false });
                    }
                } catch (e) {
                    console.error('Session restore error:', e);
                    set({ user: null, isAuthenticated: false });
                }
            },
        }),
        {
            name: 'nagarseva-auth-storage',
            storage: createJSONStorage(() => AsyncStorage),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated(true);
            },
        }
    )
);
