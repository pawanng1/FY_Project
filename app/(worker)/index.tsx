import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, FlatList } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useAppStore } from '../../src/store/appStore';
import { CATEGORY_CONFIG, TaskStatus } from '../../src/types';
import { timeAgo } from '../../src/utils/formatters';
import { Colors } from '../../src/constants/colors';
import LeafletMap from '../../components/LeafletMap';

const statusFilters: (TaskStatus | 'all')[] = ['all', 'not_started', 'in_progress', 'completed'];
const taskStatusLabels: Record<TaskStatus, string> = { not_started: 'Not Started', in_progress: 'In Progress', completed: 'Completed' };
const priorityColors = {
    high: { bg: Colors.destructiveLight, text: Colors.destructive },
    medium: { bg: Colors.saffronLight, text: Colors.saffronDark },
    low: { bg: Colors.blueAccentLight, text: Colors.blueAccent },
};

export default function WorkerDashboardScreen() {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const notifications = useAppStore((s) => s.notifications);
    const tasks = useAppStore((s) => s.workerTasks);
    const fetchWorkerTasks = useAppStore((s) => s.fetchWorkerTasks);
    const fetchNotifications = useAppStore((s) => s.fetchNotifications);
    const [filter, setFilter] = useState<TaskStatus | 'all'>('all');
    const [showMap, setShowMap] = useState(false);
    const unreadCount = notifications.filter((n) => !n.isRead && n.userId === user?.id).length;

    useFocusEffect(
        useCallback(() => {
            if (user?.id) {
                fetchWorkerTasks(user.id);
                fetchNotifications(user.id);
            }
        }, [user?.id, fetchWorkerTasks, fetchNotifications])
    );

    const filtered = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);

    const stats = {
        today: tasks.filter((t) => t.status !== 'completed').length,
        completed: tasks.filter((t) => t.status === 'completed').length,
        pending: tasks.filter((t) => t.status === 'not_started').length,
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>My Tasks</Text>
                    <Text style={styles.headerSubtitle}>{user?.name} • Zone 3</Text>
                </View>
                <View style={styles.headerButtons}>
                    <Pressable 
                        onPress={() => setShowMap(!showMap)}
                        style={[styles.mapToggle, showMap && styles.mapToggleActive]}
                    >
                        <Ionicons name={showMap ? "list" : "map"} size={20} color={showMap ? Colors.white : Colors.primary} />
                    </Pressable>
                    <Pressable onPress={() => router.push('/(worker)/notifications')} style={styles.bellButton}>
                        <Ionicons name="notifications-outline" size={24} color={Colors.foreground} />
                        {unreadCount > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{unreadCount}</Text>
                            </View>
                        )}
                    </Pressable>
                </View>
            </View>

            {/* Stats */}
            <View style={styles.statsRow}>
                {[
                    { label: "Today's Tasks", value: stats.today, bg: Colors.blueAccentLight, text: Colors.blueAccent },
                    { label: 'Completed', value: stats.completed, bg: Colors.primaryLight, text: Colors.primary },
                    { label: 'Pending', value: stats.pending, bg: Colors.saffronLight, text: Colors.saffronDark },
                ].map((s) => (
                    <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg }]}>
                        <Text style={[styles.statValue, { color: s.text }]}>{s.value}</Text>
                        <Text style={[styles.statLabel, { color: s.text }]}>{s.label}</Text>
                    </View>
                ))}
            </View>

            {/* Filters */}
            <View style={styles.chipsContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
                    {statusFilters.map((s) => (
                        <Pressable
                            key={s}
                            onPress={() => setFilter(s)}
                            style={[styles.chip, filter === s && styles.chipActive]}
                        >
                            <Text style={[styles.chipText, filter === s && styles.chipTextActive]}>
                                {s === 'all' ? '🔭 All' : `${s === 'not_started' ? '⏳' : s === 'in_progress' ? '🚀' : '✅'} ${taskStatusLabels[s]}`}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {/* Tasks */}
            {showMap ? (
                <View style={styles.mapContainer}>
                    <LeafletMap
                        initialRegion={{
                            latitude: 28.6139,
                            longitude: 77.209,
                        }}
                        markers={filtered.map(t => {
                            const cCat = CATEGORY_CONFIG[t.complaint?.category] || CATEGORY_CONFIG['other'] || { icon: '📋' };
                            return {
                                id: t.id,
                                latitude: t.complaint?.latitude || 28.6139,
                                longitude: t.complaint?.longitude || 77.209,
                                title: `${cCat.icon} ${t.complaint?.address || 'Location'}`,
                                category: t.complaint?.category || 'other'
                            };
                        })}
                        onMarkerPress={(m) => router.push(`/(worker)/task/${m.id}`)}
                    />
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item: task }) => {
                        const cat = CATEGORY_CONFIG[task.complaint?.category] || CATEGORY_CONFIG['other'] || { label: 'Other', icon: '📋', color: '#6B7280' };
                        const pColor = priorityColors[task.priority];
                        return (
                            <View style={styles.taskCard}>
                                <View style={styles.taskHeader}>
                                    <View style={[styles.priorityBadge, { backgroundColor: pColor.bg }]}>
                                        <Text style={[styles.priorityText, { color: pColor.text }]}>{task.priority.toUpperCase()} PRIORITY</Text>
                                    </View>
                                    <View style={[styles.statusBadge, {
                                        backgroundColor: task.status === 'completed' ? Colors.primaryLight
                                            : task.status === 'in_progress' ? Colors.saffronLight
                                                : Colors.muted,
                                    }]}>
                                        <Text style={[styles.statusBadgeText, {
                                            color: task.status === 'completed' ? Colors.primary
                                                : task.status === 'in_progress' ? Colors.saffronDark
                                                    : Colors.mutedForeground,
                                        }]}>{taskStatusLabels[task.status]}</Text>
                                    </View>
                                </View>
                                <Text style={styles.complaintNum}>{task.complaint.complaintNumber}</Text>
                                <Text style={styles.categoryLabel}>{cat.icon} {cat.label}</Text>
                                <View style={styles.addressRow}>
                                    <Ionicons name="location-outline" size={14} color={Colors.mutedForeground} />
                                    <Text style={styles.addressText} numberOfLines={1}>{task.complaint.address}</Text>
                                </View>
                                <Text style={styles.assignedAt}>Assigned {timeAgo(task.assignedAt)}</Text>
                                <View style={styles.taskButtons}>
                                    <Pressable style={styles.navigateBtn}>
                                        <Ionicons name="navigate" size={16} color={Colors.blueAccent} />
                                        <Text style={styles.navigateBtnText}>Navigate</Text>
                                    </Pressable>
                                    <Pressable
                                        style={styles.viewDetailBtn}
                                        onPress={() => router.push(`/(worker)/task/${task.id}`)}
                                    >
                                        <Ionicons name="eye" size={16} color={Colors.white} />
                                        <Text style={styles.viewDetailBtnText}>View Details</Text>
                                    </Pressable>
                                </View>
                            </View>
                        );
                    }}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyEmoji}>✅</Text>
                            <Text style={styles.emptyText}>No tasks in this category</Text>
                        </View>
                    }
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
    },
    headerSubtitle: {
        fontSize: 14,
        color: Colors.mutedForeground,
    },
    headerButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    mapToggle: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: Colors.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.primary + '33',
    },
    mapToggleActive: {
        backgroundColor: Colors.primary,
    },
    mapContainer: {
        flex: 1,
        marginHorizontal: 20,
        marginBottom: 20,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    bellButton: {
        padding: 8,
        position: 'relative',
    },
    badge: {
        position: 'absolute',
        top: 4,
        right: 4,
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: Colors.saffron,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeText: {
        fontSize: 9,
        fontWeight: '700',
        color: Colors.white,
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
        fontSize: 9,
        fontWeight: '700',
    },
    chipsContainer: {
        marginBottom: 12,
    },
    chipsContent: {
        paddingHorizontal: 20,
        paddingVertical: 4, // Added vertical padding
        alignItems: 'center',
        gap: 8,
    },
    chip: {
        paddingHorizontal: 16,
        paddingVertical: 10, // Switched to padding for flexibility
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
    taskCard: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
    },
    taskHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    priorityBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 100,
    },
    priorityText: {
        fontSize: 9,
        fontWeight: '800',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 100,
    },
    statusBadgeText: {
        fontSize: 9,
        fontWeight: '700',
    },
    complaintNum: {
        fontFamily: 'monospace',
        fontSize: 12,
        color: Colors.mutedForeground,
        marginBottom: 4,
    },
    categoryLabel: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 4,
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 4,
    },
    addressText: {
        fontSize: 14,
        color: Colors.mutedForeground,
        flex: 1,
    },
    assignedAt: {
        fontSize: 12,
        color: Colors.mutedForeground,
        marginBottom: 12,
    },
    taskButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    navigateBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        backgroundColor: Colors.blueAccentLight,
        borderRadius: 10,
    },
    navigateBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.blueAccent,
    },
    viewDetailBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        backgroundColor: Colors.primary,
        borderRadius: 10,
    },
    viewDetailBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.white,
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
    },
});
