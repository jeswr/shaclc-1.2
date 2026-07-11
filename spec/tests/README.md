# SHACL-CS 1.2 conformance test pairs

Each `valid/X.shaclc` file has a sibling `valid/X.ttl` containing the RDF graph the
compact-syntax document is expected to map to, following the pair-file conventions of the
[SHACL Compact Syntax test suite](https://github.com/w3c/data-shapes/tree/main/shacl-compact-syntax/tests).

## Status: PROPOSED surface syntax — not standardized

**The RDF 1.2 extensions to the SHACL-CS surface syntax exercised here do not yet exist in
any W3C Editor's Draft.** These pairs *propose* a surface syntax; they were contributed by
the [sparq project](https://github.com/jeswr/sparq) (epic `sq-tonhr`) as seed content,
pending the machine-formal `shaclc12ext.shuttle` grammar work (sparq bead `sq-tonhr.4`).
Do not cite them as standardized syntax.

The design principle is: **value positions accept exactly the RDF 1.2 Turtle term
syntax**, pinned to the
[RDF 1.2 Turtle W3C Working Draft of 12 June 2026](https://www.w3.org/TR/2026/WD-rdf12-turtle-20260612/):

- directional language-tagged strings — `"hello"@en--ltr` (production `LANG_DIR`);
- triple terms — `<<( ex:s ex:p ex:o )>>` (production `tripleTerm`).

The `.ttl` expected graphs use the same RDF 1.2 Turtle constructs, so most deployed
Turtle parsers (RDF 1.1-only) will reject them; that is expected.

## Current pairs

| pair | proposes |
|---|---|
| `in-dirlang` | directional language-tagged literals as list members of `in=[...]` |
| `hasValue-tripleTerm` | a triple term as the value of `hasValue=` |
| `in-tripleTerm` | a triple term as a list member of `in=[...]`, mixed with an IRI and a plain literal |
| `nodeKind-tripleTerm` | a `TripleTerm` node-kind keyword mapping to `sh:nodeKind sh:TripleTerm`, alongside the existing `IRI` keyword |

## Known open questions (deliberately NOT covered)

Surface syntax for the SHACL 1.2 reification parameters (`sh:reifierShape`,
`sh:reificationRequired`) is an open design question — proposing it would require more
invention than a test pair should carry. See the tracking issue on this repository.
