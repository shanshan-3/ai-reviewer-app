import { Image, Pressable, Text, View } from "react-native";
import { APPLE_HERO_STYLE } from "@/components/glass-surface";
import { MotionEntrance, MotionFloat } from "@/components/motion-primitives";

/**
 * Airy open-canvas empty state matching Figma 06 Empty States (Evernote-inspired)
 * with staggered entrance and calm floating illustration motion.
 *
 * @param {{
 *   illustration: import('react-native').ImageSourcePropType,
 *   title: string,
 *   description: string,
 *   ctaLabel?: string,
 *   onCtaPress?: () => void,
 *   secondaryLabel?: string,
 *   onSecondaryPress?: () => void,
 * }} props
 */
export default function EmptyStateView({
  illustration,
  title,
  description,
  ctaLabel,
  onCtaPress,
  secondaryLabel,
  onSecondaryPress,
}) {
  return (
    <View className="items-center justify-center px-4 py-10">
      <MotionEntrance delay={40} duration={420} offsetY={10} scaleFrom={0.9}>
        <MotionFloat amplitude={4.5} swayDeg={1.5} duration={1550} delay={450}>
          <Image
            source={illustration}
            style={{ width: 176, height: 176 }}
            resizeMode="contain"
            accessible={false}
          />
        </MotionFloat>
      </MotionEntrance>

      <MotionEntrance delay={170} duration={360} offsetY={12} className="items-center">
        <Text className="mt-5 text-center font-geist-bold text-[19px] leading-[25px] tracking-tight text-[#001428]">
          {title}
        </Text>
        <Text className="mt-2 max-w-[284px] text-center font-geist text-sm leading-[21px] text-[#64748B]">
          {description}
        </Text>
      </MotionEntrance>

      {ctaLabel && onCtaPress ? (
        <MotionEntrance delay={260} duration={360} offsetY={10} className="items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            onPress={onCtaPress}
            style={APPLE_HERO_STYLE}
            className="mt-6 min-h-[46px] min-w-[172px] items-center justify-center rounded-full bg-[#001428] px-7 py-3 active:opacity-90"
          >
            <Text className="font-geist-semibold text-sm text-white">
              {ctaLabel}
            </Text>
          </Pressable>
        </MotionEntrance>
      ) : null}

      {secondaryLabel && onSecondaryPress ? (
        <MotionEntrance delay={320} duration={300} offsetY={6}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={secondaryLabel}
            onPress={onSecondaryPress}
            className="mt-3 px-4 py-2 active:opacity-70"
          >
            <Text className="font-geist-medium text-xs text-[#0099D6]">
              {secondaryLabel}
            </Text>
          </Pressable>
        </MotionEntrance>
      ) : null}
    </View>
  );
}
