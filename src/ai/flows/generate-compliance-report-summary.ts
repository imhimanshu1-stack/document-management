'use server';

/**
 * @fileOverview Generates a summary of compliance reports using AI.
 *
 * - generateComplianceReportSummary - A function that generates a summary of compliance reports.
 * - GenerateComplianceReportSummaryInput - The input type for the generateComplianceReportSummary function.
 * - GenerateComplianceReportSummaryOutput - The return type for the generateComplianceReportSummary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateComplianceReportSummaryInputSchema = z.object({
  reportText: z
    .string()
    .describe('The text of the compliance report to summarize.'),
});
export type GenerateComplianceReportSummaryInput = z.infer<
  typeof GenerateComplianceReportSummaryInputSchema
>;

const GenerateComplianceReportSummaryOutputSchema = z.object({
  summary: z.string().describe('The summary of the compliance report.'),
  keyFindings: z.string().describe('Key findings from the compliance report.'),
  potentialRisks: z
    .string()
    .describe('Potential risks identified in the compliance report.'),
  recommendedActions: z
    .string()
    .describe('Recommended actions based on the compliance report.'),
});
export type GenerateComplianceReportSummaryOutput = z.infer<
  typeof GenerateComplianceReportSummaryOutputSchema
>;

export async function generateComplianceReportSummary(
  input: GenerateComplianceReportSummaryInput
): Promise<GenerateComplianceReportSummaryOutput> {
  return generateComplianceReportSummaryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateComplianceReportSummaryPrompt',
  input: {schema: GenerateComplianceReportSummaryInputSchema},
  output: {schema: GenerateComplianceReportSummaryOutputSchema},
  prompt: `You are an AI expert in compliance. Your job is to summarize compliance reports, highlight key findings, potential risks, and recommended actions.

  Report: {{{reportText}}}

  Summary:
  {{output.summary}}

  Key Findings:
  {{output.keyFindings}}

  Potential Risks:
  {{output.potentialRisks}}

  Recommended Actions:
  {{output.recommendedActions}}`,
});

const generateComplianceReportSummaryFlow = ai.defineFlow(
  {
    name: 'generateComplianceReportSummaryFlow',
    inputSchema: GenerateComplianceReportSummaryInputSchema,
    outputSchema: GenerateComplianceReportSummaryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
