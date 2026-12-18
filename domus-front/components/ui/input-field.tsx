import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';

import { BLUE, ERROR, hardShadow, INK, OUTLINE, PLACEHOLDER, SURFACE } from '@/constants/colors';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface InputFieldProps extends TextInputProps {
  label: string;
  labelSuffix?: string;
  icon?: IoniconsName;
  error?: string;
  rightIcon?: IoniconsName;
  onRightIconPress?: () => void;
}

export default function InputField({
  label,
  labelSuffix,
  icon,
  error,
  rightIcon,
  onRightIconPress,
  ...textInputProps
}: InputFieldProps) {
  const [isFocused, setFocused] = useState(false);

  // Contorno de tinta siempre; el foco suma una sombra dura azul y el error
  // cambia el contorno a rojo (además del mensaje de texto).
  const borderColor = error ? ERROR : OUTLINE;
  const backgroundColor = error ? '#FFF7F7' : SURFACE;
  const iconColor = error ? '#B91C1C' : isFocused ? BLUE : INK;
  const focusShadow = isFocused ? hardShadow(3, error ? ERROR : BLUE) : hardShadow(0);

  return (
    <View className="mb-4">
      <View className="mb-2 flex-row items-baseline">
        <Text className="text-[15px] font-nunito-extrabold text-ink">{label}</Text>
        {labelSuffix && (
          <Text className="ml-1.5 text-sm font-nunito-medium text-ink-muted">{labelSuffix}</Text>
        )}
      </View>

      <View
        className="h-14 flex-row items-center rounded-2xl px-4"
        style={[{ borderWidth: 2, borderColor, backgroundColor }, focusShadow]}
      >
        {icon && (
          <Ionicons name={icon} size={19} color={iconColor} style={{ marginRight: 10 }} />
        )}

        <TextInput
          className="h-full flex-1 font-nunito-semibold text-base text-ink"
          placeholderTextColor={PLACEHOLDER}
          accessibilityLabel={label}
          accessibilityHint={error}
          {...textInputProps}
          onFocus={(e) => {
            setFocused(true);
            textInputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            textInputProps.onBlur?.(e);
          }}
        />

        {rightIcon && (
          <TouchableOpacity
            onPress={onRightIconPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={
              rightIcon.startsWith('eye-off') ? 'Ocultar contraseña' : 'Mostrar contraseña'
            }
            className="h-11 w-11 items-center justify-center -mr-2"
          >
            <Ionicons name={rightIcon} size={21} color={INK} />
          </TouchableOpacity>
        )}
      </View>

      {error && (
        <Text
          className="ml-1 mt-1.5 text-sm font-nunito-semibold"
          style={{ color: '#B91C1C' }}
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      )}
    </View>
  );
}
