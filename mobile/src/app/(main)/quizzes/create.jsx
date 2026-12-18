import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import IconCheck from '@tabler/icons-react-native/IconCheck';
import MaterialScreenHeader from '@/components/MaterialScreenHeader';
import SourcePicker from '@/components/source-picker';
import { listMaterials, getMaterialLabels } from '@/lib/materials';
import { createQuizGeneration, getQuizGeneration, startQuizSession } from '@/lib/quizzes';
import { APPLE_CARD_STYLE, CYAN_GLOW_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionEntrance } from '@/components/motion-primitives';

const MODALITIES = [
    {
        id: 'coding_syntax',
        title: 'Coding Syntax',
        desc: 'Read & debug IT code snippets with 4 choices',
        badge: null,
    },
    {
        id: 'conceptual',
        title: 'Multiple Choice',
        desc: 'Conceptual & scenario-based 4-option questions',
        badge: { label: '4 Options', bg: 'bg-[#D4F2FE]', text: 'text-[#0284C7]' },
    },
    {
        id: 'true_false',
        title: 'True or False',
        desc: 'Fast-paced technical fact verification',
        badge: { label: '2 Options', bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]' },
    },
];

export default function CreateQuizPage() {
    const router = useRouter();
    const params = useLocalSearchParams();

    const [sourceKind, setSourceKind] = useState(params.sourceKind === 'topic' ? 'topic' : 'module');
    const [materialId, setMaterialId] = useState(params.materialId || null);
    const [topicId, setTopicId] = useState(params.topicId || null);

    const [questionType, setQuestionType] = useState('conceptual');
    const [questionCount, setQuestionCount] = useState(params.questionCount ? Number(params.questionCount) : 10);
    const [startingDifficulty, setStartingDifficulty] = useState(params.startingDifficulty || 'medium');

    const [materials, setMaterials] = useState([]);
    const [labels, setLabels] = useState({ subjects: [], topics: [] });
    const [loadingData, setLoadingData] = useState(true);

    const [generating, setGenerating] = useState(false);
    const [genStatusText, setGenStatusText] = useState('');
    const [error, setError] = useState(null);
    const [cooldownSeconds, setCooldownSeconds] = useState(0);

    useEffect(() => {
        if (cooldownSeconds <= 0) return;
        const timer = setInterval(() => {
            setCooldownSeconds(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    setError(null);
                    return 0;
                }
                const next = prev - 1;
                setError(`Wait ${next}s before generating another quiz.`);
                return next;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldownSeconds]);

    useEffect(() => {
        async function init() {
            setLoadingData(true);
            try {
                const [matRes, labelRes] = await Promise.all([
                    listMaterials().catch(() => ({ materials: [] })),
                    getMaterialLabels().catch(() => ({ subjects: [], topics: [] })),
                ]);
                setMaterials(matRes.materials ?? []);
                setLabels(labelRes ?? { subjects: [], topics: [] });

                if (params.topicId) {
                    setSourceKind('topic');
                    setTopicId(params.topicId);
                } else if (params.materialId) {
                    setSourceKind('module');
                    setMaterialId(params.materialId);
                } else {
                    const ready = (matRes.materials ?? []).filter(m => m.status === 'ready');
                    if (ready.length > 0) {
                        setMaterialId(ready[0].id);
                    } else if ((labelRes.topics ?? []).length > 0) {
                        setSourceKind('topic');
                        setTopicId(labelRes.topics[0].id);
                    }
                }
            } catch {
                // non-fatal
            } finally {
                setLoadingData(false);
            }
        }
        init();
    }, [params.materialId, params.topicId]);

    async function handleGenerate() {
        if (generating || cooldownSeconds > 0) return;
        setError(null);
        if (sourceKind === 'module' && !materialId) {
            setError('Select a module to continue.');
            return;
        }
        if (sourceKind === 'topic' && !topicId) {
            setError('Select an IT topic to continue.');
            return;
        }

        setGenerating(true);
        setGenStatusText('Preparing quiz request…');

        try {
            const source = sourceKind === 'module'
                ? { kind: 'module', materialId }
                : { kind: 'topic', topicId };

            const genRes = await createQuizGeneration({
                source,
                questionType,
                questionCount,
                startingDifficulty,
            });

            const generationId = genRes.generation?.id;
            if (!generationId) throw new Error('Unable to start quiz generation.');

            let attempts = 0;
            const maxAttempts = 30;
            let quizId = null;

            setGenStatusText('Generating questions and answers…');

            while (attempts < maxAttempts) {
                await new Promise(r => setTimeout(r, 2000));
                attempts++;

                const statusRes = await getQuizGeneration(generationId);
                const currentStatus = statusRes.generation?.status;

                if (currentStatus === 'ready') {
                    quizId = statusRes.generation.quizId;
                    break;
                }
                if (currentStatus === 'insufficient_source') {
                    const code = statusRes.generation?.errorCode;
                    if (code === 'UNSUPPORTED_TOPIC') {
                        if (questionType === 'coding_syntax') {
                            throw new Error('This subject has no coding syntax questions. Choose Multiple Choice, True or False, or a programming subject.');
                        }
                        throw new Error(
                            sourceKind === 'module'
                                ? 'This module does not appear to cover an IT or BSIT subject. Choose an IT module or switch to IT Topic.'
                                : 'This topic could not be used for questions. Choose another IT subject.'
                        );
                    }
                    if (code === 'CODE_SOURCE_REQUIRED') {
                        throw new Error('This module has no code snippets. Choose Multiple Choice, True or False, or upload notes with code.');
                    }
                    throw new Error('This source has limited content. Try 5 questions or select an IT topic for broader practice.');
                }
                if (currentStatus === 'failed') {
                    const code = statusRes.generation?.errorCode;
                    throw new Error(
                        code === 'QUOTA_EXCEEDED'
                            ? 'Limit reached. Wait a minute and try again.'
                            : code === 'PROVIDER_TIMEOUT'
                            ? 'Generation timed out. Try again with fewer questions.'
                            : 'Generation failed. Try different quiz settings.'
                    );
                }
            }

            if (!quizId) throw new Error('Generation is taking longer than expected. Check the Quizzes tab shortly.');

            setGenStatusText('Opening quiz…');
            const sessionRes = await startQuizSession(quizId);
            const sessionId = sessionRes.session?.id;

            if (!sessionId) throw new Error('Unable to open quiz session.');

            router.replace(`/(main)/quizzes/${sessionId}`);
        } catch (err) {
            const retry = err.retryAfter ? Math.ceil(Number(err.retryAfter)) : 0;
            if (retry > 0) {
                setCooldownSeconds(retry);
                setError(`Wait ${retry}s before generating another quiz.`);
            } else {
                setError(err.message || 'Generation failed.');
            }
            setGenerating(false);
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
            <GlassBackdrop />
            <View style={{ zIndex: 1 }}>
                <MaterialScreenHeader title="AI Quiz Generator" onBack={() => { if (!generating) router.back(); }} />
            </View>

            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 10, gap: 16, paddingBottom: 28 }}
            >
                {/* Study Source (Figma 12:23) */}
                <MotionEntrance delay={40} duration={340} offsetY={12}>
                    <SourcePicker
                        sourceKind={sourceKind}
                        onSelectKind={k => {
                            setSourceKind(k);
                            setError(null);
                        }}
                        selectedMaterialId={materialId}
                        onSelectMaterial={setMaterialId}
                        selectedTopicId={topicId}
                        onSelectTopic={setTopicId}
                        materials={materials}
                        labels={labels}
                        onLabelsChange={setLabels}
                        loading={loadingData}
                    />
                </MotionEntrance>

                {/* Question Modality (Figma 12:34..60) */}
                <View className="gap-2.5">
                    <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                        Question Modality
                    </Text>
                    <View className="gap-2.5">
                        {MODALITIES.map((m, idx) => {
                            const selected = questionType === m.id;
                            return (
                                <MotionEntrance key={m.id} delay={90 + idx * 55} duration={340} offsetY={12}>
                                    <Pressable
                                        disabled={generating}
                                        onPress={() => setQuestionType(m.id)}
                                        style={[
                                            {
                                                borderCurve: 'continuous',
                                                borderWidth: selected ? 1.8 : 1,
                                                borderColor: selected ? '#0BB5F4' : '#E2E8F0',
                                            },
                                            APPLE_CARD_STYLE,
                                        ]}
                                        className={`flex-row items-center justify-between rounded-[20px] px-4 py-3.5 ${
                                            selected ? 'bg-[#EFF9FF]' : 'bg-white active:bg-[#F6F8FC]'
                                        }`}
                                    >
                                        <View className="min-w-0 flex-1 gap-1 pr-3">
                                            <View className="flex-row items-center gap-2">
                                                <Text className="font-geist-semibold text-[15px] text-[#001428]">
                                                    {m.title}
                                                </Text>
                                                {m.badge && (
                                                    <View className={`rounded-full px-2 py-0.5 ${m.badge.bg}`}>
                                                        <Text className={`font-geist-semibold text-[11px] ${m.badge.text}`}>
                                                            {m.badge.label}
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>
                                            <Text className="font-geist-semibold text-[11px] text-[#526071]">
                                                {m.desc}
                                            </Text>
                                        </View>

                                        <View
                                            className={`h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                                                selected
                                                    ? 'border-[#0BB5F4] bg-[#0BB5F4]'
                                                    : 'border-[#E2E8F0] bg-white'
                                            }`}
                                        >
                                            {selected && <IconCheck size={12} color="#FFFFFF" strokeWidth={2.8} />}
                                        </View>
                                    </Pressable>
                                </MotionEntrance>
                            );
                        })}
                    </View>
                </View>

                {/* Question Count (Figma 12:61..68) */}
                <MotionEntrance delay={240} duration={340} offsetY={12} className="gap-2.5">
                    <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                        Question Count
                    </Text>
                    <View className="flex-row gap-2.5">
                        {[5, 10, 20].map(cnt => {
                            const selected = questionCount === cnt;
                            return (
                                <Pressable
                                    key={cnt}
                                    disabled={generating}
                                    onPress={() => setQuestionCount(cnt)}
                                    className={`flex-1 items-center justify-center rounded-[18px] py-3 ${
                                        selected
                                            ? 'bg-[#001428]'
                                            : 'border border-[#E2E8F0] bg-white active:bg-[#F6F8FC]'
                                    }`}
                                    style={{ borderCurve: 'continuous' }}
                                >
                                    <Text
                                        style={{ fontVariant: ['tabular-nums'] }}
                                        className={`font-geist-medium text-xs ${selected ? 'text-white' : 'text-[#526071]'}`}
                                    >
                                        {cnt} Questions
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </MotionEntrance>

                {/* Adaptive Difficulty Card (Figma 12:69) */}
                <MotionEntrance
                    delay={300}
                    duration={340}
                    offsetY={12}
                    className="gap-3 rounded-[20px] border border-[#E2E8F0] bg-white px-4 py-3.5"
                    style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                >
                    <View className="gap-0.5">
                        <Text className="font-geist-medium text-sm text-[#001428]">
                            Adaptive Difficulty
                        </Text>
                        <Text className="font-geist-semibold text-[11px] text-[#526071]">
                            Scales question rigor from your chosen starting level
                        </Text>
                    </View>
                    <View className="flex-row gap-2">
                        {['easy', 'medium', 'hard'].map(diff => {
                            const selected = startingDifficulty === diff;
                            return (
                                <Pressable
                                    key={diff}
                                    disabled={generating}
                                    onPress={() => setStartingDifficulty(diff)}
                                    className={`flex-1 items-center justify-center rounded-full py-2 ${
                                        selected ? 'bg-[#001428]' : 'bg-[#EEF2F7]'
                                    }`}
                                >
                                    <Text className={`font-geist-semibold text-xs capitalize ${selected ? 'text-white' : 'text-[#526071]'}`}>
                                        {diff}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </MotionEntrance>

                {error && (
                    <View className={`rounded-[20px] border ${cooldownSeconds > 0 ? 'border-[#0BB5F4] bg-[#EFF9FF]' : 'border-rose-200 bg-[#FFE4E6]'} p-4`}>
                        <Text className={`font-geist-medium text-xs ${cooldownSeconds > 0 ? 'text-[#001428]' : 'text-[#BE123C]'}`}>{error}</Text>
                    </View>
                )}
            </ScrollView>

            {/* Bottom Sticky Electric Cyan Pill CTA (Figma 12:75) */}
            <View style={{ zIndex: 2 }} className="border-t border-[#E2E8F0]/80 bg-[#F6F8FC]/95 px-6 py-4">
                {generating ? (
                    <View className="min-h-[52px] flex-row items-center justify-center gap-2.5 rounded-full border border-[#0BB5F4]/40 bg-[#EFF9FF] px-5">
                        <ActivityIndicator size="small" color="#0BB5F4" />
                        <Text className="font-geist-semibold text-sm text-[#001428]">
                            {genStatusText}
                        </Text>
                    </View>
                ) : (
                    <Pressable
                        disabled={cooldownSeconds > 0}
                        accessibilityRole="button"
                        accessibilityLabel={cooldownSeconds > 0 ? `Wait ${cooldownSeconds} seconds before generating` : `Generate ${questionCount}-Item Quiz`}
                        onPress={handleGenerate}
                        style={cooldownSeconds <= 0 ? CYAN_GLOW_STYLE : undefined}
                        className={`min-h-[52px] items-center justify-center rounded-full ${
                            cooldownSeconds > 0 ? 'bg-[#94A3B8]' : 'bg-[#0BB5F4] active:opacity-90'
                        }`}
                    >
                        <Text className="font-geist-semibold text-[15px] text-white">
                            {cooldownSeconds > 0 ? `Wait ${cooldownSeconds}s` : `Generate ${questionCount}-Item Quiz`}
                        </Text>
                    </Pressable>
                )}
            </View>
        </SafeAreaView>
    );
}
