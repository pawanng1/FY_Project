import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';

export default function RoleSelectScreen() {
    const router = useRouter();
    const { signin } = useLocalSearchParams<{ signin?: string }>();
    const isSignIn = signin === 'true';

    const roles = [
        {
            icon: 'person' as const,
            title: "I'm a Citizen",
            description: 'Report civic issues in your area',
            path: isSignIn ? '/(auth)/citizen-login' : '/(auth)/citizen-signup',
        },
        {
            icon: 'build' as const,
            title: "I'm a Field Worker",
            description: 'View and complete assigned tasks',
            path: '/(auth)/worker-login',
        },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color={Colors.mutedForeground} />
            </Pressable>

            <Text style={styles.title}>
                {isSignIn ? 'Sign in as...' : 'How will you use the app?'}
            </Text>
            <Text style={styles.subtitle}>Choose your role to continue</Text>

            <View style={styles.cards}>
                {roles.map((role) => (
                    <Pressable
                        key={role.title}
                        onPress={() => router.push(role.path as any)}
                        style={styles.roleCard}
                    >
                        <View style={styles.roleIcon}>
                            <Ionicons name={role.icon} size={24} color={Colors.primary} />
                        </View>
                        <View style={styles.roleText}>
                            <Text style={styles.roleTitle}>{role.title}</Text>
                            <Text style={styles.roleDesc}>{role.description}</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={20} color={Colors.mutedForeground} />
                    </Pressable>
                ))}
            </View>

            {!isSignIn && (
                <Text style={styles.bottomText}>
                    Already have an account?{' '}
                    <Text
                        style={styles.link}
                        onPress={() => router.push({ pathname: '/(auth)/role-select', params: { signin: 'true' } })}
                    >
                        Sign In
                    </Text>
                </Text>
            )}
            {isSignIn && (
                <Text style={styles.bottomText}>
                    Don't have an account?{' '}
                    <Text
                        style={styles.link}
                        onPress={() => router.push('/(auth)/role-select')}
                    >
                        Sign Up
                    </Text>
                </Text>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        paddingHorizontal: 24,
        paddingTop: 8,
    },
    backButton: {
        marginBottom: 32,
        padding: 4,
        alignSelf: 'flex-start',
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 15,
        color: Colors.mutedForeground,
        marginBottom: 32,
    },
    cards: {
        gap: 16,
    },
    roleCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: 20,
        backgroundColor: Colors.card,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    roleIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: Colors.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    roleText: {
        flex: 1,
    },
    roleTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.foreground,
        marginBottom: 2,
    },
    roleDesc: {
        fontSize: 13,
        color: Colors.mutedForeground,
    },
    bottomText: {
        marginTop: 32,
        textAlign: 'center',
        fontSize: 14,
        color: Colors.mutedForeground,
    },
    link: {
        color: Colors.primary,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
});
