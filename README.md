# Hipcall plugins for AI assistants

Plugins that connect AI assistants such as Claude and ChatGPT to [Hipcall](https://www.hipcall.com).

| Plugin | What it does |
| --- | --- |
| [hipcall](hipcall) | Ask about your calls, contacts and deals, manage your tasks, log customer feedback, and draft help articles |

To install the `hipcall` plugin in Claude Code:

```
/plugin install hipcall --marketplace hipcall/ai-plugins
```

The [plugin's page](hipcall) explains what you need, what it can do and what happens to your data.

## For contributors

```
node scripts/check.mjs                      # both package formats agree, skills use real tools
node --test scripts/check.test.mjs          # tests of the check itself
claude plugin validate ./hipcall --strict
```

[hipcall/evals](hipcall/evals/README.md) explains how to test the skills with a model.

## License

Apache-2.0. The license does not give permission to use the Hipcall name or logo.
