//// Animator -- an application for program-generated drawings.

import builtins
import data.{type Library}
import drawing
import editor
import errors
import generator
import gleam/float
import gleam/int
import gleam/list
import gleam/option.{type Option, None, Some}
import gleam/result
import gleam/string
import lustre
import lustre/attribute as attr
import lustre/effect.{type Effect}
import lustre/element.{type Element}
import lustre/element/html
import lustre/event
import parser
import render
import shape.{type Path}

/// Your app's public address, once you've deployed it in Problem 13, such as
/// "https://your-username.github.io/animator/".
pub const public_url = "https://117cps.github.io/animator/"

/// Set to True if you would like your app's URL included in the course gallery.
pub const include_app_in_gallery = False

/// A link to your video from Problem 14, which anyone with the link can watch.
pub const video_url =
  "https://drive.google.com/file/d/1gT7mP3gio7Lo26FjFq5wMA_KEwQK3px9/view?usp=sharing"

/// Set to True if you would like your video included in the course gallery.
pub const include_video_in_gallery = False

const path_color = "#ffffff"

const default_shape_slider = 10

const default_speed = 1.0

/// The max size the random-drawing prompt starts with.
const default_random_size = 300

// ── Model ──────────────────────────────────────────────────────────────────────

pub type Model {
  Model(
    // The code in the editor.
    source: String,
    // Whether the code editor is shown.
    code_open: Bool,
    // Parse or evaluation error to overlay on the animation pane, if any.
    error: Option(String),
    // Value passed to draw as shape_slider, in [0, 100].
    shape_slider: Int,
    // Playback rate multiplier; may be negative to reverse.
    speed: Float,
    // False while paused (canvas rate forced to 0).
    playing: Bool,
    // Whether the bottom-left control panel is expanded.
    controls_open: Bool,
    // Named drawings and which one is open.
    library: Library,
  )
}

pub type Msg {
  SetCode(String)
  SetShapeSlider(Int)
  SetSpeed(Float)
  TogglePlay
  ResetClock
  ToggleControls
  SelectDrawing(String)

  // Layout controls
  ToggleCode
}

// ── Init ───────────────────────────────────────────────────────────────────────

pub fn init(_flags: Nil) -> #(Model, Effect(Msg)) {
  let library = data.load()
  let source = data.current_source(library)
  #(
    Model(
      source: source,
      code_open: True,
      error: None,
      shape_slider: default_shape_slider,
      speed: default_speed,
      playing: True,
      controls_open: True,
      library: library,
    ),
    // Effects that happen automatically at the start go here.
    effect.batch([
      editor.mount(source, SetCode),
      effect.from(fn(dispatch) { dispatch(SetCode(source)) }),
    ]),
  )
}

// Parse and evaluate a draw function at the given shape-slider value, returning
// the rendered paths on success, or a human-readable message on failure.
fn run_source(shape_slider: Int, source: String) -> Result(List(Path), String) {
  case parser.parse_program(source, builtins.global_frame()) {
    Error(msg) -> Error(msg)
    Ok(program) ->
      drawing.try_draw(shape_slider, program)
      // Convert Error(EvalError) to Error(String) with a useful error message.
      |> result.map_error(errors.error_message)
  }
}

fn animate(paths: List(Path)) -> Effect(Msg) {
  effect.from(fn(_dispatch) {
    paths
    |> list.map(render.render_path(_, path_color))
    |> render.set_drawing
    render.reset_clock()
  })
}

fn replace_drawing(paths: List(Path)) -> Effect(Msg) {
  effect.from(fn(_dispatch) {
    paths
    |> list.map(render.render_path(_, path_color))
    |> render.set_drawing
  })
}

fn clear_canvas() -> Effect(Msg) {
  effect.from(fn(_dispatch) {
    render.set_drawing([])
    render.reset_clock()
  })
}

fn apply_speed(rate: Float) -> Effect(Msg) {
  effect.from(fn(_dispatch) { render.set_speed(rate) })
}

/// Range inputs report whole numbers as "3" / "-3", which Gleam's float.parse
/// rejects; accept those via int.parse as well.
fn parse_speed(raw: String) -> Result(Float, Nil) {
  case float.parse(raw) {
    Ok(n) -> Ok(n)
    Error(Nil) ->
      case int.parse(raw) {
        Ok(n) -> Ok(int.to_float(n))
        Error(Nil) -> Error(Nil)
      }
  }
}

fn persist_current(library: Library, source: String) -> Library {
  let library = data.upsert_source(library, library.current, source)
  data.save(library)
  library
}

