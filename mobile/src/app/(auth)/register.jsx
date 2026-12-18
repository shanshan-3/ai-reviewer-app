import { useCallback, useEffect, useRef, useState } from "react";
import {
    Keyboard,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    useWindowDimensions,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import IconLock from "@tabler/icons-react-native/IconLock";
import IconMail from "@tabler/icons-react-native/IconMail";
import IconUser from "@tabler/icons-react-native/IconUser";
import IconArrowLeft from "@tabler/icons-react-native/IconArrowLeft";
import { validateRegister } from "@/lib/auth";
import FormField from "@/components/FormField";
import PasswordStrength from "@/components/PasswordStrength";
import AuthButton from "@/components/AuthButton";
import AuthMessage from "@/components/AuthMessage";
import { APPLE_CARD_STYLE, GlassBackdrop } from "@/components/glass-surface";
import { MotionEntrance } from "@/components/motion-primitives";
import { authStorage, supabase } from "@/lib/supabase";

export default function RegisterPage() {
    const { fontScale } = useWindowDimensions();
    const scrollView = useRef(/** @type {ScrollView | null} */(null));
    const fullNameInput = useRef(/** @type {TextInput | null} */(null));
    const emailInput = useRef(/** @type {TextInput | null} */(null));
    const passwordInput = useRef(/** @type {TextInput | null} */(null));
    const passwordSection = useRef(/** @type {View | null} */(null));
    const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
    const [inputFocused, setInputFocused] = useState(false);
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [message, setMessage] = useState("");
    const [messageIsError, setMessageIsError] = useState(false);
    const errors = submitted ? validateRegister(fullName, email, password) : {};
    const [loading, setLoading] = useState(false);

    const scrollToFocusedInput = useCallback(() => {
        const input = TextInput.State.currentlyFocusedInput();
        if (
            input &&
            Keyboard.isVisible() &&
            [fullNameInput.current, emailInput.current, passwordInput.current].some(field => field === input)
        ) {
            const target = input === passwordInput.current ? passwordSection.current : input;
            if (target) {
                scrollView.current?.scrollResponderScrollNativeHandleToKeyboard(target, 24, true);
            }
        }
    }, []);

    useEffect(() => {
        const shown = Keyboard.addListener("keyboardDidShow", () => {
            setKeyboardVisible(true);
            scrollToFocusedInput();
        });
        const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
        return () => {
            shown.remove();
            hidden.remove();
        };
    }, [scrollToFocusedInput]);

    function handleInputFocus() {
        setInputFocused(true);
        scrollToFocusedInput();
    }

    async function handleSubmit() {
        if (loading) return;

        setSubmitted(true);
        setMessage("");
        setMessageIsError(false);

        if (Object.keys(validateRegister(fullName, email, password)).length) {
            return;
        }

        Keyboard.dismiss();
        setLoading(true);

        try {
            await authStorage.setRememberMe(false);

            const { data, error } = await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: {
                    data: {
                        full_name: fullName.trim(),
                    },
                },
            });

            if (error) {
                setMessageIsError(true);
                setMessage(error.message);
                return;
            }
            
            if (!data.session) {
                setMessageIsError(true);
                setMessage("No sign-in session found.");
                return;
            }

            setPassword("");
            setMessage("Account created successfully.");
        } catch  {
            setMessageIsError(true);
            setMessage("Could not complete registration. Try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]">
            <GlassBackdrop />
            <View style={{ flex: 1, zIndex: 1 }}>
                <ScrollView
                    ref={scrollView}
                    className="flex-1"
                    scrollEnabled={!(inputFocused && keyboardVisible)}
                    onLayout={scrollToFocusedInput}
                    onContentSizeChange={scrollToFocusedInput}
                    contentContainerStyle={{
                        flexGrow: 1,
                        padding: 24,
                        paddingTop: 18,
                    }}
                    keyboardShouldPersistTaps="handled"
                >
                    <View className="w-full max-w-sm self-center">
                        <View className="flex-row items-center justify-between">
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Go back"
                                onPress={() => router.back()}
                                style={APPLE_CARD_STYLE}
                                className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-70"
                            >
                                <IconArrowLeft
                                    style={{ minHeight: 18 * fontScale, minWidth: 18 * fontScale }}
                                    size={18}
                                    color="#001428"
                                />
                            </Pressable>
                            <Text className="font-geist-semibold text-[18px] tracking-tight text-[#001428]">
                                Create Account
                            </Text>
                            <View className="h-10 w-10" />
                        </View>

                        <MotionEntrance delay={40} duration={340} offsetY={10}>
                            <Text
                                accessibilityRole="header"
                                className="font-geist-bold mt-5 text-[22px] leading-7 tracking-tight text-[#001428]"
                            >
                                Create your account
                            </Text>
                            <Text
                                className="font-geist mt-1.5 text-sm leading-5 text-[#526071]"
                            >
                                Set up your profile to start reviewing, practicing, and tracking your progress.
                            </Text>
                        </MotionEntrance>

                        <MotionEntrance
                            delay={130}
                            duration={420}
                            offsetY={16}
                            scaleFrom={0.97}
                            className="mt-6 rounded-[28px] border border-[#E2E8F0]/90 bg-white p-5"
                            style={[{ borderCurve: "continuous" }, APPLE_CARD_STYLE]}
                        >
                            <FormField
                                ref={fullNameInput}
                                label="Full Name"
                                labelId="full-name-label"
                                icon={IconUser}
                                error={errors.fullName}
                                onFocus={handleInputFocus}
                                onBlur={() => {
                                    setInputFocused(false);
                                    setFullName((prev) => prev.trim());
                                }}
                                autoCapitalize="words"
                                autoComplete="name"
                                textContentType="name"
                                autoCorrect={false}
                                returnKeyType="next"
                                submitBehavior="submit"
                                onSubmitEditing={() => emailInput.current?.focus()}
                                placeholder="Enter your full name"
                                value={fullName}
                                onChangeText={(value) => {
                                    setFullName(value);
                                    setMessage("");
                                }}
                            />

                            <FormField
                                ref={emailInput}
                                containerClassName="mt-4"
                                label="Email Address"
                                labelId="email-label"
                                icon={IconMail}
                                error={errors.email}
                                onFocus={handleInputFocus}
                                onBlur={() => {
                                    setInputFocused(false);
                                    setEmail((prev) => prev.trim().toLowerCase());
                                }}
                                autoCapitalize="none"
                                autoComplete="email"
                                textContentType="emailAddress"
                                autoCorrect={false}
                                keyboardType="email-address"
                                returnKeyType="next"
                                submitBehavior="submit"
                                onSubmitEditing={() => passwordInput.current?.focus()}
                                placeholder="you@example.com"
                                value={email}
                                onChangeText={(value) => {
                                    setEmail(value);
                                    setMessage("");
                                }}
                            />

                            <View
                                ref={passwordSection}
                                collapsable={false}
                                onLayout={scrollToFocusedInput}
                            >
                                <FormField
                                    ref={passwordInput}
                                    containerClassName="mt-4"
                                    label="Password"
                                    labelId="password-label"
                                    icon={IconLock}
                                    error={errors.password}
                                    isPassword
                                    showPassword={showPassword}
                                    onTogglePassword={() => setShowPassword(!showPassword)}
                                    onFocus={handleInputFocus}
                                    onBlur={() => setInputFocused(false)}
                                    autoCapitalize="none"
                                    autoComplete="new-password"
                                    textContentType="newPassword"
                                    autoCorrect={false}
                                    returnKeyType="done"
                                    onSubmitEditing={handleSubmit}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChangeText={(value) => {
                                        setPassword(value);
                                        setMessage("");
                                    }}
                                />
                                <PasswordStrength password={password} />
                            </View>

                            <View className="mt-2">
                                <AuthMessage message={message} isError={messageIsError} />
                                <AuthButton
                                    submitLabel={loading ? "Creating account..." : "Create Account"}
                                    onSubmit={handleSubmit}
                                    disabled={loading || !fullName.trim() || !email.trim() || !password}
                                    loading={loading}
                                />
                            </View>
                        </MotionEntrance>

                        <MotionEntrance delay={260} duration={320} offsetY={8}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Already have an account? Sign in"
                                onPress={() => router.navigate("/(auth)/login")}
                                className="mt-5 min-h-12 items-center justify-center rounded-lg px-2 active:opacity-70"
                            >
                                <Text className="font-geist text-center text-sm text-[#64748B]">
                                    Already have an account?{" "}
                                    <Text className="font-geist-semibold text-[#0099D6]">
                                        Sign in
                                    </Text>
                                </Text>
                            </Pressable>
                        </MotionEntrance>
                    </View>
                </ScrollView>
            </View>
        </SafeAreaView>
    );
}
