import { useEffect, useState } from "react";

import { getLegalDocuments, type LegalDocuments } from "@/api/legal";

export function useLegalDocuments() {
	const [documents, setDocuments] = useState<LegalDocuments | null>(null);
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		let active = true;
		getLegalDocuments().then(
			(result) => { if (active) setDocuments(result); },
			() => { if (active) setFailed(true); },
		);
		return () => { active = false; };
	}, [attempt]);

	function reload() {
		setDocuments(null);
		setFailed(false);
		setAttempt((n) => n + 1);
	}

	return { documents, failed, reload };
}
