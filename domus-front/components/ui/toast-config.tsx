import { BaseToast, type ToastConfig } from "react-native-toast-message";

import { BLUE, ERROR, hardShadow, INK, INK_SOFT, OUTLINE, SUCCESS } from "@/constants/colors";

// Toasts con la tipografía y paleta de Domus. Solo cambia la presentación; las
// llamadas a Toast.show() de las pantallas se mantienen igual.
function styled(accent: string) {
	return function DomusToast(props: Parameters<NonNullable<ToastConfig["success"]>>[0]) {
		return (
			<BaseToast
				{...props}
				style={{
					borderWidth: 2,
					borderColor: OUTLINE,
					borderLeftWidth: 10,
					borderLeftColor: accent,
					borderRadius: 18,
					backgroundColor: "#FFFFFF",
					height: undefined,
					minHeight: 64,
					paddingVertical: 10,
					width: "92%",
					...hardShadow(4, OUTLINE),
				}}
				contentContainerStyle={{ paddingHorizontal: 14 }}
				text1Style={{ fontFamily: "Nunito_900Black", fontSize: 15, color: INK }}
				text2Style={{ fontFamily: "Nunito_600SemiBold", fontSize: 14, color: INK_SOFT }}
				text1NumberOfLines={2}
				text2NumberOfLines={3}
			/>
		);
	};
}

export const toastConfig: ToastConfig = {
	success: styled(SUCCESS),
	error: styled(ERROR),
	info: styled(BLUE),
};
