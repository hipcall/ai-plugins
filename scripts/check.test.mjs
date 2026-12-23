import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkPlugin, privateText } from './check.mjs'

const PLUGIN = fileURLToPath(new URL('../hipcall', import.meta.url))

// Copies the real plugin, changes it, and returns the problems found.
function problemsAfter(change) {
  const root = mkdtempSync(join(tmpdir(), 'plugin-'))
  try {
    cpSync(PLUGIN, root, { recursive: true })
    change({
      json(path, edit) {
        const data = JSON.parse(readFileSync(join(root, path), 'utf8'))
        edit(data)
        writeFileSync(join(root, path), JSON.stringify(data))
      },
      text(path, edit) {
        writeFileSync(join(root, path), edit(readFileSync(join(root, path), 'utf8')))
      },
      remove(path) {
        rmSync(join(root, path))
      }
    })
    return checkPlugin(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

const SKILL = 'skills/call-prep/SKILL.md'

test('the plugin in this repository has no problems', () => {
  assert.deepEqual(problemsAfter(() => {}), [])
})

const cases = {
  'versions differ': [
    ({ json }) => json('.claude-plugin/plugin.json', (d) => (d.version = '9.9.9')),
    '"version" is different in plugin.json and .claude-plugin/plugin.json'
  ],
  'server addresses differ': [
    ({ json }) => json('.mcp.json', (d) => (d.mcpServers.hipcall.url = 'https://example.com/mcp')),
    'the server "hipcall" has a different address in mcp.json and .mcp.json'
  ],
  'a server is missing from one file': [
    ({ json }) => json('.mcp.json', (d) => (d.mcpServers = {})),
    'the server "hipcall" is missing from mcp.json or .mcp.json'
  ],
  'the server does not use https': [
    ({ json }) => {
      for (const path of ['mcp.json', '.mcp.json']) {
        json(path, (d) => (d.mcpServers.hipcall.url = 'http://example.com/mcp'))
      }
    },
    'the server "hipcall" does not use https'
  ],
  'a listing text is too long': [
    ({ json }) =>
      json('plugin.json', (d) => (d.extensions['com.openai'].interface.shortDescription = 'x'.repeat(31))),
    '"shortDescription" in plugin.json is longer than 30 characters'
  ],
  'the logo is missing': [({ remove }) => remove('assets/logo.png'), 'the image ./assets/logo.png does not exist'],
  'a skill has another name than its folder': [
    ({ text }) => text(SKILL, (t) => t.replace('name: call-prep', 'name: prep')),
    'skills/call-prep is named "prep"'
  ],
  'a skill has no description': [
    ({ text }) => text(SKILL, (t) => t.replace(/^description: .*$/m, 'description:')),
    'skills/call-prep has no description'
  ],
  'a skill description is too long': [
    ({ text }) => text(SKILL, (t) => t.replace(/^description: .*$/m, `description: ${'x'.repeat(1025)}`)),
    'the description of skills/call-prep is longer than 1024 characters'
  ],
  'a skill has no header': [({ text }) => text(SKILL, () => '# Prepare'), 'skills/call-prep has no header'],
  'a skill uses an unknown tool': [
    ({ text }) => text(SKILL, (t) => t.replaceAll('`get_call`', '`fetch_call`')),
    'skills/call-prep uses "fetch_call", which is not a known tool or field'
  ],
  'a skill has other rules than the rest': [
    ({ text }) =>
      text('skills/pipeline-review/SKILL.md', (t) => t.replace(/^- If more than one Hipcall connection.*\n/m, '')),
    'the rules of skills/pipeline-review differ from the other skills'
  ],
  'a skill has no rules': [
    ({ text }) => text('skills/pipeline-review/SKILL.md', (t) => t.replace('## Rules', '## Notes')),
    'skills/pipeline-review has no "Rules" section'
  ],
  'a file has private text': [
    ({ text }) => text(SKILL, (t) => t.replace('\n## Rules\n', '\nSee hq#12.\n\n## Rules\n')),
    'skills/call-prep/SKILL.md contains a private issue number'
  ]
}

for (const [name, [change, expected]] of Object.entries(cases)) {
  test(`reports when ${name}`, () => assert.deepEqual(problemsAfter(change), [expected]))
}

test('finds private text and leaves public text alone', () => {
  assert.deepEqual(privateText('github.com/hipcall/secret-repo'), ['a link to another Hipcall repository'])
  assert.deepEqual(privateText('write to someone@company.com'), ['an email address'])
  assert.deepEqual(privateText('https://github.com/hipcall/ai-plugins and someone@example.com'), [])
})
