---
title: Where a Generated Post's Meta Description Comes From, and When to Rewrite It
date: 2026-12-03
excerpt: The meta description on a generated post is written from the title and keywords alone, before any pass edits the body, so reread it against the finished draft.
slug: meta-description-on-generated-posts
tags: [seo, meta-descriptions, ai-writing, editing]
draft: true
---

## The line under the title

Every post you generate on /generate comes back with a short paragraph under the headline. That paragraph is the meta description. It goes out with every export, and once the post is live it is the obvious thing to paste into the page's `<meta name="description">` tag, the one search engines read.

It is also the part of the post that knows the least about the post.

This piece walks through how that line gets written, the ways it can drift from the article underneath it, and what Google actually does with it once it is published. The short version is that it deserves a minute of your attention after the body is finished, and that minute is easier to spend once you know what to look for.

## How it gets written

The description is the last thing generated, after the outline and every section. You might expect it to be a summary of what was just written. It is not. The call that writes it receives the post title and the keyword list, and nothing else from the draft. The function can accept a content summary, and when one is given it adds the first 500 characters of the body to the prompt. The blog generator does not pass one.

So the model writes a description for an article it has only seen the title of. When the title and keywords describe the article well, that is enough. When the body went somewhere the title did not promise, the description is still promising the title.

Two smaller details come from the same call. The tone you pick on /generate is not passed through, so the description is always asked for in the default *informative* tone, even when the body is *conversational* or *technical*. And a trained brand voice profile is not passed either. The sections are written toward your voice; the line that introduces them is not.

## What the prompt asks for

The instructions themselves are sensible. The model is told to put the strongest point in the opening stretch of the sentence, to work a primary keyword into the first half, to give the reader a reason to click, to write in the active voice and address the reader as "you", and to skip filler openers such as "Learn everything you need to know about". It is told to keep quotation marks and HTML entities out.

It is also told the description must be exactly 150 to 160 characters. That number is where the next problem starts.

## The cut at 160

Only the top of that range is enforced. After the model replies, the code measures the text, and if it runs past 160 characters it keeps the first 157 and adds three dots. It does not look for a word boundary. Nothing checks the bottom of the range, so a 120-character reply passes through untouched.

Here is what that looks like. Fed a 166-character reply about editorial calendars, the function returned this, exactly 160 characters long:

> Your editorial calendar keeps slipping because nobody owns the second draft. This plan assigns owners, sets review windows, and gives every post a real deadl...

"Deadl..." is not something a reader would ever type. It reads as a mistake, because it is one. If the description under your title ends in three dots, check the last word before you publish.

## Nothing after it touches it

The order of operations matters here. After the draft is generated, the optional passes run on the body: proofreading, then humanizing, then the Pro SEO optimization loop, then the fact-check. /blog/proofread-and-humanize-passes-explained covers what the first two do.

None of them rewrite the description. The proofread and humanize passes copy it across unchanged and work only on the section text. The SEO loop reads the description as part of the text it scores, but when it rewrites the post it replaces the sections and leaves the description as it was. The fact-check reads the body only.

That means the description is the one piece of the post that no pass ever proofread or checked against the claims in the final draft. It was also never brought into the same register as the rest. If the SEO loop added a section on a subtopic the title did not mention, or the humanize pass loosened a formal piece, the line at the top still reflects the plan rather than the result.

## What Google does with it

Before spending much time on the rewrite, it helps to know how little control the tag gives you.

Google's own documentation on [snippets in search results](https://developers.google.com/search/docs/appearance/snippet) says snippets "are primarily created from the page content itself", and that Google "sometimes uses the meta description HTML element if it might give users a more accurate description" than the page text would. The same page says snippets are chosen to match "a user's specific search", so one page can show different snippets for different queries.

How often does Google set the tag aside? Ahrefs [compared hardcoded meta descriptions with Google's desktop snippets for 20,000 keywords](https://ahrefs.com/blog/meta-description-study/) and found them rewritten 62.78% of the time. That study is from 2020, and the rate today may differ. In the same data, descriptions that ran too long were rewritten 61.46% of the time and the rest 63.69%, so length barely moved the odds.

On length, Google is direct: "There's no limit on how long a meta description can be, but the snippet is truncated in Google Search results as needed." The 150 to 160 character target in the prompt is a common rule of thumb, not a published Google limit. It is a reasonable size for a sentence or two, and nothing in Google's guidance asks you to cut a word in half to hit it.

On ranking, Google's position has been stable for a long time. A 2009 post on the Google Search Central blog by Matt Cutts, about the [keywords meta tag](https://developers.google.com/search/blog/2009/09/google-does-not-use-keywords-meta-tag), said in passing: "we still don't use the description meta tag in our ranking." The description shapes what a searcher reads before clicking, and where the page appears is decided elsewhere. Keyword placement in the description helps a searcher see that the page matches what they typed, and that is the whole of its job.

## What a good one does

Google's guidance asks for two things the generator cannot fully supply on its own. The first is accuracy: descriptions should "accurately describe the specific page", and lists of keywords "don't give users a clear idea of the page's content". The second is specificity. The documentation calls the tag "a great place to include information about the page", the concrete details a reader would want to know before clicking.

Both depend on the finished body, which is exactly what the generator never sees. A model working from the title can write something clean and plausible. It cannot tell the reader that the post includes a worked example with real numbers, or that it covers the one setting people get wrong, unless the title already said so.

Google also warns that "identical or similar descriptions on every page of a site aren't helpful". If you generate a run of posts on related topics, read their descriptions side by side. Posts with similar titles and overlapping keywords tend to get descriptions built the same way, and in a list of search results they will look like the same page twice.

## A rewrite that takes two minutes

Read the finished post first, then the description, and ask whether a stranger who read only the description would be surprised by the article. If the answer is yes, rewrite it.

A workable order:

- Check the end. If it finishes in three dots, the cut at 160 has probably landed mid-word.
- Check the promise against the body. Every claim in the description, whether a number, an outcome or a named method, should appear in the article. The fact-check never read this line, so you are the only check it gets.
- Pull one specific detail up from the body: the example, the figure, the step most readers will come for.
- Match the register of the finished post, especially if you generated it with a formal tone or a brand voice.
- Keep it to a sentence or two. A bit over 160 characters is fine, since Google truncates as needed rather than rejecting it, but the first clause should still make sense on its own in case that is all that shows.

Where you make the edit depends on where the post goes next. The result on /generate is read-only, so the rewrite happens after export, in your editor or CMS. /blog/export-ai-draft-to-wordpress-medium-markdown covers where the description lands in each export format and the duplicate copy some formats put at the top of the body. If the post is meant to rank, /blog/how-seo-score-works explains what the score weighs; the description is a small part of the text it reads.

The description is the shortest thing in the post and the only part written without reading it. Often that does no harm. It is worth knowing which of your posts are the exceptions before a searcher finds out for you.
