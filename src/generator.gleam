//// Random drawings, generated as source code in the draw language.
////
//// Each family below writes code in the same style as examples.gleam: a draw
//// function that turns shape_slider into a count (like turns = 20 + shape_slider / 4),
//// and recursive helper functions that build the list of paths. All of the random
//// choices are made here, once, and written into the source as literals, so the
//// drawing is stable (the draw language's own random built-in would redraw on every
//// evaluation).
////
//// The draw language has only whole numbers and no trigonometry, so a random angle
//// becomes a rotation: a pair of whole numbers (cos and sin, each multiplied by
//// `unit`) that a generated `turn` function applies to a direction. The numbers are
//// worked out here, with generator_ffi.mjs, and written into the source.
////
//// Because recursion makes a drawing's extent hard to predict, every candidate is
//// run through the real parser and evaluator at several slider values, then scaled
//// until its largest coordinate fits the requested size.

import builtins
import drawing
import gleam/float
import gleam/int
import gleam/list
import gleam/string
import parser
import shape.{type Path, Line}

/// The smallest and largest max size a random drawing can have. The canvas's
/// coordinates run from -500 to 500.
pub const min_size = 20

pub const max_size = 500

/// The most paths a generated drawing may have at any slider value.
const path_budget = 1500

/// How many different random drawings to try before giving up.
const attempts = 10

/// How many times to rescale a candidate to bring it close to the requested size.
const calibration_passes = 4

const sample_sliders = [0, 20, 40, 60, 80, 100]

/// The length of a direction in generated code: a direction is a Point that is
/// `unit` long, and a rotation's cos and sin are multiplied by `unit`. A bigger
/// unit rounds less, so shapes that should close (polygons) close more exactly.
const unit = 10_000

/// A random drawing whose points all stay within `size` (clamped to 20..500) of
/// the origin at every slider value: its family name and its source code.
pub fn random_source(size: Int) -> #(String, String) {
  let size = int.clamp(size, min_size, max_size)
  try_families(size, attempts)
}

fn try_families(size: Int, remaining: Int) -> #(String, String) {
  case remaining <= 0 {
    True -> #("line", fallback_source(size))
    False -> {
      let #(name, render) = random_family()
      case calibrate(render, size, size, calibration_passes) {
        Ok(source) -> #(name, source)
        Error(Nil) -> try_families(size, remaining - 1)
      }
    }
  }
}

fn random_family() -> #(String, fn(Int) -> String) {
  case int.random(5) {
    0 -> #("spiral", spiral_family())
    1 -> #("string_art", string_art_family())
    2 -> #("tree", tree_family())
    3 -> #("polygons", polygons_family())
    _ -> #("burst", burst_family())
  }
}

// A drawing that always parses, runs, and fits: one diagonal line.
fn fallback_source(size: Int) -> String {
  lines([
    "fn draw(shape_slider: Int) -> List(Path) {",
    "  [Path(Line(Point("
      <> num(0 - size)
      <> ", "
      <> num(0 - size)
      <> "), Point("
      <> num(size)
      <> ", "
      <> num(size)
      <> ")), 0, 10, 2)]",
    "}",
  ])
}

// ── Fitting a drawing to the requested size ──────────────────────────────────

