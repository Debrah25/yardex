/**
 * WaSenderAPI Integration Service
 * Automatically manages WhatsApp sessions without requiring manual session ID configuration
 */

const WASENDER_API_URL = "https://www.wasenderapi.com";

interface WaSenderSession {
  id: number;
  name: string;
  phone_number: string;
  status: string;
  api_key: string;
  webhook_url: string | null;
  webhook_enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface WaSenderResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// Cache for session to avoid repeated API calls
let cachedSession: WaSenderSession | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60000; // 1 minute cache

/**
 * Get the personal access token from environment
 */
export function getAccessToken(): string {
  return process.env.WASENDER_PERSONAL_ACCESS_TOKEN || "";
}

/**
 * Make an authenticated request to WaSenderAPI
 */
async function wasenderRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<WaSenderResponse<T>> {
  const token = getAccessToken();
  
  if (!token) {
    throw new Error("WASENDER_PERSONAL_ACCESS_TOKEN not configured");
  }

  const response = await fetch(`${WASENDER_API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[WaSender] API error: ${response.status}`, errorText);
    console.error(`[WaSender] Endpoint: ${endpoint}`);
    // Try to parse error for better messaging
    let errorMessage = `WaSenderAPI error: ${response.status}`;
    try {
      const errorJson = JSON.parse(errorText);
      if (errorJson.message) {
        errorMessage = errorJson.message;
      } else if (errorJson.error) {
        errorMessage = errorJson.error;
      }
    } catch {
      // Keep default message
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

/**
 * Get all sessions from WaSenderAPI
 */
export async function getAllSessions(): Promise<WaSenderSession[]> {
  const response = await wasenderRequest<WaSenderSession[]>("/api/whatsapp-sessions");
  return response.data || [];
}

/**
 * Get existing Yardex session if available
 */
export async function getExistingSession(): Promise<WaSenderSession | null> {
  // Check cache first
  if (cachedSession && Date.now() - cacheTimestamp < CACHE_TTL) {
    return cachedSession;
  }

  // Fetch all sessions
  const sessions = await getAllSessions();
  
  // Look for existing Yardex session
  const session = sessions.find(s => s.name === "Yardex");
  
  if (session) {
    cachedSession = session;
    cacheTimestamp = Date.now();
  }

  return session || null;
}

/**
 * Create a new session for this application
 */
export async function createSession(phoneNumber: string, sessionName: string = "Yardex"): Promise<WaSenderSession> {
  const response = await wasenderRequest<WaSenderSession>("/api/whatsapp-sessions", {
    method: "POST",
    body: JSON.stringify({
      name: sessionName,
      phone_number: phoneNumber,
      account_protection: true,
      log_messages: true,
      read_incoming_messages: true,
      webhook_enabled: false,
    }),
  });
  
  const session = response.data;
  
  // Cache the session
  cachedSession = session;
  cacheTimestamp = Date.now();

  return session;
}

/**
 * Get or create a session for this application
 */
export async function getOrCreateSession(phoneNumber?: string): Promise<WaSenderSession> {
  const existing = await getExistingSession();
  if (existing) {
    return existing;
  }
  if (!phoneNumber) {
    throw new Error("Phone number is required to create a new session");
  }
  return createSession(phoneNumber, "Yardex");
}

/**
 * Get current session status
 */
export async function getSessionStatus(): Promise<{ status: string; phoneNumber?: string; hasSession?: boolean }> {
  try {
    // Only check existing session, don't create one
    const session = await getExistingSession();
    
    if (!session) {
      return { status: "disconnected", hasSession: false };
    }
    
    // Use the session's API key to get status
    const response = await fetch(`${WASENDER_API_URL}/api/status`, {
      headers: {
        "Authorization": `Bearer ${session.api_key}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      return { status: "disconnected", hasSession: true };
    }

    const data = await response.json();
    return {
      status: data.status || "disconnected",
      phoneNumber: session.phone_number || undefined,
      hasSession: true,
    };
  } catch (error) {
    console.error("[WaSender] Error getting status:", error);
    return { status: "disconnected", hasSession: false };
  }
}

/**
 * Connect session and get QR code
 */
export async function connectSession(phoneNumber?: string): Promise<{ qrCode?: string; status: string }> {
  const session = await getOrCreateSession(phoneNumber);
  
  // Use personal access token to connect the session
  const response = await wasenderRequest<{ status: string; qrCode?: string }>(
    `/api/whatsapp-sessions/${session.id}/connect`,
    { method: "POST" }
  );

  return {
    status: response.data.status,
    qrCode: response.data.qrCode,
  };
}

/**
 * Get QR code for session
 */
export async function getQRCode(): Promise<string | null> {
  const session = await getOrCreateSession();
  
  try {
    const response = await wasenderRequest<{ qrCode: string }>(
      `/api/whatsapp-sessions/${session.id}/qrcode`
    );
    return response.data.qrCode || null;
  } catch {
    return null;
  }
}

/**
 * Disconnect session
 */
export async function disconnectSession(): Promise<boolean> {
  try {
    const session = await getOrCreateSession();
    
    await wasenderRequest(
      `/api/whatsapp-sessions/${session.id}/disconnect`,
      { method: "POST" }
    );
    
    // Clear cache
    cachedSession = null;
    cacheTimestamp = 0;
    
    return true;
  } catch (error) {
    console.error("[WaSender] Error disconnecting:", error);
    return false;
  }
}

/**
 * Send a WhatsApp message
 */
export async function sendMessage(to: string, message: string): Promise<boolean> {
  try {
    const session = await getOrCreateSession();
    
    // Format phone number (remove + and spaces)
    const formattedPhone = to.replace(/[+\s-]/g, "");
    
    await fetch(`${WASENDER_API_URL}/api/send-message`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${session.api_key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: formattedPhone,
        text: message,
      }),
    });
    
    return true;
  } catch (error) {
    console.error("[WaSender] Error sending message:", error);
    return false;
  }
}

/**
 * Delete session from WaSenderAPI
 */
export async function deleteSession(): Promise<boolean> {
  try {
    const session = await getExistingSession();
    
    if (!session) {
      return true; // No session to delete
    }
    
    await wasenderRequest(
      `/api/whatsapp-sessions/${session.id}`,
      { method: "DELETE" }
    );
    
    // Clear cache
    cachedSession = null;
    cacheTimestamp = 0;
    
    return true;
  } catch (error) {
    console.error("[WaSender] Error deleting session:", error);
    return false;
  }
}

/**
 * Clear session cache (useful after connection changes)
 */
export function clearSessionCache(): void {
  cachedSession = null;
  cacheTimestamp = 0;
}
