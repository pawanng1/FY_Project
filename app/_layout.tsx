import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../src/store/authStore';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync().catch(() => {
    /* reloading the app might cause this to error */
});

export default function RootLayout() {
    const { isAuthenticated, user, _hasHydrated, restoreSession } = useAuthStore();
    const segments = useSegments();
    const router = useRouter();
    const navigationState = useRootNavigationState();
    const [appReady, setAppReady] = useState(false);
    const [sessionRestored, setSessionRestored] = useState(false);

    useEffect(() => {
        if (_hasHydrated && !sessionRestored) {
            restoreSession().finally(() => {
                setSessionRestored(true);
            });
        }
    }, [_hasHydrated, sessionRestored, restoreSession]);

    useEffect(() => {
        // Safety timeout to hide splash screen even if something hangs
        const timer = setTimeout(() => {
            if (!appReady) setAppReady(true);
        }, 3000);

        if (_hasHydrated && sessionRestored) {
            setAppReady(true);
            clearTimeout(timer);
        }

        return () => clearTimeout(timer);
    }, [_hasHydrated, sessionRestored]);

    useEffect(() => {
        if (appReady) {
            SplashScreen.hideAsync().catch(() => {
                /* already hidden or error */
            });
        }
    }, [appReady]);

    useEffect(() => {
        if (!navigationState?.key || !appReady) return;

        const inAuthGroup = segments[0] === '(auth)';

        if (!isAuthenticated && !inAuthGroup) {
            // Use replace to avoid back-button history issues
            router.replace('/(auth)/welcome');
        } else if (isAuthenticated) {
            if (user?.role === 'worker') {
                if (segments[0] !== '(worker)') {
                    router.replace('/(worker)');
                }
            } else {
                if (segments[0] !== '(citizen)') {
                    router.replace('/(citizen)');
                }
            }
        }
    }, [isAuthenticated, user, segments, navigationState?.key, appReady]);

    if (!appReady) {
        return null;
    }

    return (
        <>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(citizen)" />
                <Stack.Screen name="(worker)" />
            </Stack>
        </>
    );
}
