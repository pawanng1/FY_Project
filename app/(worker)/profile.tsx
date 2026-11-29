import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useAppStore } from '../../src/store/appStore';
import { Colors } from '../../src/constants/colors';

export default function WorkerProfileScreen() {
    const router = useRouter();
    const { user, signOut } = useAuthStore();
    const tasks = useAppStore((s) => s.workerTasks);
    const completed = tasks.filter((t) => t.status === 'completed').length;

    const handleSignOut = () => {
        signOut();
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Profile Header */}
                <View style={styles.profileHeader}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{user?.name?.[0] || 'W'}</Text>
                    </View>
                    <Text style={styles.name}>{user?.name}</Text>
                    <Text style={styles.workerId}>Worker ID: {user?.workerId}</Text>
                </View>

                {/* Stats */}
                <View style={styles.statsRow}>
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>{tasks.length}</Text>
                        <Text style={styles.statLabel}>Total Tasks</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>{completed}</Text>
                        <Text style={styles.statLabel}>Completed</Text>
                    </View>
                </View>

                {/* Menu */}
                <View style={styles.menuCard}>
                    {[
                        { icon: 'person-outline' as const, label: 'Edit Profile' },
                        { icon: 'notifications-outline' as const, label: 'Notifications' },
                        { icon: 'help-circle-outline' as const, label: 'Help & Support' },
                    ].map((item, i, arr) => (
                        <Pressable
                            key={item.label}
                            style={[styles.menuItem, i < arr.length - 1 && styles.menuItemBorder]}
                        >
                            <Ionicons name={item.icon} size={20} color={Colors.mutedForeground} />
                            <Text style={styles.menuItemText}>{item.label}</Text>
                            <Ionicons name="chevron-forward" size={16} color={Colors.mutedForeground} />
                        </Pressable>
                    ))}
                </View>

                {/* Sign Out */}
                <Pressable onPress={handleSignOut} style={styles.signOutButton}>
                    <Ionicons name="log-out-outline" size={20} color={Colors.destructive} />
                    <Text style={styles.signOutText}>Sign Out</Text>
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        paddingHorizontal: 20,
    },
    profileHeader: {
        alignItems: 'center',
        paddingTop: 24,
        marginBottom: 24,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: '700',
        color: Colors.white,
    },
    name: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 4,
    },
    workerId: {
        fontSize: 14,
        color: Colors.mutedForeground,
    },
    statsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    statCard: {
        flex: 1,
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        padding: 12,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
    },
    statLabel: {
        fontSize: 12,
        color: Colors.mutedForeground,
    },
    menuCard: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        overflow: 'hidden',
        marginBottom: 16,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    menuItemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    menuItemText: {
        flex: 1,
        fontSize: 14,
        fontWeight: '600',
        color: Colors.foreground,
    },
    signOutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.destructiveLight,
        borderRadius: 14,
    },
    signOutText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.destructive,
    },
});
