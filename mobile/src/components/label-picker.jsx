import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, SectionList, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import IconCheck from '@tabler/icons-react-native/IconCheck';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import FormField from '@/components/FormField';
import AuthMessage from '@/components/AuthMessage';
import { filterCurriculum } from '@/lib/curriculum';
import { APPLE_CARD_STYLE } from '@/components/glass-surface';

export default function LabelPicker({ labels, subjectId, selectSubject, busy, ready, message, onOpen }) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const { height } = useWindowDimensions();
    const reduceMotion = useReducedMotion();
    const current = labels.subjects.find(label => label.id === subjectId);
    const sections = useMemo(() => filterCurriculum(search), [search]);

    const categoryTitle = useMemo(() => {
        if (!current?.name) return 'Tap to choose BSIT subject';
        const match = filterCurriculum('').find(sec =>
            sec.data.some(item => item.toLowerCase() === current.name.toLowerCase())
        );
        return match?.title || 'BSIT Curriculum Subject';
    }, [current]);

    function close() {
        if (!busy) setOpen(false);
    }

    async function choose(name) {
        if (!busy && await selectSubject(name)) setOpen(false);
    }

    return (
        <>
            {/* Figma Materials / 02 Module Preview (9:96..103) */}
            <View className="gap-1.5">
                <Text className="font-geist-medium text-xs text-[#001428]">
                    BSIT Curriculum Subject
                </Text>

                {ready ? (
                    <View
                        style={[
                            {
                                borderCurve: 'continuous',
                                borderWidth: 1.5,
                                borderColor: '#0BB5F4',
                            },
                            APPLE_CARD_STYLE,
                        ]}
                        className="flex-row items-center justify-between rounded-[18px] bg-white px-4 py-3.5"
                    >
                        <View className="min-w-0 flex-1 gap-0.5 pr-2">
                            <Text selectable numberOfLines={1} className="font-geist-medium text-sm text-[#001428]">
                                {current?.name || 'Subject unavailable'}
                            </Text>
                            <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#0284C7]">
                                {categoryTitle}
                            </Text>
                        </View>
                    </View>
                ) : (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: busy, expanded: open }}
                        disabled={busy}
                        accessibilityLabel={`BSIT Curriculum Subject: ${current?.name || 'Choose a subject'}`}
                        accessibilityHint="Opens the searchable subject list"
                        onPress={() => { onOpen(); setSearch(''); setOpen(true); }}
                        style={[
                            {
                                borderCurve: 'continuous',
                                borderWidth: 1.5,
                                borderColor: '#0BB5F4',
                            },
                            APPLE_CARD_STYLE,
                        ]}
                        className={`flex-row items-center justify-between rounded-[18px] bg-white px-4 py-3.5 active:bg-[#F6F8FC] ${busy ? 'opacity-40' : ''}`}
                    >
                        <View className="min-w-0 flex-1 gap-0.5 pr-2">
                            <Text numberOfLines={1} className="font-geist-medium text-sm text-[#001428]">
                                {current?.name || 'Choose a subject'}
                            </Text>
                            <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#0284C7]">
                                {categoryTitle}
                            </Text>
                        </View>
                        <IconChevronRight size={18} color="#94A3B8" strokeWidth={2} accessible={false} />
                    </Pressable>
                )}
            </View>

            <Modal visible={open} transparent animationType={reduceMotion ? 'none' : 'fade'} presentationStyle="overFullScreen" onRequestClose={close}>
                <SafeAreaProvider>
                    <View className="flex-1">
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Dismiss subject picker"
                            disabled={busy}
                            accessibilityState={{ disabled: busy }}
                            onPress={close}
                            className="absolute inset-0"
                            style={{ backgroundColor: 'rgba(0, 20, 40, 0.45)' }}
                        />
                        <KeyboardAvoidingView className="flex-1 justify-end" pointerEvents="box-none" behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
                            <SafeAreaView
                                edges={['bottom', 'left', 'right']}
                                accessibilityViewIsModal
                                style={{ maxHeight: height * 0.8, flexShrink: 1, borderCurve: 'continuous' }}
                                className="overflow-hidden rounded-t-[28px] bg-white"
                            >
                                <View className="mt-3 h-1 w-10 self-center rounded-full bg-[#E2E8F0]" />
                                <View className="flex-row items-center gap-3 px-5 py-3">
                                    <Text accessibilityRole="header" className="flex-1 font-geist-bold text-lg text-[#001428]">Select Subject</Text>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityState={{ disabled: busy }}
                                        disabled={busy}
                                        onPress={close}
                                        className={`min-h-11 justify-center rounded-full px-4 active:bg-[#F6F8FC] ${busy ? 'opacity-40' : ''}`}
                                    >
                                        <Text className="font-geist-semibold text-sm text-[#0284C7]">Cancel</Text>
                                    </Pressable>
                                </View>
                                <View className="gap-3 px-5 pb-3">
                                    <FormField
                                        label="Search subjects"
                                        labelId="subject-search"
                                        value={search}
                                        onChangeText={setSearch}
                                        placeholder="Search BSIT subjects..."
                                        maxLength={120}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        editable={!busy}
                                    />
                                    <AuthMessage message={message} isError />
                                    {busy && (
                                        <View accessibilityLiveRegion="polite" className="flex-row items-center gap-3">
                                            <ActivityIndicator color="#0BB5F4" />
                                            <Text className="font-geist text-sm text-[#001428]">Saving subject…</Text>
                                        </View>
                                    )}
                                </View>
                                <SectionList
                                    sections={sections}
                                    keyExtractor={item => item}
                                    keyboardShouldPersistTaps="handled"
                                    keyboardDismissMode="on-drag"
                                    style={{ flexGrow: 0, flexShrink: 1 }}
                                    contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 6 }}
                                    renderSectionHeader={({ section }) => (
                                        <View className="bg-white pb-1.5 pt-3">
                                            <Text accessibilityRole="header" className="rounded-xl bg-[#D4F2FE]/60 px-3 py-1.5 font-geist-semibold text-xs text-[#0284C7]">
                                                {section.title}
                                            </Text>
                                        </View>
                                    )}
                                    renderItem={({ item }) => {
                                        const selected = current?.name.toLowerCase() === item.toLowerCase();
                                        return (
                                            <Pressable
                                                accessibilityRole="radio"
                                                accessibilityState={{ selected, disabled: busy }}
                                                disabled={busy}
                                                onPress={() => choose(item)}
                                                style={{
                                                    borderCurve: 'continuous',
                                                    borderWidth: selected ? 1.5 : 1,
                                                    borderColor: selected ? '#0BB5F4' : '#E2E8F0',
                                                }}
                                                className={`min-h-[50px] flex-row items-center gap-3 rounded-[16px] px-3.5 py-3 ${
                                                    selected ? 'bg-[#EFF9FF]' : 'bg-white active:bg-[#F6F8FC]'
                                                }`}
                                            >
                                                <Text className={`flex-1 text-sm text-[#001428] ${selected ? 'font-geist-semibold' : 'font-geist'}`}>
                                                    {item}
                                                </Text>
                                                {selected && (
                                                    <View className="h-6 w-6 items-center justify-center rounded-full bg-[#0BB5F4]">
                                                        <IconCheck size={14} color="#FFFFFF" strokeWidth={2.5} accessible={false} />
                                                    </View>
                                                )}
                                            </Pressable>
                                        );
                                    }}
                                    ListEmptyComponent={
                                        <Text className="px-2 py-6 text-center font-geist text-sm text-[#526071]">
                                            No matching BSIT subjects.
                                        </Text>
                                    }
                                />
                            </SafeAreaView>
                        </KeyboardAvoidingView>
                    </View>
                </SafeAreaProvider>
            </Modal>
        </>
    );
}
