import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, View } from "react-native";

import { DocumentLoadState, LegalDocumentText } from "@/components/auth/legal-documents";
import { ScreenHeader } from "@/components/ui/screen-header";
import { useLegalDocuments } from "@/hooks/use-legal-documents";

export default function LegalDocumentScreen() {
	const { id } = useLocalSearchParams<{ id?: string }>();
	const router = useRouter();
	const state = useLegalDocuments();

	if (id !== "privacy" && id !== "terms") return <Redirect href="/(auth)/login" />;

	return (
		<View className="flex-1">
			<ScreenHeader onBack={() => router.canGoBack() ? router.back() : router.replace("/(auth)/login")} />
			<ScrollView contentContainerClassName="px-6 pb-8 pt-3">
				{state.documents ? <LegalDocumentText document={state.documents[id]} /> : <DocumentLoadState {...state} />}
			</ScrollView>
		</View>
	);
}
