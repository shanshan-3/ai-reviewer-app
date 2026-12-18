import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import IconChartBar from '@tabler/icons-react-native/IconChartBar';
import MaterialScreenHeader from '@/components/MaterialScreenHeader';
import EmptyStateView from '@/components/EmptyStateView';
import { getUserReport } from '@/lib/progress';
import { listUserQuizzes } from '@/lib/quizzes';
import { APPLE_CARD_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionBarGrow, MotionEntrance, MotionProgressBar } from '@/components/motion-primitives';

const EMPTY_ANALYTICS_IMG = require('../../../assets/illustrations/empty-analytics.png');

// Exact Figma Analytics / 01 Performance Report (24:93) capsule bar colors
const BAR_STYLES = [
    { bg: '#0A2540', text: '#67D4FB' },
    { bg: '#5B7CFA', text: '#E8EEFF' },
    { bg: '#0BB5F4', text: '#FFFFFF' },
    { bg: '#0A2540', text: '#67D4FB' },
    { bg: '#10B981', text: '#FFFFFF' },
];

// Exact Figma Analytics / 01 Performance Report (24:114) pastel subject mastery pill palettes
const MASTERY_PILLS = [
    { rowBg: '#EDE9FE', badgeBg: '#8B5CF6', fillBg: '#8B5CF6' },
    { rowBg: '#D4F2FE', badgeBg: '#0BB5F4', fillBg: '#0284C7' },
    { rowBg: '#DCFCE7', badgeBg: '#10B981', fillBg: '#059669' },
];
const WEAK_PILL = { rowBg: '#FFE4E6', badgeBg: '#F43F5E', fillBg: '#F43F5E' };

