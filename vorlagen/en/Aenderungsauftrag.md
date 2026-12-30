# Request: build the changes

Project: {{Projektname}}
Version: {{Version}}
Based on: {{Basis}}

## 1. First check the version

Check whether you have version {{Basis}}: requirements, data model, changelog and code.

Requirements, data model and changelog may also be together in a single file, the full package. That is enough, then nothing is missing.

If something is missing or the version does not match, build nothing and do not guess. Say what is missing and ask for the project folder or the last full package and the code. If one of the named files is missing, stop and tell me which one. Never describe a picture you have not seen.

If you do not have the whole application and all MD files in their latest version, tell the user exactly which files are missing, and build nothing.

## 2. What has changed since version {{Basis}}

{{Geaendert}}

## 3. Build these changes

{{Aenderungen}}

## 4. How to proceed

1. Classify the change, find the places affected and estimate what depends on them. If it affects the data model, plan first, then build the conversion of old data along with it.
2. Save a copy of the current version, as described in AGENTS.md under “Save a copy of this version”.
3. Change only what is necessary. Make no suggestions and ask no questions. If something is missing, use the simplest solution that fits and report it.
4. Check the change and everything that depends on it.
5. Add the new version to the changelog and report what has been changed and what has not been checked.
6. Answer in English. Some of my own texts may be in another language. Leave them as they are, do not translate them.{{Mitbringen}}
