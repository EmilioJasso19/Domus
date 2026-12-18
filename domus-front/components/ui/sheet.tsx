import { BottomSheetBackdrop, type BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { Text, View } from "react-native";

import { BACKGROUND, OUTLINE } from "@/constants/colors";

// Apariencia compartida de las hojas inferiores (@gorhom/bottom-sheet).
export const sheetBackgroundStyle = {
	backgroundColor: BACKGROUND,
	borderTopLeftRadius: 28,
	borderTopRightRadius: 28,
	borderWidth: 2,
	borderColor: OUTLINE,
};

export const sheetHandleIndicatorStyle = {
	backgroundColor: OUTLINE,
	width: 44,
	height: 5,
};

export function SheetBackdrop(props: BottomSheetBackdropProps) {
	return (
		<BottomSheetBackdrop
			{...props}
			disappearsOnIndex={-1}
			appearsOnIndex={0}
			opacity={0.42}
			pressBehavior="close"
		/>
	);
}

export function SheetTitle({
	title,
	subtitle,
}: {
	title: string;
	subtitle?: string;
}) {
	return (
		<View className="mb-5">
			<Text
				className="text-2xl font-nunito-black text-ink"
				accessibilityRole="header"
			>
				{title}
			</Text>
			{subtitle ? (
				<Text className="mt-1 text-[15px] font-nunito leading-5 text-ink-soft">
					{subtitle}
				</Text>
			) : null}
		</View>
	);
}
