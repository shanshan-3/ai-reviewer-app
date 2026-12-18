import { forwardRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import IconEye from "@tabler/icons-react-native/IconEye";
import IconEyeOff from "@tabler/icons-react-native/IconEyeOff";

/**
 * A labeled text input with an optional leading icon, password toggle,
 * cyan focus state, and inline error message matching Figma Input/Field.
 *
 * @param {{
 *   label: string,
 *   labelId: string,
 *   icon?: import('react').ElementType,
 *   error?: string,
 *   invalid?: boolean,
 *   isPassword?: boolean,
 *   showPassword?: boolean,
 *   onTogglePassword?: () => void,
 *   containerClassName?: string,
 *   onFocus?: (e: any) => void,
 *   onBlur?: (e: any) => void,
 * } & import('react').TextInputProps} props
 */
const FormField = forwardRef(function FormField(
  {
    label,
    labelId,
    icon: Icon,
    error,
    invalid = false,
    isPassword,
    showPassword,
    onTogglePassword,
    containerClassName = "",
    onFocus,
    onBlur,
    ...inputProps
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const PasswordVisibilityIcon = showPassword ? IconEyeOff : IconEye;
  const hasError = Boolean(error) || invalid;
  const errorId = `${labelId}-error`;
  const iconColor = hasError ? "#F43F5E" : focused ? "#0BB5F4" : "#94A3B8";

  return (
    <View className={`gap-1.5 ${containerClassName}`}>
      <Text
        nativeID={labelId}
        className="font-geist-semibold text-xs tracking-wide text-[#001428]"
      >
        {label}
      </Text>
      <View className="relative">
        <TextInput
          ref={ref}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          accessibilityLabel={error ? `${label}. ${error}` : label}
          accessibilityLabelledBy={labelId}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          accessibilityState={{ invalid: hasError }}
          placeholderTextColor="#94A3B8"
          selectionColor="rgba(11, 181, 244, 0.25)"
          cursorColor="#0BB5F4"
          selectionHandleColor="#0BB5F4"
          style={{
            borderCurve: "continuous",
            borderWidth: focused || hasError ? 1.5 : 1,
            borderColor: hasError
              ? "#F43F5E"
              : focused
              ? "#0BB5F4"
              : "#E2E8F0",
          }}
          className={`font-geist min-h-[52px] rounded-[16px] bg-white py-3 text-[15px] text-[#001428] ${
            hasError ? "bg-rose-50/40" : ""
          } ${Icon ? "pl-11" : "pl-4"} ${isPassword ? "pr-14" : "pr-4"}`}
          secureTextEntry={isPassword && !showPassword}
          {...inputProps}
        />
        {Icon && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute bottom-0 left-3.5 top-0 justify-center"
          >
            <Icon size={18} color={iconColor} strokeWidth={1.9} />
          </View>
        )}
        {isPassword && onTogglePassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
            onPress={onTogglePassword}
            hitSlop={8}
            className="absolute bottom-0 right-1 top-0 min-h-12 min-w-12 items-center justify-center rounded-full active:bg-[#F1F5F9]"
          >
            <PasswordVisibilityIcon
              size={18}
              color={focused ? "#001428" : "#64748B"}
              strokeWidth={1.9}
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text
          nativeID={errorId}
          accessibilityLiveRegion="polite"
          className="font-geist text-xs text-[#F43F5E]"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
});

export default FormField;
