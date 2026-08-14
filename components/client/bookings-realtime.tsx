"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface BookingsRealtimeProps {
  initialCount: number;
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export function BookingsRealtime({
  initialCount,
  status,
  search,
  dateFrom,
  dateTo,
}: BookingsRealtimeProps) {
  const router = useRouter();
  const [lastCount, setLastCount] = useState(initialCount);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Create audio element for notification sound
    if (typeof window !== "undefined") {
      // Try to load notification sound, fallback to data URI beep if file doesn't exist
      audioRef.current = new Audio();
      audioRef.current.volume = 0.5;
      
      // Try to load custom sound first
      audioRef.current.src = "/notification.mp3";
      audioRef.current.load();
      
      // If custom sound fails, use a simple beep (data URI)
      audioRef.current.onerror = () => {
        // Simple beep sound as data URI (440Hz tone)
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 440;
        gainNode.gain.value = 0.3;
        
        audioRef.current = {
          play: () => {
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
            return Promise.resolve();
          },
        } as any;
      };
    }

    const checkForNewBookings = async () => {
      try {
        // Build query params
        const params = new URLSearchParams();
        if (status) params.set("status", status);
        if (search) params.set("search", search);
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);
        params.set("page", "1");

        // Fetch current count
        const response = await fetch(`/api/bookings/count?${params.toString()}`);
        if (!response.ok) return;

        const data = await response.json();
        const currentCount = data.count;

        // Check if there are new bookings
        if (currentCount > lastCount) {
          const newBookingsCount = currentCount - lastCount;
          
          // Play sound notification
          if (audioRef.current) {
            try {
              await audioRef.current.play();
            } catch (err) {
              // Ignore errors if sound can't play (e.g., user hasn't interacted with page)
              console.log("Could not play notification sound:", err);
            }
          }

          // Show toast notification
          toast.success(
            `${newBookingsCount} new booking${newBookingsCount > 1 ? "s" : ""} received!`,
            {
              duration: 5000,
              action: {
                label: "View",
                onClick: () => router.refresh(),
              },
            }
          );

          // Update count and refresh page
          setLastCount(currentCount);
          router.refresh();
        }
      } catch (error) {
        console.error("Error checking for new bookings:", error);
      }
    };

    // Start polling every 30 seconds
    pollIntervalRef.current = setInterval(checkForNewBookings, 30000);

    // Cleanup on unmount
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [lastCount, status, search, dateFrom, dateTo, router]);

  // Update lastCount when initialCount changes (e.g., manual refresh)
  useEffect(() => {
    setLastCount(initialCount);
  }, [initialCount]);

  return null; // This component doesn't render anything
}
