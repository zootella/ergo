# screaming snake choice

A short-lived note on one decision from December 2026: how ergo writes a constant in each of its four languages. It records the discussion and the decision, and lists what the change will touch. The change itself isn't made yet. When it is, quad-style.md will state the rule, and this file can go.

## The cases, by name

- `snake_case`
- `camelCase`
- `SCREAMING_SNAKE_CASE`, also called upper snake case or constant case
- `PascalCase`, also called upper camel case, and CapWords in PEP 8
- `Pascal_Snake_Case`, our name for it; elsewhere title snake case, or Ada case, after the one well-known language that uses it

## What the world does with a constant

| Language | A constant | How firm |
|---|---|---|
| Rust | `HASH_SIZE`, on every `const` and `static` | The compiler warns otherwise |
| Python | `HASH_SIZE`, on module-level constants | PEP 8; nothing enforces it |
| JavaScript | `HASH_SIZE`, on module-level constants that hold a fixed value | Common habit; no standard requires it |
| Go | `HashSize`, mixed caps like every other name | Effective Go; linters flag underscores and all capitals |

In Go the capital first letter already means exported, so nothing in a name says constant. Screaming snake appears there only at the edges: environment variable names as strings, and names inherited from C, like `os.O_RDONLY`.

## Why this came up

quad-style.md bans screaming snake in JavaScript because capitals read as a shout and are clumsy to type, and has ergo write a constant in camel case there instead, `hashSize`. Two things changed.

- The typing reason is gone. The user and a model write the code together now, and nobody types the capitals by hand. Reading them is still unpleasant.
- icarus renamed `hash_size`, `hash_length`, and `prefix_alphabet` to camel case to match ergo, and the user found the result worse. The underscores were what made those names look like constants. So ergo's JavaScript style made its upstream worse, which is a sign the style is wrong.

## What we weighed

- **Screaming snake in JavaScript.** What a JavaScript engineer expects, and identical to Python and Rust. Rejected because the user dislikes reading it, the same as before.
- **Snake case in JavaScript.** Not JavaScript's convention, but readable, and its underscores say constant to a programmer arriving from most languages. `hash_size` beside Python's and Rust's `HASH_SIZE` is the same words with the same underscores, differing only in case, which states "same words, each language's case" better than `hashSize` does. It's what icarus already did by instinct. The tools pass: dprint doesn't look at names, and ergo's oxlint settings have no naming rule.
- **Pascal snake anywhere.** Familiar to nobody. Rust warns on it, PEP 8 calls it ugly, and Go has it only in the names of tests and examples.
- **Underscores in Go.** Screaming snake has some precedent there, in the names from C, and Pascal snake has none. Both go against Effective Go, and the linters most Go projects run flag both. Go engineers are the strictest of the four about names, and one of them reading `ergo.HashSize` beside `math.MaxInt64` and `http.StatusOK` already takes it for a constant.

## The decision

- **JavaScript: a constant is snake case.** `hash_size`, `tag_length`, `month_names`, and the private ones, like `curve_number_size`. This replaces camel case for constants. ergo still avoids screaming snake in JavaScript.
- **Python and Rust: no change.** Screaming snake, as their languages ask: `HASH_SIZE`.
- **Go: no change.** Mixed caps, by Go's rules: `HashSize`.
- **Namespace members: no change in any edition.** `Size.kb` and `Time.hour` in JavaScript, `Size.KB` in Python, `size::KB` in Rust, `KB` in Go.

Everything else in JavaScript stays camel case: functions, parameters, and local variables.

## What the change will touch

Not done yet. When it is:

- **javascript/ergo.js**: about 45 module-level constants, exported and private.
- **The protocol's names**, which are the JavaScript edition's: the vectors in tests/ and all four dispatch tables wherever they name an exported constant, like `hashSize`, `hashLength`, `tagLength`, `monthNames`, `dayNames`, and `prefixAlphabet`.
- **The docs that state the rule**: quad-style.md's Names section, CLAUDE.md, concept.md's note, construction.md's table of spellings, and the site pages and READMEs that show a constant.
- **icarus-migration.md**, for each exported constant whose name differs from icarus's.

It breaks anyone using the JavaScript edition's constants, so it belongs in the same breaking release as the other changes under way.

## Still to settle

- **The three frozen objects.** `hashProtocol`, `outlineLimits`, and `totpConstants` are constants that are also namespaces. By the decision their own names become `hash_protocol`, `outline_limits`, and `totp_constants`, and their members stay as they are, so `totp_constants.secretSize`. That reads a little mixed. `Size` and `Time` avoid it by being Pascal case namespaces with short lowercase members.
- **Private names with a leading underscore**, like `_spanCap`, which would become `_span_cap`.
- **icarus.** It can put its three exported constants back in snake case to match. Its private ones never left.
