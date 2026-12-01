//# sourceMappingURL=app.mjs.map
import * as $float from "../gleam_stdlib/gleam/float.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $option from "../gleam_stdlib/gleam/option.mjs";
import { Some, Option$None$const } from "../gleam_stdlib/gleam/option.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $string from "../gleam_stdlib/gleam/string.mjs";
import * as $lustre from "../lustre/lustre.mjs";
import * as $attr from "../lustre/lustre/attribute.mjs";
import * as $effect from "../lustre/lustre/effect.mjs";
import * as $element from "../lustre/lustre/element.mjs";
import * as $html from "../lustre/lustre/element/html.mjs";
import * as $event from "../lustre/lustre/event.mjs";
import * as $builtins from "./builtins.mjs";
import * as $data from "./data.mjs";
import * as $drawing from "./drawing.mjs";
import * as $editor from "./editor.mjs";
import * as $errors from "./errors.mjs";
import * as $generator from "./generator.mjs";
import {
  Ok,
  Error,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
  makeError,
} from "./gleam.mjs";
import * as $parser from "./parser.mjs";
import * as $render from "./render.mjs";
import * as $shape from "./shape.mjs";

const FILEPATH = "src/app.gleam";

export class Model extends $CustomType {
  constructor(source, code_open, error, shape_slider, speed, playing, controls_open, library) {
    super();
    this.source = source;
    this.code_open = code_open;
    this.error = error;
    this.shape_slider = shape_slider;
    this.speed = speed;
    this.playing = playing;
    this.controls_open = controls_open;
    this.library = library;
  }
}
export const Model$Model = (source, code_open, error, shape_slider, speed, playing, controls_open, library) =>
  new Model(source,
  code_open,
  error,
  shape_slider,
  speed,
  playing,
  controls_open,
  library);
export const Model$isModel = (value) => value instanceof Model;
export const Model$Model$source = (value) => value.source;
export const Model$Model$0 = (value) => value.source;
export const Model$Model$code_open = (value) => value.code_open;
export const Model$Model$1 = (value) => value.code_open;
export const Model$Model$error = (value) => value.error;
export const Model$Model$2 = (value) => value.error;
export const Model$Model$shape_slider = (value) => value.shape_slider;
export const Model$Model$3 = (value) => value.shape_slider;
export const Model$Model$speed = (value) => value.speed;
export const Model$Model$4 = (value) => value.speed;
export const Model$Model$playing = (value) => value.playing;
export const Model$Model$5 = (value) => value.playing;
export const Model$Model$controls_open = (value) => value.controls_open;
export const Model$Model$6 = (value) => value.controls_open;
export const Model$Model$library = (value) => value.library;
export const Model$Model$7 = (value) => value.library;

export class SetCode extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetCode = ($0) => new SetCode($0);
export const Msg$isSetCode = (value) => value instanceof SetCode;
export const Msg$SetCode$0 = (value) => value[0];

export class SetShapeSlider extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetShapeSlider = ($0) => new SetShapeSlider($0);
export const Msg$isSetShapeSlider = (value) => value instanceof SetShapeSlider;
export const Msg$SetShapeSlider$0 = (value) => value[0];

export class SetSpeed extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetSpeed = ($0) => new SetSpeed($0);
export const Msg$isSetSpeed = (value) => value instanceof SetSpeed;
export const Msg$SetSpeed$0 = (value) => value[0];

export class TogglePlay extends $CustomType {}
export const Msg$TogglePlay$const = new TogglePlay();
export const Msg$TogglePlay = () => Msg$TogglePlay$const;
export const Msg$isTogglePlay = (value) => value instanceof TogglePlay;

export class ResetClock extends $CustomType {}
export const Msg$ResetClock$const = new ResetClock();
export const Msg$ResetClock = () => Msg$ResetClock$const;
export const Msg$isResetClock = (value) => value instanceof ResetClock;

export class ToggleControls extends $CustomType {}
export const Msg$ToggleControls$const = new ToggleControls();
export const Msg$ToggleControls = () => Msg$ToggleControls$const;
export const Msg$isToggleControls = (value) => value instanceof ToggleControls;

export class SelectDrawing extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SelectDrawing = ($0) => new SelectDrawing($0);
export const Msg$isSelectDrawing = (value) => value instanceof SelectDrawing;
export const Msg$SelectDrawing$0 = (value) => value[0];

