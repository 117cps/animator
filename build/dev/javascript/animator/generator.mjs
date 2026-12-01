//# sourceMappingURL=generator.mjs.map
import * as $float from "../gleam_stdlib/gleam/float.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $string from "../gleam_stdlib/gleam/string.mjs";
import * as $builtins from "./builtins.mjs";
import * as $drawing from "./drawing.mjs";
import { sinScaled as sin_scaled, cosScaled as cos_scaled } from "./generator_ffi.mjs";
import {
  Ok,
  Error,
  toList,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  divideFloat,
  divideInt,
} from "./gleam.mjs";
import * as $parser from "./parser.mjs";
import * as $shape from "./shape.mjs";
import { Line } from "./shape.mjs";

/**
 * How many different random drawings to try before giving up.
 * 
 * @ignore
 */
const attempts = 10;

/**
 * How many times to rescale a candidate to bring it close to the requested size.
 * 
 * @ignore
 */
const calibration_passes = 4;

/**
 * The most paths a generated drawing may have at any slider value.
 * 
 * @ignore
 */
const path_budget = 1500;

const sample_sliders = /* @__PURE__ */ listPrepend(
  0,
  listPrepend(
    20,
    listPrepend(
      40,
      listPrepend(60, listPrepend(80, listPrepend(100, $List$Empty$const))),
    ),
  ),
);

/**
 * The length of a direction in generated code: a direction is a Point that is
 * `unit` long, and a rotation's cos and sin are multiplied by `unit`. A bigger
 * unit rounds less, so shapes that should close (polygons) close more exactly.
 * 
 * @ignore
 */
const unit = 10_000;

export const max_size = 500;

/**
 * The smallest and largest max size a random drawing can have. The canvas's
 * coordinates run from -500 to 500.
 */
export const min_size = 20;

function path_extent(path) {
  let $ = path.shape;
  let a = $.start;
  let b = $.end;
  return $float.max(
    $float.max($float.absolute_value(a.x), $float.absolute_value(a.y)),
    $float.max($float.absolute_value(b.x), $float.absolute_value(b.y)),
  );
}

function run(source, slider) {
  let $ = $parser.parse_program(source, $builtins.global_frame());
  if ($ instanceof Ok) {
    let program = $[0];
    let $1 = $drawing.try_draw(slider, program);
    if ($1 instanceof Ok) {
      return $1;
    } else {
      return new Error(undefined);
    }
  } else {
    return new Error(undefined);
  }
}

function measure(source) {
  return $list.try_fold(
    sample_sliders,
    [0, 0],
    (best, slider) => {
      let $ = run(source, slider);
      if ($ instanceof Ok) {
        let paths = $[0];
        let extent = $list.fold(
          paths,
          0.0,
          (m, path) => { return $float.max(m, path_extent(path)); },
        );
        let best_extent = best[0];
        let best_count = best[1];
        return new Ok(
          [
            $int.max(best_extent, $float.truncate($float.ceiling(extent))),
            $int.max(best_count, $list.length(paths)),
          ],
        );
      } else {
        return $;
      }
    },
  );
}

function calibrate(loop$render, loop$size, loop$effective, loop$passes) {
  while (true) {
    let render = loop$render;
    let size = loop$size;
    let effective = loop$effective;
    let passes = loop$passes;
    let source = render(effective);
    let $ = measure(source);
    if ($ instanceof Ok) {
      let extent = $[0][0];
      let count = $[0][1];
      let $1 = ((extent <= 0) || (count <= 0)) || (count > path_budget);
      if ($1) {
        return new Error(undefined);
      } else {
        let fits = extent <= size;
        let close = extent * 10 >= size * 7;
        let $2 = fits && close;
        if ($2) {
          return new Ok(source);
        } else {
          let $3 = passes <= 0;
          if ($3) {
            if (fits) {
              return new Ok(source);
            } else {
              return new Error(undefined);
            }
          } else {
            let scaled = $int.min(
              divideInt(effective * size, extent),
              size * 10,
            );
            let _block;
            if (fits) {
              _block = $int.max(scaled, effective + 1);
            } else {
              _block = $int.min(scaled, effective - 1);
            }
            let next = _block;
            let $4 = next < 1;
            if ($4) {
              return new Error(undefined);
            } else {
              loop$render = render;
              loop$size = size;
              loop$effective = next;
              loop$passes = passes - 1;
            }
          }
        }
      }
    } else {
      return $;
    }
  }
}

