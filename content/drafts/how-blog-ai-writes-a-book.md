---
title: How Blog AI writes a book, and what each part can see while it is written
date: 2026-12-10
excerpt: A Blog AI book is planned in one call and written in dozens more, and most of those calls never see the book's title or the chapters around them.
slug: how-blog-ai-writes-a-book
tags: [books, long-form, ai-writing, api]
---

## One document, many requests

Ask Blog AI for a book and you get back a title, an introduction, a run of chapters and a conclusion, all in one JSON response. It reads like one piece of work. It was written as dozens of separate requests to the model, and most of those requests knew very little about each other.

Splitting is reasonable. Small requests are easier to retry and test, and each one gets a narrow job. The cost shows up later, when you edit the result without knowing where the seams are. This post follows a book through the code, call by call, so you know which pages to read hardest.

Books come from the API, through `POST /generate-book` ([the route](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/app/routes/book.py)). The web app has a book form component, but no page uses it yet, so for now you call the endpoint yourself. You send a title, a chapter count and a section count, plus optional keywords, a tone and a trained brand voice profile. The defaults are five chapters of three sections each. The request model accepts up to 50 chapters and 20 sections per chapter ([`requests.py`](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/app/models/requests.py), [`validation.py`](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/app/models/validation.py)), which is more than the 20 and 10 that [the API docs](https://github.com/gr8monk3ys/blog-ai/blob/main/docs/API.md) list.

## The table of contents is a website plan

The first call writes the plan, and it borrows a function that was built for planning a website's content. To check what it sends, I ran the real book pipeline with the model swapped for a stub that records every prompt. For a book titled "The weekend sourdough book", the planning request opened with this line:

```
Generate 5 topic clusters for a The weekend sourdough book blog or website.
```

Each cluster comes back as a main topic, a list of subtopics and a line of keywords. The prompt describes the main topic as "pillar content" and asks for it to be broad. The main topic becomes a chapter title, each subtopic becomes a section, and the cluster's keywords become that chapter's keywords ([`topic_clusters.py`](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/src/planning/topic_clusters.py), [`generation.py`](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/src/book/generation.py)).

The chapter count you send is a request, not a promise. The reply is parsed line by line and nothing compares the number of clusters with the number you asked for. A cluster with no `Keywords:` line is skipped without a warning. In the stub run I asked for five chapters, had the planner return four clusters with one of them missing its keywords line, and got a book with three chapters between the introduction and the conclusion.

Your own keywords stop at the frame. They go to the book's introduction and conclusion. Every chapter writes toward the keywords the planner chose for it instead.

## A section sees its own title

Inside a chapter the order is fixed: a chapter introduction, then the sections, then a chapter conclusion ([`chapters.py`](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/src/book/chapters.py)). The introduction is given the chapter title and the list of section titles. The sections are then written in parallel.

A section request carries four things: the section's title, the chapter's keywords, the tone and the brand voice ([`sections.py`](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/src/book/sections.py)). It is not told the book's title or the chapter it belongs to, and it never sees the sections beside it. In the stub run, the request for a section called "Getting started", in a chapter called "Baking", began like this:

```
Write the content for a book section.

Section title: Getting started
Target keywords: oven, steam
```

Nothing below that mentions sourdough or baking either. The same prompt asks the model to "Close with a thought that bridges to the next section", a section it has never been shown.

So a vague section title gets a vague section, written for whatever book the model imagines. Specific titles hold up better, and those come from the planner. Two sections in one chapter can also open with the same scene or define the same term, since neither knew the other was being written at the same moment.

The chapter conclusion comes last and gets the chapter title and the section titles again. It does not get the sections' text, so it sums up what the chapter was planned to say.

## The introduction is written from titles

Once every chapter exists, two more calls write the book's introduction and conclusion. They receive the book title, your keywords, the tone, the brand voice and the list of chapter titles. In the stub run, none of the text the stub had returned for the chapters appeared in the introduction's request.

The introduction prompt asks for a roadmap that describes "the narrative arc" and how "the chapters build on each other". The model writes that arc from a list of chapter names. That makes the introduction the page most likely to promise something the chapters never do, and the conclusion a close second.

All of this adds up. With a planner that returned exactly what was asked, the default book of five chapters and three sections took 38 model calls in the stub run. The endpoint returns only when the last one is done.

## Proofread, humanize and the chapter numbers

The `proofread` and `humanize` options are off unless you send them, although the API docs list both as on by default. When they are on, each section goes through each pass on its own, which added 54 calls to the default book. A pass that reads one section at a time cannot notice that two sections repeat each other. /blog/proofread-and-humanize-passes-explained covers what each pass is told to change.

Turning them on also changes the shape of the response, in two ways that are easy to miss ([`processing.py`](https://github.com/gr8monk3ys/blog-ai/blob/main/apps/api/src/book/processing.py)).

Without the passes, the chapter numbers in the response are 0 for the introduction, 1 for every body chapter, and 99 for the conclusion. That is what the stub run returned: `[0, 1, 1, 1, 99]`. With either pass on, the book is rebuilt and the chapters are renumbered by position, `[0, 1, 2, 3, 4]`. If you build a table of contents, number the chapters from their position in the array and ignore the field.

The rebuild also starts from a fresh book that carries only the title and the chapters. In the stub run, the tags went from `['sourdough', 'home baking']` to an empty list once the passes ran. If your import code reads `tags`, set them yourself.

## Reading a generated book

The seams tell you where to look:

- Count the chapters before you read any of them. If the plan came back short, the introduction may still describe the book you asked for.
- Read the body chapters first and the introduction last, then cut every promise in it that the chapters don't keep.
- Read the sections of one chapter side by side, looking for repeated openings, repeated definitions and the same example used twice.
- Check each chapter conclusion against its sections, since it was written from their titles.
- Apply your own keywords where they matter. The chapters were never given them.

If you use a brand voice profile, it reaches every call that writes prose (the planner is the one call without it), so the register holds even where the content drifts. /blog/keep-ai-content-on-brand covers training one.

A generated book arrives as one document, and it is tempting to read it as one line of thought running from the first page to the last. It is closer to a stack of commissioned pieces, each written from a title on a slip of paper. Editing is where they meet for the first time.
