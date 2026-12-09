---
layout: docs
title: Using Arizona Bootstrap with AI
description: Learn about Arizona Bootstrap's machine-readable docs and agent guidance for working with LLMs and AI coding tools.
group: getting-started
toc: true
---

Arizona Bootstrap publishes its documentation in formats that large language models (LLMs) and AI coding tools can read. Use them to give an assistant accurate, current information about Arizona Bootstrap's components, classes and brand colors, instead of plain Bootstrap.

## LLM-ready docs

The docs follow the [llms.txt](https://llmstxt.org/) convention. The build generates both files from the docs sidebar and each page's description, so they stay in step with the site.

{{< bs-table >}}
| File | Description |
| --- | --- |
| [`llms.txt`]({{< site-url "llms.txt" >}}) | An index of every documentation page, grouped like the sidebar, with a link and a one-line description for each. |
| [`llms-full.txt`]({{< site-url "llms-full.txt" >}}) | The Markdown source of every documentation page in one file, for tools that take a whole file. |
{{< /bs-table >}}

To use them, give your assistant the URL of `llms.txt` and ask it to read the pages it needs. For example: "Read the Arizona Bootstrap `llms.txt` and use Arizona Bootstrap components to build a page header." Tools with a small context window work best with `llms.txt`. Tools that accept large files can take `llms-full.txt`.

{{< callout info >}}
`llms-full.txt` holds the docs source, which uses Hugo shortcodes. Live examples appear inside `example` shortcode blocks, and internal links appear as `docsref` shortcodes with the page's path. The HTML for each example is inside its block.
{{< /callout >}}

## Agent guidance for contributors

The Arizona Bootstrap repository has an [`AGENTS.md`]({{< param "repo" >}}/blob/main/AGENTS.md) file at its root. AI coding agents such as Claude Code, Codex, Cursor and GitHub Copilot read it when they work in the repository. It lists the build commands, where the Sass, JavaScript and docs live, the code conventions, files not to edit, and how changes can affect Arizona Quickstart and the Arizona Digital Design System. A `CLAUDE.md` file points Claude Code to the same guidance.

## Review AI output

Always check an assistant's changes against the matching documentation page. Pay special attention to accessibility: check keyboard use, labels and color contrast. Prefer existing Arizona Bootstrap components and brand colors over custom CSS that an assistant writes.
