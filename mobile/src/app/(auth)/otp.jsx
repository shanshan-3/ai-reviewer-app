import { useEffect, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import IconArrowLeft from "@tabler/icons-react-native/IconArrowLeft";
import IconShieldCheck from "@tabler/icons-react-native/IconShieldCheck";
import { router, useLocalSearchParams } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import AuthButton from "@/components/AuthButton";
import AuthMessage from "@/components/AuthMessage";
import { validateEmail, validateOtp } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { markRecoverySession } from "@/lib/recovery-session";
import { APPLE_CARD_STYLE, CYAN_GLOW_STYLE, GlassBackdrop } from "@/components/glass-surface";
import { MotionEntrance, MotionFloat } from "@/components/motion-primitives";

export default function OTPPage() {
    const params = useLocalSearchParams();
    const email = typeof params.email === "string" ? params.email.trim() : "";
    const validEmail = !Object.keys(validateEmail(email)).length;
    const pending = useRef(false);
    const [loading, setLoading] = useState(false);
    const [messageIsError, setMessageIsError] = useState(false);
    usePreventRemove(loading, () => {});
    const inputs = useRef(/** @type {(TextInput | null)[]} */([]));
    const [digits, setDigits] = useState(["", "", "", "", "", ""]);
    const [submitted, setSubmitted] = useState(false);
    const [message, setMessage] = useState("");
    const resendAvailableAt = useRef(0);
    const [resendSeconds, setResendSeconds] = useState(60);
    const cooldownActive = resendSeconds > 0;
    const resendDisabled = cooldownActive || loading || !validEmail;
    const code = digits.join("");
    const errors = submitted ? validateOtp(code) : {};

    useEffect(() => {
        if (!validEmail) router.replace("/(auth)/verify-email");
    }, [validEmail]);

    useEffect(() => {
        if (!cooldownActive) return;
        if (!resendAvailableAt.current) resendAvailableAt.current = Date.now() + 60000;
        const interval = setInterval(() => {
            setResendSeconds(Math.max(0, Math.ceil((resendAvailableAt.current - Date.now()) / 1000)));
        }, 1000);
        return () => clearInterval(interval);
    }, [cooldownActive]);

    async function handleResend() {
        if (pending.current || !validEmail || Date.now() < resendAvailableAt.current) return;
        pending.current = true;
        setLoading(true);
        setMessage("");
        setMessageIsError(false);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email);
            if (error) {
                setMessageIsError(true);
                setMessage(error.message);
                return;
            }
            resendAvailableAt.current = Date.now() + 60000;
            setResendSeconds(60);
            setDigits(["", "", "", "", "", ""]);
            setSubmitted(false);
            setMessage("A new code was requested. Check your email.");
        } catch {
            setMessageIsError(true);
            setMessage("Could not resend the code. Check your connection and try again.");
        } finally {
            pending.current = false;
            setLoading(false);
        }
    }

    function handleChange(value, index) {
        const numbers = value.replace(/\D/g, "").slice(0, 6 - index);
        if (value && !numbers) return;

        setDigits((current) => {
            const next = [...current];
            if (!numbers) {
                next[index] = "";
            } else {
                [...numbers].forEach((digit, offset) => {
                    next[index + offset] = digit;
                });
            }
            return next;
        });
        setMessage("");
        if (numbers) inputs.current[Math.min(index + numbers.length, 5)]?.focus();
    }

    function handleBackspace(key, index) {
        if (key !== "Backspace" || digits[index] || index === 0) return;
        setDigits((current) => current.map((digit, offset) => offset === index - 1 ? "" : digit));
        setMessage("");
        inputs.current[index - 1]?.focus();
    }

    async function handleSubmit() {
        if (pending.current || !validEmail) return;
        setSubmitted(true);
        setMessage("");
        if (Object.keys(validateOtp(code)).length) {
            setMessage("");
            return;
        }
        Keyboard.dismiss();
        pending.current = true;
        setLoading(true);
        setMessageIsError(true);
        try {
            const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
            if (error) {
                setMessage(error.message);
                return;
            }
            if (!data.session?.user?.id) {
                setMessage("Could not verify recovery. Request a new code.");
                return;
            }
            markRecoverySession(data.session);
            router.push("/(auth)/set-password");
        } catch {
            setMessage("Could not verify the code. Check your connection and try again.");
        } finally {
            pending.current = false;
            setLoading(false);
        }
    }

    function handleBack() {
        if (pending.current) return;
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/(auth)/verify-email");
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]">
            <GlassBackdrop />
            <KeyboardAvoidingView behavior="padding" style={{ flex: 1, zIndex: 1 }}>
                <ScrollView
                    className="flex-1"
                    contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 18 }}
                    keyboardShouldPersistTaps="handled"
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
                                Verify Code
                            </Text>
                            <View className="h-10 w-10" />
                        </View>

                        <MotionEntrance delay={40} duration={400} offsetY={10} scaleFrom={0.86} className="mt-8 self-center">
                            <MotionFloat amplitude={4} duration={1450} delay={500}>
                                <View
                                    className="h-[84px] w-[84px] items-center justify-center rounded-full bg-[#D4F2FE]"
                                    style={CYAN_GLOW_STYLE}
                                >
                                    <IconShieldCheck size={34} color="#0099D6" strokeWidth={1.9} accessible={false} />
                                </View>
                            </MotionFloat>
                        </MotionEntrance>

                        <MotionEntrance delay={120} duration={340} offsetY={10}>
                            <Text
                                accessibilityRole="header"
                                className="font-geist-bold mt-6 text-center text-[22px] leading-7 tracking-tight text-[#001428]"
                            >
                                Enter 6-digit code
                            </Text>
                            <Text className="font-geist mt-1.5 px-3 text-center text-sm leading-5 text-[#526071]">
                                Code sent to{" "}
                                <Text className="font-geist-semibold text-[#001428]">{email || "your email"}</Text>
                            </Text>
                        </MotionEntrance>

                        <View className="mt-7 flex-row justify-center gap-2.5">
                            {digits.map((digit, index) => (
                                <MotionEntrance
                                    key={index}
                                    delay={180 + index * 45}
                                    duration={300}
                                    offsetY={8}
                                    scaleFrom={0.9}
                                    className="min-w-0 flex-1"
                                >
                                    <TextInput
                                        ref={(input) => { inputs.current[index] = input; }}
                                        accessibilityLabel={`Verification code, digit ${index + 1} of 6`}
                                        autoCapitalize="none"
                                        autoComplete={index === 0 ? "one-time-code" : "off"}
                                        textContentType={index === 0 ? "oneTimeCode" : "none"}
                                        autoCorrect={false}
                                        inputMode="numeric"
                                        keyboardType="number-pad"
                                        returnKeyType={index === 5 ? "done" : "next"}
                                        submitBehavior="submit"
                                        selectTextOnFocus
                                        selectionColor="rgba(11, 181, 244, 0.25)"
                                        cursorColor="#0BB5F4"
                                        selectionHandleColor="#0BB5F4"
                                        style={[{ borderCurve: "continuous" }, APPLE_CARD_STYLE]}
                                        className={`font-geist-bold h-[58px] w-full rounded-[16px] px-0 text-center text-[22px] text-[#001428] ${
                                            errors.code
                                                ? "border-2 border-[#F43F5E] bg-white"
                                                : digit
                                                ? "border-2 border-[#0BB5F4] bg-[#D4F2FE]"
                                                : "border border-[#E2E8F0] bg-white"
                                        }`}
                                        value={digit}
                                        editable={!loading}
                                        onChangeText={(value) => handleChange(value, index)}
                                        onKeyPress={({ nativeEvent }) => handleBackspace(nativeEvent.key, index)}
                                        onSubmitEditing={() => {
                                            if (index === 5) handleSubmit();
                                            else inputs.current[index + 1]?.focus();
                                        }}
                                    />
                                </MotionEntrance>
                            ))}
                        </View>
                        {errors.code ? (
                            <Text accessibilityLiveRegion="polite" className="mt-2.5 text-center font-geist text-xs text-[#F43F5E]">
                                {errors.code}
                            </Text>
                        ) : null}

                        <MotionEntrance delay={360} duration={300} offsetY={6} className="mt-5 self-center">
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={resendDisabled ? `Resend code in ${resendSeconds} seconds` : "Resend code"}
                                accessibilityState={{ disabled: resendDisabled }}
                                disabled={resendDisabled}
                                onPress={handleResend}
                                className="rounded-full bg-[#EEF2F7] px-4 py-2 active:opacity-75"
                            >
                                <Text className={`font-geist-medium text-xs ${resendDisabled ? "text-[#526071]" : "text-[#0284C7]"}`}>
                                    {resendDisabled ? `Resend code in ${resendSeconds}s` : "Resend code now"}
                                </Text>
                            </Pressable>
                        </MotionEntrance>

                        <MotionEntrance delay={410} duration={340} offsetY={10} className="mt-6">
                            <AuthMessage message={message} isError={messageIsError} />
                            <AuthButton
                                submitLabel={loading ? "Please wait..." : "Verify & Continue"}
                                onSubmit={handleSubmit}
                                disabled={loading || !validEmail}
                            />
                        </MotionEntrance>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