function num(n) {
  return $int.to_string(n);
}

function turn_function() {
  return listPrepend(
    "fn turn(d: Point, c: Int, s: Int) -> Point {",
    listPrepend(
      ((("  Point({ d.x * c - d.y * s } / " + num(unit)) + ", { d.x * s + d.y * c } / ") + num(
        unit,
      )) + ")",
      listPrepend("}", $List$Empty$const),
    ),
  );
}

function point(x, y) {
  return ((("Point(" + num(x)) + ", ") + num(y)) + ")";
}

function lines(rows) {
  return $string.join(rows, "\n") + "\n";
}

function between(lo, hi) {
  return lo + $int.random((hi - lo) + 1);
}

function angle_between(lo, hi) {
  return $int.to_float(between(lo * 10, hi * 10)) / 10.0;
}

function rotation(degrees) {
  return [cos_scaled(degrees, unit), sin_scaled(degrees, unit)];
}

function direction(degrees) {
  let $ = rotation(degrees);
  let c = $[0];
  let s = $[1];
  return point(c, s);
}

function either_way(degrees) {
  let $ = between(0, 1);
  if ($ === 0) {
    return degrees;
  } else {
    return 0.0 - degrees;
  }
}

function burst_family() {
  let base = between(8, 16);
  let k = divideInt(100, between(8, 30));
  let $ = rotation(either_way(angle_between(5, 40)));
  let c = $[0];
  let s = $[1];
  let start = direction(angle_between(0, 359));
  let cycle = between(2, 4);
  let short_pct = between(25, 60);
  let dt = between(1, 3);
  let thick = between(1, 4);
  let x_pct = between(-15, 15);
  let y_pct = between(-15, 15);
  return (size) => {
    let short = $int.max(1, globalThis.Math.trunc((size * short_pct) / 100));
    let increase = $int.max(1, divideInt((size - short), (cycle - 1)));
    return lines(
      $list.flatten(
        listPrepend(
          toList([
            "fn draw(shape_slider: Int) -> List(Path) {",
            (("  let n = " + num(base)) + " + shape_slider / ") + num(k),
            ((("  burst(" + point(
              globalThis.Math.trunc((size * x_pct) / 100),
              globalThis.Math.trunc((size * y_pct) / 100),
            )) + ", ") + start) + ", 0, n)",
            "}",
            "",
            "fn burst(c: Point, d: Point, i: Int, n: Int) -> List(Path) {",
            "  case i == n {",
            "    True -> []",
            "    False -> {",
            (((((("      let len = " + num(short)) + " + { i - { i / ") + num(
              cycle,
            )) + " } * ") + num(cycle)) + " } * ") + num(increase),
            ((("      let q = Point(c.x + d.x * len / " + num(unit)) + ", c.y + d.y * len / ") + num(
              unit,
            )) + ")",
            "      [",
            ((((((("        Path(Line(c, q), i * " + num(dt)) + ", i * ") + num(
              dt,
            )) + " + ") + num(dt)) + ", ") + num(thick)) + "),",
            ((("        ..burst(c, turn(d, " + num(c)) + ", ") + num(s)) + "), i + 1, n)",
            "      ]",
            "    }",
            "  }",
            "}",
            "",
          ]),
          listPrepend(turn_function(), $List$Empty$const),
        ),
      ),
    );
  };
}

