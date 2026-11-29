import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../../../src/store/appStore';
import { useAuthStore } from '../../../src/store/authStore';
import { CATEGORY_CONFIG, STATUS_CONFIG, ComplaintStatus } from '../../../src/types';
import { timeAgo, formatDate } from '../../../src/utils/formatters';
import { Colors } from '../../../src/constants/colors';

const statusSteps: ComplaintStatus[] = ['pending', 'verified', 'assigned', 'in_progress', 'resolved'];
const stepIcons: Record<string, string> = {
    pending: '📝', verified: '✅', assigned: '📋', in_progress: '🔧', resolved: '🎉',
};

export default function ComplaintDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const complaints = useAppStore((s) => s.complaints);
    const fetchComplaints = useAppStore((s) => s.fetchComplaints);
    const toggleUpvote = useAppStore((s) => s.toggleUpvote);
    const complaint = complaints.find((c) => c.id === id);

    useEffect(() => {
        if (complaints.length === 0 && user?.id) {
            fetchComplaints(user.id);
        }
    }, [user?.id]);

    if (!complaint) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.notFound}>
                    <Text style={styles.notFoundText}>Complaint not found</Text>
                    <Pressable onPress={() => router.back()} style={styles.outlineButton}>
                        <Text style={styles.outlineButtonText}>Go Back</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const cat = CATEGORY_CONFIG[complaint.category] || CATEGORY_CONFIG['other'] || { label: 'Other', icon: '📋', color: '#6B7280' };
    const currentStepIndex = statusSteps.indexOf(complaint.status);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <Pressable onPress={() => router.back()}>
                            <Ionicons name="arrow-back" size={24} color={Colors.mutedForeground} />
                        </Pressable>
                        <Text style={styles.headerTitle}>#{complaint.complaintNumber}</Text>
                    </View>
                </View>

                {/* Hero Image */}
                <Image source={{ uri: complaint.photoUrl }} style={styles.heroImage} contentFit="cover" />

                {/* Status Timeline */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Status Timeline</Text>
                    <View style={styles.timelineContainer}>
                        {/* Background Line */}
                        <View style={styles.timelineTrack} />
                        {/* Progress Line */}
                        <View style={[
                            styles.timelineProgress,
                            { width: `${(currentStepIndex / (statusSteps.length - 1)) * 100}%` }
                        ]} />

                        <View style={styles.timelineRow}>
                            {statusSteps.map((step, i) => {
                                const isCompleted = i <= currentStepIndex;
                                const isCurrent = i === currentStepIndex;
                                return (
                                    <View key={step} style={styles.timelineStep}>
                                        <View style={[
                                            styles.timelineCircle,
                                            isCompleted && styles.timelineCircleCompleted,
                                            isCurrent && styles.timelineCircleCurrent,
                                        ]}>
                                            <Text style={{ fontSize: 14 }}>{stepIcons[step]}</Text>
                                        </View>
                                        <Text style={[
                                            styles.timelineLabel,
                                            isCompleted && styles.timelineLabelCompleted,
                                            isCurrent && styles.timelineLabelCurrent,
                                        ]}>
                                            {STATUS_CONFIG[step].label}
                                        </Text>
                                    </View>
                                );
                            })}
                        </View>
                    </View>
                </View>

                {/* Details */}
                <View style={styles.section}>
                    <View style={styles.detailsCard}>
                        <View style={styles.detailsHeader}>
                            <View style={styles.catRow}>
                                <Text style={{ fontSize: 18 }}>{cat.icon}</Text>
                                <Text style={styles.catLabel}>{cat.label}</Text>
                            </View>
                            <View style={[styles.statusChip, { backgroundColor: STATUS_CONFIG[complaint.status].bgColor }]}>
                                <Text style={[styles.statusChipText, { color: STATUS_CONFIG[complaint.status].textColor }]}>
                                    {STATUS_CONFIG[complaint.status].label}
                                </Text>
                            </View>
                        </View>

                        {complaint.description && (
                            <Text style={styles.description}>{complaint.description}</Text>
                        )}

                        <View style={styles.infoRow}>
                            <Ionicons name="location-outline" size={16} color={Colors.mutedForeground} />
                            <Text style={styles.infoText}>{complaint.address}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Ionicons name="time-outline" size={16} color={Colors.mutedForeground} />
                            <Text style={styles.infoText}>Submitted {formatDate(complaint.createdAt)}</Text>
                        </View>


                    </View>
                </View>

                {/* Community */}
                <View style={styles.section}>
                    <View style={styles.communityCard}>
                        <View>
                            <Text style={styles.upvoteTitle}>{complaint.upvoteCount} Upvotes</Text>
                            <Text style={styles.upvoteSubtitle}>{complaint.upvoteCount} people reported this issue</Text>
                        </View>
                        <Pressable
                            onPress={() => user?.id && toggleUpvote(complaint.id, user.id)}
                            style={[
                                styles.upvoteBtn,
                                complaint.isUpvoted
                                    ? { backgroundColor: Colors.primary }
                                    : { backgroundColor: Colors.primaryLight },
                            ]}
                        >
                            <Ionicons name="thumbs-up" size={16} color={complaint.isUpvoted ? Colors.white : Colors.primary} />
                            <Text style={[styles.upvoteBtnText, { color: complaint.isUpvoted ? Colors.white : Colors.primary }]}>
                                Upvote
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* Assignment */}
                {complaint.assignedDepartment && (
                    <View style={styles.section}>
                        <View style={styles.detailsCard}>
                            <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>Assignment Details</Text>
                            <Text style={styles.infoText}>Department: {complaint.assignedDepartment}</Text>
                            {complaint.estimatedResolutionAt && (
                                <Text style={styles.infoText}>Est. Resolution: {formatDate(complaint.estimatedResolutionAt)}</Text>
                            )}
                        </View>
                    </View>
                )}

                {/* Resolution */}
                {complaint.status === 'resolved' && (
                    <View style={styles.section}>
                        <View style={[styles.detailsCard, { backgroundColor: Colors.primaryLight, borderColor: Colors.primaryMid }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                                <Text style={[styles.sectionTitle, { color: Colors.primary }]}>Resolved</Text>
                            </View>
                            {complaint.resolutionNotes && (
                                <Text style={styles.infoText}>{complaint.resolutionNotes}</Text>
                            )}
                            {complaint.resolutionProofUrl && (
                                <Image 
                                    source={{ uri: complaint.resolutionProofUrl }} 
                                    style={{ width: '100%', height: 200, borderRadius: 10, marginTop: 12 }} 
                                    contentFit="cover" 
                                />
                            )}
                        </View>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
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
        paddingBottom: 16,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.foreground,
    },
    heroImage: {
        width: '100%',
        height: 220,
    },
    section: {
        paddingHorizontal: 20,
        marginTop: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 12,
    },
    // Timeline
    timelineContainer: {
        position: 'relative',
        paddingTop: 8,
        paddingBottom: 4,
    },
    timelineTrack: {
        position: 'absolute',
        top: 24,
        left: '10%',
        right: '10%',
        height: 3,
        backgroundColor: Colors.border,
        borderRadius: 2,
    },
    timelineProgress: {
        position: 'absolute',
        top: 24,
        left: '10%',
        height: 3,
        backgroundColor: Colors.primary,
        borderRadius: 2,
        zIndex: 1,
    },
    timelineRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        zIndex: 2,
    },
    timelineStep: {
        alignItems: 'center',
        width: '20%',
    },
    timelineCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    timelineCircleCompleted: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    timelineCircleCurrent: {
        backgroundColor: Colors.white,
        borderWidth: 3,
        borderColor: Colors.primary,
    },
    timelineLabel: {
        fontSize: 10,
        color: Colors.mutedForeground,
        textAlign: 'center',
        fontWeight: '500',
    },
    timelineLabelCompleted: {
        color: Colors.primary,
        fontWeight: '700',
    },
    timelineLabelCurrent: {
        color: Colors.foreground,
        fontWeight: '800',
    },
    // Details
    detailsCard: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        padding: 16,
    },
    detailsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    catRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    catLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.foreground,
    },
    statusChip: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 100,
    },
    statusChipText: {
        fontSize: 12,
        fontWeight: '700',
    },
    description: {
        fontSize: 14,
        color: Colors.mutedForeground,
        marginBottom: 12,
        lineHeight: 20,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 4,
    },
    infoText: {
        fontSize: 14,
        color: Colors.mutedForeground,
    },

    // Community
    communityCard: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    upvoteTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.foreground,
    },
    upvoteSubtitle: {
        fontSize: 12,
        color: Colors.mutedForeground,
    },
    upvoteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 100,
    },
    upvoteBtnText: {
        fontSize: 14,
        fontWeight: '600',
    },
    // Shared
    notFound: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    notFoundText: {
        fontSize: 16,
        color: Colors.mutedForeground,
        marginBottom: 16,
    },
    outlineButton: {
        paddingHorizontal: 24,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    outlineButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.foreground,
    },
});
