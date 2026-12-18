import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { APPLE_HERO_STYLE, CYAN_GLOW_STYLE } from "@/components/glass-surface";

/**
 * @param {{
 *   submitLabel: string,
 *   onSubmit: () => void,
 *   children?: import('react').ReactNode,
 *   disabled?: boolean,
 *   loading?: boolean,
 *   variant?: 'primary' | 'cyan' | 'secondary',
 * }} props
 */
export default function AuthButton({
  submitLabel,
  onSubmit,
  children,
  disabled = false,
  loading = false,
  variant = "primary",
}) {
  const isBusy = disabled || loading;
  const isCyan = variant === "cyan";
  const isSecondary = variant === "secondary";

  return (
    <View className="w-full max-w-sm self-center pt-3">
      <Pressable
        accessibilityRole="button"
        onPress={onSubmit}
        disabled={isBusy}
        accessibilityState={{ disabled: isBusy, busy: loading }}
        style={isCyan ? CYAN_GLOW_STYLE : isSecondary ? undefined : APPLE_HERO_STYLE}
        className={`min-h-[52px] flex-row items-center justify-center gap-2 rounded-full px-5 py-3.5 active:opacity-90 ${
          isCyan
            ? "bg-[#0BB5F4]"
            : isSecondary
            ? "border border-[#E2E8F0] bg-white"
            : "bg-[#001428]"
        } ${isBusy ? "opacity-60" : ""}`}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={isSecondary ? "#001428" : "#FFFFFF"}
          />
        ) : null}
        <Text
          className={`font-geist-semibold text-[15px] tracking-tight ${
            isSecondary ? "text-[#001428]" : "text-white"
          }`}
        >
          {submitLabel}
        </Text>
      </Pressable>
      {children}
    </View>
  );
}
