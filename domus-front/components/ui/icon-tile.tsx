import type { ReactNode } from "react";
import { View } from "react-native";

import { OUTLINE } from "@/constants/colors";

// Mosaico de ícono contorneado (como en las referencias: cuadro de color con borde).
export function IconTile({
	bg,
	size = 40,
	round = false,
	children,
}: {
	bg: string;
	size?: number;
	round?: boolean;
	children: ReactNode;
}) {
	return (
		<View
			className="items-center justify-center"
			style={{
				width: size,
				height: size,
				borderRadius: round ? size / 2 : Math.round(size * 0.3),
				backgroundColor: bg,
				borderWidth: 2,
				borderColor: OUTLINE,
			}}
		>
			{children}
		</View>
	);
}
