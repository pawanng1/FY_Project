import { Stack } from 'expo-router';

export default function AuthLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="welcome" />
            <Stack.Screen name="role-select" />
            <Stack.Screen name="citizen-login" />
            <Stack.Screen name="citizen-signup" />
            <Stack.Screen name="worker-login" />
        </Stack>
    );
}
