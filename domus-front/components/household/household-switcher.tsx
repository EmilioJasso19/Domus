import { Check, ChevronDown, Home as HomeIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { Text } from "react-native";

import { IconTile } from "@/components/ui/icon-tile";
import { Pressable } from "@/components/ui/pressable";
import {
	brutalBox,
	FILLS,
	INK,
	pressedShift,
	SELECTED,
	SURFACE,
} from "@/constants/colors";

// Disparador del selector de hogar ("Casa Jasso ▼"): una etiqueta de puerta
// contorneada, no un input. Abre la hoja inferior con los hogares.
export function HouseholdSwitcher({
	name,
	onPress,
}: {
	name: string;
	onPress: () => void;
	/** Se mantiene por compatibilidad; el estilo es el mismo sobre cualquier fondo. */
	variant?: "surface" | "onTint";
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={`Hogar activo: ${name}. Cambiar de hogar`}
			className="min-h-[44px] flex-row items-center gap-2 self-start rounded-full py-1.5 pl-1.5 pr-3.5"
			style={({ pressed }) => [brutalBox({ offset: 3 }), pressedShift(pressed, 3)]}
		>
			<IconTile bg={FILLS.sky} size={30} round>
				<HomeIcon size={15} color={INK} strokeWidth={2.5} />
			</IconTile>
			<Text
				className="max-w-[220px] text-[15px] font-nunito-black text-ink"
				numberOfLines={1}
			>
				{name}
			</Text>
			<ChevronDown size={18} color={INK} strokeWidth={2.75} />
		</Pressable>
	);
}

// Fila de un hogar dentro de la hoja inferior. Seleccionado = amarillo.
export function HouseholdOption({
	name,
	selected,
	onPress,
}: {
	name: string;
	selected: boolean;
	onPress: () => void;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={`Seleccionar ${name}`}
			accessibilityState={{ selected }}
			className="min-h-[60px] flex-row items-center gap-3 rounded-2xl px-3 py-3"
			style={({ pressed }) => [
				brutalBox({ bg: selected ? SELECTED : SURFACE, offset: 3 }),
				pressedShift(pressed, 3),
			]}
		>
			<IconTile bg={selected ? SURFACE : FILLS.sky}>
				<HomeIcon size={19} color={INK} />
			</IconTile>
			<Text
				className={`flex-1 text-base ${selected ? "font-nunito-black" : "font-nunito-bold"}`}
				style={{ color: INK }}
				numberOfLines={1}
			>
				{name}
			</Text>
			{selected ? <Check size={22} color={INK} strokeWidth={3} /> : null}
		</Pressable>
	);
}

// Acción secundaria de la hoja (crear / unirse).
export function SheetAction({
	icon,
	label,
	onPress,
	tint,
}: {
	icon: ReactNode;
	label: string;
	onPress: () => void;
	tint: string;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={label}
			className="min-h-[56px] flex-row items-center gap-3 rounded-2xl px-2"
			style={({ pressed }) => ({ backgroundColor: pressed ? "#F2F1EC" : "transparent" })}
		>
			<IconTile bg={tint}>{icon}</IconTile>
			<Text className="text-base font-nunito-extrabold" style={{ color: INK }}>
				{label}
			</Text>
		</Pressable>
	);
}