fn apply_eval(
  model: Model,
  source: String,
  shape_slider: Int,
  on_ok: fn(List(Path)) -> Effect(Msg),
) -> #(Model, Effect(Msg)) {
  case run_source(shape_slider, source) {
    Ok(paths) -> #(
      Model(..model, error: None, source: source, shape_slider: shape_slider),
      on_ok(paths),
    )
    Error(msg) -> #(
      Model(
        ..model,
        error: Some(msg),
        source: source,
        shape_slider: shape_slider,
      ),
      effect.none(),
    )
  }
}

/// Open a drawing's source in the editor and evaluate it. On failure, show the
/// error and clear the canvas so a previous animation does not linger.
fn open_drawing(
  model: Model,
  library: Library,
  source: String,
) -> #(Model, Effect(Msg)) {
  let model = Model(..model, library: library, source: source)
  case run_source(model.shape_slider, source) {
    Ok(paths) -> #(
      Model(..model, error: None),
      effect.batch([editor.mount(source, SetCode), animate(paths)]),
    )
    Error(msg) -> #(
      Model(..model, error: Some(msg)),
      effect.batch([editor.mount(source, SetCode), clear_canvas()]),
    )
  }
}

// ── Update ─────────────────────────────────────────────────────────────────────

pub fn update(model: Model, msg: Msg) -> #(Model, Effect(Msg)) {
  case msg {
    ToggleCode -> #(Model(..model, code_open: !model.code_open), effect.none())

    ToggleControls -> #(
      Model(..model, controls_open: !model.controls_open),
      effect.none(),
    )

    // After each keystroke in the editor, evaluate user code and report errors.
    SetCode(text) -> {
      let library = persist_current(model.library, text)
      apply_eval(
        Model(..model, library: library),
        text,
        model.shape_slider,
        animate,
      )
    }

    SetShapeSlider(value) ->
      apply_eval(model, model.source, value, replace_drawing)

    SetSpeed(rate) -> {
      let next = Model(..model, speed: rate)
      case model.playing {
        True -> #(next, apply_speed(rate))
        False -> #(next, effect.none())
      }
    }

    TogglePlay ->
      case model.playing {
        True -> #(Model(..model, playing: False), apply_speed(0.0))
        False -> #(Model(..model, playing: True), apply_speed(model.speed))
      }

    ResetClock -> #(model, effect.from(fn(_dispatch) { render.reset_clock() }))

    SelectDrawing(value) ->
      case value {
        _ if value == data.new_drawing_value -> create_drawing(model)
        _ if value == data.random_drawing_value -> create_random(model)
        _ -> switch_drawing(model, value)
      }
  }
}

// Ask for a max size, then generate a new drawing's code, add it to the library
// under a name like random_tree_1, and open it, which puts the code in the editor.
// Cancelling the prompt changes nothing.
fn create_random(model: Model) -> #(Model, Effect(Msg)) {
  case prompt_random_size("") {
    Error(Nil) -> #(model, effect.none())
    Ok(size) -> {
      let library = persist_current(model.library, model.source)
      let #(family, source) = generator.random_source(size)
      let name = data.unique_name(library, "random_" <> family)
      let library = data.add_drawing(library, name, source)
      data.save(library)
      open_drawing(model, library, source)
    }
  }
}

// Prompt for the random drawing's max size, which says the smallest and largest
// size allowed. A reply that isn't a whole number in that range asks again, with
// a note about what was wrong; cancelling (or a blank reply) gives Error.
fn prompt_random_size(note: String) -> Result(Int, Nil) {
  let smallest = int.to_string(generator.min_size)
  let largest = int.to_string(generator.max_size)
  let message =
    note
    <> "Max size for the random drawing: a whole number from "
    <> smallest
    <> " (smallest) to "
    <> largest
    <> " (largest).\nNo point of the drawing will be farther than this from the center."
  let reply =
    data.prompt_text(message, int.to_string(default_random_size))
    |> string.trim
  case reply {
    "" -> Error(Nil)
    _ ->
      case int.parse(reply) {
        Ok(size) if size >= generator.min_size && size <= generator.max_size ->
          Ok(size)
        _ ->
          prompt_random_size(
            "\""
            <> reply
            <> "\" is not a whole number from "
            <> smallest
            <> " to "
            <> largest
            <> ". Please try again.\n\n",
          )
      }
  }
}

fn create_drawing(model: Model) -> #(Model, Effect(Msg)) {
  let name = data.prompt_drawing_name()
  case name == "" {
    True -> #(model, effect.none())
    False -> {
      let library = persist_current(model.library, model.source)
      let source = data.new_drawing_template
      let library = data.add_drawing(library, name, source)
      data.save(library)
      open_drawing(model, library, source)
    }
  }
}