function polygons_family() {
  let base = between(3, 6);
  let k = divideInt(100, between(3, 10));
  let sides = between(3, 8);
  let $ = rotation(divideFloat(360.0, $int.to_float(sides)));
  let side_c = $[0];
  let side_s = $[1];
  let $1 = rotation(either_way(angle_between(0, 40)));
  let twist_c = $1[0];
  let twist_s = $1[1];
  let start = direction(angle_between(0, 359));
  let dt = between(2, 5);
  let window = between(2, 4);
  let thick = between(1, 4);
  return (size) => {
    return lines(
      $list.flatten(
        listPrepend(
          toList([
            "fn draw(shape_slider: Int) -> List(Path) {",
            (("  let n = " + num(base)) + " + shape_slider / ") + num(k),
            ("  rings(0, n, " + start) + ")",
            "}",
            "",
            "fn rings(i: Int, n: Int, v: Point) -> List(Path) {",
            "  case i == n {",
            "    True -> []",
            "    False -> {",
            ("      let w = " + num(size)) + " * { i + 1 } / n",
            "      list.append(",
            ((("        polygon(0, " + num(sides)) + ", v, w, i * ") + num(dt)) + "),",
            ((("        rings(i + 1, n, turn(v, " + num(twist_c)) + ", ") + num(
              twist_s,
            )) + ")),",
            "      )",
            "    }",
            "  }",
            "}",
            "",
            "fn polygon(j: Int, m: Int, v: Point, w: Int, t: Int) -> List(Path) {",
            "  case j == m {",
            "    True -> []",
            "    False -> {",
            ((("      let u = turn(v, " + num(side_c)) + ", ") + num(side_s)) + ")",
            ((("      let a = Point(v.x * w / " + num(unit)) + ", v.y * w / ") + num(
              unit,
            )) + ")",
            ((("      let b = Point(u.x * w / " + num(unit)) + ", u.y * w / ") + num(
              unit,
            )) + ")",
            "      [",
            ((((((("        Path(Line(a, b), t + j * " + num(window)) + ", t + j * ") + num(
              window,
            )) + " + ") + num(window)) + ", ") + num(thick)) + "),",
            "        ..polygon(j + 1, m, u, w, t)",
            "      ]",
            "    }",
            "  }",
            "}",
            "",
          ]),
          listPrepend(turn_function(), $List$Empty$const),
        ),
      ),
    );
  };
}

function shrinking_rotation(degrees, percent) {
  let scale = globalThis.Math.trunc((unit * percent) / 100);
  return [cos_scaled(degrees, scale), sin_scaled(degrees, scale)];
}

function tree_family() {
  let three_branches = between(0, 2) === 0;
  let base = between(3, 5);
  let _block;
  if (three_branches) {
    _block = 6;
  } else {
    _block = 8;
  }
  let deepest = _block;
  let k = divideInt(100, between(1, deepest - base));
  let lean = angle_between(-25, 25);
  let $ = shrinking_rotation(angle_between(12, 60), between(58, 82));
  let left_c = $[0];
  let left_s = $[1];
  let $1 = shrinking_rotation(0.0 - angle_between(12, 60), between(58, 82));
  let right_c = $1[0];
  let right_s = $1[1];
  let $2 = shrinking_rotation(0.0, between(55, 80));
  let middle_c = $2[0];
  let middle_s = $2[1];
  let dt = between(2, 5);
  let trunk_pct = between(20, 30);
  return (size) => {
    let trunk = $int.max(1, globalThis.Math.trunc((size * trunk_pct) / 100));
    let branch = (c, s) => {
      return ((("branch(q, turn(d, " + num(c)) + ", ") + num(s)) + "), level + 1, depth)";
    };
    let _block$1;
    if (three_branches) {
      _block$1 = listPrepend(
        "        ..list.flatten([",
        listPrepend(
          ("          " + branch(left_c, left_s)) + ",",
          listPrepend(
            ("          " + branch(middle_c, middle_s)) + ",",
            listPrepend(
              ("          " + branch(right_c, right_s)) + ",",
              listPrepend("        ])", $List$Empty$const),
            ),
          ),
        ),
      );
    } else {
      _block$1 = listPrepend(
        "        ..list.append(",
        listPrepend(
          ("          " + branch(left_c, left_s)) + ",",
          listPrepend(
            ("          " + branch(right_c, right_s)) + ",",
            listPrepend("        )", $List$Empty$const),
          ),
        ),
      );
    }
    let children = _block$1;
    return lines(
      $list.flatten(
        listPrepend(
          toList([
            "fn draw(shape_slider: Int) -> List(Path) {",
            (("  let depth = " + num(base)) + " + shape_slider / ") + num(k),
            ((("  branch(" + point(0, globalThis.Math.trunc((size * 7) / 10))) + ", ") + point(
              sin_scaled(lean, trunk),
              0 - cos_scaled(lean, trunk),
            )) + ", 0, depth)",
            "}",
            "",
            "fn branch(p: Point, d: Point, level: Int, depth: Int) -> List(Path) {",
            "  case level == depth {",
            "    True -> []",
            "    False -> {",
            "      let q = Point(p.x + d.x, p.y + d.y)",
            "      [",
            ((((("        Path(Line(p, q), level * " + num(dt)) + ", level * ") + num(
              dt,
            )) + " + ") + num(dt)) + ", depth - level),",
          ]),
          listPrepend(
            children,
            listPrepend(
              listPrepend(
                "      ]",
                listPrepend(
                  "    }",
                  listPrepend(
                    "  }",
                    listPrepend("}", listPrepend("", $List$Empty$const)),
                  ),
                ),
              ),
              listPrepend(turn_function(), $List$Empty$const),
            ),
          ),
        ),
      ),
    );
  };
}

