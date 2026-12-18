import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	Text,
	View,
} from "react-native";
import Toast from "react-native-toast-message";

import {
	passwordResetErrorMessage,
	requestPasswordReset,
	resetPassword,
} from "@/api/auth";
import { AuthHero } from "@/components/auth/auth-hero";
import { Button } from "@/components/ui/button";
import InputField from "@/components/ui/input-field";
import { Notice } from "@/components/ui/notice";
import { HeaderIconButton } from "@/components/ui/screen-header";
import { BACKGROUND, INK, TONES } from "@/constants/colors";
import { type ResetPasswordForm, resetPasswordSchema } from "@/store/auth-store";

type FormErrors = Partial<Record<keyof ResetPasswordForm, string>>;

// Igual al enfriamiento por cuenta del backend: antes de eso no se reenvía.
const RESEND_COOLDOWN_SECONDS = 60;

export default function ResetPasswordScreen() {
	const router = useRouter();
	const { email } = useLocalSearchParams<{ email: string }>();

	const [form, setForm] = useState<ResetPasswordForm>({
		code: "",
		new_password: "",
		confirm_password: "",
	});
	const [errors, setErrors] = useState<FormErrors>({});
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
	const [isResending, setIsResending] = useState(false);

	// Sin correo (p.ej. se abrió la ruta directo) no hay nada que restablecer.
	useEffect(() => {
		if (!email) router.replace("/(auth)/forgot-password");
	}, [email, router]);

	useEffect(() => {
		if (cooldown <= 0) return;
		const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
		return () => clearTimeout(timer);
	}, [cooldown]);

	const updateField = (field: keyof ResetPasswordForm, value: string) => {
		setForm((prev) => ({ ...prev, [field]: value }));
		if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
		if (error) setError(null);
	};

	const handleSubmit = async () => {
		const result = resetPasswordSchema.safeParse(form);

		if (!result.success) {
			const fieldErrors: FormErrors = {};
			result.error.issues.forEach((e) => {
				const field = e.path[0] as keyof ResetPasswordForm;
				if (!fieldErrors[field]) fieldErrors[field] = e.message;
			});
			setErrors(fieldErrors);
			return;
		}

		setIsLoading(true);
		setError(null);
		try {
			await resetPassword({
				email,
				code: result.data.code,
				new_password: result.data.new_password,
			});
			Toast.show({
				type: "success",
				text1: "Contraseña actualizada",
				text2: "Inicia sesión con tu nueva contraseña.",
			});
			router.replace("/(auth)/login");
		} catch (e) {
			setError(passwordResetErrorMessage(e));
		} finally {
			setIsLoading(false);
		}
	};

	const handleResend = async () => {
		if (cooldown > 0 || isResending) return;
		setIsResending(true);
		setError(null);
		try {
			await requestPasswordReset(email);
			setCooldown(RESEND_COOLDOWN_SECONDS);
			updateField("code", "");
			Toast.show({ type: "success", text1: "Te enviamos un código nuevo" });
		} catch (e) {
			setError(passwordResetErrorMessage(e));
		} finally {
			setIsResending(false);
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
						tone="mint"
						icon={<Ionicons name="mail-open-outline" size={34} color={TONES.mint.ink} />}
						title="Revisa tu correo"
						subtitle={
							<>
								Si hay una cuenta con{" "}
								<Text className="font-nunito-bold text-ink">{email}</Text>, te
								enviamos un código de 6 dígitos. Expira en 15 minutos.
							</>
						}
					/>
				</View>

				{/* Formulario */}
				<View className="flex-1 px-6">
					{error && <Notice message={error} className="mb-4" />}

					<InputField
						label="Código"
						icon="keypad-outline"
						placeholder="123456"
						value={form.code}
						onChangeText={(v) => updateField("code", v.replace(/\D/g, ""))}
						keyboardType="number-pad"
						maxLength={6}
						textContentType="oneTimeCode"
						autoComplete="one-time-code"
						error={errors.code}
					/>

					<InputField
						label="Nueva contraseña"
						icon="lock-closed-outline"
						rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
						onRightIconPress={() => setShowPassword((p) => !p)}
						placeholder="••••••••"
						value={form.new_password}
						onChangeText={(v) => updateField("new_password", v)}
						secureTextEntry={!showPassword}
						autoCapitalize="none"
						autoComplete="new-password"
						textContentType="newPassword"
						error={errors.new_password}
					/>

					<InputField
						label="Confirmar contraseña"
						icon="lock-closed-outline"
						placeholder="••••••••"
						value={form.confirm_password}
						onChangeText={(v) => updateField("confirm_password", v)}
						secureTextEntry={!showPassword}
						autoCapitalize="none"
						autoComplete="new-password"
						textContentType="newPassword"
						error={errors.confirm_password}
					/>

					<Text className="-mt-1 text-[13px] font-nunito text-ink-soft">
						Mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo.
					</Text>
				</View>

				{/* CTA + reenviar — zona inferior (thumb zone) */}
				<View className="gap-3 px-6 pb-8 pt-6">
					<Button label="Cambiar contraseña" onPress={handleSubmit} loading={isLoading} />

					<View className="flex-row items-center justify-center">
						<Text className="text-[15px] font-nunito text-ink-soft">¿No te llegó?</Text>
						<Pressable
							onPress={handleResend}
							disabled={cooldown > 0 || isResending}
							accessibilityRole="button"
							accessibilityState={{ disabled: cooldown > 0 || isResending }}
							className="min-h-[44px] justify-center px-1.5"
						>
							<Text
								className={`text-[15px] ${
									cooldown > 0 || isResending
										? "font-nunito-semibold text-ink-muted"
										: "font-nunito-black text-brand-ink underline"
								}`}
							>
								{cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar código"}
							</Text>
						</Pressable>
					</View>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}
