import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	Text,
	View,
} from "react-native";

import { passwordResetErrorMessage, requestPasswordReset } from "@/api/auth";
import { AuthHero } from "@/components/auth/auth-hero";
import { PublicLegalDocuments } from "@/components/auth/legal-documents";
import { Button } from "@/components/ui/button";
import InputField from "@/components/ui/input-field";
import { Notice } from "@/components/ui/notice";
import { HeaderIconButton } from "@/components/ui/screen-header";
import { BACKGROUND, INK, TONES } from "@/constants/colors";
import { useLegalDocuments } from "@/hooks/use-legal-documents";
import { forgotPasswordSchema } from "@/store/auth-store";

export default function ForgotPasswordScreen() {
	const router = useRouter();
	const legal = useLegalDocuments();

	const [email, setEmail] = useState("");
	const [fieldError, setFieldError] = useState<string>();
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const handleSubmit = async () => {
		const result = forgotPasswordSchema.safeParse({ email });
		if (!result.success) {
			setFieldError(result.error.issues[0]?.message);
			return;
		}

		setIsLoading(true);
		setError(null);
		try {
			await requestPasswordReset(result.data.email);
			router.push({
				pathname: "/(auth)/reset-password",
				params: { email: result.data.email },
			});
		} catch (e) {
			setError(passwordResetErrorMessage(e));
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<KeyboardAvoidingView
			className="flex-1"
			style={{ backgroundColor: BACKGROUND }}
			behavior={Platform.OS === "ios" ? "padding" : "height"}
		>
			<ScrollView
				className="flex-1"
				contentContainerStyle={{ flexGrow: 1 }}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				{/* Volver */}
				<View className="px-5 pt-3">
					<HeaderIconButton onPress={() => router.back()} accessibilityLabel="Volver">
						<Ionicons name="arrow-back" size={22} color={INK} />
					</HeaderIconButton>
				</View>

				{/* Header */}
				<View className="pb-7 pt-4">
					<AuthHero
						tone="sun"
						icon={<Ionicons name="key-outline" size={34} color={TONES.sun.ink} />}
						title="Recupera tu contraseña"
						subtitle={"Escribe tu correo y te enviaremos un código de 6 dígitos."}
					/>
				</View>

				{/* Formulario */}
				<View className="flex-1 px-6">
					{error && <Notice message={error} className="mb-4" />}

					<InputField
						label="Correo electrónico"
						icon="mail-outline"
						placeholder="tu@email.com"
						value={email}
						onChangeText={(v) => {
							setEmail(v);
							if (fieldError) setFieldError(undefined);
							if (error) setError(null);
						}}
						keyboardType="email-address"
						autoCapitalize="none"
						autoComplete="email"
						textContentType="emailAddress"
						returnKeyType="send"
						onSubmitEditing={handleSubmit}
						error={fieldError}
					/>
				</View>

				{/* CTA — zona inferior (thumb zone) */}
				<View className="gap-3 px-6 pb-8 pt-6">
					<PublicLegalDocuments state={legal} />
					<Button label="Enviar código" onPress={handleSubmit} loading={isLoading} />

					<View className="flex-row items-center justify-center">
						<Text className="text-[15px] font-nunito text-ink-soft">¿La recordaste?</Text>
						<Pressable
							onPress={() => router.replace("/(auth)/login")}
							accessibilityRole="link"
							className="min-h-[44px] justify-center px-1.5"
						>
							<Text className="text-[15px] font-nunito-black text-brand-ink underline">
								Inicia sesión
							</Text>
						</Pressable>
					</View>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}