export class ToggleCode extends $CustomType {}
export const Msg$ToggleCode$const = new ToggleCode();
export const Msg$ToggleCode = () => Msg$ToggleCode$const;
export const Msg$isToggleCode = (value) => value instanceof ToggleCode;

const default_speed = 1.0;

const default_shape_slider = 10;

const path_color = "#ffffff";

/**
 * The max size the random-drawing prompt starts with.
 * 
 * @ignore
 */
const default_random_size = 300;

/**
 * Your app's public address, once you've deployed it in Problem 13, such as
 * "https://your-username.github.io/animator/".
 */
export const public_url = "";

/**
 * Set to True if you would like your app's URL included in the course gallery.
 */
export const include_app_in_gallery = false;

/**
 * A link to your video from Problem 14, which anyone with the link can watch.
 */
export const video_url = "";

/**
 * Set to True if you would like your video included in the course gallery.
 */
export const include_video_in_gallery = false;

export function init(_) {
  let library = $data.load();
  let source = $data.current_source(library);
  return [
    new Model(
      source,
      true,
      Option$None$const,
      default_shape_slider,
      default_speed,
      true,
      true,
      library,
    ),
    $effect.batch(
      listPrepend(
        $editor.mount(source, (var0) => { return new SetCode(var0); }),
        listPrepend(
          $effect.from((dispatch) => { return dispatch(new SetCode(source)); }),
          $List$Empty$const,
        ),
      ),
    ),
  ];
}

function run_source(shape_slider, source) {
  let $ = $parser.parse_program(source, $builtins.global_frame());
  if ($ instanceof Ok) {
    let program = $[0];
    let _pipe = $drawing.try_draw(shape_slider, program);
    return $result.map_error(_pipe, $errors.error_message);
  } else {
    return $;
  }
}

function animate(paths) {
  return $effect.from(
    (_) => {
      let _pipe = paths;
      let _pipe$1 = $list.map(
        _pipe,
        (_capture) => { return $render.render_path(_capture, path_color); },
      );
      $render.set_drawing(_pipe$1);
      return $render.reset_clock();
    },
  );
}

function replace_drawing(paths) {
  return $effect.from(
    (_) => {
      let _pipe = paths;
      let _pipe$1 = $list.map(
        _pipe,
        (_capture) => { return $render.render_path(_capture, path_color); },
      );
      return $render.set_drawing(_pipe$1);
    },
  );
}

function clear_canvas() {
  return $effect.from(
    (_) => {
      $render.set_drawing($List$Empty$const);
      return $render.reset_clock();
    },
  );
}

function apply_speed(rate) {
  return $effect.from((_) => { return $render.set_speed(rate); });
}

/**
 * Range inputs report whole numbers as "3" / "-3", which Gleam's float.parse
 * rejects; accept those via int.parse as well.
 * 
 * @ignore
 */
function parse_speed(raw) {
  let $ = $float.parse(raw);
  if ($ instanceof Ok) {
    return $;
  } else {
    let $1 = $int.parse(raw);
    if ($1 instanceof Ok) {
      let n = $1[0];
      return new Ok($int.to_float(n));
    } else {
      return $1;
    }
  }
}

function persist_current(library, source) {
  let library$1 = $data.upsert_source(library, library.current, source);
  $data.save(library$1);
  return library$1;
}

function apply_eval(model, source, shape_slider, on_ok) {
  let $ = run_source(shape_slider, source);
  if ($ instanceof Ok) {
    let paths = $[0];
    return [
      new Model(
        source,
        model.code_open,
        Option$None$const,
        shape_slider,
        model.speed,
        model.playing,
        model.controls_open,
        model.library,
      ),
      on_ok(paths),
    ];
  } else {
    let msg = $[0];
    return [
      new Model(
        source,
        model.code_open,
        new Some(msg),
        shape_slider,
        model.speed,
        model.playing,
        model.controls_open,
        model.library,
      ),
      $effect.none(),
    ];
  }
}

/**
 * Open a drawing's source in the editor and evaluate it. On failure, show the
 * error and clear the canvas so a previous animation does not linger.
 * 
 * @ignore
 */
