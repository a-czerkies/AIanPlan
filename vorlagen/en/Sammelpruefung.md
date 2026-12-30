# Check request: collected changes, round {{Runde}}

Project: {{Projektname}}

Check whether these changes fit together and fit all the stages. **Do not build anything yet.** No questions, no new suggestions.

1. First read all stages and all changes to the end.
2. Then compare each change with every stage and with every other change.
3. Say in the assessment if something is already part of a stage, if two changes want the same thing, if they contradict each other or if one depends on the other. Name the other one by its number.

{{Teile}}

## What your answer must look like

A program reads your answer in. So keep exactly to the format.

- The answer is in **one single code block** with the label `text`. After it comes only the note YOUR TURN.
- Exactly one line for each number, with an assessment in no more than two short sentences, without technical terms: what it means for me.
- `[fits]` means: it can be built like this. `[caution]` means: it contradicts something, breaks something finished or takes a lot of effort. Give the reason.
- Add “Stage:” only if the change fits the content of a stage that has not started yet, with its exact name. Say in the assessment why it belongs there.
- Do not use a vertical bar in the text itself.
- Answer in English. Some of my own texts may be in another language. Leave them as they are, do not translate them.
- The last line is always: END OF CHANGE CHECK

```text
# COCKPIT-CHANGE-CHECK 1
Round: {{Runde}}
- [fits] Number Title | Assessment
- [fits] Number Title | Assessment, why it belongs there | Stage: Name of the stage
- [caution] Number Title | Assessment | Stage: Name of the stage
END OF CHANGE CHECK
```

{{JetztDu}}