function pick(options, fallback) {
  let $ = $list.drop(options, $int.random($list.length(options)));
  if ($ instanceof $Empty) {
    return fallback;
  } else {
    let choice = $.head;
    return choice;
  }
}

function string_art_family() {
  let base = between(6, 12);
  let k = divideInt(100, between(4, 14));
  let wedges = pick(
    listPrepend(
      1,
      listPrepend(
        2,
        listPrepend(
          3,
          listPrepend(
            4,
            listPrepend(5, listPrepend(6, listPrepend(8, $List$Empty$const))),
          ),
        ),
      ),
    ),
    4,
  );
  let arm_a_degrees = angle_between(0, 359);
  let arm_b_degrees = arm_a_degrees + either_way(angle_between(40, 150));
  let $ = rotation(divideFloat(360.0, $int.to_float(wedges)));
  let c = $[0];
  let s = $[1];
  let time_step = between(1, 3);
  let window = between(4, 10);
  let thick = between(1, 4);
  let b_pct = between(60, 100);
  return (size) => {
    let arm_a = point(
      cos_scaled(arm_a_degrees, size),
      sin_scaled(arm_a_degrees, size),
    );
    let arm_b = point(
      cos_scaled(arm_b_degrees, globalThis.Math.trunc((size * b_pct) / 100)),
      sin_scaled(arm_b_degrees, globalThis.Math.trunc((size * b_pct) / 100)),
    );
    return lines(
      $list.flatten(
        listPrepend(
          toList([
            "fn draw(shape_slider: Int) -> List(Path) {",
            (("  let n = " + num(base)) + " + shape_slider / ") + num(k),
            ((((("  wedges(0, " + num(wedges)) + ", n, ") + arm_a) + ", ") + arm_b) + ")",
            "}",
            "",
            "fn wedges(j: Int, m: Int, n: Int, a: Point, b: Point) -> List(Path) {",
            "  case j == m {",
            "    True -> []",
            "    False ->",
            "      list.append(",
            ("        strings(0, n, a, b, j * { n + 1 } * " + num(time_step)) + "),",
            ((((((("        wedges(j + 1, m, n, turn(a, " + num(c)) + ", ") + num(
              s,
            )) + "), turn(b, ") + num(c)) + ", ") + num(s)) + ")),",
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
            "      let t = base + i * " + num(time_step),
            "      [",
            ((("        Path(Line(p, q), t, t + " + num(window)) + ", ") + num(
              thick,
            )) + "),",
            "        ..strings(i + 1, n, a, b, base)",
            "      ]",
            "    }",
            "  }",
            "}",
            "",
          ]),
          listPrepend(turn_function(), $List$Empty$const),
        ),
      ),
    );
  };
}

