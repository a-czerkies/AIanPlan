![AIanPlan](bilder/AIanPlan_Logo.png)

[Deutsch](README.md) · **English**

## ⬇ [Download AIanPlan](../../releases/latest/download/AIanPlan.html)

A single file, free of charge and without installation. After downloading, just double-click it.

AIanPlan helps you prepare projects, plan them step by step and keep track of what was decided. On your own, with others or together with your own AI. Everything is in a single HTML file that runs on your computer. No installation, no account, no internet needed.

![A project in AIanPlan](bilder/03_Project.png)

## Why AIanPlan exists

Today an AI can build entire applications. But whether the result is any use to you is often decided beforehand: What exactly should be built? What belongs to it and what does not? And how will you know it is finished? If you just start typing, you end up fixing things for a long time.

It was the same for me. In an earlier project with AI I made mistakes in the way I went about it, and they cost a lot of time. That is how AIanPlan came about. It is meant to make working with AI easier, so that people who have hardly used it so far can benefit from it too.

## Who it is for

- **You have little experience with AI** and still want a decent result. If you like, the app shows you step by step what to copy into the AI and where the answer goes.
- **You have an idea for an application of your own** but cannot program.
- **You already work with AI** and want to bring more order to it, or move from an AI chat to an agent that works directly in a folder on your computer.
- **You want to keep a project under control**, with AI or entirely without it.

## What you get out of it

- **Clear steps:** You know what comes next, from the first idea to the last test.
- **Better preparation:** The AI receives well-ordered requirements, confirmed designs and a plan. At best, it understands sooner what you mean. It still makes mistakes, which is why you test the result yourself.
- **Nothing gets lost:** Decisions, changes and tests stay in your project, even when you start a new chat or switch to another AI.
- **You decide:** No suggestion from an AI is accepted unless you agree.

## Download and start

1. Download [AIanPlan.html](../../releases/latest/download/AIanPlan.html). All files are listed with the [latest version](../../releases/latest).
2. Put the file in a folder of its own, for example “AIanPlan” in your documents.
3. Double-click the file. It works best with Edge or Chrome on a PC.
4. Press “New project”. If you like, the app guides you step by step.

The app starts in German. Choose “EN” at the bottom to switch to English.

You only need `AIanPlan.ico` if you want a Windows shortcut with its own picture.

## Two kinds of projects

- **Project management:** for everything that is not going to be a program, such as a party, a move or a rollout at work. With stages, dates, tasks, decisions and a report for others.
- **Build an application:** You describe what you need in your own words. AIanPlan turns it into well-ordered documents that your AI uses to build the application. Then you test it point by point.

## What is inside

- Requirements, designs, plan, tasks, dates, ideas, changes and tests in one place
- A start page “Today” that shows what comes next
- Main projects and sub-projects that exchange tasks and progress through files
- Password protection with encryption
- German and English, light and dark, larger text and high contrast
- Manual and help inside the app

## AI: only if you want it

AIanPlan contains no AI and connects to none. The app writes ready-made texts that you copy into an AI of your choice. You paste the answer back and decide on every suggestion yourself. “Without AI” switches all of this off.

Whatever you give to an AI leaves your computer. Remove real data, passwords and confidential content first.

## Your data

- Every project is a separate file in your folder, ending in `.plan.zip`. The browser only holds a backup.
- The app sends nothing and loads nothing. It only opens the internet when you click a link that someone entered in the project.
- A forgotten password cannot be recovered.
- Keep a regular copy of your project files in a second place.

## Guides

- [Quick start](QUICKSTART.md), one page
- [Manual](MANUAL.md)
- [Installing a new version](UPDATE.md#english)
- [What has changed](CHANGELOG.md#english)

## What comes next

There will probably be regular updates. Whether and how often depends on your feedback: use [Issues](../../issues) to tell me what does not work, what you are missing or what works well. I cannot promise updates or replies, because AIanPlan is a private project.

New versions appear here on this page. The app does not look for them by itself. This is how you switch: [Installing a new version](UPDATE.md) (in German).

## Good to know

- AIanPlan is tested with Edge and Chrome on Windows. Safari, Firefox and real phones and tablets are not tested.
- Developed with Claude Code, reviewed with Antigravity, approved by Alan Czerkies.

## Build it yourself

All you need is Node.js version 20 or later:

```
node werkzeuge/bauen.mjs
```

The result is `1_AIanPlan_HTML/AIanPlan.html`. The source code is in `quellcode/`, the templates for the AI are in `vorlagen/`. Code comments and the [data model](DATENMODELL.md) are in German. There are no third-party libraries.

## License

[MIT](LICENSE), Copyright (c) 2026 Alan Czerkies. You may use, change and share AIanPlan free of charge as long as the license text stays with it.

You use AIanPlan at your own risk. There is no warranty, and liability is excluded as far as the law allows. See [Notices and liability](MANUAL.md#k-hinweise).
