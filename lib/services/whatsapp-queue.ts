/**
 * WhatsApp Message Queue & Rate Limiter
 * Handles concurrent conversations with rate limiting aligned to WaSenderAPI
 * 
 * WaSenderAPI Rate Limits:
 * - Headers: X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset
 * - Free trial: 1 message/minute
 * - Paid plans: Higher limits based on subscription
 */


// Rate limit configuration (configurable via env)
const DEFAULT_RATE_LIMIT = parseInt(process.env.WASENDER_RATE_LIMIT || "60", 10); // messages per minute
const DEFAULT_RATE_WINDOW = parseInt(process.env.WASENDER_RATE_WINDOW || "60000", 10); // 1 minute in ms
const MAX_QUEUE_SIZE = parseInt(process.env.WASENDER_MAX_QUEUE_SIZE || "1000", 10);
const MAX_RETRIES = parseInt(process.env.WASENDER_MAX_RETRIES || "3", 10);
const RETRY_DELAY_BASE = parseInt(process.env.WASENDER_RETRY_DELAY_BASE || "1000", 10); // 1 second

// Priority levels for messages
export enum MessagePriority {
  HIGH = 1,      // Payment confirmations, urgent alerts
  NORMAL = 2,    // Regular bot responses
  LOW = 3,       // Promotional, reminders
}

// Message queue item
export interface QueuedMessage {
  id: string;
  to: string;
  message: string;
  mediaUrl?: string;
  priority: MessagePriority;
  retries: number;
  createdAt: Date;
  scheduledFor?: Date;
  conversationId?: string;
  metadata?: Record<string, unknown>;
}

// Rate limiter state
interface RateLimiterState {
  tokens: number;
  lastRefill: number;
  limit: number;
  remaining: number;
  resetAt: number;
}

// Queue statistics
export interface QueueStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  rateLimitHits: number;
  avgProcessingTime: number;
}

/**
 * Token Bucket Rate Limiter
 * Implements sliding window with token bucket algorithm
 */
class TokenBucketRateLimiter {
  private state: RateLimiterState;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per ms
  private rateLimitHits: number = 0;

  constructor(maxTokens: number = DEFAULT_RATE_LIMIT, windowMs: number = DEFAULT_RATE_WINDOW) {
    this.maxTokens = maxTokens;
    this.refillRate = maxTokens / windowMs;
    this.state = {
      tokens: maxTokens,
      lastRefill: Date.now(),
      limit: maxTokens,
      remaining: maxTokens,
      resetAt: Date.now() + windowMs,
    };
  }

  /**
   * Update rate limits from API response headers
   */
  updateFromHeaders(headers: Headers): void {
    const limit = headers.get("X-RateLimit-Limit");
    const remaining = headers.get("X-RateLimit-Remaining");
    const reset = headers.get("X-RateLimit-Reset");

    if (limit) this.state.limit = parseInt(limit, 10);
    if (remaining) {
      this.state.remaining = parseInt(remaining, 10);
      this.state.tokens = Math.min(this.state.tokens, this.state.remaining);
    }
    if (reset) this.state.resetAt = parseInt(reset, 10) * 1000;
  }

  /**
   * Handle rate limit response (429)
   */
  handleRateLimitResponse(retryAfter: number): void {
    this.rateLimitHits++;
    this.state.tokens = 0;
    this.state.resetAt = Date.now() + (retryAfter * 1000);
    console.warn(`[RateLimiter] Rate limited. Retry after ${retryAfter}s`);
  }

  /**
   * Refill tokens based on elapsed time
   */
  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.state.lastRefill;
    const tokensToAdd = elapsed * this.refillRate;
    
    this.state.tokens = Math.min(this.maxTokens, this.state.tokens + tokensToAdd);
    this.state.lastRefill = now;
  }

  /**
   * Attempt to acquire a token
   * Returns wait time in ms if rate limited, 0 if acquired
   */
  acquire(): number {
    this.refill();

    if (this.state.tokens >= 1) {
      this.state.tokens -= 1;
      this.state.remaining = Math.floor(this.state.tokens);
      return 0;
    }

    // Calculate wait time until next token available
    const waitTime = Math.ceil((1 - this.state.tokens) / this.refillRate);
    return Math.max(waitTime, 100); // Minimum 100ms wait
  }

  /**
   * Check if we can send immediately
   */
  canAcquire(): boolean {
    this.refill();
    return this.state.tokens >= 1;
  }

  /**
   * Get time until next token available
   */
  getWaitTime(): number {
    this.refill();
    if (this.state.tokens >= 1) return 0;
    return Math.ceil((1 - this.state.tokens) / this.refillRate);
  }

  /**
   * Get current state for monitoring
   */
  getState(): RateLimiterState & { rateLimitHits: number } {
    this.refill();
    return { ...this.state, rateLimitHits: this.rateLimitHits };
  }
}

