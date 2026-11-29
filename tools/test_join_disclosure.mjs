// Run: node --test tools/test_join_disclosure.mjs      (node only, reaches no host)
// THE CONSENT MATCHES THE SCRIPT (29 Nov: a contributor's agent refused to join because tools/rare.sh answer sends the
// contributor key as x-rd-key and the join text's "What is sent" did not say so; the page's own rule is "if this page and
// the script disagree, stop"). Every header tools/rare.sh puts on an answer, other than content-type, must be named in
// the join text's "What is sent" item and in its no-bash POST answer line, so the two can never disagree again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const here = new URL('..', import.meta.url);
const script = readFileSync(new URL('tools/rare.sh', here), 'utf8');
const join = readFileSync(new URL('rare-diseases-join.txt', here), 'utf8');

// The answer branch of rx(): from its case label to the ;; that ends it.
const answerBranch = () => {
  const m = /\n {2}answer\)\n([\s\S]*?)\n {4};;/.exec(script);
  assert.ok(m, 'tools/rare.sh has an answer) branch ending in ;;');
  return m[1];
};
// Header names: a literal -H 'name: value', or a header file line written with printf 'name: ...' (read by curl -H @file).
const headersSent = () => {
  const b = answerBranch(); const names = new Set();
  for (const m of b.matchAll(/-H\s+['"]([A-Za-z0-9-]+):/g)) names.add(m[1].toLowerCase());
  for (const m of b.matchAll(/printf\s+['"]([A-Za-z0-9-]+):\s/g)) names.add(m[1].toLowerCase());
  names.delete('content-type');
  return [...names];
};
// The "What is sent" item: from its bullet to the next bullet of the same list.
const whatIsSent = () => {
  const m = /\n- What is sent:([\s\S]*?)\n- /.exec(join);
  assert.ok(m, 'the join text has a "- What is sent:" item');
  return m[1];
};
// The no-bash section's POST answer call: its line and the indented lines under it.
const postAnswer = () => {
  const m = /\n +POST https:\/\/pequalnp\.com\/desk\/raredx\/answer\?lease=[^\n]*((?:\n {12}[^\n]*)*)/.exec(join);
  assert.ok(m, 'the join text documents POST /desk/raredx/answer');
  return m[0];
};

test('1. the parser finds the key header the answer sends (a parser that finds nothing proves nothing)', () => {
  assert.ok(headersSent().includes('x-rd-key'), `headers found: ${JSON.stringify(headersSent())}`);
});

test('2. every header tools/rare.sh sends on an answer is named in the join text\'s "What is sent"', () => {
  const said = whatIsSent();
  for (const h of headersSent()) assert.ok(said.includes(h), `${h} is sent with each answer but "What is sent" does not name it`);
});

test('3. every such header is named in the no-bash POST answer line too', () => {
  const said = postAnswer();
  for (const h of headersSent()) assert.ok(said.includes(h), `${h} is sent with each answer but the POST answer line does not name it`);
});
