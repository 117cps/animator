//# sourceMappingURL=data.mjs.map
import * as $json from "../gleam_json/gleam/json.mjs";
import * as $decode from "../gleam_stdlib/gleam/dynamic/decode.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import {
  storageGet as storage_get,
  storageSet as storage_set,
  promptDrawingName as prompt_drawing_name,
  promptText as prompt_text,
} from "./data_ffi.mjs";
import * as $examples from "./examples.mjs";
import {
  Ok,
  Error,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
} from "./gleam.mjs";

export { prompt_drawing_name, prompt_text, storage_get, storage_set };

export class Drawing extends $CustomType {
  constructor(name, source) {
    super();
    this.name = name;
    this.source = source;
  }
}
export const Drawing$Drawing = (name, source) => new Drawing(name, source);
export const Drawing$isDrawing = (value) => value instanceof Drawing;
export const Drawing$Drawing$name = (value) => value.name;
export const Drawing$Drawing$0 = (value) => value.name;
export const Drawing$Drawing$source = (value) => value.source;
export const Drawing$Drawing$1 = (value) => value.source;

export class Library extends $CustomType {
  constructor(current, drawings) {
    super();
    this.current = current;
    this.drawings = drawings;
  }
}
export const Library$Library = (current, drawings) =>
  new Library(current, drawings);
export const Library$isLibrary = (value) => value instanceof Library;
export const Library$Library$current = (value) => value.current;
export const Library$Library$0 = (value) => value.current;
export const Library$Library$drawings = (value) => value.drawings;
export const Library$Library$1 = (value) => value.drawings;

export const storage_key = "animator-library";

/**
 * Default source for a brand-new drawing.
 */
export const new_drawing_template = "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n";

/**
 * Sentinel `<option>` value for creating a new drawing.
 */
export const new_drawing_value = "__new__";

/**
 * Sentinel `<option>` value for generating a random drawing.
 */
export const random_drawing_value = "__random__";

function default_library() {
  let drawings = $list.map(
    $examples.all,
    (pair) => {
      let name = pair[0];
      let source = pair[1];
      return new Drawing(name, source);
    },
  );
  let _block;
  if (drawings instanceof $Empty) {
    _block = "untitled";
  } else {
    let name = drawings.head.name;
    _block = name;
  }
  let current = _block;
  return new Library(current, drawings);
}

function decode_library(raw) {
  let drawing_decoder = $decode.field(
    "name",
    $decode.string,
    (name) => {
      return $decode.field(
        "source",
        $decode.string,
        (source) => { return $decode.success(new Drawing(name, source)); },
      );
    },
  );
  let library_decoder = $decode.field(
    "current",
    $decode.string,
    (current) => {
      return $decode.field(
        "drawings",
        $decode.list(drawing_decoder),
        (drawings) => { return $decode.success(new Library(current, drawings)); },
      );
    },
  );
  let _pipe = $json.parse(raw, library_decoder);
  return $result.replace_error(_pipe, undefined);
}

/**
 * Load the library from localStorage, or start from the built-in examples when
 * nothing is stored (or the stored JSON is invalid).
 */
export function load() {
  let $ = storage_get(storage_key);
  if ($ instanceof Ok) {
    let raw = $[0];
    let $1 = decode_library(raw);
    if ($1 instanceof Ok) {
      let library = $1[0];
      return library;
    } else {
      return default_library();
    }
  } else {
    return default_library();
  }
}

function encode_library(library) {
  let _pipe = $json.object(
    listPrepend(
      ["current", $json.string(library.current)],
      listPrepend(
        [
          "drawings",
          $json.array(
            library.drawings,
            (d) => {
              return $json.object(
                listPrepend(
                  ["name", $json.string(d.name)],
                  listPrepend(
                    ["source", $json.string(d.source)],
                    $List$Empty$const,
                  ),
                ),
              );
            },
          ),
        ],
        $List$Empty$const,
      ),
    ),
  );
  return $json.to_string(_pipe);
}

/**
 * Persist the whole library (drawings + current selection) under one key.
 */
export function save(library) {
  return storage_set(storage_key, encode_library(library));
}

export function get_source(library, name) {
  return $list.find_map(
    library.drawings,
    (d) => {
      let $ = d.name === name;
      if ($) {
        return new Ok(d.source);
      } else {
        return new Error(undefined);
      }
    },
  );
}

/**
 * Update the source for an existing name, or append a new drawing if missing.
 */
export function upsert_source(library, name, source) {
  let $ = $list.any(library.drawings, (d) => { return d.name === name; });
  if ($) {
    return new Library(
      library.current,
      $list.map(
        library.drawings,
        (d) => {
          let $1 = d.name === name;
          if ($1) {
            return new Drawing(name, source);
          } else {
            return d;
          }
        },
      ),
    );
  } else {
    return new Library(
      library.current,
      $list.append(
        library.drawings,
        listPrepend(new Drawing(name, source), $List$Empty$const),
      ),
    );
  }
}

export function set_current(library, name) {
  return new Library(name, library.drawings);
}

export function add_drawing(library, name, source) {
  let _pipe = library;
  let _pipe$1 = upsert_source(_pipe, name, source);
  return set_current(_pipe$1, name);
}

export function current_source(library) {
  let $ = get_source(library, library.current);
  if ($ instanceof Ok) {
    let source = $[0];
    return source;
  } else {
    let $1 = library.drawings;
    if ($1 instanceof $Empty) {
      return new_drawing_template;
    } else {
      let source = $1.head.source;
      return source;
    }
  }
}

function next_name(loop$library, loop$base, loop$n) {
  while (true) {
    let library = loop$library;
    let base = loop$base;
    let n = loop$n;
    let candidate = (base + "_") + $int.to_string(n);
    let $ = $list.any(library.drawings, (d) => { return d.name === candidate; });
    if ($) {
      loop$library = library;
      loop$base = base;
      loop$n = n + 1;
    } else {
      return candidate;
    }
  }
}

/**
 * A name for a new drawing that no drawing in the library has: base_1, base_2, ...
 * (add_drawing replaces a drawing of the same name, so this keeps it from
 * overwriting one.)
 */
export function unique_name(library, base) {
  return next_name(library, base, 1);
}

export function drawing_names(library) {
  return $list.map(library.drawings, (d) => { return d.name; });
}
