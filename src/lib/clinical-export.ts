import { ServiceAttentionRecord, EvolutionNote } from "@/services/clinical-history.service";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export interface ClinicalExportData {
    patient: {
        id: number;
        fullName: string;
        documentNumber?: string;
        email?: string;
        phone?: string;
        gender?: string;
        birthDate?: string;
        city?: string;
        address?: string;
        occupation?: string;
        emergencyContact?: string;
    };
    psychologist?: {
        fullName?: string;
        documentNumber?: string;
        specialization?: string;
    } | null;
    historyData?: any;
    serviceRecord?: ServiceAttentionRecord | null;
    evolutionNotes?: EvolutionNote[];
    options: {
        includeHistory: boolean;
        includeServiceRecord: boolean;
        includeEvolutionNotes: boolean;
    };
}

export function printClinicalDocument(data: ClinicalExportData) {
    const { patient, psychologist, historyData, serviceRecord, evolutionNotes = [], options } = data;

    const printDate = format(new Date(), "dd 'de' MMMM, yyyy - HH:mm", { locale: es });
    const docId = `EXP-${patient.id}-${format(new Date(), "yyyyMMdd")}`;

    const renderField = (label: string, value: any) => `
        <div style="margin-bottom: 8px;">
            <span style="font-weight: 700; font-size: 11px; text-transform: uppercase; color: #555; display: block;">${label}</span>
            <div style="font-size: 13px; color: #111; margin-top: 2px; line-height: 1.4; white-space: pre-wrap;">${value || "No registrado / Sin hallazgos"}</div>
        </div>
    `;

    const htmlContent = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <title>Expediente Clínico - ${patient.fullName}</title>
        <style>
            @page {
                size: letter;
                margin: 15mm;
            }
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                color: #1a1a1a;
                background: #fff;
                margin: 0;
                padding: 10px;
                font-size: 12px;
                line-height: 1.4;
            }
            .header-table {
                width: 100%;
                border-bottom: 2px solid #0284c7;
                padding-bottom: 12px;
                margin-bottom: 16px;
            }
            .header-title {
                font-size: 20px;
                font-weight: 800;
                color: #0369a1;
                margin: 0;
                text-transform: uppercase;
                letter-spacing: -0.5px;
            }
            .header-sub {
                font-size: 11px;
                color: #64748b;
                margin-top: 3px;
            }
            .meta-box {
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                padding: 10px 14px;
                margin-bottom: 16px;
            }
            .meta-grid {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
            }
            .section-card {
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                margin-bottom: 16px;
                overflow: hidden;
                page-break-inside: avoid;
            }
            .section-header {
                background: #f1f5f9;
                padding: 8px 12px;
                font-size: 13px;
                font-weight: 800;
                color: #0f172a;
                border-bottom: 1px solid #cbd5e1;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            .section-body {
                padding: 12px;
            }
            .grid-2 {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 12px;
            }
            .grid-3 {
                display: grid;
                grid-template-columns: 1fr 1fr 1fr;
                gap: 10px;
            }
            .evolution-card {
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                padding: 10px 12px;
                margin-bottom: 12px;
                background: #ffffff;
                page-break-inside: avoid;
            }
            .evolution-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 1px dashed #cbd5e1;
                padding-bottom: 6px;
                margin-bottom: 8px;
            }
            .badge {
                display: inline-block;
                background: #e0f2fe;
                color: #0369a1;
                font-weight: 700;
                padding: 2px 8px;
                border-radius: 12px;
                font-size: 10px;
            }
            .footer-legal {
                margin-top: 24px;
                padding-top: 12px;
                border-top: 1px solid #cbd5e1;
                font-size: 10px;
                color: #64748b;
                text-align: justify;
                page-break-inside: avoid;
            }
            .signature-area {
                margin-top: 35px;
                display: flex;
                justify-content: flex-end;
                page-break-inside: avoid;
            }
            .signature-line {
                width: 260px;
                border-top: 1px solid #334155;
                text-align: center;
                padding-top: 4px;
                font-size: 11px;
                font-weight: 700;
                color: #1e293b;
            }
            @media print {
                body { padding: 0; }
                .no-print { display: none !important; }
            }
        </style>
    </head>
    <body>
        <!-- CABECERA INSTITUCIONAL -->
        <table class="header-table">
            <tr>
                <td>
                    <h1 class="header-title">TelePsy • Historia Clínica y Expediente de Atención</h1>
                    <div class="header-sub">Plataforma Profesional de Atención Psicológica y Salud Mental Digital</div>
                </td>
                <td style="text-align: right; vertical-align: top;">
                    <div style="font-weight: 800; font-size: 12px; color: #0369a1;">EXPEDIENTE: ${docId}</div>
                    <div style="font-size: 10px; color: #64748b; margin-top: 2px;">Fecha de emisión: ${printDate}</div>
                </td>
            </tr>
        </table>

        <!-- DATOS DEL PACIENTE Y PROFESIONAL -->
        <div class="meta-box">
            <div class="meta-grid">
                <div><strong>Paciente:</strong> ${patient.fullName}</div>
                <div><strong>Identificación:</strong> ${patient.documentNumber || "No registrada"}</div>
                <div><strong>ID Paciente:</strong> #${patient.id}</div>
                <div><strong>Fecha Nacimiento:</strong> ${patient.birthDate ? format(new Date(patient.birthDate), "dd/MM/yyyy") : "No registrada"}</div>
                <div><strong>Género:</strong> ${patient.gender || "No registrado"}</div>
                <div><strong>Ocupación:</strong> ${patient.occupation || "No registrada"}</div>
                <div><strong>Teléfono:</strong> ${patient.phone || "No registrado"}</div>
                <div><strong>Email:</strong> ${patient.email || "No registrado"}</div>
                <div><strong>Ciudad / Dirección:</strong> ${patient.city || "Colombia"} ${patient.address ? `• ${patient.address}` : ""}</div>
                <div><strong>Contacto Emergencia:</strong> ${patient.emergencyContact || "No registrado"}</div>
                <div><strong>Profesional a Cargo:</strong> ${psychologist?.fullName || "Psicólogo Asignado"}</div>
                <div><strong>Registro / T.P.:</strong> ${psychologist?.documentNumber || "En trámite"}</div>
            </div>
        </div>

        <!-- NIVEL 1: HOJA DE VIDA / HISTORIA CLÍNICA GENERAL -->
        ${options.includeHistory && historyData ? `
            <div class="section-card">
                <div class="section-header">1. Expediente General del Paciente (Historia Clínica Base / Hoja de Vida)</div>
                <div class="section-body">
                    <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 12px; text-transform: uppercase;">Salud Mental Personal y Familiar</h4>
                    <div class="grid-3">
                        ${renderField("Discapacidad Cognitiva", historyData.cognitiveDisability)}
                        ${renderField("Epilepsia", historyData.epilepsy)}
                        ${renderField("Enfermedades Hereditarias", historyData.hereditaryFamilyDiseases)}
                        ${renderField("Consumo Sustancias SPA", historyData.psychoactiveSubstanceConsumption)}
                        ${renderField("Consumo Alcohol", historyData.alcoholConsumption)}
                        ${renderField("Diagnósticos Previos", historyData.mentalHealthDiagnosis)}
                        ${renderField("Intentos de Suicidio", historyData.suicideAttempts)}
                        ${renderField("Eventos Traumáticos", historyData.traumaticEvents)}
                        ${renderField("Medicación Actual", historyData.isMedicated)}
                        ${renderField("Antecedentes Autolesión", historyData.selfHarmHistory)}
                        ${renderField("Hospitalizaciones Psiquiátricas", historyData.psychiatricHospitalizations)}
                        ${renderField("Observaciones Generales", historyData.mentalHealthObservations)}
                    </div>

                    <div style="margin-top: 12px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
                        <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 12px; text-transform: uppercase;">Historia Académica</h4>
                        <div class="grid-3">
                            ${renderField("Edad de Ingreso Escolar", historyData.schoolEntryAge)}
                            ${renderField("Adaptación Inicial", historyData.initialAdaptation)}
                            ${renderField("Rendimiento Académico", historyData.academicPerformance)}
                            ${renderField("Años Repetidos", historyData.lostYears)}
                            ${renderField("Grado Actual", historyData.currentGrade)}
                            ${renderField("Materias Facilidad/Dificultad", historyData.easyAndDifficultSubjects)}
                            ${renderField("Tiempo Diario de Estudio", historyData.dailyStudyTimeHours ? `${historyData.dailyStudyTimeHours} horas` : "")}
                        </div>
                    </div>

                    <div style="margin-top: 12px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
                        <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 12px; text-transform: uppercase;">Desarrollo Psicosexual</h4>
                        <div class="grid-3">
                            ${renderField("Edad de Desarrollo", historyData.developmentAge)}
                            ${renderField("Identidad Sexual", historyData.sexualIdentity)}
                            ${renderField("Orientación Sexual", historyData.sexualOrientation)}
                            ${renderField("Edad Inicio Relaciones", historyData.ageOfFirstSexualIntercourse)}
                            ${renderField("Métodos Planificación", historyData.familyPlanningMethodsUse)}
                            ${renderField("Antecedentes Abuso Sexual", historyData.hasBeenSexuallyAbused)}
                            ${renderField("Enfermedades Transmisión Sexual", historyData.sexuallyTransmittedDiseases)}
                            ${renderField("Maternidad / Paternidad Temprana", historyData.teenageParent)}
                        </div>
                    </div>
                </div>
            </div>
        ` : ''}

        <!-- NIVEL 2: REGISTRO DE ATENCIÓN Y VALORACIÓN INICIAL POR SERVICIO -->
        ${options.includeServiceRecord && serviceRecord ? `
            <div class="section-card">
                <div class="section-header">
                    2. Registro de Atención Inicial • Servicio: ${serviceRecord.therapyName} (Estado: ${serviceRecord.status})
                </div>
                <div class="section-body">
                    <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 12px; text-transform: uppercase;">Examen Físico / Signos Somáticos</h4>
                    <div class="grid-3">
                        ${renderField("Laceraciones", serviceRecord.physicalExam?.lacerations)}
                        ${renderField("Hematomas", serviceRecord.physicalExam?.hematomas)}
                        ${renderField("Quemaduras", serviceRecord.physicalExam?.burns)}
                        ${renderField("Cicatrices", serviceRecord.physicalExam?.scars)}
                        ${renderField("Fracturas", serviceRecord.physicalExam?.fractures)}
                        ${renderField("Observaciones Somáticas", serviceRecord.physicalExam?.physicalObservations)}
                    </div>

                    <div style="margin-top: 12px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
                        <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 12px; text-transform: uppercase;">Factores Relacionados de Conducta</h4>
                        <div class="grid-2">
                            ${renderField("Entorno Familiar", serviceRecord.relatedFactors?.familyEnvironmentRelated)}
                            ${renderField("Entorno Social", serviceRecord.relatedFactors?.socialEnvironmentRelated)}
                            ${renderField("Entorno Académico / Laboral", serviceRecord.relatedFactors?.academicEnvironmentRelated)}
                            ${renderField("Características Individuales", serviceRecord.relatedFactors?.individualCharacteristicsRelated)}
                        </div>
                    </div>

                    <div style="margin-top: 12px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
                        <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 12px; text-transform: uppercase;">Examen del Estado Mental Completo</h4>
                        <div class="grid-3">
                            ${renderField("Nivel de Conciencia", serviceRecord.mentalStateExam?.consciousnessLevel)}
                            ${renderField("Atención", serviceRecord.mentalStateExam?.attention)}
                            ${renderField("Sensopercepción", serviceRecord.mentalStateExam?.sensoryPerception)}
                            ${renderField("Afecto", serviceRecord.mentalStateExam?.affect)}
                            ${renderField("Lenguaje", serviceRecord.mentalStateExam?.language)}
                            ${renderField("Orientación", serviceRecord.mentalStateExam?.orientation)}
                            ${renderField("Sueño", serviceRecord.mentalStateExam?.sleep)}
                            ${renderField("Pensamiento", serviceRecord.mentalStateExam?.thought)}
                            ${renderField("Conducta Motora", serviceRecord.mentalStateExam?.motorConduct)}
                            ${renderField("Memoria", serviceRecord.mentalStateExam?.memory)}
                            ${renderField("Patrón Alimentario", serviceRecord.mentalStateExam?.feedingPattern)}
                            ${renderField("Inteligencia", serviceRecord.mentalStateExam?.intelligence)}
                            ${renderField("Nivel de Raciocinio", serviceRecord.mentalStateExam?.reasoningLevel)}
                            ${renderField("Postura y Actitud", serviceRecord.mentalStateExam?.postureAndAttitude)}
                        </div>
                    </div>

                    <div style="margin-top: 12px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
                        <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 12px; text-transform: uppercase;">Concepto Psicológico de Ingreso</h4>
                        <div class="grid-2">
                            ${renderField("Análisis del Caso", serviceRecord.initialConcept?.analysis)}
                            ${renderField("Diagnóstico Principal (CIE)", serviceRecord.initialConcept?.mainDiagnosis)}
                            ${renderField("Plan General de Tratamiento", serviceRecord.initialConcept?.treatmentPlan)}
                            ${renderField("Objetivos Terapéuticos", serviceRecord.initialConcept?.objectives)}
                            ${renderField("Recomendaciones", serviceRecord.initialConcept?.recommendations)}
                            ${renderField("Hitos y Compromisos Acordados", serviceRecord.initialConcept?.commitments)}
                        </div>
                    </div>
                </div>
            </div>
        ` : ''}

        <!-- NIVEL 3: NOTAS DE EVOLUCIÓN -->
        ${options.includeEvolutionNotes ? `
            <div class="section-card">
                <div class="section-header">
                    3. Bitácora de Notas de Evolución • ${evolutionNotes.length} Sesión(es) Registrada(s)
                </div>
                <div class="section-body">
                    ${evolutionNotes.length === 0 ? `
                        <p style="color: #64748b; font-style: italic;">No hay notas de evolución registradas para este servicio.</p>
                    ` : evolutionNotes.map(n => `
                        <div class="evolution-card">
                            <div class="evolution-header">
                                <span style="font-weight: 800; font-size: 13px; color: #0f172a;">Sesión #${n.sessionNumber}</span>
                                <div>
                                    <span class="badge">${n.date ? format(new Date(n.date), "dd/MM/yyyy HH:mm") : "Fecha no registrada"}</span>
                                    ${n.professionalSignature ? `<span style="font-size: 10px; color: #64748b; margin-left: 8px;">Firma: ${n.professionalSignature}</span>` : ''}
                                </div>
                            </div>
                            <div>
                                ${renderField("1. Observaciones de la Sesión (Subjetivo)", n.reasonForSession)}
                            </div>
                            <div class="grid-2" style="margin-top: 6px;">
                                ${renderField("2. Intervenciones y Técnicas Aplicadas", n.interventions)}
                                ${n.focusedMentalExam ? renderField("3. Examen Mental Focalizado", n.focusedMentalExam) : ''}
                                ${renderField("4. Apreciación Clínica / Evolución", n.evolution)}
                                ${n.therapeuticPlan ? renderField("5. Tareas y Compromisos en Casa", n.therapeuticPlan) : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}

        <!-- CIERRE Y CONSTANCIA LEGAL -->
        <div class="footer-legal">
            <strong>AVISO DE CONFIDENCIALIDAD Y CUSTODIA LEGAL:</strong> La presente historia clínica y sus anexos contienen datos sensibles sujetos a reserva legal, secreto profesional y protección especial conforme a la Ley 1090 de 2006 (Código Deontológico del Psicólogo en Colombia) y la Resolución 1995 de 1999 del Ministerio de Salud. Su divulgación no autorizada está prohibida por la ley.
        </div>

        <div class="signature-area">
            <div class="signature-line">
                ${psychologist?.fullName || "Profesional de Psicología"}<br>
                <span style="font-size: 10px; font-weight: normal; color: #64748b;">
                    ${psychologist?.documentNumber ? `T.P. / C.C. ${psychologist.documentNumber} • ` : ""}${psychologist?.specialization || "Psicólogo Clínico"}
                </span>
            </div>
        </div>

        <script>
            window.onload = function() {
                setTimeout(function() {
                    window.print();
                }, 300);
            };
        </script>
    </body>
    </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(htmlContent);
        printWindow.document.close();
    } else {
        alert("La ventana emergente de impresión fue bloqueada por el navegador. Por favor permite las ventanas emergentes para descargar o imprimir el expediente.");
    }
}
