/**
 * Date formatting utilities for the application
 * Ensures dates are displayed consistently without timestamps
 */

import { format, parseISO, isValid } from 'date-fns';

/**
 * Formats a date to display format (e.g., "17 Dec 2025")
 * Removes timestamp and shows only the date
 * @param date - Date string or Date object
 * @returns Formatted date string (e.g., "17 Dec 2025")
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'N/A';
  
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    
    if (!isValid(dateObj)) return 'Invalid Date';
    
    return format(dateObj, 'dd MMM yyyy');
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid Date';
  }
}

/**
 * Formats a date to short format (e.g., "17/12/2025")
 * @param date - Date string or Date object
 * @returns Formatted date string (e.g., "17/12/2025")
 */
export function formatDateShort(date: string | Date | null | undefined): string {
  if (!date) return 'N/A';
  
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    
    if (!isValid(dateObj)) return 'Invalid Date';
    
    return format(dateObj, 'dd/MM/yyyy');
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid Date';
  }
}

/**
 * Formats a date to ISO format for database storage (YYYY-MM-DD)
 * @param date - Date string or Date object
 * @returns ISO date string (e.g., "2025-12-17")
 */
export function formatDateISO(date: string | Date | null | undefined): string {
  if (!date) return '';
  
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    
    if (!isValid(dateObj)) return '';
    
    return format(dateObj, 'yyyy-MM-dd');
  } catch (error) {
    console.error('Error formatting date to ISO:', error);
    return '';
  }
}

/**
 * Formats a date for display in forms (e.g., "2025-12-17")
 * @param date - Date string or Date object  
 * @returns Date string for input fields
 */
export function formatDateForInput(date: string | Date | null | undefined): string {
  return formatDateISO(date);
}

/**
 * Strips time from a date string or Date object
 * Returns only the date part without hours, minutes, seconds
 * @param date - Date string or Date object
 * @returns Date object with time set to 00:00:00
 */
export function stripTime(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  dateObj.setHours(0, 0, 0, 0);
  return dateObj;
}
