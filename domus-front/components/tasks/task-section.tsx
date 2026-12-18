import { ChevronDown } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { brutalBox, INK, OUTLINE, SURFACE, type Tone, TONE_FILL } from "@/constants/colors";
import { animateNextLayout } from "@/utils/motion";

type TaskSectionProps = {
	title: string;
	count?: number;
	expanded: boolean;
	onToggle: () => void;
	children: ReactNode;
	/** Color de la "pestaña" del título, para distinguir secciones (Hoy, Próximas…). */
	tone?: Tone;
};

// Sección colapsable para agrupar tareas (Hoy, Próximas). El título es una
// pestaña de color contorneada, como la de una carpeta. La transición se omite
// si el sistema pide reducir el movimiento.
export function TaskSection({
	title,
	count,
	expanded,
	onToggle,
	children,
	tone = "blue",
}: TaskSectionProps) {
	const handleToggle = () => {
		animateNextLayout();
		onToggle();
	};

	return (
		<View>
			<Pressable
				onPress={handleToggle}
				accessibilityRole="button"
				accessibilityState={{ expanded }}
				accessibilityLabel={`${title}${count !== undefined ? `, ${count} tareas` : ""}`}
				className="min-h-[44px] flex-row items-center justify-between py-1"
			>
				<View
					className="flex-row items-center gap-2 rounded-xl py-1 pl-3 pr-1.5"
					style={brutalBox({ bg: TONE_FILL[tone], offset: 3 })}
				>
					<Text className="text-lg font-nunito-black text-ink" accessibilityRole="header">
						{title}
					</Text>
					{count !== undefined ? (
						<View
							className="min-w-[26px] items-center rounded-lg px-1.5"
							style={{ backgroundColor: SURFACE, borderWidth: 2, borderColor: OUTLINE }}
						>
							<Text className="text-sm font-nunito-black text-ink">{count}</Text>
						</View>
					) : null}
				</View>
				<View
					className="h-9 w-9 items-center justify-center rounded-xl"
					style={[
						brutalBox({ offset: 0 }),
						{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] },
					]}
				>
					<ChevronDown size={18} color={INK} strokeWidth={2.75} />
				</View>
			</Pressable>

			{expanded ? <View className="mt-4 gap-3">{children}</View> : null}
		</View>
	);
}