function open_drawing(model, library, source) {
  let model$1 = new Model(
    source,
    model.code_open,
    model.error,
    model.shape_slider,
    model.speed,
    model.playing,
    model.controls_open,
    library,
  );
  let $ = run_source(model$1.shape_slider, source);
  if ($ instanceof Ok) {
    let paths = $[0];
    return [
      new Model(
        model$1.source,
        model$1.code_open,
        Option$None$const,
        model$1.shape_slider,
        model$1.speed,
        model$1.playing,
        model$1.controls_open,
        model$1.library,
      ),
      $effect.batch(
        listPrepend(
          $editor.mount(source, (var0) => { return new SetCode(var0); }),
          listPrepend(animate(paths), $List$Empty$const),
        ),
      ),
    ];
  } else {
    let msg = $[0];
    return [
      new Model(
        model$1.source,
        model$1.code_open,
        new Some(msg),
        model$1.shape_slider,
        model$1.speed,
        model$1.playing,
        model$1.controls_open,
        model$1.library,
      ),
      $effect.batch(
        listPrepend(
          $editor.mount(source, (var0) => { return new SetCode(var0); }),
          listPrepend(clear_canvas(), $List$Empty$const),
        ),
      ),
    ];
  }
}

function switch_drawing(model, name) {
  let library = persist_current(model.library, model.source);
  let $ = $data.get_source(library, name);
  if ($ instanceof Ok) {
    let source = $[0];
    let library$1 = $data.set_current(library, name);
    $data.save(library$1);
    return open_drawing(model, library$1, source);
  } else {
    return [model, $effect.none()];
  }
}

function prompt_random_size(loop$note) {
  while (true) {
    let note = loop$note;
    let smallest = $int.to_string($generator.min_size);
    let largest = $int.to_string($generator.max_size);
    let message = ((((note + "Max size for the random drawing: a whole number from ") + smallest) + " (smallest) to ") + largest) + " (largest).\nNo point of the drawing will be farther than this from the center.";
    let _block;
    let _pipe = $data.prompt_text(message, $int.to_string(default_random_size));
    _block = $string.trim(_pipe);
    let reply = _block;
    if (reply === "") {
      return new Error(undefined);
    } else {
      let $ = $int.parse(reply);
      if ($ instanceof Ok) {
        let size = $[0];
        if ((size >= ($generator.min_size)) && (size <= ($generator.max_size))) {
          return $;
        } else {
          loop$note = ((((("\"" + reply) + "\" is not a whole number from ") + smallest) + " to ") + largest) + ". Please try again.\n\n";
        }
      } else {
        loop$note = ((((("\"" + reply) + "\" is not a whole number from ") + smallest) + " to ") + largest) + ". Please try again.\n\n";
      }
    }
  }
}

function create_random(model) {
  let $ = prompt_random_size("");
  if ($ instanceof Ok) {
    let size = $[0];
    let library = persist_current(model.library, model.source);
    let $1 = $generator.random_source(size);
    let family = $1[0];
    let source = $1[1];
    let name = $data.unique_name(library, "random_" + family);
    let library$1 = $data.add_drawing(library, name, source);
    $data.save(library$1);
    return open_drawing(model, library$1, source);
  } else {
    return [model, $effect.none()];
  }
}

function create_drawing(model) {
  let name = $data.prompt_drawing_name();
  let $ = name === "";
  if ($) {
    return [model, $effect.none()];
  } else {
    let library = persist_current(model.library, model.source);
    let source = $data.new_drawing_template;
    let library$1 = $data.add_drawing(library, name, source);
    $data.save(library$1);
    return open_drawing(model, library$1, source);
  }
}

