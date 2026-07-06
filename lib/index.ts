/**
 * shaclc12 — Reference implementation of the SHACL Compact Syntax for RDF 1.2.
 *
 * - `parse`: SHACL-CS 1.2 text -> RDF/JS quads
 * - `write`: RDF/JS quads -> SHACL-CS 1.2 text
 */
export {
  parse, Parser, ParseOptions, ParseResult,
} from './parser';
export {
  write, WriteOptions, WriteResult,
} from './writer';