// Render the family at an effective size, measure it, and adjust that size until
// the drawing's extent is within size (and not much smaller). Error if the
// drawing can't be made to run or fit.
fn calibrate(
  render: fn(Int) -> String,
  size: Int,
  effective: Int,
  passes: Int,
) -> Result(String, Nil) {
  let source = render(effective)
  case measure(source) {
    Error(Nil) -> Error(Nil)
    Ok(#(extent, count)) ->
      case extent <= 0 || count <= 0 || count > path_budget {
        True -> Error(Nil)
        False -> {
          let fits = extent <= size
          let close = extent * 10 >= size * 7
          case fits && close {
            True -> Ok(source)
            False ->
              case passes <= 0 {
                True ->
                  case fits {
                    True -> Ok(source)
                    False -> Error(Nil)
                  }
                False -> {
                  // Don't let a tiny first measurement blow the scale up.
                  let scaled = int.min(effective * size / extent, size * 10)
                  let next = case fits {
                    // Too small: grow by at least one.
                    True -> int.max(scaled, effective + 1)
                    // Too big: shrink by at least one.
                    False -> int.min(scaled, effective - 1)
                  }
                  case next < 1 {
                    True -> Error(Nil)
                    False -> calibrate(render, size, next, passes - 1)
                  }
                }
              }
          }
        }
      }
  }
}

// The largest coordinate magnitude and the largest path count over the sampled
// slider values, or Error if the source fails to parse or evaluate at any of them.
fn measure(source: String) -> Result(#(Int, Int), Nil) {
  list.try_fold(sample_sliders, #(0, 0), fn(best, slider) {
    case run(source, slider) {
      Error(Nil) -> Error(Nil)
      Ok(paths) -> {
        let extent =
          list.fold(paths, 0.0, fn(m, path) { float.max(m, path_extent(path)) })
        let #(best_extent, best_count) = best
        Ok(#(
          int.max(best_extent, float.truncate(float.ceiling(extent))),
          int.max(best_count, list.length(paths)),
        ))
      }
    }
  })
}

fn run(source: String, slider: Int) -> Result(List(Path), Nil) {
  case parser.parse_program(source, builtins.global_frame()) {
    Error(_) -> Error(Nil)
    Ok(program) ->
      case drawing.try_draw(slider, program) {
        Ok(paths) -> Ok(paths)
        Error(_) -> Error(Nil)
      }
  }
}

fn path_extent(path: Path) -> Float {
  case path.shape {
    Line(a, b) ->
      float.max(
        float.max(float.absolute_value(a.x), float.absolute_value(a.y)),
        float.max(float.absolute_value(b.x), float.absolute_value(b.y)),
      )
  }
}

// ── Angles ───────────────────────────────────────────────────────────────────

@external(javascript, "./generator_ffi.mjs", "cosScaled")
fn cos_scaled(degrees: Float, scale: Int) -> Int

@external(javascript, "./generator_ffi.mjs", "sinScaled")
fn sin_scaled(degrees: Float, scale: Int) -> Int

// The cos and sin of an angle, each multiplied by unit: what `turn` needs to
// rotate a direction by that angle (counterclockwise on the screen is negative
// y, so a positive angle turns clockwise on the canvas).
fn rotation(degrees: Float) -> #(Int, Int) {
  #(cos_scaled(degrees, unit), sin_scaled(degrees, unit))
}

// A rotation that also shrinks (or grows) what it turns, by a percentage.
fn shrinking_rotation(degrees: Float, percent: Int) -> #(Int, Int) {
  let scale = unit * percent / 100
  #(cos_scaled(degrees, scale), sin_scaled(degrees, scale))
}

// A random angle, in degrees, from lo to hi: a whole number of tenths of a degree.
fn angle_between(lo: Int, hi: Int) -> Float {
  int.to_float(between(lo * 10, hi * 10)) /. 10.0
}

// The same angle, turned the other way half of the time.
fn either_way(degrees: Float) -> Float {
  case between(0, 1) {
    0 -> degrees
    _ -> 0.0 -. degrees
  }
}

// The source of `turn`, which rotates a direction (or any Point) by the rotation
// whose cos and sin are c and s (each multiplied by unit).
fn turn_function() -> List(String) {
  [
    "fn turn(d: Point, c: Int, s: Int) -> Point {",
    "  Point({ d.x * c - d.y * s } / "
      <> num(unit)
      <> ", { d.x * s + d.y * c } / "
      <> num(unit)
      <> ")",
    "}",
  ]
}

// A Point's source.
fn point(x: Int, y: Int) -> String {
  "Point(" <> num(x) <> ", " <> num(y) <> ")"
}

// A direction's source: the direction at an angle, unit long.
fn direction(degrees: Float) -> String {
  let #(c, s) = rotation(degrees)
  point(c, s)
}

// ── Families ─────────────────────────────────────────────────────────────────
//
// Each family picks its random parameters once, then returns a function that
// writes the source for a given effective size.

