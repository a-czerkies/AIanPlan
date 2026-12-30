## What your answer must look like

{{Umfang}} you give its own report in the format below, one after the other, in the order of the plan. A program reads them in. So keep exactly to the format.

- {{RegelOrt}}
- Write “Stage” and “Round” exactly as in this list:
{{Liste}}
- Every report ends with its line END OF STAGE REPORT. After the last one there is also: END OF ALL REPORTS
{{RegelTests}}- “State” is `done` or `stopped`. `stopped` applies only if you cannot go on building at all or data could be lost. Then the question is in the report of that stage, with your recommendation and no more than two lines “Option:”. Stages you have not started yet get no report, and END OF ALL REPORTS is still at the end.
- Do not guess what only I can know. In that case, write “Recommendation: only you”.
- “Built differently” is every departure from the plan or the requirements. “Decided myself” is everything that was open and that you settled.
- Write “Question”, “Built differently”, “Decided myself”, “From your feedback” and the tests for me so that someone without prior knowledge understands them: what it means for me, no more than two short sentences, no technical terms. Not “local IndexedDB storage with JSON export”, but “Your data stays saved in the browser. With one button you also save it as a file.” Technical terms belong only in `[Technical]`.
- Purely internal things without any effect on me, for example empty fields prepared in advance, do not go in the report but in the list of changes. What only later stages need, you build only then.
{{RegelDatei}}{{RegelRueckgabe}}- Leave out empty sections. Suggestions and ideas do not belong in it.
- One line per entry. Do not use a vertical bar in the text itself.
- Answer in English. Some of my own texts may be in another language. Leave them as they are, do not translate them.

```text
# COCKPIT-STAGE-REPORT 1
Stage: name from the list
Round: number from the list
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

... in the same way the report on every further stage ...

END OF ALL REPORTS
```

{{JetztDu}}
