import { Pressable, Text, View } from "react-native";

import { brutalBox, INK, INK_SOFT, OUTLINE, SELECTED } from "@/constants/colors";

type Option<K extends string> = { key: K; label: string };

type SegmentedControlProps<K extends string> = {
	options: Option<K>[];
	value: K;
	onChange: (key: K) => void;
	accessibilityLabel?: string;
};

// Control segmentado: caja contorneada; la opción activa es una "pastilla"
// amarilla con contorno propio. Frecuencia, filtros y modo de disponibilidad.
export function SegmentedControl<K extends string>({
	options,
	value,
	onChange,
	accessibilityLabel,
}: SegmentedControlProps<K>) {
	return (
		<View
			accessibilityRole="radiogroup"
			accessibilityLabel={accessibilityLabel}
			className="flex-row gap-1 rounded-2xl p-1"
			style={brutalBox({ offset: 3 })}
		>
			{options.map((option) => {
				const active = option.key === value;
				return (
					<Pressable
						key={option.key}
						onPress={() => onChange(option.key)}
						accessibilityRole="radio"
						accessibilityState={{ selected: active, checked: active }}
						accessibilityLabel={option.label}
						className="min-h-[44px] flex-1 items-center justify-center rounded-xl px-2"
						style={
							active
								? { backgroundColor: SELECTED, borderWidth: 2, borderColor: OUTLINE }
								: { borderWidth: 2, borderColor: "transparent" }
						}
					>
						<Text
							className={`text-sm ${active ? "font-nunito-black" : "font-nunito-bold"}`}
							style={{ color: active ? INK : INK_SOFT }}
							numberOfLines={1}
						>
							{option.label}
						</Text>
					</Pressable>
				);
			})}
		</View>
	);
}
