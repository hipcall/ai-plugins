// Checks that a plugin's two package formats agree and that its skills are usable.
// Usage: node scripts/check.mjs [plugin folder ...]   (default: hipcall)
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'

const SHARED_FIELDS = ['name', 'version', 'description', 'license']
const LISTING_LIMITS = { displayName: 30, shortDescription: 30, longDescription: 4000, developerName: 80 }
const MAX_DESCRIPTION = 1024
const TEXT_FILES = ['.json', '.md', '.mjs', '.yml', '.yaml', '.txt', '']

// Things that belong to private work and must not reach a public repository.
const PRIVATE_PATTERNS = [
  [/\bhq#\d+/i, 'a private issue number'],
  [/\bhipcall\/(?!ai-plugins\b)[a-z][\w-]*#\d+/i, 'a private issue number'],
  [/github\.com\/hipcall\/(?!ai-plugins\b)[\w-]+/i, 'a link to another Hipcall repository'],
  [/[\w.+-]+@(?!example\.)[\w-]+\.[a-z]{2,}/i, 'an email address']
]

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.name === 'results' || entry.name === 'node_modules') return []
    return entry.isDirectory() ? filesIn(path) : [path]
  })
}

// Reads the simple `key: value` lines of a SKILL.md header.
function frontmatter(text) {
  const header = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!header) return null
  return Object.fromEntries(
    header[1].split('\n').map((line) => {
      const at = line.indexOf(':')
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()]
    })
  )
}

function checkManifests(root, problems) {
  const open = readJson(join(root, 'plugin.json'))
  const claude = readJson(join(root, '.claude-plugin/plugin.json'))
  for (const field of SHARED_FIELDS) {
    if (!open[field]) problems.push(`plugin.json has no "${field}"`)
    if (open[field] !== claude[field]) {
      problems.push(`"${field}" is different in plugin.json and .claude-plugin/plugin.json`)
    }
  }
  const listing = open.extensions?.['com.openai']?.interface ?? {}
  for (const [field, limit] of Object.entries(LISTING_LIMITS)) {
    if ((listing[field] ?? '').length > limit) {
      problems.push(`"${field}" in plugin.json is longer than ${limit} characters`)
    }
  }
  const images = [listing.logo, listing.composerIcon, claude.icon].filter(Boolean)
  for (const image of new Set(images)) {
    if (!existsSync(join(root, image))) problems.push(`the image ${image} does not exist`)
  }
}

function checkServers(root, problems) {
  const open = readJson(join(root, 'mcp.json')).mcpServers
  const claude = readJson(join(root, '.mcp.json')).mcpServers
  const names = new Set([...Object.keys(open), ...Object.keys(claude)])
  for (const name of names) {
    if (!open[name] || !claude[name]) {
      problems.push(`the server "${name}" is missing from mcp.json or .mcp.json`)
      continue
    }
    if (open[name].url !== claude[name].url) {
      problems.push(`the server "${name}" has a different address in mcp.json and .mcp.json`)
    }
    if (!open[name].url?.startsWith('https://')) {
      problems.push(`the server "${name}" does not use https`)
    }
  }
  return [...names]
}

function checkSkills(root, servers, problems) {
  const known = servers.flatMap((server) => {
    const path = join(root, 'evals/mocks', server, '_tools.json')
    return existsSync(path) ? readJson(path).tools : []
  })
  const tools = new Set(known.map((tool) => tool.name))
  const fields = new Set(known.flatMap((tool) => Object.keys(tool.inputSchema.properties ?? {})))
  // Fields that only appear in answers, so no input schema lists them.
  const answerFields = new Set([
    'agent_user_id', 'by_state', 'callee_number', 'caller_number', 'due_at_local',
    'has_more', 'last_modified', 'next_task', 'total_calls'
  ])

  let shared
  for (const folder of readdirSync(join(root, 'skills'))) {
    const text = readFileSync(join(root, 'skills', folder, 'SKILL.md'), 'utf8')
    const header = frontmatter(text)
    if (!header) {
      problems.push(`skills/${folder} has no header`)
      continue
    }
    if (header.name !== folder) problems.push(`skills/${folder} is named "${header.name}"`)
    if (!header.description) problems.push(`skills/${folder} has no description`)
    if ((header.description ?? '').length > MAX_DESCRIPTION) {
      problems.push(`the description of skills/${folder} is longer than ${MAX_DESCRIPTION} characters`)
    }
    // Every skill ends with the same rules, so a rule can't be missing from one of them.
    const rules = text.split('\n## Rules\n')[1]?.trim()
    shared ??= rules
    if (!rules) problems.push(`skills/${folder} has no "Rules" section`)
    else if (rules !== shared) problems.push(`the rules of skills/${folder} differ from the other skills`)
    for (const [, word] of text.matchAll(/`([a-z]+(?:_[a-z]+)+)(?::[^`]*)?`/g)) {
      if (!tools.has(word) && !fields.has(word) && !answerFields.has(word)) {
        problems.push(`skills/${folder} uses "${word}", which is not a known tool or field`)
      }
    }
  }
}

export function privateText(text) {
  return PRIVATE_PATTERNS.filter(([pattern]) => pattern.test(text)).map(([, what]) => what)
}

export function checkPlugin(root) {
  const problems = []
  checkManifests(root, problems)
  checkSkills(root, checkServers(root, problems), problems)
  for (const path of filesIn(root)) {
    if (!TEXT_FILES.includes(extname(path))) continue
    for (const what of new Set(privateText(readFileSync(path, 'utf8')))) {
      problems.push(`${relative(root, path)} contains ${what}`)
    }
  }
  return problems
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const roots = process.argv.length > 2 ? process.argv.slice(2) : ['hipcall']
  const problems = roots.flatMap((root) => checkPlugin(root).map((problem) => `${root}: ${problem}`))
  for (const problem of problems) console.error(problem)
  if (problems.length > 0) process.exit(1)
  console.log(`Checked ${roots.join(', ')}: no problems found.`)
}
