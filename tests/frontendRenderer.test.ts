/**
 * Coverage-focused tests for the Pixi board renderer.
 *
 * The renderer is tested with fake Pixi `Graphics` and particle classes so
 * Vitest can exercise draw decisions without requiring a WebGL or canvas
 * runtime.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIXED_DT, RunController, type RunSnapshot } from "../src/index.js";
import { COLORS } from "../src/frontend/constants.js";

const pixi = vi.hoisted(() => {
  class FakeGraphics {
    readonly calls: Array<{ name: string; args: unknown[] }> = [];
    destroyed = false;

    clear(): this {
      this.calls.push({ name: "clear", args: [] });
      return this;
    }

    destroy(): void {
      this.destroyed = true;
      this.calls.push({ name: "destroy", args: [] });
    }

    poly(points: number[]): this {
      this.calls.push({ name: "poly", args: [points] });
      return this;
    }

    fill(options: unknown): this {
      this.calls.push({ name: "fill", args: [options] });
      return this;
    }

    stroke(options: unknown): this {
      this.calls.push({ name: "stroke", args: [options] });
      return this;
    }

    circle(x: number, y: number, radius: number): this {
      this.calls.push({ name: "circle", args: [x, y, radius] });
      return this;
    }

    roundRect(x: number, y: number, width: number, height: number, radius: number): this {
      this.calls.push({ name: "roundRect", args: [x, y, width, height, radius] });
      return this;
    }

    moveTo(x: number, y: number): this {
      this.calls.push({ name: "moveTo", args: [x, y] });
      return this;
    }

    lineTo(x: number, y: number): this {
      this.calls.push({ name: "lineTo", args: [x, y] });
      return this;
    }

    rect(x: number, y: number, width: number, height: number): this {
      this.calls.push({ name: "rect", args: [x, y, width, height] });
      return this;
    }
  }

  class FakeParticle {
    x = 0;
    y = 0;
    scaleX = 1;
    scaleY = 1;
    anchorX = 0;
    anchorY = 0;
    rotation = 0;
    tint = 0xffffff;
    alpha = 1;
    color = 0xffffffff;
    texture: unknown;

    constructor(options: { texture: unknown; anchorX?: number; anchorY?: number; tint?: number; alpha?: number; scaleX?: number; scaleY?: number; rotation?: number }) {
      this.texture = options.texture;
      this.anchorX = options.anchorX ?? 0;
      this.anchorY = options.anchorY ?? 0;
      this.tint = options.tint ?? 0xffffff;
      this.alpha = options.alpha ?? 1;
      this.scaleX = options.scaleX ?? 1;
      this.scaleY = options.scaleY ?? 1;
      this.rotation = options.rotation ?? 0;
    }
  }

  class FakeParticleContainer {
    readonly calls: Array<{ name: string; args: unknown[] }> = [];
    readonly particleChildren: FakeParticle[] = [];
    blendMode = "normal";
    destroyed = false;

    constructor(readonly options: unknown) {}

    addParticle(...particles: FakeParticle[]): FakeParticle {
      this.calls.push({ name: "addParticle", args: particles });
      this.particleChildren.push(...particles);
      return particles[0]!;
    }

    removeParticle(...particles: FakeParticle[]): FakeParticle {
      this.calls.push({ name: "removeParticle", args: particles });

      for (const particle of particles) {
        const index = this.particleChildren.indexOf(particle);

        if (index >= 0) {
          this.particleChildren.splice(index, 1);
        }
      }

      return particles[0]!;
    }

    update(): void {
      this.calls.push({ name: "update", args: [] });
    }

    destroy(): void {
      this.destroyed = true;
      this.calls.push({ name: "destroy", args: [] });
    }
  }

  return {
    FakeParticle,
    FakeParticleContainer,
    FakeGraphics,
    particleContainers: [] as FakeParticleContainer[],
    instances: [] as FakeGraphics[]
  };
});

vi.mock("pixi.js", () => ({
  Container: class FakeContainer {},
  Particle: pixi.FakeParticle,
  ParticleContainer: class extends pixi.FakeParticleContainer {
    constructor(options: unknown) {
      super(options);
      pixi.particleContainers.push(this);
    }
  },
  Graphics: class extends pixi.FakeGraphics {
    constructor() {
      super();
      pixi.instances.push(this);
    }
  },
  Texture: {
    WHITE: { id: "white-texture" }
  }
}));

import {
  BoardRenderer,
  chooseTileFill,
  drawCombatEffect,
  drawEnemyBars,
  drawEnemyBody,
  drawSupportAura
} from "../src/frontend/boardRenderer.js";
import { drawProjectile } from "../src/frontend/projectileRenderer.js";
import {
  drawTowerBody,
  drawTowerGhost,
  drawTowerLevelAccents
} from "../src/frontend/towerRenderer.js";
import { ParticleEffectRenderer } from "../src/frontend/particleEffectRenderer.js";

describe("board renderer", () => {
  beforeEach(() => {
    pixi.instances.length = 0;
    pixi.particleContainers.length = 0;
  });

  it("renders board, path, selection, tower, projectile, combat, and enemy layers", () => {
    const stage = { addChild: vi.fn() };
    const renderer = new BoardRenderer(stage as never, { width: 900, height: 640 });
    const snapshot = buildBusySnapshot();
    const selectedTower = snapshot.towerCatalog.find((tower) => tower.towerType === "basic");
    const selectedTile = snapshot.board.tiles.find((tile) => tile.id === "-1,0");
    const placedTower = snapshot.towers.find((tower) => tower.tileId === "-1,0");

    if (!selectedTower || !selectedTile || !placedTower) {
      throw new Error("Expected renderer test fixtures.");
    }

    const layout = renderer.render({
      snapshot,
      selectedTile,
      selectedTower,
      placedTower,
      setupUnlocked: false
    });

    expect(stage.addChild).toHaveBeenCalledWith(...pixi.instances);
    expect(layout.scale).toBeGreaterThan(0);
    expect(pixi.instances.flatMap((graphics) => graphics.calls.map((call) => call.name))).toEqual(
      expect.arrayContaining(["clear", "poly", "fill", "stroke", "circle", "moveTo", "lineTo", "rect"])
    );

    renderer.render({
      snapshot,
      selectedTile: snapshot.board.tiles.find((tile) => tile.id === "-1,-1"),
      selectedTower,
      placedTower: undefined,
      setupUnlocked: true
    });

    renderer.render({
      snapshot: { ...snapshot, board: { ...snapshot.board, currentPath: [] } },
      selectedTile: undefined,
      selectedTower,
      placedTower: undefined,
      setupUnlocked: true
    });

    renderer.destroy();
    expect(pixi.instances.every((graphics) => graphics.destroyed)).toBe(true);
    expect(pixi.particleContainers.every((container) => container.destroyed)).toBe(true);
  });

  it("draws all tower, enemy, support, meter, and combat variants", () => {
    const graphics = new pixi.FakeGraphics();
    const center = { x: 50, y: 60 };
    const layout = { offsetX: 0, offsetY: 0, scale: 2, tileRadius: 28 };

    for (const attackKind of ["bullet", "laser", "missile", "boost", "wall"] as const) {
      drawTowerBody(graphics as never, makeTowerBody(attackKind), center, 32);
      drawTowerGhost(graphics as never, attackKind, center, 32);
    }

    for (const enemyType of ["drone", "fast", "shielded", "support", "boss"] as const) {
      drawEnemyBody(graphics as never, makeEnemy(enemyType), center, 12);
    }

    drawSupportAura(graphics as never, makeEnemy("support", { supportShieldRadius: 30 }), layout);
    drawSupportAura(graphics as never, makeEnemy("drone", { supportShieldRadius: null }), layout);
    drawEnemyBars(graphics as never, makeEnemy("shielded", { baseShieldHp: 5, baseShieldMax: 10, bonusShieldHp: 3, bonusShieldMax: 6 }), center, 12, layout);
    drawEnemyBars(graphics as never, makeEnemy("drone", { hp: -5, maxHp: 0 }), center, 12, layout);
    drawCombatEffect(graphics as never, { id: "laser-effect", effectType: "laser", sourceTowerId: "tower", start: { x: 0, y: 0 }, end: { x: 10, y: 20 }, width: 3, progressRatio: 0.25 }, layout);
    drawCombatEffect(graphics as never, { id: "impact-effect", effectType: "projectileImpact", sourceTowerId: "tower", position: { x: 1, y: 2 }, radius: 5, progressRatio: 0.4 }, layout);
    drawCombatEffect(graphics as never, { id: "explosion-effect", effectType: "explosion", sourceTowerId: "tower", position: { x: 1, y: 2 }, radius: 12, progressRatio: 0.8 }, layout);

    expect(graphics.calls.map((call) => call.name)).toEqual(
      expect.arrayContaining(["poly", "roundRect", "circle", "moveTo", "lineTo", "rect", "stroke", "fill"])
    );
  });

  it("draws Basic bullets as smaller dots and Missile projectiles as a hollow glowing capsule glyph", () => {
    const layout = { offsetX: 0, offsetY: 0, scale: 1, tileRadius: 28 };
    const basicGraphics = new pixi.FakeGraphics();
    const missileGraphics = new pixi.FakeGraphics();

    drawProjectile(
      basicGraphics as never,
      makeProjectileSnapshot("bullet", { radius: 9, previousPosition: { x: 0, y: 0 }, position: { x: 9, y: 0 }, velocity: { x: 9, y: 0 } }),
      layout
    );
    drawProjectile(
      missileGraphics as never,
      makeProjectileSnapshot("missile", { radius: 6, previousPosition: { x: 0, y: 0 }, position: { x: 18, y: 0 }, velocity: { x: 18, y: 0 } }),
      layout
    );

    expect(getCircleRadii(basicGraphics.calls)).toContain(3);
    expect(getStrokeOptions(basicGraphics.calls)).toContainEqual(expect.objectContaining({ color: COLORS.projectile }));
    expect(getFillOptions(missileGraphics.calls)).toEqual([]);
    expect(countCalls(missileGraphics.calls, "poly")).toBe(6);
    expect(countCalls(missileGraphics.calls, "lineTo")).toBeGreaterThan(20);
    expect(getStrokeOptions(missileGraphics.calls)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ color: COLORS.hackerGreen, alpha: 0.24, width: expect.any(Number) }),
        expect.objectContaining({ color: COLORS.hackerGreen, alpha: 0.96, width: expect.any(Number) }),
        expect.objectContaining({ color: COLORS.hackerGreen, alpha: 0.18, width: expect.any(Number) }),
        expect.objectContaining({ color: COLORS.hackerGreen, alpha: 0.94, width: expect.any(Number) })
      ])
    );
    expect(getStrokeOptions(missileGraphics.calls).some((options) => (options.width ?? 0) > 1)).toBe(true);
    expect(getStrokeOptions(missileGraphics.calls).every((options) => (options.width ?? 0) < 1.5)).toBe(true);
  });

  it("keeps Missile glyph drawing stable for zero-length snapshot movement segments", () => {
    const layout = { offsetX: 0, offsetY: 0, scale: 1, tileRadius: 28 };
    const velocityFallbackGraphics = new pixi.FakeGraphics();
    const defaultFallbackGraphics = new pixi.FakeGraphics();

    drawProjectile(
      velocityFallbackGraphics as never,
      makeProjectileSnapshot("missile", {
        previousPosition: { x: 5, y: 5 },
        position: { x: 5, y: 5 },
        velocity: { x: 0, y: 12 }
      }),
      layout
    );
    drawProjectile(
      defaultFallbackGraphics as never,
      makeProjectileSnapshot("missile", {
        previousPosition: { x: 5, y: 5 },
        position: { x: 5, y: 5 },
        velocity: { x: 0, y: 0 }
      }),
      layout
    );

    expect(countCalls(velocityFallbackGraphics.calls, "poly")).toBe(6);
    expect(countCalls(defaultFallbackGraphics.calls, "poly")).toBe(6);
  });

  it("draws tower bodies and ghosts at blocker scale", () => {
    const center = { x: 100, y: 120 };
    const tileRadius = 40;
    const expectedFootprintRadius = tileRadius * 0.9;

    for (const attackKind of ["bullet", "laser", "missile", "boost", "wall"] as const) {
      const bodyGraphics = new pixi.FakeGraphics();
      const ghostGraphics = new pixi.FakeGraphics();

      drawTowerBody(bodyGraphics as never, makeTowerBody(attackKind), center, tileRadius);
      drawTowerGhost(ghostGraphics as never, attackKind, center, tileRadius);

      expect(maxVisualExtent(bodyGraphics.calls, center)).toBeGreaterThanOrEqual(expectedFootprintRadius);
      expect(maxVisualExtent(ghostGraphics.calls, center)).toBeGreaterThanOrEqual(expectedFootprintRadius);
    }
  });

  it("uses dark board-colored interiors for regular tower bodies and ghosts", () => {
    const center = { x: 100, y: 120 };
    const tileRadius = 40;

    for (const attackKind of ["bullet", "laser", "missile", "boost"] as const) {
      const bodyGraphics = new pixi.FakeGraphics();
      const ghostGraphics = new pixi.FakeGraphics();

      drawTowerBody(bodyGraphics as never, makeTowerBody(attackKind), center, tileRadius);
      drawTowerGhost(ghostGraphics as never, attackKind, center, tileRadius);

      expect(getFillOptions(bodyGraphics.calls)[0]).toEqual({ color: COLORS.tile, alpha: 0.96 });
      expect(getFillOptions(ghostGraphics.calls)[0]).toEqual({ color: COLORS.tile, alpha: 0.24 });
      expect(getStrokeOptions(bodyGraphics.calls)[0]?.color).toBe(getExpectedTowerAccentColor(attackKind));
      expect(getStrokeOptions(ghostGraphics.calls)[0]?.color).toBe(getExpectedTowerAccentColor(attackKind));
    }

    const wallBody = new pixi.FakeGraphics();
    const wallGhost = new pixi.FakeGraphics();

    drawTowerBody(wallBody as never, makeTowerBody("wall"), center, tileRadius);
    drawTowerGhost(wallGhost as never, "wall", center, tileRadius);

    expect(getFillOptions(wallBody.calls)[0]).toEqual({ color: COLORS.wall, alpha: 0.96 });
    expect(getFillOptions(wallGhost.calls)[0]).toEqual({ color: COLORS.wall, alpha: 0.3 });
  });

  it("uses accent-colored nested hex details for regular tower bodies and ghosts", () => {
    const center = { x: 100, y: 120 };
    const tileRadius = 40;

    for (const attackKind of ["bullet", "laser", "missile", "boost"] as const) {
      const bodyGraphics = new pixi.FakeGraphics();
      const ghostGraphics = new pixi.FakeGraphics();
      const accentColor = getExpectedTowerAccentColor(attackKind);

      drawTowerBody(bodyGraphics as never, makeTowerBody(attackKind, { level: 0 }), center, tileRadius);
      drawTowerGhost(ghostGraphics as never, attackKind, center, tileRadius);

      expect(getFillOptions(bodyGraphics.calls).find((options) => options.color === accentColor)?.alpha).toBeCloseTo(0.92);
      expect(getFillOptions(ghostGraphics.calls).find((options) => options.color === accentColor)?.alpha).toBeCloseTo(0.52);
      expect(getStrokeOptions(bodyGraphics.calls).filter((options) => options.color === accentColor).length).toBeGreaterThanOrEqual(3);
      expect(getStrokeOptions(ghostGraphics.calls).filter((options) => options.color === accentColor).length).toBeGreaterThanOrEqual(3);
      expect(bodyGraphics.calls.some((call) => call.name === "roundRect")).toBe(false);
      expect(ghostGraphics.calls.some((call) => call.name === "roundRect")).toBe(false);
      expect(bodyGraphics.calls.some((call) => call.name === "circle")).toBe(false);
      expect(ghostGraphics.calls.some((call) => call.name === "circle")).toBe(false);
    }
  });

  it("draws selected tower-specific level accents by visible level density", () => {
    const center = { x: 100, y: 120 };
    const tileRadius = 40;

    const basicLevelOne = new pixi.FakeGraphics();
    const basicLevelTwo = new pixi.FakeGraphics();
    const basicLevelThree = new pixi.FakeGraphics();
    const basicLevelFour = new pixi.FakeGraphics();
    const basicLevelFive = new pixi.FakeGraphics();

    drawTowerLevelAccents(basicLevelOne as never, makeTowerBody("bullet", { level: 1 }), center, tileRadius);
    drawTowerLevelAccents(basicLevelTwo as never, makeTowerBody("bullet", { level: 2 }), center, tileRadius);
    drawTowerLevelAccents(basicLevelThree as never, makeTowerBody("bullet", { level: 3 }), center, tileRadius);
    drawTowerLevelAccents(basicLevelFour as never, makeTowerBody("bullet", { level: 4 }), center, tileRadius);
    drawTowerLevelAccents(basicLevelFive as never, makeTowerBody("bullet", { level: 5 }), center, tileRadius);

    expect(countCalls(basicLevelOne.calls, "poly")).toBe(6);
    expect(countCalls(basicLevelTwo.calls, "poly")).toBe(12);
    expect(countCalls(basicLevelThree.calls, "poly")).toBe(18);
    expect(countCalls(basicLevelFour.calls, "poly")).toBe(24);
    expect(countCalls(basicLevelFive.calls, "poly")).toBe(30);
    expect(getFillOptions(basicLevelOne.calls)).toEqual(
      Array.from({ length: 6 }, () => ({ color: COLORS.command, alpha: 0.82 }))
    );
    expect(maxVisualExtent(basicLevelFive.calls, center)).toBeLessThanOrEqual(tileRadius + 0.001);

    for (const level of [1, 2, 3, 4, 5]) {
      const laserGraphics = new pixi.FakeGraphics();
      drawTowerLevelAccents(laserGraphics as never, makeTowerBody("laser", { level }), center, tileRadius);
      expect(getFillOptions(laserGraphics.calls).filter((options) => options.color === COLORS.path)).toHaveLength(level * 6);

      const missileGraphics = new pixi.FakeGraphics();
      drawTowerLevelAccents(missileGraphics as never, makeTowerBody("missile", { level }), center, tileRadius);
      expect(countCalls(missileGraphics.calls, "lineTo")).toBe(level * 12);

      const boostGraphics = new pixi.FakeGraphics();
      drawTowerLevelAccents(boostGraphics as never, makeTowerBody("boost", { level }), center, tileRadius);
      expect(getStrokeOptions(boostGraphics.calls).filter((options) => options.color === COLORS.projectile)).toHaveLength(level * 12);

      if (level === 5) {
        expect(maxVisualExtent(laserGraphics.calls, center)).toBeLessThan(tileRadius);
      }
    }

    const wallGraphics = new pixi.FakeGraphics();
    drawTowerLevelAccents(wallGraphics as never, makeTowerBody("wall"), center, tileRadius);
    expect(wallGraphics.calls).toHaveLength(0);

    const emptyGraphics = new pixi.FakeGraphics();
    drawTowerLevelAccents(emptyGraphics as never, makeTowerBody("bullet", { level: 0 }), center, tileRadius);
    expect(getFillOptions(emptyGraphics.calls)).toHaveLength(0);
  });

  it("chooses semantic tile fills by board role", () => {
    const tile = new RunController().getSnapshot().board.tiles[0];

    if (!tile) {
      throw new Error("Expected a board tile.");
    }

    expect(chooseTileFill(tile, true, false)).toBe(COLORS.entrance);
    expect(chooseTileFill(tile, false, true)).toBe(COLORS.goal);
    expect(chooseTileFill({ ...tile, blocked: true }, false, false)).toBe(COLORS.tileBlocked);
    expect(chooseTileFill({ ...tile, buildable: true, blocked: false }, false, false)).toBe(COLORS.tileBuildable);
    expect(chooseTileFill({ ...tile, buildable: false, blocked: false }, false, false)).toBe(COLORS.tile);
  });

  it("creates, updates, and removes particle bursts for snapshot combat effects", () => {
    const stage = { addChild: vi.fn() };
    const renderer = new ParticleEffectRenderer(stage as never);
    const layout = { offsetX: 0, offsetY: 0, scale: 2, tileRadius: 28 };
    const snapshot = buildBusySnapshot();

    renderer.render(
      {
        ...snapshot,
        combatEffects: [
          {
            id: "explosion-effect",
            effectType: "explosion",
            sourceTowerId: "tower",
            position: { x: 1, y: 2 },
            radius: 12,
            progressRatio: 0.25
          },
          {
            id: "death-effect",
            effectType: "enemyDeath",
            sourceId: "tower",
            enemyType: "boss",
            position: { x: 2, y: 3 },
            radius: 40,
            progressRatio: 0.1
          },
          {
            id: "drone-death-effect",
            effectType: "enemyDeath",
            sourceId: "tower",
            enemyType: "drone",
            position: { x: 3, y: 4 },
            radius: 16,
            progressRatio: 0.2
          },
          {
            id: "fast-death-effect",
            effectType: "enemyDeath",
            sourceId: "tower",
            enemyType: "fast",
            position: { x: 4, y: 5 },
            radius: 14,
            progressRatio: 0.3
          },
          {
            id: "shielded-death-effect",
            effectType: "enemyDeath",
            sourceId: "tower",
            enemyType: "shielded",
            position: { x: 5, y: 6 },
            radius: 18,
            progressRatio: 0.4
          },
          {
            id: "support-death-effect",
            effectType: "enemyDeath",
            sourceId: "tower",
            enemyType: "support",
            position: { x: 6, y: 7 },
            radius: 18,
            progressRatio: 0.5
          },
          {
            id: "shield-effect",
            effectType: "shieldBreak",
            sourceId: "tower",
            shieldKind: "support",
            enemyType: "shielded",
            position: { x: 4, y: 5 },
            radius: 20,
            progressRatio: 0.5
          },
          {
            id: "base-shield-effect",
            effectType: "shieldBreak",
            sourceId: "tower",
            shieldKind: "base",
            enemyType: "shielded",
            position: { x: 5, y: 6 },
            radius: 18,
            progressRatio: 0.35
          },
          {
            id: "laser-effect",
            effectType: "laser",
            sourceTowerId: "tower",
            start: { x: 0, y: 0 },
            end: { x: 10, y: 20 },
            width: 3,
            progressRatio: 0.25
          }
        ]
      },
      layout
    );

    const particleContainer = pixi.particleContainers[0];

    expect(stage.addChild).toHaveBeenCalledWith(particleContainer);
    expect(particleContainer?.blendMode).toBe("add");
    expect(particleContainer?.particleChildren.length).toBeGreaterThan(0);
    expect(particleContainer?.particleChildren.some((particle) => particle.x !== 0 || particle.y !== 0)).toBe(true);
    expect(particleContainer?.particleChildren.some((particle) => particle.scaleX > particle.scaleY * 2)).toBe(true);
    expect(particleContainer?.particleChildren.some((particle) => particle.tint === 0xffffff)).toBe(true);

    renderer.render(
      {
        ...snapshot,
        combatEffects: [
          {
            id: "explosion-effect",
            effectType: "explosion",
            sourceTowerId: "tower",
            position: { x: 1, y: 2 },
            radius: 12,
            progressRatio: 0.75
          }
        ]
      },
      layout
    );

    renderer.render({ ...snapshot, combatEffects: [] }, layout);

    expect(particleContainer?.particleChildren).toHaveLength(0);
    expect(particleContainer?.calls.map((call) => call.name)).toEqual(expect.arrayContaining(["addParticle", "removeParticle", "update"]));

    renderer.destroy();
    expect(particleContainer?.destroyed).toBe(true);
  });
});

function buildBusySnapshot(): RunSnapshot {
  const controller = new RunController();

  for (const [tileId, towerType] of [
    ["-1,0", "basic"],
    ["-1,-1", "laser"],
    ["-1,1", "missile"],
    ["-2,1", "boost"]
  ] as const) {
    controller.enqueueCommand({ type: "buildTower", tileId, towerType, commandId: `build-${tileId}` });
    controller.tick(FIXED_DT);
  }

  controller.enqueueCommand({ type: "startRun", commandId: "start" });
  for (let tick = 0; tick < 100; tick += 1) {
    controller.tick(FIXED_DT);
  }

  const snapshot = controller.getSnapshot();

  return {
    ...snapshot,
    enemies: [
      makeEnemy("drone"),
      makeEnemy("fast"),
      makeEnemy("shielded", { baseShieldHp: 10, baseShieldMax: 20 }),
      makeEnemy("support", { supportShieldRadius: 48 }),
      makeEnemy("boss", { bonusShieldHp: 12, bonusShieldMax: 30 })
    ],
    projectiles: [
      {
        id: "projectile-test",
        projectileType: "missile",
        targetEnemyId: "enemy-drone",
        previousPosition: { x: 0, y: 0 },
        position: { x: 12, y: 8 },
        velocity: { x: 12, y: 8 },
        radius: 2,
        splashRadius: 44,
        destroyed: false
      }
    ],
    combatEffects: [
      {
        id: "laser-effect",
        effectType: "laser",
        sourceTowerId: "tower-laser",
        start: { x: 0, y: 0 },
        end: { x: 20, y: 10 },
        width: 2,
        progressRatio: 0.4
      },
      {
        id: "impact-effect",
        effectType: "projectileImpact",
        sourceTowerId: "tower-basic",
        position: { x: 3, y: 6 },
        radius: 5,
        progressRatio: 0.1
      },
      {
        id: "explosion-effect",
        effectType: "explosion",
        sourceTowerId: "tower-missile",
        position: { x: 4, y: 8 },
        radius: 12,
        progressRatio: 0.2
      }
    ]
  } as RunSnapshot;
}

function maxVisualExtent(
  calls: Array<{ name: string; args: unknown[] }>,
  center: { x: number; y: number }
): number {
  let maxExtent = 0;

  for (const call of calls) {
    if (call.name === "circle") {
      maxExtent = Math.max(maxExtent, call.args[2] as number);
      continue;
    }

    if (call.name === "poly") {
      const points = call.args[0] as number[];

      for (let index = 0; index < points.length; index += 2) {
        maxExtent = Math.max(maxExtent, distanceFromCenter(points[index] ?? center.x, points[index + 1] ?? center.y, center));
      }

      continue;
    }

    if (call.name === "roundRect") {
      const [x, y, width, height] = call.args as [number, number, number, number, number];

      maxExtent = Math.max(
        maxExtent,
        distanceFromCenter(x, y, center),
        distanceFromCenter(x + width, y, center),
        distanceFromCenter(x, y + height, center),
        distanceFromCenter(x + width, y + height, center)
      );
    }
  }

  return maxExtent;
}

/** Builds the minimal projectile snapshot fields needed by projectile drawing tests. */
function makeProjectileSnapshot(
  projectileType: RunSnapshot["projectiles"][number]["projectileType"],
  overrides: Partial<RunSnapshot["projectiles"][number]> = {}
): RunSnapshot["projectiles"][number] {
  return {
    id: `${projectileType}-projectile`,
    projectileType,
    targetEnemyId: projectileType === "missile" ? "enemy-target" : null,
    previousPosition: { x: 0, y: 0 },
    position: { x: 1, y: 0 },
    velocity: { x: 1, y: 0 },
    radius: projectileType === "missile" ? 6 : 4,
    splashRadius: projectileType === "missile" ? 44 : null,
    destroyed: false,
    ...overrides
  };
}

