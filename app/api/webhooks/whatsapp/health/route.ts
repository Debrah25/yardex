import { NextResponse } from "next/server";
import { getQueueHealth } from "@/lib/services/whatsapp-queue";

/**
 * WhatsApp Queue Health Endpoint
 * Returns the current status of the message queue and rate limiter
 */
export async function GET() {
  try {
    const health = getQueueHealth();

    return NextResponse.json({
      status: health.healthy ? "healthy" : "degraded",
      timestamp: new Date().toISOString(),
      queue: {
        pending: health.stats.pending,
        processing: health.stats.processing,
        completed: health.stats.completed,
        failed: health.stats.failed,
        avgProcessingTimeMs: Math.round(health.stats.avgProcessingTime),
      },
      rateLimiter: {
        tokensAvailable: Math.floor(health.rateLimiter.tokens),
        limit: health.rateLimiter.limit,
        remaining: health.rateLimiter.remaining,
        resetAt: new Date(health.rateLimiter.resetAt).toISOString(),
        rateLimitHits: health.rateLimiter.rateLimitHits,
      },
    });
  } catch (error) {
    console.error("[WhatsApp Health] Error:", error);
    return NextResponse.json(
      { 
        status: "error", 
        error: "Failed to get queue health",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
