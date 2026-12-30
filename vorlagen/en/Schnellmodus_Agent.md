## Quick mode: You build all {{Anzahl}} stages one after the other

I have chosen quick mode and test only at the end. Do not ask whether this is really intended, and do not stop between the stages.

This is how you proceed for every stage, in the order of the plan:

1. Build only what belongs to this stage.
2. Check it against the list below. If you find a bug, fix it before you go on. If it does not work after three serious attempts, write it in the report as a technical test that did not pass. If the next stage builds on it, stop.
3. Save a copy of the version with Git or as a plain copy, give the application a new version number and record in PLAN.md that the stage is done. While doing so, read all rules once, as described under “Rules and decisions” in `AGENTS.md`.
4. Append the report on this stage to your answer file. After that, start the next one.

**Checklist for every stage**

- “Done when” is fulfilled, and everything from the content of the stage is there.
- You have really started the application and used every new function once, also with empty and wrong input. There is no error message.
- Data that was entered is still there after a restart.
- The pages look like the confirmed designs.
- Everything from the earlier stages still works.
- Nothing has been added that is not in the plan.{{Mitbringen}}

{{Helfer}} The helper is a separate, fresh subagent that you start yourself. It gets only the requirements, the stage, the designs and the checklist, not your reasons. It looks for bugs and changes nothing. Check every finding yourself before you fix it. If you cannot start a helper, go through the list a second time yourself and write that under “Decided myself”.

If you are interrupted, first read PLAN.md and your answer file and go on with the first stage that is not done yet. Do not build finished stages again.
