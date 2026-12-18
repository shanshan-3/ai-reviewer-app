/* eslint-disable react-hooks/immutability */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
    Easing,
    ReduceMotion,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import IconRotate from '@tabler/icons-react-native/IconRotate';
import IconFlame from '@tabler/icons-react-native/IconFlame';
import IconCheck from '@tabler/icons-react-native/IconCheck';
import IconChevronLeft from '@tabler/icons-react-native/IconChevronLeft';
import IconX from '@tabler/icons-react-native/IconX';
import IconTrophy from '@tabler/icons-react-native/IconTrophy';
import { getFlashcardDeck, recordFlashcardReview } from '@/lib/flashcards';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionEntrance, MotionFloat } from '@/components/motion-primitives';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export default function FlashcardStudyPage() {
    const router = useRouter();
    const { setId } = useLocalSearchParams();

    const [deck, setDeck] = useState(null);
    const [cards, setCards] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [viewedBacks, setViewedBacks] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Completion state
    const [isCompleted, setIsCompleted] = useState(false);
    const [recordingReview, setRecordingReview] = useState(false);
    const [reviewRecorded, setReviewRecorded] = useState(false);

    // Direction and transition lock tracking for tactile card transitions
    const direction = useRef('none');
    const isTransitioning = useRef(false);
    const transitionTimer = useRef(null);

    // Reanimated 3D flip & stage animations
    const spin = useSharedValue(0);
    const cardTranslateX = useSharedValue(0);
    const cardScale = useSharedValue(1);
    const cardOpacity = useSharedValue(1);
    const progressWidth = useSharedValue(0);

    // Clear any pending transition timers on unmount
    useEffect(() => {
        return () => {
            if (transitionTimer.current) {
                clearTimeout(transitionTimer.current);
            }
        };
    }, []);

    const frontAnimatedStyle = useAnimatedStyle(() => {
        const rotateValue = interpolate(spin.value, [0, 180], [0, 180]);
        const tiltXValue = interpolate(spin.value, [0, 90, 180], [2, 0, 2]);
        const scaleValue = interpolate(spin.value, [0, 90, 180], [1, 0.95, 1]);
        return {
            transform: [
                { perspective: 950 },
                { rotateX: `${tiltXValue}deg` },
                { rotateY: `${rotateValue}deg` },
                { scale: scaleValue },
            ],
            backfaceVisibility: 'hidden',
            opacity: spin.value > 90 ? 0 : 1,
        };
    });

    const backAnimatedStyle = useAnimatedStyle(() => {
        const rotateValue = interpolate(spin.value, [0, 180], [180, 360]);
        const tiltXValue = interpolate(spin.value, [0, 90, 180], [2, 0, 2]);
        const scaleValue = interpolate(spin.value, [0, 90, 180], [1, 0.95, 1]);
        return {
            transform: [
                { perspective: 950 },
                { rotateX: `${tiltXValue}deg` },
                { rotateY: `${rotateValue}deg` },
                { scale: scaleValue },
            ],
            backfaceVisibility: 'hidden',
            opacity: spin.value < 90 ? 0 : 1,
        };
    });

    const stageAnimatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: cardTranslateX.value },
            { scale: cardScale.value },
        ],
        opacity: cardOpacity.value,
    }));

    const progressAnimatedStyle = useAnimatedStyle(() => ({
        width: `${progressWidth.value}%`,
    }));

    useEffect(() => {
        async function loadDeck() {
            setLoading(true);
            setError(null);
            try {
                const data = await getFlashcardDeck(setId);
                setDeck(data.set);
                setCards(data.set?.cards ?? []);
            } catch (err) {
                setError(err.message || 'Could not load flashcard deck.');
            } finally {
                setLoading(false);
            }
        }
        loadDeck();
    }, [setId]);

    // Animate smooth card advancement & entry
    useEffect(() => {
        if (direction.current === 'next') {
            cardTranslateX.value = 28;
            cardScale.value = 0.98;
            cardOpacity.value = 0;
        } else if (direction.current === 'prev') {
            cardTranslateX.value = -28;
            cardScale.value = 0.98;
            cardOpacity.value = 0;
        } else if (direction.current === 'shuffle') {
            cardTranslateX.value = 0;
            cardScale.value = 0.94;
            cardOpacity.value = 0;
        }

        cardTranslateX.value = withSpring(0, {
            duration: 300,
            dampingRatio: 0.85,
            reduceMotion: ReduceMotion.System,
        });
        cardScale.value = withSpring(1, {
            duration: 300,
            dampingRatio: 0.85,
            reduceMotion: ReduceMotion.System,
        });
        cardOpacity.value = withTiming(1, {
            duration: 190,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
        });
    }, [currentIndex, cardTranslateX, cardScale, cardOpacity]);

    // Animate progress bar across steps
    useEffect(() => {
        const total = cards.length;
        const percent = total > 0 ? ((currentIndex + 1) / total) * 100 : 0;
        progressWidth.value = withTiming(percent, {
            duration: 260,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
        });
    }, [currentIndex, cards.length, progressWidth]);

    const handleFlip = useCallback(() => {
        setIsFlipped(prev => {
            const next = !prev;
            spin.value = withSpring(next ? 180 : 0, {
                duration: 380,
                dampingRatio: 0.85,
                reduceMotion: ReduceMotion.System,
            });
            if (next) {
                setViewedBacks(current => new Set(current).add(currentIndex));
            }
            return next;
        });
    }, [currentIndex, spin]);

    function handleNext() {
        if (currentIndex < cards.length - 1) {
            if (isTransitioning.current) return;
            isTransitioning.current = true;
            direction.current = 'next';

            // Smoothly slide out current card while maintaining its current face (no flashing to term)
            cardTranslateX.value = withTiming(-28, { duration: 110, easing: EASE_OUT });
            cardOpacity.value = withTiming(0, { duration: 110, easing: EASE_OUT });

            transitionTimer.current = setTimeout(() => {
                spin.value = 0;
                setIsFlipped(false);
                setCurrentIndex(prev => prev + 1);
                isTransitioning.current = false;
            }, 110);
        } else {
            finishStudy();
        }
    }

    async function finishStudy() {
        setIsCompleted(true);
        const totalCards = cards.length;
        const allBacksViewed = viewedBacks.size >= totalCards;

        if (allBacksViewed && totalCards > 0 && !reviewRecorded) {
            setRecordingReview(true);
            try {
                await recordFlashcardReview(setId, totalCards);
                setReviewRecorded(true);
            } catch {
                // Non-blocking review logging failure
            } finally {
                setRecordingReview(false);
            }
        }
    }

    function handleRestart() {
        if (isTransitioning.current) return;
        isTransitioning.current = true;
        direction.current = 'shuffle';

        cardOpacity.value = withTiming(0, { duration: 100, easing: EASE_OUT });
        cardScale.value = withTiming(0.95, { duration: 100, easing: EASE_OUT });

        transitionTimer.current = setTimeout(() => {
            spin.value = 0;
            setCurrentIndex(0);
            setIsFlipped(false);
            setViewedBacks(new Set());
            setIsCompleted(false);
            isTransitioning.current = false;
        }, 100);
    }

    function handleShuffle() {
        if (isTransitioning.current) return;
        isTransitioning.current = true;
        direction.current = 'shuffle';

        cardOpacity.value = withTiming(0, { duration: 100, easing: EASE_OUT });
        cardScale.value = withTiming(0.95, { duration: 100, easing: EASE_OUT });

        transitionTimer.current = setTimeout(() => {
            spin.value = 0;
            const shuffled = [...cards].sort(() => Math.random() - 0.5);
            setCards(shuffled);
            setCurrentIndex(0);
            setIsFlipped(false);
            setViewedBacks(new Set());
            isTransitioning.current = false;
        }, 100);
    }

    if (loading) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F6F8FC]">
                <GlassBackdrop />
                <View style={{ zIndex: 1 }} className="items-center gap-3">
                    <ActivityIndicator size="small" color="#0BB5F4" />
                    <Text className="font-geist text-xs text-[#64748B]">Loading deck…</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (error || !deck) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F6F8FC] p-6">
                <GlassBackdrop />
                <View style={{ zIndex: 1 }} className="items-center gap-4">
                    <Text className="font-geist-bold text-base text-[#001428]">
                        {error || 'Deck not found'}
                    </Text>
                    <Pressable
                        onPress={() => router.back()}
                        className="rounded-full bg-[#001428] px-6 py-2.5 active:opacity-80"
                    >
                        <Text className="font-geist-semibold text-xs text-white">Back</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const currentCard = cards[currentIndex];
    const totalCards = cards.length;
    const allBacksViewed = viewedBacks.size >= totalCards;

    // Completion View
    if (isCompleted) {
        return (
            <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
                <GlassBackdrop />
                {/* Floating Header */}
                <View style={{ zIndex: 1 }} className="flex-row items-center justify-between px-5 py-2.5">
                    <Pressable
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Close deck summary"
                        onPress={() => router.back()}
                        style={APPLE_CARD_STYLE}
                        className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0]/80 bg-white active:opacity-80"
                    >
                        <IconX size={18} color="#001428" strokeWidth={2.2} />
                    </Pressable>
                    <Text className="font-geist-bold text-[17px] tracking-tight text-[#001428]">
                        Session Complete
                    </Text>
                    <View className="w-10" />
                </View>

                <ScrollView
                    style={{ flex: 1, zIndex: 1 }}
                    contentContainerStyle={{ padding: 24, alignItems: 'center', gap: 20, paddingBottom: 60 }}
                    showsVerticalScrollIndicator={false}
                >
                    <MotionEntrance delay={40} duration={400} offsetY={12} scaleFrom={0.86} className="mt-8">
                        <MotionFloat amplitude={4} duration={1450} delay={450}>
                            <View className="h-24 w-24 items-center justify-center rounded-[28px] bg-[#DCFCE7]" style={{ borderCurve: 'continuous' }}>
                                <IconTrophy size={42} color="#059669" strokeWidth={1.9} accessible={false} />
                            </View>
                        </MotionFloat>
                    </MotionEntrance>

                    <MotionEntrance delay={140} duration={360} offsetY={10} className="items-center gap-1.5">
                        <Text className="font-geist-bold text-2xl tracking-tight text-[#001428]">
                            Deck Complete!
                        </Text>
                        <Text className="max-w-xs text-center font-geist text-sm leading-5 text-[#64748B]">
                            {`${totalCards} terms reviewed in "${deck.title}".`}
                        </Text>
                    </MotionEntrance>

                    {/* Streak Milestone Pill */}
                    <MotionEntrance delay={220} duration={360} offsetY={12} className="w-full">
                        {allBacksViewed ? (
                            <View
                                className="w-full flex-row items-center gap-3 rounded-[22px] border border-[#0BB5F4]/30 bg-[#ECFAFF] p-4"
                                style={{ borderCurve: 'continuous' }}
                            >
                                <View className="h-10 w-10 items-center justify-center rounded-full bg-[#D4F2FE]">
                                    <IconFlame size={19} color="#008AC7" strokeWidth={2} />
                                </View>
                                <View className="flex-1">
                                    <Text className="font-geist-bold text-xs text-[#001428]">
                                        Daily Study Goal Completed
                                    </Text>
                                    <Text className="mt-0.5 font-geist text-[11px] text-[#475569]">
                                        {recordingReview
                                            ? 'Saving streak progress…'
                                            : 'This flashcard session counts toward your daily study streak.'}
                                    </Text>
                                </View>
                            </View>
                        ) : (
                            <View
                                className="w-full flex-row items-center gap-3 rounded-[22px] border border-[#E2E8F0]/90 bg-white p-4"
                                style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                            >
                                <View className="h-10 w-10 items-center justify-center rounded-full bg-[#FEF3C7]">
                                    <IconFlame size={19} color="#D97706" strokeWidth={2} />
                                </View>
                                <View className="flex-1">
                                    <Text className="font-geist-bold text-xs text-[#001428]">
                                        Study Streak Incomplete
                                    </Text>
                                    <Text className="mt-0.5 font-geist text-[11px] text-[#64748B]">
                                        {`Flip all cards to qualify for today's streak (${viewedBacks.size}/${totalCards} viewed).`}
                                    </Text>
                                </View>
                            </View>
                        )}
                    </MotionEntrance>

                    {/* Actions */}
                    <MotionEntrance delay={300} duration={360} offsetY={12} className="mt-2 w-full gap-3">
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Study again"
                            onPress={handleRestart}
                            className="w-full items-center justify-center rounded-full bg-[#001428] py-4 active:opacity-90"
                            style={APPLE_HERO_STYLE}
                        >
                            <Text className="font-geist-semibold text-sm text-white">Study Again</Text>
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Done"
                            onPress={() => router.back()}
                            className="w-full items-center justify-center rounded-full border border-[#E2E8F0] bg-white py-3.5 active:bg-[#F6F8FC]"
                        >
                            <Text className="font-geist-semibold text-sm text-[#001428]">
                                Done
                            </Text>
                        </Pressable>
                    </MotionEntrance>
                </ScrollView>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
            <GlassBackdrop />
            {/* Floating Header (Figma Flashcards / 02 Study Deck 9:203) */}
            <View style={{ zIndex: 1 }} className="flex-row items-center justify-between px-5 py-2.5">
                <Pressable
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Back to flashcards"
                    onPress={() => router.back()}
                    className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-80"
                >
                    <IconChevronLeft size={19} color="#001428" strokeWidth={2.2} />
                </Pressable>

                <View className="max-w-[220px] rounded-full border border-[#E2E8F0] bg-white px-4 py-2">
                    <Text
                        numberOfLines={1}
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="font-geist-medium text-xs text-[#001428]"
                    >
                        {deck.title} · {currentIndex + 1} / {totalCards}
                    </Text>
                </View>

                <Pressable
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Shuffle cards"
                    onPress={handleShuffle}
                    className="h-10 w-10 items-center justify-center rounded-full bg-[#D4F2FE] active:opacity-80"
                >
                    <IconRotate size={17} color="#0284C7" strokeWidth={2.1} />
                </Pressable>
            </View>

            {/* Progress Bar (Figma 9:212 — 7px cyan progress) */}
            <View style={{ zIndex: 1 }} className="mx-6 mt-1.5 h-[7px] overflow-hidden rounded-full bg-[#EEF2F7]">
                <Animated.View style={[{ height: '100%' }, progressAnimatedStyle]}>
                    <View className="h-full w-full rounded-full bg-[#0BB5F4]" />
                </Animated.View>
            </View>

            {/* 3D Card Stage with Stacked Depth (Figma 30:60) */}
            <View style={{ flex: 1, zIndex: 1 }} className="justify-center px-6 py-4">
                <View className="relative min-h-[430px] w-full justify-center">
                    {/* Deck Layer 3 (#E8EEFF) */}
                    {currentIndex < totalCards - 2 && (
                        <View
                            pointerEvents="none"
                            style={{
                                position: 'absolute',
                                top: 26,
                                left: 22,
                                right: 22,
                                bottom: -16,
                                borderCurve: 'continuous',
                                transform: [
                                    { perspective: 950 },
                                    { rotateX: '4deg' },
                                ],
                            }}
                            className="rounded-[32px] bg-[#E8EEFF]"
                        />
                    )}
                    {/* Deck Layer 2 (#D4F2FE) */}
                    {currentIndex < totalCards - 1 && (
                        <View
                            pointerEvents="none"
                            style={{
                                position: 'absolute',
                                top: 14,
                                left: 11,
                                right: 11,
                                bottom: -6,
                                borderCurve: 'continuous',
                                transform: [
                                    { perspective: 950 },
                                    { rotateX: '2deg' },
                                ],
                            }}
                            className="rounded-[32px] bg-[#D4F2FE]"
                        />
                    )}

                    {/* Main Interactive 3D Flip Card */}
                    <Animated.View
                        style={[{ width: '100%', minHeight: 430, justifyContent: 'center' }, stageAnimatedStyle]}
                    >
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Flashcard: ${currentCard?.term || ''}. ${isFlipped ? 'Definition' : 'Term'}. Tap to flip.`}
                            onPress={handleFlip}
                            className="relative min-h-[430px] w-full justify-center active:opacity-95"
                        >
                            {/* Front Face (White Figma 9:216) */}
                            <Animated.View style={[{ width: '100%', minHeight: 430 }, frontAnimatedStyle]}>
                                <View
                                    style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                                    className="min-h-[430px] w-full items-center justify-between rounded-[32px] border border-[#E2E8F0] bg-white p-6"
                                >
                                    <View className="w-full flex-row items-center justify-between">
                                        <View className="rounded-full bg-[#D4F2FE] px-3 py-1.5">
                                            <Text className="font-geist-semibold text-[11px] text-[#0284C7]">
                                                FRONT · TECHNICAL TERM
                                            </Text>
                                        </View>
                                        <View className="rounded-full bg-[#EEF2F7] px-3 py-1.5">
                                            <Text
                                                style={{ fontVariant: ['tabular-nums'] }}
                                                className="font-geist-semibold text-[11px] text-[#526071]"
                                            >
                                                {currentIndex + 1} / {totalCards}
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="items-center justify-center px-3 py-10">
                                        <Text className="text-center font-geist-bold text-[26px] leading-[34px] tracking-tight text-[#001428]">
                                            {currentCard?.term}
                                        </Text>
                                    </View>

                                    <View className="flex-row items-center gap-1.5">
                                        <IconRotate size={14} color="#94A3B8" strokeWidth={2} />
                                        <Text className="font-geist-medium text-xs text-[#94A3B8]">
                                            Tap card to flip for definition
                                        </Text>
                                    </View>
                                </View>
                            </Animated.View>

                            {/* Back Face (Deep Navy Figma 30:64) */}
                            <Animated.View
                                style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, backAnimatedStyle]}
                            >
                                <View
                                    style={[
                                        { borderCurve: 'continuous', borderWidth: 1.5, borderColor: 'rgba(11,181,244,0.45)' },
                                        APPLE_HERO_STYLE,
                                    ]}
                                    className="min-h-[430px] w-full items-center justify-between rounded-[32px] bg-[#001428] p-6"
                                >
                                    <View className="w-full flex-row items-center justify-between">
                                        <View className="rounded-full bg-[#0BB5F4]/20 px-3 py-1.5">
                                            <Text className="font-geist-semibold text-[11px] text-[#67D4FB]">
                                                BACK · DEFINITION
                                            </Text>
                                        </View>
                                        <View className="rounded-full bg-[#163A5F] px-3 py-1.5">
                                            <Text
                                                style={{ fontVariant: ['tabular-nums'] }}
                                                className="font-geist-semibold text-[11px] text-[#CBD5E1]"
                                            >
                                                {currentIndex + 1} / {totalCards}
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="items-center justify-center gap-3.5 px-2 py-8">
                                        <Text className="text-center font-geist-semibold text-[18px] leading-6 tracking-tight text-[#0BB5F4]">
                                            {currentCard?.term}
                                        </Text>
                                        <Text className="text-center font-geist text-sm leading-5 text-[#E2E8F0]">
                                            {currentCard?.definition}
                                        </Text>
                                    </View>

                                    <Text numberOfLines={1} className="font-geist-medium text-xs text-[#94A3B8]">
                                        {deck.title}
                                    </Text>
                                </View>
                            </Animated.View>
                        </Pressable>
                    </Animated.View>
                </View>
            </View>

            {/* Recall Controls (Figma 9:230 — Still Learning / Got It!) */}
            <View style={{ zIndex: 2 }} className="flex-row items-center gap-3.5 px-6 pb-5 pt-2">
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Still Learning"
                    onPress={() => {
                        if (!isFlipped) {
                            handleFlip();
                        } else {
                            handleNext();
                        }
                    }}
                    className="h-[58px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#FFE4E6] active:opacity-85"
                >
                    <IconX size={18} color="#F43F5E" strokeWidth={2.4} />
                    <Text className="font-geist-semibold text-[15px] text-[#F43F5E]">
                        Still Learning
                    </Text>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={currentIndex === totalCards - 1 ? 'Got It! Finish deck' : 'Got It! Next card'}
                    onPress={() => {
                        setViewedBacks(current => new Set(current).add(currentIndex));
                        handleNext();
                    }}
                    style={APPLE_HERO_STYLE}
                    className="h-[58px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#001428] active:opacity-90"
                >
                    <IconCheck size={18} color="#FFFFFF" strokeWidth={2.4} />
                    <Text className="font-geist-semibold text-[15px] text-white">
                        {currentIndex === totalCards - 1 ? 'Got It! Done' : 'Got It!'}
                    </Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}
