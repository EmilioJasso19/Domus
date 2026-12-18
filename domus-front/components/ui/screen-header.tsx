import { ArrowLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Pressable } from "@/components/ui/pressable";
import { brutalBox, INK, pressedShift } from "@/constants/colors";

type ScreenHeaderProps = {
	title?: string;
	onBack: () => void;
	right?: ReactNode;
	backLabel?: string;
};

// Encabezado de pantallas apiladas: botón "volver" redondo (44pt), título
// centrado y una acción opcional a la derecha. El hueco derecho se reserva
// siempre para que el título quede realmente centrado.
export function ScreenHeader({
	title,
	onBack,
	right,
	backLabel = "Volver",
}: ScreenHeaderProps) {
	return (
		<View className="flex-row items-center px-5 pb-3 pt-3">
			<HeaderIconButton onPress={onBack} accessibilityLabel={backLabel}>
				<ArrowLeft size={22} color={INK} strokeWidth={2.25} />
			</HeaderIconButton>

			<Text
				className="flex-1 px-2 text-center text-lg font-nunito-black text-ink"
				numberOfLines={1}
				accessibilityRole="header"
			>
				{title ?? ""}
			</Text>

			<View className="h-11 w-11 items-center justify-center">{right}</View>
		</View>
	);
}

export function HeaderIconButton({
	onPress,
	accessibilityLabel,
	disabled,
	children,
}: {
	onPress: () => void;
	accessibilityLabel: string;
	disabled?: boolean;
	children: ReactNode;
}) {
	return (
		<Pressable
			onPress={onPress}
			disabled={disabled}
			hitSlop={6}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled: Boolean(disabled) }}
			className="h-11 w-11 items-center justify-center rounded-2xl"
			style={({ pressed }) => [
				brutalBox({ offset: disabled ? 0 : 3 }),
				pressedShift(pressed && !disabled, 3),
				{ opacity: disabled ? 0.5 : 1 },
			]}
		>
			{children}
		</Pressable>
	);
}
