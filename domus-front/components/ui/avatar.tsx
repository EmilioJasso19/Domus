import { Text, View } from "react-native";

import { FILLS, hardShadow, memberTone, OUTLINE } from "@/constants/colors";

type AvatarProps = {
	initials: string;
	/** Posición del integrante en la lista del hogar: define su color estable. */
	colorIndex?: number;
	size?: number;
	/** Selección (p. ej. responsable elegido): sombra dura de tinta. */
	selected?: boolean;
	/** Punto verde de "eres tú". */
	showPresence?: boolean;
};

// Avatar de integrante con iniciales, contorno de tinta y su color de hogar.
// El mismo índice da el mismo color en todas las pantallas.
export function Avatar({
	initials,
	colorIndex = 0,
	size = 44,
	selected = false,
	showPresence = false,
}: AvatarProps) {
	const tone = memberTone(colorIndex);
	const fontSize = Math.max(10, Math.round(size * 0.36));
	const border = size < 30 ? 1.5 : 2;

	return (
		<View
			className="items-center justify-center rounded-full"
			style={[
				{
					width: size,
					height: size,
					backgroundColor: tone.soft,
					borderWidth: border,
					borderColor: OUTLINE,
				},
				selected ? hardShadow(4, OUTLINE) : null,
			]}
			importantForAccessibility="no-hide-descendants"
			accessibilityElementsHidden
		>
			<Text
				className="font-nunito-black"
				style={{ color: tone.ink, fontSize, lineHeight: fontSize * 1.25 }}
			>
				{initials || "?"}
			</Text>
			{showPresence ? (
				<View
					className="absolute rounded-full"
					style={{
						right: -2,
						bottom: -2,
						width: Math.max(14, size * 0.3),
						height: Math.max(14, size * 0.3),
						backgroundColor: FILLS.mint,
						borderWidth: 2,
						borderColor: OUTLINE,
					}}
				/>
			) : null}
		</View>
	);
}
