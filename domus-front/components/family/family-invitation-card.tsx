import { Copy, RefreshCw, Share2 } from "lucide-react-native";
import type { ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { Pressable } from "@/components/ui/pressable";
import { BLUE, brutalBox, FILLS, INK, OUTLINE, pressedShift, SURFACE } from "@/constants/colors";

type FamilyInvitationCardProps = {
	householdName?: string;
	invitationCode?: string;
	isLoading: boolean;
	onCopy: () => void;
	onShare: () => void;
	onRefreshCode: () => void;
	isRefreshingCode: boolean;
	isOwner: boolean;
};

// "Boleto" de invitación: bloque azul de marca con el código grande y legible.
export function FamilyInvitationCard({
	householdName,
	invitationCode,
	isLoading,
	onCopy,
	onShare,
	onRefreshCode,
	isRefreshingCode,
	isOwner,
}: FamilyInvitationCardProps) {
	const hasCode = Boolean(invitationCode);

	return (
		<View
			className="rounded-[32px] p-5"
			style={brutalBox({ bg: BLUE, offset: 5 })}
		>
			<View className="flex-row items-start justify-between gap-4">
				<View className="flex-1">
					<Text className="text-sm font-nunito-bold text-white">
						Código de hogar
					</Text>
					{householdName ? (
						<Text
							className="text-2xl font-nunito-black text-white"
							numberOfLines={1}
						>
							{householdName}
						</Text>
					) : null}
				</View>

				<TicketButton
					onPress={onShare}
					disabled={!hasCode}
					accessibilityLabel="Compartir código de invitación"
				>
					<Share2 size={20} color={INK} strokeWidth={2.5} />
				</TicketButton>
			</View>

			{/* Código: placa blanca con borde punteado, como un boleto */}
			<View
				className="mt-4 min-h-[76px] flex-row items-center gap-2 rounded-3xl px-4"
				style={brutalBox({ bg: SURFACE, offset: 0 })}
			>
				{isLoading ? (
					<View className="flex-1 items-center">
						<ActivityIndicator color={BLUE} />
					</View>
				) : (
					<>
						<Text
							className="flex-1 text-[26px] font-nunito-black tracking-[4px] text-ink"
							numberOfLines={1}
							adjustsFontSizeToFit
							minimumFontScale={0.75}
							accessibilityLabel={
								invitationCode
									? `Código: ${invitationCode.split("").join(" ")}`
									: "Sin código"
							}
						>
							{invitationCode ?? "Sin código"}
						</Text>
						{isOwner ? (
							<CodeAction
								onPress={onRefreshCode}
								disabled={!hasCode || isRefreshingCode}
								accessibilityLabel="Generar nuevo código de invitación"
							>
								{isRefreshingCode ? (
									<ActivityIndicator size="small" color={INK} />
								) : (
									<RefreshCw size={20} color={hasCode ? INK : "#9AA0AE"} strokeWidth={2.5} />
								)}
							</CodeAction>
						) : null}
						<CodeAction
							onPress={onCopy}
							disabled={!hasCode}
							accessibilityLabel="Copiar código de invitación"
						>
							<Copy size={20} color={hasCode ? INK : "#9AA0AE"} strokeWidth={2.5} />
						</CodeAction>
					</>
				)}
			</View>

			<Text className="mt-4 text-[15px] font-nunito-semibold leading-6 text-white">
				Comparte este código con los miembros de tu hogar para que se unan.
			</Text>
		</View>
	);
}

function TicketButton({
	onPress,
	disabled,
	accessibilityLabel,
	children,
}: {
	onPress: () => void;
	disabled: boolean;
	accessibilityLabel: string;
	children: ReactNode;
}) {
	return (
		<Pressable
			onPress={onPress}
			disabled={disabled}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled }}
			className="h-11 w-11 items-center justify-center rounded-2xl"
			style={({ pressed }) => [
				brutalBox({ bg: FILLS.sun, offset: disabled ? 0 : 3 }),
				pressedShift(pressed && !disabled, 3),
				{ opacity: disabled ? 0.6 : 1 },
			]}
		>
			{children}
		</Pressable>
	);
}

function CodeAction({
	onPress,
	disabled,
	accessibilityLabel,
	children,
}: {
	onPress: () => void;
	disabled: boolean;
	accessibilityLabel: string;
	children: ReactNode;
}) {
	return (
		<Pressable
			onPress={onPress}
			disabled={disabled}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled }}
			className="h-11 w-11 items-center justify-center rounded-xl"
			style={({ pressed }) => ({
				backgroundColor: pressed ? FILLS.sky : SURFACE,
				borderWidth: 2,
				borderColor: OUTLINE,
				borderStyle: "dashed",
			})}
		>
			{children}
		</Pressable>
	);
}
