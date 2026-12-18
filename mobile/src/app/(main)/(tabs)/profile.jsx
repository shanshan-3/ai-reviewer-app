import { useCallback, useRef, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import IconSettings from '@tabler/icons-react-native/IconSettings';
import IconFileText from '@tabler/icons-react-native/IconFileText';
import IconChartBar from '@tabler/icons-react-native/IconChartBar';
import IconLogout from '@tabler/icons-react-native/IconLogout';
import IconChevronRight from '@tabler/icons-react-native/IconChevronRight';
import { getUserReport, getUserStreak } from '@/lib/progress';
import { getOwnProfile } from '@/lib/profile';
import { getLocalAvatarUri, pickAndSaveAvatar, removeLocalAvatar } from '@/lib/avatar';
import { listUserQuizzes } from '@/lib/quizzes';
import { listMaterials } from '@/lib/materials';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/providers/session-provider';
import { APPLE_CARD_STYLE, APPLE_HERO_STYLE, GlassBackdrop } from '@/components/glass-surface';
import { MotionEntrance } from '@/components/motion-primitives';

export default function ProfilePage() {
    const { session } = useSession();
    const pending = useRef(false);
    const hasLoaded = useRef(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [report, setReport] = useState(null);
    const [streakData, setStreakData] = useState(null);
    const [quizzes, setQuizzes] = useState([]);
    const [materialsCount, setMaterialsCount] = useState(0);
    const [profile, setProfile] = useState(null);
    const [avatarUri, setAvatarUri] = useState(null);
    const [message, setMessage] = useState('');

    const loadData = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else if (!hasLoaded.current) {
            setLoading(true);
        }
        setMessage('');

        try {
            const [reportRes, quizzesRes, materialsRes, streakRes, profileRes, localAvatar] = await Promise.all([
                getUserReport().catch(() => null),
                listUserQuizzes().catch(() => ({ quizzes: [] })),
                listMaterials(0).catch(() => ({ materials: [] })),
                getUserStreak().catch(() => null),
                getOwnProfile().catch(() => null),
                getLocalAvatarUri(session?.user?.id).catch(() => null),
            ]);

            if (reportRes?.report) setReport(reportRes.report);
            if (quizzesRes?.quizzes) setQuizzes(quizzesRes.quizzes);
            if (materialsRes?.materials) setMaterialsCount(materialsRes.materials.length);
            if (streakRes?.streak) setStreakData(streakRes.streak);
            if (profileRes) setProfile(profileRes);
            if (localAvatar !== undefined) setAvatarUri(localAvatar);
            hasLoaded.current = true;
        } catch {
            setMessage('Could not refresh profile data.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [session]);

    useFocusEffect(
        useCallback(() => {
            loadData(false);
        }, [loadData])
    );

    const email = session?.user?.email || 'Student Account';
    const displayName = profile?.full_name || (email.includes('@') ? email.split('@')[0] : email);
    const initials = displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(p => p.charAt(0).toUpperCase())
        .join('') || 'R';

    const summary = report?.summary ?? {};
    const accuracy = summary.overallAccuracy ?? 0;
    const quizzesDone = summary.totalQuizzesCompleted ?? quizzes.filter(q => q.session?.status === 'completed').length;
    const currentStreak = streakData?.currentStreak ?? summary.currentStreak ?? 0;
    const flashcardReviews = summary.totalFlashcardReviews ?? 0;
    const appVersion = Constants.expoConfig?.version || '1.0.0';

    function confirmSignOut() {
        if (pending.current) return;
        Alert.alert(
            'Sign Out',
            'Are you sure you want to sign out?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: handleSignOut,
                },
            ]
        );
    }

    async function handleSignOut() {
        if (pending.current) return;
        pending.current = true;
        setLoading(true);
        setMessage('');

        try {
            const { error } = await supabase.auth.signOut({ scope: 'local' });
            if (error) throw error;
        } catch {
            setMessage('Could not sign out. Please try again.');
        } finally {
            pending.current = false;
            setLoading(false);
        }
    }

    function handleAvatarPress() {
        if (avatarUri) {
            Alert.alert(
                'Profile Picture',
                'Change or remove your profile picture.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Remove Photo',
                        style: 'destructive',
                        onPress: async () => {
                            await removeLocalAvatar(session?.user?.id);
                            setAvatarUri(null);
                        },
                    },
                    { text: 'Choose New Photo', onPress: handlePickAvatar },
                ]
            );
        } else {
            handlePickAvatar();
        }
    }

    async function handlePickAvatar() {
        try {
            const uri = await pickAndSaveAvatar(session?.user?.id);
            if (uri) setAvatarUri(uri);
        } catch (err) {
            Alert.alert('Photo Error', err.message || 'Could not select photo.');
        }
    }

    function handleSettingsPress() {
        Alert.alert(
            'Account Settings',
            `Signed in as ${email}\nRebyuIT Mobile v${appVersion}`,
            [
                { text: 'Change Photo', onPress: handleAvatarPress },
                { text: 'Close', style: 'cancel' },
            ]
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]" edges={['top', 'left', 'right']}>
            <GlassBackdrop />
            <ScrollView
                style={{ flex: 1, zIndex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, gap: 16, paddingBottom: 118 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => loadData(true)}
                        tintColor="#001428"
                    />
                }
            >
                {/* Header (Figma Tabs / 04 Profile 8:296) */}
                <View className="flex-row items-center justify-between">
                    <Text accessibilityRole="header" className="font-geist-bold text-[28px] leading-[34px] tracking-tight text-[#001428]">
                        Profile
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Account settings"
                        onPress={handleSettingsPress}
                        className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-80"
                    >
                        <IconSettings size={18} color="#001428" strokeWidth={1.9} accessible={false} />
                    </Pressable>
                </View>

                {Boolean(message) && (
                    <View className="rounded-[18px] border border-rose-200 bg-[#FFE4E6] px-4 py-3">
                        <Text className="font-geist-medium text-xs text-[#BE123C]">{message}</Text>
                    </View>
                )}

                {/* Profile Hero Split Card (Figma 8:301) */}
                <MotionEntrance
                    delay={40}
                    duration={360}
                    offsetY={12}
                    className="flex-row items-center gap-3 rounded-[26px] border border-[#E2E8F0] bg-white p-4"
                    style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                >
                    <View className="min-w-0 flex-1 gap-2">
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Change profile picture"
                            onPress={handleAvatarPress}
                            className="self-start active:opacity-80"
                        >
                            {avatarUri ? (
                                <Image
                                    source={{ uri: avatarUri }}
                                    style={{ width: 56, height: 56, borderRadius: 28 }}
                                    className="border border-[#E2E8F0] bg-slate-100"
                                />
                            ) : (
                                <View className="h-[56px] w-[56px] items-center justify-center rounded-full bg-[#001428]">
                                    <Text className="font-geist-semibold text-[18px] text-[#0BB5F4]">
                                        {initials}
                                    </Text>
                                </View>
                            )}
                        </Pressable>
                        <Text
                            numberOfLines={2}
                            className="font-geist-semibold text-[18px] leading-6 tracking-tight text-[#001428]"
                        >
                            {displayName}
                        </Text>
                    </View>

                    <View className="w-[136px] gap-2">
                        <View className="rounded-[18px] bg-[#E8EEFF] px-3 py-2.5">
                            <Text
                                style={{ fontVariant: ['tabular-nums'] }}
                                className="font-geist-semibold text-[18px] leading-6 text-[#001428]"
                            >
                                {quizzesDone}
                            </Text>
                            <Text className="mt-0.5 font-geist-semibold text-[11px] text-[#526071]">
                                Quizzes Taken
                            </Text>
                        </View>
                        <View className="rounded-[18px] bg-[#DCFCE7] px-3 py-2.5">
                            <Text
                                style={{ fontVariant: ['tabular-nums'] }}
                                className="font-geist-semibold text-[18px] leading-6 text-[#001428]"
                            >
                                {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
                            </Text>
                            <Text className="mt-0.5 font-geist-semibold text-[11px] text-[#526071]">
                                Active Streak
                            </Text>
                        </View>
                    </View>
                </MotionEntrance>

                {/* 3-Col Stats Strip (Figma 8:316) */}
                <MotionEntrance
                    delay={100}
                    duration={360}
                    offsetY={12}
                    className="flex-row items-center rounded-[22px] border border-[#E2E8F0] bg-white px-3 py-3.5"
                    style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
                >
                    <View className="flex-1 items-center gap-0.5">
                        <Text style={{ fontVariant: ['tabular-nums'] }} className="font-geist-semibold text-[18px] leading-6 text-[#001428]">
                            {accuracy > 0 ? `${accuracy}%` : '—'}
                        </Text>
                        <Text className="font-geist-semibold text-[11px] text-[#526071]">Accuracy</Text>
                    </View>
                    <View className="flex-1 items-center gap-0.5">
                        <Text style={{ fontVariant: ['tabular-nums'] }} className="font-geist-semibold text-[18px] leading-6 text-[#001428]">
                            {flashcardReviews}
                        </Text>
                        <Text className="font-geist-semibold text-[11px] text-[#526071]">Cards Done</Text>
                    </View>
                    <View className="flex-1 items-center gap-0.5">
                        <Text style={{ fontVariant: ['tabular-nums'] }} className="font-geist-semibold text-[18px] leading-6 text-[#001428]">
                            {materialsCount}
                        </Text>
                        <Text className="font-geist-semibold text-[11px] text-[#526071]">Modules</Text>
                    </View>
                </MotionEntrance>

                {/* Dark Performance Report CTA Card (Figma 8:326) */}
                <MotionEntrance delay={160} duration={360} offsetY={12}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Open Performance Report"
                        onPress={() => router.push('/(main)/report')}
                        style={APPLE_HERO_STYLE}
                        className="flex-row items-center justify-between rounded-[24px] bg-[#001428] px-[18px] py-4 active:opacity-90"
                    >
                        <View className="min-w-0 flex-1 gap-1 pr-3">
                            <Text className="font-geist-semibold text-[15px] text-white">
                                Performance Report
                            </Text>
                            <Text className="font-geist-semibold text-[11px] text-[#94A3B8]">
                                Weekly trends &amp; subject mastery
                            </Text>
                        </View>
                        <View className="rounded-full bg-[#0BB5F4] px-3.5 py-2">
                            <Text className="font-geist-semibold text-[11px] text-[#001428]">
                                Open →
                            </Text>
                        </View>
                    </Pressable>
                </MotionEntrance>

                {/* Menu Cards (Figma 8:332, 8:342, 8:352) */}
                <View className="gap-3">
                    <MotionEntrance delay={210} duration={340} offsetY={12}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Uploaded Modules"
                            onPress={() => router.push('/(main)/materials/import')}
                            style={APPLE_CARD_STYLE}
                            className="flex-row items-center justify-between rounded-[20px] border border-[#E2E8F0] bg-white px-3.5 py-3.5 active:opacity-85"
                        >
                            <View className="flex-1 flex-row items-center gap-3 pr-2">
                                <View className="h-[38px] w-[38px] items-center justify-center rounded-[14px] bg-[#D4F2FE]">
                                    <IconFileText size={17} color="#0284C7" strokeWidth={2} accessible={false} />
                                </View>
                                <View className="min-w-0 flex-1 gap-0.5">
                                    <Text className="font-geist-medium text-sm text-[#001428]">
                                        Uploaded Modules
                                    </Text>
                                    <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#526071]">
                                        {materialsCount} {materialsCount === 1 ? 'PDF or DOCX file' : 'PDF & DOCX files'}
                                    </Text>
                                </View>
                            </View>
                            <IconChevronRight size={16} color="#94A3B8" strokeWidth={2} accessible={false} />
                        </Pressable>
                    </MotionEntrance>

                    <MotionEntrance delay={260} duration={340} offsetY={12}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Study Preferences"
                            onPress={() => router.push('/(main)/quizzes/create')}
                            style={APPLE_CARD_STYLE}
                            className="flex-row items-center justify-between rounded-[20px] border border-[#E2E8F0] bg-white px-3.5 py-3.5 active:opacity-85"
                        >
                            <View className="flex-1 flex-row items-center gap-3 pr-2">
                                <View className="h-[38px] w-[38px] items-center justify-center rounded-[14px] bg-[#E8EEFF]">
                                    <IconChartBar size={17} color="#5B7CFA" strokeWidth={2} accessible={false} />
                                </View>
                                <View className="min-w-0 flex-1 gap-0.5">
                                    <Text className="font-geist-medium text-sm text-[#001428]">
                                        Study Preferences
                                    </Text>
                                    <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#526071]">
                                        Adaptive difficulty · Quiz &amp; deck generator
                                    </Text>
                                </View>
                            </View>
                            <IconChevronRight size={16} color="#94A3B8" strokeWidth={2} accessible={false} />
                        </Pressable>
                    </MotionEntrance>

                    <MotionEntrance delay={310} duration={340} offsetY={12}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Sign Out"
                            disabled={loading}
                            onPress={confirmSignOut}
                            style={APPLE_CARD_STYLE}
                            className="flex-row items-center justify-between rounded-[20px] border border-[#E2E8F0] bg-white px-3.5 py-3.5 active:opacity-85"
                        >
                            <View className="flex-1 flex-row items-center gap-3 pr-2">
                                <View className="h-[38px] w-[38px] items-center justify-center rounded-[14px] bg-[#FFE4E6]">
                                    <IconLogout size={17} color="#F43F5E" strokeWidth={2} accessible={false} />
                                </View>
                                <View className="min-w-0 flex-1 gap-0.5">
                                    <Text className="font-geist-medium text-sm text-[#F43F5E]">
                                        Sign Out
                                    </Text>
                                    <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#526071]">
                                        End current session on this device
                                    </Text>
                                </View>
                            </View>
                            <IconChevronRight size={16} color="#94A3B8" strokeWidth={2} accessible={false} />
                        </Pressable>
                    </MotionEntrance>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
