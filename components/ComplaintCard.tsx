import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Complaint, CATEGORY_CONFIG, STATUS_CONFIG } from '../src/types';
import { timeAgo } from '../src/utils/formatters';
import { useAppStore } from '../src/store/appStore';
import { useAuthStore } from '../src/store/authStore';
import { Colors } from '../src/constants/colors';

interface Props {
    complaint: Complaint;
    onPress?: () => void;
    showUpvote?: boolean;
}

export default function ComplaintCard({ complaint, onPress, showUpvote = true }: Props) {
    const toggleUpvote = useAppStore((s) => s.toggleUpvote);
    const user = useAuthStore((s) => s.user);
    const cat = CATEGORY_CONFIG[complaint.category] || CATEGORY_CONFIG['other'] || { label: 'Other', icon: '📋', color: '#6B7280' };
    const status = STATUS_CONFIG[complaint.status] || STATUS_CONFIG['pending'] || { label: 'Pending', bgColor: '#FEF3C7', textColor: '#92400E' };

    return (
        <Pressable onPress={onPress} style={styles.card}>
            <View style={styles.imageContainer}>
                <Image source={{ uri: complaint.photoUrl }} style={styles.image} contentFit="cover" />
                <View style={styles.categoryBadge}>
                    <Text style={styles.categoryText}>{cat.icon} {cat.label.toUpperCase()}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: status.bgColor }]}>
                    <Text style={[styles.statusText, { color: status.textColor }]}>{status.label.toUpperCase()}</Text>
                </View>
            </View>
            <View style={styles.content}>
                <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={2}>
                        {complaint.description?.slice(0, 60) || `${cat.label} Issue`}
                    </Text>
                    <Text style={styles.timeText}>{timeAgo(complaint.createdAt)}</Text>
                </View>
                {complaint.description && (
                    <Text style={styles.description} numberOfLines={2}>{complaint.description}</Text>
                )}
                <View style={styles.footer}>
                    <View style={styles.addressRow}>
                        <Ionicons name="location-outline" size={14} color={Colors.mutedForeground} />
                        <Text style={styles.address} numberOfLines={1}>{complaint.address}</Text>
                    </View>
                    {showUpvote && (
                        <Pressable
                            onPress={(e) => {
                                e.stopPropagation?.();
                                if (user?.id) toggleUpvote(complaint.id, user.id);
                            }}
                            style={[
                                styles.upvoteBtn,
                                complaint.isUpvoted
                                    ? { backgroundColor: Colors.primary }
                                    : { backgroundColor: Colors.primaryLight },
                            ]}
                        >
                            <Ionicons
                                name="thumbs-up"
                                size={14}
                                color={complaint.isUpvoted ? Colors.white : Colors.primary}
                            />
                            <Text
                                style={[
                                    styles.upvoteText,
                                    { color: complaint.isUpvoted ? Colors.white : Colors.primary },
                                ]}
                            >
                                {complaint.upvoteCount}
                            </Text>
                        </Pressable>
                    )}
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        overflow: 'hidden',
        marginBottom: 16,
    },
    imageContainer: {
        position: 'relative',
    },
    image: {
        width: '100%',
        height: 180,
    },
    categoryBadge: {
        position: 'absolute',
        top: 12,
        left: 12,
        backgroundColor: 'rgba(255,255,255,0.9)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 100,
    },
    categoryText: {
        fontSize: 11,
        fontWeight: '700',
    },
    statusBadge: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 100,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
    },
    content: {
        padding: 16,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: 4,
    },
    title: {
        flex: 1,
        fontWeight: '700',
        fontSize: 15,
        color: Colors.foreground,
    },
    timeText: {
        fontSize: 12,
        color: Colors.mutedForeground,
    },
    description: {
        fontSize: 13,
        color: Colors.mutedForeground,
        marginBottom: 12,
        lineHeight: 18,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        flex: 1,
    },
    address: {
        fontSize: 13,
        color: Colors.mutedForeground,
        flex: 1,
    },
    upvoteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 100,
    },
    upvoteText: {
        fontSize: 13,
        fontWeight: '600',
    },
});