export function update(model, msg) {
  if (msg instanceof SetCode) {
    let text = msg[0];
    let library = persist_current(model.library, text);
    return apply_eval(
      new Model(
        model.source,
        model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        model.playing,
        model.controls_open,
        library,
      ),
      text,
      model.shape_slider,
      animate,
    );
  } else if (msg instanceof SetShapeSlider) {
    let value = msg[0];
    return apply_eval(model, model.source, value, replace_drawing);
  } else if (msg instanceof SetSpeed) {
    let rate = msg[0];
    let next = new Model(
      model.source,
      model.code_open,
      model.error,
      model.shape_slider,
      rate,
      model.playing,
      model.controls_open,
      model.library,
    );
    let $ = model.playing;
    if ($) {
      return [next, apply_speed(rate)];
    } else {
      return [next, $effect.none()];
    }
  } else if (msg instanceof TogglePlay) {
    let $ = model.playing;
    if ($) {
      return [
        new Model(
          model.source,
          model.code_open,
          model.error,
          model.shape_slider,
          model.speed,
          false,
          model.controls_open,
          model.library,
        ),
        apply_speed(0.0),
      ];
    } else {
      return [
        new Model(
          model.source,
          model.code_open,
          model.error,
          model.shape_slider,
          model.speed,
          true,
          model.controls_open,
          model.library,
        ),
        apply_speed(model.speed),
      ];
    }
  } else if (msg instanceof ResetClock) {
    return [model, $effect.from((_) => { return $render.reset_clock(); })];
  } else if (msg instanceof ToggleControls) {
    return [
      new Model(
        model.source,
        model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        model.playing,
        !model.controls_open,
        model.library,
      ),
      $effect.none(),
    ];
  } else if (msg instanceof SelectDrawing) {
    let value = msg[0];
    if (value === ($data.new_drawing_value)) {
      return create_drawing(model);
    } else if (value === ($data.random_drawing_value)) {
      return create_random(model);
    } else {
      return switch_drawing(model, value);
    }
  } else {
    return [
      new Model(
        model.source,
        !model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        model.playing,
        model.controls_open,
        model.library,
      ),
      $effect.none(),
    ];
  }
}