function spiral_family() {
  let base = between(6, 14);
  let k = divideInt(100, between(6, 24));
  let most_turns = base + (divideInt(100, k));
  let growth = between(1, 3);
  let mode = between(0, 2);
  let _block;
  let $ = between(0, 1);
  if ($ === 0) {
    let m = between(5, 9);
    let j = between(1, m - 1);
    _block = either_way(
      divideFloat((360.0 * $int.to_float(j)), $int.to_float(m)),
    );
  } else {
    _block = either_way(angle_between(20, 160));
  }
  let turn_degrees = _block;
  let $1 = rotation(turn_degrees);
  let c = $1[0];
  let s = $1[1];
  let start = direction(angle_between(0, 359));
  let dt = between(2, 4);
  let thick = between(1, 4);
  let x_pct = between(-20, 20);
  let y_pct = between(-20, 20);
  return (size) => {
    let _block$1;
    if (mode === 0) {
      _block$1 = $int.max(1, divideInt(size * growth, most_turns));
    } else if (mode === 1) {
      _block$1 = $int.max(1, globalThis.Math.trunc((size * 2) / 5));
    } else {
      _block$1 = $int.max(1, divideInt(size, most_turns));
    }
    let step = _block$1;
    let _block$2;
    if (mode === 0) {
      _block$2 = (("{ i / " + num(growth)) + " + 1 } * ") + num(step);
    } else if (mode === 1) {
      _block$2 = num(step);
    } else {
      _block$2 = "{ n - i } * " + num(step);
    }
    let length = _block$2;
    return lines(
      $list.flatten(
        listPrepend(
          toList([
            "fn draw(shape_slider: Int) -> List(Path) {",
            (("  let turns = " + num(base)) + " + shape_slider / ") + num(k),
            ((("  spiral(" + point(
              globalThis.Math.trunc((size * x_pct) / 100),
              globalThis.Math.trunc((size * y_pct) / 100),
            )) + ", ") + start) + ", 0, turns)",
            "}",
            "",
            "fn spiral(p: Point, d: Point, i: Int, n: Int) -> List(Path) {",
            "  case i == n {",
            "    True -> []",
            "    False -> {",
            "      let len = " + length,
            ((("      let q = Point(p.x + d.x * len / " + num(unit)) + ", p.y + d.y * len / ") + num(
              unit,
            )) + ")",
            "      [",
            ((((((("        Path(Line(p, q), i * " + num(dt)) + ", i * ") + num(
              dt,
            )) + " + ") + num(dt)) + ", ") + num(thick)) + "),",
            ((("        ..spiral(q, turn(d, " + num(c)) + ", ") + num(s)) + "), i + 1, n)",
            "      ]",
            "    }",
            "  }",
            "}",
            "",
          ]),
          listPrepend(turn_function(), $List$Empty$const),
        ),
      ),
    );
  };
}

function random_family() {
  let $ = $int.random(5);
  if ($ === 0) {
    return ["spiral", spiral_family()];
  } else if ($ === 1) {
    return ["string_art", string_art_family()];
  } else if ($ === 2) {
    return ["tree", tree_family()];
  } else if ($ === 3) {
    return ["polygons", polygons_family()];
  } else {
    return ["burst", burst_family()];
  }
}

function fallback_source(size) {
  return lines(
    listPrepend(
      "fn draw(shape_slider: Int) -> List(Path) {",
      listPrepend(
        ((((((("  [Path(Line(Point(" + num(0 - size)) + ", ") + num(0 - size)) + "), Point(") + num(
          size,
        )) + ", ") + num(size)) + ")), 0, 10, 2)]",
        listPrepend("}", $List$Empty$const),
      ),
    ),
  );
}

function try_families(loop$size, loop$remaining) {
  while (true) {
    let size = loop$size;
    let remaining = loop$remaining;
    let $ = remaining <= 0;
    if ($) {
      return ["line", fallback_source(size)];
    } else {
      let $1 = random_family();
      let name = $1[0];
      let render = $1[1];
      let $2 = calibrate(render, size, size, calibration_passes);
      if ($2 instanceof Ok) {
        let source = $2[0];
        return [name, source];
      } else {
        loop$size = size;
        loop$remaining = remaining - 1;
      }
    }
  }
}

/**
 * A random drawing whose points all stay within `size` (clamped to 20..500) of
 * the origin at every slider value: its family name and its source code.
 */
export function random_source(size) {
  let size$1 = $int.clamp(size, min_size, max_size);
  return try_families(size$1, attempts);
}
