import type { ReactNode } from "react";
import { ActivityIndicator, Text } from "react-native";

import { Pressable } from "@/components/ui/pressable";
import {
	BLUE,
	brutalBox,
	ERROR,
	FILLS,
	INK,
	INK_MUTED,
	pressedShift,
	SURFACE,
	TONES,
} from "@/constants/colors";

type Variant =
	| "primary"
	| "secondary"
	| "soft"
	| "accent"
	| "mint"
	| "ghost"
	| "danger";

type ButtonProps = {
	label: string;
	onPress: () => void;
	variant?: Variant;
	icon?: ReactNode;
	loading?: boolean;
	disabled?: boolean;
	size?: "lg" | "md";
	accessibilityLabel?: string;
	className?: string;
};

// `outlined`: contorno + sombra dura. Las variantes ghost/danger son acciones
// discretas (sin caja) para no competir con la acción principal.
const VARIANTS: Record<
	Variant,
	{ bg: string; text: string; spinner: string; outlined: boolean; pressedBg?: string }
> = {
	primary: { bg: BLUE, text: "#FFFFFF", spinner: "#FFFFFF", outlined: true },
	secondary: { bg: SURFACE, text: INK, spinner: BLUE, outlined: true },
	soft: { bg: FILLS.sky, text: INK, spinner: INK, outlined: true },
	accent: { bg: FILLS.sun, text: INK, spinner: INK, outlined: true },
	mint: { bg: FILLS.mint, text: INK, spinner: INK, outlined: true },
	ghost: { bg: "transparent", text: TONES.blue.ink, spinner: BLUE, outlined: false, pressedBg: TONES.blue.wash },
	danger: { bg: "transparent", text: ERROR, spinner: ERROR, outlined: false, pressedBg: "#FEF2F2" },
};

// Botón compartido (neobrutalismo suave): contorno de tinta, sombra sólida y
// al presionarlo "se hunde" en la sombra. Carga y deshabilitado accesibles.
export function Button({
	label,
	onPress,
	variant = "primary",
	icon,
	loading = false,
	disabled = false,
	size = "lg",
	accessibilityLabel,
	className,
}: ButtonProps) {
	const v = VARIANTS[variant];
	const inactive = disabled || loading;
	const isDisabledLook = disabled && !loading;
	const height = size === "lg" ? 56 : 48;
	const offset = size === "lg" ? 4 : 3;

	return (
		<Pressable
			onPress={onPress}
			disabled={inactive}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel ?? label}
			accessibilityState={{ disabled: inactive, busy: loading }}
			className={`flex-row items-center justify-center gap-2 rounded-2xl px-5 ${className ?? ""}`}
			style={({ pressed }) => [
				{ minHeight: height },
				v.outlined
					? isDisabledLook
						? brutalBox({ bg: "#ECEAE4", offset: 0, borderColor: "#B3B0A8" })
						: [
								brutalBox({ bg: v.bg, offset: loading ? 1 : offset }),
								pressedShift(pressed && !inactive, offset),
							]
					: {
							backgroundColor: pressed && !inactive ? v.pressedBg : v.bg,
							opacity: isDisabledLook ? 0.5 : 1,
						},
			]}
		>
			{loading ? (
				<ActivityIndicator color={v.spinner} />
			) : (
				<>
					{icon}
					<Text
						className={`font-nunito-extrabold ${size === "lg" ? "text-base" : "text-[15px]"}`}
						style={{ color: v.outlined && isDisabledLook ? INK_MUTED : v.text }}
					>
						{label}
					</Text>
				</>
			)}
		</Pressable>
	);
}
