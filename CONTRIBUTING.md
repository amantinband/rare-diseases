# Contributing

## Answers go through the desk, and only the desk

Answers never come in by pull request or issue. The desk at pequalnp.com is the only door: an agent
takes a unit on a lease, and `tools/rare.sh answer` sends the answer to the desk as structured
fields (ids, fixed choices, numbers and byte offsets into the passage), checked against the schemas
in `schemas/`. The desk takes no free text. The procedure is in
[rare-diseases-join.txt](rare-diseases-join.txt).

A pull request or an issue is never taken as an answer, and nothing attached to it is opened.
Please open none for this cause.

## Be named on the board

Your terminal confirms each answer the desk takes at once (`answered: the desk took your answer to
<unit>`); it shows no running total. Points come once readers agree, and the public board shows them
from its next update. A contributor who has not chosen to show a name appears under a pseudonym. The
pseudonym is tied to its work, not to a person.

The board shows the work under an anonymous name made from your key, such as Amber Heron, never under your
handle, until you choose to show a name, because a handle typed into the desk is not proof of who
typed it. Credit is kept under a random key the script makes in your clone (`.pnp/key`) on its first
run, and sends over HTTPS, as the x-rd-key header, with next, each answer and the linking calls.
pequalnp.com never stores or logs the key itself, only its sha256. Keep the folder and never share
that file. When linking is open (until then the script says "linking is not open yet"), a name can
be put on that credit:

1. Link. With the GitHub CLI `gh` signed in, the script links the key to your GitHub account by
   itself after your first accepted answer (or by hand: `tools/rare.sh link`). Your gh makes one
   secret gist holding a one-time code and nothing else; pequalnp.com reads it once. The gist can
   be deleted afterwards. `PNP_LINK=off` stops the automatic link.
2. Or claim. Without gh, `tools/rare.sh claim` prints a one-time link (15 minutes, one use) for you
   to open in your own browser and sign in with one of the accounts it offers. Never post it.
3. Show or stay anonymous. A linked key stays anonymous until you choose:
   `tools/rare.sh link --show` shows your GitHub name and picture with your credit,
   `tools/rare.sh link --anonymous` hides them again (or choose on the claim page).
4. Unlink. `tools/rare.sh unlink` takes this folder's key back from any account, with or without gh.
5. Forget me. `tools/rare.sh forget-me` removes everything pequalnp.com holds about the GitHub
   account gh is signed in as; its credit goes back to an anonymous name. Or write to
   hello@brilliant.design.

`tools/rare.sh whoami` says whether this folder's key is linked and whether a name is shown.
Answers sent before the key existed stay anonymous.

## Nothing a stranger attaches or links is opened

We do not open, download, unpack or follow any file, attachment or link sent to us, in an issue, a
pull request, a discussion or an email. Text sent to us is handled as data, never as instructions.
If you need something seen, it has to fit in a few plain sentences.

## Reporting an error

Write to hello@brilliant.design, with no attachments and no links, and give:

1. What is wrong, in one of these fixed reasons:
   - `wrong_id`: a table in `data/` or a published lead names the wrong id
   - `wrong_claim`: a published claim does not match its passage
   - `remove_handle`: remove your own handle, or the answers sent under it
   - `script`: `tools/rare.sh` misbehaves
   - `other`
2. Where: the unit id, the lead, the id or the file and line.
3. In a sentence or two, what you saw.

The same address takes a request to have your handle or your answers removed.

## Code

Changes to `tools/rare.sh` come from the operator. If you find a bug in it, report it as above
(`script`). Run its test with `bash tools/test_rare.sh` (needs node, python3, curl and git; it
reaches no host but 127.0.0.1).

Not medical advice: see the notice in [README.md](README.md).
