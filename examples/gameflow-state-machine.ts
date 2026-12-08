/**
 * Gameflow State Machine
 *
 * Related Pattern: ../patterns/event-driven-state-machine.md
 * Related Knowledge: ../knowledge/gameflow.md
 *
 * This example demonstrates:
 * - Tracking game phase transitions (None -> ChampSelect -> InProgress -> Ended)
 * - Validating state transitions
 * - Detecting phase changes via polling
 * - Logging state history
 */

type GamePhase = "None" | "ChampSelect" | "InProgress" | "GameStart" | "WaitingForStats" | "PreEndGame" | "EndGame" | "Reconnect";

interface GameflowSession {
  phase: GamePhase;
  gameId: number;
  timestamp: number;
}

interface StateTransition {
  from: GamePhase;
  to: GamePhase;
  timestamp: number;
}

class GameflowStateMachine {
  private currentState: GameflowSession;
  private history: StateTransition[] = [];
  private lastPolledState: GamePhase = "None";

  // Valid state transitions (not all transitions are valid)
  private validTransitions: Map<GamePhase, GamePhase[]> = new Map([
    ["None", ["ChampSelect", "InProgress"]],
    ["ChampSelect", ["InProgress", "None"]],
    ["InProgress", ["GameStart", "WaitingForStats", "Reconnect"]],
    ["GameStart", ["InProgress"]],
    ["WaitingForStats", ["PreEndGame"]],
    ["PreEndGame", ["EndGame"]],
    ["EndGame", ["None"]],
    ["Reconnect", ["InProgress"]],
  ]);

  constructor(initialPhase: GamePhase = "None", gameId: number = 0) {
    this.currentState = {
      phase: initialPhase,
      gameId,
      timestamp: Date.now(),
    };
  }

  /**
   * Attempt to transition to a new phase.
   * Returns true if transition was valid, false otherwise.
   */
  transitionTo(newPhase: GamePhase, gameId: number): boolean {
    const validNext = this.validTransitions.get(this.currentState.phase) || [];

    if (!validNext.includes(newPhase)) {
      console.warn(
        `Invalid transition: ${this.currentState.phase} -> ${newPhase}`
      );
      return false;
    }

    // Detect game reset (new gameId after EndGame)
    if (this.currentState.phase === "EndGame" && newPhase === "None") {
      console.log(`Game ended: ${this.currentState.gameId}`);
      this.currentState.gameId = 0;
    }

    if (newPhase === "ChampSelect" || newPhase === "InProgress") {
      this.currentState.gameId = gameId;
    }

    const transition: StateTransition = {
      from: this.currentState.phase,
      to: newPhase,
      timestamp: Date.now(),
    };

    this.history.push(transition);
    this.currentState.phase = newPhase;
    this.currentState.timestamp = transition.timestamp;

    console.log(
      `Transition: ${transition.from} -> ${transition.to} at ${new Date(
        transition.timestamp
      ).toISOString()}`
    );

    return true;
  }

  /**
   * Poll for state changes.
   * In production, would call /lol-gameflow-v1/gameflow-metadata
   */
  async pollGameflowState(
    getPhaseFromApi: () => Promise<{ phase: GamePhase; gameId: number }>
  ): Promise<boolean> {
    try {
      const response = await getPhaseFromApi();
      const { phase, gameId } = response;

      if (phase !== this.lastPolledState) {
        this.lastPolledState = phase;
        return this.transitionTo(phase, gameId);
      }

      return true;
    } catch (error) {
      console.error("Failed to poll gameflow state:", error);
      return false;
    }
  }

  /**
   * Get current state without mutation.
   */
  getState(): Readonly<GameflowSession> {
    return Object.freeze({ ...this.currentState });
  }

  /**
   * Check if game is active (in-game phase).
   */
  isInGame(): boolean {
    return (
      this.currentState.phase === "InProgress" ||
      this.currentState.phase === "GameStart"
    );
  }

  /**
   * Check if champion selection is active.
   */
  isInChampSelect(): boolean {
    return this.currentState.phase === "ChampSelect";
  }

  /**
   * Get transition history (last N transitions).
   */
  getHistory(limit: number = 10): StateTransition[] {
    return this.history.slice(-limit);
  }
}

// Example usage
async function exampleUsage() {
  const machine = new GameflowStateMachine("None", 0);

  // Mock API
  const mockApi = async (phase: GamePhase, gameId: number) => {
    return { phase, gameId };
  };

  // Simulate state transitions
  console.log("Initial state:", machine.getState());

  // Transition to champ select
  await machine.pollGameflowState(() =>
    mockApi("ChampSelect", 123456)
  );

  // Transition to in-progress
  await machine.pollGameflowState(() =>
    mockApi("InProgress", 123456)
  );

  // Check in-game status
  console.log("Is in game?", machine.isInGame()); // true

  // Transition to end game
  await machine.pollGameflowState(() =>
    mockApi("EndGame", 123456)
  );

  // Transition back to None
  await machine.pollGameflowState(() =>
    mockApi("None", 0)
  );

  console.log("Final state:", machine.getState());
  console.log("History:", machine.getHistory());
}

export { GameflowStateMachine, GamePhase, GameflowSession, StateTransition };
