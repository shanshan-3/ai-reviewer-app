import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    ReduceMotion,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/**
 * Extracts outer flex/alignment layout properties so Animated.View participates
 * properly inside flex-row / self-center parents without passing `className`
 * directly onto Reanimated 4's Animated.View (which NativeWind 4 can drop when
 * combined with useAnimatedStyle on Android).
 */
function splitOuterLayoutClasses(className = '') {
    if (!className) return { outerStyle: undefined, innerClassName: '' };
    const tokens = className.split(/\s+/).filter(Boolean);
    const outer = {};
    const kept = [];
    for (const token of tokens) {
        if (token === 'flex-1') {
            outer.flex = 1;
        } else if (token === 'min-w-0') {
            outer.minWidth = 0;
        } else if (token === 'w-full') {
            outer.width = '100%';
            kept.push(token);
        } else if (token === 'self-center') {
            outer.alignSelf = 'center';
        } else if (token === 'self-start') {
            outer.alignSelf = 'flex-start';
        } else if (token === 'self-end') {
            outer.alignSelf = 'flex-end';
        } else {
            kept.push(token);
        }
    }
    return {
        outerStyle: Object.keys(outer).length > 0 ? outer : undefined,
        innerClassName: kept.join(' '),
    };
}

/**
 * Staggered fade + rise (+ optional scale & subtle 3D perspective settle).
 * Runs 100% on the UI thread; renders Tailwind classes on a native RN View so
 * NativeWind 4 always compiles every bg/rounded/border/padding/flex class reliably.
 */
export function MotionEntrance({
    children,
    delay = 0,
    duration = 380,
    offsetY = 14,
    scaleFrom = 1,
    tiltX = 0,
    style,
    className = '',
}) {
    const reduced = useReducedMotion();
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(reduced ? 0 : offsetY);
    const scale = useSharedValue(reduced ? 1 : scaleFrom);
    const rotateX = useSharedValue(reduced ? 0 : tiltX);

    useEffect(() => {
        opacity.set(
            withDelay(
                delay,
                withTiming(1, {
                    duration: Math.min(duration, 260),
                    easing: EASE_OUT,
                    reduceMotion: ReduceMotion.System,
                })
            )
        );
        if (!reduced) {
            translateY.set(
                withDelay(
                    delay,
                    withSpring(0, {
                        duration,
                        dampingRatio: 0.9,
                        reduceMotion: ReduceMotion.System,
                    })
                )
            );
            if (scaleFrom !== 1) {
                scale.set(
                    withDelay(
                        delay,
                        withSpring(1, {
                            duration,
                            dampingRatio: 0.9,
                            reduceMotion: ReduceMotion.System,
                        })
                    )
                );
            }
            if (tiltX !== 0) {
                rotateX.set(
                    withDelay(
                        delay,
                        withSpring(0, {
                            duration: duration + 60,
                            dampingRatio: 0.88,
                            reduceMotion: ReduceMotion.System,
                        })
                    )
                );
            }
        }
    }, [delay, duration, opacity, reduced, rotateX, scale, scaleFrom, tiltX, translateY]);

    const animatedStyle = useAnimatedStyle(() => {
        const transforms = [];
        if (tiltX !== 0 && !reduced) {
            transforms.push({ perspective: 950 });
        }
        transforms.push({ translateY: translateY.get() });
        if (scaleFrom !== 1) {
            transforms.push({ scale: scale.get() });
        }
        if (tiltX !== 0 && !reduced) {
            transforms.push({ rotateX: `${rotateX.get()}deg` });
        }
        return {
            opacity: opacity.get(),
            transform: transforms,
        };
    });

    const { outerStyle, innerClassName } = splitOuterLayoutClasses(className);

    return (
        <Animated.View style={[outerStyle, animatedStyle]}>
            {innerClassName || style ? (
                <View className={innerClassName} style={style}>
                    {children}
                </View>
            ) : (
                children
            )}
        </Animated.View>
    );
}

/**
 * Calm continuous vertical float (+ optional gentle sway) for hero icons & illustrations.
 * Automatically pauses under Reduced Motion.
 */
