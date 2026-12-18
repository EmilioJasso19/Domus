import { Text, View } from "react-native";

import { MUTED_OUTLINE } from "@/constants/colors";

// Mensaje vacío dentro de una sección: discreto, con borde punteado para que
// se lea como "hueco libre" y no como una tarjeta más.
export function SectionEmpty({ message }: { message: string }) {
	return (
		<View
			className="rounded-2xl px-4 py-5"
			style={{ borderWidth: 2, borderStyle: "dashed", borderColor: MUTED_OUTLINE }}
		>
			<Text className="text-center text-[15px] font-nunito-bold text-ink-soft">
				{message}
			</Text>
		</View>
	);
}
