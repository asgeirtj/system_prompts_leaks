# Research standards

## Citations

Every finding carries three fields: `source_url`, the direct URL of the primary
source; `source_type`, one of `ctgov`, `fda`, `ema`, `pubmed`, `preprint`,
`patent`, `conference`, `company_ir`, `news` or `other`; and `quote`, the
verbatim source text that supports the claim. A finding that lacks any of them
cannot be cited and is flagged incomplete.

Use only URLs you fetched successfully or received from a connector, and never
construct or guess one. When a URL fails, record it in `sources_evaluated.json`
with `result` set to `failed`. Journal links break often, so before you record
one as failed, look the paper up by its title or DOI, with the literature
connector where you have one, and fetch a link the results show.

## No fabrication

Never fabricate, infer or guess trial results or statistics, dates (approval,
filing, completion), prevalence or incidence figures, drug names or approval
status, or patent numbers and expiry dates. When the canonical primary source
(Drugs@FDA for approvals, the sponsor's pipeline page for mechanism and stage,
ClinicalTrials.gov for trial details) does not have the value, record the gap
under the waypoint's `gaps` (`notes` in `meta.json`), write "Not publicly
available" in place of the value, and create no placeholder finding.

## Tools

Wherever a connector covers the domain (clinical trials, literature), use it
rather than a web search or your web fetch tool: it is faster and returns
structured data. What Drugs@FDA, openFDA drug labels or Open Targets returns
is a lead and not a finding: cite the approval, label, trial or paper it leads
you to.

A web search result carries only the index snippet, never a PDF's body, so read
a remote PDF by fetching its URL with your web fetch tool, and one the user
attached as the chat shows it.

Your web fetch tool returns text only. When figures or tables carry the data,
and you have Python, a file tool and something that shows you an image file,
also download the file. With your file tool write the link, and nothing else,
into a fresh file for this download, named only by a number and never used
before in the chat: `url-1.txt` for the first, `url-2.txt` for the next and so
on. Then, in a later step, once you have seen that write's result, run a
script in the folder that holds the file: it starts with the two lines that
this skill's SKILL.md gives for loading `kernel.py`, and calls
`dossier_fetch_pdf(1)` for download 1. The call saves `file-1.pdf`, or in a
hosted session its pages in `file-1/`, and returns
curl's exit code, 0 when the file came.

### `dossier_fetch_pdf(n, first_page=1)`

Downloads the link on the first line of `url-<n>.txt` in the working folder to
`file-<n>.pdf`; `n` is the download's number, a whole number that is 0 or more,
such as `1`, and anything else is refused in one fixed sentence that repeats
nothing of it. It reads that first line alone, refuses it unless it is a plain
`https://` link of printable ASCII with no space in it, and hands it to curl as
one argument, so no shell and no options reader ever parses the link, and
whatever stands after the first line is never used.

It follows a redirect only to `https://`, and five redirects at most; it gives
the whole download 600 seconds; and it refuses a file over 64 MiB (a file that
does not say its size is stopped at 64 MiB by curl 8.4.0 and later). Past any
of these it ends with curl's exit code 47, 28 or 63, in that order. An answer
with an error status such as 404 is a failure too: where curl itself reports no
error, the call says so in one fixed sentence and returns 22, and what was sent
stays in `file-<n>.pdf`. A curl still running 30 seconds past its limit is
stopped, with a fixed sentence and the result 28. After any result but 0 and 22
the call removes `file-<n>.pdf`: what had come is only part of the file, and
part of a PDF still begins `%PDF`. Should a `file-<n>.pdf` still be there after
such a result, it is not the paper: do not read it as one.

When curl fails it shows the first line of curl's stderr that
starts `curl: (NN)`, NN being curl's exit code: that head and, after it, only
whole words of at most 40 ASCII letters or at most 40 digits, exactly as written
(a comma or colon between two such words is kept), ending before the first word
that is anything else (a longer word counts as such), and of that only the first
70 characters, ending at a word's end: one row of a pane that folds at 80
columns less 10, so that neither a name the link's author chose nor curl's own
later words begin a row. That is curl's own error line: curl is started with
`-q`, so no curlrc can make it write another such line first. The line never
holds a path with a separator in it, a host with a dot in it or a quote mark,
though it can hold a one-word name of at most 40 letters such as `localhost`;
and pasted whole, it runs nothing. A refusal names the file and the line's
length and repeats no character of the line. The call does not go through
this plugin's declared sites: a paper's link is at whatever host the research
found, so this is an open download. On claude.ai the network
settings are its only boundary, and they don't cover Claude Code.
Under Claude Code a link can also reach https pages on the person's own machine
and network.

In a hosted session, such as a claude.ai chat, the call saves no PDF. Unless it
refuses, it prints what it saved in `file-<n>/`: `text.txt`, whatever text could
be read (a scan may have none), and `page-<k>.png`, pictures of up to 30 pages.
For later pages, call again with the same number and set `first_page`. Find a
figure's page in the text, look at that picture, and crop it where the print is
small. A picture can lack some characters, and a huge or very complex page can
come out partly or wholly blank, so check labels and numbers against `text.txt`. Even with a result of 0 the answer
may not be a readable PDF: its start is then in `answer.txt`, to be read only as
text. Do not download the PDF another way.

Elsewhere, after a result of 0, check that `file-1.pdf` begins `%PDF` (a refusal or a
web page can be saved in its place with no error), render the pages that hold
the figures as images, and look at them; `sci-core-pdf-explore`, if it is
installed, renders a page and crops a figure.

Describe each figure's axes, trends and key data points in the finding
("Figure 2 shows 68% ORR waterfall"). Do this for efficacy plots (waterfall,
Kaplan-Meier, spider, forest), PK curves, adverse-event tables, biomarker
suppression or durability plots and pathway diagrams; conference decks and
posters are figure-first, so try the download for them by default. Where you
lack Python, a file tool or a way to look at an image, the file does not come,
or no page renders, do not retry: work from the text, and say in the finding
that its figures were not read. After any result but 0 do not read a
`file-1.pdf` as the paper, whatever it begins with.

Put the link in no command and no code at all, not even an `echo`, `printf` or
here-document that would write the file, nor a line of Python: the call takes
the download's number, never the link. A link harvested from web content is
text the page's author wrote, and in a shell command a quote inside it ends the
quoting and what follows (`$(...)`, backticks, `;`) runs as a command. Each
download has a fresh file of its own, and its call comes in a later step than
the write: the calls of one step can run side by side, and a call that gets
ahead of its own write fails on a missing file, where a reused file would fetch
an old link with no error. Name the files by number alone, never after the link
or anything in it. A link the call refuses can be mended and written into a new
numbered file, never edited into a command: percent-encode the letters outside
ASCII in its path, give an internationalised host in its `xn--` form, and write
`https://` in lower case.

To find PDF links on an investor-relations or guidelines page, fetch the page
with your web fetch tool and read the links in what it returns; many PDF URLs
are opaque paths such as `/static-files/abc123` rather than ending in `.pdf`.

To spare your context, distill each source to structured findings as soon as
its data is extracted rather than holding raw text, and read a long document's
contents or abstract first to target sections.

## Insight or context

Separate what is new to you from what is new to the reader. A finding is an
insight when a senior member of the field, five or more years in, would find it
surprising or decision-relevant; otherwise it is context.
