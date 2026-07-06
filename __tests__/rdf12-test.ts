/**
 * RDF 1.2 additions: parse each .shaclc/.ttl mapping pair from the spec
 * (and additional pairs) and check graph isomorphism, plus targeted unit
 * checks of the new constructs and the error conditions the spec defines.
 */
import fs from 'fs';
import path from 'path';
import * as N3 from 'n3';
import type { Literal as RdfLiteral } from '@rdfjs/types';
import { parse } from '../lib';
import 'jest-rdf';

const { DataFactory: DF } = N3;
const rdf12Dir = path.join(__dirname, 'corpus', 'rdf12');

const RDF = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';
const SH = 'http://www.w3.org/ns/shacl#';
const EX = 'http://example.com/ns#';

describe('Testing each RDF 1.2 mapping pair', () => {
  it.each(
    fs.readdirSync(rdf12Dir).filter((str) => str.endsWith('.shaclc')),
  )('testing %s correctly parses', (file) => {
    const shaclc = fs.readFileSync(path.join(rdf12Dir, file)).toString();
    const ttl = fs.readFileSync(path.join(rdf12Dir, file.replace('.shaclc', '.ttl'))).toString();

    expect(
      parse(shaclc),
    ).toBeRdfIsomorphic(
      (new N3.Parser({
        baseIRI: 'urn:x-base:default',
      })).parse(ttl),
    );
  });
});

describe('RDF 1.2 constructs', () => {
  it('exposes the declared version', () => {
    const result = parse('BASE <http://example.com/b>\nVERSION "1.2"\nshape <http://example.com/s> {\n}\n');
    expect(result.version).toBe('1.2');
  });

  it('leaves version undefined when not declared', () => {
    const result = parse('BASE <http://example.com/b>\nshape <http://example.com/s> {\n}\n');
    expect(result.version).toBeUndefined();
  });

  it('parses a directional language-tagged string', () => {
    const [quad] = parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	message="hello"@en-US--ltr .
}`).filter((q) => q.predicate.value === `${SH}message`);
    const literal = quad.object as RdfLiteral;
    expect(literal.termType).toBe('Literal');
    expect(literal.value).toBe('hello');
    expect(literal.language).toBe('en-us');
    expect(literal.direction).toBe('ltr');
    expect(literal.datatype.value).toBe(`${RDF}dirLangString`);
  });

  it('parses a triple term value as an RDF/JS quad term', () => {
    const [quad] = parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	targetNode=<<( ex:a ex:b ex:c )>> .
}`).filter((q) => q.predicate.value === `${SH}targetNode`);
    expect(quad.object.termType).toBe('Quad');
    expect(quad.object).toEqualRdfTerm(DF.quad(
      DF.namedNode(`${EX}a`),
      DF.namedNode(`${EX}b`),
      DF.namedNode(`${EX}c`),
    ));
  });

  it('maps `a` to rdf:type inside triple terms without extended syntax', () => {
    const [quad] = parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	targetNode=<<( ex:a a ex:Person )>> .
}`).filter((q) => q.predicate.value === `${SH}targetNode`);
    expect((quad.object as unknown as N3.Quad).predicate.value).toBe(`${RDF}type`);
  });

  it('produces `r rdf:reifies tt` for reified triples and returns the reifier', () => {
    const quads = parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	targetNode=<< ex:a ex:b ex:c ~ ex:r >> .
}`);
    const target = quads.find((q) => q.predicate.value === `${SH}targetNode`);
    const reifies = quads.find((q) => q.predicate.value === `${RDF}reifies`);
    expect(target?.object).toEqualRdfTerm(DF.namedNode(`${EX}r`));
    expect(reifies?.subject).toEqualRdfTerm(DF.namedNode(`${EX}r`));
    expect(reifies?.object).toEqualRdfTerm(DF.quad(
      DF.namedNode(`${EX}a`),
      DF.namedNode(`${EX}b`),
      DF.namedNode(`${EX}c`),
    ));
  });

  it('mints a fresh blank node reifier for anonymous reified triples', () => {
    const quads = parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	targetNode=<< ex:a ex:b ex:c >> .
}`);
    const target = quads.find((q) => q.predicate.value === `${SH}targetNode`);
    const reifies = quads.find((q) => q.predicate.value === `${RDF}reifies`);
    expect(target?.object.termType).toBe('BlankNode');
    expect(reifies?.subject).toEqualRdfTerm(target!.object);
  });

  it('supports repeated reifierShape parameters', () => {
    const quads = parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	ex:p reifierShape=ex:A reifierShape=ex:B .
}`);
    const shapes = quads
      .filter((q) => q.predicate.value === `${SH}reifierShape`)
      .map((q) => q.object.value)
      .sort();
    expect(shapes).toEqual([`${EX}A`, `${EX}B`]);
  });

  it('keeps parameters after an inline reifierShape on the same property', () => {
    const quads = parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	ex:p reifierShape={
		ex:author IRI [1..1] .
	} message="after" .
}`);
    const message = quads.find((q) => q.predicate.value === `${SH}message`);
    const reifierShape = quads.find((q) => q.predicate.value === `${SH}reifierShape`);
    const property = quads.find((q) => q.predicate.value === `${SH}property`);
    // The message must be attached to the outer property shape, not to a
    // property of the inline reifier shape
    expect(message?.subject).toEqualRdfTerm(property!.object);
    expect(reifierShape?.subject).toEqualRdfTerm(property!.object);
  });
});

describe('RDF 1.2 error conditions', () => {
  it('rejects invalid base directions', () => {
    expect(() => parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	message="hello"@en--xyz .
}`)).toThrow(/base direction/);
  });

  it('rejects versions other than "1.2"', () => {
    expect(() => parse('BASE <http://example.com/b>\nVERSION "1.1"\nshape <http://example.com/s> {\n}\n'))
      .toThrow(/version/i);
  });

  it('rejects rdf:langString as an explicit datatype', () => {
    expect(() => parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	message="hello"^^rdf:langString .
}`)).toThrow(/language tag/);
  });

  it('rejects rdf:dirLangString as an explicit datatype', () => {
    expect(() => parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	message="hello"^^rdf:dirLangString .
}`)).toThrow(/language tag/);
  });

  it('rejects blank node subjects in triple terms (no blank node syntax)', () => {
    expect(() => parse(`BASE <http://example.com/b>
PREFIX ex: <${EX}>
shape ex:S {
	targetNode=<<( _:b ex:b ex:c )>> .
}`)).toThrow();
  });
});
