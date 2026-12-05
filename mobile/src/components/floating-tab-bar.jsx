import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

const ACTIVE_COLOR = '#001428';
const INACTIVE_COLOR = '#526071';
const CAPSULE_PADDING = 6;

// Critically damped spring (~0.35s settle, zero overshoot) for interruptible tab transitions
const TAB_SPRING = { damping: 28, stiffness: 320, mass: 0.85 };
const PRESS_SPRING = { damping: 22, stiffness: 450, mass: 0.6 };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function FloatingTabItem({ route, descriptor, isFocused, navigation, reduceMotion }) {
    const { options } = descriptor;
    const scale = useSharedValue(1);

    const label =
        typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? route.name;

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.get() }],
    }));

    function handlePressIn() {
        if (!reduceMotion) {
            scale.set(withSpring(0.93, PRESS_SPRING));
        }
    }

    function handlePressOut() {
        scale.set(reduceMotion ? 1 : withSpring(1, PRESS_SPRING));
    }

    function handlePress() {
        const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
        });
        if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
        }
    }

    function handleLongPress() {
        navigation.emit({
            type: 'tabLongPress',
            target: route.key,
        });
    }

    const color = isFocused ? ACTIVE_COLOR : INACTIVE_COLOR;

    return (
        <AnimatedPressable
            accessibilityRole="tab"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            testID={options.tabBarButtonTestID}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={handlePress}
            onLongPress={handleLongPress}
            style={[styles.tabItem, animatedStyle]}
        >
            {options.tabBarIcon?.({ focused: isFocused, color, size: 22 })}
            <Text
                numberOfLines={1}
                style={[
                    styles.tabLabel,
                    {
                        color,
                        fontFamily: isFocused ? 'Geist-SemiBold' : 'Geist-Medium',
                    },
                ]}
            >
                {label}
            </Text>
        </AnimatedPressable>
    );
}

/**
 * Floating frosted-glass capsule tab bar with spring-driven active indicator.
 */
export default function FloatingTabBar({ state, descriptors, navigation, insets, onHeightChange }) {
    const reduceMotion = useReducedMotion();
    const [reduceTransparency, setReduceTransparency] = useState(false);

    const visibleRoutes = state.routes.filter(route => {
        const options = descriptors[route.key]?.options;
        return options?.href !== null && options?.tabBarStyle?.display !== 'none';
    });

    const activeKey = state.routes[state.index]?.key;
    const activeVisibleIndex = Math.max(
        0,
        visibleRoutes.findIndex(route => route.key === activeKey),
    );

    const activeIndex = useSharedValue(activeVisibleIndex);
    const tabWidth = useSharedValue(0);

    useEffect(() => {
        let active = true;
        AccessibilityInfo.isReduceTransparencyEnabled?.()
            .then(enabled => {
                if (active) setReduceTransparency(Boolean(enabled));
            })
            .catch(() => {});

        const subscription = AccessibilityInfo.addEventListener?.('reduceTransparencyChanged', enabled => {
            setReduceTransparency(Boolean(enabled));
        });

        return () => {
            active = false;
            subscription?.remove?.();
        };
    }, []);

    useEffect(() => {
        activeIndex.set(
            reduceMotion
                ? withTiming(activeVisibleIndex, { duration: 150 })
                : withSpring(activeVisibleIndex, TAB_SPRING),
        );
    }, [activeVisibleIndex, activeIndex, reduceMotion]);

    const indicatorStyle = useAnimatedStyle(() => {
        const width = tabWidth.get();
        return {
            width,
            opacity: width > 0 ? 1 : 0,
            transform: [{ translateX: activeIndex.get() * width }],
        };
    });

    function handleCapsuleLayout(event) {
        const innerWidth = event.nativeEvent.layout.width - CAPSULE_PADDING * 2;
        if (innerWidth > 0 && visibleRoutes.length > 0) {
            tabWidth.set(innerWidth / visibleRoutes.length);
        }
    }

    const glassStyle = reduceTransparency
        ? styles.capsuleSolid
        : Platform.OS === 'web'
            ? styles.capsuleWebGlass
            : styles.capsuleNativeGlass;

    return (
        <View
            pointerEvents="box-none"
            onLayout={event => onHeightChange?.(event.nativeEvent.layout.height)}
            style={[
                styles.outerWrapper,
                { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
        >
            <View
                onLayout={handleCapsuleLayout}
                style={[styles.capsuleBase, glassStyle]}
            >
                <Animated.View
                    pointerEvents="none"
                    style={[styles.activeIndicator, indicatorStyle]}
                />
                {visibleRoutes.map(route => (
                    <FloatingTabItem
                        key={route.key}
                        route={route}
                        descriptor={descriptors[route.key]}
                        isFocused={route.key === activeKey}
                        navigation={navigation}
                        reduceMotion={reduceMotion}
                    />
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    outerWrapper: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 16,
        alignItems: 'center',
    },
    capsuleBase: {
        width: '100%',
        maxWidth: 460,
        flexDirection: 'row',
        alignItems: 'center',
        padding: CAPSULE_PADDING,
        borderRadius: 9999,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: 'rgba(226, 232, 240, 0.9)',
        borderTopColor: 'rgba(255, 255, 255, 0.96)',
        shadowColor: '#001428',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 20,
        elevation: 8,
    },
    capsuleNativeGlass: {
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
    },
    capsuleWebGlass: {
        backgroundColor: 'rgba(255, 255, 255, 0.72)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
    },
    capsuleSolid: {
        backgroundColor: '#FFFFFF',
        borderColor: '#CBD5E1',
    },
    activeIndicator: {
        position: 'absolute',
        top: CAPSULE_PADDING,
        bottom: CAPSULE_PADDING,
        left: CAPSULE_PADDING,
        borderRadius: 9999,
        borderCurve: 'continuous',
        backgroundColor: 'rgba(0, 20, 40, 0.06)',
        borderWidth: 1,
        borderColor: 'rgba(0, 20, 40, 0.05)',
    },
    tabItem: {
        flex: 1,
        minHeight: 50,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 9999,
    },
    tabLabel: {
        fontSize: 11,
        letterSpacing: 0.15,
        marginTop: 2,
    },
});