export function MotionFloat({
    children,
    amplitude = 4,
    swayDeg = 0,
    duration = 1400,
    delay = 350,
    style,
    className = '',
}) {
    const reduced = useReducedMotion();
    const y = useSharedValue(0);
    const rot = useSharedValue(0);

    useEffect(() => {
        if (reduced) {
            y.set(0);
            rot.set(0);
            return;
        }
        y.set(
            withDelay(
                delay,
                withRepeat(
                    withSequence(
                        withTiming(-amplitude, { duration, easing: EASE_IN_OUT }),
                        withTiming(0, { duration, easing: EASE_IN_OUT })
                    ),
                    -1,
                    false
                )
            )
        );
        if (swayDeg !== 0) {
            rot.set(
                withDelay(
                    delay,
                    withRepeat(
                        withSequence(
                            withTiming(swayDeg, { duration: duration * 1.15, easing: EASE_IN_OUT }),
                            withTiming(-swayDeg, { duration: duration * 1.15, easing: EASE_IN_OUT }),
                            withTiming(0, { duration: duration * 0.8, easing: EASE_IN_OUT })
                        ),
                        -1,
                        false
                    )
                )
            );
        }
        return () => {
            cancelAnimation(y);
            cancelAnimation(rot);
        };
    }, [amplitude, delay, duration, reduced, rot, swayDeg, y]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: swayDeg !== 0
            ? [{ translateY: y.get() }, { rotate: `${rot.get()}deg` }]
            : [{ translateY: y.get() }],
    }));

    return (
        <Animated.View style={animatedStyle}>
            {className || style ? (
                <View className={className} style={style}>
                    {children}
                </View>
            ) : (
                children
            )}
        </Animated.View>
    );
}

/**
 * 3D Perspective Card matching Figma's 3D depth poses (Flashcard Folder Stack & Hero Tilt).
 * Keeps stacking styles (marginTop, zIndex) on the Animated.View wrapper and Tailwind
 * classes on the inner RN View so NativeWind 4 renders cards reliably on Android.
 */
export function Motion3DCard({
    children,
    delay = 0,
    offsetY = 34,
    scaleFrom = 0.96,
    restingRotateX = 4,
    restingRotateY = 0,
    perspective = 950,
    style,
    className = '',
}) {
    const reduced = useReducedMotion();
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(reduced ? 0 : offsetY);
    const scale = useSharedValue(reduced ? 1 : scaleFrom);
    const rotX = useSharedValue(reduced ? 0 : restingRotateX + 4);
    const rotY = useSharedValue(reduced ? 0 : restingRotateY);

    useEffect(() => {
        opacity.set(
            withDelay(
                delay,
                withTiming(1, {
                    duration: 320,
                    easing: EASE_OUT,
                    reduceMotion: ReduceMotion.System,
                })
            )
        );
        if (!reduced) {
            translateY.set(
                withDelay(
                    delay,
                    withSpring(0, {
                        duration: 460,
                        dampingRatio: 0.88,
                        reduceMotion: ReduceMotion.System,
                    })
                )
            );
            scale.set(
                withDelay(
                    delay,
                    withSpring(1, {
                        duration: 460,
                        dampingRatio: 0.88,
                        reduceMotion: ReduceMotion.System,
                    })
                )
            );
            rotX.set(
                withDelay(
                    delay,
                    withSpring(restingRotateX, {
                        duration: 500,
                        dampingRatio: 0.86,
                        reduceMotion: ReduceMotion.System,
                    })
                )
            );
            rotY.set(
                withDelay(
                    delay,
                    withSpring(restingRotateY, {
                        duration: 500,
                        dampingRatio: 0.86,
                        reduceMotion: ReduceMotion.System,
                    })
                )
            );
        }
    }, [delay, opacity, reduced, restingRotateX, restingRotateY, rotX, rotY, scale, translateY]);

    const animatedStyle = useAnimatedStyle(() => {
        if (reduced) {
            return { opacity: opacity.get() };
        }
        return {
            opacity: opacity.get(),
            transform: [
                { perspective },
                { translateY: translateY.get() },
                { scale: scale.get() },
                { rotateX: `${rotX.get()}deg` },
                { rotateY: `${rotY.get()}deg` },
            ],
        };
    });

    const flatStyle = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style || {};
    const { marginTop, marginBottom, zIndex, ...cardStyle } = flatStyle;
    const { outerStyle, innerClassName } = splitOuterLayoutClasses(className);
    const outerWrapper = {
        ...(outerStyle || {}),
        ...(marginTop !== undefined ? { marginTop } : {}),
        ...(marginBottom !== undefined ? { marginBottom } : {}),
        ...(zIndex !== undefined ? { zIndex } : {}),
    };

    return (
        <Animated.View style={[outerWrapper, animatedStyle]}>
            {innerClassName || Object.keys(cardStyle).length > 0 ? (
                <View className={innerClassName} style={cardStyle}>
                    {children}
                </View>
            ) : (
                children
            )}
        </Animated.View>
    );
}

