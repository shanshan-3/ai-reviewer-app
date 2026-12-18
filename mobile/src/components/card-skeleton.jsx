import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { APPLE_CARD_STYLE } from '@/components/glass-surface';

const EASE_PULSE = Easing.bezier(0.4, 0, 0.6, 1);

/**
 * UI-thread Reanimated pulse skeleton block styled with RebyuIT tokens.
 */
export function SkeletonItem({ className = '', style }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    if (reduced) {
      opacity.set(0.65);
      return;
    }
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 750, easing: EASE_PULSE }),
          withTiming(0.42, { duration: 750, easing: EASE_PULSE })
        ),
        -1,
        false
      )
    );
    return () => cancelAnimation(opacity);
  }, [opacity, reduced]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <View className={`overflow-hidden bg-[#E2E8F0]/70 ${className}`}>
      <Animated.View
        style={[
          {
            width: '100%',
            height: '100%',
            backgroundColor: '#CBD5E1',
          },
          pulseStyle,
          style,
        ]}
      />
    </View>
  );
}

export function QuizCardSkeleton() {
  return (
    <View
      accessibilityLabel="Loading quiz"
      accessibilityState={{ busy: true }}
      className="gap-2.5 rounded-[22px] border border-[#E2E8F0]/90 bg-white p-4"
      style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
    >
      <View className="flex-row items-center justify-between">
        <SkeletonItem className="h-4 w-3/5 rounded-md" />
        <SkeletonItem className="h-6 w-14 rounded-full" />
      </View>
      <View className="flex-row items-center gap-2 pt-0.5">
        <SkeletonItem className="h-3 w-32 rounded-md" />
        <SkeletonItem className="h-4 w-14 rounded-full" />
      </View>
    </View>
  );
}

export function RecommendedFocusSkeleton() {
  return (
    <View
      accessibilityLabel="Loading recommended topic"
      accessibilityState={{ busy: true }}
      className="flex-row items-center justify-between overflow-hidden rounded-[24px] border border-[#E2E8F0]/90 bg-white p-4"
      style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
    >
      <View className="flex-1 flex-row items-center gap-3 pr-3">
        <SkeletonItem className="h-10 w-10 rounded-full" />
        <View className="flex-1 gap-1.5">
          <SkeletonItem className="h-2.5 w-20 rounded-md" />
          <SkeletonItem className="h-4 w-40 rounded-md" />
          <SkeletonItem className="h-2.5 w-28 rounded-md" />
        </View>
      </View>
      <SkeletonItem className="h-8 w-20 rounded-full" />
    </View>
  );
}

export function DeckCardSkeleton({ index = 0 }) {
  const tints = ['#E8EEFF', '#D4F2FE', '#DCFCE7'];
  const bg = tints[index % tints.length];
  return (
    <View
      accessibilityLabel="Loading deck"
      accessibilityState={{ busy: true }}
      className="gap-3 rounded-[26px] border border-[#E2E8F0]/80 px-5 pb-5 pt-3"
      style={[
        {
          marginTop: index === 0 ? 0 : -12,
          borderCurve: 'continuous',
          backgroundColor: bg,
        },
        APPLE_CARD_STYLE,
      ]}
    >
      <View className="h-1.5 w-12 self-center rounded-full bg-black/10" />
      <View className="flex-row items-start justify-between">
        <View className="flex-1 gap-2 pr-3">
          <SkeletonItem className="h-3 w-28 rounded-md" />
          <SkeletonItem className="h-5 w-3/4 rounded-md" />
          <SkeletonItem className="h-3 w-24 rounded-md" />
        </View>
        <SkeletonItem className="h-8 w-8 rounded-full" />
      </View>
    </View>
  );
}

export function ModuleCardSkeleton() {
  return (
    <View
      accessibilityLabel="Loading module"
      accessibilityState={{ busy: true }}
      className="flex-row items-center gap-3 rounded-[22px] border border-[#E2E8F0]/90 bg-white p-3.5"
      style={[{ borderCurve: 'continuous' }, APPLE_CARD_STYLE]}
    >
      <SkeletonItem className="h-11 w-11 rounded-[14px]" />
      <View className="min-w-0 flex-1 gap-2">
        <SkeletonItem className="h-4 w-3/5 rounded-md" />
        <SkeletonItem className="h-3 w-4/5 rounded-md" />
      </View>
      <SkeletonItem className="h-7 w-7 rounded-full" />
    </View>
  );
}

/**
 * Stacked pulse skeleton list.
 *
 * @param {{ count?: number, type?: 'quiz' | 'deck' | 'module', className?: string }} props
 */
export default function CardSkeletonList({ count = 3, type = 'quiz', className = '' }) {
  return (
    <View className={type === 'deck' ? `pt-1 ${className}` : `gap-3 ${className}`} accessibilityLiveRegion="polite">
      {Array.from({ length: count }).map((_, index) =>
        type === 'deck' ? (
          <DeckCardSkeleton key={index} index={index} />
        ) : type === 'module' ? (
          <ModuleCardSkeleton key={index} />
        ) : (
          <QuizCardSkeleton key={index} />
        )
      )}
    </View>
  );
}
