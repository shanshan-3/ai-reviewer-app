import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import IconChevronLeft from '@tabler/icons-react-native/IconChevronLeft';
import { APPLE_CARD_STYLE } from '@/components/glass-surface';

export default function MaterialScreenHeader({ title, rightSlot = null, onBack = null }) {
    return (
        <View className="min-h-14 flex-row items-center justify-between gap-3 px-5 py-2.5">
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go back"
                hitSlop={8}
                onPress={onBack || (() => router.back())}
                style={APPLE_CARD_STYLE}
                className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-80"
            >
                <IconChevronLeft size={20} color="#001428" strokeWidth={2.2} accessible={false} />
            </Pressable>
            <Text
                accessibilityRole="header"
                numberOfLines={1}
                className="flex-1 text-center font-geist-bold text-[17px] tracking-tight text-[#001428]"
            >
                {title}
            </Text>
            <View className="h-10 min-w-10 items-end justify-center">
                {rightSlot}
            </View>
        </View>
    );
}
