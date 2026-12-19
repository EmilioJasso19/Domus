import { isAxiosError } from "axios";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { acceptLegalDocument, getLegalStatus } from "@/api/legal";
import { DocumentLoadState, LegalDocumentText } from "@/components/auth/legal-documents";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useLegalDocuments } from "@/hooks/use-legal-documents";
import { useAuthStore } from "@/store/auth-store";

export default function LegalReviewScreen() {
	const { pendingDocument, applyLegalStatus, logout } = useAuthStore();
	const state = useLegalDocuments();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const document = pendingDocument && state.documents?.[pendingDocument];

	async function accept() {
		if (!pendingDocument || !document?.published || busy) return;
		setBusy(true);
		setError("");
		try {
			const status = await acceptLegalDocument(pendingDocument, document.version);
			await applyLegalStatus(status);
		} catch (err) {
			if (isAxiosError(err) && err.response?.status === 409) {
				state.reload();
				setError("El documento cambió. Revisa la versión vigente.");
				try {
					await applyLegalStatus(await getLegalStatus());
				} catch {
					setError("No pudimos verificar tu aceptación. Vuelve a intentarlo.");
				}
			} else {
				setError("No pudimos confirmar la aceptación. Comprueba tu conexión y vuelve a intentarlo.");
			}
		} finally {
			setBusy(false);
		}
	}

	async function leave() {
		setBusy(true);
		try { await logout(); } finally { setBusy(false); }
	}

	return (
		<ScrollView key={pendingDocument} contentContainerClassName="gap-6 px-6 py-8">
			{document ? <LegalDocumentText document={document} /> : <DocumentLoadState {...state} />}
			{error && <Notice message={error} />}
			<View className="gap-3">
				{document?.published && (
					<Button label={pendingDocument === "privacy" ? "Acepto el aviso de privacidad" : "Tengo 18 años o más y acepto los términos"}
						onPress={accept} loading={busy} />
				)}
				<Button label="Salir sin aceptar" variant="secondary" onPress={leave} disabled={busy} />
			</View>
		</ScrollView>
	);
}
