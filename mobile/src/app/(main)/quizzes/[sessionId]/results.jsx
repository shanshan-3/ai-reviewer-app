import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import IconCheck from '@tabler/icons-react-native/IconCheck';
import IconX from '@tabler/icons-react-native/IconX';
import MaterialScreenHeader from '@/components/MaterialScreenHeader';
import { getStudySessionResults } from '@/lib/quizzes';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { Motion3DCard, MotionDotPop, MotionEntrance } from '@/components/motion-primitives';

export default function ResultsPage() {
    const { sessionId } = useLocalSearchParams();
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [results, setResults] = useState(null);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('all'); // 'all' | 'incorrect' | 'correct'
    const [selectedIdx, setSelectedIdx] = useState(null);

    useEffect(() => {
        async function fetchResults() {
            setLoading(true);
            setError(null);
            try {
                const res = await getStudySessionResults(sessionId);
                setResults(res);
            } catch (err) {
                setError(err.message || 'Could not load quiz results.');
            } finally {
                setLoading(false);
            }
        }
        if (sessionId) fetchResults();
    }, [sessionId]);

    useEffect(() => {
        const onBackPress = () => {
            router.replace('/(main)/(tabs)/dashboard');
            return true;
        };
        const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
        return () => subscription.remove();
    }, [router]);

    if (loading) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F6F8FC]">
                <GlassBackdrop />
                <View style={{ zIndex: 1 }} className="items-center">
                    <ActivityIndicator size="large" color="#0BB5F4" />
                    <Text className="mt-3 font-geist text-sm text-[#526071]">Compiling quiz results...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (error || !results) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F6F8FC] p-6">
                <GlassBackdrop />
                <View style={{ zIndex: 1 }} className="items-center">
                    <Text className="text-center font-geist-semibold text-lg text-[#001428]">Could not load results</Text>
                    <Text className="mt-2 text-center font-geist text-sm text-[#526071]">{error}</Text>
                    <Pressable
                        onPress={() => router.replace('/(main)/(tabs)/dashboard')}
                        className="mt-6 rounded-full bg-[#001428] px-6 py-3"
                    >
                        <Text className="font-geist-semibold text-sm text-white">Back to Dashboard</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const answers = results.answers ?? [];
    const correctCount = results.correctCount ?? 0;
    const totalCount = results.questionCount ?? answers.length;
    const incorrectCount = totalCount - correctCount;
    const accuracyPercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const passed = accuracyPercent >= 60;

    const displayedAnswers = answers
        .map((a, idx) => ({ ...a, number: idx + 1 }))
        .filter((a, idx) => {
            if (selectedIdx !== null) return idx === selectedIdx;
            if (filter === 'correct') return a.correct;
            if (filter === 'incorrect') return !a.correct;
            return true;
        });

    const subjectLabel = results.sourceTitle || results.topicName || 'Practice Quiz';
    const diffLabel = results.startingDifficulty
        ? `Adaptive · ${results.startingDifficulty.charAt(0).toUpperCase()}${results.startingDifficulty.slice(1)}`
        : 'Adaptive';

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
            <GlassBackdrop />
            <View style={{ zIndex: 1 }}>
                <MaterialScreenHeader
                    title="Quiz Results"
                    onBack={() => router.replace('/(main)/(tabs)/dashboard')}
                />
            </View>

            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 10, gap: 16, paddingBottom: 28 }}
            >
                {/* 3D Dark Score Summary Hero (Figma 12:150) */}
                <Motion3DCard
                    delay={40}
                    offsetY={18}
                    scaleFrom={0.96}
                    restingRotateX={4}
                    restingRotateY={3}
                    perspective={1000}
                    className="gap-3.5 rounded-[28px] bg-[#001428] p-5"
                    style={[{ borderCurve: 'continuous' }, APPLE_HERO_STYLE]}
                >
                    <View className="flex-row items-center justify-between gap-2">
                        <View className="gap-0.5">
                            <Text
                                style={{ fontVariant: ['tabular-nums'] }}
                                className="font-geist-bold text-[28px] leading-[34px] tracking-tight text-[#0BB5F4]"
                            >
                                {accuracyPercent}%
                            </Text>
                            <Text
                                style={{ fontVariant: ['tabular-nums'] }}
                                className="font-geist-medium text-xs text-[#CBD5E1]"
                            >
                                {correctCount} of {totalCount} Correct · {accuracyPercent >= 80 ? 'Great work!' : passed ? 'Solid effort!' : 'Keep practicing'}
                            </Text>
                        </View>

                        <View className={`rounded-full px-3 py-1.5 ${passed ? 'bg-[#064E3B]' : 'bg-[#4C0519]'}`}>
                            <Text className={`font-geist-semibold text-[11px] ${passed ? 'text-[#6EE7B7]' : 'text-[#FDA4AF]'}`}>
                                {passed ? 'Passed' : 'Needs Review'}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row gap-2.5">
                        <View className="flex-1 gap-0.5 rounded-[16px] bg-[#0A2540] px-3 py-2.5">
                            <Text className="font-geist-semibold text-[11px] text-[#94A3B8]">Subject</Text>
                            <Text numberOfLines={1} className="font-geist-medium text-xs text-white">
                                {subjectLabel}
                            </Text>
                        </View>
                        <View className="flex-1 gap-0.5 rounded-[16px] bg-[#0A2540] px-3 py-2.5">
                            <Text className="font-geist-semibold text-[11px] text-[#94A3B8]">Difficulty</Text>
                            <Text numberOfLines={1} className="font-geist-medium text-xs text-white">
                                {diffLabel}
                            </Text>
                        </View>
                    </View>
                </Motion3DCard>

                {/* Question Breakdown Numbered Wave Card (Figma 12:164..186) */}
                {answers.length > 0 && (
                    <MotionEntrance
                        delay={110}
                        duration={360}
                        offsetY={12}
                        className="gap-2.5 rounded-[22px] border border-[#E2E8F0] bg-white px-4 py-3.5"
                        style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                    >
                        <View className="flex-row items-center justify-between">
                            <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                                Question Breakdown
                            </Text>
                            {selectedIdx !== null && (
                                <Pressable onPress={() => setSelectedIdx(null)}>
                                    <Text className="font-geist-semibold text-[11px] text-[#0284C7]">Show all</Text>
                                </Pressable>
                            )}
                        </View>
                        <View className="flex-row flex-wrap gap-1.5">
                            {answers.map((a, idx) => {
                                const isFocused = selectedIdx === idx;
                                return (
                                    <MotionDotPop
                                        key={a.questionId || idx}
                                        delay={180 + Math.min(idx, 20) * 40}
                                    >
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel={`Question ${idx + 1}, ${a.correct ? 'correct' : 'incorrect'}`}
                                            onPress={() => setSelectedIdx(isFocused ? null : idx)}
                                            style={{
                                                borderWidth: isFocused ? 1.5 : 0,
                                                borderColor: '#001428',
                                            }}
                                            className={`h-7 min-w-[28px] items-center justify-center rounded-[10px] px-2 ${
                                                a.correct ? 'bg-[#DCFCE7]' : 'bg-[#FFE4E6]'
                                            }`}
                                        >
                                            <Text
                                                style={{ fontVariant: ['tabular-nums'] }}
                                                className={`font-geist-semibold text-[11px] ${
                                                    a.correct ? 'text-[#059669]' : 'text-[#F43F5E]'
                                                }`}
                                            >
                                                {idx + 1}
                                            </Text>
                                        </Pressable>
                                    </MotionDotPop>
                                );
                            })}
                        </View>
                    </MotionEntrance>
                )}

                {/* Filter Pills */}
                {selectedIdx === null && (
                    <View className="flex-row gap-2">
                        {[
                            { id: 'all', label: `All (${answers.length})` },
                            { id: 'incorrect', label: `Needs Review (${incorrectCount})` },
                            { id: 'correct', label: `Correct (${correctCount})` },
                        ].map(tab => {
                            const selected = filter === tab.id;
                            return (
                                <Pressable
                                    key={tab.id}
                                    accessibilityRole="tab"
                                    accessibilityState={{ selected }}
                                    onPress={() => setFilter(tab.id)}
                                    className={`flex-1 items-center justify-center rounded-full py-2 ${
                                        selected ? 'bg-[#001428]' : 'border border-[#E2E8F0] bg-white'
                                    }`}
                                >
                                    <Text className={`font-geist-semibold text-[11px] ${selected ? 'text-white' : 'text-[#526071]'}`}>
                                        {tab.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                )}

                {/* AI Explanation Cards (Figma 12:187..201) */}
                <View className="gap-3">
                    {displayedAnswers.length === 0 ? (
                        <View
                            className="items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white p-6"
                            style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                        >
                            <View className={`mb-2 h-11 w-11 items-center justify-center rounded-full ${filter === 'incorrect' ? 'bg-[#DCFCE7]' : 'bg-[#FFE4E6]'}`}>
                                {filter === 'incorrect' ? (
                                    <IconCheck size={20} color="#059669" strokeWidth={2.5} />
                                ) : (
                                    <IconX size={20} color="#F43F5E" strokeWidth={2.5} />
                                )}
                            </View>
                            <Text className="font-geist-semibold text-sm text-[#001428]">
                                {filter === 'incorrect' ? 'Perfect Score!' : 'No matching questions'}
                            </Text>
                        </View>
                    ) : (
                        displayedAnswers.map((item, idx) => {
                            const selectedOption = item.options?.find(o => o.id === item.selectedOptionId);
                            const correctOption = item.options?.find(o => o.id === item.correctOptionId);

                            return (
                                <MotionEntrance
                                    key={item.questionId || idx}
                                    delay={180 + Math.min(idx, 6) * 55}
                                    duration={340}
                                    offsetY={14}
                                    className="gap-2.5 rounded-[24px] border border-[#E2E8F0] bg-white p-4"
                                    style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                                >
                                    {/* Top Pill Row */}
                                    <View className="flex-row items-center justify-between gap-2">
                                        <View className={`rounded-full px-3 py-1.5 ${item.correct ? 'bg-[#DCFCE7]' : 'bg-[#FFE4E6]'}`}>
                                            <Text className={`font-geist-semibold text-[11px] ${item.correct ? 'text-[#059669]' : 'text-[#F43F5E]'}`}>
                                                Q{item.number} · {item.correct ? 'Correct' : 'Needs Review'}
                                            </Text>
                                        </View>
                                        <View className="rounded-full bg-[#D4F2FE] px-3 py-1.5">
                                            <Text className="font-geist-semibold text-[11px] text-[#0284C7]">
                                                AI Feedback
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Prompt */}
                                    <Text className="font-geist-medium text-sm leading-5 text-[#001428]">
                                        {item.prompt}
                                    </Text>

                                    {item.code?.text && (
                                        <View className="overflow-hidden rounded-[16px] bg-[#0A2540] p-3">
                                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                                <Text className="font-mono text-xs text-[#D4F2FE]">
                                                    {item.code.text}
                                                </Text>
                                            </ScrollView>
                                        </View>
                                    )}

                                    {/* Yours / Correct Answer Pills */}
                                    <View className="flex-row flex-wrap gap-2">
                                        <View className={`rounded-full px-3 py-1.5 ${item.correct ? 'bg-[#DCFCE7]' : 'bg-[#FFE4E6]'}`}>
                                            <Text className={`font-geist-semibold text-[11px] ${item.correct ? 'text-[#059669]' : 'text-[#F43F5E]'}`}>
                                                Yours: {selectedOption ? selectedOption.text : 'None'}
                                            </Text>
                                        </View>
                                        {!item.correct && correctOption && (
                                            <View className="rounded-full bg-[#DCFCE7] px-3 py-1.5">
                                                <Text className="font-geist-semibold text-[11px] text-[#059669]">
                                                    Correct: {correctOption.text}
                                                </Text>
                                            </View>
                                        )}
                                    </View>

                                    {/* Ice Wash AI Explanation & Citation Box */}
                                    {(item.explanation || (item.sources && item.sources.length > 0)) && (
                                        <View className="gap-1.5 rounded-[16px] bg-[#EFF9FF] px-3.5 py-3">
                                            {item.explanation ? (
                                                <Text className="font-geist-medium text-xs leading-[18px] text-[#001428]">
                                                    {item.explanation}
                                                </Text>
                                            ) : null}
                                            {item.sources?.map((src, sIdx) => (
                                                <Text key={sIdx} className="font-geist-semibold text-[11px] text-[#0284C7]">
                                                    {src.reference?.page ? `Citation · Page ${src.reference.page}: ` : 'Citation: '}
                                                    {src.excerpt ? `"${src.excerpt}"` : ''}
                                                </Text>
                                            ))}
                                        </View>
                                    )}
                                </MotionEntrance>
                            );
                        })
                    )}
                </View>
            </ScrollView>

            {/* Sticky Bottom CTA (Figma 12:202) */}
            <View style={{ zIndex: 2 }} className="border-t border-[#E2E8F0]/80 bg-[#F6F8FC]/95 px-6 py-4">
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Done. View Progress Report."
                    onPress={() => router.replace('/(main)/report')}
                    style={APPLE_HERO_STYLE}
                    className="min-h-[52px] items-center justify-center rounded-full bg-[#001428] active:opacity-90"
                >
                    <Text className="font-geist-semibold text-[15px] text-white">
                        Done · View Progress Report
                    </Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}
