import { Image } from "expo-image";
import type { ImageSourcePropType } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

/**
 * Mascota de Domus — integración aislada.
 *
 * La mascota actual (GIFs en assets/pet) es PROVISIONAL. Cuando la artista
 * entregue el diseño final, solo hay que cambiar este archivo:
 *
 *  - Imágenes estáticas o animadas (PNG/WebP/GIF): reemplaza las rutas en
 *    MASCOT_ASSETS manteniendo las mismas claves de etapa y estado de ánimo.
 *  - Animación exportada (p. ej. Lottie/Rive): sustituye el <Image> de abajo
 *    por el reproductor correspondiente; las pantallas no cambian, porque solo
 *    conocen las props `stage`, `mood`, `size` y `animated`.
 *
 * Ninguna pantalla debe importar assets/pet directamente.
 */

export type MascotStage = "baby" | "teen" | "adult";
export type MascotMood = "idle" | "greeting" | "sad";

// Los require() deben ser literales para que Metro los resuelva al empaquetar.
const MASCOT_ASSETS: Record<
	MascotStage,
	Record<MascotMood, ImageSourcePropType>
> = {
	baby: {
		idle: require("@/assets/pet/baby/flickering.gif"),
		greeting: require("@/assets/pet/baby/greeting.gif"),
		sad: require("@/assets/pet/baby/sad.gif"),
	},
	teen: {
		idle: require("@/assets/pet/teen/flickering.gif"),
		greeting: require("@/assets/pet/teen/greeting.gif"),
		sad: require("@/assets/pet/teen/sad.gif"),
	},
	adult: {
		idle: require("@/assets/pet/adult/flickering.gif"),
		greeting: require("@/assets/pet/adult/greeting.gif"),
		sad: require("@/assets/pet/adult/sad.gif"),
	},
};

type MascotProps = {
	stage?: MascotStage;
	mood?: MascotMood;
	size?: number;
	/** Reproduce la animación si el recurso la tiene. Se ignora con "Reducir movimiento". */
	animated?: boolean;
	/** Texto para lectores de pantalla. Si se omite, la mascota es decorativa. */
	accessibilityLabel?: string;
};

export function Mascot({
	stage = "baby",
	mood = "idle",
	size = 120,
	animated = true,
	accessibilityLabel,
}: MascotProps) {
	const reduceMotion = useReducedMotion();

	return (
		<Image
			source={MASCOT_ASSETS[stage][mood]}
			style={{ width: size, height: size }}
			contentFit="contain"
			autoplay={animated && !reduceMotion}
			transition={0}
			accessible={Boolean(accessibilityLabel)}
			accessibilityLabel={accessibilityLabel}
			accessibilityIgnoresInvertColors
		/>
	);
}
