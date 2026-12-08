/**
 * Spectator Mode Detector
 *
 * Related Playbook: ../playbooks/spectator-mode-toggle.md
 * Related Pattern: ../patterns/spectator-detection-heuristic.md
 * Related Knowledge: ../knowledge/spectator-mode-detection.md
 *
 * This example demonstrates:
 * - Multi-factor spectator detection
 * - Confidence scoring
 * - Handling edge cases (reconnect, game crashes)
 * - Caching detection state
 */

interface SpectatorContext {
  hasActivePlayer: boolean; // Active player present in game
  hasGameId: boolean;
  hasPlayerControlled: boolean; // Can control camera
  eventTypes: string[]; // Available event types
}

interface SpectatorDetectionResult {
  isSpectator: boolean;
  confidence: number; // 0-100
  factors: {
    activePlayerAbsent: boolean;
    noPlayerControl: boolean;
    spectatorEventTypes: boolean;
    otherfactors: boolean;
  };
  detectedAt: number;
}

class SpectatorModeDetector {
  private lastDetectionResult: SpectatorDetectionResult | null = null;
  private detectionCacheMs: number = 10000; // 10 second cache

  // Events unique to spectator mode
  private spectatorOnlyEvents: Set<string> = new Set([
    "ChampionKillSpectator",
    "TurretKilledSpectator",
    "InhibitorKilledSpectator",
  ]);

  /**
   * Detect if client is in spectator mode using multi-factor approach.
   * Returns confidence score (0-100) and reasoning.
   */
  detect(context: SpectatorContext): SpectatorDetectionResult {
    const now = Date.now();

    // Check cache validity
    if (
      this.lastDetectionResult &&
      now - this.lastDetectionResult.detectedAt < this.detectionCacheMs
    ) {
      return this.lastDetectionResult;
    }

    const factors = {
      activePlayerAbsent: !context.hasActivePlayer,
      noPlayerControl: !context.hasPlayerControlled,
      spectatorEventTypes: this.hasSpectatorEventTypes(context.eventTypes),
      otherfactors: !context.hasGameId,
    };

    // Calculate confidence
    const confidenceFactors = Object.values(factors).filter(Boolean).length;
    const confidence = (confidenceFactors / 4) * 100;

    // Determine if spectator
    // High confidence if 2+ factors indicate spectator
    const isSpectator = confidenceFactors >= 2;

    const result: SpectatorDetectionResult = {
      isSpectator,
      confidence,
      factors,
      detectedAt: now,
    };

    this.lastDetectionResult = result;

    console.log(
      `Spectator detection: ${isSpectator} (confidence: ${confidence.toFixed(0)}%)`
    );
    console.log("Factors:", factors);

    return result;
  }

  /**
   * Check if event list contains spectator-specific event types.
   */
  private hasSpectatorEventTypes(eventTypes: string[]): boolean {
    const eventSet = new Set(eventTypes);
    for (const spectatorEvent of this.spectatorOnlyEvents) {
      if (eventSet.has(spectatorEvent)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Validate spectator context is consistent.
   * Returns false if contradictory signals detected.
   */
  validateContext(context: SpectatorContext): boolean {
    // Both active player AND spectator events = inconsistent
    if (context.hasActivePlayer && this.hasSpectatorEventTypes(context.eventTypes)) {
      console.warn("Inconsistent spectator context: has active player but spectator events");
      return false;
    }

    return true;
  }

  /**
   * Handle reconnection scenario (spectator mode toggle).
   * Clears cache to force fresh detection.
   */
  handleReconnection(): void {
    this.lastDetectionResult = null;
    console.log("Spectator detection cache cleared (reconnection detected)");
  }

  /**
   * Check if mode switch is likely (spectator to player or vice versa).
   */
  modeChange(previous: SpectatorDetectionResult, current: SpectatorDetectionResult): boolean {
    return previous.isSpectator !== current.isSpectator;
  }

  /**
   * Get detection confidence level.
   */
  getConfidenceLevel(confidence: number): "high" | "medium" | "low" {
    if (confidence >= 75) return "high";
    if (confidence >= 50) return "medium";
    return "low";
  }

  /**
   * Get last detection result without re-detecting.
   */
  getCachedResult(): SpectatorDetectionResult | null {
    return this.lastDetectionResult;
  }
}

// Example usage
async function exampleUsage() {
  const detector = new SpectatorModeDetector();

  // Scenario 1: Player mode
  const playerContext: SpectatorContext = {
    hasActivePlayer: true,
    hasGameId: true,
    hasPlayerControlled: true,
    eventTypes: ["ChampionKill", "ItemPurchased"],
  };

  const playerResult = detector.detect(playerContext);
  console.log("Player mode:", playerResult.isSpectator); // false

  // Scenario 2: Spectator mode
  const spectatorContext: SpectatorContext = {
    hasActivePlayer: false,
    hasGameId: false,
    hasPlayerControlled: false,
    eventTypes: ["ChampionKillSpectator", "TurretKilledSpectator"],
  };

  const spectatorResult = detector.detect(spectatorContext);
  console.log("Spectator mode:", spectatorResult.isSpectator); // true
  console.log("Confidence:", spectatorResult.confidence);

  // Check for mode change
  const modeChanged = detector.modeChange(playerResult, spectatorResult);
  console.log("Mode changed?", modeChanged); // true

  // Handle reconnection
  detector.handleReconnection();
  console.log("Detection after reconnection:", detector.getCachedResult()); // null
}

export {
  SpectatorModeDetector,
  SpectatorContext,
  SpectatorDetectionResult,
};
