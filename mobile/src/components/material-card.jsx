import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import IconTrash from '@tabler/icons-react-native/IconTrash';
import IconFileText from '@tabler/icons-react-native/IconFileText';
import { APPLE_CARD_STYLE } from '@/components/glass-surface';

const STATUS_CONFIG = {
    ready: { label: 'Ready', text: 'text-[#059669]', bg: 'bg-[#DCFCE7]' },
    processing: { label: 'Processing', text: 'text-[#0284C7]', bg: 'bg-[#D4F2FE]' },
    needs_review: { label: 'Needs Review', text: 'text-[#B45309]', bg: 'bg-[#FEF3C7]' },
    failed: { label: 'Failed', text: 'text-[#F43F5E]', bg: 'bg-[#FFE4E6]' },
    deleting: { label: 'Deleting…', text: 'text-[#526071]', bg: 'bg-[#EEF2F7]' },
};

export default function MaterialCard({ material, onPress, onDelete, deleting = false, disabled = false }) {
    const openDisabled = disabled || deleting || material.status === 'deleting';
    const deleteDisabled = disabled || deleting || material.status === 'processing';
    const statusInfo = STATUS_CONFIG[material.status] || {
        label: material.status,
        text: 'text-[#526071]',
        bg: 'bg-[#EEF2F7]',
    };
    const deleteLabel = deleting
        ? `Deleting ${material.title}`
        : material.status === 'deleting'
        ? `Retry deletion of ${material.title}`
        : `Delete ${material.title}`;

    return (
        <View
            className={`flex-row items-center justify-between rounded-[20px] border border-[#E2E8F0] bg-white px-3.5 py-3 ${
                deleting ? 'opacity-50' : ''
            }`}
            style={APPLE_CARD_STYLE}
        >
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${material.title}. ${material.original_filename}. Status: ${statusInfo.label}`}
                accessibilityHint="Opens module details and extracted content. Long press to delete."
                disabled={openDisabled}
                accessibilityState={{ disabled: openDisabled }}
                onPress={onPress}
                onLongPress={() => { if (!deleteDisabled) onDelete?.(); }}
                className={`min-w-0 flex-1 flex-row items-center gap-3 pr-2 active:opacity-80 ${
                    openDisabled ? 'opacity-40' : ''
                }`}
            >
                <View
                    className="h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[#D4F2FE]"
                    style={{ borderCurve: 'continuous' }}
                >
                    <IconFileText size={18} color="#0284C7" strokeWidth={2} accessible={false} />
                </View>

                <View className="min-w-0 flex-1 gap-0.5">
                    <Text numberOfLines={1} className="font-geist-medium text-sm text-[#001428]">
                        {material.original_filename || material.title}
                    </Text>
                    <Text numberOfLines={1} className="font-geist-semibold text-[11px] text-[#526071]">
                        {material.title}
                    </Text>
                </View>

                <View className={`rounded-full px-2.5 py-1 ${statusInfo.bg}`}>
                    <Text className={`font-geist-semibold text-[11px] ${statusInfo.text}`}>
                        {statusInfo.label}
                    </Text>
                </View>
            </Pressable>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel={deleteLabel}
                accessibilityHint="Opens confirmation dialog to delete this module."
                disabled={deleteDisabled}
                accessibilityState={{ disabled: deleteDisabled, busy: deleting }}
                hitSlop={10}
                onPress={onDelete}
                className={`ml-1 h-8 w-8 shrink-0 items-center justify-center rounded-full active:bg-[#FFE4E6] ${
                    deleteDisabled ? 'opacity-40' : ''
                }`}
            >
                {deleting ? (
                    <ActivityIndicator size="small" color="#F43F5E" accessible={false} />
                ) : (
                    <IconTrash size={14} color="#94A3B8" strokeWidth={1.8} accessible={false} />
                )}
            </Pressable>
        </View>
    );
}
