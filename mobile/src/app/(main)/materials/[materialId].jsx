import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import IconInfoCircle from '@tabler/icons-react-native/IconInfoCircle';
import AuthButton from '@/components/AuthButton';
import AuthMessage from '@/components/AuthMessage';
import MaterialScreenHeader from '@/components/MaterialScreenHeader';
import MaterialReviewForm from '@/components/MaterialReviewForm';
import { getMaterial } from '@/lib/materials';
import { buildMaterialPages } from '@/lib/material-pages';
import { THEME } from '@/lib/theme';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionEntrance } from '@/components/motion-primitives';

const STATUS_BADGE = {
    ready: { label: 'Approved', text: 'text-[#6EE7B7]' },
    processing: { label: 'Processing', text: 'text-[#67D4FB]' },
    needs_review: { label: 'Pending', text: 'text-[#FBBF24]' },
    failed: { label: 'Failed', text: 'text-[#FDA4AF]' },
    deleting: { label: 'Deleting…', text: 'text-[#CBD5E1]' },
};

const EXTRACTION_NOTES = {
    IMAGES_EXCLUDED: 'Scanned images and diagrams are excluded.',
    PAGE_WITHOUT_USABLE_TEXT: 'Empty pages skipped.',
    FORMATTING_REVIEW: 'Review code and table formatting.',
    LIBRARY_WARNING: 'Verify extracted text completeness.',
};

export default function MaterialPreviewPage() {
    const { materialId } = useLocalSearchParams();
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [attempt, setAttempt] = useState(0);
    const scrollRef = useRef(null);
    const formTop = useRef(0);
    const extractionNotes = [...new Set(result?.material.warnings.map(warning => EXTRACTION_NOTES[warning.code] || warning.message))];

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            setMessage('');
            setResult(null);
            try {
                if (typeof materialId !== 'string') throw new Error('Invalid module ID.');
                const data = await getMaterial(materialId);
                if (active) setResult(data);
            } catch (error) {
                if (active) setMessage(error.message || 'Could not load this module.');
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        return () => { active = false; };
    }, [materialId, attempt]);

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
            <GlassBackdrop />
            <View style={{ zIndex: 1 }}>
                <MaterialScreenHeader title="Module Preview" />
            </View>
            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                ref={scrollRef}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentInsetAdjustmentBehavior="automatic"
                contentContainerStyle={{
                    paddingHorizontal: 24,
                    gap: 16,
                    paddingTop: 10,
                    paddingBottom: 40,
                    maxWidth: 720,
                    width: '100%',
                    alignSelf: 'center',
                }}
            >
                {loading && (
                    <View className="items-center gap-3 rounded-[24px] border border-[#E2E8F0] bg-white px-6 py-12" style={APPLE_CARD_STYLE}>
                        <ActivityIndicator color={THEME.accent} accessibilityLabel="Loading module" />
                        <Text className="font-geist text-sm text-[#526071]">Loading module…</Text>
                    </View>
                )}
                <AuthMessage message={message} isError />
                {!loading && Boolean(message) && <AuthButton submitLabel="Retry" onSubmit={() => setAttempt(value => value + 1)} />}

                {result && (() => {
                    const statusInfo = STATUS_BADGE[result.material.status] || {
                        label: result.material.status,
                        text: 'text-[#CBD5E1]',
                    };
                    const pageCount = buildMaterialPages(result.sections || []).length;
                    const wordCount = (result.sections || []).reduce(
                        (acc, s) => acc + ((s.text || '').trim().split(/\s+/).filter(Boolean).length),
                        0
                    );

                    return (
                        <>
                            {/* Dark File Header Banner (Figma Materials / 02 Module Preview 9:90) */}
                            <MotionEntrance
                                delay={40}
                                duration={340}
                                offsetY={12}
                                className="flex-row items-center justify-between gap-3 rounded-[22px] bg-[#001428] px-4 py-3.5"
                                style={[{ borderCurve: 'continuous' }, APPLE_HERO_STYLE]}
                            >
                                <View className="min-w-0 flex-1 gap-0.5">
                                    <Text
                                        selectable
                                        numberOfLines={1}
                                        accessibilityRole="header"
                                        className="font-geist-semibold text-[15px] leading-5 text-white"
                                    >
                                        {result.material.original_filename || result.material.title}
                                    </Text>
                                    <Text className="font-geist-semibold text-[11px] text-[#94A3B8]">
                                        {pageCount} extracted {pageCount === 1 ? 'page' : 'pages'}
                                        {wordCount > 0 ? ` · ${wordCount.toLocaleString()} words` : ''}
                                    </Text>
                                </View>
                                <View className="rounded-full bg-[#0A2540] px-3 py-1.5">
                                    <Text className={`font-geist-semibold text-[11px] ${statusInfo.text}`}>
                                        {statusInfo.label}
                                    </Text>
                                </View>
                            </MotionEntrance>

                            {extractionNotes.length > 0 && (
                                <View
                                    className="flex-row items-start gap-3 rounded-[20px] border border-[#0BB5F4]/25 bg-[#EFF9FF] p-4"
                                    style={{ borderCurve: 'continuous' }}
                                >
                                    <IconInfoCircle size={18} color="#0284C7" style={{ marginTop: 2 }} accessible={false} />
                                    <View className="flex-1 gap-1">
                                        <Text accessibilityRole="header" className="font-geist-semibold text-xs text-[#001428]">
                                            Parser Notice
                                        </Text>
                                        {extractionNotes.map(note => (
                                            <Text key={note} className="font-geist text-xs leading-5 text-[#526071]">
                                                {note}
                                            </Text>
                                        ))}
                                    </View>
                                </View>
                            )}

                            {result.material.status === 'failed' && (
                                <Text className="font-geist text-sm text-[#F43F5E]">
                                    This import failed: {result.material.error_code}
                                </Text>
                            )}

                            {['needs_review', 'ready'].includes(result.material.status) && (
                                <View onLayout={event => { formTop.current = event.nativeEvent.layout.y; }}>
                                    <MaterialReviewForm
                                        key={result.material.id}
                                        onReaderPageChange={offset => scrollRef.current?.scrollTo({ y: formTop.current + offset, animated: false })}
                                        material={result.material}
                                        sections={result.sections}
                                        onApproved={({ subjectId, topicId, sectionIds }) => setResult(value => ({
                                            ...value,
                                            material: { ...value.material, status: 'ready', subject_id: subjectId, topic_id: topicId },
                                            sections: value.sections.map(section => ({ ...section, eligible_for_generation: sectionIds.includes(section.id) })),
                                        }))}
                                    />
                                </View>
                            )}
                        </>
                    );
                })()}
            </ScrollView>
        </SafeAreaView>
    );
}
