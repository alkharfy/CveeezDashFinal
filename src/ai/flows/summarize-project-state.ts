
'use server';

/**
 * @fileOverview An AI agent that summarizes the current project state.
 *
 * - summarizeProjectState - A function that summarizes the project state.
 * - SummarizeProjectStateInput - The input type for the summarizeProjectState function.
 * - SummarizeProjectStateOutput - The return type for the summarizeProjectState function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeProjectStateInputSchema = z.object({
  taskData: z.string().describe('The JSON string of task objects.'),
});
export type SummarizeProjectStateInput = z.infer<
  typeof SummarizeProjectStateInputSchema
>;

const SummarizeProjectStateOutputSchema = z.object({
  summary: z.string().describe('A summary of the current project state.'),
});
export type SummarizeProjectStateOutput = z.infer<
  typeof SummarizeProjectStateOutputSchema
>;

export async function summarizeProjectState(
  input: SummarizeProjectStateInput
): Promise<SummarizeProjectStateOutput> {
  return summarizeProjectStateFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeProjectStatePrompt',
  input: {schema: SummarizeProjectStateInputSchema},
  output: {schema: SummarizeProjectStateOutputSchema},
  prompt: `You are an AI assistant helping project admins get up to speed.  The admin has provided you with a JSON array of tasks, and wants a summary of the current project state.

Tasks: {{{taskData}}}
`,
});

const summarizeProjectStateFlow = ai.defineFlow(
  {
    name: 'summarizeProjectStateFlow',
    inputSchema: SummarizeProjectStateInputSchema,
    outputSchema: SummarizeProjectStateOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
