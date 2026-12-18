import { Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import IconHome from '@tabler/icons-react-native/IconHome';
import IconCheckbox from '@tabler/icons-react-native/IconCheckbox';
import IconStack2 from '@tabler/icons-react-native/IconStack2';
import IconUser from '@tabler/icons-react-native/IconUser';
import { useToastTabBarHeight } from '@/providers/toast-provider';
import { FLOATING_DOCK_STYLE } from '@/components/glass-surface';

const TAB_LABELS = {
    dashboard: 'Home',
    quizzes: 'Quizzes',
    flashcards: 'Cards',
    profile: 'Profile',
};

function FloatingTabBar({ state, descriptors, navigation, onHeightChange }) {
    const insets = useSafeAreaInsets();
    const bottomInset = Math.max(insets.bottom, 10);

    return (
        <View
            pointerEvents="box-none"
            onLayout={(event) => onHeightChange(event.nativeEvent.layout.height)}
            style={{
                position: 'absolute',
                left: 22,
                right: 22,
                bottom: bottomInset + 6,
                alignItems: 'center',
                zIndex: 50,
            }}
        >
            <View
                style={[styles.dock, FLOATING_DOCK_STYLE]}
                className="w-full max-w-md flex-row items-center justify-between px-2 py-2"
            >
                {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key];
                    const shortLabel = TAB_LABELS[route.name] || options.title || route.name;
                    const a11yLabel = options.tabBarAccessibilityLabel || options.title || shortLabel;
                    const isFocused = state.index === index;

                    const onPress = () => {
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        });
                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name, route.params);
                        }
                    };

                    const onLongPress = () => {
                        navigation.emit({
                            type: 'tabLongPress',
                            target: route.key,
                        });
                    };

                    const iconColor = isFocused ? '#0BB5F4' : '#64748B';
                    const iconNode = options.tabBarIcon
                        ? options.tabBarIcon({ focused: isFocused, color: iconColor, size: isFocused ? 19 : 20 })
                        : null;

                    return (
                        <Pressable
                            key={route.key}
                            accessibilityRole="tab"
                            accessibilityState={isFocused ? { selected: true } : {}}
                            accessibilityLabel={a11yLabel}
                            onPress={onPress}
                            onLongPress={onLongPress}
                            hitSlop={4}
                            className={`h-12 flex-row items-center justify-center rounded-full active:opacity-85 ${
                                isFocused
                                    ? 'gap-2 bg-[#001428] px-4'
                                    : 'w-12 bg-transparent active:bg-[#F1F5F9]'
                            }`}
                        >
                            {iconNode}
                            {isFocused ? (
                                <Text
                                    numberOfLines={1}
                                    className="font-geist-semibold text-[13px] tracking-tight text-white"
                                >
                                    {shortLabel}
                                </Text>
                            ) : null}
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    dock: {
        borderRadius: 999,
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        borderWidth: 1,
        borderColor: 'rgba(226, 232, 240, 0.9)',
    },
});

export default function TabsLayout() {
    const setTabBarHeight = useToastTabBarHeight();
    return (
        <Tabs
            initialRouteName="dashboard"
            tabBar={(props) => <FloatingTabBar {...props} onHeightChange={setTabBarHeight} />}
            screenOptions={{
                headerShown: false,
                animation: 'none',
            }}
        >
            <Tabs.Screen
                name="dashboard"
                options={{
                    title: 'Home',
                    tabBarAccessibilityLabel: 'Dashboard',
                    tabBarIcon: ({ color, size }) => (
                        <IconHome color={color} size={size} strokeWidth={2} />
                    ),
                }}
            />

            <Tabs.Screen
                name="quizzes"
                options={{
                    title: 'Quizzes',
                    tabBarAccessibilityLabel: 'Quizzes',
                    tabBarIcon: ({ color, size }) => (
                        <IconCheckbox color={color} size={size} strokeWidth={2} />
                    ),
                }}
            />
            <Tabs.Screen
                name="flashcards"
                options={{
                    title: 'Flashcards',
                    tabBarAccessibilityLabel: 'Flashcards',
                    tabBarIcon: ({ color, size }) => (
                        <IconStack2 color={color} size={size} strokeWidth={2} />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarAccessibilityLabel: 'Profile',
                    tabBarIcon: ({ color, size }) => (
                        <IconUser color={color} size={size} strokeWidth={2} />
                    ),
                }}
            />
        </Tabs>
    );
}
