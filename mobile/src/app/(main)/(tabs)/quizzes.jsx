import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import IconArrowUpRight from '@tabler/icons-react-native/IconArrowUpRight';
import IconClock from '@tabler/icons-react-native/IconClock';
import IconPlus from '@tabler/icons-react-native/IconPlus';
import IconPlayerPlay from '@tabler/icons-react-native/IconPlayerPlay';
import IconTrash from '@tabler/icons-react-native/IconTrash';
import { deleteQuiz, listUserQuizzes } from '@/lib/quizzes';
import { useToast } from '@/providers/toast-provider';
import CardSkeletonList from '@/components/card-skeleton';
import EmptyStateView from '@/components/EmptyStateView';
import { THEME } from '@/lib/theme';
import { APPLE_HERO_STYLE, CYAN_GLOW_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionEntrance, MotionProgressBar } from '@/components/motion-primitives';

const EMPTY_QUIZZES_IMG = require('../../../../assets/illustrations/empty-quizzes.png');

const QUIZ_CARD_TINTS = {
    cyan: { bg: THEME.accentSoft, scoreColor: '#0284C7' },
    violet: { bg: THEME.pastelViolet, scoreColor: '#8B5CF6' },
    coral: { bg: THEME.pastelCoral, scoreColor: '#F43F5E' },
    mint: { bg: THEME.pastelMint, scoreColor: '#059669' },
};

const ACTION_CIRCLE_SHADOW = {
    shadowColor: '#001428',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
};

function resolveQuizCardTint(item, percent, idx) {
    if (percent < 70) return QUIZ_CARD_TINTS.coral;
    if (percent === 100) return QUIZ_CARD_TINTS.mint;
    if (item.questionType === 'coding_syntax') return QUIZ_CARD_TINTS.violet;
    const cycle = [QUIZ_CARD_TINTS.cyan, QUIZ_CARD_TINTS.violet, QUIZ_CARD_TINTS.mint];
    return cycle[idx % cycle.length];
}

