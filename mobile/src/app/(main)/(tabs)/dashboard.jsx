import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { SafeAreaView } from 'react-native-safe-area-context';
import IconUpload from '@tabler/icons-react-native/IconUpload';
import IconCloudUpload from '@tabler/icons-react-native/IconCloudUpload';
import IconSparkles from '@tabler/icons-react-native/IconSparkles';
import IconStack2 from '@tabler/icons-react-native/IconStack2';
import IconArrowUpRight from '@tabler/icons-react-native/IconArrowUpRight';
import IconBell from '@tabler/icons-react-native/IconBell';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import AuthButton from '@/components/AuthButton';
import AuthMessage from '@/components/AuthMessage';
import MaterialCard from '@/components/material-card';
import CardSkeletonList from '@/components/card-skeleton';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { Motion3DCard, MotionEntrance, MotionFloat } from '@/components/motion-primitives';
import { deleteMaterial, listMaterials } from '@/lib/materials';
import { listUserQuizzes } from '@/lib/quizzes';
import { getTopicRecommendations, getUserStreak } from '@/lib/progress';
import { getOwnProfile } from '@/lib/profile';
import { useSession } from '@/providers/session-provider';
import { useToast } from '@/providers/toast-provider';
import { THEME } from '@/lib/theme';

