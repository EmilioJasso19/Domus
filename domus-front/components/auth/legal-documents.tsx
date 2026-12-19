import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import type { LegalDocument } from "@/api/legal";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { useLegalDocuments } from "@/hooks/use-legal-documents";

export function LegalDocumentText({ document }: { document: LegalDocument }) {
	return (
		<View className="gap-5">
			<Text accessibilityRole="header" className="font-nunito-black text-2xl text-ink">
				{document.title}
			</Text>
			<Text selectable className="font-nunito-semibold text-base leading-6 text-ink">{document.contact}</Text>
			{!document.published && (
				<Notice tone="info" message="Este documento está en preparación. Podrás aceptarlo cuando se publique." />
			)}
			{document.summary && <Text selectable className="font-nunito text-base leading-6 text-ink">{document.summary}</Text>}
			{document.sections.map(({ heading, text }) => (
				<View key={heading} className="gap-2">
					<Text accessibilityRole="header" className="font-nunito-extrabold text-lg text-ink">{heading}</Text>
					<Text selectable className="font-nunito text-base leading-6 text-ink">{text}</Text>
				</View>
			))}
		</View>
	);
}

export function DocumentLoadState({ failed, reload }: { failed: boolean; reload: () => void }) {
	return failed ? (
		<View className="gap-2">
			<Notice message="No pudimos cargar los documentos. Revisa tu conexión." />
			<Button label="Volver a cargar" variant="secondary" onPress={reload} />
		</View>
	) : <Text accessibilityLiveRegion="polite" className="font-nunito text-base text-ink">Cargando documentos…</Text>;
}

export function PublicLegalDocuments({ state }: {
	state: ReturnType<typeof useLegalDocuments>;
}) {
	const { documents } = state;
	if (!documents) return <DocumentLoadState {...state} />;
	return (
		<View className="my-3 gap-1">
			<Text accessibilityRole="header" className="font-nunito-bold text-base text-ink">Aviso de privacidad simplificado</Text>
			<Text selectable className="font-nunito text-[15px] leading-5 text-ink">Responsable: {documents.privacy.contact}</Text>
			<Text selectable className="font-nunito text-[15px] leading-5 text-ink">{documents.privacy.summary}</Text>
			<View className="flex-row flex-wrap gap-x-4">
				{([
					["privacy", "Leer el aviso completo"],
					["terms", "Términos y condiciones"],
				] as const).map(([id, label]) => (
					<Link key={id} href={{ pathname: "/(auth)/legal-document", params: { id } }} asChild>
						<Pressable accessibilityRole="link" className="min-h-[44px] justify-center">
							<Text className="font-nunito-bold text-[15px] text-brand-ink underline">{label}</Text>
						</Pressable>
					</Link>
				))}
			</View>
		</View>
	);
}
