/**
 * Summoner Identifier
 *
 * Related Playbook: ../playbooks/extract-summoner-identity.md
 * Related Knowledge: ../knowledge/summoner-identification.md
 *
 * This example demonstrates:
 * - Extracting summoner name from active player
 * - Validating summoner ID against API
 * - Handling cached vs fresh identity lookups
 * - Error handling for spectator mode
 */

interface SummonerInfo {
  summonerId: string;
  summonerName: string;
  summonerLevel: number;
}

interface PlayerData {
  summonerId?: string;
  summonerName?: string;
  summonerLevel?: number;
}

class SummonerIdentifier {
  private cache: Map<string, SummonerInfo> = new Map();
  private lastFetchTime: Map<string, number> = new Map();
  private cacheValidityMs: number = 60000; // 1 minute

  /**
   * Extract summoner identity from active player data.
   * Returns null if data is incomplete or in spectator mode.
   */
  extractFromActivePlayer(playerData: PlayerData): SummonerInfo | null {
    // Validate required fields exist
    if (!playerData.summonerId || !playerData.summonerName) {
      console.warn("Missing summoner ID or name in player data");
      return null;
    }

    return {
      summonerId: playerData.summonerId,
      summonerName: playerData.summonerName,
      summonerLevel: playerData.summonerLevel || 0,
    };
  }

  /**
   * Fetch summoner info, using cache if available.
   * In production, calls /lol-summoner-v1/summoners/{summonerId}
   */
  async fetchSummonerInfo(
    summonerId: string,
    apiCall: (id: string) => Promise<SummonerInfo>
  ): Promise<SummonerInfo | null> {
    // Check cache validity
    const cached = this.cache.get(summonerId);
    const lastFetch = this.lastFetchTime.get(summonerId) || 0;
    const now = Date.now();

    if (cached && now - lastFetch < this.cacheValidityMs) {
      console.log(`Using cached summoner info for ${summonerId}`);
      return cached;
    }

    try {
      const info = await apiCall(summonerId);

      // Validate response
      if (!info.summonerId || !info.summonerName) {
        console.error("Invalid summoner info response:", info);
        return null;
      }

      // Update cache
      this.cache.set(summonerId, info);
      this.lastFetchTime.set(summonerId, now);

      return info;
    } catch (error) {
      console.error(`Failed to fetch summoner info for ${summonerId}:`, error);
      // Fall back to cache even if stale
      return cached || null;
    }
  }

  /**
   * Validate summoner name matches expected format (alphanumeric + spaces).
   * Some summoner names can contain special characters, but most are basic.
   */
  isValidSummonerName(name: string): boolean {
    // Allow alphanumeric, spaces, and common special chars (hyphens, underscores)
    return /^[\w\s\-']{1,16}$/.test(name);
  }

  /**
   * Deduplicate summonerId and summonerName are consistent.
   * Handles case where API returns different data.
   */
  validateConsistency(id: string, name: string): boolean {
    // Check if we've seen this pairing before
    const cached = this.cache.get(id);

    if (cached && cached.summonerName.toLowerCase() !== name.toLowerCase()) {
      console.warn(
        `Summoner name mismatch: ${id} -> cached "${cached.summonerName}" but got "${name}"`
      );
      return false;
    }

    return true;
  }

  /**
   * Clear cache (useful after game ends or on major errors).
   */
  clearCache(): void {
    this.cache.clear();
    this.lastFetchTime.clear();
  }

  /**
   * Get cache statistics.
   */
  getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys()),
    };
  }
}

// Example usage
async function exampleUsage() {
  const identifier = new SummonerIdentifier();

  // Mock player data
  const playerData: PlayerData = {
    summonerId: "EUW1-ABC123",
    summonerName: "PlayerName",
    summonerLevel: 42,
  };

  // Extract from active player
  const summoner = identifier.extractFromActivePlayer(playerData);
  console.log("Extracted summoner:", summoner);

  // Mock API
  const mockApi = async (id: string): Promise<SummonerInfo> => {
    return {
      summonerId: id,
      summonerName: "PlayerName",
      summonerLevel: 42,
    };
  };

  // Fetch with caching
  const info = await identifier.fetchSummonerInfo(
    "EUW1-ABC123",
    mockApi
  );
  console.log("Fetched summoner info:", info);

  // Validate name format
  console.log("Is valid name?", identifier.isValidSummonerName("PlayerName"));

  // Check cache
  console.log("Cache stats:", identifier.getCacheStats());
}

export { SummonerIdentifier, SummonerInfo, PlayerData };
