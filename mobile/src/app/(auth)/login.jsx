import { useEffect, useRef, useState } from "react";
import {
    Keyboard,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import IconCheck from "@tabler/icons-react-native/IconCheck";
import IconLock from "@tabler/icons-react-native/IconLock";
import IconMail from "@tabler/icons-react-native/IconMail";
import { validateLogin } from "@/lib/auth";
import { router } from "expo-router";
import BrandLogo from "@/components/BrandLogo";
import FormField from "@/components/FormField";
import AuthButton from "@/components/AuthButton";
import AuthMessage from "@/components/AuthMessage";
import { APPLE_CARD_STYLE, GlassBackdrop } from "@/components/glass-surface";
import { MotionEntrance } from "@/components/motion-primitives";
import { authStorage, supabase } from "@/lib/supabase";

export default function LoginPage() {
    const passwordInput = useRef(/** @type {import('react-native').TextInput | null} */(null));
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [message, setMessage] = useState("");
    const [messageIsError, setMessageIsError] = useState(false);
    const [invalidCredentials, setInvalidCredentials] = useState(false);
    const [inputFocused, setInputFocused] = useState(false);
    const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
    const errors = submitted ? validateLogin(email, password) : {};
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let mounted = true;

        Promise.all([supabase.auth.getSession(), authStorage.getRememberMe()])
            .then(([{ data, error }, remember]) => {
                if (!mounted) return;
                setRememberMe(remember);
                if (error) {
                    setMessageIsError(true);
                    setMessage(error.message);
                } else if (data.session) {
                    setMessageIsError(false);
                    setMessage('You are already signed in.');
                }
            })
            .catch(() => {
                if (mounted) {
                    setMessageIsError(true);
                    setMessage('Could not restore your session. Try signing in again.');
                }
            });

        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        const shown = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
        const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
        return () => {
            shown.remove();
            hidden.remove();
        };
    }, []);

    async function handleSubmit() {
        if (loading) return;

        setSubmitted(true);
        setMessage('');
        setMessageIsError(false);
        setInvalidCredentials(false);

        if (Object.keys(validateLogin(email, password)).length) return;

        Keyboard.dismiss();
        setLoading(true);

        try {
            await authStorage.setRememberMe(rememberMe);
            const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });

            if (error) {
                setMessageIsError(true);
                setInvalidCredentials(error.code === 'invalid_credentials');
                setMessage(error.message);
                return;
            }

            setMessage('Signed in successfully.');
        } catch {
            setMessageIsError(true);
            setMessage('Could not sign in. Check your connection and try again.');
        } finally {
            setLoading(false);
        }
    }
    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]">
            <GlassBackdrop />
            <View style={{ flex: 1, zIndex: 1 }}>
                <ScrollView
                    className="flex-1"
                    scrollEnabled={!(inputFocused && keyboardVisible)}
                    contentContainerStyle={{
                        flexGrow: 1,
                        padding: 24,
                        paddingTop: 24,
                    }}
                    keyboardShouldPersistTaps="handled"
                >
                    <View className="w-full max-w-sm self-center">
                        <MotionEntrance delay={20} duration={340} offsetY={10} className="mb-7 self-start">
                            <BrandLogo />
                        </MotionEntrance>
                        <MotionEntrance delay={80} duration={360} offsetY={12}>
                            <Text
                                accessibilityRole="header"
                                className="font-geist-bold text-[30px] leading-[36px] tracking-tight text-[#001428]"
                            >
                                Welcome back,{"\n"}
                                <Text className="text-[#526071]">ready to review?</Text>
                            </Text>
                            <Text
                                className="font-geist mt-2.5 text-sm leading-5 text-[#64748B]"
                            >
                                Sign in to continue reviewing your modules, quizzes, and flashcards.
                            </Text>
                        </MotionEntrance>

                        <MotionEntrance
                            delay={150}
                            duration={420}
                            offsetY={16}
                            scaleFrom={0.97}
                            className="mt-7 rounded-[28px] border border-[#E2E8F0]/90 bg-white p-5"
                            style={[{ borderCurve: "continuous" }, APPLE_CARD_STYLE]}
                        >
                            <FormField
                                label="Email Address"
                                labelId="email-label"
                                icon={IconMail}
                                error={errors.email}
                                invalid={invalidCredentials}
                                accessibilityHint={invalidCredentials ? "Check your email and password." : undefined}
                                onFocus={() => setInputFocused(true)}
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
                                    setInvalidCredentials(false);
                                }}
                            />

                            <FormField
                                ref={passwordInput}
                                containerClassName="mt-4"
                                label="Password"
                                labelId="password-label"
                                icon={IconLock}
                                error={errors.password}
                                invalid={invalidCredentials}
                                accessibilityHint={invalidCredentials ? "Check your email and password." : undefined}
                                onFocus={() => setInputFocused(true)}
                                onBlur={() => setInputFocused(false)}
                                isPassword
                                showPassword={showPassword}
                                onTogglePassword={() => setShowPassword(!showPassword)}
                                autoCapitalize="none"
                                autoComplete="current-password"
                                textContentType="password"
                                autoCorrect={false}
                                returnKeyType="done"
                                onSubmitEditing={handleSubmit}
                                placeholder="Enter your password"
                                value={password}
                                onChangeText={(value) => {
                                    setPassword(value);
                                    setMessage("");
                                    setInvalidCredentials(false);
                                }}
                            />

                            <View className="mt-3 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2">
                                <Pressable
                                    accessibilityRole="checkbox"
                                    accessibilityLabel="Remember me"
                                    accessibilityState={{ checked: rememberMe, disabled: loading }}
                                    disabled={loading}
                                    onPress={() => setRememberMe(!rememberMe)}
                                    className="min-h-11 max-w-full flex-row items-center gap-2 rounded-lg px-0.5 active:opacity-70"
                                >
                                    <View
                                        accessibilityElementsHidden
                                        importantForAccessibility="no-hide-descendants"
                                        className={`h-5 w-5 items-center justify-center rounded-md border ${rememberMe ? "border-[#001428] bg-[#001428]" : "border-[#94A3B8] bg-white"}`}
                                    >
                                        {rememberMe ? (
                                            <IconCheck size={13} color="#FFFFFF" strokeWidth={2.6} />
                                        ) : null}
                                    </View>
                                    <Text className="font-geist shrink text-[13px] text-[#001428]">
                                        Remember me
                                    </Text>
                                </Pressable>
                                <Pressable
                                    accessibilityRole="link"
                                    onPress={() => router.push("/(auth)/verify-email")}
                                    className="min-h-11 max-w-full justify-center rounded-lg px-0.5 active:opacity-70"
                                >
                                    <Text className="font-geist-semibold text-[13px] text-[#0099D6]">
                                        Forgot password?
                                    </Text>
                                </Pressable>
                            </View>

                            <View className="mt-2">
                                <AuthMessage message={message} isError={messageIsError} />
                                <AuthButton
                                    submitLabel={loading ? "Signing in..." : "Sign In"}
                                    onSubmit={handleSubmit}
                                    disabled={loading || !email.trim() || !password}
                                    loading={loading}
                                />
                            </View>
                        </MotionEntrance>

                        <MotionEntrance delay={260} duration={320} offsetY={8}>
                            <Pressable
                                accessibilityRole="link"
                                onPress={() => router.push("/(auth)/register")}
                                className="mt-5 min-h-12 items-center justify-center rounded-lg px-2 active:opacity-70"
                            >
                                <Text className="font-geist text-center text-sm text-[#64748B]">
                                    Don&apos;t have an account?{" "}
                                    <Text className="font-geist-semibold text-[#0099D6]">
                                        Create account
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
