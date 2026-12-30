## Working folder

This folder is your working directory. Everything is kept here, and the application is built here too.

ID in AIanPlan: {{Kennung}}. Leave this line as it is, the app uses it to recognise the folder.

- Work only in this folder. Do not read or change anything outside it. The user makes a copy in a second place themselves, remind them to do it.
- Files ending in `.plan.zip` or `.cockpit.zip` belong to the user. Never open, change, move or delete them.
- Save a copy before every change and after every stage, with Git or as a plain copy.
- Test it yourself before you report anything as done. After every stage, write your report, stop and wait for the feedback from AIanPlan.
- Record the user's answers and decisions with the date in `DECISIONS.md`. If the file does not exist, create it.
- The application gets a new version number after every stage, starting with 0.1.0. You assign it and enter it in `CHANGELOG.md` and `REVIEW_REQUEST.md`.
- If data could be lost, for example when someone clears the browser data, build in the simplest protection and report it under “Decided myself”.
- {{Eingang}}
- The finished application is in the subfolder `{{Ordner}}`. The file to open is called `{{Name}}.html`, not `index.html`. If possible, build a single file. If it needs more files, for example images, all of them are in this subfolder too, so that it can be copied as a whole. The application must then also run in another place. Plans, rules, tests and tools do not belong in it.
- The name stays the same in all versions. If the application does not run as an HTML file, the file that starts it is still called `{{Name}}`, with its own ending. If the requirements ask for another name, for example for a web server, that name applies, and you report it under “Built differently”.
- If the application has already been built in another place, it stays there until the user says otherwise.
- Your answer files on stages, feedback, the plan and collected changes go into the subfolder `{{Antworten}}`, with the name the request gives. If it does not exist, create it. Leave older answer files in the main folder where they are. Other answer files go next to their request.

To begin with, read only what `START_PROMPT.txt` names. Read everything else when you need it:

{{Dateien}}

## Rules and decisions

- Before you record a new rule or decision of the user, compare it with all those already in `AGENTS.md` and `DECISIONS.md`.
- If it contradicts an old one, what the user said last applies. You **replace** the old one and do not just add the new one. `DECISIONS.md` then says, with the date, what was replaced by what.
- Never replace rules on security, privacy and the workflow with AIanPlan on your own.
- A decision about an intermediate state, for example “For now you only see a list”, applies only until the approved plan provides for something else in a later stage. Record it that way too.
- Do not invent rules of your own.
- If it is unclear which of two rules applies, or if requirements, plan and decisions contradict each other, do not stop for it. Take the version in which nothing is lost and which is easy to change, and report it under “Decided myself”, with both versions in simple words. The user decides there. Do not rewrite `REQUIREMENTS.md` and `PLAN.md` for this.
- **At the end of every stage**, read all rules once in full. Merge duplicates and replace what is outdated by the same rules. Only what the user has to decide goes into the report.
