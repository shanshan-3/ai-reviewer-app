import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import IconX from '@tabler/icons-react-native/IconX';
import QuestionCard from '@/components/question-card';
import { getStudySession, submitStudyAnswer } from '@/lib/quizzes';
import { APPLE_HERO_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionProgressBar } from '@/components/motion-primitives';

export default function AnsweringPage() {
    const { sessionId } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const bottomInset = Math.max(16, insets.bottom + 8);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [session, setSession] = useState(null);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [selectedOptionId, setSelectedOptionId] = useState(null);
    const [error, setError] = useState(null);

    const promptLeave = useCallback(() => {
        Alert.alert(
            'Leave Quiz?',
            'Progress will be saved.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Exit',
                    style: 'destructive',
                    onPress: () => router.replace('/(main)/(tabs)/quizzes'),
                },
            ]
        );
    }, [router]);

    // Android hardware back button handler: prompt confirmation to avoid accidental exit
    useEffect(() => {
        const onBackPress = () => {
            promptLeave();
            return true; // prevent default exit
        };
        const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
        return () => subscription.remove();
    }, [promptLeave]);

    useEffect(() => {
        async function fetchSession() {
            setLoading(true);
            setError(null);
            try {
                const res = await getStudySession(sessionId);
                if (res.session?.status === 'completed') {
                    router.replace(`/(main)/quizzes/${sessionId}/results`);
                    return;
                }
                setSession(res.session);
                setCurrentQuestion(res.currentQuestion);
            } catch (err) {
                setError(err.message || 'Could not load quiz session.');
            } finally {
                setLoading(false);
            }
        }
        if (sessionId) fetchSession();
    }, [sessionId, router]);

    async function handleSubmit() {
        if (!selectedOptionId || !currentQuestion || submitting) return;
        setSubmitting(true);
        setError(null);
        try {
            const res = await submitStudyAnswer(sessionId, currentQuestion.id, selectedOptionId);
            if (res.session?.status === 'completed') {
                router.replace(`/(main)/quizzes/${sessionId}/results`);
                return;
            }
            setSession(res.session);
            setCurrentQuestion(res.currentQuestion);
            setSelectedOptionId(null);
        } catch (err) {
            setError(err.message || 'Submission failed. Please retry.');
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F6F8FC]">
                <GlassBackdrop />
                <View style={{ zIndex: 1 }} className="items-center">
                    <ActivityIndicator size="large" color="#0BB5F4" />
                    <Text className="mt-3 font-geist text-sm text-[#64748B]">Loading quiz session...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (error && !currentQuestion) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F6F8FC] p-6">
                <GlassBackdrop />
                <View style={{ zIndex: 1 }} className="items-center">
                    <Text className="text-center font-geist-semibold text-lg text-[#001428]">Could not load quiz</Text>
                    <Text className="mt-2 text-center font-geist text-sm text-[#64748B]">{error}</Text>
                    <Pressable
                        onPress={() => router.replace('/(main)/(tabs)/quizzes')}
                        className="mt-6 rounded-full bg-[#001428] px-6 py-3"
                    >
                        <Text className="font-geist-semibold text-sm text-white">Return to Quizzes</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const currentNumber = (session?.answeredCount ?? session?.answered_count ?? 0) + 1;
    const totalCount = session?.questionCount ?? session?.question_count ?? 1;
    const isLastQuestion = currentNumber >= totalCount;
    const progressPercent = Math.min(100, Math.round((((session?.answeredCount ?? session?.answered_count ?? 0)) / totalCount) * 100));
    const qType = session?.questionType || currentQuestion?.type;
    const badgeInfo = qType === 'coding_syntax'
        ? { label: 'Coding', bg: 'bg-[#EDE9FE]', text: 'text-[#7C3AED]' }
        : qType === 'true_false'
        ? { label: 'T / F', bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]' }
        : { label: currentQuestion?.difficulty ? `${currentQuestion.difficulty}` : 'Quiz', bg: 'bg-[#D4F2FE]', text: 'text-[#0284C7]' };

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right']}>
            <GlassBackdrop />
            {/* Floating Header + Cyan Progress (Figma Quizzes / 02 Live Quiz Session 12:91) */}
            <View style={{ zIndex: 1 }} className="px-5 pb-2 pt-2.5">
                <View className="flex-row items-center justify-between">
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Leave quiz"
                        onPress={promptLeave}
                        className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-80"
                    >
                        <IconX size={17} color="#001428" strokeWidth={2.2} />
                    </Pressable>

                    <View className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2">
                        <Text style={{ fontVariant: ['tabular-nums'] }} className="font-geist-medium text-xs text-[#001428]">
                            Question {currentNumber} of {totalCount}
                        </Text>
                    </View>

                    <View className={`rounded-full px-3 py-1.5 ${badgeInfo.bg}`}>
                        <Text className={`font-geist-semibold text-[11px] capitalize ${badgeInfo.text}`}>
                            {badgeInfo.label}
                        </Text>
                    </View>
                </View>

                {/* Animated Cyan Progress bar */}
                <View className="mt-3.5 px-1">
                    <MotionProgressBar
                        percent={Math.max(progressPercent, Math.round((1 / totalCount) * 100))}
                        delay={0}
                        duration={320}
                        trackClassName="h-[7px] w-full overflow-hidden rounded-full bg-[#EEF2F7]"
                        fillClassName="h-full rounded-full bg-[#0BB5F4]"
                    />
                </View>
            </View>

            {/* Question Body */}
            <ScrollView style={{ flex: 1, zIndex: 1 }} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 14, paddingBottom: 96 + bottomInset }}>
                {error && (
                    <View
                        className="mb-4 rounded-[20px] border border-rose-200 bg-[#FFE4E6] p-4"
                        style={{ borderCurve: 'continuous' }}
                    >
                        <Text className="font-geist-medium text-xs text-[#BE123C]">{error}</Text>
                    </View>
                )}

                <QuestionCard
                    question={currentQuestion}
                    selectedOptionId={selectedOptionId}
                    onSelectOption={optId => {
                        setSelectedOptionId(optId);
                        setError(null);
                    }}
                    disabled={submitting}
                />
            </ScrollView>

            {/* Bottom Sticky Action Bar (Figma 12:127) */}
            <View
                style={{ paddingBottom: bottomInset, zIndex: 2 }}
                className="absolute bottom-0 left-0 right-0 border-t border-[#E2E8F0]/80 bg-[#F6F8FC]/95 px-6 pt-3.5"
            >
                <Pressable
                    disabled={!selectedOptionId || submitting}
                    accessibilityRole="button"
                    accessibilityLabel={isLastQuestion ? 'Submit & Finish' : 'Submit Answer'}
                    onPress={handleSubmit}
                    className="active:opacity-90"
                >
                    <View
                        style={
                            !selectedOptionId || submitting
                                ? { backgroundColor: '#E2E8F0', borderRadius: 999 }
                                : [APPLE_HERO_STYLE, { backgroundColor: '#001428', borderRadius: 999 }]
                        }
                        className="min-h-[52px] flex-row items-center justify-center"
                    >
                        {submitting ? (
                            <ActivityIndicator size="small" color="white" />
                        ) : (
                            <Text
                                style={{ color: !selectedOptionId ? '#94A3B8' : '#FFFFFF' }}
                                className="font-geist-semibold text-[15px]"
                            >
                                {isLastQuestion ? 'Submit & Finish' : 'Submit Answer'}
                            </Text>
                        )}
                    </View>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}
