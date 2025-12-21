'use server';

/**
 * @fileOverview A flow to suggest due dates for uploaded documents based on their content.
 *
 * - suggestDueDate - A function that suggests due dates for a document.
 * - SuggestDueDateInput - The input type for the suggestDueDate function.
 * - SuggestDueDateOutput - The return type for the suggestDueDate function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestDueDateInputSchema = z.object({
  documentText: z
    .string()
    .describe('The text content of the document for which to suggest a due date.'),
});
export type SuggestDueDateInput = z.infer<typeof SuggestDueDateInputSchema>;

const SuggestDueDateOutputSchema = z.object({
  suggestedDueDate: z
    .string()
    .describe(
      'The suggested due date for the document, formatted as YYYY-MM-DD.'
    ),
  reasoning: z
    .string()
    .describe(
      'The reasoning behind the suggested due date, including identified clauses and regulations.'
    ),
});
export type SuggestDueDateOutput = z.infer<typeof SuggestDueDateOutputSchema>;

export async function suggestDueDate(
  input: SuggestDueDateInput
): Promise<SuggestDueDateOutput> {
  return suggestDueDateFlow(input);
}

const suggestDueDatePrompt = ai.definePrompt({
  name: 'suggestDueDatePrompt',
  input: {schema: SuggestDueDateInputSchema},
  output: {schema: SuggestDueDateOutputSchema},
  prompt: `You are an expert tax advisor. Analyze the following document text and suggest a due date in YYYY-MM-DD format. Provide the reasoning behind your suggestion, including any identified clauses and regulations. If no due date can be determined return null. 

Document Text:
{{{documentText}}}`,config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_ONLY_HIGH',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_LOW_AND_ABOVE',
      },
    ],
  },
});

const suggestDueDateFlow = ai.defineFlow(
  {
    name: 'suggestDueDateFlow',
    inputSchema: SuggestDueDateInputSchema,
    outputSchema: SuggestDueDateOutputSchema,
  },
  async input => {
    const {output} = await suggestDueDatePrompt(input);
    return output!;
  }
);
