/**
 * Round-trip: parse -> write -> parse must preserve the graph (isomorphism)
 * over the whole 1.1 conformance corpus, the extended corpus, and the
 * RDF 1.2 corpus; plus golden checks on the written 1.2 syntax.
 */
import fs from 'fs';
import path from 'path';
import { parse, write } from '../lib';
import 'jest-rdf';

const corpus = (dir: string) => fs.readdirSync(path.join(__dirname, 'corpus', dir))
  .filter((str) => str.endsWith('.shaclc'))
  .map((file) => [file, fs.readFileSync(path.join(__dirname, 'corpus', dir, file)).toString()] as const);

describe('Round-tripping the 1.1 conformance corpus', () => {
  it.each(corpus('valid').map(([f, t]) => [f, t]))('%s round-trips', async (file, shaclc) => {
    const quads = parse(shaclc);
    const { text, extraQuads } = await write([...quads], { prefixes: quads.prefixes });
    expect(extraQuads).toBeUndefined();
    expect(parse(text)).toBeRdfIsomorphic(quads);
  });
});

describe('Round-tripping the extended conformance corpus', () => {
  it.each(corpus('extended').map(([f, t]) => [f, t]))('%s round-trips', async (file, shaclc) => {
    const quads = parse(shaclc, { extendedSyntax: true });
    const { text, extraQuads } = await write([...quads], {
      prefixes: quads.prefixes,
      extendedSyntax: true,
    });
    expect(extraQuads).toBeUndefined();
    expect(parse(text, { extendedSyntax: true })).toBeRdfIsomorphic(quads);
  });
});

describe('Round-tripping the RDF 1.2 corpus', () => {
  it.each(corpus('rdf12').map(([f, t]) => [f, t]))('%s round-trips', async (file, shaclc) => {
    const quads = parse(shaclc);
    const { text, extraQuads } = await write([...quads], { prefixes: quads.prefixes });
    expect(extraQuads).toBeUndefined();
    expect(parse(text)).toBeRdfIsomorphic(quads);
  });

  it.each(corpus('rdf12').map(([f, t]) => [f, t]))('%s round-trips a second generation', async (file, shaclc) => {
    // parse -> write -> parse -> write -> parse: catches writes that only
    // parse correctly once (e.g. consumed rdf:reifies statements)
    const quads = parse(shaclc);
    const first = await write([...quads], { prefixes: quads.prefixes });
    const reparsed = parse(first.text);
    const second = await write([...reparsed], { prefixes: reparsed.prefixes });
    expect(parse(second.text)).toBeRdfIsomorphic(quads);
  });
});

describe('Written RDF 1.2 syntax', () => {
  it('declares VERSION "1.2" and uses the 1.2 forms', async () => {
    const source = fs.readFileSync(path.join(__dirname, 'corpus', 'rdf12', 'spec-example.shaclc')).toString();
    const quads = parse(source);
    const { text } = await write([...quads], { prefixes: quads.prefixes });

    expect(text).toContain('VERSION "1.2"');
    expect(text).toContain('reificationRequired=true');
    expect(text).toContain('reifierShape={');
    expect(text).toContain('"Age statements must carry provenance."@en--ltr');
    expect(text).toContain('TripleTerm');
    expect(text).toContain('hasValue=<<( ex:alice ex:marriedTo ex:bob )>>');
    expect(text).toContain('targetNode=<< ex:alice ex:marriedTo ex:bob ~ ex:m1 >>');
  });

  it('writes list-valued nodeKind compactly', async () => {
    const source = fs.readFileSync(path.join(__dirname, 'corpus', 'rdf12', 'nodekind-list.shaclc')).toString();
    const quads = parse(source);
    const { text } = await write([...quads], { prefixes: quads.prefixes });

    expect(text).toContain('nodeKind=[IRI TripleTerm]');
    expect(text).toContain('nodeKind=[BlankNode IRI Literal TripleTerm]');
  });

  it('does not declare VERSION "1.2" for 1.1 documents', async () => {
    const source = fs.readFileSync(path.join(__dirname, 'corpus', 'valid', 'basic-shape.shaclc')).toString();
    const quads = parse(source);
    const { text } = await write([...quads], { prefixes: quads.prefixes });

    expect(text).not.toContain('VERSION');
  });
});
