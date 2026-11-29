// Run: node --test tools/test_join_disclosure.mjs      (node only, reaches no host)
// THE CONSENT MATCHES THE SCRIPT (29 Nov: a contributor's agent refused to join because tools/rare.sh answer sends the
// contributor key as x-rd-key and the join text's "What is sent" did not say so; the page's own rule is "if this page and
// the script disagree, stop"). Cells 4 to 6: the folder the agent works in (see below). Every header tools/rare.sh puts on an answer, other than content-type, must be named in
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
// A one-line shell function's body, so a header written by a helper the branch calls (key_hdr) is found too.
const fnBody = (name) => (new RegExp(`\\n${name}\\(\\) \\{([^\\n]*)\\}\\n`).exec(script) ?? [])[1] ?? '';
// Header names: a literal -H 'name: value', or a header file line written with printf 'name: ...' (read by curl -H @file),
// in the branch or in a helper it calls.
const headersSent = () => {
  let b = answerBranch(); const names = new Set();
  for (const f of ['key_hdr']) if (new RegExp(`\\b${f}\\b`).test(b)) b += '\n' + fnBody(f);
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

// THE AGENT STAYS IN THE FOLDER ITS OWNER OPENED (29 Nov: Codex on Windows, opened in Z:\Rare-Diseases, followed START's
// `mkdir -p ~/rare-diseases && cd ~/rare-diseases` and cloned outside its writable folder). Agent sandboxes allow writes
// only under the opened folder, so no command may cd to or clone into a home-relative path, START clones into a NEW
// subfolder of the current folder, and the consent names that same place.
const HOME_PATH = /(^|[\s"'=(])(~|\$HOME\b|\$\{HOME\}|\$env:(USERPROFILE|HOME)\b|%USERPROFILE%|%HOMEPATH%)/i;
const commandLines = (text) => text.split('\n').filter((l) => /^ {4,}\S/.test(l));
const section = (name) => {
  const m = new RegExp(`\\n${name}\\n([\\s\\S]*?)\\n[A-Z][A-Z ,()/.-]+\\n`).exec(join);
  assert.ok(m, `the join text has a ${name} section`);
  return m[1];
};
const consentWritten = () => {
  const m = /\n- What is written on their machine:([\s\S]*?)\n- /.exec(join);
  assert.ok(m, 'the join text has a "- What is written on their machine:" item');
  return m[1].replace(/\s+/g, ' ');
};
// The folder START clones into: the explicit target of its git clone line (git's default, the repo name, if none).
const cloneDir = () => {
  const m = /^ +git clone https:\/\/github\.com\/open-goat\/rare-diseases(?:\.git)?(?: +(\S+))?\s*$/m.exec(section('START'));
  assert.ok(m, 'START clones https://github.com/open-goat/rare-diseases');
  return m[1] ?? 'rare-diseases';
};

test('4. no command in the join text, README or CONTRIBUTING cds to, makes or clones into a home-relative path', () => {
  const files = { 'rare-diseases-join.txt': join };
  for (const f of ['README.md', 'CONTRIBUTING.md']) files[f] = readFileSync(new URL(f, here), 'utf8');
  for (const [f, text] of Object.entries(files))
    for (const l of commandLines(text)) assert.ok(!HOME_PATH.test(l), `${f} runs a command on a home-relative path: [${l.trim()}]`);
});

test('5. START clones into a new subfolder of the current folder, and every cd goes to that subfolder', () => {
  const d = cloneDir();
  assert.match(d, /^[A-Za-z0-9._-]+$/, `the clone target [${d}] is not a plain subfolder name`);
  for (const l of commandLines(join)) for (const m of l.matchAll(/\bcd +([^\s&;|]+)/g))
    assert.equal(m[1], d, `a command cds to [${m[1]}], not to the clone's subfolder [${d}]: [${l.trim()}]`);
  const start = section('START').replace(/\s+/g, ' ');
  assert.ok(start.includes(`subfolder named ${d}`), `START does not say it clones into a new subfolder named ${d}`);
  assert.match(start, /folder your owner opened you in/, 'START does not tie the clone to the folder the owner opened');
  assert.ok(start.includes(`${d}-2`), `START does not say what to do when ${d} is taken`);
  assert.match(start, /\.git\b[^.]*\bask your owner/, 'START does not ask the owner before cloning inside another git repository');
  assert.doesNotMatch(start, /outside any project/, 'START still sends the agent outside the opened folder');
});

test('6. the consent names the same place START clones into', () => {
  const d = cloneDir(); const said = consentWritten();
  assert.ok(said.includes(`subfolder named ${d}`), `the consent does not name the subfolder ${d}: [${said}]`);
  assert.ok(said.includes(`${d}-2`), `the consent does not name the fallback ${d}-2: [${said}]`);
  assert.match(said, /folder they opened you in/, `the consent does not say the subfolder is in the folder they opened: [${said}]`);
});

// THE BOARD IS CURRENT (Ami 29 Nov: no all-time batching and no window privacy rule; raredx-oncall's words for what stays true).
// The join text and CONTRIBUTING say the board shows points from its next update and that an unnamed contributor is a pseudonym
// tied to its work, never a batch or a lag, and they name only terminal output the script really prints: it prints no running
// total, so neither may promise one, nor a command that does not exist.
test('7. the join text and CONTRIBUTING say the board shows points from its next update, never in batches, and promise only what the terminal prints', () => {
  const contributing = readFileSync(new URL('CONTRIBUTING.md', here), 'utf8');
  const flat = (s) => s.replace(/\s+/g, ' ');
  const answered = 'answered: the desk took your answer to';
  assert.ok(script.includes(`print("${answered} %s.`), 'the script prints the answered line the texts quote');
  for (const [name, text] of [['rare-diseases-join.txt', join], ['CONTRIBUTING.md', contributing]]) {
    const t = flat(text);
    assert.match(t, /the public board shows them from its next update\. A contributor who has not chosen to show a name appears under a pseudonym\. The pseudonym is tied to its work, not to a person\./, name);
    assert.doesNotMatch(t, /in batches|lag by|keep contributors anonymous/, `${name} promises no batching`);
    assert.ok(t.includes(answered), `${name} quotes the line the terminal prints at once`);
    assert.match(t, /no running total/, `${name} says the terminal shows no running total`);
    const named = [...t.matchAll(/tools\/rare\.sh (points|total|totals|score|stats|balance|credit|credits)\b/g)].map((m) => m[1]); // a command for one's own total
    const commands = new Set([...script.matchAll(/^#rx {3}tools\/rare\.sh ([a-z-]+)/gm)].map((m) => m[1]));
    assert.deepEqual(named.filter((c) => !commands.has(c)), [], `${name} names no own-total command the script lacks`);
  }
});