// A spiral, like the square_spiral example but turning by a random angle: some
// angles make star polygons, others open rosettes. The segments grow, stay the
// same length, or shrink. More turns as the slider rises.
fn spiral_family() -> fn(Int) -> String {
  let base = between(6, 14)
  let k = 100 / between(6, 24)
  let most_turns = base + 100 / k
  let growth = between(1, 3)
  let mode = between(0, 2)
  let turn_degrees = case between(0, 1) {
    // A star-friendly angle: j of m equal steps around a circle.
    0 -> {
      let m = between(5, 9)
      let j = between(1, m - 1)
      either_way(360.0 *. int.to_float(j) /. int.to_float(m))
    }
    // Any angle at all.
    _ -> either_way(angle_between(20, 160))
  }
  let #(c, s) = rotation(turn_degrees)
  let start = direction(angle_between(0, 359))
  let dt = between(2, 4)
  let thick = between(1, 4)
  let x_pct = between(-20, 20)
  let y_pct = between(-20, 20)
  fn(size) {
    let step = case mode {
      0 -> int.max(1, size * growth / most_turns)
      1 -> int.max(1, size * 2 / 5)
      _ -> int.max(1, size / most_turns)
    }
    let length = case mode {
      0 -> "{ i / " <> num(growth) <> " + 1 } * " <> num(step)
      1 -> num(step)
      _ -> "{ n - i } * " <> num(step)
    }
    lines(
      list.flatten([
        [
          "fn draw(shape_slider: Int) -> List(Path) {",
          "  let turns = " <> num(base) <> " + shape_slider / " <> num(k),
          "  spiral("
            <> point(size * x_pct / 100, size * y_pct / 100)
            <> ", "
            <> start
            <> ", 0, turns)",
          "}",
          "",
          "fn spiral(p: Point, d: Point, i: Int, n: Int) -> List(Path) {",
          "  case i == n {",
          "    True -> []",
          "    False -> {",
          "      let len = " <> length,
          "      let q = Point(p.x + d.x * len / "
            <> num(unit)
            <> ", p.y + d.y * len / "
            <> num(unit)
            <> ")",
          "      [",
          "        Path(Line(p, q), i * "
            <> num(dt)
            <> ", i * "
            <> num(dt)
            <> " + "
            <> num(dt)
            <> ", "
            <> num(thick)
            <> "),",
          "        ..spiral(q, turn(d, "
            <> num(c)
            <> ", "
            <> num(s)
            <> "), i + 1, n)",
          "      ]",
          "    }",
          "  }",
          "}",
          "",
        ],
        turn_function(),
      ]),
    )
  }
}

// Strings stretched between two arms at a random angle apart, like the string_art
// example, repeated around the center by equal turns for rotational symmetry.
// More strings as the slider rises.
fn string_art_family() -> fn(Int) -> String {
  let base = between(6, 12)
  let k = 100 / between(4, 14)
  let wedges = pick([1, 2, 3, 4, 5, 6, 8], 4)
  let arm_a_degrees = angle_between(0, 359)
  let arm_b_degrees = arm_a_degrees +. either_way(angle_between(40, 150))
  let #(c, s) = rotation(360.0 /. int.to_float(wedges))
  let time_step = between(1, 3)
  let window = between(4, 10)
  let thick = between(1, 4)
  let b_pct = between(60, 100)
  fn(size) {
    let arm_a = point(cos_scaled(arm_a_degrees, size), sin_scaled(arm_a_degrees, size))
    let arm_b =
      point(
        cos_scaled(arm_b_degrees, size * b_pct / 100),
        sin_scaled(arm_b_degrees, size * b_pct / 100),
      )
    lines(
      list.flatten([
        [
          "fn draw(shape_slider: Int) -> List(Path) {",
          "  let n = " <> num(base) <> " + shape_slider / " <> num(k),
          "  wedges(0, " <> num(wedges) <> ", n, " <> arm_a <> ", " <> arm_b <> ")",
          "}",
          "",
          "fn wedges(j: Int, m: Int, n: Int, a: Point, b: Point) -> List(Path) {",
          "  case j == m {",
          "    True -> []",
          "    False ->",
          "      list.append(",
          "        strings(0, n, a, b, j * { n + 1 } * " <> num(time_step) <> "),",
          "        wedges(j + 1, m, n, turn(a, "
            <> num(c)
            <> ", "
            <> num(s)
            <> "), turn(b, "
            <> num(c)
            <> ", "
            <> num(s)
            <> ")),",
          "      )",
          "  }",
          "}",
          "",
          "fn strings(i: Int, n: Int, a: Point, b: Point, base: Int) -> List(Path) {",
          "  case i > n {",
          "    True -> []",
          "    False -> {",
          "      let p = Point(a.x * i / n, a.y * i / n)",
          "      let q = Point(b.x * { n - i } / n, b.y * { n - i } / n)",
          "      let t = base + i * " <> num(time_step),
          "      [",
          "        Path(Line(p, q), t, t + "
            <> num(window)
            <> ", "
            <> num(thick)
            <> "),",
          "        ..strings(i + 1, n, a, b, base)",
          "      ]",
          "    }",
          "  }",
          "}",
          "",
        ],
        turn_function(),
      ]),
    )
  }
}