function QuizHistoryCard({ item, idx, percent, modalityLabel, dateLabel, isDeleting, disabled, onPress, onLongPress }) {
    const tint = resolveQuizCardTint(item, percent, idx);
    const title = item.sourceTitle || 'IT Topic Practice';

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View results for ${title}, score ${item.session.correctCount} of ${item.questionCount}, ${percent}%.`}
            accessibilityHint="Long press to delete this quiz"
            accessibilityActions={[{ name: 'delete', label: 'Delete quiz' }]}
            onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'delete') onLongPress();
            }}
            disabled={disabled}
            onPress={onPress}
            onLongPress={onLongPress}
            className={`active:opacity-90 ${isDeleting ? 'opacity-50' : ''}`}
        >
            <View
                style={{
                    minHeight: 112,
                    borderRadius: 22,
                    backgroundColor: tint.bg,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.72)',
                    overflow: 'hidden',
                    paddingTop: 14,
                    paddingBottom: 18,
                    paddingLeft: 18,
                    paddingRight: 16,
                    justifyContent: 'space-between',
                }}
            >
                {/* Top Row: Title + Score Stack + White Circular Action Button */}
                <View className="flex-row items-start justify-between gap-3">
                    <Text
                        numberOfLines={2}
                        className="min-w-0 flex-1 font-geist-semibold text-[15px] leading-[20px] tracking-[-0.2px] text-[#001428]"
                    >
                        {title}
                    </Text>

                    <View className="flex-row items-center gap-2.5">
                        <View className="items-end">
                            <Text
                                style={{ color: tint.scoreColor, fontVariant: ['tabular-nums'] }}
                                className="font-geist-bold text-[14px] leading-[17px]"
                            >
                                {percent}%
                            </Text>
                            <Text
                                style={{ fontVariant: ['tabular-nums'] }}
                                className="font-geist-medium text-[11px] leading-[14px] text-[#526071]"
                            >
                                {item.session.correctCount}/{item.questionCount}
                            </Text>
                        </View>

                        <View
                            style={ACTION_CIRCLE_SHADOW}
                            className="h-9 w-9 items-center justify-center rounded-full bg-white"
                        >
                            {isDeleting ? (
                                <ActivityIndicator size="small" color="#001428" />
                            ) : (
                                <IconArrowUpRight size={16} color="#001428" strokeWidth={1.85} />
                            )}
                        </View>
                    </View>
                </View>

                {/* Bottom Row: Clock + Timestamp & Outlined Modality Pill */}
                <View className="flex-row items-center justify-between pt-3">
                    <View className="flex-row items-center gap-[5px]">
                        <IconClock size={14} color="#526071" strokeWidth={1.6} />
                        <Text
                            numberOfLines={1}
                            className="font-geist-medium text-[11.5px] leading-[15px] text-[#526071]"
                        >
                            {dateLabel}
                        </Text>
                    </View>

                    <View
                        style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.45)',
                            borderWidth: 1,
                            borderColor: 'rgba(0, 20, 40, 0.16)',
                        }}
                        className="rounded-full px-[11px] py-1"
                    >
                        <Text className="font-geist-medium text-[11px] leading-[14px] text-[#001428]">
                            {modalityLabel}
                        </Text>
                    </View>
                </View>

                {/* Pure-View Sculpted Concave Bottom Notch (matches #F6F8FC canvas, zero SVG DisplayList overhead) */}
                <View
                    pointerEvents="none"
                    style={{
                        position: 'absolute',
                        bottom: -14,
                        alignSelf: 'center',
                        width: 58,
                        height: 23,
                        borderRadius: 999,
                        backgroundColor: THEME.background,
                    }}
                />
            </View>
        </Pressable>
    );
}

function formatModality(type) {
    if (type === 'true_false') return { label: 'True or False', bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]' };
    if (type === 'coding_syntax') return { label: 'Coding Syntax', bg: 'bg-[#EDE9FE]', text: 'text-[#7C3AED]' };
    return { label: 'Multiple Choice', bg: 'bg-[#D4F2FE]', text: 'text-[#0284C7]' };
}

function formatQuizDate(dateStr) {
    if (!dateStr) return 'Recent';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return 'Recent';
    const now = new Date();
    const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
        return `Today · ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
    }
    if (diffDays === 1) return 'Yesterday';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function QuizzesPage() {
    const router = useRouter();
    const showToast = useToast();
    const [quizzes, setQuizzes] = useState([]);
    const [selectedFilter, setSelectedFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [error, setError] = useState(null);
    const hasLoaded = useRef(false);

    const load = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else if (!hasLoaded.current) {
            setLoading(true);
        }
        setError(null);
        try {
            const data = await listUserQuizzes();
            setQuizzes(data.quizzes ?? []);
            hasLoaded.current = true;
        } catch (err) {
            setError(err.message || 'Could not load quizzes.');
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

    function confirmDelete(item) {
        if (deletingId) return;
        Alert.alert(
            'Delete Quiz?',
            'This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => handleDeleteQuiz(item.id),
                },
            ]
        );
    }

    async function handleDeleteQuiz(targetId) {
        if (!targetId || deletingId) return;
        setDeletingId(targetId);
        try {
            await deleteQuiz(targetId);
            setQuizzes(prev => prev.filter(q => q.id !== targetId));
            showToast('Quiz deleted');
        } catch (err) {
            showToast(err.message || 'Could not delete quiz');
        } finally {
            setDeletingId(null);
        }
    }

    const activeItem = quizzes.find(q => q.session?.status === 'active');
    const completedItems = useMemo(
        () => quizzes.filter(q => q.session?.status === 'completed'),
        [quizzes]
    );
    const filteredCompleted = useMemo(() => {
        if (selectedFilter === 'all') return completedItems;
        if (selectedFilter === 'multiple_choice') {
            return completedItems.filter(q => !q.questionType || q.questionType === 'conceptual' || q.questionType === 'multiple_choice');
        }
        return completedItems.filter(q => q.questionType === selectedFilter);
    }, [completedItems, selectedFilter]);

    const isCompletelyEmpty = !loading && !refreshing && completedItems.length === 0 && !activeItem && !error;

    const filterTabs = [
        { key: 'all', label: `All (${completedItems.length})` },
        { key: 'multiple_choice', label: 'Multiple Choice' },
        { key: 'coding_syntax', label: 'Coding' },
        { key: 'true_false', label: 'True or False' },
    ];

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right']}>
            <GlassBackdrop />
            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 118, gap: 16 }}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[THEME.accent]} tintColor="#001428" />}
            >
                {/* Header (Figma Tabs / 02 Quizzes 8:111) */}
                <View className="flex-row items-center justify-between">
                    <Text accessibilityRole="header" numberOfLines={1} className="font-geist-bold text-[28px] leading-[34px] tracking-tight text-[#001428]">
                        Quizzes
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Create New Quiz"
                        onPress={() => router.push('/(main)/quizzes/create')}
                        style={CYAN_GLOW_STYLE}
                        className="flex-row items-center gap-1.5 rounded-full bg-[#0BB5F4] px-3.5 py-2.5 active:opacity-90"
                    >
                        <IconPlus size={15} color="#FFFFFF" strokeWidth={2.4} />
                        <Text className="font-geist-medium text-xs text-white">New Quiz</Text>
                    </Pressable>
                </View>

                {error && (
                    <View className="rounded-[20px] border border-[#F43F5E]/40 bg-rose-50/70 p-4">
                        <Text className="font-geist text-sm text-[#BE123C]">{error}</Text>
                    </View>
                )}

                {isCompletelyEmpty ? (
                    <View className="flex-1 justify-center">
                        <EmptyStateView
                            illustration={EMPTY_QUIZZES_IMG}
                            title="No quizzes yet"
                            description="Generate an AI quiz from your modules or BSIT subjects to start practicing."
                            ctaLabel="Create a quiz"
                            onCtaPress={() => router.push('/(main)/quizzes/create')}
                        />
                    </View>
                ) : (
                    <View className="gap-4">
                        {/* Dark Resume Session Card (Figma 8:117) */}
                        {activeItem && (() => {
                            const activeProgress = Math.round((activeItem.session.answeredCount / activeItem.questionCount) * 100);
                            const remaining = Math.max(0, activeItem.questionCount - activeItem.session.answeredCount);
                            const isDeleting = deletingId === activeItem.id;
                            const modality = formatModality(activeItem.questionType);
                            return (
                                <MotionEntrance
                                    delay={40}
                                    duration={420}
                                    offsetY={18}
                                    className={`gap-3 rounded-[26px] bg-[#001428] p-[18px] ${isDeleting ? 'opacity-50' : ''}`}
                                    style={[{ borderCurve: 'continuous' }, APPLE_HERO_STYLE]}
                                >
                                    <View className="flex-row items-center justify-between">
                                        <View className="rounded-full bg-[#0A2540] px-3 py-1.5">
                                            <Text className="font-geist-semibold text-[11px] text-[#67D4FB]">
                                                In Progress · Adaptive
                                            </Text>
                                        </View>
                                        <Text
                                            style={{ fontVariant: ['tabular-nums'] }}
                                            className="font-geist-semibold text-[15px] text-[#0BB5F4]"
                                        >
                                            {activeItem.session.answeredCount} / {activeItem.questionCount}
                                        </Text>
                                    </View>

                                    <Text numberOfLines={1} className="font-geist-semibold text-[18px] leading-6 tracking-tight text-white">
                                        {activeItem.sourceTitle || 'IT Topic Practice'}
                                    </Text>

                                    <MotionProgressBar
                                        percent={activeProgress}
                                        delay={240}
                                        trackClassName="h-2 w-full overflow-hidden rounded-full bg-[#163A5F]"
                                        fillClassName="h-full rounded-full bg-[#0BB5F4]"
                                    />

                                    <View className="flex-row items-center justify-between pt-0.5">
                                        <Text numberOfLines={1} className="min-w-0 flex-1 pr-2 font-geist-medium text-xs text-[#94A3B8]">
                                            {modality.label} · {remaining} left
                                        </Text>
                                        <View className="flex-row items-center gap-2">
                                            <Pressable
                                                accessibilityRole="button"
                                                accessibilityLabel="Discard active quiz"
                                                accessibilityState={{ busy: isDeleting }}
                                                disabled={Boolean(deletingId)}
                                                hitSlop={8}
                                                onPress={() => confirmDelete(activeItem)}
                                                className="h-8 w-8 items-center justify-center rounded-full bg-[#0A2540] active:opacity-80"
                                            >
                                                {isDeleting ? (
                                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                                ) : (
                                                    <IconTrash size={14} color="#94A3B8" strokeWidth={1.9} />
                                                )}
                                            </Pressable>
                                            <Pressable
                                                accessibilityRole="button"
                                                accessibilityLabel="Resume quiz"
                                                disabled={Boolean(deletingId)}
                                                onPress={() => router.push(`/(main)/quizzes/${activeItem.session.id}`)}
                                                className="flex-row items-center gap-1.5 rounded-full bg-white px-4 py-2 active:opacity-90"
                                            >
                                                <IconPlayerPlay size={12} color="#001428" fill="#001428" />
                                                <Text className="font-geist-medium text-xs text-[#001428]">Resume</Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                </MotionEntrance>
                            );
                        })()}

                        {/* Modality Filter Chips (Figma 8:131) */}
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ gap: 8 }}
                        >
                            {filterTabs.map(f => {
                                const selected = selectedFilter === f.key;
                                return (
                                    <Pressable
                                        key={f.key}
                                        accessibilityRole="tab"
                                        accessibilityState={{ selected }}
                                        onPress={() => setSelectedFilter(f.key)}
                                        className={`rounded-full px-3.5 py-2 ${
                                            selected
                                                ? 'bg-[#001428]'
                                                : 'border border-[#E2E8F0] bg-white'
                                        }`}
                                    >
                                        <Text
                                            className={`font-geist-semibold text-[11px] ${
                                                selected ? 'text-white' : 'text-[#526071]'
                                            }`}
                                        >
                                            {f.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>

                        {/* Quiz History Cards (Figma 90:190 · Card/Quiz History 90:85) */}
                        <View className="gap-3">
                            {loading && !refreshing ? (
                                <CardSkeletonList count={4} type="quiz" />
                            ) : completedItems.length === 0 ? (
                                <View className="pt-4">
                                    <EmptyStateView
                                        illustration={EMPTY_QUIZZES_IMG}
                                        title="No completed quizzes yet"
                                        description="Finish your in-progress quiz above to see your score and AI review here."
                                    />
                                </View>
                            ) : filteredCompleted.length === 0 ? (
                                <View className="pt-2">
                                    <EmptyStateView
                                        illustration={EMPTY_QUIZZES_IMG}
                                        title="No quizzes in this category"
                                        description="Generate a practice quiz in this format or view all of your completed quizzes."
                                        ctaLabel="Show all quizzes"
                                        onCtaPress={() => setSelectedFilter('all')}
                                        secondaryLabel="Create a quiz"
                                        onSecondaryPress={() => router.push('/(main)/quizzes/create')}
                                    />
                                </View>
                            ) : (
                                filteredCompleted.map((item, idx) => {
                                    const percent = Math.round((item.session.correctCount / item.questionCount) * 100);
                                    const isDeleting = deletingId === item.id;
                                    const modality = formatModality(item.questionType);
                                    const dateLabel = formatQuizDate(item.session?.completedAt || item.createdAt);

                                    return (
                                        <MotionEntrance
                                            key={item.id}
                                            delay={180 + Math.min(idx, 6) * 65}
                                            duration={360}
                                            offsetY={16}
                                        >
                                            <QuizHistoryCard
                                                item={item}
                                                idx={idx}
                                                percent={percent}
                                                modalityLabel={modality.label}
                                                dateLabel={dateLabel}
                                                isDeleting={isDeleting}
                                                disabled={Boolean(deletingId)}
                                                onPress={() => router.push(`/(main)/quizzes/${item.session.id}/results`)}
                                                onLongPress={() => confirmDelete(item)}
                                            />
                                        </MotionEntrance>
                                    );
                                })
                            )}
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