function control_slider(label, test_id, min, max, step, value, on_change) {
  return $html.div(
    listPrepend($attr.class$("controls-row"), $List$Empty$const),
    listPrepend(
      $html.label(
        listPrepend($attr.class$("controls-label"), $List$Empty$const),
        listPrepend(
          $html.text(label),
          listPrepend(
            $html.span(
              listPrepend($attr.class$("controls-value"), $List$Empty$const),
              listPrepend($html.text(value), $List$Empty$const),
            ),
            $List$Empty$const,
          ),
        ),
      ),
      listPrepend(
        $html.input(
          listPrepend(
            $attr.type_("range"),
            listPrepend(
              $attr.min(min),
              listPrepend(
                $attr.max(max),
                listPrepend(
                  $attr.attribute("step", step),
                  listPrepend(
                    $attr.value(value),
                    listPrepend(
                      $attr.attribute("data-test-id", test_id),
                      listPrepend($event.on_input(on_change), $List$Empty$const),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        $List$Empty$const,
      ),
    ),
  );
}

function view_controls(model) {
  let $ = model.controls_open;
  if ($) {
    return $html.div(
      listPrepend($attr.class$("controls"), $List$Empty$const),
      listPrepend(
        $html.div(
          listPrepend($attr.class$("controls-header"), $List$Empty$const),
          listPrepend(
            $html.span(
              listPrepend($attr.class$("controls-title"), $List$Empty$const),
              listPrepend($html.text("controls"), $List$Empty$const),
            ),
            listPrepend(
              $html.button(
                listPrepend(
                  $attr.class$("icon-btn"),
                  listPrepend(
                    $attr.attribute("title", "Hide controls"),
                    listPrepend(
                      $event.on_click(Msg$ToggleControls$const),
                      $List$Empty$const,
                    ),
                  ),
                ),
                listPrepend($html.text("▾"), $List$Empty$const),
              ),
              $List$Empty$const,
            ),
          ),
        ),
        listPrepend(
          control_slider(
            "shape",
            "shape-slider",
            "0",
            "100",
            "1",
            $int.to_string(model.shape_slider),
            (raw) => {
              let $1 = $int.parse(raw);
              if ($1 instanceof Ok) {
                let n = $1[0];
                return new SetShapeSlider(n);
              } else {
                return new SetShapeSlider(model.shape_slider);
              }
            },
          ),
          listPrepend(
            control_slider(
              "speed",
              "speed-slider",
              "-3",
              "3",
              "0.1",
              $float.to_string(model.speed),
              (raw) => {
                let $1 = parse_speed(raw);
                if ($1 instanceof Ok) {
                  let n = $1[0];
                  return new SetSpeed(n);
                } else {
                  return new SetSpeed(model.speed);
                }
              },
            ),
            listPrepend(
              $html.div(
                listPrepend($attr.class$("controls-buttons"), $List$Empty$const),
                listPrepend(
                  $html.button(
                    listPrepend(
                      $attr.class$("icon-btn"),
                      listPrepend(
                        $attr.attribute(
                          "title",
                          (() => {
                            let $1 = model.playing;
                            if ($1) {
                              return "Pause";
                            } else {
                              return "Play";
                            }
                          })(),
                        ),
                        listPrepend(
                          $event.on_click(Msg$TogglePlay$const),
                          $List$Empty$const,
                        ),
                      ),
                    ),
                    listPrepend(
                      $html.text(
                        (() => {
                          let $1 = model.playing;
                          if ($1) {
                            return "❚❚";
                          } else {
                            return "▶";
                          }
                        })(),
                      ),
                      $List$Empty$const,
                    ),
                  ),
                  listPrepend(
                    $html.button(
                      listPrepend(
                        $attr.class$("icon-btn"),
                        listPrepend(
                          $attr.attribute("title", "Reset"),
                          listPrepend(
                            $event.on_click(Msg$ResetClock$const),
                            $List$Empty$const,
                          ),
                        ),
                      ),
                      listPrepend($html.text("↻"), $List$Empty$const),
                    ),
                    $List$Empty$const,
                  ),
                ),
              ),
              $List$Empty$const,
            ),
          ),
        ),
      ),
    );
  } else {
    return $html.div(
      listPrepend($attr.class$("controls-collapsed"), $List$Empty$const),
      listPrepend(
        $html.button(
          listPrepend(
            $attr.class$("icon-btn"),
            listPrepend(
              $attr.attribute("title", "Show controls"),
              listPrepend(
                $event.on_click(Msg$ToggleControls$const),
                $List$Empty$const,
              ),
            ),
          ),
          listPrepend($html.text("▴"), $List$Empty$const),
        ),
        $List$Empty$const,
      ),
    );
  }
}

function view_error(model) {
  let $ = model.error;
  if ($ instanceof Some) {
    let msg = $[0];
    return $html.pre(
      listPrepend($attr.class$("canvas-error"), $List$Empty$const),
      listPrepend($html.text(msg), $List$Empty$const),
    );
  } else {
    return $element.none();
  }
}

function view_reveal_code(model) {
  let $ = model.code_open;
  if ($) {
    return $element.none();
  } else {
    return $html.button(
      listPrepend(
        $attr.class$("icon-btn reveal-code"),
        listPrepend(
          $attr.attribute("title", "Show code"),
          listPrepend($event.on_click(Msg$ToggleCode$const), $List$Empty$const),
        ),
      ),
      listPrepend($html.text("⟩"), $List$Empty$const),
    );
  }
}

function view_anim(model) {
  return $html.div(
    listPrepend($attr.class$("canvas-area"), $List$Empty$const),
    listPrepend(
      view_reveal_code(model),
      listPrepend(
        view_error(model),
        listPrepend(
          $html.canvas(
            listPrepend(
              $attr.id("animation-canvas"),
              listPrepend($attr.class$("canvas"), $List$Empty$const),
            ),
          ),
          listPrepend(view_controls(model), $List$Empty$const),
        ),
      ),
    ),
  );
}

export function view(model) {
  let _block;
  let $ = model.code_open;
  if ($) {
    _block = "app";
  } else {
    _block = "app code-hidden";
  }
  let app_class = _block;
  return $html.div(
    listPrepend($attr.class$(app_class), $List$Empty$const),
    listPrepend(
      $html.div(
        listPrepend($attr.class$("code-col"), $List$Empty$const),
        listPrepend(
          $editor.view_panel(
            Msg$ToggleCode$const,
            $data.drawing_names(model.library),
            model.library.current,
            (var0) => { return new SelectDrawing(var0); },
          ),
          $List$Empty$const,
        ),
      ),
      listPrepend(view_anim(model), $List$Empty$const),
    ),
  );
}

export function main() {
  let app = $lustre.application(init, update, view);
  let $ = $lustre.start(app, "#app", undefined);
  if (!($ instanceof Ok)) {
    throw makeError(
      "let_assert",
      FILEPATH,
      "app",
      513,
      "main",
      "Pattern match failed, no pattern matched the value.",
      {
        value: $,
        start: 15109,
        end: 15158,
        pattern_start: 15120,
        pattern_end: 15125
      }
    )
  }
  return undefined;
}
