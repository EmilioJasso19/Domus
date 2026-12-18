import { Clock, Trash2 } from "lucide-react-native";
import React from "react";
import { Text, View } from "react-native";

import { Pressable } from "@/components/ui/pressable";
import { BLUE, brutalBox, INK, OUTLINE } from "@/constants/colors";

type SavedBlockCardProps = {
	title: string;
	subtitle: string;
	onDelete: () => void;
	accentColor?: string;
};

// Bloque de disponibilidad guardado: barra de acento a la izquierda, horario
// legible y acción de eliminar con área táctil de 44pt.
export function SavedBlockCard({
	title,
	subtitle,
	onDelete,
	accentColor = BLUE,
}: SavedBlockCardProps) {
	return (
		<View
			className="min-h-[68px] flex-row items-center gap-3 rounded-2xl py-3 pl-3 pr-2"
			style={brutalBox({ offset: 3 })}
		>
			<View
				className="h-11 w-3 rounded-full"
				style={{ backgroundColor: accentColor, borderWidth: 2, borderColor: OUTLINE }}
			/>

			<View className="min-w-0 flex-1">
				<Text className="text-base font-nunito-black text-ink" numberOfLines={1}>
					{title}
				</Text>
				<View className="mt-0.5 flex-row items-center gap-1.5">
					<Clock size={13} color={INK} />
					<Text className="text-sm font-nunito-semibold text-ink-soft" numberOfLines={1}>
						{subtitle}
					</Text>
				</View>
			</View>

			<Pressable
				onPress={onDelete}
				accessibilityRole="button"
				accessibilityLabel={`Eliminar ${title}`}
				hitSlop={4}
				className="h-11 w-11 items-center justify-center rounded-full"
				style={({ pressed }) => ({ backgroundColor: pressed ? "#FEF2F2" : "transparent" })}
			>
				<Trash2 size={20} color={INK} />
			</Pressable>
		</View>
	);
}