// A tree, like the tree example, but each branch turns by its own random angle and
// shrinks by its own random ratio, the trunk can lean, and some trees have a third
// branch that carries straight on. Deeper branching as the slider rises.
fn tree_family() -> fn(Int) -> String {
  let three_branches = between(0, 2) == 0
  let base = between(3, 5)
  // At most a few hundred paths at slider 100: 2 branches reach 8 levels, 3 reach 6.
  let deepest = case three_branches {
    True -> 6
    False -> 8
  }
  let k = 100 / between(1, deepest - base)
  let lean = angle_between(-25, 25)
  let #(left_c, left_s) =
    shrinking_rotation(angle_between(12, 60), between(58, 82))
  let #(right_c, right_s) =
    shrinking_rotation(0.0 -. angle_between(12, 60), between(58, 82))
  let #(middle_c, middle_s) = shrinking_rotation(0.0, between(55, 80))
  let dt = between(2, 5)
  let trunk_pct = between(20, 30)
  fn(size) {
    let trunk = int.max(1, size * trunk_pct / 100)
    let branch = fn(c: Int, s: Int) {
      "branch(q, turn(d, "
      <> num(c)
      <> ", "
      <> num(s)
      <> "), level + 1, depth)"
    }
    let children = case three_branches {
      False -> [
        "        ..list.append(",
        "          " <> branch(left_c, left_s) <> ",",
        "          " <> branch(right_c, right_s) <> ",",
        "        )",
      ]
      True -> [
        "        ..list.flatten([",
        "          " <> branch(left_c, left_s) <> ",",
        "          " <> branch(middle_c, middle_s) <> ",",
        "          " <> branch(right_c, right_s) <> ",",
        "        ])",
      ]
    }
    lines(
      list.flatten([
        [
          "fn draw(shape_slider: Int) -> List(Path) {",
          "  let depth = " <> num(base) <> " + shape_slider / " <> num(k),
          "  branch("
            <> point(0, size * 7 / 10)
            <> ", "
            <> point(sin_scaled(lean, trunk), 0 - cos_scaled(lean, trunk))
            <> ", 0, depth)",
          "}",
          "",
          "fn branch(p: Point, d: Point, level: Int, depth: Int) -> List(Path) {",
          "  case level == depth {",
          "    True -> []",
          "    False -> {",
          "      let q = Point(p.x + d.x, p.y + d.y)",
          "      [",
          "        Path(Line(p, q), level * "
            <> num(dt)
            <> ", level * "
            <> num(dt)
            <> " + "
            <> num(dt)
            <> ", depth - level),",
        ],
        children,
        [
          "      ]",
          "    }",
          "  }",
          "}",
          "",
        ],
        turn_function(),
      ]),
    )
  }
}

