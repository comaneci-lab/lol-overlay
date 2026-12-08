/**
 * Team Detector
 *
 * Related Playbook: ../playbooks/determine-team.md
 * Related Pattern: ../patterns/team-detection-cascade.md
 * Related Knowledge: ../knowledge/team-identification.md
 *
 * This example demonstrates:
 * - Multi-level team deduction (order -> champion -> summoner ID)
 * - Fallback chain when primary method unavailable
 * - Consistency validation
 * - Caching team assignments
 */

type TeamColor = "BLUE" | "RED" | null;

interface PlayerInfo {
  summonerId?: string;
  championId?: number;
  team?: TeamColor;
}

interface TeamAssignment {
  summonerId: string;
  team: TeamColor;
  confidence: "primary" | "secondary" | "tertiary";
  detectedAt: number;
}

class TeamDetector {
  private teamAssignments: Map<string, TeamAssignment> = new Map();

  // Known champion to team mapping (spectator-only fallback)
  private championTeamCache: Map<number, TeamColor> = new Map();

  /**
   * Detect team using cascade approach:
   * 1. Order in team (from API)
   * 2. Champion pool association
   * 3. Summoner ID history
   */
  detectTeam(player: PlayerInfo, teamOrder?: TeamColor[]): TeamColor | null {
    // Primary: Use team field if available
    if (player.team !== null && player.team !== undefined) {
      this.recordAssignment(
        player.summonerId || "unknown",
        player.team,
        "primary"
      );
      return player.team;
    }

    // Secondary: Use champion pool (spectator mode fallback)
    if (player.championId !== undefined) {
      const teamFromChampion = this.deduceFromChampion(player.championId);
      if (teamFromChampion) {
        this.recordAssignment(
          player.summonerId || "unknown",
          teamFromChampion,
          "secondary"
        );
        return teamFromChampion;
      }
    }

    // Tertiary: Use cached assignment
    if (player.summonerId) {
      const cached = this.teamAssignments.get(player.summonerId);
      if (cached) {
        return cached.team;
      }
    }

    return null;
  }

  /**
   * Deduce team from champion selection (spectator mode).
   * In spectator, teams play specific champions.
   * This is unreliable but serves as fallback.
   */
  private deduceFromChampion(championId: number): TeamColor | null {
    // Check cache first
    if (this.championTeamCache.has(championId)) {
      return this.championTeamCache.get(championId) || null;
    }

    // This would require external champion pool data
    // For demo, we return null
    return null;
  }

  /**
   * Record team assignment with confidence level.
   */
  private recordAssignment(
    summonerId: string,
    team: TeamColor,
    confidence: "primary" | "secondary" | "tertiary"
  ): void {
    const existing = this.teamAssignments.get(summonerId);

    // Only upgrade confidence, never downgrade
    if (
      existing &&
      this.confidenceRank(existing.confidence) >=
        this.confidenceRank(confidence)
    ) {
      return;
    }

    this.teamAssignments.set(summonerId, {
      summonerId,
      team,
      confidence,
      detectedAt: Date.now(),
    });
  }

  /**
   * Confidence ranking for validation.
   */
  private confidenceRank(
    confidence: "primary" | "secondary" | "tertiary"
  ): number {
    const ranks = { primary: 3, secondary: 2, tertiary: 1 };
    return ranks[confidence];
  }

  /**
   * Validate team consistency across multiple players.
   * Red and Blue must have equal or ±1 player count difference.
   */
  validateTeamBalance(players: PlayerInfo[]): boolean {
    let blueCount = 0;
    let redCount = 0;

    for (const player of players) {
      const team = this.detectTeam(player);
      if (team === "BLUE") blueCount++;
      else if (team === "RED") redCount++;
    }

    const diff = Math.abs(blueCount - redCount);
    return diff <= 1; // Allow 5v4 edge case
  }

  /**
   * Get all team assignments.
   */
  getAssignments(): TeamAssignment[] {
    return Array.from(this.teamAssignments.values());
  }

  /**
   * Clear all assignments (useful after game ends).
   */
  clearAssignments(): void {
    this.teamAssignments.clear();
  }

  /**
   * Register champion to team association (manual cache).
   */
  registerChampionTeam(championId: number, team: TeamColor): void {
    this.championTeamCache.set(championId, team);
  }
}

// Example usage
async function exampleUsage() {
  const detector = new TeamDetector();

  // Example players
  const players: PlayerInfo[] = [
    {
      summonerId: "EUW1-ABC123",
      championId: 1,
      team: "BLUE",
    },
    {
      summonerId: "EUW1-DEF456",
      championId: 2,
      team: "BLUE",
    },
    {
      summonerId: "EUW1-GHI789",
      championId: 3,
      team: "RED",
    },
  ];

  // Detect teams
  for (const player of players) {
    const team = detector.detectTeam(player);
    console.log(`Player ${player.summonerId}: ${team}`);
  }

  // Validate balance
  const balanced = detector.validateTeamBalance(players);
  console.log("Teams balanced?", balanced);

  // Get assignments
  console.log("All assignments:", detector.getAssignments());
}

export { TeamDetector, TeamColor, PlayerInfo, TeamAssignment };
