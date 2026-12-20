import type { Metadata } from "next";
import { MatchWizard } from "@/components/match/MatchWizard";

export const metadata: Metadata = {
    title: "Encuentra tu Psicólogo Ideal | Salumia",
    description:
        "Responde 3 preguntas rápidas sobre especialidad, horario y ubicación para recibir psicólogos verificados recomendados para ti.",
};

export default function MatchPage() {
    return <MatchWizard isDashboard={false} />;
}
