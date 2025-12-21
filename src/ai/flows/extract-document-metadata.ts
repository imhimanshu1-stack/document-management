'use server';

/**
 * @fileOverview A document metadata extraction AI agent.
 *
 * - extractDocumentMetadata - A function that handles the document metadata extraction process.
 * - ExtractDocumentMetadataInput - The input type for the extractDocumentMetadata function.
 * - ExtractDocumentMetadataOutput - The return type for the extractDocumentMetadata function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractDocumentMetadataInputSchema = z.object({
  documentDataUri: z
    .string()
    .describe(
      "The document, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  fileName: z.string().optional().describe("The original filename of the document for fallback processing"),
});
export type ExtractDocumentMetadataInput = z.infer<typeof ExtractDocumentMetadataInputSchema>;

const ExtractDocumentMetadataOutputSchema = z.object({
  documentType: z.string().describe('El tipo de documento (ej., formulario de impuestos, factura, contrato).'),
  relevantDates: z.array(z.string()).describe('Una lista de fechas relevantes encontradas en el documento.'),
  involvedParties: z.array(z.string()).describe('Una lista de las partes involucradas mencionadas en el documento.'),
  contentSummary: z.string().describe('Un resumen del contenido general del documento que incluya un plan de acción sugerido, todo en español.'),
  authority: z.string().describe('La autoridad emisora del documento (ej., SRI, Municipio).'),
  possibleDueDates: z.array(z.string()).describe('Posibles fechas de vencimiento extraídas del documento.'),
  trackingId: z.string().optional().describe('El ID de seguimiento o número de procedimiento oficial del documento (ej., OF-SRI-2024-001234).'),
  company: z.enum(['ECSA', 'EXSA', 'HCSA', 'PCSA', 'MMSA', 'Otra']).describe('La empresa principal a la que se refiere el documento.'),
});
export type ExtractDocumentMetadataOutput = z.infer<typeof ExtractDocumentMetadataOutputSchema>;

export async function extractDocumentMetadata(input: ExtractDocumentMetadataInput): Promise<ExtractDocumentMetadataOutput> {
  // Check MIME type compatibility with Google AI
  const mimeTypeMatch = input.documentDataUri.match(/^data:([^;]+);base64,/);
  const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : '';
  
  // Google AI supports: PDF, images (PNG, JPEG, GIF, WebP)
  const supportedMimes = ['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp'];
  
  if (!supportedMimes.includes(mimeType)) {
    // For unsupported file types, return basic metadata based on filename
    const fileName = input.fileName || 'documento';
    console.warn(`Unsupported MIME type ${mimeType}. Falling back to basic metadata extraction.`);
    
    return {
      documentType: 'Documento fiscal',
      relevantDates: [],
      involvedParties: [],
      contentSummary: `Documento ${fileName} cargado. Requiere revisión manual para extraer información específica.`,
      authority: 'Otro',
      possibleDueDates: [],
      trackingId: undefined,
      company: 'Otra'
    };
  }
  
  return extractDocumentMetadataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractDocumentMetadataPrompt',
  input: {schema: ExtractDocumentMetadataInputSchema},
  output: {schema: ExtractDocumentMetadataOutputSchema},
  prompt: `Eres un asistente administrativo experto en extraer metadatos de documentos fiscales y de cumplimiento. Tu tarea es analizar el documento y devolver la información solicitada.

  Analiza el documento y extrae la siguiente información:
  - documentType: El tipo de documento (ej., formulario de impuestos, factura, contrato).
  - relevantDates: Una lista de fechas relevantes encontradas en el documento.
  - involvedParties: Una lista de las partes involucradas mencionadas en el documento.
  - contentSummary: Un resumen del contenido general del documento que incluya un plan de acción sugerido, siempre en español.
  - authority: La autoridad emisora del documento (ej., SRI, Municipio).
  - possibleDueDates: Posibles fechas de vencimiento extraídas del documento.
  - trackingId: El ID de seguimiento o número de procedimiento oficial del documento (ej., OF-SRI-2024-001234).
  - company: La empresa principal a la que se refiere el documento. Utiliza el siguiente mapeo y no se requiere una coincidencia exacta:
    - 'Ecuacorriente SA' -> ECSA
    - 'PUERTOCOBRE SA' -> PCSA
    - 'EXPLORCOBRES SA' -> EXSA
    - 'MIDASMINE SA' -> MMSA
    - 'HIDROCRUZ SA' -> HCSA
    Si no puedes identificar una de estas empresas, utiliza 'Otra'.

  Aquí están los datos del documento:
  {{media url=documentDataUri}}
  `,
});

const extractDocumentMetadataFlow = ai.defineFlow(
  {
    name: 'extractDocumentMetadataFlow',
    inputSchema: ExtractDocumentMetadataInputSchema,
    outputSchema: ExtractDocumentMetadataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
