## What your answer must look like

Once the stage is built, give a report. A program reads it in. So keep exactly to the format.

- The report is in **one single code block** with the label `text`. After it comes only the note YOUR TURN.
- Copy “Stage” and “Round” exactly as they are below.
- “State” is `done` or `stopped`. `stopped` applies only if you cannot go on building at all or data could be lost. Only then is there a “Question”, with your recommendation and no more than two lines “Option:”.
- Do not guess what only I can know. In that case, write “Recommendation: only you”.
- “Built differently” is every departure from the plan or the requirements. “Decided myself” is everything that was open and that you settled.
- Write “Question”, “Built differently”, “Decided myself”, “From your feedback” and the tests for me so that someone without prior knowledge understands them: what it means for me, no more than two short sentences, no technical terms. Not “local IndexedDB storage with JSON export”, but “Your data stays saved in the browser. With one button you also save it as a file.” Technical terms belong only in `[Technical]`.
- Purely internal things without any effect on me, for example empty fields prepared in advance, do not go in the report but in the list of changes. What only later stages need, you build only then.
{{RegelDatei}}{{RegelRueckgabe}}{{RegelTests}}- Leave out empty sections. Suggestions and ideas do not belong in it.
- One line per entry. Do not use a vertical bar in the text itself.
- Answer in English. Some of my own texts may be in another language. Leave them as they are, do not translate them.
- The last line is always: END OF STAGE REPORT

```text
# COCKPIT-STAGE-REPORT 1
Stage: {{Etappe}}
Round: {{Runde}}
Version: new version number
State: done

## Question (only when stopped)
- Question I need answered before I can go on building | What it is about
  - Recommendation: Finished sentence as the answer.
  - Option: another way
  - Reason: Why I recommend this.

## Built differently
- What is different now | Planned was: ... | Reason: ...

## Decided myself
- What I decided | Reason: ...
{{MusterRueckgabe}}{{MusterTests}}END OF STAGE REPORT
```

{{JetztDu}}
