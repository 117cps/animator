//// The library of saved drawings. A drawing is a name and the source of its draw
//// function.

import examples
import gleam/dynamic/decode
import gleam/int
import gleam/json
import gleam/list
import gleam/result

// ── localStorage (data_ffi.mjs) ───────────────────────────────────────────────

/// The string stored in localStorage under key, or an Error if there isn't one.
@external(javascript, "./data_ffi.mjs", "storageGet")
pub fn storage_get(key: String) -> Result(String, Nil)

/// Store value in localStorage under key, replacing anything already there. If that
/// isn't possible, this logs the reason to the browser console.
@external(javascript, "./data_ffi.mjs", "storageSet")
pub fn storage_set(key: String, value: String) -> Nil

// ── The new-drawing prompt (data_ffi.mjs) ─────────────────────────────────────

/// Prompt the user to name a new drawing; "" (empty string) means they
/// cancelled or left it blank.
@external(javascript, "./data_ffi.mjs", "promptDrawingName")
pub fn prompt_drawing_name() -> String

/// Prompt the user with message, starting from the text initial; "" (empty
/// string) means they cancelled or left it blank.
@external(javascript, "./data_ffi.mjs", "promptText")
pub fn prompt_text(message: String, initial: String) -> String

// ── Library ───────────────────────────────────────────────────────────────────

pub type Drawing {
  Drawing(name: String, source: String)
}

pub type Library {
  Library(current: String, drawings: List(Drawing))
}

pub const storage_key = "animator-library"

/// Sentinel `<option>` value for creating a new drawing.
pub const new_drawing_value = "__new__"

/// Sentinel `<option>` value for generating a random drawing.
pub const random_drawing_value = "__random__"

/// Default source for a brand-new drawing.
pub const new_drawing_template = "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n"

/// Load the library from localStorage, or start from the built-in examples when
/// nothing is stored (or the stored JSON is invalid).
pub fn load() -> Library {
  case storage_get(storage_key) {
    Error(Nil) -> default_library()
    Ok(raw) ->
      case decode_library(raw) {
        Ok(library) -> library
        Error(Nil) -> default_library()
      }
  }
}

/// Persist the whole library (drawings + current selection) under one key.
pub fn save(library: Library) -> Nil {
  storage_set(storage_key, encode_library(library))
}

pub fn get_source(library: Library, name: String) -> Result(String, Nil) {
  list.find_map(library.drawings, fn(d) {
    case d.name == name {
      True -> Ok(d.source)
      False -> Error(Nil)
    }
  })
}

/// Update the source for an existing name, or append a new drawing if missing.
pub fn upsert_source(library: Library, name: String, source: String) -> Library {
  case list.any(library.drawings, fn(d) { d.name == name }) {
    True ->
      Library(
        ..library,
        drawings: list.map(library.drawings, fn(d) {
          case d.name == name {
            True -> Drawing(name, source)
            False -> d
          }
        }),
      )
    False ->
      Library(
        ..library,
        drawings: list.append(library.drawings, [Drawing(name, source)]),
      )
  }
}

pub fn set_current(library: Library, name: String) -> Library {
  Library(..library, current: name)
}

pub fn add_drawing(library: Library, name: String, source: String) -> Library {
  library
  |> upsert_source(name, source)
  |> set_current(name)
}

pub fn current_source(library: Library) -> String {
  case get_source(library, library.current) {
    Ok(source) -> source
    Error(Nil) ->
      case library.drawings {
        [Drawing(_, source), ..] -> source
        [] -> new_drawing_template
      }
  }
}

/// A name for a new drawing that no drawing in the library has: base_1, base_2, ...
/// (add_drawing replaces a drawing of the same name, so this keeps it from
/// overwriting one.)
pub fn unique_name(library: Library, base: String) -> String {
  next_name(library, base, 1)
}

fn next_name(library: Library, base: String, n: Int) -> String {
  let candidate = base <> "_" <> int.to_string(n)
  case list.any(library.drawings, fn(d) { d.name == candidate }) {
    True -> next_name(library, base, n + 1)
    False -> candidate
  }
}

pub fn drawing_names(library: Library) -> List(String) {
  list.map(library.drawings, fn(d) { d.name })
}

fn default_library() -> Library {
  let drawings =
    list.map(examples.all, fn(pair) {
      let #(name, source) = pair
      Drawing(name, source)
    })
  let current = case drawings {
    [Drawing(name, _), ..] -> name
    [] -> "untitled"
  }
  Library(current, drawings)
}

fn encode_library(library: Library) -> String {
  json.object([
    #("current", json.string(library.current)),
    #(
      "drawings",
      json.array(library.drawings, fn(d) {
        json.object([
          #("name", json.string(d.name)),
          #("source", json.string(d.source)),
        ])
      }),
    ),
  ])
  |> json.to_string
}

fn decode_library(raw: String) -> Result(Library, Nil) {
  let drawing_decoder = {
    use name <- decode.field("name", decode.string)
    use source <- decode.field("source", decode.string)
    decode.success(Drawing(name, source))
  }
  let library_decoder = {
    use current <- decode.field("current", decode.string)
    use drawings <- decode.field("drawings", decode.list(drawing_decoder))
    decode.success(Library(current, drawings))
  }
  json.parse(raw, library_decoder)
  |> result.replace_error(Nil)
}
