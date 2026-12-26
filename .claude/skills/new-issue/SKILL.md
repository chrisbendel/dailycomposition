---
name: new-issue
description: Write a GitHub issue for this repository in the house format. Use when Chris asks to track, file, log or save an idea, bug, task or open question, or to create an issue.
---

# New issue

Someone should get the point in ten seconds, without opening the details.

1. Look for an existing issue on the same thing, open or closed. If there is one, say so instead of making another.
2. Follow `.github/ISSUE_TEMPLATE/idea.md` exactly:
   - **Title:** a plain verb phrase under 60 characters, like "Approve photos on a review page". No prefixes.
   - **Top:** 1-3 sentences on what and why. No file names, code or jargon.
   - **Done when:** one sentence Chris could check in the browser.
   - **Details:** everything an agent needs. Short bullets. Delete the section if it's empty.
3. One idea per issue. If it needs "and also", make two.
4. If it's an open question, start the title with "Decide", and put a recommendation at the top.
5. Label it `enhancement`, `bug`, or `question` (for "Decide" issues). Don't invent labels.
6. The repository is public: no personal details, keys or private links.

Create it with (the body goes in a file, so quotes and line breaks survive):

```bash
gh api repos/{owner}/{repo}/issues -f title="..." -F body=@body.md -f "labels[]=enhancement"
```

Then reply with the link and nothing else.
