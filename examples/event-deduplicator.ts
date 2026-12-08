/**
 * Event Deduplicator
 *
 * Related Playbook: ../playbooks/deduplicate-events.md
 * Related Pattern: ../patterns/polling-with-deduplication.md
 * Related Knowledge: ../knowledge/websocket-events.md
 *
 * This example demonstrates:
 * - Identifying duplicate events by ID
 * - Handling timestamp-based filtering
 * - Windowed deduplication for stale events
 * - Event type validation
 */

interface GameEvent {
  eventId: string; // Unique identifier
  eventType: string; // e.g., "ChampionKill", "ItemPurchased"
  timestamp: number; // milliseconds since game start
  data: Record<string, unknown>;
}

interface DeduplicationResult {
  newEvents: GameEvent[];
  duplicates: GameEvent[];
}

class EventDeduplicator {
  private seenEventIds: Set<string> = new Set();
  private eventHistory: GameEvent[] = [];
  private maxHistorySize: number = 1000;
  private deduplicationWindowMs: number = 5000; // 5 second window

  /**
   * Process incoming events and filter duplicates.
   * Returns only new events.
   */
  deduplicate(events: GameEvent[]): DeduplicationResult {
    const newEvents: GameEvent[] = [];
    const duplicates: GameEvent[] = [];

    for (const event of events) {
      if (this.seenEventIds.has(event.eventId)) {
        duplicates.push(event);
      } else {
        newEvents.push(event);
        this.seenEventIds.add(event.eventId);
        this.eventHistory.push(event);

        // Trim history if too large
        if (this.eventHistory.length > this.maxHistorySize) {
          const removed = this.eventHistory.shift();
          if (removed) {
            this.seenEventIds.delete(removed.eventId);
          }
        }
      }
    }

    return { newEvents, duplicates };
  }

  /**
   * Filter events by timestamp window.
   * Useful for detecting stale events (e.g., from lag spikes).
   */
  filterByTimestampWindow(
    events: GameEvent[],
    minTimestamp: number
  ): GameEvent[] {
    return events.filter((e) => e.timestamp >= minTimestamp);
  }

  /**
   * Check if event is too old (stale).
   * Events from more than 5 seconds ago are suspect.
   */
  isStaleEvent(event: GameEvent, currentTimestamp: number): boolean {
    return currentTimestamp - event.timestamp > this.deduplicationWindowMs;
  }

  /**
   * Validate event structure.
   * Checks for required fields.
   */
  isValidEvent(event: unknown): event is GameEvent {
    if (typeof event !== "object" || event === null) return false;

    const e = event as Record<string, unknown>;
    return (
      typeof e.eventId === "string" &&
      typeof e.eventType === "string" &&
      typeof e.timestamp === "number" &&
      typeof e.data === "object" &&
      e.data !== null
    );
  }

  /**
   * Process batch of raw events with validation.
   */
  processBatch(
    rawEvents: unknown[],
    currentTimestamp: number
  ): DeduplicationResult {
    // Validate events
    const validEvents = rawEvents.filter((e) => this.isValidEvent(e)) as GameEvent[];

    if (validEvents.length < rawEvents.length) {
      console.warn(
        `Skipped ${rawEvents.length - validEvents.length} invalid events`
      );
    }

    // Filter stale events
    const freshEvents = validEvents.filter(
      (e) => !this.isStaleEvent(e, currentTimestamp)
    );

    if (freshEvents.length < validEvents.length) {
      console.warn(
        `Filtered ${validEvents.length - freshEvents.length} stale events`
      );
    }

    // Deduplicate
    return this.deduplicate(freshEvents);
  }

  /**
   * Get event history (last N events).
   */
  getHistory(limit: number = 50): GameEvent[] {
    return this.eventHistory.slice(-limit);
  }

  /**
   * Get deduplication statistics.
   */
  getStats(): {
    seenCount: number;
    historySize: number;
  } {
    return {
      seenCount: this.seenEventIds.size,
      historySize: this.eventHistory.length,
    };
  }

  /**
   * Clear all state (useful after game ends).
   */
  reset(): void {
    this.seenEventIds.clear();
    this.eventHistory = [];
  }
}

// Example usage
async function exampleUsage() {
  const deduplicator = new EventDeduplicator();

  // Create sample events
  const events: GameEvent[] = [
    {
      eventId: "event-1",
      eventType: "ChampionKill",
      timestamp: 10000,
      data: { killerName: "Player1" },
    },
    {
      eventId: "event-2",
      eventType: "ItemPurchased",
      timestamp: 11000,
      data: { itemId: 3001 },
    },
    {
      eventId: "event-1", // Duplicate
      eventType: "ChampionKill",
      timestamp: 10000,
      data: { killerName: "Player1" },
    },
  ];

  // Process events
  const result = deduplicator.deduplicate(events);
  console.log("New events:", result.newEvents.length); // 2
  console.log("Duplicates:", result.duplicates.length); // 1

  // Get stats
  console.log("Stats:", deduplicator.getStats());

  // Get history
  console.log("History:", deduplicator.getHistory(5));
}

export {
  EventDeduplicator,
  GameEvent,
  DeduplicationResult,
};
