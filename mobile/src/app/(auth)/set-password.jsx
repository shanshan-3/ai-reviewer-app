import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import IconArrowLeft from "@tabler/icons-react-native/IconArrowLeft";
import IconLock from "@tabler/icons-react-native/IconLock";
import { router } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import AuthButton from "@/components/AuthButton";
import AuthMessage from "@/components/AuthMessage";
import FormField from "@/components/FormField";
import PasswordStrength from "@/components/PasswordStrength";
import { validateSetPassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { clearRecoverySession, isRecoverySession } from "@/lib/recovery-session";
import { APPLE_CARD_STYLE, GlassBackdrop } from "@/components/glass-surface";
import { MotionEntrance } from "@/components/motion-primitives";

export default function SetPasswordPage() {
    const scrollView = useRef(/** @type {ScrollView | null} */(null));
    const passwordInput = useRef(/** @type {TextInput | null} */(null));
    const confirmPasswordInput = useRef(/** @type {TextInput | null} */(null));
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [ready, setReady] = useState(false);
    const [saved, setSaved] = useState(false);
    const [returnToLogin, setReturnToLogin] = useState(false);
    const pending = useRef(false);
    usePreventRemove(loading, () => {});
    const errors = submitted ? validateSetPassword(password, confirmPassword) : {};

    useEffect(() => {
        let active = true;
        supabase.auth.getSession().then(({ data, error }) => {
            if (!active) return;
            if (error || !isRecoverySession(data.session)) {
                router.replace("/(auth)/verify-email");
                return;
            }
            setReady(true);
        }).catch(() => {
            if (active) setMessage("Could not check your recovery session. Go back and try again.");
        });
        return () => {
            active = false;
            if (clearRecoverySession()) {
                supabase.auth.signOut({ scope: "local" }).then(({ error }) => {
                    if (error) console.warn("Could not clear the recovery session.");
                }).catch(() => console.warn("Could not clear the recovery session."));
            }
        };
    }, []);

    useEffect(() => {
        if (returnToLogin && !loading) router.replace("/(auth)/login");
    }, [returnToLogin, loading]);

    const scrollToFocusedInput = useCallback(() => {
        const input = TextInput.State.currentlyFocusedInput();
        if (
            input && Keyboard.isVisible() &&
            [passwordInput.current, confirmPasswordInput.current].some(field => field === input)
        ) {
            scrollView.current?.scrollResponderScrollNativeHandleToKeyboard(input, 24, true);
        }
    }, []);

    useEffect(() => {
        const shown = Keyboard.addListener("keyboardDidShow", scrollToFocusedInput);
        return () => shown.remove();
    }, [scrollToFocusedInput]);

    async function handleSubmit() {
        if (pending.current || !ready) return;
        setSubmitted(true);
        setMessage("");
        if (!saved && Object.keys(validateSetPassword(password, confirmPassword)).length) return;
        Keyboard.dismiss();
        pending.current = true;
        setLoading(true);
        let passwordSaved = saved;
        try {
            if (!passwordSaved) {
                const { data, error: sessionError } = await supabase.auth.getSession();
                if (sessionError) throw sessionError;
                if (!isRecoverySession(data.session)) {
                    clearRecoverySession();
                    setMessage("Your recovery session ended. Request a new code.");
                    setReady(false);
                    return;
                }
                const { error } = await supabase.auth.updateUser({ password });
                if (error) throw error;
                passwordSaved = true;
                setSaved(true);
                setPassword("");
                setConfirmPassword("");
                setSubmitted(false);
            }
            const { error } = await supabase.auth.signOut({ scope: "local" });
            if (error) throw error;
            clearRecoverySession();
            setReturnToLogin(true);
        } catch (error) {
            setMessage(passwordSaved
                ? "Password updated. Could not sign out. Tap Return to sign in to retry."
                : error instanceof Error ? error.message : "Could not save your password. Check your connection and try again.");
        } finally {
            pending.current = false;
            setLoading(false);
        }
    }

    function handleBack() {
        if (!pending.current) router.replace("/(auth)/verify-email");
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]">
            <GlassBackdrop />
            <KeyboardAvoidingView behavior="padding" style={{ flex: 1, zIndex: 1 }}>
                <ScrollView
                    ref={scrollView}
                    className="flex-1"
                    contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 18 }}
                    keyboardShouldPersistTaps="handled"
                    onLayout={scrollToFocusedInput}
                    onContentSizeChange={scrollToFocusedInput}
                >
                    <View className="w-full max-w-sm self-center">
                        <View className="flex-row items-center justify-between">
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Go back"
                                onPress={handleBack}
                                style={APPLE_CARD_STYLE}
                                className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-70"
                            >
                                <IconArrowLeft
                                    size={18}
                                    color="#001428"
                                    accessible={false}
                                    accessibilityElementsHidden
                                    importantForAccessibility="no-hide-descendants"
                                />
                            </Pressable>
                            <Text className="font-geist-semibold text-[18px] tracking-tight text-[#001428]">
                                Set New Password
                            </Text>
                            <View className="h-10 w-10" />
                        </View>

                        <MotionEntrance delay={40} duration={340} offsetY={10}>
                            <Text
                                accessibilityRole="header"
                                className="font-geist-bold mt-6 text-[22px] leading-7 tracking-tight text-[#001428]"
                            >
                                Create a new password
                            </Text>
                            <Text className="font-geist mt-1.5 text-sm leading-5 text-[#526071]">
                                Choose a strong password. You will sign back in once updated.
                            </Text>
                        </MotionEntrance>

                        <MotionEntrance
                            delay={130}
                            duration={420}
                            offsetY={16}
                            scaleFrom={0.97}
                            className="mt-7 rounded-[28px] border border-[#E2E8F0]/90 bg-white p-5"
                            style={[{ borderCurve: "continuous" }, APPLE_CARD_STYLE]}
                        >
                            <FormField
                                ref={passwordInput}
                                label="New Password"
                                labelId="new-password-label"
                                icon={IconLock}
                                error={errors.password}
                                isPassword
                                showPassword={showPassword}
                                onTogglePassword={() => setShowPassword(!showPassword)}
                                onFocus={scrollToFocusedInput}
                                autoCapitalize="none"
                                autoComplete="new-password"
                                textContentType="newPassword"
                                autoCorrect={false}
                                returnKeyType="next"
                                submitBehavior="submit"
                                onSubmitEditing={() => confirmPasswordInput.current?.focus()}
                                placeholder="Enter your new password"
                                value={password}
                                editable={!loading && !saved}
                                onChangeText={(value) => {
                                    setPassword(value);
                                    setMessage("");
                                }}
                            />
                            <PasswordStrength password={password} />

                            <FormField
                                ref={confirmPasswordInput}
                                containerClassName="mt-4"
                                label="Confirm Password"
                                labelId="confirm-password-label"
                                icon={IconLock}
                                error={errors.confirmPassword}
                                isPassword
                                showPassword={showConfirmPassword}
                                onTogglePassword={() => setShowConfirmPassword(!showConfirmPassword)}
                                onFocus={scrollToFocusedInput}
                                autoCapitalize="none"
                                autoComplete="new-password"
                                textContentType="newPassword"
                                autoCorrect={false}
                                returnKeyType="done"
                                submitBehavior="submit"
                                onSubmitEditing={handleSubmit}
                                placeholder="Re-enter your new password"
                                value={confirmPassword}
                                editable={!loading && !saved}
                                onChangeText={(value) => {
                                    setConfirmPassword(value);
                                    setMessage("");
                                }}
                            />

                            <View className="mt-2">
                                <AuthMessage message={message} isError />
                                <AuthButton
                                    submitLabel={loading ? "Please wait..." : saved ? "Return to sign in" : "Update Password"}
                                    onSubmit={handleSubmit}
                                    disabled={loading || !ready || (!saved && (!password || !confirmPassword))}
                                    loading={loading}
                                />
                            </View>
                        </MotionEntrance>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
