# SHACL Compact Syntax for RDF 1.2

Source repository for the **SHACL Compact Syntax for RDF 1.2** Working Group Note,
and for **`shaclc12`**, its reference implementation (parser + writer + CLI).

This document extends the [SHACL Compact Syntax](https://w3c.github.io/shacl/shacl-compact-syntax/)
(SHACL-CS) with support for RDF 1.2 features — triple terms, reifiers, and directional
language tags — and for the SHACL 1.2 constraint components that build on them
(`sh:nodeKind sh:TripleTerm`, `sh:reifierShape`, `sh:reificationRequired`).

It is intended for publication as a **Working Group NOTE**. It is not, and will not
become, a W3C Recommendation.

## Layout

- `spec/` — the specification source (ReSpec HTML), grammar, and example mapping pairs.
- `lib/`, `bin/`, `__tests__/` — the `shaclc12` reference implementation (see below).

## Reference implementation: `shaclc12`

An npm package implementing the full syntax-to-triples mapping in both directions:

- `parse(text, options?)` — SHACL-CS 1.2 text → RDF/JS quads (an array carrying
  `prefixes` and, when declared, the `version`);
- `write(quads, options?)` — RDF/JS quads → SHACL-CS 1.2 text (automatically
  declaring `VERSION "1.2"` when RDF 1.2 constructs are present).

It is based on [shaclc-parse](https://github.com/jeswr/shaclcjs) and
[shaclc-write](https://github.com/jeswr/shaclc-writer), extended with the RDF 1.2
additions defined by the spec:

| Compact syntax form | Mapping |
| --- | --- |
| `VERSION "1.2"` | no triples; declares the syntax version |
| `"text"@lang--ltr` / `--rtl` | `rdf:dirLangString` literal with a base direction |
| `<<( s p o )>>` | RDF 1.2 triple term used directly as a value |
| `<< s p o ~ r >>` | produces `r rdf:reifies <<( s p o )>>`; evaluates to `r` |
| `TripleTerm` / `nodeKind=[IRI Literal TripleTerm]` | `sh:nodeKind sh:TripleTerm` / list-valued `sh:nodeKind` |
| `reifierShape=ex:S` / `reifierShape={ … }` | `sh:reifierShape` (IRI or inline blank node shape) |
| `reificationRequired=true` | `sh:reificationRequired true` |

### Usage

```ts
import { parse, write } from 'shaclc12';

const quads = parse(`
BASE <http://example.com/ns>
VERSION "1.2"
PREFIX ex: <http://example.com/ns#>

shape ex:MarriageShape {
  targetNode=<< ex:alice ex:marriedTo ex:bob ~ ex:m1 >> .
  rdf:reifies hasValue=<<( ex:alice ex:marriedTo ex:bob )>> .
  ex:since xsd:date [1..1] .
}
`);

const { text } = await write(quads, { prefixes: quads.prefixes });
```

### CLI

```
shaclc12 parse [file.shaclc] [--format turtle|nquads] [--base <iri>] [--extended]
shaclc12 write [file.ttl] [--extended] [--no-error-on-unused]
```

Both commands read stdin when no file (or `-`) is given.

### Development

```
npm install
npm run build   # jison parser + tsc
npm run lint
npm test        # 1.1 conformance corpus, RDF 1.2 corpus, round-trips, CLI
```

The test suite covers the SHACL-CS 1.1 behaviour (the conformance corpus ported
from shaclc-parse), the RDF 1.2 mapping pairs from `spec/examples/` (mirrored in
`__tests__/corpus/rdf12/`), and parse → write → parse round-trips over all corpora.

## Related work

- [SHACL 1.2 Compact Syntax Editor's Draft](https://w3c.github.io/data-shapes/shacl12-cs/) (base document, w3c/data-shapes)
- [shaclc-parse](https://github.com/jeswr/shaclcjs) — a JS parser for SHACL-CS
- [shaclc-write](https://github.com/jeswr/shaclc-writer) — a JS writer for SHACL-CS
- [rdf-shuttle](https://github.com/jeswr/rdf-shuttle) — grammar formalism in which a
  machine-formal version of the syntax-to-triples mapping is being developed
