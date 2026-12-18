import { Text, View } from "react-native";

// Etiqueta de campo compartida por los formularios (crear tarea, disponibilidad).
export function FieldLabel({
	children,
	hint,
	className,
}: {
	children: string;
	hint?: string;
	className?: string;
}) {
	return (
		<View className={`mb-2 flex-row items-baseline gap-1.5 ${className ?? ""}`}>
			<Text className="text-[15px] font-nunito-bold text-ink">{children}</Text>
			{hint ? (
				<Text className="text-sm font-nunito-medium text-ink-muted">{hint}</Text>
			) : null}
		</View>
	);
}