fn switch_drawing(model: Model, name: String) -> #(Model, Effect(Msg)) {
  let library = persist_current(model.library, model.source)
  case data.get_source(library, name) {
    Error(Nil) -> #(model, effect.none())
    Ok(source) -> {
      let library = data.set_current(library, name)
      data.save(library)
      open_drawing(model, library, source)
    }
  }
}

// ── View ──────────────────────────────────────────────────────────────────
//
// Two side-by-side panes: the code editor on the left and its rendered output on
// the right. The code column can be hidden to expand the right pane.

pub fn view(model: Model) -> Element(Msg) {
  let app_class = case model.code_open {
    True -> "app"
    False -> "app code-hidden"
  }
  // The code column still exists even when hidden (CSS collapses it) so the
  // mounted CodeMirror editor keeps its state across show/hide.
  html.div([attr.class(app_class)], [
    html.div([attr.class("code-col")], [
      editor.view_panel(
        ToggleCode,
        data.drawing_names(model.library),
        model.library.current,
        SelectDrawing,
      ),
    ]),
    view_anim(model),
  ])
}

fn view_anim(model: Model) -> Element(Msg) {
  html.div([attr.class("canvas-area")], [
    view_reveal_code(model),
    view_error(model),
    html.canvas([attr.id("animation-canvas"), attr.class("canvas")]),
    view_controls(model),
  ])
}

fn view_error(model: Model) -> Element(Msg) {
  case model.error {
    None -> element.none()
    Some(msg) -> html.pre([attr.class("canvas-error")], [html.text(msg)])
  }
}

fn view_controls(model: Model) -> Element(Msg) {
  case model.controls_open {
    False ->
      html.div([attr.class("controls-collapsed")], [
        html.button(
          [
            attr.class("icon-btn"),
            attr.attribute("title", "Show controls"),
            event.on_click(ToggleControls),
          ],
          [html.text("▴")],
        ),
      ])
    True ->
      html.div([attr.class("controls")], [
        html.div([attr.class("controls-header")], [
          html.span([attr.class("controls-title")], [html.text("controls")]),
          html.button(
            [
              attr.class("icon-btn"),
              attr.attribute("title", "Hide controls"),
              event.on_click(ToggleControls),
            ],
            [html.text("▾")],
          ),
        ]),
        control_slider(
          "shape",
          "shape-slider",
          "0",
          "100",
          "1",
          int.to_string(model.shape_slider),
          fn(raw) {
            case int.parse(raw) {
              Ok(n) -> SetShapeSlider(n)
              Error(Nil) -> SetShapeSlider(model.shape_slider)
            }
          },
        ),
        control_slider(
          "speed",
          "speed-slider",
          "-3",
          "3",
          "0.1",
          float.to_string(model.speed),
          fn(raw) {
            case parse_speed(raw) {
              Ok(n) -> SetSpeed(n)
              Error(Nil) -> SetSpeed(model.speed)
            }
          },
        ),
        html.div([attr.class("controls-buttons")], [
          html.button(
            [
              attr.class("icon-btn"),
              attr.attribute("title", case model.playing {
                True -> "Pause"
                False -> "Play"
              }),
              event.on_click(TogglePlay),
            ],
            [
              html.text(case model.playing {
                True -> "❚❚"
                False -> "▶"
              }),
            ],
          ),
          html.button(
            [
              attr.class("icon-btn"),
              attr.attribute("title", "Reset"),
              event.on_click(ResetClock),
            ],
            [html.text("↻")],
          ),
        ]),
      ])
  }
}

fn control_slider(
  label: String,
  test_id: String,
  min: String,
  max: String,
  step: String,
  value: String,
  on_change: fn(String) -> Msg,
) -> Element(Msg) {
  html.div([attr.class("controls-row")], [
    html.label([attr.class("controls-label")], [
      html.text(label),
      html.span([attr.class("controls-value")], [html.text(value)]),
    ]),
    html.input([
      attr.type_("range"),
      attr.min(min),
      attr.max(max),
      attr.attribute("step", step),
      attr.value(value),
      attr.attribute("data-test-id", test_id),
      event.on_input(on_change),
    ]),
  ])
}

// The button that brings the code column back, overlaid on the top-left of the
// right pane. Nothing is rendered while the column is already showing (its own
// header holds the button that hides it).
fn view_reveal_code(model: Model) -> Element(Msg) {
  case model.code_open {
    True -> element.none()
    False ->
      html.button(
        [
          attr.class("icon-btn reveal-code"),
          attr.attribute("title", "Show code"),
          event.on_click(ToggleCode),
        ],
        [html.text("⟩")],
      )
  }
}

// ── Main ───────────────────────────────────────────────────────────────────────

pub fn main() -> Nil {
  let app = lustre.application(init, update, view)
  let assert Ok(_) = lustre.start(app, "#app", Nil)
  Nil
}
