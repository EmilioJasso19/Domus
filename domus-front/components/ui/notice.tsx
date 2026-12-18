import { AlertCircle, CheckCircle2, Info } from "lucide-react-native";
import { Text, View } from "react-native";

import { OUTLINE, TONES } from "@/constants/colors";

type NoticeTone = "error" | "success" | "info";

const STYLES: Record<
	NoticeTone,
	{ bg: string; border: string; text: string; Icon: typeof Info }
> = {
	error: { bg: "#FEF2F2", border: "#FBD5D5", text: "#B91C1C", Icon: AlertCircle },
	success: { bg: TONES.mint.wash, border: TONES.mint.soft, text: TONES.mint.ink, Icon: CheckCircle2 },
	info: { bg: TONES.blue.wash, border: TONES.blue.soft, text: TONES.blue.ink, Icon: Info },
};

// Aviso en línea para errores globales de formulario o confirmaciones.
export function Notice({
	message,
	tone = "error",
	className,
}: {
	message: string;
	tone?: NoticeTone;
	className?: string;
}) {
	const s = STYLES[tone];
	return (
		<View
			accessibilityRole={tone === "error" ? "alert" : undefined}
			accessibilityLiveRegion="polite"
			className={`flex-row items-start gap-2.5 rounded-2xl px-4 py-3 ${className ?? ""}`}
			style={{ backgroundColor: s.bg, borderWidth: 2, borderColor: tone === "error" ? s.text : OUTLINE }}
		>
			<s.Icon size={18} color={s.text} style={{ marginTop: 1 }} />
			<Text
				className="flex-1 text-sm font-nunito-bold leading-5"
				style={{ color: s.text }}
			>
				{message}
			</Text>
		</View>
	);
}
