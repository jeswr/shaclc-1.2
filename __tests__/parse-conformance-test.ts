/**
 * SHACL-CS 1.1 conformance: ported from the shaclc-parse test suite
 * <https://github.com/jeswr/shaclcjs>.
 */
import fs from 'fs';
import path from 'path';
import * as N3 from 'n3';
import { Parser, parse } from '../lib';
import 'jest-rdf';

const validDir = path.join(__dirname, 'corpus', 'valid');
const extendedDir = path.join(__dirname, 'corpus', 'extended');

describe('Testing each conformance file', () => {
  it.each(
    fs.readdirSync(validDir).filter((str) => str.endsWith('.shaclc')),
  )('testing %s correctly parses', (file) => {
    const shaclc = fs.readFileSync(path.join(validDir, file)).toString();
    const ttl = fs.readFileSync(path.join(validDir, file.replace('.shaclc', '.ttl'))).toString();

    expect(
      (new Parser()).parse(shaclc),
    ).toBeRdfIsomorphic(
      (new N3.Parser({
        baseIRI: 'urn:x-base:default',
      })).parse(ttl),
    );
  });
});

describe('Testing each extended conformance file', () => {
  it.each(
    fs.readdirSync(extendedDir).filter((str) => str.endsWith('.shaclc')),
  )('testing %s correctly parses when extended is enabled', (file) => {
    const shaclc = fs.readFileSync(path.join(extendedDir, file)).toString();
    const ttl = fs.readFileSync(path.join(extendedDir, file.replace('.shaclc', '.ttl'))).toString();

    const res = (new Parser()).parse(shaclc, { extendedSyntax: true });

    expect(res).toBeRdfIsomorphic((new N3.Parser()).parse(ttl));
    expect(res.prefixes).toEqual({
      rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
      owl: 'http://www.w3.org/2002/07/owl#',
      rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
      sh: 'http://www.w3.org/ns/shacl#',
      xsd: 'http://www.w3.org/2001/XMLSchema#',
      ex: 'http://example.org/test#',
    });

    expect(() => (new Parser()).parse(shaclc)).toThrow();
  });
});

describe('Testing relative IRIs', () => {
  it('should use the provided baseIRI to resolve relative IRIs', () => {
    expect(parse(`
    PREFIX ex: <http://example.org/>

    shape <#MyShape> -> </MyClass> {
    }
    `, { baseIRI: 'http://www.jeswr.org/' })).toBeRdfIsomorphic([
      N3.DataFactory.quad(
        N3.DataFactory.namedNode('http://www.jeswr.org/#MyShape'),
        N3.DataFactory.namedNode('http://www.w3.org/ns/shacl#targetClass'),
        N3.DataFactory.namedNode('http://www.jeswr.org/MyClass'),
      ),
      N3.DataFactory.quad(
        N3.DataFactory.namedNode('http://www.jeswr.org/#MyShape'),
        N3.DataFactory.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'),
        N3.DataFactory.namedNode('http://www.w3.org/ns/shacl#NodeShape'),
      ),
      N3.DataFactory.quad(
        N3.DataFactory.namedNode('http://www.jeswr.org/'),
        N3.DataFactory.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'),
        N3.DataFactory.namedNode('http://www.w3.org/2002/07/owl#Ontology'),
      ),
    ]);
  });

  it('should use the provided baseIRI to resolve relative IRIs against a document base', () => {
    expect(parse(`
    PREFIX ex: <http://example.org/>

    shape <#MyShape> -> </MyClass> {
    }
    `, { baseIRI: 'http://www.jeswr.org/humanShape' })).toBeRdfIsomorphic([
      N3.DataFactory.quad(
        N3.DataFactory.namedNode('http://www.jeswr.org/humanShape#MyShape'),
        N3.DataFactory.namedNode('http://www.w3.org/ns/shacl#targetClass'),
        N3.DataFactory.namedNode('http://www.jeswr.org/MyClass'),
      ),
      N3.DataFactory.quad(
        N3.DataFactory.namedNode('http://www.jeswr.org/humanShape#MyShape'),
        N3.DataFactory.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'),
        N3.DataFactory.namedNode('http://www.w3.org/ns/shacl#NodeShape'),
      ),
      N3.DataFactory.quad(
        N3.DataFactory.namedNode('http://www.jeswr.org/humanShape'),
        N3.DataFactory.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'),
        N3.DataFactory.namedNode('http://www.w3.org/2002/07/owl#Ontology'),
      ),
    ]);
  });
});
