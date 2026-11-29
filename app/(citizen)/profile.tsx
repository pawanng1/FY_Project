import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useAppStore } from '../../src/store/appStore';
import { Colors } from '../../src/constants/colors';

const menuItems = [
    { icon: 'person-outline' as const, label: 'Edit Profile' },
    { icon: 'notifications-outline' as const, label: 'Notification Settings' },
    { icon: 'globe-outline' as const, label: 'Language' },
    { icon: 'shield-checkmark-outline' as const, label: 'Privacy Policy' },
    { icon: 'document-text-outline' as const, label: 'Terms of Service' },
    { icon: 'help-circle-outline' as const, label: 'Help & Support' },
];

export default function CitizenProfileScreen() {
    const router = useRouter();
    const { user, signOut } = useAuthStore();
    const complaints = useAppStore((s) => s.complaints);
    const myComplaints = complaints.filter((c) => c.citizenId === user?.id);

    const stats = [
        { label: 'Reported', value: myComplaints.length },
        { label: 'Resolved', value: myComplaints.filter((c) => c.status === 'resolved').length },
        { label: 'Upvotes', value: myComplaints.reduce((a, c) => a + c.upvoteCount, 0) },
    ];

    const handleSignOut = () => {
        signOut();
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Profile Header */}
                <View style={styles.profileHeader}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{user?.name?.[0] || 'C'}</Text>
                    </View>
                    <Text style={styles.name}>{user?.name}</Text>
                    <Text style={styles.contactInfo}>{user?.phone || user?.email}</Text>
                </View>

                {/* Stats */}
                <View style={styles.statsRow}>
                    {stats.map((s) => (
                        <View key={s.label} style={styles.statCard}>
                            <Text style={styles.statValue}>{s.value}</Text>
                            <Text style={styles.statLabel}>{s.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Menu */}
                <View style={styles.menuCard}>
                    {menuItems.map((item, i) => (
                        <Pressable
                            key={item.label}
                            style={[styles.menuItem, i < menuItems.length - 1 && styles.menuItemBorder]}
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

                <Text style={styles.version}>AreaVoice v1.0.0</Text>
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
    contactInfo: {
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
    version: {
        textAlign: 'center',
        fontSize: 12,
        color: Colors.mutedForeground,
        marginTop: 24,
        marginBottom: 32,
    },
});