/** Extracts radii from fake Pixi circle calls. */
function getCircleRadii(calls: Array<{ name: string; args: unknown[] }>): number[] {
  return calls
    .filter((call) => call.name === "circle")
    .map((call) => call.args[2] as number);
}

function distanceFromCenter(x: number, y: number, center: { x: number; y: number }): number {
  return Math.hypot(x - center.x, y - center.y);
}

/** Builds the minimal placed-tower snapshot fields needed by tower drawing tests. */
function makeTowerBody(
  attackKind: RunSnapshot["towers"][number]["attackKind"],
  overrides: Partial<Pick<RunSnapshot["towers"][number], "level" | "maxLevel">> = {}
): Pick<RunSnapshot["towers"][number], "attackKind" | "level" | "maxLevel"> {
  return {
    attackKind,
    level: 1,
    maxLevel: attackKind === "wall" ? 1 : 5,
    ...overrides
  };
}

/** Extracts fill style arguments so tests can count level pip markers. */
function getFillOptions(calls: Array<{ name: string; args: unknown[] }>): Array<{ color: number; alpha?: number }> {
  return calls.filter((call) => call.name === "fill").map((call) => call.args[0] as { color: number; alpha?: number });
}

/** Extracts stroke style arguments so tests can assert tower and projectile outline accents. */
function getStrokeOptions(calls: Array<{ name: string; args: unknown[] }>): Array<{ color: number; alpha?: number; width?: number }> {
  return calls.filter((call) => call.name === "stroke").map((call) => call.args[0] as { color: number; alpha?: number; width?: number });
}

function countCalls(calls: Array<{ name: string; args: unknown[] }>, name: string): number {
  return calls.filter((call) => call.name === name).length;
}

function getExpectedTowerAccentColor(attackKind: Exclude<RunSnapshot["towers"][number]["attackKind"], "wall">): number {
  if (attackKind === "missile") {
    return COLORS.threat;
  }

  if (attackKind === "bullet") {
    return COLORS.command;
  }

  if (attackKind === "boost") {
    return COLORS.projectile;
  }

  return COLORS.path;
}

function makeEnemy(
  enemyType: RunSnapshot["enemies"][number]["enemyType"],
  overrides: Partial<RunSnapshot["enemies"][number]> = {}
): RunSnapshot["enemies"][number] {
  return {
    id: `${enemyType}-test`,
    enemyType,
    position: { x: 5, y: 10 },
    radius: 5,
    hp: 20,
    maxHp: 30,
    baseShieldHp: 0,
    baseShieldMax: 0,
    bonusShieldHp: 0,
    bonusShieldMax: 0,
    supportShieldRadius: null,
    ...overrides
  } as RunSnapshot["enemies"][number];
}
