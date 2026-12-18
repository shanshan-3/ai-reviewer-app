import { Text, View } from "react-native";
import { MotionProgressBar } from "@/components/motion-primitives";

const LEVELS = [
  { label: "Too short", color: "#F43F5E", bars: 1 },
  { label: "Weak", color: "#F43F5E", bars: 1 },
  { label: "Fair", color: "#F59E0B", bars: 2 },
  { label: "Good", color: "#10B981", bars: 3 },
  { label: "Strong", color: "#10B981", bars: 4 },
];

function getStrength(password) {
  if (!password) return 0;
  if (password.length < 6) return 0;
  let score = 1;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4);
}

/** @param {{ password: string }} props */
export default function PasswordStrength({ password }) {
  if (!password) return null;

  const strength = getStrength(password);
  const level = LEVELS[strength];

  return (
    <View className="mt-2.5 gap-1.5">
      <View className="flex-row gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <View key={i} className="flex-1">
            <MotionProgressBar
              percent={i < level.bars ? 100 : 0}
              delay={i * 70}
              duration={260}
              trackClassName="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
              fillClassName="h-full rounded-full"
              fillColor={level.color}
            />
          </View>
        ))}
      </View>
      <Text
        accessibilityLiveRegion="polite"
        className="font-geist-medium text-xs"
        style={{ color: level.color }}
      >
        {level.label}
      </Text>
    </View>
  );
}
