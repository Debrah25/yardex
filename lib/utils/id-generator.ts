/**
 * ID Generation Utilities
 * Generates shorter, more user-friendly IDs for tickets and references
 */

/**
 * Generate a short ticket ID
 * Format: YYMMDDxxxx (e.g., 260128A1B2)
 * - YYMMDD: Date
 * - xxxx: Random alphanumeric (4 chars)
 */
export function generateShortTicketId(): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  
  // Generate 4 random alphanumeric characters (uppercase)
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude confusing chars like 0, O, 1, I
  let random = '';
  for (let i = 0; i < 4; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return `${year}${month}${day}${random}`;
}

/**
 * Generate a short booking reference
 * Format: BKxxxxxx (e.g., BK2A3B4C)
 * - BK: Prefix
 * - xxxxxx: Random alphanumeric (6 chars)
 */
export function generateShortBookingReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let random = '';
  for (let i = 0; i < 6; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return `BK${random}`;
}

/**
 * Generate a short payment reference
 * Format: PAYxxxxxx (e.g., PAY2A3B4C)
 */
export function generateShortPaymentReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let random = '';
  for (let i = 0; i < 6; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return `PAY${random}`;
}
