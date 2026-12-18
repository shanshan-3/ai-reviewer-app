import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import IconPlus from '@tabler/icons-react-native/IconPlus';
import IconTrash from '@tabler/icons-react-native/IconTrash';
import IconSearch from '@tabler/icons-react-native/IconSearch';
import { listFlashcardDecks, deleteFlashcardDeck } from '@/lib/flashcards';
import { useToast } from '@/providers/toast-provider';
import CardSkeletonList from '@/components/card-skeleton';
import EmptyStateView from '@/components/EmptyStateView';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { Motion3DCard } from '@/components/motion-primitives';

const EMPTY_FLASHCARDS_IMG = require('../../../../assets/illustrations/empty-flashcards.png');

// Exact Figma Tabs / 03 Flashcards (8:230) stacked folder deck colors
const FOLDER_PALETTES = [
    { bg: '#6C84EB', title: '#FFFFFF', sub: '#E0E7FF', stat: '#FFFFFF', statSub: '#E0E7FF', trashBg: 'rgba(255,255,255,0.18)', trashColor: '#FFFFFF' },
    { bg: '#FCA5A5', title: '#001428', sub: '#7F1D1D', stat: '#001428', statSub: '#7F1D1D', trashBg: 'rgba(0,20,40,0.08)', trashColor: '#7F1D1D' },
    { bg: '#7DD3FC', title: '#001428', sub: '#0C4A6E', stat: '#001428', statSub: '#0C4A6E', trashBg: 'rgba(0,20,40,0.08)', trashColor: '#0C4A6E' },
    { bg: '#BBF7D0', title: '#001428', sub: '#14532D', stat: '#001428', statSub: '#14532D', trashBg: 'rgba(0,20,40,0.08)', trashColor: '#14532D' },
];

