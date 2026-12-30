## Tidying up
Once per stage or request, **at the end, when everything is checked and this version is saved**:
1. Look for files that are no longer needed: outdated versions, old check pictures, intermediate versions, duplicate files. “No longer needed” means proven: neither code nor tests nor any other file refers to it. If you are not sure, it stays where it is.
2. Move them to the folder `{{Bereinigung}}`, with the same subfolders as before. **Delete nothing.**
3. Then build again and run all tests. If something fails, the file comes back.
4. Enter every file in `{{Bereinigung}}/LIST.md`: date, old location, reason, size.
5. Each time, also check what is already in `{{Bereinigung}}`. If something is needed again after all, it goes back to its old place and off the list.
6. At the end, tell the user in one sentence how many files are there and how large they are together, and that they can delete the contents if they agree.

Never sort out: the user's files, project files, backups, test files of earlier versions, `AGENTS.md`, requirements, plan, decisions, changelog and anything you did not create yourself and cannot place with certainty.

If you only work in the chat, you move nothing. Instead, name the files the user no longer has to keep, and the reason.
