import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/appStore';
import { useAuthStore } from '../../src/store/authStore';
import { timeAgo } from '../../src/utils/formatters';
import { Colors } from '../../src/constants/colors';

const typeIcons: Record<string, string> = {
    status_update: '🔄',
    assignment: '📋',
    escalation: '⚠️',
};

export default function NotificationsScreen() {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const { notifications, markNotificationRead, markAllNotificationsRead, fetchNotifications } = useAppStore();

    useEffect(() => {
        if (user?.id) {
            fetchNotifications(user.id);
        }
    }, [user?.id]);

    const myNotifs = notifications.filter((n) => n.userId === user?.id);
    const unread = myNotifs.filter((n) => !n.isRead);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Pressable onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.foreground} />
                </Pressable>
                <Text style={styles.title}>Notifications</Text>
                {unread.length > 0 && (
                    <Pressable onPress={() => user?.id && markAllNotificationsRead(user.id)} style={styles.markAllBtn}>
                        <Ionicons name="checkmark-done" size={16} color={Colors.primary} />
                        <Text style={styles.markAllText}>Mark all read</Text>
                    </Pressable>
                )}
            </View>

            {myNotifs.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="notifications-outline" size={48} color={Colors.mutedForeground} style={{ opacity: 0.3 }} />
                    <Text style={styles.emptyText}>No notifications</Text>
                </View>
            ) : (
                <FlatList
                    data={myNotifs}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <Pressable
                            onPress={() => {
                                markNotificationRead(item.id);
                                if (item.complaintId) {
                                    const path = user?.role === 'worker'
                                        ? `/(worker)/task/${item.complaintId}`
                                        : `/(citizen)/complaint/${item.complaintId}`;
                                    router.push(path as any);
                                }
                            }}
                            style={[
                                styles.notifCard,
                                !item.isRead && styles.notifCardUnread,
                            ]}
                        >
                            <Text style={styles.notifIcon}>{typeIcons[item.type] || '🔔'}</Text>
                            <View style={styles.notifContent}>
                                <View style={styles.notifTitleRow}>
                                    <Text style={styles.notifTitle}>{item.title}</Text>
                                    {!item.isRead && <View style={styles.unreadDot} />}
                                </View>
                                <Text style={styles.notifBody}>{item.body}</Text>
                                <Text style={styles.notifTime}>{timeAgo(item.createdAt)}</Text>
                            </View>
                        </Pressable>
                    )}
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
    },
    title: {
        flex: 1,
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
    },
    markAllBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    markAllText: {
        fontSize: 13,
        color: Colors.primary,
        fontWeight: '600',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.mutedForeground,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 16,
    },
    notifCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 16,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.card,
        marginBottom: 8,
    },
    notifCardUnread: {
        backgroundColor: Colors.primaryLight,
        borderColor: 'rgba(27, 94, 32, 0.2)',
    },
    notifIcon: {
        fontSize: 20,
    },
    notifContent: {
        flex: 1,
    },
    notifTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    notifTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.foreground,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.primary,
    },
    notifBody: {
        fontSize: 13,
        color: Colors.mutedForeground,
        marginTop: 2,
    },
    notifTime: {
        fontSize: 12,
        color: Colors.mutedForeground,
        marginTop: 4,
    },
});
