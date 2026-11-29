import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/appStore';
import { ComplaintCategory, CATEGORY_CONFIG, ComplaintStatus, STATUS_CONFIG } from '../../src/types';
import { Colors } from '../../src/constants/colors';
import ComplaintCard from '../../components/ComplaintCard';
import LeafletMap from '../../components/LeafletMap';

const categories: (ComplaintCategory | 'all')[] = ['all', 'pothole', 'garbage', 'broken_streetlight', 'damaged_road', 'water_leakage', 'illegal_dumping'];
const statuses: (ComplaintStatus | 'all')[] = ['all', 'pending', 'in_progress', 'resolved'];

export default function ExploreScreen() {
    const router = useRouter();
    const complaints = useAppStore((s) => s.complaints);
    const [catFilter, setCatFilter] = useState<ComplaintCategory | 'all'>('all');
    const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
    const [search, setSearch] = useState('');
    const [showMap, setShowMap] = useState(false);

    const filtered = complaints.filter((c) => {
        if (catFilter !== 'all' && c.category !== catFilter) return false;
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (search && !c.description?.toLowerCase().includes(search.toLowerCase()) && !c.address.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
    });

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.headerRow}>
                <Text style={styles.title}>Explore Complaints</Text>
                <Pressable 
                    onPress={() => setShowMap(!showMap)}
                    style={[styles.mapToggle, showMap && styles.mapToggleActive]}
                >
                    <Ionicons name={showMap ? "list" : "map"} size={20} color={showMap ? Colors.white : Colors.primary} />
                </Pressable>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={16} color={Colors.mutedForeground} style={styles.searchIcon} />
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search by location or description..."
                    placeholderTextColor={Colors.mutedForeground}
                    style={styles.searchInput}
                />
            </View>

            {/* Category Chips */}
            <View style={styles.chipsContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
                    {categories.map((cat) => (
                        <Pressable
                            key={cat}
                            onPress={() => setCatFilter(cat)}
                            style={[styles.chip, catFilter === cat && styles.chipActive]}
                        >
                            <Text style={[styles.chipText, catFilter === cat && styles.chipTextActive]}>
                                {cat === 'all' ? '🔭 All' : `${(CATEGORY_CONFIG[cat] || { icon: '📋', label: cat }).icon} ${(CATEGORY_CONFIG[cat] || { icon: '📋', label: cat }).label}`}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {/* Status Chips */}
            <View style={styles.chipsContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
                    {statuses.map((s) => (
                        <Pressable
                            key={s}
                            onPress={() => setStatusFilter(s)}
                            style={[styles.chip, statusFilter === s && styles.chipActiveSaffron]}
                        >
                            <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>
                                {s === 'all' ? '📋 All Status' : `${s === 'pending' ? '⏳' : s === 'in_progress' ? '🚀' : '✅'} ${(STATUS_CONFIG[s] || { label: s }).label}`}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {showMap ? (
                <View style={styles.mapContainer}>
                    <LeafletMap
                        initialRegion={{
                            latitude: 28.6139,
                            longitude: 77.209,
                        }}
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
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.foreground,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingRight: 20,
        paddingTop: 16,
        paddingBottom: 16,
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
    chipActiveSaffron: {
        backgroundColor: Colors.saffron,
        borderColor: Colors.saffron,
    },
    chipText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.foreground,
        lineHeight: 18,
    },
    chipTextActive: {
        color: Colors.white,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 8,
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