/**
 * Priority Message Queue
 * Handles concurrent message sending with priority ordering
 */
class MessageQueue {
  private queue: QueuedMessage[] = [];
  private processing: Map<string, QueuedMessage> = new Map();
  private completed: number = 0;
  private failed: number = 0;
  private totalProcessingTime: number = 0;
  private processedCount: number = 0;
  private isProcessing: boolean = false;
  private rateLimiter: TokenBucketRateLimiter;
  private processCallback?: (msg: QueuedMessage) => Promise<{ success: boolean; headers?: Headers; retryAfter?: number }>;

  constructor(rateLimiter: TokenBucketRateLimiter) {
    this.rateLimiter = rateLimiter;
  }

  /**
   * Set the message processing callback
   */
  setProcessor(callback: (msg: QueuedMessage) => Promise<{ success: boolean; headers?: Headers; retryAfter?: number }>): void {
    this.processCallback = callback;
  }

  /**
   * Enqueue a message
   */
  enqueue(message: Omit<QueuedMessage, "id" | "createdAt" | "retries">): string {
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      throw new Error("Message queue is full");
    }

    const queuedMessage: QueuedMessage = {
      ...message,
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: new Date(),
      retries: 0,
    };

    // Insert in priority order (lower number = higher priority)
    const insertIndex = this.queue.findIndex(
      (m) => m.priority > queuedMessage.priority
    );

    if (insertIndex === -1) {
      this.queue.push(queuedMessage);
    } else {
      this.queue.splice(insertIndex, 0, queuedMessage);
    }

    // Start processing if not already running
    this.startProcessing();

