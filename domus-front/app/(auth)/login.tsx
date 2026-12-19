import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	Text,
	View,
} from "react-native";

import { AuthHero } from "@/components/auth/auth-hero";
import { Button } from "@/components/ui/button";
import InputField from "@/components/ui/input-field";
import { Notice } from "@/components/ui/notice";
import { BACKGROUND } from "@/constants/colors";

import {
	type LoginForm,
	loginSchema,
	useAuthStore,
} from "../../store/auth-store";

type FormErrors = Partial<Record<keyof LoginForm, string>>;

export default function LoginScreen() {
	const router = useRouter();
	const { login, isLoading, error, clearError } = useAuthStore();

	const [form, setForm] = useState<LoginForm>({ email: "", password: "" });
	const [errors, setErrors] = useState<FormErrors>({});
	const [showPassword, setShowPassword] = useState(false);

	const updateField = (field: keyof LoginForm, value: string) => {
		setForm((prev) => ({ ...prev, [field]: value }));
		if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
		if (error) clearError();
	};

	const handleSubmit = async () => {
		const result = loginSchema.safeParse(form);

		if (!result.success) {
			const fieldErrors: FormErrors = {};
			result.error.issues.forEach((e) => {
				const field = e.path[0] as keyof LoginForm;
				fieldErrors[field] = e.message;
			});
			setErrors(fieldErrors);
			return;
		}

		await login(result.data);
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
				{/* Bienvenida */}
				<View className="pt-4 pb-7">
					<AuthHero
						title="¡Qué gusto verte!"
						subtitle="Entra para ver qué toca hoy en casa."
					/>
				</View>

				{/* Formulario */}
				<View className="flex-1 px-6">
					{error && <Notice message={error} className="mb-4" />}

					{/* Email */}
					<InputField
						label="Correo electrónico"
						icon="mail-outline"
						placeholder="tu@email.com"
						value={form.email}
						onChangeText={(v) => updateField("email", v)}
						keyboardType="email-address"
						autoCapitalize="none"
						autoComplete="email"
						error={errors.email}
					/>

					{/* Contraseña */}
					<InputField
						label="Contraseña"
						icon="lock-closed-outline"
						rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
						onRightIconPress={() => setShowPassword((p) => !p)}
						placeholder="••••••••"
						value={form.password}
						onChangeText={(v) => updateField("password", v)}
						secureTextEntry={!showPassword}
						autoCapitalize="none"
						error={errors.password}
					/>

					<Pressable
						className="-mt-1 min-h-[44px] justify-center self-end"
						onPress={() => {
							if (error) clearError();
							router.push("/(auth)/forgot-password");
						}}
						accessibilityRole="link"
					>
						<Text className="text-[15px] font-nunito-black text-brand-ink underline">
							¿Olvidaste tu contraseña?
						</Text>
					</Pressable>
				</View>

				{/* CTA + registro — zona inferior (thumb zone) */}
				<View className="gap-3 px-6 pb-8 pt-6">
					<Button
						label="Iniciar sesión"
						onPress={handleSubmit}
						loading={isLoading}
					/>

					<View className="flex-row items-center justify-center">
						<Text className="text-[15px] font-nunito text-ink-soft">
							¿No tienes cuenta?
						</Text>
						<Pressable
							onPress={() => router.replace("/(auth)/register")}
							accessibilityRole="link"
							className="min-h-[44px] justify-center px-1.5"
						>
							<Text className="text-[15px] font-nunito-black text-brand-ink underline">
								Regístrate
							</Text>
						</Pressable>
					</View>

					<View className="flex-row flex-wrap items-center justify-center gap-x-4">
						{([
							["privacy", "Aviso de privacidad"],
							["terms", "Términos y condiciones"],
						] as const).map(([id, label]) => (
							<Link key={id} href={{ pathname: "/(auth)/legal-document", params: { id } }} asChild>
								<Pressable accessibilityRole="link" className="min-h-[44px] justify-center px-1">
									<Text className="font-nunito-semibold text-sm text-ink-soft underline">{label}</Text>
								</Pressable>
							</Link>
						))}
					</View>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}
