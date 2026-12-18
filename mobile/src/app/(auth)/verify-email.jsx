import { useEffect, useRef, useState } from "react";
import {
    Keyboard,
    Pressable,
    ScrollView,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import IconArrowLeft from "@tabler/icons-react-native/IconArrowLeft";
import IconMail from "@tabler/icons-react-native/IconMail";
import { router } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { validateEmail } from "@/lib/auth";
import FormField from "@/components/FormField";
import AuthButton from "@/components/AuthButton";
import AuthMessage from "@/components/AuthMessage";
import { APPLE_CARD_STYLE, CYAN_GLOW_STYLE, GlassBackdrop } from "@/components/glass-surface";
import { MotionEntrance, MotionFloat } from "@/components/motion-primitives";
import { supabase } from "@/lib/supabase";

export default function VerifyEmailPage() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const sending = useRef(false);
    usePreventRemove(loading, () => {});
    const [emailFocused, setEmailFocused] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
    const { fontScale } = useWindowDimensions();
    const errors = submitted ? validateEmail(email) : {};

    useEffect(() => {
        const shown = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
        const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
        return () => {
            shown.remove();
            hidden.remove();
        };
    }, []);

    async function handleSubmit() {
        if (sending.current) return;

        setSubmitted(true);
        setMessage("");
        if (Object.keys(validateEmail(email)).length) return;

        Keyboard.dismiss();
        sending.current = true;
        setLoading(true);
        const recoveryEmail = email.trim();

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail);
            if (error) {
                setMessage(error.message);
                return;
            }

            router.push({
                pathname: "/(auth)/otp",
                params: { email: recoveryEmail },
            });
        } catch {
            setMessage("Could not send the code. Check your connection and try again.");
        } finally {
            sending.current = false;
            setLoading(false);
        }
    }

    return (
        <SafeAreaView className="flex-1 bg-[#F6F8FC]">
            <GlassBackdrop />
            <View style={{ flex: 1, zIndex: 1 }}>
                <ScrollView
                    className="flex-1"
                    scrollEnabled={!(emailFocused && keyboardVisible)}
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
                                className="h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white active:opacity-70"
                                style={APPLE_CARD_STYLE}
                                accessibilityRole="button"
                                accessibilityLabel="Go back"
                                onPress={() => { if (!sending.current) router.back(); }}
                            >
                                <IconArrowLeft
                                    style={{ minHeight: 18 * fontScale, minWidth: 18 * fontScale }}
                                    size={18}
                                    color="#001428"
                                />
                            </Pressable>
                            <Text className="font-geist-semibold text-[18px] tracking-tight text-[#001428]">
                                Recover Account
                            </Text>
                            <View className="h-10 w-10" />
                        </View>

                        <MotionEntrance delay={40} duration={400} offsetY={10} scaleFrom={0.86} className="mt-8 self-center">
                            <MotionFloat amplitude={4} duration={1450} delay={500}>
                                <View
                                    className="h-[84px] w-[84px] items-center justify-center rounded-full bg-[#D4F2FE]"
                                    style={CYAN_GLOW_STYLE}
                                >
                                    <IconMail size={34} color="#0099D6" strokeWidth={1.9} accessible={false} />
                                </View>
                            </MotionFloat>
                        </MotionEntrance>

                        <MotionEntrance delay={130} duration={340} offsetY={10}>
                            <Text
                                accessibilityRole="header"
                                className="font-geist-bold mt-6 text-center text-[22px] leading-7 tracking-tight text-[#001428]"
                            >
                                Forgot your password?
                            </Text>
                            <Text className="font-geist mt-2 px-3 text-center text-sm leading-5 text-[#526071]">
                                Enter your registered email and we will send a 6-digit recovery code.
                            </Text>
                        </MotionEntrance>

                        <MotionEntrance
                            delay={210}
                            duration={400}
                            offsetY={16}
                            scaleFrom={0.97}
                            className="mt-7 rounded-[28px] border border-[#E2E8F0]/90 bg-white p-5"
                            style={[{ borderCurve: "continuous" }, APPLE_CARD_STYLE]}
                        >
                            <FormField
                                label="Email Address"
                                labelId="email-label"
                                icon={IconMail}
                                onFocus={() => setEmailFocused(true)}
                                onBlur={() => {
                                    setEmailFocused(false);
                                    setEmail((prev) => prev.trim().toLowerCase());
                                }}
                                error={errors.email}
                                autoCapitalize="none"
                                autoComplete="email"
                                textContentType="emailAddress"
                                autoCorrect={false}
                                keyboardType="email-address"
                                returnKeyType="done"
                                onSubmitEditing={handleSubmit}
                                placeholder="you@example.com"
                                value={email}
                                onChangeText={(value) => {
                                    setEmail(value);
                                    setMessage("");
                                }}
                            />
                            <View className="mt-2">
                                <AuthMessage message={message} isError />
                                <AuthButton
                                    submitLabel={loading ? "Sending..." : "Send 6-Digit Code"}
                                    onSubmit={handleSubmit}
                                    disabled={loading || !email.trim()}
                                    loading={loading}
                                />
                            </View>
                        </MotionEntrance>
                    </View>
                </ScrollView>
            </View>
        </SafeAreaView>
    );
}
