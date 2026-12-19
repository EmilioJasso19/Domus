import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

import { PublicLegalDocuments } from "@/components/auth/legal-documents";
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BACKGROUND, BLUE, brutalBox, FILLS, OUTLINE, SUCCESS, TONES } from '@/constants/colors';
import { useLegalDocuments } from "@/hooks/use-legal-documents";

import InputField from '../../components/ui/input-field';
import { type RegisterForm, registerSchema, useAuthStore } from '../../store/auth-store';

type FormErrors = Partial<Record<keyof RegisterForm, string>>;

// ── Cálculo de fuerza de contraseña ─────────────────────────────────────────
// Devuelve un score de 0 a 4 según las reglas que valida el backend
// (longitud, minúscula, mayúscula, número, símbolo).
function getPasswordStrength(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score; // 0–4
}

const STRENGTH_CONFIG = [
  { label: '', color: '#E7E5DF', text: '#4B5165', bars: 0 },
  { label: 'Débil', color: '#E0603A', text: TONES.peach.ink, bars: 1 },
  { label: 'Regular', color: '#E8A317', text: TONES.sun.ink, bars: 2 },
  { label: 'Buena', color: BLUE, text: TONES.blue.ink, bars: 3 },
  { label: 'Fuerte', color: SUCCESS, text: SUCCESS, bars: 4 },
];

export default function RegisterScreen() {
  const router = useRouter();
  const legal = useLegalDocuments();
  const { register, isLoading, error, clearError } = useAuthStore();

  const [form, setForm] = useState<RegisterForm>({
    adult_confirmed: false,
    name: '',
    paternal_surname: '',
    maternal_surname: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);
  const strengthInfo = STRENGTH_CONFIG[strength];

  const updateField = (field: keyof RegisterForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (error) clearError();
  };

  const handleSubmit = async () => {
    const result = registerSchema.safeParse(form);

    if (!result.success) {
      const fieldErrors: FormErrors = {};
      result.error.issues.forEach((e) => {
        const field = e.path[0] as keyof RegisterForm;
        fieldErrors[field] = e.message;
      });
      fieldErrors.password = fieldErrors.password;
      setErrors(fieldErrors);
      return;
    }

    await register(result.data);
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      style={{ backgroundColor: BACKGROUND }}
      behavior={"padding"}
      keyboardVerticalOffset={50}
    >
      <ScreenHeader
        onBack={() => router.push('/(auth)/login')}
        backLabel="Volver a iniciar sesión"
      />

      <ScrollView
        className="flex-grow"
        contentContainerClassName="px-6 pb-12"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View className="mb-7 mt-3">
          <View
            className="mb-4 self-start rounded-lg px-3 py-1"
            style={[brutalBox({ bg: FILLS.mint, offset: 3 }), { transform: [{ rotate: '-3deg' }] }]}
          >
            <Text className="text-sm font-nunito-black text-ink">
              Nuevo en Domus
            </Text>
          </View>
          <Text
            className="text-[34px] font-nunito-black leading-[42px] text-ink"
            accessibilityRole="header"
          >
            Crea tu cuenta
          </Text>
          <Text className="mt-1.5 text-[15px] font-nunito leading-6 text-ink-soft">
            Organiza tu hogar y repartan las tareas de forma justa.
          </Text>
        </View>

        {/* Global error */}
        {error && <Notice message={error} className="mb-4" />}

        <PublicLegalDocuments state={legal} />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: form.adult_confirmed }}
          accessibilityLabel="Declaro que tengo 18 años o más"
          onPress={() => setForm((prev) => ({ ...prev, adult_confirmed: !prev.adult_confirmed }))}
          className="mb-4 min-h-[48px] flex-row items-center gap-3"
        >
          <View className="h-7 w-7 items-center justify-center rounded-md" style={brutalBox({ bg: form.adult_confirmed ? FILLS.mint : '#FFFFFF', offset: 0 })}>
            <Text className="font-nunito-black text-ink">{form.adult_confirmed ? '✓' : ''}</Text>
          </View>
          <Text className="flex-1 text-base font-nunito-bold text-ink">Declaro que tengo 18 años o más</Text>
        </Pressable>

        {/* Nombre */}
        <InputField
          label="Nombre"
          placeholder="Ej. Juan"
          value={form.name}
          onChangeText={(v) => updateField('name', v)}
          autoCapitalize="words"
          error={errors.name}
        />

        {/* Apellido paterno */}
        <InputField
          label="Apellido paterno"
          placeholder="Ej. Pérez"
          value={form.paternal_surname}
          onChangeText={(v) => updateField('paternal_surname', v)}
          autoCapitalize="words"
          error={errors.paternal_surname}
        />

        {/* Apellido materno (opcional) */}
        <InputField
          label="Apellido materno"
          labelSuffix="(opcional)"
          placeholder="Ej. García"
          value={form.maternal_surname}
          onChangeText={(v) => updateField('maternal_surname', v)}
          autoCapitalize="words"
          error={errors.maternal_surname}
        />

        {/* Correo electrónico */}
        <InputField
          label="Correo electrónico"
          icon="mail-outline"
          placeholder="tu@email.com"
          value={form.email}
          onChangeText={(v) => updateField('email', v)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />

        {/* Contraseña */}
        <InputField
          label="Contraseña"
          icon="lock-closed-outline"
          rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
          onRightIconPress={() => setShowPassword((p) => !p)}
          placeholder="Mínimo 8 caracteres"
          value={form.password}
          onChangeText={(v) => updateField('password', v)}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          error={errors.password}
        />

        {/* Indicador de fuerza de contraseña */}
        {form.password.length > 0 && (
          <View
            className="-mt-1 mb-2"
            accessibilityLabel={`Seguridad de la contraseña: ${strengthInfo.label || 'muy débil'}`}
          >
            <View className="flex-row gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  className="h-3 flex-1 rounded-full"
                  style={{
                    backgroundColor:
                      i < strengthInfo.bars ? strengthInfo.color : '#FFFFFF',
                    borderWidth: 2,
                    borderColor: OUTLINE,
                  }}
                />
              ))}
            </View>
            <View className="mt-2 flex-row items-start justify-between gap-3">
              <Text className="flex-1 text-[13px] font-nunito text-ink-soft">
                Usa al menos 8 caracteres, números y símbolos.
              </Text>
              {strengthInfo.label ? (
                <Text
                  className="text-[13px] font-nunito-extrabold"
                  style={{ color: strengthInfo.text }}
                >
                  {strengthInfo.label}
                </Text>
              ) : null}
            </View>
          </View>
        )}

        {legal.documents && (!legal.documents.privacy.published || !legal.documents.terms.published) && (
          <Notice tone="info" message="El registro estará disponible cuando se publiquen ambos documentos." />
        )}

        {/* Submit */}
        <Button
          disabled={!form.adult_confirmed || !legal.documents?.privacy.published || !legal.documents.terms.published}
          label="Continuar"
          onPress={handleSubmit}
          loading={isLoading}
          className="mt-6"
        />

        {/* Login link */}
        <View className="mt-4 flex-row items-center justify-center">
          <Text className="text-[15px] font-nunito text-ink-soft">¿Ya tienes cuenta?</Text>
          <Pressable
            onPress={() => router.replace('/(auth)/login')}
            accessibilityRole="link"
            className="min-h-[44px] justify-center px-1.5"
          >
            <Text className="text-[15px] font-nunito-black text-brand-ink underline">
              Iniciar sesión
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