const WEEK_DAYS = [
    { dayIdx: 1, label: 'Mon' },
    { dayIdx: 2, label: 'Tue' },
    { dayIdx: 3, label: 'Wed' },
    { dayIdx: 4, label: 'Thu' },
    { dayIdx: 5, label: 'Fri' },
    { dayIdx: 6, label: 'Sat' },
    { dayIdx: 0, label: 'Sun' },
];
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function PerformanceReportPage() {
    const hasLoaded = useRef(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [period, setPeriod] = useState('weekly'); // 'weekly' | 'month'
    const [report, setReport] = useState(null);
    const [quizzes, setQuizzes] = useState([]);
    const [error, setError] = useState('');

    const load = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else if (!hasLoaded.current) {
            setLoading(true);
        }
        setError('');
        try {
            const [reportRes, quizzesRes] = await Promise.all([
                getUserReport().catch(() => null),
                listUserQuizzes().catch(() => ({ quizzes: [] })),
            ]);
            if (reportRes?.report) setReport(reportRes.report);
            if (quizzesRes?.quizzes) setQuizzes(quizzesRes.quizzes);
            hasLoaded.current = true;
        } catch (err) {
            setError(err.message || 'Could not load performance report.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            load(false);
        }, [load])
    );

    const summary = report?.summary ?? {};
    const estimates = useMemo(() => report?.estimates ?? [], [report?.estimates]);
    const completedQuizzes = useMemo(
        () => quizzes.filter(q => q.session?.status === 'completed' && q.questionCount > 0),
        [quizzes]
    );

    const quizzesDone = summary.totalQuizzesCompleted ?? completedQuizzes.length;
    const avgScore = useMemo(() => {
        if (typeof summary.overallAccuracy === 'number' && summary.overallAccuracy > 0) {
            return Math.round(summary.overallAccuracy);
        }
        if (completedQuizzes.length === 0) return 0;
        const total = completedQuizzes.reduce(
            (sum, q) => sum + (q.session.correctCount / q.questionCount) * 100,
            0
        );
        return Math.round(total / completedQuizzes.length);
    }, [summary.overallAccuracy, completedQuizzes]);

    // Build full calendar capsule bars (all 7 days for Weekly, last 5 months for Month)
    const capsuleBars = useMemo(() => {
        const now = new Date();

        if (period === 'month') {
            const months = [];
            for (let offset = 4; offset >= 0; offset--) {
                const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
                months.push({
                    year: d.getFullYear(),
                    month: d.getMonth(),
                    label: MONTH_LABELS[d.getMonth()],
                    scores: [],
                });
            }

            completedQuizzes.forEach(q => {
                const raw = q.session?.completedAt || q.createdAt;
                if (!raw) return;
                const d = new Date(raw);
                if (Number.isNaN(d.getTime())) return;
                const bucket = months.find(m => m.year === d.getFullYear() && m.month === d.getMonth());
                if (bucket) {
                    bucket.scores.push(Math.round((q.session.correctCount / q.questionCount) * 100));
                }
            });

            return months.map(m => ({
                label: m.label,
                score: m.scores.length > 0
                    ? Math.round(m.scores.reduce((a, b) => a + b, 0) / m.scores.length)
                    : null,
            }));
        }

        // Weekly: always show Mon–Sun, filling scores from completed quizzes on each weekday
        const byWeekday = new Map(WEEK_DAYS.map(w => [w.dayIdx, []]));
        const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();

        const recentWeekQuizzes = completedQuizzes.filter(q => {
            const raw = q.session?.completedAt || q.createdAt;
            if (!raw) return false;
            const d = new Date(raw);
            return !Number.isNaN(d.getTime()) && d.getTime() >= sevenDaysAgo;
        });

        const sourceQuizzes = recentWeekQuizzes.length > 0 ? recentWeekQuizzes : completedQuizzes;
        sourceQuizzes.forEach(q => {
            const raw = q.session?.completedAt || q.createdAt;
            if (!raw) return;
            const d = new Date(raw);
            if (Number.isNaN(d.getTime())) return;
            const pct = Math.round((q.session.correctCount / q.questionCount) * 100);
            byWeekday.get(d.getDay())?.push(pct);
        });

        return WEEK_DAYS.map(w => {
            const scores = byWeekday.get(w.dayIdx) || [];
            return {
                label: w.label,
                score: scores.length > 0
                    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
                    : null,
            };
        });
    }, [completedQuizzes, period]);

    const sortedSubjects = useMemo(() => {
        if (!estimates.length) return [];
        return [...estimates].sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0));
    }, [estimates]);

    const isEmpty = !loading && quizzesDone === 0 && estimates.length === 0 && !error;

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
            <GlassBackdrop />
            <View style={{ zIndex: 1 }}>
                <MaterialScreenHeader title="Performance Report" />
            </View>

            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 40, gap: 16 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#001428" />
                }
            >
                {loading && !refreshing ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <ActivityIndicator size="large" color="#0BB5F4" />
                        <Text className="mt-3 font-geist text-sm text-[#526071]">Loading report…</Text>
                    </View>
                ) : error ? (
                    <View className="rounded-[24px] border border-rose-200 bg-[#FFE4E6] p-5">
                        <Text className="font-geist-medium text-sm text-[#BE123C]">{error}</Text>
                    </View>
                ) : isEmpty ? (
                    <View className="flex-1 justify-center">
                        <EmptyStateView
                            illustration={EMPTY_ANALYTICS_IMG}
                            title="No mastery data yet"
                            description="Complete a practice quiz to track weekly trends and subject readiness."
                            ctaLabel="Take a quiz"
                            onCtaPress={() => router.push('/(main)/quizzes/create')}
                        />
                    </View>
                ) : (
                    <>
                        {/* Weekly Progress Chart Card (Figma 24:76) */}
                        <MotionEntrance
                            delay={40}
                            duration={380}
                            offsetY={14}
                            className="gap-4 rounded-[28px] border border-[#E2E8F0] bg-[#EFF9FF] p-[18px]"
                            style={{ borderCurve: 'continuous' }}
                        >
                            <View className="flex-row items-center justify-between">
                                <View className="h-[38px] w-[38px] items-center justify-center rounded-full bg-[#001428]">
                                    <IconChartBar size={18} color="#0BB5F4" strokeWidth={2} accessible={false} />
                                </View>

                                {/* Weekly / Month Segmented Pill Toggle */}
                                <View className="flex-row gap-1 rounded-full border border-[#E2E8F0] bg-white p-[3px]">
                                    {[
                                        { id: 'weekly', label: 'Weekly' },
                                        { id: 'month', label: 'Month' },
                                    ].map(tab => {
                                        const active = period === tab.id;
                                        return (
                                            <Pressable
                                                key={tab.id}
                                                accessibilityRole="tab"
                                                accessibilityState={{ selected: active }}
                                                onPress={() => setPeriod(tab.id)}
                                                className={`rounded-full px-3.5 py-1.5 ${
                                                    active ? 'bg-[#001428]' : 'bg-white'
                                                }`}
                                            >
                                                <Text
                                                    className={`font-geist-semibold text-[11px] ${
                                                        active ? 'text-white' : 'text-[#526071]'
                                                    }`}
                                                >
                                                    {tab.label}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                            </View>

                            {/* Metrics Summary Row */}
                            <View className="flex-row items-center gap-6">
                                <View className="flex-row items-end gap-1.5">
                                    <Text
                                        style={{ fontVariant: ['tabular-nums'] }}
                                        className="font-geist-bold text-[22px] leading-7 tracking-tight text-[#001428]"
                                    >
                                        {quizzesDone}
                                    </Text>
                                    <Text className="pb-0.5 font-geist-medium text-xs text-[#526071]">
                                        {quizzesDone === 1 ? 'quiz' : 'quizzes'}
                                    </Text>
                                </View>
                                <View className="flex-row items-end gap-1.5">
                                    <Text
                                        style={{ fontVariant: ['tabular-nums'] }}
                                        className="font-geist-bold text-[22px] leading-7 tracking-tight text-[#0284C7]"
                                    >
                                        {avgScore}%
                                    </Text>
                                    <Text className="pb-0.5 font-geist-medium text-xs text-[#526071]">
                                        avg score
                                    </Text>
                                </View>
                            </View>

                            {/* Thick Rounded Capsule Bars (Figma 24:93) */}
                            {capsuleBars.length > 0 && (
                                <View className="flex-row items-end justify-between gap-1.5 pt-2">
                                    {capsuleBars.map((bar, idx) => {
                                        const hasScore = bar.score !== null;
                                        const palette = hasScore
                                            ? BAR_STYLES[idx % BAR_STYLES.length]
                                            : { bg: '#DCEEFB', text: '#64748B' };
                                        const clamped = hasScore ? Math.max(0, Math.min(100, bar.score)) : 0;
                                        const barHeight = hasScore
                                            ? Math.max(46, Math.round((clamped / 100) * 124))
                                            : 36;
                                        const barWidth = period === 'weekly' ? 36 : 44;

                                        return (
                                            <View key={`${bar.label}-${idx}`} className="flex-1 items-center gap-1.5">
                                                <View className="h-[126px] justify-end">
                                                    <MotionBarGrow
                                                        height={barHeight}
                                                        delay={90 + idx * 55}
                                                        style={{
                                                            width: barWidth,
                                                            backgroundColor: palette.bg,
                                                            borderRadius: 999,
                                                            alignItems: 'center',
                                                            paddingTop: 10,
                                                        }}
                                                    >
                                                        <Text
                                                            style={{ color: palette.text, fontVariant: ['tabular-nums'] }}
                                                            className="font-geist-semibold text-[11px]"
                                                        >
                                                            {hasScore ? bar.score : '—'}
                                                        </Text>
                                                    </MotionBarGrow>
                                                </View>
                                                <Text className="font-geist-semibold text-[11px] text-[#526071]">
                                                    {bar.label}
                                                </Text>
                                            </View>
                                        );
                                    })}
                                </View>
                            )}
                        </MotionEntrance>

                        {/* Subject Mastery Score Sheet (Figma 24:114) */}
                        <MotionEntrance
                            delay={140}
                            duration={380}
                            offsetY={14}
                            className="gap-2.5 rounded-[28px] border border-[#E2E8F0] bg-white p-4"
                            style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                        >
                            <View className="flex-row items-center justify-between px-1 pb-0.5">
                                <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                                    Subject Mastery
                                </Text>
                                <Text className="font-geist-semibold text-[11px] text-[#94A3B8]">
                                    All {sortedSubjects.length} {sortedSubjects.length === 1 ? 'subject' : 'subjects'}
                                </Text>
                            </View>

                            {sortedSubjects.length === 0 ? (
                                <View className="items-center py-6">
                                    <Text className="font-geist-medium text-xs text-[#526071]">
                                        Complete more quizzes to break down mastery per subject.
                                    </Text>
                                </View>
                            ) : (
                                sortedSubjects.map((item, idx) => {
                                    const pct = Math.max(0, Math.min(100, Math.round(item.accuracy ?? 0)));
                                    const isWeakest =
                                        sortedSubjects.length > 1 && idx === sortedSubjects.length - 1 && pct < 75;
                                    const palette = isWeakest
                                        ? WEAK_PILL
                                        : MASTERY_PILLS[idx % MASTERY_PILLS.length];
                                    const scoreOutOfTen = Math.round(pct / 10);

                                    return (
                                        <MotionEntrance
                                            key={item.topicId || idx}
                                            delay={180 + Math.min(idx, 8) * 65}
                                            duration={340}
                                            offsetY={10}
                                        >
                                            <Pressable
                                                accessibilityRole="button"
                                                accessibilityLabel={`${item.topicName}, ${pct} percent mastery. Tap to practice.`}
                                                onPress={() => {
                                                    if (item.topicId) {
                                                        router.push({
                                                            pathname: '/(main)/quizzes/create',
                                                            params: { sourceKind: 'topic', topicId: item.topicId },
                                                        });
                                                    }
                                                }}
                                                className="active:opacity-90"
                                            >
                                                <View
                                                    style={{ backgroundColor: palette.rowBg, borderRadius: 999 }}
                                                    className="flex-row items-center justify-between gap-3 py-2.5 pl-2.5 pr-3.5"
                                                >
                                                    <View
                                                        style={{ backgroundColor: palette.badgeBg }}
                                                        className="h-8 w-8 shrink-0 items-center justify-center rounded-full"
                                                    >
                                                        <Text
                                                            style={{ fontVariant: ['tabular-nums'] }}
                                                            className="font-geist-medium text-xs text-white"
                                                        >
                                                            {idx + 1}
                                                        </Text>
                                                    </View>

                                                    <View className="min-w-0 flex-1 gap-1.5">
                                                        <Text
                                                            numberOfLines={1}
                                                            className="font-geist-medium text-xs text-[#001428]"
                                                        >
                                                            {item.topicName}
                                                            {isWeakest ? ' (Weakest)' : ''}
                                                        </Text>
                                                        <View className="h-[5px] w-full overflow-hidden rounded-full bg-white/85">
                                                            <MotionProgressBar
                                                                percent={pct}
                                                                delay={240 + Math.min(idx, 8) * 65}
                                                                trackClassName="h-full w-full bg-transparent"
                                                                fillStyle={{
                                                                    height: '100%',
                                                                    borderRadius: 999,
                                                                    backgroundColor: palette.fillBg,
                                                                }}
                                                            />
                                                        </View>
                                                    </View>

                                                    <Text
                                                        style={{ fontVariant: ['tabular-nums'] }}
                                                        className="font-geist-semibold text-[15px] text-[#001428]"
                                                    >
                                                        {scoreOutOfTen}/10
                                                    </Text>
                                                </View>
                                            </Pressable>
                                        </MotionEntrance>
                                    );
                                })
                            )}
                        </MotionEntrance>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
