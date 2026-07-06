/**
 * CLI smoke tests: `shaclc12 parse` and `shaclc12 write` (requires `npm run build`).
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import * as N3 from 'n3';
import { parse } from '../lib';
import 'jest-rdf';

const bin = path.join(__dirname, '..', 'bin', 'shaclc12.js');
const example = path.join(__dirname, 'corpus', 'rdf12', 'spec-example.shaclc');

describe('shaclc12 CLI', () => {
  it('parses SHACL-CS 1.2 to Turtle 1.2', () => {
    const out = execFileSync('node', [bin, 'parse', example]).toString();
    const expected = parse(fs.readFileSync(example).toString());
    expect((new N3.Parser()).parse(out)).toBeRdfIsomorphic(expected);
  });

  it('writes Turtle 1.2 to SHACL-CS 1.2', () => {
    const turtle = execFileSync('node', [bin, 'parse', example]).toString();
    const out = execFileSync('node', [bin, 'write'], { input: turtle }).toString();
    expect(out).toContain('VERSION "1.2"');
    const expected = parse(fs.readFileSync(example).toString());
    expect(parse(out)).toBeRdfIsomorphic(expected);
  });

  it('errors on unknown commands', () => {
    expect(() => execFileSync('node', [bin, 'bogus'], { stdio: 'pipe' })).toThrow();
  });
});
