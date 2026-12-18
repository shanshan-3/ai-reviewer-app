import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import IconCheck from '@tabler/icons-react-native/IconCheck';
import IconMinus from '@tabler/icons-react-native/IconMinus';
import IconTrash from '@tabler/icons-react-native/IconTrash';
import IconSparkles from '@tabler/icons-react-native/IconSparkles';
import IconStack2 from '@tabler/icons-react-native/IconStack2';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { usePreventRemove } from 'expo-router/react-navigation';
import AuthButton from '@/components/AuthButton';
import AuthMessage from '@/components/AuthMessage';
import LabelPicker from '@/components/label-picker';
import FormField from '@/components/FormField';
import { buildMaterialPages, getPageSelection, togglePageSelection } from '@/lib/material-pages';
import { approveMaterial, createMaterialLabel, deleteMaterial, getMaterialLabels } from '@/lib/materials';
import { useToast } from '@/providers/toast-provider';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE } from '@/components/glass-surface';
import { MotionEntrance } from '@/components/motion-primitives';

export default function MaterialReviewForm({ material, sections, onReaderPageChange, onApproved }) {
    const showToast = useToast();
    const [labels, setLabels] = useState(null);
    const [subjectId, setSubjectId] = useState(material.subject_id || '');
    const [topicId, setTopicId] = useState(material.topic_id || '');
    const [selected, setSelected] = useState(sections.filter(section => section.eligible_for_generation).map(section => section.id));
    const [busy, setBusy] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [message, setMessage] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [pageIndex, setPageIndex] = useState(0);
    const [jump, setJump] = useState('');
    const [showJump, setShowJump] = useState(false);
    const [pageError, setPageError] = useState('');
    const readerTop = useRef(0);
    const pages = useMemo(() => buildMaterialPages(sections), [sections]);
    const page = pages[pageIndex];
    const selection = page ? getPageSelection(page, selected) : { usableIds: [], checked: false };
    const allSelection = getPageSelection({ sections }, selected);
    const active = useRef(false);
    const working = useRef(false);
    const ready = material.status === 'ready';
    const approveDisabled = busy || deleting || !labels || !subjectId || !topicId || !selected.length;

    function changePage(index) {
        if (index < 0 || index >= pages.length) return;
        setPageIndex(index);
        setJump('');
        setShowJump(false);
        setPageError('');
        onReaderPageChange?.(readerTop.current);
    }

    function jumpToPage() {
        if (!/^\d+$/.test(jump.trim()) || Number(jump) < 1 || Number(jump) > pages.length) {
            setPageError(`Enter a page number from 1 to ${pages.length}.`);
            return;
        }
        changePage(Number(jump) - 1);
    }

    useEffect(() => {
        active.current = true;
        return () => { active.current = false; };
    }, []);

    useEffect(() => {
        let current = true;
        getMaterialLabels().then(value => { if (current) setLabels(value); })
            .catch(error => { if (current) setMessage(error.message); });
        return () => { current = false; };
    }, [attempt]);

    usePreventRemove(busy || deleting, () => Alert.alert('Please wait', 'Wait for the current action to finish.'));

    async function selectSubject(name) {
        if (working.current || !labels || ready) return false;
        working.current = true;
        setBusy(true);
        setMessage('');
        try {
            let currentLabels = labels;
            async function ensureLabel(kind, body) {
                const find = () => currentLabels[kind].find(label => label.name.toLowerCase() === body.name.toLowerCase()
                    && (kind === 'subjects' || label.subject_id === body.subjectId));
                const existing = find();
                if (existing) return existing;
                try {
                    const label = await createMaterialLabel(kind, body);
                    currentLabels = { ...currentLabels, [kind]: [...currentLabels[kind], label] };
                    if (active.current) setLabels(currentLabels);
                    return label;
                } catch (error) {
                    const refreshed = await getMaterialLabels().catch(() => null);
                    if (refreshed) {
                        currentLabels = refreshed;
                        if (active.current) setLabels(currentLabels);
                        const saved = find();
                        if (saved) return saved;
                    }
                    throw error;
                }
            }
            const subject = await ensureLabel('subjects', { name });
            if (!active.current) return false;
            const topic = await ensureLabel('topics', { name: 'General', subjectId: subject.id });
            if (!active.current) return false;
            setSubjectId(subject.id);
            setTopicId(topic.id);
            return true;
        } catch (error) {
            if (active.current) setMessage(error.message);
            return false;
        } finally {
            working.current = false;
            if (active.current) setBusy(false);
        }
    }

    async function submit() {
        if (working.current || !subjectId || !topicId || !selected.length) return;
        working.current = true;
        setBusy(true);
        setMessage('');
        try {
            await approveMaterial(material.id, { subjectId, topicId, sectionIds: selected });
            if (active.current) {
                onApproved({ subjectId, topicId, sectionIds: selected });
                showToast('Module approved');
            }
        } catch (error) {
            if (active.current) setMessage(error.message);
        } finally {
            working.current = false;
            if (active.current) setBusy(false);
        }
    }

    function confirmDelete() {
        if (working.current || busy || deleting) return;
        Alert.alert(
            'Delete Module?',
            'This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: handleDelete },
            ]
        );
    }

    async function handleDelete() {
        if (working.current) return;
        working.current = true;
        setDeleting(true);
        setMessage('');
        try {
            await deleteMaterial(material.id);
            showToast('Module deleted');
            router.replace('/(main)/(tabs)/dashboard');
        } catch (error) {
            if (active.current) {
                setMessage(error.message || 'Could not delete this module.');
                setDeleting(false);
            }
            working.current = false;
        }
    }

    return (
        <View className="gap-4">
            {!labels && !message && <ActivityIndicator color="#0BB5F4" accessibilityLabel="Loading subjects" />}
            {!labels && Boolean(message) && <AuthButton submitLabel="Retry loading labels" onSubmit={() => { setMessage(''); setAttempt(value => value + 1); }} />}

            {/* BSIT Curriculum Subject Card (Figma 9:96) */}
            {labels && (
                <MotionEntrance delay={80} duration={340} offsetY={12}>
                    <LabelPicker
                        labels={labels}
                        subjectId={subjectId}
                        selectSubject={selectSubject}
                        message={message}
                        onOpen={() => setMessage('')}
                        busy={busy || deleting}
                        ready={ready}
                    />
                </MotionEntrance>
            )}

            {/* Extracted Text Preview Card (Figma 9:104..114) */}
            <View onLayout={event => { readerTop.current = event.nativeEvent.layout.y; }}>
                <MotionEntrance
                    delay={140}
                    duration={360}
                    offsetY={14}
                    className="gap-3 rounded-[24px] border border-[#E2E8F0] bg-white px-[18px] pb-[18px] pt-4"
                    style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                >
                    {/* Header Row: Title + Page X / Y pill */}
                    <View className="flex-row items-center justify-between gap-2">
                        <Text accessibilityRole="header" className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                            Extracted Text Preview
                        </Text>
                        {page && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Page ${pageIndex + 1} of ${pages.length}. Tap to jump to page.`}
                                accessibilityState={{ expanded: showJump }}
                                onPress={() => { setShowJump(value => !value); setPageError(''); }}
                                className="rounded-full bg-[#EEF2F7] px-3 py-1.5 active:opacity-80"
                            >
                                <Text
                                    style={{ fontVariant: ['tabular-nums'] }}
                                    className="font-geist-semibold text-[11px] text-[#526071]"
                                >
                                    Page {pageIndex + 1} / {pages.length}
                                </Text>
                            </Pressable>
                        )}
                    </View>

                    {/* Optional Jump-To-Page Input */}
                    {showJump && page && (
                        <View className="gap-2">
                            <View className="flex-row items-end gap-2">
                                <FormField
                                    label="Go to page"
                                    labelId="reader-page"
                                    value={jump}
                                    onChangeText={setJump}
                                    autoFocus
                                    invalid={Boolean(pageError)}
                                    keyboardType="number-pad"
                                    returnKeyType="go"
                                    onSubmitEditing={jumpToPage}
                                    containerClassName="flex-1"
                                />
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={jumpToPage}
                                    className="min-h-[50px] justify-center rounded-[16px] bg-[#001428] px-5 active:opacity-85"
                                >
                                    <Text className="font-geist-semibold text-sm text-white">Go</Text>
                                </Pressable>
                            </View>
                            {Boolean(pageError) && (
                                <Text accessibilityLiveRegion="polite" className="font-geist text-xs text-[#F43F5E]">
                                    {pageError}
                                </Text>
                            )}
                        </View>
                    )}

                    {/* Compact Page Selection Controls when Pending */}
                    {!ready && page && (
                        <View className="flex-row items-center justify-between gap-2">
                            <Pressable
                                accessibilityRole="checkbox"
                                accessibilityLabel={`Include page ${pageIndex + 1} for AI generation`}
                                accessibilityState={{ checked: selection.checked, disabled: busy || !selection.usableIds.length }}
                                disabled={busy || !selection.usableIds.length}
                                onPress={() => setSelected(value => togglePageSelection(page, value))}
                                className={`flex-row items-center gap-2 py-1 active:opacity-75 ${busy || !selection.usableIds.length ? 'opacity-40' : ''}`}
                            >
                                <View className={`h-4 w-4 items-center justify-center rounded border ${selection.checked ? 'border-[#0BB5F4] bg-[#0BB5F4]' : 'border-[#94A3B8] bg-white'}`}>
                                    {selection.checked === true && <IconCheck size={11} color="#FFFFFF" strokeWidth={2.6} accessible={false} />}
                                    {selection.checked === 'mixed' && <IconMinus size={11} color="#FFFFFF" strokeWidth={2.6} accessible={false} />}
                                </View>
                                <Text className="font-geist-medium text-xs text-[#526071]">
                                    Include this page
                                </Text>
                            </Pressable>

                            <Pressable
                                accessibilityRole="checkbox"
                                accessibilityLabel="Select all pages"
                                accessibilityState={{ checked: allSelection.checked, disabled: busy || !allSelection.usableIds.length }}
                                disabled={busy || !allSelection.usableIds.length}
                                onPress={() => setSelected(value => togglePageSelection({ sections }, value))}
                                className="rounded-full bg-[#F6F8FC] px-2.5 py-1 active:opacity-75"
                            >
                                <Text className="font-geist-semibold text-[11px] text-[#0284C7]">
                                    {allSelection.checked === true ? 'All selected' : 'Select all'}
                                </Text>
                            </Pressable>
                        </View>
                    )}

                    {/* Extracted Body Text */}
                    {!page ? (
                        <Text className="font-geist text-sm leading-5 text-[#526071]">
                            No extracted text available.
                        </Text>
                    ) : (
                        <View className="gap-3">
                            {page.sections.map(section => (
                                <Text key={section.id} selectable className="font-geist text-sm leading-5 text-[#526071]">
                                    {section.text || 'Empty page.'}
                                </Text>
                            ))}
                        </View>
                    )}

                    {/* Bottom Prev / Next Pill Row (Figma 9:110..114) */}
                    {page && (
                        <View className="flex-row items-center justify-between pt-1">
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Previous page"
                                accessibilityState={{ disabled: pageIndex === 0 }}
                                disabled={pageIndex === 0}
                                onPress={() => changePage(pageIndex - 1)}
                                className={`rounded-full px-4 py-2 active:opacity-80 ${
                                    pageIndex === 0 ? 'bg-[#EEF2F7]' : 'bg-[#EEF2F7]'
                                }`}
                            >
                                <Text className={`font-geist-semibold text-[11px] ${pageIndex === 0 ? 'text-[#94A3B8]' : 'text-[#001428]'}`}>
                                    ← Prev Page
                                </Text>
                            </Pressable>

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Next page"
                                accessibilityState={{ disabled: pageIndex === pages.length - 1 }}
                                disabled={pageIndex === pages.length - 1}
                                onPress={() => changePage(pageIndex + 1)}
                                className={`rounded-full px-4 py-2 active:opacity-80 ${
                                    pageIndex === pages.length - 1 ? 'bg-[#EEF2F7]' : 'bg-[#D4F2FE]'
                                }`}
                            >
                                <Text className={`font-geist-semibold text-[11px] ${pageIndex === pages.length - 1 ? 'text-[#94A3B8]' : 'text-[#0284C7]'}`}>
                                    Next Page →
                                </Text>
                            </Pressable>
                        </View>
                    )}
                </MotionEntrance>
            </View>

            <AuthMessage message={message} isError />

            {/* Bottom Action Bar: Coral Trash Circle + Full-Pill Deep Navy CTA (Figma 9:115..119) */}
            <MotionEntrance delay={200} duration={340} offsetY={12} className="pt-2">
                {!ready ? (
                    <View className="flex-row items-center gap-3">
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Delete module"
                            accessibilityState={{ disabled: busy || deleting, busy: deleting }}
                            disabled={busy || deleting}
                            onPress={confirmDelete}
                            className="h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#FFE4E6] active:opacity-80"
                        >
                            {deleting ? (
                                <ActivityIndicator size="small" color="#F43F5E" />
                            ) : (
                                <IconTrash size={20} color="#F43F5E" strokeWidth={2} accessible={false} />
                            )}
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ disabled: approveDisabled, busy }}
                            disabled={approveDisabled}
                            onPress={submit}
                            style={approveDisabled ? undefined : APPLE_HERO_STYLE}
                            className={`h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#001428] px-5 active:opacity-90 ${
                                approveDisabled ? 'opacity-40' : ''
                            }`}
                        >
                            {busy && <ActivityIndicator size="small" color="#FFFFFF" accessible={false} />}
                            <Text className="font-geist-semibold text-[15px] text-white">
                                {busy ? 'Saving…' : 'Approve & Save Module'}
                            </Text>
                        </Pressable>
                    </View>
                ) : (
                    <View className="flex-row items-center gap-3">
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Delete module"
                            accessibilityState={{ disabled: deleting, busy: deleting }}
                            disabled={deleting}
                            onPress={confirmDelete}
                            className="h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#FFE4E6] active:opacity-80"
                        >
                            {deleting ? (
                                <ActivityIndicator size="small" color="#F43F5E" />
                            ) : (
                                <IconTrash size={20} color="#F43F5E" strokeWidth={2} accessible={false} />
                            )}
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Start a practice quiz from this module"
                            onPress={() => router.push({
                                pathname: '/(main)/quizzes/create',
                                params: { sourceKind: 'module', materialId: material.id },
                            })}
                            style={APPLE_HERO_STYLE}
                            className="h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#001428] px-4 active:opacity-90"
                        >
                            <IconSparkles size={16} color="#0BB5F4" strokeWidth={2} />
                            <Text className="font-geist-semibold text-sm text-white">Start Quiz</Text>
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Generate flashcards from this module"
                            onPress={() => router.push({
                                pathname: '/(main)/flashcards/create',
                                params: { sourceKind: 'module', materialId: material.id },
                            })}
                            className="h-[52px] flex-row items-center justify-center gap-1.5 rounded-full bg-[#DCFCE7] px-4 active:opacity-80"
                        >
                            <IconStack2 size={16} color="#059669" strokeWidth={2} />
                            <Text className="font-geist-semibold text-sm text-[#059669]">Cards</Text>
                        </Pressable>
                    </View>
                )}
            </MotionEntrance>
        </View>
    );
}
