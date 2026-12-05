import { Tabs } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import IconLayoutDashboard from '@tabler/icons-react-native/IconLayoutDashboard';
import IconLayoutDashboardFilled from '@tabler/icons-react-native/IconLayoutDashboardFilled';
import IconHelp from '@tabler/icons-react-native/IconHelp';
import IconHelpFilled from '@tabler/icons-react-native/IconHelpFilled';
import IconCards from '@tabler/icons-react-native/IconCards';
import IconCardsFilled from '@tabler/icons-react-native/IconCardsFilled';
import IconUser from '@tabler/icons-react-native/IconUser';
import IconUserFilled from '@tabler/icons-react-native/IconUserFilled';
import FloatingTabBar from '@/components/floating-tab-bar';
import { useToastTabBarHeight } from '@/providers/toast-provider';

function TabHeaderTitle({ children }) {
    return (
        <View className="flex-row items-center gap-3">
            <Image
                source={require('../../../../assets/logo/logo-symbol-transparent.png')}
                style={{ width: 32, height: 32 }}
                resizeMode="contain"
                accessible={false}
            />
            <Text
                accessibilityRole="header"
                numberOfLines={1}
                className="shrink font-geist-semibold text-xl tracking-tight text-[#001428]"
            >
                {children}
            </Text>
        </View>
    );
}

export default function TabsLayout() {
    const setTabBarHeight = useToastTabBarHeight();
    return (
        <Tabs
            initialRouteName="dashboard"
            tabBar={props => <FloatingTabBar {...props} onHeightChange={setTabBarHeight} />}
            screenOptions={{
                headerShown: true,
                headerTitle: TabHeaderTitle,
                headerTitleAlign: 'left',
                headerStyle: {
                    backgroundColor: '#FFFFFF',
                    borderBottomColor: '#E4E8EE',
                    borderBottomWidth: StyleSheet.hairlineWidth,
                },
                headerShadowVisible: false,
            }}
        >
            <Tabs.Screen
                name="dashboard"
                options={{
                    title: 'Dashboard',
                    tabBarIcon: ({ focused, color, size }) => (
                        focused
                            ? <IconLayoutDashboardFilled color={color} size={size} />
                            : <IconLayoutDashboard color={color} size={size} strokeWidth={1.75} />
                    ),
                }}
            />

            <Tabs.Screen
                name="quizzes"
                options={{
                    title: 'Quizzes',
                    tabBarIcon: ({ focused, color, size }) => (
                        focused
                            ? <IconHelpFilled color={color} size={size} />
                            : <IconHelp color={color} size={size} strokeWidth={1.75} />
                    ),
                }}
            />
            <Tabs.Screen
                name="flashcards"
                options={{
                    title: 'Flashcards',
                    tabBarIcon: ({ focused, color, size }) => (
                        focused
                            ? <IconCardsFilled color={color} size={size} />
                            : <IconCards color={color} size={size} strokeWidth={1.75} />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ focused, color, size }) => (
                        focused
                            ? <IconUserFilled color={color} size={size} />
                            : <IconUser color={color} size={size} strokeWidth={1.75} />
                    ),
                }}
            />
        </Tabs>
    );
}
