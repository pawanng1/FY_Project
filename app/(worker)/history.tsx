import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/appStore';
import { CATEGORY_CONFIG } from '../../src/types';
import { formatDate } from '../../src/utils/formatters';
import { Colors } from '../../src/constants/colors';

export default function WorkerHistoryScreen() {
    const tasks = useAppStore((s) => s.workerTasks);
    const completed = tasks.filter((t) => t.status === 'completed');

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Text style={styles.title}>Completed Tasks</Text>
            <Text style={styles.subtitle}>{completed.length} tasks completed</Text>

            {completed.length === 0 ? (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyEmoji}>📋</Text>
                    <Text style={styles.emptyText}>No completed tasks yet</Text>
                </View>
            ) : (
                <FlatList
                    data={completed}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item: task }) => {
                        const cat = CATEGORY_CONFIG[task.complaint?.category] || CATEGORY_CONFIG['other'] || { label: 'Other', icon: '📋', color: '#6B7280' };
                        return (
                            <View style={styles.taskCard}>
                                <View style={styles.taskHeader}>
                                    <Text style={styles.complaintNum}>{task.complaint.complaintNumber}</Text>
                                    <View style={styles.completedBadge}>
                                        <Text style={styles.completedText}>Completed</Text>
                                    </View>
                                </View>
                                <Text style={styles.categoryLabel}>{cat.icon} {cat.label}</Text>
                                <Text style={styles.address}>{task.complaint.address}</Text>
                                {task.completedAt && (
                                    <Text style={styles.completedDate}>Completed: {formatDate(task.completedAt)}</Text>
                                )}
                                {task.notes && (
                                    <Text style={styles.notes}>Notes: {task.notes}</Text>
                                )}
                            </View>
                        );
                    }}
                    contentContainerStyle={styles.listContent}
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
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
        paddingHorizontal: 20,
        paddingTop: 16,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.mutedForeground,
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    emptyEmoji: {
        fontSize: 40,
    },
    emptyText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.mutedForeground,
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
        alignItems: 'center',
        marginBottom: 8,
    },
    complaintNum: {
        fontFamily: 'monospace',
        fontSize: 12,
        color: Colors.mutedForeground,
    },
    completedBadge: {
        backgroundColor: Colors.primaryLight,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 100,
    },
    completedText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
    },
    categoryLabel: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 4,
    },
    address: {
        fontSize: 14,
        color: Colors.mutedForeground,
        marginBottom: 4,
    },
    completedDate: {
        fontSize: 12,
        color: Colors.mutedForeground,
        marginTop: 4,
    },
    notes: {
        fontSize: 12,
        color: Colors.mutedForeground,
        marginTop: 2,
    },
});