export default function DashboardPage() {
    const { session } = useSession();
    const showToast = useToast();
    const userId = session?.user.id;
    const [materials, setMaterials] = useState([]);
    const [activeQuiz, setActiveQuiz] = useState(null);
    const [quizzes, setQuizzes] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [streak, setStreak] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    const [message, setMessage] = useState('');
    const [nextOffset, setNextOffset] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const requestId = useRef(0);
    const working = useRef(false);
    const failedOffset = useRef(0);
    const hasLoaded = useRef(false);

    usePreventRemove(Boolean(deletingId), () =>
        Alert.alert('Deletion in progress', 'Wait for deletion to finish before leaving this screen.')
    );

    const load = useCallback(async (offset = 0, silent = false) => {
        if (!userId || working.current) return;
        working.current = true;
        const id = ++requestId.current;
        if (!hasLoaded.current && !silent) {
            setLoading(true);
        }
        setMessage('');
        try {
            const result = await listMaterials(offset);
            if (id !== requestId.current) return;
            setMaterials(value =>
                offset === 0
                    ? result.materials
                    : [...value, ...result.materials.filter(item => !value.some(existing => existing.id === item.id))]
            );
            setNextOffset(result.nextOffset);
            hasLoaded.current = true;

            listUserQuizzes()
                .then(res => {
                    const list = res.quizzes ?? [];
                    setQuizzes(list);
                    const active = list.find(q => q.session?.status === 'active');
                    setActiveQuiz(active || null);
                })
                .catch(() => {});

            getTopicRecommendations()
                .then(res => setRecommendations(res.recommendations ?? []))
                .catch(() => {});

            getUserStreak()
                .then(res => setStreak(res.streak ?? null))
                .catch(() => {});

            getOwnProfile()
                .then(res => { if (res) setProfile(res); })
                .catch(() => {});
        } catch (error) {
            if (id === requestId.current) {
                failedOffset.current = offset;
                setMessage(error.message || 'Could not load your modules.');
            }
        } finally {
            if (id === requestId.current) {
                working.current = false;
                setLoading(false);
            }
        }
    }, [userId]);

    useFocusEffect(useCallback(() => {
        setDeletingId(null);
        void load(0, hasLoaded.current);
        return () => { requestId.current++; working.current = false; };
    }, [load]));

    function confirmDeletion(material) {
        if (working.current || material.status === 'processing') return;
        Alert.alert(
            'Delete Module?',
            'This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => handleDeleteMaterial(material),
                },
            ]
        );
    }

    async function handleDeleteMaterial(targetMaterial) {
        if (!targetMaterial || working.current) return;
        const epoch = requestId.current;
        if (epoch !== requestId.current || working.current) return;
        working.current = true;
        const id = ++requestId.current;
        setDeletingId(targetMaterial.id);
        setMessage('');
        try {
            await deleteMaterial(targetMaterial.id);
            if (id !== requestId.current) return;
            setMaterials(value => value.filter(item => item.id !== targetMaterial.id));
            showToast('Module deleted');
            working.current = false;
            setDeletingId(null);
            await load();
        } catch (error) {
            if (id !== requestId.current) return;
            failedOffset.current = 0;
            setMessage(error.message || 'Could not delete this module. Refresh and try again.');
            working.current = false;
            setDeletingId(null);
        }
    }

    const email = session?.user?.email || '';
    const fullName = profile?.full_name || (email.includes('@') ? email.split('@')[0] : 'Student');
    const firstName = fullName.trim().split(/\s+/)[0] || 'Student';
    const initials = fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('') || 'R';

    const avgReadiness = useMemo(() => {
        const completed = quizzes.filter(q => q.session?.status === 'completed' && q.questionCount > 0);
        if (completed.length === 0) return null;
        const totalPct = completed.reduce(
            (sum, item) => sum + (item.session.correctCount / item.questionCount) * 100,
            0
        );
        return Math.round(totalPct / completed.length);
    }, [quizzes]);

    const currentStreak = streak?.currentStreak ?? 0;
    const isFreshEmpty = !loading && !message && materials.length === 0 && quizzes.length === 0;
    const topRec = recommendations[0] || null;

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right']}>
            <GlassBackdrop />
            <FlatList
                style={{ flex: 1, zIndex: 1 }}
                data={materials}
                keyExtractor={material => material.id}
                renderItem={({ item }) => (
                    <MaterialCard
                        material={item}
                        deleting={deletingId === item.id}
                        disabled={Boolean(deletingId) || loading}
                        onDelete={() => confirmDeletion(item)}
                        onPress={() =>
                            router.push({ pathname: '/(main)/materials/[materialId]', params: { materialId: item.id } })
                        }
                    />
                )}
                contentContainerStyle={{
                    flexGrow: 1,
                    width: '100%',
                    maxWidth: 720,
                    alignSelf: 'center',
                    paddingHorizontal: 24,
                    paddingTop: 10,
                    paddingBottom: 118,
                    gap: 12,
                }}
                showsVerticalScrollIndicator={false}
                refreshing={loading && materials.length > 0}
                onRefresh={() => load()}
                ListHeaderComponent={
                    <View className="gap-4 pb-1">
                        {/* Top Greeting Pill (Figma Tabs / 01 Dashboard 42:120) */}
                        <MotionEntrance delay={20} duration={300} offsetY={8} className="flex-row items-center justify-between">
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Hello, ${firstName}. Open profile.`}
                                onPress={() => router.push('/(main)/(tabs)/profile')}
                                className="flex-row items-center gap-2 rounded-full border border-[#E2E8F0] bg-white py-1 pl-1 pr-3.5 active:opacity-85"
                            >
                                <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-[#001428]">
                                    <Text className="font-geist-semibold text-[11px] text-[#0BB5F4]">
                                        {initials}
                                    </Text>
                                </View>
                                <Text numberOfLines={1} className="max-w-[180px] font-geist-medium text-xs text-[#001428]">
                                    Hello, {firstName}!
                                </Text>
                            </Pressable>
                            {isFreshEmpty && (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Open profile"
                                    onPress={() => router.push('/(main)/(tabs)/profile')}
                                    style={APPLE_CARD_STYLE}
                                    className="h-[38px] w-[38px] items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-80"
                                >
                                    <IconBell size={18} color="#001428" strokeWidth={1.9} accessible={false} />
                                </Pressable>
                            )}
                        </MotionEntrance>

                        {/* 2-Tone Display Headline */}
                        <MotionEntrance delay={50} duration={340} offsetY={10}>
                            <Text
                                accessibilityRole="header"
                                className="font-geist-bold text-[28px] leading-[34px] tracking-tight text-[#001428]"
                            >
                                {isFreshEmpty ? 'Ready to start\n' : 'Need help\n'}
                                <Text className="text-[#526071]">reviewing</Text> today?
                            </Text>
                        </MotionEntrance>

                        {/* 2-Card Bento Stats Row (Figma 42:133) */}
                        <View className="flex-row gap-3.5">
                            <MotionEntrance delay={80} duration={360} offsetY={12} className="flex-1">
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={`Study streak: ${currentStreak} days. View performance report.`}
                                    onPress={() => router.push('/(main)/report')}
                                    className="h-[134px] justify-between rounded-[24px] bg-[#D4F2FE] p-4 active:opacity-90"
                                >
                                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#0BB5F4]">
                                        <IconSparkles size={16} color="#FFFFFF" strokeWidth={2.2} accessible={false} />
                                    </View>
                                    <View>
                                        <Text
                                            numberOfLines={1}
                                            style={{ fontVariant: ['tabular-nums'] }}
                                            className="font-geist-bold text-[22px] leading-7 tracking-tight text-[#001428]"
                                        >
                                            {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
                                        </Text>
                                        <Text className="mt-0.5 font-geist-medium text-xs text-[#526071]">
                                            {currentStreak > 0 ? 'Study Streak' : 'Start your streak'}
                                        </Text>
                                    </View>
                                </Pressable>
                            </MotionEntrance>

                            <MotionEntrance delay={140} duration={360} offsetY={12} className="flex-1">
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={
                                        avgReadiness !== null
                                            ? `Average readiness: ${avgReadiness} percent. View performance report.`
                                            : 'No readiness score yet. View quizzes.'
                                    }
                                    onPress={() => router.push('/(main)/report')}
                                    style={APPLE_CARD_STYLE}
                                    className="h-[134px] justify-between rounded-[24px] border border-[#E2E8F0] bg-white p-4 active:opacity-90"
                                >
                                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EEF2F7]">
                                        <IconSparkles size={16} color="#001428" strokeWidth={2.2} accessible={false} />
                                    </View>
                                    <View>
                                        <Text
                                            numberOfLines={1}
                                            style={{ fontVariant: ['tabular-nums'] }}
                                            className="font-geist-bold text-[22px] leading-7 tracking-tight text-[#001428]"
                                        >
                                            {avgReadiness !== null ? `${avgReadiness}%` : '—'}
                                        </Text>
                                        <Text className="mt-0.5 font-geist-medium text-xs text-[#526071]">
                                            {avgReadiness !== null ? 'Avg Readiness' : 'No score yet'}
                                        </Text>
                                    </View>
                                </Pressable>
                            </MotionEntrance>
                        </View>

                        {/* Empty State: Guided Bento (Figma 69:109, no mascot) */}
                        {isFreshEmpty ? (
                            <View className="gap-4">
                                <MotionEntrance
                                    delay={180}
                                    duration={420}
                                    offsetY={16}
                                    scaleFrom={0.96}
                                    className="gap-4 rounded-[26px] border border-[#E2E8F0] bg-white p-5"
                                    style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                                >
                                    <View className="flex-row items-center gap-3.5">
                                        <View
                                            className="h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-[#D4F2FE]"
                                            style={{ borderCurve: 'continuous' }}
                                        >
                                            <MotionFloat amplitude={3.5} duration={1350} delay={600}>
                                                <IconCloudUpload size={26} color="#0284C7" strokeWidth={1.9} accessible={false} />
                                            </MotionFloat>
                                        </View>
                                        <View className="flex-1">
                                            <Text className="font-geist-bold text-[17px] leading-[22px] text-[#001428]">
                                                Start with one lecture
                                            </Text>
                                            <Text className="mt-1 font-geist text-[13px] leading-[18px] text-[#526071]">
                                                Upload a PDF or DOCX to unlock AI quizzes and flashcards.
                                            </Text>
                                        </View>
                                    </View>

                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel="Upload First Module"
                                        onPress={() => router.push('/(main)/materials/import')}
                                        style={APPLE_HERO_STYLE}
                                        className="min-h-[48px] items-center justify-center rounded-full bg-[#001428] px-5 py-3 active:opacity-90"
                                    >
                                        <Text className="font-geist-semibold text-[15px] text-white">
                                            Upload First Module
                                        </Text>
                                    </Pressable>
                                </MotionEntrance>

                                <MotionEntrance delay={240} duration={300} offsetY={8}>
                                    <Text className="font-geist-semibold text-[13px] text-[#526071]">
                                        Or try right away
                                    </Text>
                                </MotionEntrance>

                                <View className="flex-row gap-3">
                                    <MotionEntrance delay={280} duration={360} offsetY={12} className="flex-1">
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="Practice Quiz. Try a BSIT subject."
                                            onPress={() => router.push('/(main)/quizzes/create')}
                                            className="gap-2.5 rounded-[22px] bg-[#E8EEFF] p-4 active:opacity-85"
                                        >
                                            <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-white">
                                                <IconSparkles size={17} color="#5B7CFA" strokeWidth={2} accessible={false} />
                                            </View>
                                            <View>
                                                <Text className="font-geist-bold text-sm text-[#001428]">Practice Quiz</Text>
                                                <Text className="mt-0.5 font-geist text-xs text-[#526071]">Try a BSIT subject</Text>
                                            </View>
                                        </Pressable>
                                    </MotionEntrance>

                                    <MotionEntrance delay={340} duration={360} offsetY={12} className="flex-1">
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="Flashcards. Build a term deck."
                                            onPress={() => router.push('/(main)/flashcards/create')}
                                            className="gap-2.5 rounded-[22px] bg-[#DCFCE7] p-4 active:opacity-85"
                                        >
                                            <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-white">
                                                <IconStack2 size={17} color="#059669" strokeWidth={2} accessible={false} />
                                            </View>
                                            <View>
                                                <Text className="font-geist-bold text-sm text-[#001428]">Flashcards</Text>
                                                <Text className="mt-0.5 font-geist text-xs text-[#526071]">Build a term deck</Text>
                                            </View>
                                        </Pressable>
                                    </MotionEntrance>
                                </View>
                            </View>
                        ) : (
                            <>
                                {/* Quick Tools Stack (Figma 42:148 — 3 stacked pastel rows) */}
                                <View className="gap-2.5">
                                    <MotionEntrance delay={140} duration={340} offsetY={12}>
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="AI Quiz. MCQ, True/False and Coding."
                                            onPress={() => router.push('/(main)/quizzes/create')}
                                            className="flex-row items-center justify-between rounded-[22px] bg-[#E8EEFF] px-3.5 py-3 active:opacity-85"
                                        >
                                            <View className="flex-1 flex-row items-center gap-3 pr-3">
                                                <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
                                                    <IconSparkles size={18} color="#5B7CFA" strokeWidth={2} accessible={false} />
                                                </View>
                                                <View className="flex-1">
                                                    <Text className="font-geist-semibold text-[15px] text-[#001428]">AI Quiz</Text>
                                                    <Text numberOfLines={1} className="mt-0.5 font-geist-semibold text-[11px] text-[#526071]">
                                                        MCQ, True/False &amp; Coding
                                                    </Text>
                                                </View>
                                            </View>
                                            <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-white">
                                                <IconChevronRight size={15} color="#001428" strokeWidth={2.2} accessible={false} />
                                            </View>
                                        </Pressable>
                                    </MotionEntrance>

                                    <MotionEntrance delay={200} duration={340} offsetY={12}>
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="Flashcards. Study terms with 3D flip decks."
                                            onPress={() => router.push('/(main)/(tabs)/flashcards')}
                                            className="flex-row items-center justify-between rounded-[22px] bg-[#DCFCE7] px-3.5 py-3 active:opacity-85"
                                        >
                                            <View className="flex-1 flex-row items-center gap-3 pr-3">
                                                <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
                                                    <IconStack2 size={18} color="#059669" strokeWidth={2} accessible={false} />
                                                </View>
                                                <View className="flex-1">
                                                    <Text className="font-geist-semibold text-[15px] text-[#001428]">Flashcards</Text>
                                                    <Text numberOfLines={1} className="mt-0.5 font-geist-semibold text-[11px] text-[#526071]">
                                                        Study terms with 3D flip decks
                                                    </Text>
                                                </View>
                                            </View>
                                            <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-white">
                                                <IconChevronRight size={15} color="#001428" strokeWidth={2.2} accessible={false} />
                                            </View>
                                        </Pressable>
                                    </MotionEntrance>

                                    <MotionEntrance delay={260} duration={340} offsetY={12}>
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="Upload PDF. Import PDF or DOCX modules."
                                            accessibilityState={{ disabled: Boolean(deletingId) }}
                                            disabled={Boolean(deletingId)}
                                            onPress={() => router.push('/(main)/materials/import')}
                                            className="flex-row items-center justify-between rounded-[22px] bg-[#D4F2FE] px-3.5 py-3 active:opacity-85"
                                        >
                                            <View className="flex-1 flex-row items-center gap-3 pr-3">
                                                <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
                                                    <IconUpload size={18} color="#0284C7" strokeWidth={2} accessible={false} />
                                                </View>
                                                <View className="flex-1">
                                                    <Text className="font-geist-semibold text-[15px] text-[#001428]">Upload PDF</Text>
                                                    <Text numberOfLines={1} className="mt-0.5 font-geist-semibold text-[11px] text-[#526071]">
                                                        Import PDF or DOCX modules
                                                    </Text>
                                                </View>
                                            </View>
                                            <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-white">
                                                <IconChevronRight size={15} color="#001428" strokeWidth={2.2} accessible={false} />
                                            </View>
                                        </Pressable>
                                    </MotionEntrance>
                                </View>

                                {/* 3D Dark Focus Recommendation / Active Quiz Card (Figma 42:182) */}
                                <Motion3DCard delay={310} offsetY={18} scaleFrom={0.96} restingRotateX={3} restingRotateY={-2} perspective={1100}>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={
                                            activeQuiz
                                                ? `Resume active quiz ${activeQuiz.sourceTitle || 'Practice Quiz'}`
                                                : topRec
                                                ? `Practice recommended topic ${topRec.topicName}`
                                                : 'Start adaptive practice quiz'
                                        }
                                        onPress={() => {
                                            if (activeQuiz) {
                                                router.push(`/(main)/quizzes/${activeQuiz.session.id}`);
                                            } else if (topRec) {
                                                router.push({
                                                    pathname: '/(main)/quizzes/create',
                                                    params: { sourceKind: 'topic', topicId: topRec.topicId },
                                                });
                                            } else {
                                                router.push('/(main)/quizzes/create');
                                            }
                                        }}
                                        style={APPLE_HERO_STYLE}
                                        className="gap-3 rounded-[26px] bg-[#001428] p-[18px] active:opacity-90"
                                    >
                                        <View className="flex-row items-center justify-between">
                                            <View className="rounded-full bg-[#0A2540] px-3 py-1.5">
                                                <Text className="font-geist-semibold text-[11px] text-[#67D4FB]">
                                                    {activeQuiz
                                                        ? `In Progress · ${activeQuiz.session.answeredCount}/${activeQuiz.questionCount}`
                                                        : topRec
                                                        ? `Recommended Focus · ${topRec.accuracy}%`
                                                        : 'Adaptive Practice'}
                                                </Text>
                                            </View>
                                            <View className="h-[34px] w-[34px] items-center justify-center rounded-full bg-[#0BB5F4]">
                                                <IconArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.2} accessible={false} />
                                            </View>
                                        </View>
                                        <Text numberOfLines={1} className="font-geist-semibold text-[18px] leading-6 tracking-tight text-white">
                                            {activeQuiz
                                                ? activeQuiz.sourceTitle || 'Continue Quiz Session'
                                                : topRec
                                                ? topRec.topicName
                                                : 'Start an Adaptive Quiz'}
                                        </Text>
                                        <Text className="font-geist-medium text-xs leading-4 text-[#94A3B8]">
                                            {activeQuiz
                                                ? `${activeQuiz.questionCount - activeQuiz.session.answeredCount} questions remaining in your current session.`
                                                : topRec
                                                ? 'Practice 10 adaptive questions to lift your accuracy above 75%.'
                                                : 'Test your knowledge across your uploaded modules or BSIT subjects.'}
                                        </Text>
                                    </Pressable>
                                </Motion3DCard>

                                {/* Recent Modules Header + Report Link (Figma 42:191) */}
                                <View className="flex-row items-center justify-between pt-1">
                                    <Text accessibilityRole="header" className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                                        Recent Modules
                                    </Text>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel="Open Performance Report"
                                        onPress={() => router.push('/(main)/report')}
                                        className="py-1 active:opacity-70"
                                    >
                                        <Text className="font-geist-medium text-xs text-[#0284C7]">Report →</Text>
                                    </Pressable>
                                </View>
                            </>
                        )}
                    </View>
                }
                ListEmptyComponent={
                    loading && !message ? (
                        <CardSkeletonList count={3} type="module" />
                    ) : null
                }
                ListFooterComponent={
                    <View className="gap-2">
                        {loading && materials.length > 0 && (
                            <View className="items-center gap-2 py-5" accessibilityLiveRegion="polite">
                                <ActivityIndicator color={THEME.accent} accessibilityLabel="Loading your modules" />
                                <Text className="font-geist text-sm leading-6 text-[#64748B]">Loading more modules…</Text>
                            </View>
                        )}
                        <AuthMessage message={message} isError />
                        {!loading && Boolean(message) && (
                            <AuthButton submitLabel="Retry" disabled={Boolean(deletingId)} onSubmit={() => load(failedOffset.current)} />
                        )}
                        {!loading && !message && nextOffset !== null && (
                            <AuthButton submitLabel="Load more modules" disabled={Boolean(deletingId)} onSubmit={() => load(nextOffset)} />
                        )}
                    </View>
                }
            />
        </SafeAreaView>
    );
}
