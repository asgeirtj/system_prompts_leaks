# A loader

`dash.loader(id, {description, fn})` turns an answer that isn't rows into rows. Only rows can be marked by cell, previewed or downloaded. In `runs`, an `ok` with `rows: 0` and `value: true` loaded something else. On every load the page makes the dataset's call, then runs `fn({answer, items, call, args, read})`. `answer` is the tool's answer, parsed if it is JSON, out of a wrapper whose only key is `result`. For an attached file it is the text, or a JSON file's value. Some tools answer in several pieces, such as one per email and one about paging. `items` lists them all, each parsed. On a reader's own connector `answer` is only the first, and so is what a dataset with no loader shows. From a share it is the list. Where nothing read `items`, `runs` says `onlyFirstOf` with their number, and `check` says `items_unread`. Some connectors, Atlassian among them, send each answer twice, as text and as a structured copy, and the two can be laid out differently. Then `answer` is the structured copy, shared or not. A chat shows you the text, which is `items[0]`. So a loader on such a connector looks for its rows in both, and throws if neither has them. `args` are the call's args, with filters filled in. Return row objects, `{columns, rows, truncated}` or `{data, columns, truncated, meta}`, where `truncated: true` means the rows are incomplete. `{data}` alone is a record.

Base it on your own call's answer. An answer can also come back failed inside a success, still running, or truncated. An `error` key, as text or `{message}`, fails the load by itself. To fail the source, throw an `Error` with the connector's words, since an empty result would read as a true zero. Type cells by the connector's column types: an amount is a number, while "02139" and an id above 2^53, which would lose digits, stay text. Readers see the loader's code, and it reruns when that changes, so it uses nothing from outside itself.

`meta` is what the answer says about its rows: return whatever it has that a reader would check a number against, such as the query that really ran, the filters a measure applies or the run's address, as `[{label, value, type?: "code", lang?}]`, label and value both text, or the entry is dropped. Readers check numbers against it, so it contains only what the answer carried. Where a tool keeps its own mark on a metric or report, such as verified or certified, and the answer carries that mark, the entry `{type: "certified", by?, at?, url?}` (who, an ISO date and its https address in the tool, where the answer says) gives the query a check that reads "Certified in" and the connector's name, for as long as the loader returns it. A field the query itself can fill, such as a SQL column, isn't the tool's mark. Readers see a JSON file's `meta` with a loader too, unless the loader returns its own.

`call(tool, args)` makes another call on the same connector, for a next page or a running query. It gives what `answer` would be, or with `call(tool, args, {items: true})` what `items` would. A loader that pages does so on every load, for every reader, so it asks for what the page shows and no more, and returns `truncated: true` where it stops short. On a shared connector it runs as the sharer only where it matches a dataset (`artifact-type/reference/dependent-calls.md`). Otherwise the whole load goes to each viewer's own connector, and no screen says so. Tell the person that this query runs as each viewer. Mark a call that only waits on a running query `call(tool, args, {poll: true})`.

## Parsers

`read` has the parsers below. Each returns a promise of `{data, columns, truncated, meta}`: return it, or `await` it before you read or change what it gives. A failure the answer reports is thrown in the connector's own words. Where the answer reports rows and the parser read none, `truncated` is true over empty `data`. The rows may be under a key it missed or behind a further call, so read them yourself. If the loader still returns none, the source fails.

### BigQuery

`read.bigquery(answer)` is for BigQuery JSON. It also waits for a running query, calling `get_query_results {projectId, jobId, location, timeoutMs: 20000}` (`location` where the answer gave one).

### Governed

`read.governed(answer)` is for a `<query_result>` XML.

### Snowflake

`read.snowflake(answer)` is for a `result_set`. Cells come typed. But dates and whole numbers of 2^53 or more stay text, and a long decimal rounds. A NULL in a text column is `""`.

### Databricks

`read.databricks(answer)` is for a statement. It also waits for a running query, calling `poll_sql_result {statement_id}`. Cells come typed. But dates and whole numbers of 2^53 or more stay text, and a long decimal rounds.

### Claude Sheet

`read.sheet(answer)` is for a Claude Sheet's `readCells`. People go on editing a Sheet, and the source's `range` doesn't move with their edits. So read a Sheet's table with `read.sheet(answer, {columns: ["Deal", "Amount"]})`, naming every header the page uses. It finds the header row anywhere in the range and gives those columns alone. When one is gone it fails the load rather than showing zeros. It leaves out a row with a plain `SUM`, `AVERAGE`, `COUNT`, `MIN` or `MAX` of a range in that cell's own column, so a Total row isn't counted twice. `totals: true` keeps such rows, for a page that shows them. An inserted column would push another out of a tight `range`, and blank rows and columns at its end cost nothing, so use `A1:Z5000` unless another table is in the way or the table takes several reads. If the answer is refused as too large, narrow `range` to the columns the page uses, or split the rows over several reads.

Without `columns`, the range's first filled row names the columns. Neither form is for a second page, which has no header row. A formula's error comes as text such as `#DIV/0!`.

## Supabase

Supabase's `execute_sql` answers in text, so `answer` is a string, already out of `result`. Its rows are the JSON between a line `<untrusted-data-…>` and a line `</untrusted-data-…>`. The sentences around them name the same tag, and its id changes on every call, so match whole lines: `JSON.parse(answer.match(/^<untrusted-data-[^>]+>\n([\s\S]*)\n<\/untrusted-data-/m)[1])`.
