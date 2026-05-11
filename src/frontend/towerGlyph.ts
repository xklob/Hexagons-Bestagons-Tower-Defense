/**
 * DOM SVG tower glyphs for build-card buttons.
 *
 * These miniatures mirror the level-one Pixi tower language: the same hex body,
 * core details, and first visible accent treatment used by placed towers.
 */

import type { TowerAttackKind, TowerTypeId, Vec2 } from "../index.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const GLYPH_CENTER = { x: 20, y: 20 } as const;
const BODY_RADIUS = 16.2;
const CORE_RADIUS = 6.1;
const INNER_CORE_RADIUS = 2.6;
const HEX_VERTEX_ROTATION_DEGREES = -30;

interface TowerGlyphModel {
  towerType: TowerTypeId;
  attackKind: TowerAttackKind;
}

/** Creates one decorative, accessible-hidden SVG glyph for a tower build card. */
export function createTowerGlyph(tower: TowerGlyphModel): SVGSVGElement {
  const svg = createSvgElement("svg", {
    class: `tower-glyph ${tower.towerType}`,
    viewBox: "0 0 40 40",
    "aria-hidden": "true",
    focusable: "false"
  }) as SVGSVGElement;

  if (tower.attackKind === "wall") {
    drawWallGlyph(svg);
    return svg;
  }

  drawRegularTowerBase(svg);

  if (tower.attackKind === "bullet") {
    drawBasicLevelOneAccents(svg);
    return svg;
  }

  if (tower.attackKind === "laser") {
    drawLaserLevelOneAccents(svg);
    return svg;
  }

  drawCornerShieldLevelOneAccents(svg);
  return svg;
}

function drawWallGlyph(svg: SVGSVGElement): void {
  svg.append(
    createSvgElement("polygon", {
      class: "tower-glyph-wall-body",
      points: formatPoints(hexVertices(GLYPH_CENTER, BODY_RADIUS))
    }),
    createSvgElement("line", {
      class: "tower-glyph-wall-mark",
      x1: "13",
      y1: "20",
      x2: "27",
      y2: "20"
    }),
    createSvgElement("line", {
      class: "tower-glyph-wall-mark",
      x1: "20",
      y1: "13",
      x2: "20",
      y2: "27"
    })
  );
}

function drawRegularTowerBase(svg: SVGSVGElement): void {
  svg.append(
    createSvgElement("polygon", {
      class: "tower-glyph-body",
      points: formatPoints(hexVertices(GLYPH_CENTER, BODY_RADIUS))
    }),
    createSvgElement("polygon", {
      class: "tower-glyph-core-ring",
      points: formatPoints(hexVertices(GLYPH_CENTER, CORE_RADIUS))
    }),
    createSvgElement("polygon", {
      class: "tower-glyph-core",
      points: formatPoints(hexVertices(GLYPH_CENTER, INNER_CORE_RADIUS))
    })
  );
}

function drawBasicLevelOneAccents(svg: SVGSVGElement): void {
  for (const vertex of hexVertices(GLYPH_CENTER, BODY_RADIUS)) {
    svg.append(
      createSvgElement("polygon", {
        class: "tower-glyph-level-node",
        points: formatPoints(hexVertices(vertex, 1.85))
      })
    );
  }
}

function drawLaserLevelOneAccents(svg: SVGSVGElement): void {
  for (const point of hexVertices(GLYPH_CENTER, BODY_RADIUS)) {
    const outward = unit(subtract(point, GLYPH_CENTER));
    const tangent = perpendicular(outward);
    const base = add(point, scale(outward, -2.45));
    const tip = add(point, scale(outward, 0.75));
    const inner = add(point, scale(outward, -1.3));
    const plate = [
      add(base, scale(tangent, -2.7)),
      tip,
      add(base, scale(tangent, 2.7)),
      inner
    ];

    svg.append(
      createSvgElement("polygon", {
        class: "tower-glyph-fang",
        points: formatPoints(plate)
      })
    );
  }
}

function drawCornerShieldLevelOneAccents(svg: SVGSVGElement): void {
  const points = hexVertices(GLYPH_CENTER, BODY_RADIUS * 0.98);

  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]!;
    const previous = points[(index + 5) % points.length]!;
    const next = points[(index + 1) % points.length]!;
    const corner = lerp(point, GLYPH_CENTER, 0.12);
    const a = lerp(point, previous, 0.16);
    const b = lerp(point, next, 0.16);

    svg.append(
      createSvgElement("line", {
        class: "tower-glyph-corner-shield",
        x1: formatNumber(a.x),
        y1: formatNumber(a.y),
        x2: formatNumber(corner.x),
        y2: formatNumber(corner.y)
      }),
      createSvgElement("line", {
        class: "tower-glyph-corner-shield",
        x1: formatNumber(corner.x),
        y1: formatNumber(corner.y),
        x2: formatNumber(b.x),
        y2: formatNumber(b.y)
      })
    );
  }
}

function createSvgElement(tagName: string, attributes: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG_NS, tagName);

  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, value);
  }

  return node;
}

function hexVertices(center: Vec2, radius: number): Vec2[] {
  const points: Vec2[] = [];

  for (let side = 0; side < 6; side += 1) {
    points.push(polar(center, radius, HEX_VERTEX_ROTATION_DEGREES + side * 60));
  }

  return points;
}

function formatPoints(points: Vec2[]): string {
  return points.map((point) => `${formatNumber(point.x)},${formatNumber(point.y)}`).join(" ");
}

function formatNumber(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}

function polar(center: Vec2, radius: number, degrees: number): Vec2 {
  const radians = (Math.PI / 180) * degrees;

  return {
    x: center.x + Math.cos(radians) * radius,
    y: center.y + Math.sin(radians) * radius
  };
}

function add(a: Vec2, b: Vec2): Vec2 {
  return {
    x: a.x + b.x,
    y: a.y + b.y
  };
}

function subtract(a: Vec2, b: Vec2): Vec2 {
  return {
    x: a.x - b.x,
    y: a.y - b.y
  };
}

function scale(point: Vec2, amount: number): Vec2 {
  return {
    x: point.x * amount,
    y: point.y * amount
  };
}

function unit(point: Vec2): Vec2 {
  const length = Math.hypot(point.x, point.y) || 1;

  return {
    x: point.x / length,
    y: point.y / length
  };
}

function perpendicular(point: Vec2): Vec2 {
  return {
    x: -point.y,
    y: point.x
  };
}

function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  };
}
