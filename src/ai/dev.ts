'use server';

import { config } from 'dotenv';
config();

import '@/ai/flows/extract-document-metadata.ts';
import '@/ai/flows/generate-compliance-report-summary.ts';
import '@/ai/flows/suggest-due-date.ts';
import '@/ai/flows/send-email-notifications.ts';
import '@/ai/flows/send-invitation-email.ts';
import '@/ai/flows/send-test-email.ts';
import '@/ai/flows/send-password-reset-email.ts';
import '@/ai/flows/translate-text.ts';
