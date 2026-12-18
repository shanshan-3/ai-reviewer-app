import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import * as DocumentPicker from 'expo-document-picker';
import IconUpload from '@tabler/icons-react-native/IconUpload';
import IconFileText from '@tabler/icons-react-native/IconFileText';
import AuthMessage from '@/components/AuthMessage';
import MaterialScreenHeader from '@/components/MaterialScreenHeader';
import EmptyStateView from '@/components/EmptyStateView';
import { listMaterials, uploadMaterial, validateSelectedFile } from '@/lib/materials';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE, CYAN_GLOW_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionEntrance, MotionFloat } from '@/components/motion-primitives';

const EMPTY_MATERIALS_IMG = require('../../../../assets/illustrations/empty-materials.png');

const STATUS_BADGE = {
    ready: { label: 'Approved', bg: 'bg-[#DCFCE7]', text: 'text-[#059669]' },
    needs_review: { label: 'Needs Review', bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]' },
    processing: { label: 'Processing', bg: 'bg-[#D4F2FE]', text: 'text-[#0284C7]' },
    failed: { label: 'Failed', bg: 'bg-[#FFE4E6]', text: 'text-[#F43F5E]' },
};

export default function ImportMaterialPage() {
    const [asset, setAsset] = useState(null);
    const [size, setSize] = useState(0);
    const [materials, setMaterials] = useState([]);
    const [loadingLibrary, setLoadingLibrary] = useState(true);
    const [picking, setPicking] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [takingLong, setTakingLong] = useState(false);
    const [uploadedId, setUploadedId] = useState(null);
    const [message, setMessage] = useState('');
    const working = useRef(false);
    const active = useRef(true);

    useEffect(() => {
        active.current = true;
        return () => { active.current = false; };
    }, []);

    const loadLibrary = useCallback(async () => {
        try {
            const res = await listMaterials(0);
            if (active.current) setMaterials(res.materials ?? []);
        } catch {
            // Non-blocking library fetch
        } finally {
            if (active.current) setLoadingLibrary(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadLibrary();
        }, [loadLibrary])
    );

    usePreventRemove(uploading && !uploadedId, () => {
        Alert.alert('Upload in progress', 'Wait for the upload to finish before leaving this screen.');
    });

    useEffect(() => {
        if (uploadedId) router.replace({ pathname: '/(main)/materials/[materialId]', params: { materialId: uploadedId } });
    }, [uploadedId]);

    useEffect(() => {
        if (!uploading) return;
        const timeout = setTimeout(() => setTakingLong(true), 5000);
        return () => clearTimeout(timeout);
    }, [uploading]);

    async function chooseFile() {
        if (working.current) return;
        working.current = true;
        setPicking(true);
        setMessage('');
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
                multiple: false, copyToCacheDirectory: true,
            });
            if (result.canceled || !active.current) return;
            const selected = result.assets[0];
            const checked = validateSelectedFile(selected);
            setAsset(selected);
            setSize(checked.size);
        } catch (error) {
            if (active.current) setMessage(error.message || 'Could not select this file.');
        } finally {
            working.current = false;
            if (active.current) setPicking(false);
        }
    }

    async function handleUpload() {
        if (!asset || working.current || uploadedId) return;
        working.current = true;
        setUploading(true);
        setTakingLong(false);
        setMessage('');
        try {
            const result = await uploadMaterial(asset);
            if (active.current) setUploadedId(result.material.id);
        } catch (error) {
            if (active.current) setMessage(error.message || 'Upload failed.');
        } finally {
            working.current = false;
            if (active.current) {
                setUploading(false);
                setTakingLong(false);
            }
        }
    }

    const busy = picking || uploading || Boolean(uploadedId);
    const showFullEmptyLibrary = !loadingLibrary && materials.length === 0 && !asset;

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right', 'bottom']}>
            <GlassBackdrop />
            <View style={{ zIndex: 1 }}>
                <MaterialScreenHeader title="Upload Module" />
            </View>
            {showFullEmptyLibrary ? (
                <View style={{ flex: 1, zIndex: 1 }} className="justify-center px-6 pb-10">
                    <AuthMessage message={message} isError />
                    <EmptyStateView
                        illustration={EMPTY_MATERIALS_IMG}
                        title="Your study library is empty"
                        description="Import a PDF or DOCX lecture to extract text privately for your AI reviewer."
                        ctaLabel={picking ? 'Opening files…' : 'Choose a file'}
                        onCtaPress={chooseFile}
                    />
                </View>
            ) : (
            <>
            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                contentInsetAdjustmentBehavior="automatic"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 24,
                    gap: 18,
                    paddingTop: 10,
                    paddingBottom: 28,
                    width: '100%',
                    maxWidth: 720,
                    alignSelf: 'center',
                }}
            >
                {/* Dashed Dropzone (Figma Materials / 01 Import Module 9:23) */}
                <MotionEntrance delay={40} duration={380} offsetY={14} scaleFrom={0.97}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityHint="Opens your device document picker for a PDF or DOCX."
                        accessibilityState={{ disabled: busy, busy: picking }}
                        disabled={busy}
                        onPress={chooseFile}
                        style={{
                            borderCurve: 'continuous',
                            borderWidth: 1.6,
                            borderStyle: 'dashed',
                            borderColor: '#0BB5F4',
                        }}
                        className={`items-center gap-3.5 rounded-[28px] bg-[#EFF9FF] px-6 py-8 active:opacity-90 ${busy ? 'opacity-60' : ''}`}
                    >
                        <MotionFloat amplitude={4.5} duration={1400} delay={380}>
                            <View
                                style={CYAN_GLOW_STYLE}
                                className="h-[68px] w-[68px] items-center justify-center rounded-full bg-[#0BB5F4]"
                            >
                                {asset ? (
                                    <IconFileText size={28} color="#FFFFFF" strokeWidth={2} accessible={false} />
                                ) : (
                                    <IconUpload size={28} color="#FFFFFF" strokeWidth={2} accessible={false} />
                                )}
                            </View>
                        </MotionFloat>

                        <View className="items-center gap-1.5">
                            <Text accessibilityRole="header" className="text-center font-geist-semibold text-[18px] leading-6 tracking-tight text-[#001428]">
                                {asset ? 'Selected Module Ready' : 'Select PDF or DOCX Module'}
                            </Text>
                            {asset ? (
                                <>
                                    <Text selectable className="text-center font-geist-medium text-xs text-[#001428]">
                                        {asset.name}
                                    </Text>
                                    <Text className="font-geist-semibold text-[11px] text-[#0284C7]">
                                        {asset.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'DOCX'} · {(size / 1024 / 1024).toFixed(2)} MiB · Tap to change
                                    </Text>
                                </>
                            ) : (
                                <Text className="max-w-[270px] text-center font-geist-medium text-xs leading-4 text-[#526071]">
                                    We extract clean page text privately so AI can generate grounded quizzes and flashcards.
                                </Text>
                            )}
                        </View>

                        <View className="flex-row flex-wrap items-center justify-center gap-2">
                            <View className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5">
                                <Text className="font-geist-semibold text-[11px] text-[#0284C7]">PDF / DOCX</Text>
                            </View>
                            <View className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5">
                                <Text className="font-geist-semibold text-[11px] text-[#526071]">Max 5 MB</Text>
                            </View>
                            <View className="rounded-full bg-[#DCFCE7] px-3 py-1.5">
                                <Text className="font-geist-semibold text-[11px] text-[#059669]">Private</Text>
                            </View>
                        </View>
                    </Pressable>
                </MotionEntrance>

                {/* Your Library Section (Figma 9:36..66 / Empty 47:181) */}
                <View className="gap-3">
                    <Text className="font-geist-semibold text-[15px] tracking-tight text-[#001428]">
                        Your Library ({materials.length})
                    </Text>

                    {loadingLibrary ? (
                        <View className="items-center py-6">
                            <ActivityIndicator size="small" color="#0BB5F4" />
                        </View>
                    ) : materials.length === 0 ? (
                        <EmptyStateView
                            illustration={EMPTY_MATERIALS_IMG}
                            title="No modules uploaded yet"
                            description="Upload your first lecture PDF or DOCX to build your personal study library."
                        />
                    ) : (
                        materials.map((item, idx) => {
                            const badge = STATUS_BADGE[item.status] || {
                                label: item.status || 'Saved',
                                bg: 'bg-[#EEF2F7]',
                                text: 'text-[#526071]',
                            };
                            return (
                                <MotionEntrance key={item.id} delay={80 + Math.min(idx, 6) * 55} duration={340} offsetY={10}>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={`Open ${item.original_filename || item.title}`}
                                        onPress={() =>
                                            router.push({ pathname: '/(main)/materials/[materialId]', params: { materialId: item.id } })
                                        }
                                        style={APPLE_CARD_STYLE}
                                        className="flex-row items-center justify-between rounded-[20px] border border-[#E2E8F0] bg-white px-3.5 py-3.5 active:opacity-85"
                                    >
                                        <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
                                            <View className="h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[14px] bg-[#D4F2FE]">
                                                <IconFileText size={17} color="#0284C7" strokeWidth={2} accessible={false} />
                                            </View>
                                            <View className="min-w-0 flex-1 gap-0.5">
                                                <Text numberOfLines={1} className="font-geist-medium text-xs text-[#001428]">
                                                    {item.original_filename || item.title}
                                                </Text>
                                                <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#526071]">
                                                    {item.title}
                                                </Text>
                                            </View>
                                        </View>
                                        <View className={`rounded-full px-2.5 py-1 ${badge.bg}`}>
                                            <Text className={`font-geist-semibold text-[11px] ${badge.text}`}>
                                                {badge.label}
                                            </Text>
                                        </View>
                                    </Pressable>
                                </MotionEntrance>
                            );
                        })
                    )}
                </View>
            </ScrollView>

            {/* Bottom Full-Width Deep Navy Pill CTA (Figma 9:67) */}
            <View style={{ zIndex: 2 }} className="border-t border-[#E2E8F0]/80 bg-[#F6F8FC]/95 px-6 py-4">
                <View className="w-full max-w-[680px] self-center gap-2.5">
                    <AuthMessage message={message} isError />
                    {uploading && takingLong && (
                        <Text accessibilityLiveRegion="polite" className="font-geist text-xs leading-5 text-[#526071]">
                            Your module is still processing. Please keep this screen open.
                        </Text>
                    )}
                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: busy, busy: uploading || picking }}
                        disabled={busy}
                        onPress={asset ? handleUpload : chooseFile}
                        style={APPLE_HERO_STYLE}
                        className={`min-h-[52px] flex-row items-center justify-center gap-2.5 rounded-full bg-[#001428] px-5 py-3.5 active:opacity-90 ${
                            busy ? 'opacity-60' : ''
                        }`}
                    >
                        {(uploading || picking) && <ActivityIndicator color="#FFFFFF" accessible={false} />}
                        <Text className="shrink text-center font-geist-semibold text-[15px] text-white">
                            {uploading
                                ? 'Uploading and extracting…'
                                : uploadedId
                                ? 'Opening preview…'
                                : asset
                                ? 'Upload Selected Module'
                                : 'Choose File to Upload'}
                        </Text>
                    </Pressable>
                </View>
            </View>
            </>
            )}
        </SafeAreaView>
    );
}
