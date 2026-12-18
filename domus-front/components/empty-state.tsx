import { Text, View } from "react-native";

import { Mascot, type MascotMood } from "@/components/mascot/mascot";
import { brutalBox, type Tone, TONES } from "@/constants/colors";

// Estado vacío: bloque de color suave, mensaje cálido y, opcionalmente, la
// mascota (DESIGN.md la permite en estados vacíos).
export function EmptyState({
	title,
	subtitle,
	tone = "blue",
	mascotMood,
}: {
	title: string;
	subtitle: string;
	tone?: Tone;
	/** Si se indica, muestra la mascota con ese estado de ánimo. */
	mascotMood?: MascotMood;
}) {
	const t = TONES[tone];
	return (
		<View
			className="mt-2 items-center justify-center rounded-[28px] px-8 py-9"
			style={brutalBox({ bg: t.wash, offset: 0 })}
		>
			{mascotMood ? (
				<View className="mb-3">
					<Mascot mood={mascotMood} size={104} />
				</View>
			) : null}
			<Text className="text-center text-xl font-nunito-black text-ink">
				{title}
			</Text>
			<Text className="mt-1.5 text-center text-[15px] font-nunito leading-6 text-ink-soft">
				{subtitle}
			</Text>
		</View>
	);
}
