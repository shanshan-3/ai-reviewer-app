import { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import IconFileText from '@tabler/icons-react-native/IconFileText';
import IconBook from '@tabler/icons-react-native/IconBook';
import IconCheck from '@tabler/icons-react-native/IconCheck';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import IconSearch from '@tabler/icons-react-native/IconSearch';
import IconX from '@tabler/icons-react-native/IconX';
import IconUpload from '@tabler/icons-react-native/IconUpload';
import IconSparkles from '@tabler/icons-react-native/IconSparkles';
import { filterCurriculum } from '@/lib/curriculum';
import { createMaterialLabel, getMaterialLabels } from '@/lib/materials';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE } from '@/components/glass-surface';

export default function SourcePicker({
    sourceKind,
    onSelectKind,
    selectedMaterialId,
    onSelectMaterial,
    selectedTopicId,
    onSelectTopic,
    materials = [],
    labels = { subjects: [], topics: [] },
    onLabelsChange,
    loading = false,
}) {
    const [materialModalOpen, setMaterialModalOpen] = useState(false);
    const [topicModalOpen, setTopicModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [savingSubject, setSavingSubject] = useState(null);
    const [topicError, setTopicError] = useState('');

    const readyMaterials = materials.filter(m => m.status === 'ready');
    const selectedMaterial = readyMaterials.find(m => m.id === selectedMaterialId);
    const selectedTopic = labels.topics?.find(t => t.id === selectedTopicId);
    const parentSubject = labels.subjects?.find(s => s.id === selectedTopic?.subject_id);

    const displayTopicName = parentSubject
        ? (selectedTopic?.name && selectedTopic.name !== 'General' ? `${parentSubject.name} • ${selectedTopic.name}` : parentSubject.name)
        : (selectedTopic?.name || 'Select an IT topic or BSIT subject');

    const filteredSections = useMemo(() => filterCurriculum(searchTerm), [searchTerm]);

    async function handleSelectCurriculumSubject(subjectName) {
        if (savingSubject) return;
        setSavingSubject(subjectName);
        setTopicError('');
        try {
            let currentLabels = labels;

            async function ensureLabel(kind, body) {
                const find = () => (currentLabels[kind] ?? []).find(label =>
                    label.name.toLowerCase() === body.name.toLowerCase()
                    && (kind === 'subjects' || label.subject_id === body.subjectId)
                );
                const existing = find();
                if (existing) return existing;
                try {
                    const label = await createMaterialLabel(kind, body);
                    currentLabels = {
                        ...currentLabels,
                        [kind]: [...(currentLabels[kind] ?? []), label],
                    };
                    return label;
                } catch (error) {
                    const refreshed = await getMaterialLabels().catch(() => null);
                    if (refreshed) {
                        currentLabels = refreshed;
                        const saved = find();
                        if (saved) return saved;
                    }
                    throw error;
                }
            }

            const subject = await ensureLabel('subjects', { name: subjectName });
            const topic = await ensureLabel('topics', { name: 'General', subjectId: subject.id });

            onLabelsChange?.(currentLabels);
            onSelectTopic(topic.id);
            setTopicModalOpen(false);
            setSearchTerm('');
            setTopicError('');
        } catch (err) {
            setTopicError(err?.message || 'Could not select this subject.');
        } finally {
            setSavingSubject(null);
        }
    }

    return (
        <View className="gap-3.5">
            {/* RebyuIT Pill Segmented Toggle (Figma 9:142) */}
            <View className="flex-row gap-1.5 rounded-full border border-[#E2E8F0] bg-white p-[5px]">
                <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: sourceKind === 'module' }}
                    onPress={() => onSelectKind('module')}
                    className={`flex-1 items-center justify-center rounded-full py-2.5 ${
                        sourceKind === 'module' ? 'bg-[#001428]' : 'bg-transparent'
                    }`}
                >
                    <Text
                        className={`font-geist-medium text-xs ${
                            sourceKind === 'module' ? 'text-white' : 'text-[#526071]'
                        }`}
                    >
                        Saved Module
                    </Text>
                </Pressable>

                <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: sourceKind === 'topic' }}
                    onPress={() => onSelectKind('topic')}
                    className={`flex-1 items-center justify-center rounded-full py-2.5 ${
                        sourceKind === 'topic' ? 'bg-[#001428]' : 'bg-transparent'
                    }`}
                >
                    <Text
                        className={`font-geist-medium text-xs ${
                            sourceKind === 'topic' ? 'text-white' : 'text-[#526071]'
                        }`}
                    >
                        BSIT Subject
                    </Text>
                </Pressable>
            </View>

            <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                {sourceKind === 'module' ? 'Source Module' : 'BSIT Subject'}
            </Text>

            {/* Source Content */}
            {sourceKind === 'module' ? (
                <View>
                    {loading ? (
                        <View className="min-h-14 items-center justify-center rounded-[22px] border border-[#E2E8F0] bg-white p-4">
                            <ActivityIndicator color="#0BB5F4" />
                        </View>
                    ) : readyMaterials.length === 0 ? (
                        <View
                            className="rounded-[24px] border border-[#E2E8F0]/90 bg-white p-4"
                            style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                        >
                            <View className="flex-row items-start gap-3">
                                <View
                                    className="h-11 w-11 items-center justify-center rounded-[14px] bg-[#D4F2FE]"
                                    style={{ borderCurve: 'continuous' }}
                                >
                                    <IconFileText size={20} color="#008AC7" strokeWidth={2} />
                                </View>
                                <View className="flex-1 pr-1">
                                    <Text className="font-geist-bold text-sm text-[#001428]">
                                        No Approved Modules Yet
                                    </Text>
                                    <Text className="mt-1 font-geist text-xs leading-5 text-[#64748B]">
                                        Upload a PDF or DOCX lecture, or switch to standard BSIT topics.
                                    </Text>
                                </View>
                            </View>

                            <View className="mt-3.5 flex-row gap-2.5">
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Upload module notes"
                                    onPress={() => router.push('/(main)/materials/import')}
                                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-[#001428] py-2.5 active:opacity-90"
                                    style={APPLE_HERO_STYLE}
                                >
                                    <IconUpload size={14} color="#FFFFFF" strokeWidth={2.2} />
                                    <Text className="font-geist-semibold text-xs text-white">Upload Module</Text>
                                </Pressable>

                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Switch to IT Topics"
                                    onPress={() => onSelectKind('topic')}
                                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-[#E8EEFF] py-2.5 active:opacity-80"
                                >
                                    <IconSparkles size={14} color="#4F46E5" strokeWidth={2} />
                                    <Text className="font-geist-semibold text-xs text-[#3730A3]">Browse Topics</Text>
                                </Pressable>
                            </View>
                        </View>
                    ) : (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Module: ${selectedMaterial?.title || 'Choose a module'}`}
                            onPress={() => setMaterialModalOpen(true)}
                            style={[
                                {
                                    borderCurve: 'continuous',
                                    borderWidth: selectedMaterial ? 1.5 : 1,
                                    borderColor: selectedMaterial ? '#0BB5F4' : '#E2E8F0',
                                },
                                APPLE_CARD_STYLE,
                            ]}
                            className="min-h-[64px] flex-row items-center gap-3 rounded-[22px] bg-white px-4 py-3.5 active:bg-[#F6F8FC]"
                        >
                            <View
                                className="h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-[#E8EEFF]"
                                style={{ borderCurve: 'continuous' }}
                            >
                                <IconFileText size={19} color="#5B7CFA" strokeWidth={2} />
                            </View>
                            <View className="flex-1 gap-0.5 pr-2">
                                <Text numberOfLines={1} className="font-geist-medium text-sm text-[#001428]">
                                    {selectedMaterial?.original_filename || selectedMaterial?.title || 'Select a module'}
                                </Text>
                                <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#526071]">
                                    {selectedMaterial ? `${selectedMaterial.title} · Ready` : 'Tap to choose an approved module'}
                                </Text>
                            </View>
                            <IconChevronRight size={18} color="#94A3B8" strokeWidth={2} />
                        </Pressable>
                    )}
                </View>
            ) : (
                <View>
                    {loading ? (
                        <View className="min-h-14 items-center justify-center rounded-[22px] border border-[#E2E8F0] bg-white p-4">
                            <ActivityIndicator color="#0BB5F4" />
                        </View>
                    ) : (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Topic: ${displayTopicName}`}
                            onPress={() => { setTopicError(''); setTopicModalOpen(true); }}
                            style={[
                                {
                                    borderCurve: 'continuous',
                                    borderWidth: selectedTopic ? 1.5 : 1,
                                    borderColor: selectedTopic ? '#0BB5F4' : '#E2E8F0',
                                },
                                APPLE_CARD_STYLE,
                            ]}
                            className="min-h-[64px] flex-row items-center gap-3 rounded-[22px] bg-white px-4 py-3.5 active:bg-[#F6F8FC]"
                        >
                            <View
                                className="h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-[#D4F2FE]"
                                style={{ borderCurve: 'continuous' }}
                            >
                                <IconBook size={19} color="#0284C7" strokeWidth={2} />
                            </View>
                            <View className="flex-1 gap-0.5 pr-2">
                                <Text numberOfLines={1} className="font-geist-medium text-sm text-[#001428]">
                                    {displayTopicName}
                                </Text>
                                <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#526071]">
                                    {selectedTopic ? 'BSIT Curriculum Subject' : 'Tap to browse curriculum subjects'}
                                </Text>
                            </View>
                            <IconChevronRight size={18} color="#94A3B8" strokeWidth={2} />
                        </Pressable>
                    )}
                </View>
            )}

            {/* Material Modal */}
            <Modal visible={materialModalOpen} transparent animationType="slide" onRequestClose={() => setMaterialModalOpen(false)}>
                <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0, 20, 40, 0.45)' }}>
                    <Pressable className="flex-1" onPress={() => setMaterialModalOpen(false)} />
                    <View className="max-h-[70%] rounded-t-[28px] border-t border-[#E2E8F0] bg-white p-5">
                        <View className="mb-3 h-1 w-10 self-center rounded-full bg-[#E2E8F0]" />
                        <Text className="mb-4 font-geist-bold text-lg text-[#001428]">Select Module</Text>
                        <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 16 }}>
                            {readyMaterials.map(m => {
                                const isSel = selectedMaterialId === m.id;
                                return (
                                    <Pressable
                                        key={m.id}
                                        onPress={() => {
                                            onSelectMaterial(m.id);
                                            setMaterialModalOpen(false);
                                        }}
                                        style={{
                                            borderCurve: 'continuous',
                                            borderWidth: isSel ? 1.5 : 1,
                                            borderColor: isSel ? '#0BB5F4' : '#E2E8F0',
                                        }}
                                        className={`flex-row items-center justify-between rounded-[18px] p-3.5 ${
                                            isSel ? 'bg-[#ECFAFF]' : 'bg-white active:bg-[#F6F8FC]'
                                        }`}
                                    >
                                        <View className="flex-1 pr-2">
                                            <Text className="font-geist-semibold text-sm text-[#001428]">{m.title}</Text>
                                            <Text className="mt-0.5 font-geist text-xs text-[#64748B]">{m.original_filename}</Text>
                                        </View>
                                        {isSel && (
                                            <View className="h-6 w-6 items-center justify-center rounded-full bg-[#0BB5F4]">
                                                <IconCheck size={14} color="#FFFFFF" strokeWidth={2.5} />
                                            </View>
                                        )}
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Topic & BSIT Curriculum Modal */}
            <Modal visible={topicModalOpen} transparent animationType="slide" onRequestClose={() => setTopicModalOpen(false)}>
                <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0, 20, 40, 0.45)' }}>
                    <Pressable className="flex-1" onPress={() => setTopicModalOpen(false)} />
                    <View className="max-h-[85%] rounded-t-[28px] border-t border-[#E2E8F0] bg-white p-5">
                        <View className="mb-3 h-1 w-10 self-center rounded-full bg-[#E2E8F0]" />
                        <View className="flex-row items-center justify-between pb-3">
                            <View>
                                <Text className="font-geist-bold text-lg text-[#001428]">Select Topic</Text>
                                <Text className="font-geist text-xs text-[#64748B]">Choose from BSIT curriculum subjects</Text>
                            </View>
                            <Pressable onPress={() => setTopicModalOpen(false)} className="h-9 w-9 items-center justify-center rounded-full bg-[#F6F8FC]">
                                <IconX size={18} color="#001428" />
                            </Pressable>
                        </View>

                        {/* Search Bar */}
                        <View className="my-2 flex-row items-center rounded-full border border-[#E2E8F0] bg-[#F6F8FC] px-4 py-2.5">
                            <IconSearch size={17} color="#64748B" />
                            <TextInput
                                value={searchTerm}
                                onChangeText={setSearchTerm}
                                placeholder="Search subjects or topics…"
                                placeholderTextColor="#94A3B8"
                                className="ml-2 flex-1 font-geist text-sm text-[#001428]"
                            />
                        </View>
                        {Boolean(topicError) && (
                            <Text className="mb-2 font-geist text-xs text-[#F43F5E]">{topicError}</Text>
                        )}

                        <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24 }}>
                            <View className="gap-3">
                                <Text className="font-geist-semibold text-xs uppercase tracking-wider text-[#64748B]">
                                    Curriculum Subjects
                                </Text>
                                {filteredSections.map(sec => (
                                    <View key={sec.title} className="gap-2">
                                        <Text className="rounded-xl bg-[#D4F2FE]/60 px-3 py-1.5 font-geist-semibold text-xs text-[#006B9E]">
                                            {sec.title}
                                        </Text>
                                        {sec.data.map(subjName => {
                                            const isSaving = savingSubject === subjName;
                                            const existingSub = labels.subjects?.find(s => s.name.toLowerCase() === subjName.toLowerCase());
                                            const isSelected = existingSub && labels.topics?.some(t => t.subject_id === existingSub.id && t.id === selectedTopicId);

                                            return (
                                                <Pressable
                                                    key={subjName}
                                                    disabled={isSaving}
                                                    onPress={() => handleSelectCurriculumSubject(subjName)}
                                                    style={{
                                                        borderCurve: 'continuous',
                                                        borderWidth: isSelected ? 1.5 : 1,
                                                        borderColor: isSelected ? '#0BB5F4' : '#E2E8F0',
                                                    }}
                                                    className={`flex-row items-center justify-between rounded-[16px] p-3.5 ${
                                                        isSelected ? 'bg-[#ECFAFF]' : 'bg-white active:bg-[#F6F8FC]'
                                                    }`}
                                                >
                                                    <View className="flex-1 pr-2">
                                                        <Text className={`text-sm text-[#001428] ${isSelected ? 'font-geist-semibold' : 'font-geist'}`}>
                                                            {subjName}
                                                        </Text>
                                                    </View>
                                                    {isSaving ? (
                                                        <ActivityIndicator size="small" color="#0BB5F4" />
                                                    ) : isSelected ? (
                                                        <View className="h-6 w-6 items-center justify-center rounded-full bg-[#0BB5F4]">
                                                            <IconCheck size={14} color="#FFFFFF" strokeWidth={2.5} />
                                                        </View>
                                                    ) : null}
                                                </Pressable>
                                            );
                                        })}
                                    </View>
                                ))}
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