// Nested regular polygons with a random number of sides, each ring twisted from
// the one before by a random angle. More, finer rings as the slider rises.
fn polygons_family() -> fn(Int) -> String {
  let base = between(3, 6)
  let k = 100 / between(3, 10)
  let sides = between(3, 8)
  let #(side_c, side_s) = rotation(360.0 /. int.to_float(sides))
  let #(twist_c, twist_s) = rotation(either_way(angle_between(0, 40)))
  let start = direction(angle_between(0, 359))
  let dt = between(2, 5)
  let window = between(2, 4)
  let thick = between(1, 4)
  fn(size) {
    lines(
      list.flatten([
        [
          "fn draw(shape_slider: Int) -> List(Path) {",
          "  let n = " <> num(base) <> " + shape_slider / " <> num(k),
          "  rings(0, n, " <> start <> ")",
          "}",
          "",
          "fn rings(i: Int, n: Int, v: Point) -> List(Path) {",
          "  case i == n {",
          "    True -> []",
          "    False -> {",
          "      let w = " <> num(size) <> " * { i + 1 } / n",
          "      list.append(",
          "        polygon(0, " <> num(sides) <> ", v, w, i * " <> num(dt) <> "),",
          "        rings(i + 1, n, turn(v, "
            <> num(twist_c)
            <> ", "
            <> num(twist_s)
            <> ")),",
          "      )",
          "    }",
          "  }",
          "}",
          "",
          "fn polygon(j: Int, m: Int, v: Point, w: Int, t: Int) -> List(Path) {",
          "  case j == m {",
          "    True -> []",
          "    False -> {",
          "      let u = turn(v, " <> num(side_c) <> ", " <> num(side_s) <> ")",
          "      let a = Point(v.x * w / " <> num(unit) <> ", v.y * w / " <> num(unit) <> ")",
          "      let b = Point(u.x * w / " <> num(unit) <> ", u.y * w / " <> num(unit) <> ")",
          "      [",
          "        Path(Line(a, b), t + j * "
            <> num(window)
            <> ", t + j * "
            <> num(window)
            <> " + "
            <> num(window)
            <> ", "
            <> num(thick)
            <> "),",
          "        ..polygon(j + 1, m, u, w, t)",
          "      ]",
          "    }",
          "  }",
          "}",
          "",
        ],
        turn_function(),
      ]),
    )
  }
}

// Spokes from a center, each turned from the last by a random angle, with lengths
// that repeat in a ramp (short to long, then short again). More spokes as the
// slider rises.
fn burst_family() -> fn(Int) -> String {
  let base = between(8, 16)
  let k = 100 / between(8, 30)
  let #(c, s) = rotation(either_way(angle_between(5, 40)))
  let start = direction(angle_between(0, 359))
  let cycle = between(2, 4)
  let short_pct = between(25, 60)
  let dt = between(1, 3)
  let thick = between(1, 4)
  let x_pct = between(-15, 15)
  let y_pct = between(-15, 15)
  fn(size) {
    let short = int.max(1, size * short_pct / 100)
    let increase = int.max(1, { size - short } / { cycle - 1 })
    lines(
      list.flatten([
        [
          "fn draw(shape_slider: Int) -> List(Path) {",
          "  let n = " <> num(base) <> " + shape_slider / " <> num(k),
          "  burst("
            <> point(size * x_pct / 100, size * y_pct / 100)
            <> ", "
            <> start
            <> ", 0, n)",
          "}",
          "",
          "fn burst(c: Point, d: Point, i: Int, n: Int) -> List(Path) {",
          "  case i == n {",
          "    True -> []",
          "    False -> {",
          "      let len = "
            <> num(short)
            <> " + { i - { i / "
            <> num(cycle)
            <> " } * "
            <> num(cycle)
            <> " } * "
            <> num(increase),
          "      let q = Point(c.x + d.x * len / "
            <> num(unit)
            <> ", c.y + d.y * len / "
            <> num(unit)
            <> ")",
          "      [",
          "        Path(Line(c, q), i * "
            <> num(dt)
            <> ", i * "
            <> num(dt)
            <> " + "
            <> num(dt)
            <> ", "
            <> num(thick)
            <> "),",
          "        ..burst(c, turn(d, "
            <> num(c)
            <> ", "
            <> num(s)
            <> "), i + 1, n)",
          "      ]",
          "    }",
          "  }",
          "}",
          "",
        ],
        turn_function(),
      ]),
    )
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

// A random integer from lo to hi, both included.
fn between(lo: Int, hi: Int) -> Int {
  lo + int.random(hi - lo + 1)
}

// A random member of options (fallback if there are none).
fn pick(options: List(Int), fallback: Int) -> Int {
  case list.drop(options, int.random(list.length(options))) {
    [choice, ..] -> choice
    [] -> fallback
  }
}

fn num(n: Int) -> String {
  int.to_string(n)
}

fn lines(rows: List(String)) -> String {
  string.join(rows, "\n") <> "\n"
}