export default function FlashcardsPage() {
    const router = useRouter();
    const showToast = useToast();
    const [decks, setDecks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [error, setError] = useState(null);
    const [selectedFilter, setSelectedFilter] = useState('all'); // 'all' | 'module' | 'topic'
    const [searchQuery, setSearchQuery] = useState('');
    const hasLoaded = useRef(false);

    const load = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else if (!hasLoaded.current) {
            setLoading(true);
        }
        setError(null);
        try {
            const data = await listFlashcardDecks();
            setDecks(data.sets ?? []);
            hasLoaded.current = true;
        } catch (err) {
            setError(err.message || 'Could not load flashcard decks.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load])
    );

    function confirmDelete(deck) {
        if (deletingId) return;
        Alert.alert(
            'Delete Deck?',
            'This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => handleDeleteDeck(deck.id),
                },
            ]
        );
    }

    async function handleDeleteDeck(targetId) {
        if (!targetId || deletingId) return;
        setDeletingId(targetId);
        try {
            await deleteFlashcardDeck(targetId);
            setDecks(prev => prev.filter(d => d.id !== targetId));
            showToast('Deck deleted');
        } catch (err) {
            Alert.alert('Could not delete', err.message || 'Please try again.');
        } finally {
            setDeletingId(null);
        }
    }

    const moduleDecks = useMemo(() => decks.filter(d => d.sourceKind === 'module'), [decks]);
    const topicDecks = useMemo(() => decks.filter(d => d.sourceKind !== 'module'), [decks]);

    const filteredDecks = useMemo(() => {
        let base = decks;
        if (selectedFilter === 'module') base = moduleDecks;
        else if (selectedFilter === 'topic') base = topicDecks;

        const q = searchQuery.trim().toLowerCase();
        if (!q) return base;
        return base.filter(d =>
            (d.title || '').toLowerCase().includes(q) ||
            (d.materialTitle || '').toLowerCase().includes(q) ||
            (d.subjectName || '').toLowerCase().includes(q)
        );
    }, [decks, selectedFilter, moduleDecks, topicDecks, searchQuery]);

    const isCompletelyEmpty = !loading && !refreshing && decks.length === 0 && !error;

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right']}>
            <GlassBackdrop />
            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 124, gap: 14 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => load(true)}
                        tintColor="#001428"
                    />
                }
            >
                {/* Header (Figma Tabs / 03 Flashcards 8:211) */}
                <View className="flex-row items-center justify-between">
                    <Text accessibilityRole="header" className="font-geist-bold text-[28px] leading-[34px] tracking-tight text-[#001428]">
                        Flashcards
                    </Text>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="New deck"
                        onPress={() => router.push('/flashcards/create')}
                        style={APPLE_HERO_STYLE}
                        className="flex-row items-center gap-1.5 rounded-full bg-[#001428] px-3.5 py-2.5 active:opacity-90"
                    >
                        <IconPlus size={15} color="#FFFFFF" strokeWidth={2.4} />
                        <Text className="font-geist-medium text-xs text-white">New Deck</Text>
                    </Pressable>
                </View>

                {error && (
                    <View
                        className="flex-row items-center justify-between rounded-[20px] border border-rose-200 bg-rose-50/80 p-3.5"
                        style={{ borderCurve: 'continuous' }}
                    >
                        <Text className="flex-1 font-geist text-xs leading-snug text-rose-800">
                            {error}
                        </Text>
                        <Pressable
                            onPress={() => load()}
                            className="ml-2 rounded-full bg-rose-100 px-3 py-1 active:opacity-75"
                        >
                            <Text className="font-geist-semibold text-xs text-rose-900">Retry</Text>
                        </Pressable>
                    </View>
                )}

                {isCompletelyEmpty ? (
                    <View className="flex-1 justify-center">
                        <EmptyStateView
                            illustration={EMPTY_FLASHCARDS_IMG}
                            title="No flashcard decks yet"
                            description="Turn your study modules into quick flip decks for technical-term recall."
                            ctaLabel="Create a deck"
                            onCtaPress={() => router.push('/flashcards/create')}
                        />
                    </View>
                ) : (
                    <>
                        {/* Search Bar (Figma 8:217) */}
                        <View className="min-h-[46px] flex-row items-center gap-2.5 rounded-full border border-[#E2E8F0] bg-white px-4">
                            <IconSearch size={17} color="#94A3B8" strokeWidth={2} accessible={false} />
                            <TextInput
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                placeholder="Find deck or technical term..."
                                placeholderTextColor="#94A3B8"
                                returnKeyType="search"
                                accessibilityLabel="Search flashcard decks"
                                className="flex-1 py-2.5 font-geist text-sm text-[#001428]"
                            />
                        </View>

                        {/* Filter Pills (Figma 8:221) */}
                        <View className="flex-row gap-2">
                            {[
                                { key: 'all', label: 'All Decks' },
                                { key: 'module', label: `Modules (${moduleDecks.length})` },
                                { key: 'topic', label: `Subjects (${topicDecks.length})` },
                            ].map(tab => {
                                const selected = selectedFilter === tab.key;
                                return (
                                    <Pressable
                                        key={tab.key}
                                        accessibilityRole="tab"
                                        accessibilityState={{ selected }}
                                        onPress={() => setSelectedFilter(tab.key)}
                                        className={`rounded-full px-3.5 py-2 ${
                                            selected
                                                ? 'bg-[#001428]'
                                                : 'border border-[#E2E8F0] bg-white'
                                        }`}
                                    >
                                        <Text
                                            style={{ fontVariant: ['tabular-nums'] }}
                                            className={`font-geist-semibold text-[11px] ${
                                                selected ? 'text-white' : 'text-[#526071]'
                                            }`}
                                        >
                                            {tab.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        {loading && !refreshing && <CardSkeletonList count={3} type="deck" />}

                        {!loading && decks.length > 0 && filteredDecks.length === 0 && !error && (
                            <View className="pt-2">
                                <EmptyStateView
                                    illustration={EMPTY_FLASHCARDS_IMG}
                                    title="No matching decks"
                                    description="Try clearing your search or switching back to view all flashcard decks."
                                    ctaLabel={`Show All Decks (${decks.length})`}
                                    onCtaPress={() => {
                                        setSelectedFilter('all');
                                        setSearchQuery('');
                                    }}
                                    secondaryLabel="Create a deck"
                                    onSecondaryPress={() => router.push('/flashcards/create')}
                                />
                            </View>
                        )}

                        {/* Stacked 3D Folder Decks (Figma 8:230..266) */}
                        {!loading && filteredDecks.length > 0 && (
                            <View className="pb-6 pt-1">
                                {filteredDecks.map((deck, index) => {
                                    const palette = FOLDER_PALETTES[index % FOLDER_PALETTES.length];
                                    const isDeleting = deletingId === deck.id;
                                    const cardCount = deck.cardCount ?? 0;
                                    const masteredPct =
                                        typeof deck.masteryPercent === 'number'
                                            ? Math.round(deck.masteryPercent)
                                            : deck.reviewCount && cardCount > 0
                                            ? Math.min(100, Math.round((deck.reviewCount / cardCount) * 100))
                                            : null;

                                    return (
                                        <Motion3DCard
                                            key={deck.id}
                                            delay={70 + Math.min(index, 6) * 85}
                                            offsetY={38}
                                            scaleFrom={0.96}
                                            restingRotateX={4}
                                            perspective={900}
                                            style={{
                                                marginTop: index === 0 ? 0 : -24,
                                                zIndex: index + 1,
                                            }}
                                        >
                                            <Pressable
                                                disabled={isDeleting}
                                                accessibilityRole="button"
                                                accessibilityLabel={`Open ${deck.title}, ${cardCount} technical terms. Long press to delete.`}
                                                onPress={() => router.push(`/flashcards/${deck.id}`)}
                                                onLongPress={() => confirmDelete(deck)}
                                                className={`active:opacity-95 ${isDeleting ? 'opacity-45' : ''}`}
                                            >
                                                <View
                                                    style={[
                                                        APPLE_CARD_STYLE,
                                                        {
                                                            backgroundColor: palette.bg,
                                                            borderColor: 'rgba(0, 20, 40, 0.14)',
                                                            borderWidth: 1.2,
                                                            borderRadius: 28,
                                                            minHeight: 134,
                                                        },
                                                    ]}
                                                    className="px-5 pb-5 pt-2.5"
                                                >
                                                    {/* Centered Folder Notch Pill */}
                                                    <View
                                                        className="mb-3 h-[7px] w-[52px] self-center rounded-full"
                                                        style={{ backgroundColor: 'rgba(0, 20, 40, 0.16)' }}
                                                    />

                                                    <View className="flex-row items-center justify-between gap-3">
                                                        <View className="min-w-0 flex-1 gap-1.5">
                                                            <Text
                                                                style={{ color: palette.sub, fontVariant: ['tabular-nums'] }}
                                                                className="font-geist-semibold text-[11px]"
                                                            >
                                                                {cardCount} {cardCount === 1 ? 'technical term' : 'technical terms'}
                                                            </Text>
                                                            <Text
                                                                numberOfLines={2}
                                                                style={{ color: palette.title }}
                                                                className="font-geist-semibold text-[18px] leading-6 tracking-tight"
                                                            >
                                                                {deck.title}
                                                            </Text>
                                                        </View>

                                                        <View className="items-end gap-1">
                                                            {masteredPct !== null ? (
                                                                <>
                                                                    <Text
                                                                        style={{ color: palette.stat, fontVariant: ['tabular-nums'] }}
                                                                        className="font-geist-bold text-[22px] leading-7 tracking-tight"
                                                                    >
                                                                        {masteredPct}%
                                                                    </Text>
                                                                    <Text
                                                                        style={{ color: palette.statSub }}
                                                                        className="font-geist-semibold text-[11px]"
                                                                    >
                                                                        Mastered
                                                                    </Text>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Text
                                                                        style={{ color: palette.stat, fontVariant: ['tabular-nums'] }}
                                                                        className="font-geist-bold text-[22px] leading-7 tracking-tight"
                                                                    >
                                                                        {cardCount}
                                                                    </Text>
                                                                    <Text
                                                                        style={{ color: palette.statSub }}
                                                                        className="font-geist-semibold text-[11px]"
                                                                    >
                                                                        Ready
                                                                    </Text>
                                                                </>
                                                            )}

                                                            <Pressable
                                                                accessibilityRole="button"
                                                                accessibilityLabel={`Delete ${deck.title}`}
                                                                hitSlop={10}
                                                                onPress={() => confirmDelete(deck)}
                                                                style={{ backgroundColor: palette.trashBg }}
                                                                className="mt-1 h-7 w-7 items-center justify-center rounded-full active:opacity-75"
                                                            >
                                                                {isDeleting ? (
                                                                    <ActivityIndicator size="small" color={palette.trashColor} />
                                                                ) : (
                                                                    <IconTrash size={13} color={palette.trashColor} strokeWidth={2} />
                                                                )}
                                                            </Pressable>
                                                        </View>
                                                    </View>
                                                </View>
                                            </Pressable>
                                        </Motion3DCard>
                                    );
                                })}
                            </View>
                        )}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
