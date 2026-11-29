import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useAuthStore } from '../../src/store/authStore';
import { useAppStore } from '../../src/store/appStore';
import { ComplaintCategory, CATEGORY_CONFIG } from '../../src/types';
import { Colors } from '../../src/constants/colors';
import LeafletMap from '../../components/LeafletMap';

// Category definition is in src/types/index.ts


type Step = 'capture' | 'review' | 'success';

export default function ReportIssueScreen() {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const addComplaint = useAppStore((s) => s.addComplaint);
    const [step, setStep] = useState<Step>('capture');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [category, setCategory] = useState<ComplaintCategory>('pothole');
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [complaintNumber, setComplaintNumber] = useState('');
    const [address, setAddress] = useState('Fetching location...');
    const [coordinates, setCoordinates] = useState({ latitude: 28.6139, longitude: 77.209 });



    useFocusEffect(
        useCallback(() => {
            setStep('capture');
            setImagePreview(null);
            setCategory('pothole');
            setDescription('');
            setSubmitting(false);
            setAddress('Fetching location...');
        }, [])
    );

    const handleCameraAndLocation = async (useCamera: boolean) => {
        try {
            // Get Image first for fast UI response
            let imageResult;
            if (useCamera) {
                const { status: camStatus } = await ImagePicker.requestCameraPermissionsAsync();
                if (camStatus !== 'granted') {
                    Alert.alert('Permission Denied', 'Camera permission is required.');
                    return;
                }
                imageResult = await ImagePicker.launchCameraAsync({
                    mediaTypes: ['images'],
                    allowsEditing: true,
                    aspect: [4, 3],
                    quality: 0.5,
                });
            } else {
                const { status: libStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (libStatus !== 'granted') {
                    Alert.alert('Permission Denied', 'Gallery permission is required.');
                    return;
                }
                imageResult = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                    allowsEditing: true,
                    aspect: [4, 3],
                    quality: 0.5,
                });
            }

            if (!imageResult || imageResult.canceled || !imageResult.assets || imageResult.assets.length === 0) {
                return;
            }

            const asset = imageResult.assets[0];
            const uri = asset.uri;
            setImagePreview(uri);
            setStep('review');

            // Then Get Location asynchronously
            try {
                const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
                if (locStatus === 'granted') {
                    const loc = await Location.getCurrentPositionAsync({});
                    setCoordinates({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
                    const geocode = await Location.reverseGeocodeAsync(loc.coords);
                    if (geocode.length > 0) {
                        const addr = geocode[0];
                        setAddress(`${addr.name || addr.street}, ${addr.city || addr.subregion}`);
                    } else {
                        setAddress('Location found');
                    }
                } else {
                    setAddress('Location permission denied');
                }
            } catch (e) {
                setAddress('Location found');
            }
        } catch (error) {
            console.error('Media/Location Error:', error);
            Alert.alert('Error', 'Failed to capture image.');
        }
    };


    // handleCapture is replaced by handleCameraAndLocation

    const handleSubmit = async () => {
        if (!user) {
            Alert.alert('Error', 'You must be logged in to report an issue.');
            return;
        }
        setSubmitting(true);
        const num = `CMP-2026-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`;
        
        const success = await addComplaint({
            id: `c-${Date.now()}`,
            complaintNumber: num,
            citizenId: user.id,
            category,
            description,
            photoUrl: imagePreview!,
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
            address: address,
            status: 'pending',
            upvoteCount: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        });
        
        setSubmitting(false);
        if (success) {
            setComplaintNumber(num);
            setStep('success');
        } else {
            Alert.alert('Upload Failed', 'There was an error uploading your report. Please try again.');
        }
    };

    // Success Step
    if (step === 'success') {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.successContainer}>
                    <View style={styles.successIcon}>
                        <Ionicons name="checkmark-circle" size={48} color={Colors.white} />
                    </View>
                    <Text style={styles.successTitle}>Complaint Submitted!</Text>
                    <Text style={styles.successSubtitle}>Your complaint has been registered</Text>
                    <Text style={styles.complaintNumber}>{complaintNumber}</Text>
                    <View style={styles.successButtons}>
                        <Pressable
                            style={styles.outlineButton}
                            onPress={() => router.push('/(citizen)/my-complaints')}
                        >
                            <Text style={styles.outlineButtonText}>View Complaints</Text>
                        </Pressable>
                        <Pressable
                            style={styles.primaryButton}
                            onPress={() => router.push('/(citizen)/')}
                        >
                            <Text style={styles.primaryButtonText}>Go Home</Text>
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    // Review Step
    if (step === 'review' && imagePreview) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScrollView showsVerticalScrollIndicator={false}>
                    <View style={styles.headerRow}>
                        <Pressable onPress={() => setStep('capture')}>
                            <Ionicons name="arrow-back" size={24} color={Colors.mutedForeground} />
                        </Pressable>
                        <Text style={styles.headerTitle}>Review Report</Text>
                    </View>

                    <Image source={{ uri: imagePreview }} style={styles.reviewImage} contentFit="cover" />

                    {/* Category Selection */}
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Select Issue Category</Text>
                    </View>
                    <View style={styles.categoryGrid}>
                        {Object.entries(CATEGORY_CONFIG).map(([key, val]) => (
                            <Pressable
                                key={key}
                                onPress={() => setCategory(key as ComplaintCategory)}
                                style={[
                                    styles.categoryOption,
                                    category === key && styles.categoryOptionActive
                                ]}
                            >
                                <View style={styles.categoryIconRow}>
                                    <View style={[styles.categoryIconCircle, { backgroundColor: category === key ? Colors.primary : Colors.muted }]}>
                                        <Text style={{ fontSize: 16 }}>{val.icon}</Text>
                                    </View>
                                    <Text style={[styles.categoryOptionLabel, category === key && styles.categoryOptionLabelActive]}>
                                        {val.label}
                                    </Text>
                                </View>
                                {category === key && (
                                    <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                                )}
                            </Pressable>
                        ))}
                    </View>

                    {/* Map Preview */}
                    <View style={styles.mapContainer}>
                        <LeafletMap
                            initialRegion={{
                                latitude: coordinates.latitude,
                                longitude: coordinates.longitude,
                            }}
                            markers={[{
                                id: 'current_issue',
                                latitude: coordinates.latitude,
                                longitude: coordinates.longitude,
                                title: (CATEGORY_CONFIG[category] || { label: 'Issue' }).label,
                                category: category
                            }]}
                            style={{ height: 200, width: '100%', borderRadius: 14 }}
                        />
                    </View>

                    {/* Location Info */}
                    <View style={styles.locationRow}>
                        <View style={styles.locationIcon}>
                            <Ionicons name="location" size={20} color={Colors.blueAccent} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.locationTitle}>Detected Location</Text>
                            <Text style={styles.locationAddress}>{address}</Text>
                            <Text style={{ fontSize: 11, color: Colors.mutedForeground, marginTop: 4 }}>
                                {coordinates.latitude.toFixed(5)}, {coordinates.longitude.toFixed(5)}
                            </Text>
                        </View>
                    </View>

                    {/* Description */}
                    <View style={styles.descriptionSection}>
                        <View style={styles.descriptionHeader}>
                            <Text style={styles.descriptionLabel}>Issue Description</Text>
                            <Text style={styles.optional}>Optional</Text>
                        </View>
                        <TextInput
                            value={description}
                            onChangeText={(text) => setDescription(text.slice(0, 500))}
                            placeholder="Add more details about the issue..."
                            placeholderTextColor={Colors.mutedForeground}
                            style={styles.descriptionInput}
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                        />
                        <Text style={styles.charCount}>{description.length}/500</Text>
                    </View>

                    <Pressable
                        onPress={handleSubmit}
                        disabled={submitting}
                        style={[styles.submitButton, submitting && { opacity: 0.6 }]}
                    >
                        {submitting ? (
                            <Text style={styles.submitButtonText}>Submitting...</Text>
                        ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name="send" size={20} color={Colors.white} />
                                <Text style={styles.submitButtonText}>Submit Report</Text>
                            </View>
                        )}
                    </Pressable>
                    <View style={{ height: 32 }} />
                </ScrollView>
            </SafeAreaView>
        );
    }

    // Capture Step
    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.headerRow}>
                <Pressable onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.mutedForeground} />
                </Pressable>
                <Text style={styles.headerTitle}>Report an Issue</Text>
            </View>

            <View style={styles.captureBox}>
                <Ionicons name="camera" size={64} color={Colors.mutedForeground} />
                <Text style={styles.captureTitle}>Take a Photo</Text>
                <Text style={styles.captureSubtitle}>Point your camera at the civic issue</Text>
                <View style={styles.captureButtons}>
                    <Pressable onPress={() => handleCameraAndLocation(true)} style={styles.primaryButton}>
                        <Ionicons name="camera" size={20} color={Colors.white} />
                        <Text style={styles.primaryButtonText}>Use Camera</Text>
                    </Pressable>
                    <Pressable onPress={() => handleCameraAndLocation(false)} style={styles.outlineButton}>
                        <Text style={styles.outlineButtonText}>Upload Photo</Text>
                    </Pressable>
                </View>
            </View>

            <View style={styles.locationHint}>
                <Ionicons name="location-outline" size={16} color={Colors.mutedForeground} />
                <Text style={styles.locationHintText}>Location will be captured automatically</Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        paddingHorizontal: 20,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingTop: 12,
        paddingBottom: 24,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
    },
    // Capture Step
    captureBox: {
        backgroundColor: Colors.card,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: Colors.border,
        borderRadius: 20,
        padding: 32,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 280,
        marginBottom: 16,
    },
    captureTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.foreground,
        marginTop: 16,
        marginBottom: 4,
    },
    captureSubtitle: {
        fontSize: 14,
        color: Colors.mutedForeground,
        marginBottom: 24,
        textAlign: 'center',
    },
    captureButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    locationHint: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    locationHintText: {
        fontSize: 14,
        color: Colors.mutedForeground,
    },
    // Review Step
    reviewImage: {
        width: '100%',
        height: 220,
        borderRadius: 14,
        marginBottom: 24,
    },
    sectionHeader: {
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.foreground,
    },
    mapContainer: {
        height: 200,
        marginBottom: 20,
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    categoryGrid: {
        marginBottom: 24,
        gap: 8,
    },
    categoryOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: Colors.border,
        backgroundColor: Colors.card,
    },
    categoryOptionActive: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primaryLight,
    },
    categoryIconRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    categoryIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    categoryOptionLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.foreground,
    },
    categoryOptionLabelActive: {
        color: Colors.primary,
        fontWeight: '700',
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        marginBottom: 16,
    },
    locationIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: Colors.blueAccentLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.foreground,
    },
    locationAddress: {
        fontSize: 13,
        color: Colors.mutedForeground,
    },
    descriptionSection: {
        marginBottom: 24,
    },
    descriptionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    descriptionLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.foreground,
    },
    optional: {
        fontSize: 12,
        color: Colors.mutedForeground,
    },
    descriptionInput: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 10,
        padding: 12,
        fontSize: 14,
        color: Colors.foreground,
        minHeight: 100,
    },
    charCount: {
        fontSize: 12,
        color: Colors.mutedForeground,
        textAlign: 'right',
        marginTop: 4,
    },
    submitButton: {
        height: 56,
        backgroundColor: Colors.primary,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.white,
    },
    // Success Step
    successContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    successIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.foreground,
        marginBottom: 8,
    },
    successSubtitle: {
        fontSize: 15,
        color: Colors.mutedForeground,
        marginBottom: 4,
    },
    complaintNumber: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.primary,
        fontFamily: 'monospace',
        marginBottom: 32,
    },
    successButtons: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    // Shared buttons
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        flex: 1,
        height: 48,
        backgroundColor: Colors.primary,
        borderRadius: 14,
    },
    primaryButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.white,
    },
    outlineButton: {
        flex: 1,
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.border,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.card,
    },
    outlineButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.foreground,
    },
});
