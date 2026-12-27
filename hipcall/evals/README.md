# Testing the skills

Each folder here is one test: a question, made-up answers from Hipcall, and checks on the result. All people, companies and numbers are fictional, and nothing connects to a real account.

These tests call a model with your own Claude sign-in. They count against your plan's usage, or cost money with an API key, so they are not part of CI. Run them before each release, from the root of the repository:

```
claude plugin eval ./hipcall --judge-model sonnet --no-publish --max-cost-usd 20 --threshold 0.8
```

Add `--ablation none` to skip the comparison without the plugin, which halves the number of runs.

## Do the skills help?

The built-in comparison removes the whole plugin, including the connection to Hipcall, so it always looks good. To see what the skills add to the connection alone, run the same tests on a copy without them:

```
cp -R hipcall /tmp/hipcall-no-skills && rm -R /tmp/hipcall-no-skills/skills
claude plugin eval /tmp/hipcall-no-skills --ablation none --judge-model sonnet --no-publish --max-cost-usd 10
```

Ignore the `skill-fired` checks in that run.

## Files

- `mocks/hipcall/_tools.json`: the names, descriptions and inputs of the Hipcall tools that the skills use. Update it before each release.
- `mocks/hipcall/<tool>.md`: the answer that every test gets from a tool.
- `<test>/mocks/hipcall/<tool>.md`: an answer for one test only. In `report-no-permission`, `followup-read-only` and `feedback-no-board` some tools have no answer on purpose, which is how a missing permission looks.
