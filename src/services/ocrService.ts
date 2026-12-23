import { addDaysISO, todayISO } from '../utils/compliance';

export interface OcrSuggestion {
  suggestedTitle?: string;
  suggestedIssuer?: string;
  suggestedIssueDate: string;
  suggestedDueDate: string;
  confidence: number;
  summary: string;
}

/**
 * Isolated helper prepared for future OCR / Vision AI integration.
 * To wire production OCR, replace the simulated timeout below with a fetch()
 * call to a Supabase Edge Function (e.g. `/functions/v1/parse-document`)
 * sending the file as multipart/form-data or a signed Storage URL.
 */
export async function extractDocumentSuggestions(file: File): Promise<OcrSuggestion> {
  // Simulate latency of a lightweight OCR pass
  await new Promise((resolve) => setTimeout(resolve, 680));

  const nameLower = file.name.toLowerCase();
  const today = todayISO();

  if (/vtv|rto|verif|tecnic/.test(nameLower)) {
    return {
      suggestedTitle: 'VTV / Revisión Técnica Obligatoria',
      suggestedIssuer: 'Planta Verificadora RTO / CENT',
      suggestedIssueDate: today,
      suggestedDueDate: addDaysISO(today, 365),
      confidence: 0.91,
      summary: 'Se detectó comprobante de verificación vehicular con vigencia anual sugerida.',
    };
  }

  if (/art|nomina|seguro|poliza|caucion|rc/.test(nameLower)) {
    return {
      suggestedTitle: 'Póliza / Certificado de Cobertura',
      suggestedIssuer: 'Compañía Aseguradora',
      suggestedIssueDate: today,
      suggestedDueDate: addDaysISO(today, 30),
      confidence: 0.87,
      summary: 'Se identificó certificado de cobertura o póliza. Revisá si la vigencia es mensual o anual.',
    };
  }

  if (/hab|muni|senasa|srt|matafuego|extintor/.test(nameLower)) {
    return {
      suggestedTitle: 'Habilitación / Certificado de Seguridad',
      suggestedIssuer: 'Organismo Municipal / Certificador',
      suggestedIssueDate: today,
      suggestedDueDate: addDaysISO(today, 365),
      confidence: 0.84,
      summary: 'Documento de habilitación detectado. Se sugiere revisar el vencimiento en el pie del certificado.',
    };
  }

  if (/contr|alquil|licen|saas|tms/.test(nameLower)) {
    return {
      suggestedTitle: 'Contrato de Servicio / Alquiler',
      suggestedIssuer: 'Proveedor Contractual',
      suggestedIssueDate: today,
      suggestedDueDate: addDaysISO(today, 365),
      confidence: 0.82,
      summary: 'Se sugiere verificar la cláusula de renovación automática y los días de preaviso.',
    };
  }

  return {
    suggestedIssuer: 'Emisor no identificado (completar)',
    suggestedIssueDate: today,
    suggestedDueDate: addDaysISO(today, 180),
    confidence: 0.68,
    summary: 'Lectura básica completada. Validá y editá las fechas sugeridas antes de guardar.',
  };
}
