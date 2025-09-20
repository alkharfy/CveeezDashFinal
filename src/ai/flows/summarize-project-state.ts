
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
  prompt: `You are a helpful AI assistant tasked with providing a quick, actionable summary for a project admin.
Based on the task data provided, generate a concise, 3-sentence summary that highlights key statistics and suggests the most critical next step.

Your summary should:
1.  Start with a brief overview, mentioning the total number of tasks and how many are currently in progress.
2.  Specifically call out the number of overdue tasks to highlight urgency.
3.  Conclude with a clear, single recommendation for the admin's next action (e.g., "focus on overdue tasks," "review newly assigned tasks").
4.  Use Markdown for formatting if you need to list something.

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

    