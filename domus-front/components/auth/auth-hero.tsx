import type { ReactNode } from "react";
import { Image, Text, View } from "react-native";

import { brutalBox, hardShadow, SURFACE, type Tone, TONE_FILL } from "@/constants/colors";

type AuthHeroProps = {
	title: string;
	subtitle: ReactNode;
	/** Ícono a mostrar en la "placa"; si se omite se usa el logo de Domus. */
	icon?: ReactNode;
	tone?: Tone;
};

// Bloque de bienvenida de las pantallas de acceso: relleno de color con
// contorno y sombra dura, y una placa blanca inclinada con el logo o un ícono.
export function AuthHero({ title, subtitle, icon, tone = "blue" }: AuthHeroProps) {
	return (
		<View
			className="mx-5 items-center rounded-[32px] px-6 pb-8 pt-8"
			style={brutalBox({ bg: TONE_FILL[tone], offset: 5 })}
		>
			<View
				className="h-20 w-20 items-center justify-center rounded-[24px]"
				style={[
					brutalBox({ bg: SURFACE, offset: 0 }),
					hardShadow(4),
					{ transform: [{ rotate: "-5deg" }] },
				]}
			>
				{icon ?? (
					<Image
						source={require("../../assets/images/domus-logo.png")}
						style={{ width: 56, height: 56 }}
						accessibilityLabel="Domus"
					/>
				)}
			</View>

			<Text
				className="mt-5 text-center text-[30px] font-nunito-black leading-9 text-ink"
				accessibilityRole="header"
			>
				{title}
			</Text>
			<Text className="mt-1.5 text-center text-[15px] font-nunito-semibold leading-6 text-ink">
				{subtitle}
			</Text>
		</View>
	);
}
