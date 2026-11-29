import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, FlatList } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useAppStore } from '../../src/store/appStore';
import { ComplaintCategory, CATEGORY_CONFIG } from '../../src/types';
import { Colors } from '../../src/constants/colors';
import LeafletMap from '../../components/LeafletMap';
import ComplaintCard from '../../components/ComplaintCard';

const categories: (ComplaintCategory | 'all')[] = ['all', 'pothole', 'garbage', 'broken_streetlight', 'damaged_road', 'water_leakage', 'illegal_dumping'];

export default function CitizenHomeScreen() {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const complaints = useAppStore((s) => s.complaints);
    const fetchComplaints = useAppStore((s) => s.fetchComplaints);
    const fetchNotifications = useAppStore((s) => s.fetchNotifications);
    const notifications = useAppStore((s) => s.notifications);

    useFocusEffect(
        useCallback(() => {
            if (user?.id) {
                fetchComplaints(user.id);
                fetchNotifications(user.id);
            }
        }, [user?.id, fetchComplaints, fetchNotifications])
    );
    const unreadCount = notifications.filter((n) => !n.isRead && n.userId === user?.id).length;
    const [activeCategory, setActiveCategory] = useState<ComplaintCategory | 'all'>('all');
    const [viewMode, setViewMode] = useState<'feed' | 'map'>('feed');
    const [search, setSearch] = useState('');

    const [mapRegion, setMapRegion] = useState({
        latitude: 28.6139,
        longitude: 77.2090,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
    });

    useEffect(() => {
        (async () => {
            try {
                let { status } = await Location.requestForegroundPermissionsAsync();
                if (status === 'granted') {
                    let location = await Location.getCurrentPositionAsync({});
                    setMapRegion({
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                        latitudeDelta: 0.05,
                        longitudeDelta: 0.05,
                    });
                } else if (complaints.length > 0) {
                    setMapRegion({
                        latitude: complaints[0].latitude,
                        longitude: complaints[0].longitude,
                        latitudeDelta: 0.05,
                        longitudeDelta: 0.05,
                    });
                }
            } catch (e) {
                // Ignore error, keep default/fallback
            }
        })();
    }, []);

    const filtered = complaints.filter((c) => {
        if (activeCategory !== 'all' && c.category !== activeCategory) return false;
        if (search && !c.description?.toLowerCase().includes(search.toLowerCase()) && !c.address.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
    });

    const greeting = () => {
        const h = new Date().getHours();
        if (h < 12) return 'Good Morning';
        if (h < 17) return 'Good Afternoon';
        return 'Good Evening';
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{user?.name?.[0] || 'C'}</Text>
                    </View>
                    <View>
                        <Text style={styles.greeting}>{greeting()}</Text>
                        <Text style={styles.userName}>{user?.name || 'Citizen'}</Text>
                    </View>
                </View>
                <Pressable onPress={() => router.push('/(citizen)/notifications')} style={styles.bellButton}>
                    <Ionicons name="notifications-outline" size={24} color={Colors.foreground} />
                    {unreadCount > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{unreadCount}</Text>
                        </View>
                    )}
                </Pressable>
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={16} color={Colors.mutedForeground} style={styles.searchIcon} />
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search complaints near you..."
                    placeholderTextColor={Colors.mutedForeground}
                    style={styles.searchInput}
                />
            </View>

            {/* View Toggle */}
            <View style={styles.toggleContainer}>
                <Pressable
                    onPress={() => setViewMode('map')}
                    style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
                >
                    <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>🗺️ Map view</Text>
                </Pressable>
                <Pressable
                    onPress={() => setViewMode('feed')}
                    style={[styles.toggleBtn, viewMode === 'feed' && styles.toggleBtnActive]}
                >
                    <Text style={[styles.toggleText, viewMode === 'feed' && styles.toggleTextActive]}>📋 Feed view</Text>
                </Pressable>
            </View>

            {/* Category Chips */}
            <View style={styles.chipsContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
                    {categories.map((cat) => (
                        <Pressable
                            key={cat}
                            onPress={() => setActiveCategory(cat)}
                            style={[styles.chip, activeCategory === cat && styles.chipActive]}
                        >
                            <Text style={[styles.chipText, activeCategory === cat && styles.chipTextActive]}>
                                {cat === 'all' ? '🔭 All' : `${(CATEGORY_CONFIG[cat] || { icon: '📋', label: cat }).icon} ${(CATEGORY_CONFIG[cat] || { icon: '📋', label: cat }).label}`}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {/* Content */}
            {viewMode === 'map' ? (
                <View style={{ flex: 1, marginHorizontal: 20, marginBottom: 20, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border }}>
                    <LeafletMap
                        initialRegion={mapRegion}
                        markers={filtered.map(c => {
                            const cCat = CATEGORY_CONFIG[c.category] || CATEGORY_CONFIG['other'] || { icon: '📋' };
                            return {
                                id: c.id,
                                latitude: c.latitude || 28.6139,
                                longitude: c.longitude || 77.209,
                                title: `${cCat.icon} ${c.address || 'Location'}`,
                                category: c.category || 'other'
                            };
                        })}
                        onMarkerPress={(m) => router.push(`/(citizen)/complaint/${m.id}`)}
                    />
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <ComplaintCard complaint={item} onPress={() => router.push(`/(citizen)/complaint/${item.id}`)} />
                    )}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyEmoji}>🔍</Text>
                            <Text style={styles.emptyText}>No complaints found</Text>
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
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 16,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.primary,
    },
    greeting: {
        fontSize: 11,
        color: Colors.mutedForeground,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    userName: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.foreground,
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
    searchContainer: {
        marginHorizontal: 20,
        marginBottom: 12,
        position: 'relative',
    },
    searchIcon: {
        position: 'absolute',
        left: 12,
        top: 12,
        zIndex: 1,
    },
    searchInput: {
        height: 40,
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 10,
        paddingLeft: 36,
        paddingRight: 16,
        fontSize: 14,
        color: Colors.foreground,
    },
    toggleContainer: {
        flexDirection: 'row',
        marginHorizontal: 20,
        backgroundColor: Colors.muted,
        borderRadius: 10,
        padding: 4,
        marginBottom: 12,
    },
    toggleBtn: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 8,
        alignItems: 'center',
    },
    toggleBtnActive: {
        backgroundColor: Colors.card,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    toggleText: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.mutedForeground,
    },
    toggleTextActive: {
        color: Colors.foreground,
    },
    chipsContainer: {
        marginBottom: 8,
    },
    chipsContent: {
        paddingHorizontal: 20,
        paddingVertical: 4, // Added vertical padding to prevent top/bottom clip
        alignItems: 'center',
        gap: 8,
    },
    chip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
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
    map: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    mapLoading: {
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    mapEmoji: {
        fontSize: 40,
        marginBottom: 8,
    },
    mapTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.mutedForeground,
    },
    mapSubtitle: {
        fontSize: 13,
        color: Colors.mutedForeground,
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
    },
});
