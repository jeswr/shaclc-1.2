#!/usr/bin/env node
/**
 * CLI for the SHACL Compact Syntax for RDF 1.2 reference implementation.
 *
 *   shaclc12 parse [file.shaclc] [--format turtle|nquads] [--base <iri>] [--extended]
 *     Parses SHACL-CS 1.2 into RDF (Turtle 1.2 by default). Reads stdin when
 *     no file (or "-") is given.
 *
 *   shaclc12 write [file.ttl] [--extended] [--no-error-on-unused]
 *     Serializes RDF (Turtle 1.2) into SHACL-CS 1.2. Reads stdin when no
 *     file (or "-") is given.
 */

const fs = require('fs');
const N3 = require('n3');

const USAGE = `Usage:
  shaclc12 parse [file.shaclc] [--format turtle|nquads] [--base <iri>] [--extended]
  shaclc12 write [file.ttl] [--extended] [--no-error-on-unused]

Reads from stdin when no file (or "-") is given.`;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

let lib;
try {
  // eslint-disable-next-line global-require, import/no-unresolved
  lib = require('../dist');
} catch (e) {
  fail('shaclc12: build output not found. Run "npm run build" first.');
}

function readInput(file) {
  if (!file || file === '-') {
    return fs.readFileSync(0, 'utf8');
  }
  return fs.readFileSync(file, 'utf8');
}

function parseArgs(argv) {
  const args = { positional: [], flags: {} };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--format' || arg === '--base') {
      args.flags[arg.slice(2)] = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--')) {
      args.flags[arg.slice(2)] = true;
    } else {
      args.positional.push(arg);
    }
  }
  return args;
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const { positional, flags } = parseArgs(rest);

  if (command === 'parse') {
    const text = readInput(positional[0]);
    const quads = lib.parse(text, {
      baseIRI: flags.base,
      extendedSyntax: flags.extended === true,
    });
    const format = flags.format === 'nquads' ? 'N-Quads' : 'Turtle';
    const writer = new N3.Writer({ format, prefixes: quads.prefixes });
    writer.addQuads(quads);
    writer.end((error, result) => {
      if (error) fail(error.message);
      process.stdout.write(result);
    });
    return;
  }

  if (command === 'write') {
    const text = readInput(positional[0]);
    const parser = new N3.Parser();
    const prefixes = {};
    const quads = await new Promise((resolve, reject) => {
      const collected = [];
      parser.parse(text, (error, quad, prefixMap) => {
        if (error) reject(error);
        else if (quad) collected.push(quad);
        else {
          Object.assign(prefixes, prefixMap || {});
          resolve(collected);
        }
      });
    });
    const { text: out, extraQuads } = await lib.write(quads, {
      prefixes,
      extendedSyntax: flags.extended === true,
      errorOnUnused: flags['no-error-on-unused'] !== true,
    });
    process.stdout.write(out.endsWith('\n') ? out : `${out}\n`);
    if (extraQuads && extraQuads.length > 0) {
      process.stderr.write(`Warning: ${extraQuads.length} quad(s) could not be written as SHACL-CS.\n`);
    }
    return;
  }

  fail(USAGE);
}

main().catch((e) => fail(e.message));
