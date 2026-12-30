![AIanPlan](bilder/AIanPlan_Logo.png)

[Deutsch](README.md) · **English**

AIanPlan helps you prepare projects, plan them step by step and keep track of what was decided. On your own, with others or together with your own AI. Everything is in a single HTML file that runs on your computer. No installation, no account, no internet needed.

![A project in AIanPlan](bilder/03_Project.png)

## Download and start

1. Open the [latest version](../../releases/latest) and download `AIanPlan.html`.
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

## Good to know

- AIanPlan is tested with Edge and Chrome on Windows. Safari, Firefox and real phones and tablets are not tested.
- Developed with Claude Code, reviewed with Antigravity, approved by Alan Czerkies.
- This is a private project. You can report bugs under “Issues”, but I cannot promise a reply.

## Build it yourself

All you need is Node.js version 20 or later:

```
node werkzeuge/bauen.mjs
```

The result is `ergebnis/AIanPlan.html`. The source code is in `quellcode/`, the templates for the AI are in `vorlagen/`. Code comments and the [data model](DATENMODELL.md) are in German. There are no third-party libraries.

## License

[MIT](LICENSE), Copyright (c) 2026 Alan Czerkies. You may use, change and share AIanPlan free of charge as long as the license text stays with it.

You use AIanPlan at your own risk. There is no warranty, and liability is excluded as far as the law allows. See [Notices and liability](MANUAL.md#k-hinweise).
