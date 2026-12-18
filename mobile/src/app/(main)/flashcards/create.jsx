import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import IconSparkles from '@tabler/icons-react-native/IconSparkles';
import MaterialScreenHeader from '@/components/MaterialScreenHeader';
import SourcePicker from '@/components/source-picker';
import { listMaterials, getMaterialLabels } from '@/lib/materials';
import { createFlashcardDeck } from '@/lib/flashcards';
import { APPLE_CARD_STYLE, CYAN_GLOW_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionEntrance } from '@/components/motion-primitives';

export default function CreateFlashcardDeckPage() {
    const router = useRouter();
    const params = useLocalSearchParams();

    const [sourceKind, setSourceKind] = useState(params.sourceKind === 'topic' ? 'topic' : 'module');
    const [materialId, setMaterialId] = useState(params.materialId || null);
    const [topicId, setTopicId] = useState(params.topicId || null);

    const [cardCount, setCardCount] = useState(15);
    const [customTitle, setCustomTitle] = useState('');

    const [materials, setMaterials] = useState([]);
    const [labels, setLabels] = useState({ subjects: [], topics: [] });
    const [loadingData, setLoadingData] = useState(true);

    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState(null);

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
            } finally {
                setLoadingData(false);
            }
        }
        init();
    }, []);

    const isSourceReady = sourceKind === 'module' ? Boolean(materialId) : Boolean(topicId);

    async function handleGenerate() {
        if (!isSourceReady || generating) return;
        setGenerating(true);
        setError(null);

        try {
            const source = sourceKind === 'module'
                ? { kind: 'module', materialId }
                : { kind: 'topic', topicId };

            const res = await createFlashcardDeck({
                source,
                cardCount,
                title: customTitle.trim() || undefined,
            });

            router.replace(`/flashcards/${res.setId}`);
        } catch (err) {
            setError(err.message || 'Could not create deck. Please try again.');
        } finally {
            setGenerating(false);
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
            <GlassBackdrop />
            <View style={{ zIndex: 1 }}>
                <MaterialScreenHeader title="Create Flashcards" onBack={() => { if (!generating) router.back(); }} />
            </View>

            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 10, gap: 18, paddingBottom: 28 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Source Picker (Figma 9:142..158) */}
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

                {/* Number of Flashcards (Figma 9:159..173) */}
                <MotionEntrance delay={110} duration={340} offsetY={12} className="gap-2">
                    <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                        Number of Flashcards
                    </Text>
                    <View className="flex-row gap-2.5">
                        {[5, 10, 15, 20].map(count => {
                            const selected = cardCount === count;
                            return (
                                <Pressable
                                    key={count}
                                    disabled={generating}
                                    onPress={() => setCardCount(count)}
                                    style={{
                                        borderCurve: 'continuous',
                                        borderWidth: selected ? 2 : 1,
                                        borderColor: selected ? '#0BB5F4' : '#E2E8F0',
                                    }}
                                    className={`flex-1 items-center justify-center rounded-[20px] py-3.5 ${
                                        selected ? 'bg-[#D4F2FE]' : 'bg-white active:bg-[#F6F8FC]'
                                    }`}
                                >
                                    <Text
                                        style={{ fontVariant: ['tabular-nums'] }}
                                        className={`font-geist-semibold text-[18px] leading-6 ${
                                            selected ? 'text-[#0284C7]' : 'text-[#001428]'
                                        }`}
                                    >
                                        {count}
                                    </Text>
                                    <Text
                                        className={`font-geist-semibold text-[11px] ${
                                            selected ? 'text-[#0284C7]' : 'text-[#94A3B8]'
                                        }`}
                                    >
                                        cards
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </MotionEntrance>

                {/* AI Term Extraction Preview Card (Figma 9:174) */}
                <MotionEntrance
                    delay={170}
                    duration={340}
                    offsetY={12}
                    className="gap-2.5 rounded-[24px] bg-[#E8EEFF] p-[18px]"
                    style={{ borderCurve: 'continuous' }}
                >
                    <View className="flex-row items-center gap-2">
                        <IconSparkles size={18} color="#5B7CFA" strokeWidth={2} accessible={false} />
                        <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                            AI Term Extraction Preview
                        </Text>
                    </View>
                    <Text className="font-geist-medium text-xs leading-4 text-[#526071]">
                        Automatically extracts technical IT terms, concise definitions, and complexity notes strictly grounded in your source.
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5 pt-0.5">
                        {['Key Terms', 'Definitions', 'Examples'].map(tag => (
                            <View key={tag} className="rounded-full bg-white px-3 py-1.5">
                                <Text className="font-geist-semibold text-[11px] text-[#001428]">{tag}</Text>
                            </View>
                        ))}
                    </View>
                </MotionEntrance>

                {/* Optional Custom Title */}
                <MotionEntrance delay={220} duration={340} offsetY={10} className="gap-2">
                    <Text className="font-geist-semibold text-[13px] text-[#526071]">
                        Custom Deck Title (Optional)
                    </Text>
                    <TextInput
                        value={customTitle}
                        onChangeText={setCustomTitle}
                        placeholder="Auto-named from source if left blank"
                        placeholderTextColor="#94A3B8"
                        editable={!generating}
                        className="rounded-[18px] border border-[#E2E8F0] bg-white px-4 py-3.5 font-geist text-sm text-[#001428]"
                        style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                    />
                </MotionEntrance>

                {error && (
                    <View
                        className="rounded-[18px] border border-rose-200 bg-[#FFE4E6] p-3.5"
                        style={{ borderCurve: 'continuous' }}
                    >
                        <Text className="font-geist-medium text-xs text-[#BE123C]">{error}</Text>
                    </View>
                )}
            </ScrollView>

            {/* Bottom Sticky Electric Cyan Pill CTA (Figma 9:187) */}
            <View style={{ zIndex: 2 }} className="border-t border-[#E2E8F0]/80 bg-[#F6F8FC]/95 px-6 py-4">
                <Pressable
                    disabled={!isSourceReady || generating}
                    onPress={handleGenerate}
                    className={`min-h-[52px] flex-row items-center justify-center gap-2 rounded-full ${
                        !isSourceReady || generating
                            ? 'bg-[#94A3B8]/40 opacity-70'
                            : 'bg-[#0BB5F4] active:opacity-90'
                    }`}
                    style={isSourceReady && !generating ? CYAN_GLOW_STYLE : undefined}
                >
                    {generating ? (
                        <>
                            <ActivityIndicator size="small" color="#FFFFFF" />
                            <Text className="font-geist-semibold text-[15px] text-white">
                                Generating {cardCount} Flashcards...
                            </Text>
                        </>
                    ) : (
                        <Text className="font-geist-semibold text-[15px] text-white">
                            Generate {cardCount} Flashcards
                        </Text>
                    )}
                </Pressable>
            </View>
        </SafeAreaView>
    );
}