/**
 * Animated horizontal progress bar sweep.
 */
export function MotionProgressBar({
    percent = 0,
    delay = 80,
    duration = 460,
    trackClassName = 'h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]',
    fillClassName = 'h-full rounded-full bg-[#0BB5F4]',
    fillColor,
    fillStyle: customFillStyle,
}) {
    const clamped = Math.min(100, Math.max(0, percent));
    const widthPct = useSharedValue(0);

    useEffect(() => {
        widthPct.set(
            withDelay(
                delay,
                withTiming(clamped, {
                    duration,
                    easing: EASE_OUT,
                    reduceMotion: ReduceMotion.System,
                })
            )
        );
    }, [clamped, delay, duration, widthPct]);

    const animatedFillStyle = useAnimatedStyle(() => ({
        width: `${widthPct.get()}%`,
    }));

    return (
        <View className={trackClassName} style={{ borderCurve: 'continuous' }}>
            <Animated.View style={[{ height: '100%' }, animatedFillStyle]}>
                <View
                    className={fillClassName}
                    style={[
                        { width: '100%', height: '100%', borderRadius: 999 },
                        fillColor ? { backgroundColor: fillColor } : undefined,
                        customFillStyle,
                    ]}
                />
            </Animated.View>
        </View>
    );
}

/**
 * Staggered vertical bar growth from baseline (UI-thread scaleY + translateY).
 */
export function MotionBarGrow({
    children,
    height,
    delay = 0,
    style,
    className = '',
}) {
    const reduced = useReducedMotion();
    const progress = useSharedValue(reduced ? 1 : 0.15);

    useEffect(() => {
        if (reduced) {
            progress.set(1);
            return;
        }
        progress.set(
            withDelay(
                delay,
                withSpring(1, {
                    duration: 460,
                    dampingRatio: 0.85,
                    reduceMotion: ReduceMotion.System,
                })
            )
        );
    }, [delay, progress, reduced]);

    const barStyle = useAnimatedStyle(() => {
        const s = progress.get();
        return {
            height,
            transform: [
                { translateY: ((1 - s) * height) / 2 },
                { scaleY: s },
            ],
        };
    });

    return (
        <Animated.View style={barStyle}>
            <View
                className={className}
                style={[{ height: '100%', width: '100%' }, style]}
            >
                {children}
            </View>
        </Animated.View>
    );
}

/**
 * Staggered spring pop for Quiz Results question breakdown tiles (Figma 12:167..185).
 */
export function MotionDotPop({ children, delay = 0, style, className = '' }) {
    const reduced = useReducedMotion();
    const scale = useSharedValue(reduced ? 1 : 0.65);
    const opacity = useSharedValue(0);

    useEffect(() => {
        opacity.set(
            withDelay(
                delay,
                withTiming(1, {
                    duration: 180,
                    easing: EASE_OUT,
                    reduceMotion: ReduceMotion.System,
                })
            )
        );
        if (!reduced) {
            scale.set(
                withDelay(
                    delay,
                    withSpring(1, {
                        duration: 280,
                        dampingRatio: 0.72,
                        reduceMotion: ReduceMotion.System,
                    })
                )
            );
        }
    }, [delay, opacity, reduced, scale]);

    const dotStyle = useAnimatedStyle(() => ({
        opacity: opacity.get(),
        transform: [{ scale: scale.get() }],
    }));

    return (
        <Animated.View style={dotStyle}>
            {className || style ? (
                <View className={className} style={style}>
                    {children}
                </View>
            ) : (
                children
            )}
        </Animated.View>
    );
}
