# Pair counts at each eligibility stage, against publication counts

A check raised by an outside reader on 2 December 2026. The script in this folder reads the public edges file and
reports, at each stage that file alone can compute, how many drug and disease pairs remain, and how the draft two-step
score orders them against two publication counts: the papers across the pair's chains, which the score itself grows
with, so agreement with it is partly built in; and the papers of any edge that joins the drug and the disease directly.
For each stage it gives the overlap of the two top twenties and the rank correlation. It prints counts and statistics
only, and never names a pair.

Stages that need tables the public file does not carry (an approved drug, a rare disease, a listed use, the mechanism
rules) are listed as not computable here. When a stage holds 20 pairs or fewer, its top twenty is the whole stage and
the overlap says nothing.

To reproduce, download the public edges file and run the script on it; the script's opening lines say how. The output
beside it was produced from the file served on 2 December 2026 and names that file's hash and the time it describes.
