// Cria service account de deploy + chave JSON e cadastra como secret no GitHub
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execSync } = require('child_process')

const PROJECT = 'scorevision26'
const SA_ID = 'firebase-hosting-deploy'
const SA_EMAIL = `${SA_ID}@${PROJECT}.iam.gserviceaccount.com`
const REPO = 'MatheusG14/ScoreVision'

const cfg = require(path.join(os.homedir(), '.config/configstore/firebase-tools.json'))
const TOKEN = cfg.tokens.access_token
if (!TOKEN) { console.error('sem access_token'); process.exit(1) }

const api = async (url, opts = {}) => {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  })
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { json = { raw: text } }
  return { status: res.status, json }
}

;(async () => {
  // 1) Cria a service account (ignora erro se já existir)
  let r = await api(`https://iam.googleapis.com/v1/projects/${PROJECT}/serviceAccounts`, {
    method: 'POST',
    body: JSON.stringify({ accountId: SA_ID, serviceAccount: { displayName: 'Firebase Hosting Deploy (GitHub Actions)' } }),
  })
  console.log('create SA:', r.status, r.json.error ? r.json.error.message : 'ok')

  // 2) Concede roles/firebasehosting.admin no projeto
  const polUrl = `https://cloudresourcemanager.googleapis.com/v1/projects/${PROJECT}:getIamPolicy`
  const pol = await api(polUrl, { method: 'POST', body: '{}' })
  if (pol.status !== 200) { console.error('getIamPolicy:', pol.status, JSON.stringify(pol.json).slice(0, 300)); process.exit(1) }
  const policy = pol.json
  const member = `serviceAccount:${SA_EMAIL}`
  const role = 'roles/firebasehosting.admin'
  policy.bindings = policy.bindings || []
  let binding = policy.bindings.find((b) => b.role === role)
  if (!binding) { binding = { role, members: [] }; policy.bindings.push(binding) }
  if (!binding.members.includes(member)) binding.members.push(member)
  // etag obrigatório
  const setRes = await api(`https://cloudresourcemanager.googleapis.com/v1/projects/${PROJECT}:setIamPolicy`, {
    method: 'POST',
    body: JSON.stringify({ policy }),
  })
  console.log('setIamPolicy:', setRes.status, setRes.json.error ? setRes.json.error.message : 'ok')

  // 3) Cria chave JSON da SA
  const keyRes = await api(
    `https://iam.googleapis.com/v1/projects/${PROJECT}/serviceAccounts/${SA_EMAIL}/keys`,
    { method: 'POST', body: JSON.stringify({ keyAlgorithm: 'KEY_ALG_RSA_2048' }) }
  )
  if (keyRes.status !== 200) { console.error('create key:', keyRes.status, JSON.stringify(keyRes.json).slice(0, 300)); process.exit(1) }
  const keyJson = Buffer.from(keyRes.json.privateKeyData, 'base64').toString('utf8')

  // 4) Cadastra como secret no GitHub (sem exibir o conteúdo)
  const tmp = path.join(os.tmpdir(), 'sv-sa-key.json')
  fs.writeFileSync(tmp, keyJson, { mode: 0o600 })
  try {
    execSync(`gh secret set FIREBASE_SERVICE_ACCOUNT_SCOREVISION26 --repo ${REPO} < "${tmp}"`, { stdio: 'pipe' })
    console.log('secret FIREBASE_SERVICE_ACCOUNT_SCOREVISION26: ok')
  } catch (e) {
    console.error('gh secret set falhou:', e.message)
    process.exit(1)
  } finally {
    fs.unlinkSync(tmp)
  }
})().catch((e) => { console.error(e); process.exit(1) })
