import { Image, Text, View } from "react-native";

const LOGO_SYMBOL = require("../../assets/logo/logo-symbol-transparent.png");

/**
 * Official RebyuIT horizontal brand lockup matching Figma Brand/Logo (5:5).
 */
export default function BrandLogo() {
  return (
    <View className="flex-row items-center gap-2" accessible accessibilityLabel="RebyuIT">
      <Image
        source={LOGO_SYMBOL}
        style={{ width: 42, height: 26 }}
        resizeMode="contain"
        accessible={false}
      />
      <View className="flex-row items-baseline">
        <Text className="font-geist-bold text-[22px] tracking-tight text-[#03162A]">
          Rebyu
        </Text>
        <Text className="font-geist-bold text-[22px] tracking-tight text-[#0099D6]">
          IT
        </Text>
      </View>
    </View>
  );
}
