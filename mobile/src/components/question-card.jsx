import { Pressable, ScrollView, Text, View } from 'react-native';
import { APPLE_CARD_STYLE } from '@/components/glass-surface';
import { MotionEntrance } from '@/components/motion-primitives';

export default function QuestionCard({
    question,
    selectedOptionId,
    onSelectOption,
    disabled = false,
}) {
    if (!question) return null;

    const options = question.options ?? [];

    return (
        <View key={question.id} className="gap-4">
            {/* Direct Open-Canvas Question Prompt (Figma Quizzes / 02 Live Quiz Session 12:102) */}
            <MotionEntrance delay={20} duration={320} offsetY={10}>
                <Text className="font-geist-semibold text-[18px] leading-6 tracking-tight text-[#001428]">
                    {question.prompt}
                </Text>
            </MotionEntrance>

            {/* Dark Code Snippet Card (Figma 12:103) */}
            {question.code?.text && (
                <MotionEntrance
                    delay={60}
                    duration={340}
                    offsetY={12}
                    className="gap-2 overflow-hidden rounded-[22px] bg-[#0A2540] px-4 pb-4 pt-3.5"
                    style={{ borderCurve: 'continuous' }}
                >
                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-1.5">
                            <View className="h-2 w-2 rounded-full bg-[#F43F5E]" />
                            <View className="h-2 w-2 rounded-full bg-[#FBBF24]" />
                            <View className="h-2 w-2 rounded-full bg-[#10B981]" />
                        </View>
                        {question.code.language && (
                            <Text className="font-geist-semibold text-[11px] text-[#64748B]">
                                {question.code.language}
                            </Text>
                        )}
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <Text selectable className="font-mono text-[12.5px] leading-[19px] text-[#D4F2FE]">
                            {question.code.text}
                        </Text>
                    </ScrollView>
                </MotionEntrance>
            )}

            {/* Answer Option Cards (Figma 12:111..126) */}
            <View className="gap-3">
                {options.map((opt, idx) => {
                    const isSelected = selectedOptionId === opt.id;
                    return (
                        <MotionEntrance key={opt.id} delay={80 + idx * 45} duration={300} offsetY={10}>
                            <Pressable
                                disabled={disabled}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: isSelected, disabled }}
                                accessibilityLabel={`Option ${opt.id.toUpperCase()}: ${opt.text}`}
                                onPress={() => onSelectOption(opt.id)}
                                className="active:opacity-85"
                            >
                                <View
                                    style={[
                                        APPLE_CARD_STYLE,
                                        {
                                            borderRadius: 20,
                                            borderWidth: isSelected ? 2 : 1,
                                            borderColor: isSelected ? '#0BB5F4' : '#E2E8F0',
                                            backgroundColor: isSelected ? '#D4F2FE' : '#FFFFFF',
                                        },
                                    ]}
                                    className="min-h-[56px] flex-row items-center gap-3 py-3.5 pl-3.5 pr-4"
                                >
                                    <View
                                        style={{
                                            backgroundColor: isSelected ? '#001428' : '#EEF2F7',
                                        }}
                                        className="h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full"
                                    >
                                        <Text
                                            style={{
                                                color: isSelected ? '#0BB5F4' : '#526071',
                                            }}
                                            className="font-geist-medium text-xs"
                                        >
                                            {opt.id.toUpperCase()}
                                        </Text>
                                    </View>

                                    <Text className="flex-1 font-geist-medium text-sm leading-5 text-[#001428]">
                                        {opt.text}
                                    </Text>
                                </View>
                            </Pressable>
                        </MotionEntrance>
                    );
                })}
            </View>
        </View>
    );
}
