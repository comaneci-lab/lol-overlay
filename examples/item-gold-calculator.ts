/**
 * Item Gold Calculator
 *
 * Related Playbook: ../playbooks/calculate-item-gold-value.md
 * Related Knowledge: ../knowledge/item-gold-valuation.md
 *
 * This example demonstrates:
 * - Calculating total gold value from item IDs
 * - Handling item components and finished items
 * - Caching item prices from API
 * - Detecting item upgrades (component → finished)
 */

interface ItemPrice {
  itemId: number;
  name: string;
  price: number;
  components?: number[];
}

interface PlayerInventory {
  summonerId: string;
  items: number[];
  gold: number;
}

class ItemGoldCalculator {
  private itemPrices: Map<number, ItemPrice> = new Map();
  private lastFetchTime: number = 0;
  private cacheDurationMs: number = 300000; // 5 minutes

  /**
   * Fetch item prices from API and cache them.
   * In production, calls /lol-static-data-v1/item-sets/LATEST/items.json
   */
  async fetchItemPrices(
    apiCall: () => Promise<ItemPrice[]>
  ): Promise<boolean> {
    const now = Date.now();

    // Use cache if fresh
    if (this.itemPrices.size > 0 && now - this.lastFetchTime < this.cacheDurationMs) {
      return true;
    }

    try {
      const prices = await apiCall();

      // Build price map
      this.itemPrices.clear();
      for (const item of prices) {
        this.itemPrices.set(item.itemId, item);
      }

      this.lastFetchTime = now;
      console.log(`Loaded ${this.itemPrices.size} item prices`);
      return true;
    } catch (error) {
      console.error("Failed to fetch item prices:", error);
      return false;
    }
  }

  /**
   * Calculate total gold value from item list.
   * Handles duplicate detection (same item in multiple slots).
   */
  calculateTotalGold(itemIds: number[]): number {
    let total = 0;
    const counted = new Set<number>();

    for (const itemId of itemIds) {
      if (itemId === 0) continue; // Empty slot
      if (counted.has(itemId)) continue; // Already counted (duplicate)

      const price = this.itemPrices.get(itemId);
      if (price) {
        total += price.price;
        counted.add(itemId);
      } else {
        console.warn(`Unknown item ID: ${itemId}`);
      }
    }

    return total;
  }

  /**
   * Calculate item gold from individual item.
   */
  getItemPrice(itemId: number): number {
    if (itemId === 0) return 0;
    return this.itemPrices.get(itemId)?.price || 0;
  }

  /**
   * Calculate total wealth (items + gold).
   */
  calculateTotalWealth(inventory: PlayerInventory): number {
    const itemGold = this.calculateTotalGold(inventory.items);
    return itemGold + inventory.gold;
  }

  /**
   * Detect when item upgraded (component removed, finished item added).
   * Useful for tracking item completion timing.
   */
  detectItemUpgrade(
    previousItems: number[],
    currentItems: number[]
  ): {
    removed: number[];
    added: number[];
  } {
    const prevSet = new Set(previousItems.filter((id) => id !== 0));
    const currSet = new Set(currentItems.filter((id) => id !== 0));

    const removed = Array.from(prevSet).filter((id) => !currSet.has(id));
    const added = Array.from(currSet).filter((id) => !prevSet.has(id));

    return { removed, added };
  }

  /**
   * Get item information.
   */
  getItemInfo(itemId: number): ItemPrice | null {
    return this.itemPrices.get(itemId) || null;
  }

  /**
   * Clear cache (useful after game ends).
   */
  clearCache(): void {
    this.itemPrices.clear();
  }
}

// Example usage
async function exampleUsage() {
  const calculator = new ItemGoldCalculator();

  // Mock API
  const mockApi = async (): Promise<ItemPrice[]> => {
    return [
      { itemId: 3001, name: "Trinity Force", price: 3333, components: [3077, 3025] },
      { itemId: 3077, name: "Spear of Shojin", price: 2600 },
      { itemId: 3025, name: "Spirit Visage", price: 2400 },
      { itemId: 3020, name: "Maw of Malmortius", price: 2800 },
    ];
  };

  // Fetch prices
  await calculator.fetchItemPrices(mockApi);

  // Calculate wealth
  const inventory: PlayerInventory = {
    summonerId: "EUW1-ABC123",
    items: [3001, 3020, 0, 0, 0, 0], // Trinity Force, Maw, empty slots
    gold: 1500,
  };

  const totalGold = calculator.calculateTotalGold(inventory.items);
  console.log(`Total item gold: ${totalGold}`);

  const wealth = calculator.calculateTotalWealth(inventory);
  console.log(`Total wealth (items + gold): ${wealth}`);

  // Detect item upgrade
  const upgrade = calculator.detectItemUpgrade(
    [3077, 3025, 0, 0, 0, 0], // Before (components)
    [3001, 0, 0, 0, 0, 0]     // After (finished item)
  );
  console.log("Item upgrade:", upgrade);
}

export {
  ItemGoldCalculator,
  ItemPrice,
  PlayerInventory,
};
