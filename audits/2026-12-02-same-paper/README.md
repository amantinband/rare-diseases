# Paths whose two steps cite the same paper

A check raised by an outside reader on 2 December 2026. In the public edges file, a drug acts on a gene product and the
gene product is linked to a disease; when both steps cite the same paper, multiplying the two step strengths counts that
one paper twice.

To reproduce, download the public edges file and run the script in this folder on it; the script's opening lines say
how. It prints the number of such paths and the number that share a paper. The output beside it was produced from the
file served on 2 December 2026 and names that file's hash and the time it describes, so a later download can give
different counts as the file grows.
