# Hipcall plugin

Connects your AI assistant to your [Hipcall](https://www.hipcall.com) account and teaches it five jobs.

| Skill | Try asking |
| --- | --- |
| Daily call brief | "Who do I still need to call back?" |
| Prepare for a call | "I'm calling Sarah Whitfield in five minutes. Get me ready." |
| Weekly team report | "How did my team do on the phone in the last 7 days?" |
| Pipeline review | "Which of our open deals need attention?" |
| Write a help article | "Write a help article about changing a delivery address." |

You can also ask your own questions about your calls, contacts, companies, tasks and deals.

## What you need

- A Hipcall account that you use at `use.hipcall.com`. Accounts at `use.hipcall.com.tr` don't work with this version yet.
- A Hipcall plan that includes API access.

## Install

**Claude on the web and desktop**

1. Open [Customize > Plugins](https://claude.ai/customize/plugins) and choose **Add > Add marketplace**.
2. Enter `hipcall/ai-plugins` and add the Hipcall plugin.
3. Open the plugin's **Connectors** tab, connect Hipcall and sign in.

On a Team or Enterprise plan, an owner decides whether members can add marketplaces.

**Claude Code**

```
/plugin install hipcall --marketplace hipcall/ai-plugins
```

Then run `/mcp`, choose Hipcall and sign in.

**Other apps**

The plugin follows the open [Agent Plugins](https://agent-plugins.org) format, so apps that support it can load this folder. In an app that only supports MCP servers, add `https://use.hipcall.com/mcp` as a server. You get the connection, but not the five skills.

## Your data

- You sign in on Hipcall's own page. The assistant never sees your password.
- The assistant sees only what your Hipcall user is allowed to see.
- If you have connected more than one Hipcall account, the skills use one at a time and ask you which one. You can also name it in your question.
- What it reads from Hipcall is sent to the company behind your AI app, such as Anthropic or OpenAI, and handled under your agreement with them.
- The skills only read, with one exception: the help article skill saves a draft in your knowledge base. The skill leaves publishing to you.
- The Hipcall connection itself can offer more tools than the skills use, depending on your role, including one that publishes articles. Read what your AI app asks before you allow a tool that changes something.
- To disconnect, remove the plugin in your AI app.

Read the Hipcall [privacy policy](https://www.hipcall.com/legal/privacy-policy/) and [terms](https://www.hipcall.com/legal/terms-and-conditions/).

## Help

Visit [help.hipcall.com](https://help.hipcall.com).

## License

Apache-2.0. The license does not give permission to use the Hipcall name or logo.