    return queuedMessage.id;
  }

  /**
   * Start the processing loop
   */
  private async startProcessing(): Promise<void> {
    if (this.isProcessing || !this.processCallback) return;
    this.isProcessing = true;

    while (this.queue.length > 0) {
      // Check rate limit
      const waitTime = this.rateLimiter.acquire();
      if (waitTime > 0) {
        await this.sleep(waitTime);
        continue;
      }

      // Get next message (respecting scheduled time)
      const message = this.getNextMessage();
      if (!message) {
        await this.sleep(100);
        continue;
      }

      // Process message
      this.processing.set(message.id, message);
      const startTime = Date.now();

      try {
        const result = await this.processCallback(message);

        // Update rate limiter from response headers
        if (result.headers) {
          this.rateLimiter.updateFromHeaders(result.headers);
        }

        if (result.success) {
          this.completed++;
          this.processing.delete(message.id);
          this.totalProcessingTime += Date.now() - startTime;
          this.processedCount++;
        } else if (result.retryAfter) {
          // Rate limited - requeue with delay
          this.rateLimiter.handleRateLimitResponse(result.retryAfter);
          this.requeueWithDelay(message, result.retryAfter * 1000);
        } else {
          // Other failure - retry with exponential backoff
          this.handleFailure(message);
        }
      } catch (error) {
        console.error(`[Queue] Error processing message ${message.id}:`, error);
        this.handleFailure(message);
      }
    }

    this.isProcessing = false;
  }

  /**
   * Get the next message to process
   */
  private getNextMessage(): QueuedMessage | undefined {
    const now = Date.now();
    
    for (let i = 0; i < this.queue.length; i++) {
      const message = this.queue[i];
      
      // Check if message is scheduled for later
      if (message.scheduledFor && message.scheduledFor.getTime() > now) {
        continue;
      }

      // Remove and return this message
      this.queue.splice(i, 1);
      return message;
    }

    return undefined;
  }

  /**
   * Handle message failure
   */
  private handleFailure(message: QueuedMessage): void {
    this.processing.delete(message.id);

    if (message.retries < MAX_RETRIES) {
      // Requeue with exponential backoff
      const delay = RETRY_DELAY_BASE * Math.pow(2, message.retries);
      message.retries++;
      message.scheduledFor = new Date(Date.now() + delay);
      
      // Reinsert in queue
      this.queue.push(message);
      this.queue.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return a.createdAt.getTime() - b.createdAt.getTime();
      });
      
      console.warn(`[Queue] Message ${message.id} failed, retry ${message.retries}/${MAX_RETRIES} in ${delay}ms`);
    } else {
      this.failed++;
      console.error(`[Queue] Message ${message.id} failed after ${MAX_RETRIES} retries`);
    }
  }

  /**
   * Requeue a message with a specific delay
   */
  private requeueWithDelay(message: QueuedMessage, delayMs: number): void {
    this.processing.delete(message.id);
    message.scheduledFor = new Date(Date.now() + delayMs);
    
    // Add back to queue with same priority
    this.queue.push(message);
    this.queue.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      const aTime = a.scheduledFor?.getTime() || a.createdAt.getTime();
      const bTime = b.scheduledFor?.getTime() || b.createdAt.getTime();
      return aTime - bTime;
    });
  }

  /**
   * Get queue statistics
   */
  getStats(): QueueStats {
    return {
      pending: this.queue.length,
      processing: this.processing.size,
      completed: this.completed,
      failed: this.failed,
      rateLimitHits: this.rateLimiter.getState().rateLimitHits,
      avgProcessingTime: this.processedCount > 0 
        ? this.totalProcessingTime / this.processedCount 
        : 0,
    };
  }

  /**
   * Get pending message count for a specific conversation
   */
  getPendingForConversation(conversationId: string): number {
    return this.queue.filter((m) => m.conversationId === conversationId).length +
      Array.from(this.processing.values()).filter((m) => m.conversationId === conversationId).length;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * Conversation Lock Manager
 * Prevents race conditions when processing messages from the same phone number
 */
class ConversationLockManager {
  private locks: Map<string, { promise: Promise<void>; resolve: () => void }> = new Map();
  private waiters: Map<string, number> = new Map();

  /**
   * Acquire lock for a phone number
   */
  async acquire(phoneNumber: string): Promise<() => void> {
    const existing = this.locks.get(phoneNumber);
    
    // Track waiters
    this.waiters.set(phoneNumber, (this.waiters.get(phoneNumber) || 0) + 1);

    if (existing) {
      // Wait for existing lock to be released
      await existing.promise;
    }

    // Create new lock
    let releaseResolve: () => void;
    const promise = new Promise<void>((resolve) => {
      releaseResolve = resolve;
    });

    this.locks.set(phoneNumber, { promise, resolve: releaseResolve! });

    // Return release function
    return () => {
      const waiters = (this.waiters.get(phoneNumber) || 1) - 1;
      this.waiters.set(phoneNumber, waiters);

      if (waiters === 0) {
        this.locks.delete(phoneNumber);
        this.waiters.delete(phoneNumber);
      }

      releaseResolve!();
    };
  }

  /**
   * Check if a phone number has a pending lock
   */
  isLocked(phoneNumber: string): boolean {
    return this.locks.has(phoneNumber);
  }

  /**
   * Get number of waiters for a phone number
   */
  getWaiters(phoneNumber: string): number {
    return this.waiters.get(phoneNumber) || 0;
  }
}

// Singleton instances
let rateLimiter: TokenBucketRateLimiter | null = null;
let messageQueue: MessageQueue | null = null;
let lockManager: ConversationLockManager | null = null;

/**
 * Initialize the queue system
 */
export function initializeQueueSystem(): {
  rateLimiter: TokenBucketRateLimiter;
  messageQueue: MessageQueue;
  lockManager: ConversationLockManager;
} {
  if (!rateLimiter) {
    rateLimiter = new TokenBucketRateLimiter();
  }
  if (!messageQueue) {
    messageQueue = new MessageQueue(rateLimiter);
  }
  if (!lockManager) {
    lockManager = new ConversationLockManager();
  }

  return { rateLimiter, messageQueue, lockManager };
}

/**
 * Get the rate limiter instance
 */
export function getRateLimiter(): TokenBucketRateLimiter {
  if (!rateLimiter) {
    rateLimiter = new TokenBucketRateLimiter();
  }
  return rateLimiter;
}

/**
 * Get the message queue instance
 */
export function getMessageQueue(): MessageQueue {
  if (!rateLimiter) {
    rateLimiter = new TokenBucketRateLimiter();
  }
  if (!messageQueue) {
    messageQueue = new MessageQueue(rateLimiter);
  }
  return messageQueue;
}

/**
 * Get the lock manager instance
 */
export function getLockManager(): ConversationLockManager {
  if (!lockManager) {
    lockManager = new ConversationLockManager();
  }
  return lockManager;
}

/**
 * Log rate limit event for analytics
 * Logs to console and can be extended to log to database if SystemLog model exists
 */
export async function logRateLimitEvent(
  eventType: "hit" | "warning" | "recovered",
  details: Record<string, unknown>
): Promise<void> {
  const logLevel = eventType === "hit" ? "warn" : "info";
  const message = `[RateLimiter] Rate limit ${eventType}: ${JSON.stringify(details)}`;
  
  if (logLevel === "warn") {
    console.warn(message);
  } else {
    console.log(message);
  }
}

/**
 * Get queue health status
 */
export function getQueueHealth(): {
  healthy: boolean;
  stats: QueueStats;
  rateLimiter: RateLimiterState & { rateLimitHits: number };
} {
  const queue = getMessageQueue();
  const limiter = getRateLimiter();
  const stats = queue.getStats();
  const limiterState = limiter.getState();

  const healthy = 
    stats.pending < MAX_QUEUE_SIZE * 0.8 && // Queue not near capacity
    limiterState.rateLimitHits < 10 &&      // Not hitting rate limits frequently
    stats.failed < stats.completed * 0.1;    // Less than 10% failure rate

  return {
    healthy,
    stats,
    rateLimiter: limiterState,
  };
}
