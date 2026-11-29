import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Modal } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { useAppStore } from '../../../src/store/appStore';
import { CATEGORY_CONFIG, TaskStatus, ComplaintStatus, STATUS_CONFIG } from '../../../src/types';
import { formatDate } from '../../../src/utils/formatters';
import { Colors } from '../../../src/constants/colors';
import { Alert } from 'react-native';

const statusSteps: ComplaintStatus[] = ['pending', 'verified', 'assigned', 'in_progress', 'resolved'];
const stepIcons: Record<string, string> = {
    pending: '📝', verified: '✅', assigned: '📋', in_progress: '🔧', resolved: '🎉',
};

const taskStatusLabels: Record<TaskStatus, string> = { not_started: 'Not Started', in_progress: 'In Progress', completed: 'Completed' };

export default function WorkerTaskDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const tasks = useAppStore((s) => s.workerTasks);
    const updateTaskStatus = useAppStore((s) => s.updateTaskStatus);
    const task = tasks.find((t) => t.id === id);
    const [showStatusSheet, setShowStatusSheet] = useState(false);
    const [notes, setNotes] = useState('');
    const [updating, setUpdating] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState<TaskStatus | null>(null);
    const [photoUri, setPhotoUri] = useState<string | null>(null);

    if (!task) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.notFound}>
                    <Text style={styles.notFoundText}>Task not found</Text>
                    <Pressable onPress={() => router.back()} style={styles.outlineButton}>
                        <Text style={styles.outlineButtonText}>Go Back</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const cat = CATEGORY_CONFIG[task.complaint?.category] || CATEGORY_CONFIG['other'] || { label: 'Other', icon: '📋', color: '#6B7280' };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
        });

        if (!result.canceled) {
            setPhotoUri(result.assets[0].uri);
        }
    };

    const handleStatusSubmit = async () => {
        if (!selectedStatus) return;
        setUpdating(true);
        const success = await updateTaskStatus(task.id, selectedStatus, notes, photoUri || undefined);
        setUpdating(false);
        
        if (success) {
            setShowStatusSheet(false);
            Alert.alert('Status updated!', `Task marked as ${taskStatusLabels[selectedStatus]}`);
        } else {
            Alert.alert('Error', 'Failed to update task status or upload photo.');
        }
    };

    const handleNavigate = () => {
        const { latitude, longitude } = task.complaint;
        const url = `http://maps.google.com/maps?daddr=${latitude},${longitude}`;
        Linking.openURL(url);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.headerRow}>
                    <Pressable onPress={() => router.back()}>
                        <Ionicons name="arrow-back" size={24} color={Colors.mutedForeground} />
                    </Pressable>
                    <Text style={styles.headerTitle}>{task.complaint.complaintNumber}</Text>
                </View>

                <Image source={{ uri: task.complaint.photoUrl }} style={styles.heroImage} contentFit="cover" />

                <View style={styles.content}>
                    {/* Status Timeline */}
                    <View style={styles.timelineBox}>
                        <Text style={styles.sectionTitle}>Task Progress</Text>
                        <View style={styles.timelineContainer}>
                            <View style={styles.timelineTrack} />
                            <View style={[
                                styles.timelineProgress,
                                { width: `${(statusSteps.indexOf(task.complaint.status) / (statusSteps.length - 1)) * 100}%` }
                            ]} />
                            <View style={styles.timelineRow}>
                                {statusSteps.map((step, i) => {
                                    const currentIdx = statusSteps.indexOf(task.complaint.status);
                                    const isCompleted = i <= currentIdx;
                                    const isCurrent = i === currentIdx;
                                    return (
                                        <View key={step} style={styles.timelineStep}>
                                            <View style={[
                                                styles.timelineCircle,
                                                isCompleted && styles.timelineCircleCompleted,
                                                isCurrent && styles.timelineCircleCurrent,
                                            ]}>
                                                <Text style={{ fontSize: 13 }}>{stepIcons[step]}</Text>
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

                    <View style={styles.detailsCard}>
                        <View style={styles.catRow}>
                            <Text style={{ fontSize: 18 }}>{cat.icon}</Text>
                            <Text style={styles.catLabel}>{cat.label}</Text>
                        </View>
                        <View style={styles.infoSection}>
                            <View style={styles.infoRow}>
                                <Ionicons name="location-outline" size={16} color={Colors.mutedForeground} />
                                <Text style={styles.infoText}>{task.complaint.address}</Text>
                            </View>
                            <View style={styles.infoRow}>
                                <Ionicons name="time-outline" size={16} color={Colors.mutedForeground} />
                                <Text style={styles.infoText}>Reported {formatDate(task.complaint.createdAt)}</Text>
                            </View>
                        </View>
                        {task.complaint.description && (
                            <Text style={styles.description}>{task.complaint.description}</Text>
                        )}
                        <Text style={styles.reportedBy}>Reported by: Anonymous Citizen</Text>
                    </View>

                    <Pressable
                        style={styles.navigateBtn}
                        onPress={handleNavigate}
                    >
                        <Ionicons name="navigate" size={16} color={Colors.blueAccent} />
                        <Text style={styles.navigateBtnText}>Navigate to Location</Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            setSelectedStatus(task.status);
                            setPhotoUri(null);
                            setNotes('');
                            setShowStatusSheet(true);
                        }}
                        style={styles.updateStatusBtn}
                    >
                        <Text style={styles.updateStatusBtnText}>Update Status</Text>
                    </Pressable>
                </View>
            </ScrollView>

            {/* Status Update Modal */}
            <Modal
                visible={showStatusSheet}
                transparent
                animationType="slide"
                onRequestClose={() => setShowStatusSheet(false)}
            >
                <View style={styles.modalOverlay}>
                    <Pressable style={styles.modalBackdrop} onPress={() => setShowStatusSheet(false)} />
                    <View style={styles.modalSheet}>
                        <Text style={styles.modalTitle}>Update Task Status</Text>
                        <View style={styles.statusOptions}>
                            {(['not_started', 'in_progress', 'completed'] as TaskStatus[]).map((s) => (
                                <Pressable
                                    key={s}
                                    onPress={() => setSelectedStatus(s)}
                                    disabled={updating}
                                    style={[
                                        styles.statusOption,
                                        selectedStatus === s && styles.statusOptionActive,
                                    ]}
                                >
                                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                        <Text style={{ fontSize: 18 }}>
                                            {s === 'not_started' ? '🔵' : s === 'in_progress' ? '🟡' : '✅'}
                                        </Text>
                                        <Text style={styles.statusOptionText}>{taskStatusLabels[s]}</Text>
                                    </View>
                                    {((s === 'in_progress' || s === 'completed') && selectedStatus === s) ? (
                                        <Pressable onPress={pickImage} style={styles.photoUploadBtn} hitSlop={10}>
                                            <Ionicons name="camera" size={16} color={Colors.primary} />
                                            <Text style={styles.photoUploadBtnText}>
                                                {photoUri ? 'Change' : (s === 'in_progress' ? '+ progress photo' : '+ proof photo')}
                                            </Text>
                                        </Pressable>
                                    ) : (s === 'in_progress' || s === 'completed') ? (
                                        <Text style={styles.statusHint}>
                                            {s === 'in_progress' ? '+ progress photo' : '+ proof photo'}
                                        </Text>
                                    ) : null}
                                </Pressable>
                            ))}
                        </View>

                        {photoUri && (
                            <View style={styles.previewContainer}>
                                <Image source={{ uri: photoUri }} style={styles.previewImage} contentFit="cover" />
                                <Pressable style={styles.removePhotoBtn} onPress={() => setPhotoUri(null)} hitSlop={10}>
                                    <Ionicons name="close" size={20} color={Colors.black} />
                                </Pressable>
                            </View>
                        )}

                        <TextInput
                            value={notes}
                            onChangeText={setNotes}
                            placeholder="Add notes (optional)..."
                            placeholderTextColor={Colors.mutedForeground}
                            style={styles.notesInput}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                        />
                        <View style={styles.modalActionButtons}>
                            <Pressable
                                onPress={() => setShowStatusSheet(false)}
                                style={[styles.actionBtn, styles.cancelBtnMod]}
                            >
                                <Text style={styles.cancelBtnText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                onPress={handleStatusSubmit}
                                style={[styles.actionBtn, styles.submitBtn, (!selectedStatus || updating) && styles.submitBtnDisabled]}
                                disabled={!selectedStatus || updating}
                            >
                                <Text style={styles.submitBtnText}>{updating ? 'Updating...' : 'Submit'}</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 16,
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
    content: {
        paddingHorizontal: 20,
        paddingTop: 20,
        gap: 16,
        paddingBottom: 100,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 12,
    },
    timelineBox: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        padding: 16,
    },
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
        width: 34,
        height: 34,
        borderRadius: 17,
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
        fontSize: 9,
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
    // Details Card
    detailsCard: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 14,
        padding: 16,
    },
    catRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    catLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.foreground,
    },
    infoSection: {
        gap: 8,
        marginBottom: 12,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    infoText: {
        fontSize: 14,
        color: Colors.mutedForeground,
    },
    description: {
        fontSize: 14,
        color: Colors.mutedForeground,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        paddingTop: 12,
        marginBottom: 8,
        lineHeight: 20,
    },
    reportedBy: {
        fontSize: 12,
        color: Colors.mutedForeground,
    },
    navigateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        backgroundColor: Colors.blueAccentLight,
        borderRadius: 14,
    },
    navigateBtnText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.blueAccent,
    },
    updateStatusBtn: {
        height: 56,
        backgroundColor: Colors.primary,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    updateStatusBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.white,
    },
    // Modal
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalSheet: {
        backgroundColor: Colors.card,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 24,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 16,
    },
    statusOptions: {
        gap: 12,
        marginBottom: 16,
    },
    statusOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    statusOptionActive: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primaryLight,
    },
    statusOptionText: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: Colors.foreground,
    },
    statusHint: {
        fontSize: 12,
        color: Colors.mutedForeground,
    },
    notesInput: {
        backgroundColor: Colors.muted,
        borderRadius: 10,
        padding: 12,
        fontSize: 14,
        color: Colors.foreground,
        marginBottom: 16,
        minHeight: 80,
    },
    cancelBtn: {
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelBtnText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.foreground,
    },
    photoUploadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: '#E8F5E9',
        borderRadius: 8,
    },
    photoUploadBtnText: {
        fontSize: 12,
        color: Colors.primary,
        fontWeight: '700',
    },
    previewContainer: {
        position: 'relative',
        marginBottom: 16,
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.border,
        height: 140,
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    removePhotoBtn: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(255,255,255,0.8)',
        borderRadius: 16,
        padding: 4,
    },
    modalActionButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    actionBtn: {
        flex: 1,
        height: 52,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelBtnMod: {
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: 'transparent',
    },
    submitBtn: {
        backgroundColor: Colors.primary,
    },
    submitBtnDisabled: {
        opacity: 0.6,
    },
    submitBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.white,
    },
    // shared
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
