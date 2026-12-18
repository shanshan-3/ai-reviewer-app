import { Text, View } from "react-native";

/** @param {{ message: string, isError?: boolean }} props */
export default function AuthMessage({ message, isError = false }) {
  if (!message) return null;

  return (
    <View
      className={`mt-3 rounded-[16px] border px-3.5 py-2.5 ${
        isError
          ? "border-[#F43F5E]/30 bg-[#FFE4E6]/70"
          : "border-[#10B981]/30 bg-[#DCFCE7]/80"
      }`}
      style={{ borderCurve: "continuous" }}
    >
      <Text
        accessibilityLiveRegion="polite"
        className={`font-geist-medium text-center text-xs leading-5 ${
          isError ? "text-[#BE123C]" : "text-[#065F46]"
        }`}
      >
        {message}
      </Text>
    </View>
  );
}
