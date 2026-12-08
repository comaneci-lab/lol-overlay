/**
 * Live Connection Manager
 *
 * Related Playbook: ../playbooks/establish-live-connection.md, handle-connection-loss.md
 * Related Pattern: ../patterns/websocket-reconnect-pattern.md
 * Related Knowledge: ../knowledge/live-client-data-constraints.md
 *
 * This example demonstrates:
 * - Polling Live Client Data API
 * - Connection error handling and retry logic
 * - Exponential backoff for reconnection
 * - Event emission on status changes
 */

type ConnectionStatus = "idle" | "connecting" | "connected" | "error" | "disconnected";

interface ConnectionConfig {
  baseUrl: string;
  pollIntervalMs: number;
  maxRetries: number;
  initialBackoffMs: number;
}

interface ConnectionEvent {
  status: ConnectionStatus;
  timestamp: number;
  error?: string;
  retryCount?: number;
}

class LiveConnectionManager {
  private status: ConnectionStatus = "idle";
  private listeners: Map<ConnectionStatus, Set<(event: ConnectionEvent) => void>> = new Map();
  private config: ConnectionConfig;
  private retryCount: number = 0;
  private backoffMs: number;
  private pollTimeoutId: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;

  constructor(config: ConnectionConfig) {
    this.config = config;
    this.backoffMs = config.initialBackoffMs;

    // Initialize listener maps
    for (const status of ["idle", "connecting", "connected", "error", "disconnected"] as const) {
      this.listeners.set(status, new Set());
    }
  }

  /**
   * Start polling Live Client Data API.
   * Uses exponential backoff on errors.
   */
  async start(
    fetchData: () => Promise<{ [key: string]: unknown }>
  ): Promise<void> {
    if (this.isRunning) {
      console.warn("Connection manager already running");
      return;
    }

    this.isRunning = true;
    this.updateStatus("connecting");

    this.poll(fetchData);
  }

  /**
   * Stop polling and disconnect.
   */
  async stop(): Promise<void> {
    this.isRunning = false;

    if (this.pollTimeoutId) {
      clearTimeout(this.pollTimeoutId);
      this.pollTimeoutId = null;
    }

    this.updateStatus("disconnected");
  }

  /**
   * Poll Live Client Data API.
   * Automatically retries on failure with exponential backoff.
   */
  private async poll(
    fetchData: () => Promise<{ [key: string]: unknown }>
  ): Promise<void> {
    if (!this.isRunning) return;

    try {
      const data = await fetchData();

      // Success
      this.updateStatus("connected");
      this.retryCount = 0;
      this.backoffMs = this.config.initialBackoffMs;

      // Schedule next poll
      this.pollTimeoutId = setTimeout(
        () => this.poll(fetchData),
        this.config.pollIntervalMs
      );
    } catch (error) {
      this.retryCount++;

      const errorMessage =
        error instanceof Error ? error.message : String(error);

      console.error(`Poll failed (attempt ${this.retryCount}):`, errorMessage);

      if (this.retryCount >= this.config.maxRetries) {
        // Max retries exceeded
        this.updateStatus("error", errorMessage);
        this.isRunning = false;
        return;
      }

      // Exponential backoff
      const nextBackoff = Math.min(
        this.backoffMs * 2,
        30000 // Cap at 30 seconds
      );

      console.log(
        `Retrying in ${this.backoffMs}ms (backoff: ${this.backoffMs} → ${nextBackoff})`
      );

      this.updateStatus("error", errorMessage);
      this.backoffMs = nextBackoff;

      // Schedule retry
      this.pollTimeoutId = setTimeout(
        () => this.poll(fetchData),
        this.backoffMs
      );
    }
  }

  /**
   * Update connection status and notify listeners.
   */
  private updateStatus(newStatus: ConnectionStatus, error?: string): void {
    if (this.status === newStatus) return; // No change

    const event: ConnectionEvent = {
      status: newStatus,
      timestamp: Date.now(),
      error,
      retryCount: this.retryCount,
    };

    console.log(
      `Connection status: ${this.status} → ${newStatus}${error ? ` (${error})` : ""}`
    );

    this.status = newStatus;

    // Notify listeners
    const listeners = this.listeners.get(newStatus);
    if (listeners) {
      listeners.forEach((listener) => listener(event));
    }
  }

  /**
   * Subscribe to status changes.
   */
  on(status: ConnectionStatus, listener: (event: ConnectionEvent) => void): () => void {
    const listeners = this.listeners.get(status);
    if (!listeners) return () => {};

    listeners.add(listener);

    // Return unsubscribe function
    return () => {
      listeners.delete(listener);
    };
  }

  /**
   * Get current connection status.
   */
  getStatus(): ConnectionStatus {
    return this.status;
  }

  /**
   * Check if connected.
   */
  isConnected(): boolean {
    return this.status === "connected";
  }

  /**
   * Get retry count.
   */
  getRetryCount(): number {
    return this.retryCount;
  }
}

// Example usage
async function exampleUsage() {
  const config: ConnectionConfig = {
    baseUrl: "http://127.0.0.1:2999",
    pollIntervalMs: 500,
    maxRetries: 5,
    initialBackoffMs: 1000,
  };

  const manager = new LiveConnectionManager(config);

  // Mock API
  const mockFetch = async () => {
    // Simulate connection
    return { gameState: "InProgress" };
  };

  // Subscribe to status changes
  manager.on("connected", (event) => {
    console.log("Connected!", event);
  });

  manager.on("error", (event) => {
    console.log("Error:", event.error);
  });

  // Start connection
  await manager.start(mockFetch);

  // Later...
  setTimeout(() => {
    manager.stop();
  }, 5000);
}

export {
  LiveConnectionManager,
  ConnectionStatus,
  ConnectionConfig,
  ConnectionEvent,
};
