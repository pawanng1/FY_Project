import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useAppStore } from '../../src/store/appStore';
import { ComplaintStatus, STATUS_CONFIG } from '../../src/types';
import { Colors } from '../../src/constants/colors';
import ComplaintCard from '../../components/ComplaintCard';

const statusFilters: (ComplaintStatus | 'all')[] = ['all', 'pending', 'in_progress', 'resolved', 'rejected'];

export default function MyComplaintsScreen() {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const complaints = useAppStore((s) => s.complaints);
    const fetchComplaints = useAppStore((s) => s.fetchComplaints);
    const [filter, setFilter] = useState<ComplaintStatus | 'all'>('all');

    useFocusEffect(
        useCallback(() => {
            if (user?.id) {
                fetchComplaints(user.id);
            }
        }, [user?.id, fetchComplaints])
    );

    const myComplaints = complaints.filter((c) => c.citizenId === user?.id);
    const filtered = filter === 'all' ? myComplaints : myComplaints.filter((c) => c.status === filter);

    const stats = {
        total: myComplaints.length,
        pending: myComplaints.filter((c) => c.status === 'pending').length,
        resolved: myComplaints.filter((c) => c.status === 'resolved').length,
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Text style={styles.title}>My Complaints</Text>

            {/* Stats */}
            <View style={styles.statsRow}>
                {[
                    { label: 'Total', value: stats.total, bg: Colors.blueAccentLight, text: Colors.blueAccent },
                    { label: 'Pending', value: stats.pending, bg: Colors.saffronLight, text: Colors.saffronDark },
                    { label: 'Resolved', value: stats.resolved, bg: Colors.primaryLight, text: Colors.primary },
                ].map((s) => (
                    <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg }]}>
                        <Text style={[styles.statValue, { color: s.text }]}>{s.value}</Text>
                        <Text style={[styles.statLabel, { color: s.text }]}>{s.label}</Text>
                    </View>
                ))}
            </View>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chipsContent}>
                {statusFilters.map((s) => (
                    <Pressable
                        key={s}
                        onPress={() => setFilter(s)}
                        style={[styles.chip, filter === s && styles.chipActive]}
                    >
                        <Text style={[styles.chipText, filter === s && styles.chipTextActive]}>
                            {s === 'all' ? '📋 All' : `${s === 'pending' ? '⏳' : s === 'in_progress' ? '🚀' : s === 'resolved' ? '✅' : '❌'} ${STATUS_CONFIG[s].label}`}
                        </Text>
                    </Pressable>
                ))}
            </ScrollView>

            <FlatList
                data={filtered}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <ComplaintCard complaint={item} onPress={() => router.push(`/(citizen)/complaint/${item.id}`)} showUpvote={false} />
                )}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyEmoji}>📋</Text>
                        <Text style={styles.emptyText}>No complaints yet</Text>
                        <Pressable onPress={() => router.push('/(citizen)/report')}>
                            <Text style={styles.reportLink}>Report an Issue</Text>
                        </Pressable>
                    </View>
                }
                showsVerticalScrollIndicator={false}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 16,
    },
    statsRow: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    statCard: {
        flex: 1,
        borderRadius: 14,
        padding: 12,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 24,
        fontWeight: '700',
    },
    statLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    chipsScroll: {
        height: 50,
        marginBottom: 12,
    },
    chipsContent: {
        paddingHorizontal: 20,
        height: 50,
        alignItems: 'center',
        gap: 8,
    },
    chip: {
        paddingHorizontal: 16,
        height: 38,
        justifyContent: 'center',
        borderRadius: 100,
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    chipActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    chipText: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.foreground,
        lineHeight: 18,
    },
    chipTextActive: {
        color: Colors.white,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 16,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 48,
    },
    emptyEmoji: {
        fontSize: 40,
        marginBottom: 8,
    },
    emptyText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.mutedForeground,
        marginBottom: 8,
    },
    reportLink: {
        fontSize: 14,
        color: Colors.primary,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
});
