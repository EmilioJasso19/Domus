import api from "@/api/axios";

export type DocumentId = "privacy" | "terms";

export interface LegalDocument {
	title: string;
	contact: string;
	published: boolean;
	version: string;
	summary?: string;
	sections: { heading: string; text: string }[];
}

export type LegalDocuments = Record<DocumentId, LegalDocument>;

export interface LegalStatus {
	pending_document: DocumentId | null;
}

export async function getLegalDocuments() {
	const { data } = await api.get<LegalDocuments>("/legal/documents", { timeout: 12000 });
	return data;
}

export async function getLegalStatus() {
	const { data } = await api.get<LegalStatus>("/legal/status", { timeout: 12000 });
	return data;
}

export async function acceptLegalDocument(document: DocumentId, version: string) {
	const { data } = await api.post<LegalStatus>("/legal/acceptances", { document, version }, { timeout: 12000 });
	return data;
}
