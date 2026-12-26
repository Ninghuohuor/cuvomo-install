# Cuvomo Install

[Choose your client on Cuvomo](https://cuvomo.com/docs#mcp) to connect the public MCP server and install the matching Skill. This repository contains the standalone installation files only. No Cuvomo account is required for the 33 free components. Client accounts and approvals are separate. Free components are for personal, non-commercial use.

## Claude Code and Claude

For Claude Code, run these in order in a new session if you prefer a marketplace install.

```
/plugin marketplace add Ninghuohuor/cuvomo-install
/plugin install cuvomo@cuvomo-install
```

For Claude desktop or web, [download the plugin](https://cuvomo.com/downloads/cuvomo-claude.zip) and choose Plugins → Add → Upload plugin. Confirm the connection if asked. If your account has no upload option, add the [public server](https://cuvomo.com/mcp) as a connector and import the [Skill ZIP](https://cuvomo.com/downloads/cuvomo-skill.zip) separately.

## Terminal setup

Use **one** installation method per client. Review the scripts in `install/` before running a command. From the target project root with Node.js 18+ run the applicable command.

| Client | Command | Scope |
| --- | --- | --- |
| Codex CLI | `npx --yes https://cuvomo.com/downloads/cuvomo-setup-1.0.0.tgz` | User MCP and project Skill |
| Cursor | `npx --yes https://cuvomo.com/downloads/cuvomo-connect-1.0.0.tgz cursor` | Project .cursor |
| Claude Code | `npx --yes https://cuvomo.com/downloads/cuvomo-connect-1.0.0.tgz claude-code` | Project .mcp.json and .claude/skills |
| WorkBuddy | `npx --yes https://cuvomo.com/downloads/cuvomo-connect-1.0.0.tgz workbuddy` | User .workbuddy |
| DeepSeek Harness | `npx --yes https://cuvomo.com/downloads/cuvomo-connect-1.0.0.tgz deepseek` | User DSH patch and project .dsh/skills |

Restart the client, approve Cuvomo if prompted and ask for a free component ID and version. Verify your client actually calls search_examples and get_example. Network checks in the installer cannot verify model access. Avoid sending secrets, personal data or private code. [Privacy](https://cuvomo.com/privacy) · [Terms](https://cuvomo.com/terms)

To remove the integration, remove only the Cuvomo entry and its skill folder, or uninstall the plugin in the client. Keep any other servers and custom files. DeepSeek uses the cuvomo-http insertion in cordis.patch.yml. Remove it only when no other project needs the connection.
