import { createDefaultGameState } from "./createDefaultGameState.js";
import { buildSnapshot } from "./snapshot.js";
import { Simulation } from "../simulation/Simulation.js";
import { FIXED_DT } from "../simulation/constants.js";
import type { GameCommand, GameState, RunSnapshot } from "./types.js";

export class RunController {
  private readonly commandQueue: GameCommand[] = [];
  private readonly simulation = new Simulation();
  private readonly state: GameState;

  constructor(initialState: GameState = createDefaultGameState()) {
    this.state = initialState;
  }

  enqueueCommand(command: GameCommand): void {
    this.commandQueue.push(command);
  }

  tick(dt: number = FIXED_DT): void {
    const commands = this.commandQueue.splice(0);
    this.simulation.tick(this.state, commands, dt);
  }

  getSnapshot(): RunSnapshot {
    return buildSnapshot(this.state);
  }
}
