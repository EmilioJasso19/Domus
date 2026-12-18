import { PartyPopper } from "lucide-react-native";
import { Text, View } from "react-native";

import { brutalBox, hardShadow, memberTone, OUTLINE, SURFACE, TONES } from "@/constants/colors";
import { WeeklyActivityItem } from "@/constants/types";

type WeeklyActivitySectionProps = {
	items: WeeklyActivityItem[];
	/** Índice de cada integrante en la lista del hogar, para usar su color. */
	colorIndexByUser?: Map<string, number>;
};

const tone = TONES.sun;

// Quién ayudó esta semana: barras suaves por integrante (participación, no
// marcador). El número exacto sigue visible.
export function WeeklyActivitySection({
	items,
	colorIndexByUser,
}: WeeklyActivitySectionProps) {
	const max = items.reduce((acc, item) => Math.max(acc, item.completedTasks), 0);

	return (
		<View className="rounded-[28px] p-5" style={brutalBox({ bg: tone.wash, offset: 4 })}>
			<View className="mb-4 flex-row items-center gap-3">
				<View
					className="h-10 w-10 items-center justify-center rounded-xl"
					style={[brutalBox({ bg: SURFACE, offset: 0 }), hardShadow(2), { transform: [{ rotate: "-6deg" }] }]}
				>
					<PartyPopper size={20} color="#1E2235" />
				</View>
				<Text
					className="flex-1 text-xl font-nunito-black text-ink"
					accessibilityRole="header"
				>
					Actividad de la semana
				</Text>
			</View>

			{items.length === 0 ? (
				<Text className="text-[15px] font-nunito-semibold leading-6 text-ink-soft">
					Aún no hay tareas completadas esta semana.
				</Text>
			) : (
				<View className="gap-3.5">
					{items.map((item, index) => {
						const memberColor = memberTone(colorIndexByUser?.get(item.userId) ?? index);
						const pct = max > 0 ? Math.max(8, Math.round((item.completedTasks / max) * 100)) : 0;
						const label = `${item.completedTasks} ${item.completedTasks === 1 ? "tarea" : "tareas"}`;
						return (
							<View
								key={item.userId}
								accessible
								accessibilityLabel={`${index + 1}. ${item.name}: ${label}`}
							>
								<View className="mb-1.5 flex-row items-center gap-2">
									<Text className="w-5 text-[15px] font-nunito-extrabold text-ink-soft">
										{index + 1}
									</Text>
									<Text
										className="min-w-0 flex-1 text-base font-nunito-bold text-ink"
										numberOfLines={1}
									>
										{item.name}
									</Text>
									<Text
										className="text-[15px] font-nunito-extrabold"
										style={{ color: index === 0 ? tone.ink : "#4B5165" }}
									>
										{label}
									</Text>
								</View>
								<View
									className="ml-7 h-4 overflow-hidden rounded-full"
									style={{ backgroundColor: SURFACE, borderWidth: 2, borderColor: OUTLINE }}
								>
									<View
										className="h-full"
										style={{
											width: `${pct}%`,
											backgroundColor: memberColor.soft,
											borderRightWidth: pct < 100 ? 2 : 0,
											borderColor: OUTLINE,
										}}
									/>
								</View>
							</View>
						);
					})}
				</View>
			)}
		</View>
	);
}
