# SHACL Compact Syntax for RDF 1.2

Source repository for the **SHACL Compact Syntax for RDF 1.2** Working Group Note.

This document extends the [SHACL Compact Syntax](https://w3c.github.io/shacl/shacl-compact-syntax/)
(SHACL-CS) with support for RDF 1.2 features — triple terms, reifiers, and directional
language tags — and for the SHACL 1.2 constraint components that build on them
(`sh:nodeKind sh:TripleTerm`, `sh:reifierShape`, `sh:reificationRequired`).

It is intended for publication as a **Working Group NOTE**. It is not, and will not
become, a W3C Recommendation.

## Layout

- `spec/` — the specification source (ReSpec HTML), grammar, and example mapping pairs.

## Related work

- [SHACL 1.2 Compact Syntax Editor's Draft](https://w3c.github.io/data-shapes/shacl12-cs/) (base document, w3c/data-shapes)
- [shaclc-parse](https://github.com/jeswr/shaclcjs) — a JS parser for SHACL-CS
- [shaclc-write](https://github.com/jeswr/shaclc-writer) — a JS writer for SHACL-CS
- [rdf-shuttle](https://github.com/jeswr/rdf-shuttle) — grammar formalism in which a
  machine-formal version of the syntax-to-triples mapping is being developed
