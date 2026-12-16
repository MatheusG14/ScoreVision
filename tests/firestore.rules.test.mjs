// ============================================
// Testes das Firestore Security Rules (emulator)
// Rode: firebase emulators:start --only firestore
//       cd tests && npm i && npm run test:rules
// ============================================

import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { readFileSync } from 'fs'
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore'

const PROJECT = 'scorevision-dev'
const RULES = readFileSync('../firestore.rules', 'utf8')

const env = await initializeTestEnvironment({
  projectId: PROJECT,
  firestore: { rules: RULES, host: '127.0.0.1', port: 8080 },
})

let passou = 0, falhou = 0
async function teste(nome, fn) {
  try { await fn(); passou++; console.log(`  ✅ ${nome}`) }
  catch (e) { falhou++; console.log(`  ❌ ${nome}: ${e.message}`) }
}

const anon = env.unauthenticatedContext().firestore()
const userA = env.authenticatedContext('user_a').firestore()
const userB = env.authenticatedContext('user_b').firestore()

try {
  // ---------- Leitura pública ----------
  await teste('leitura pública de jogos', () => assertSucceeds(getDoc(doc(anon, 'jogos', 'j1'))))
  await teste('leitura pública de config', () => assertSucceeds(getDoc(doc(anon, 'config', 'app'))))
  await teste('leitura pública de ligas', () => assertSucceeds(getDoc(doc(anon, 'ligas', 'brasileirao-a'))))

  // ---------- Escrita bloqueada em dados de futebol ----------
  await teste('cliente NÃO escreve em jogos', () =>
    assertFails(setDoc(doc(userA, 'jogos', 'hack'), { status: 'AO_VIVO' })))
  await teste('cliente NÃO escreve em ligas', () =>
    assertFails(setDoc(doc(userA, 'ligas', 'hack'), { nome: 'x' })))
  await teste('cliente NÃO escreve em analisesIA', () =>
    assertFails(setDoc(doc(userA, 'analisesIA', 'hack'), { resumo: 'x' })))

  // ---------- Perfil do usuário ----------
  await teste('usuário cria o próprio perfil', () =>
    assertSucceeds(setDoc(doc(userA, 'usuarios', 'user_a'), { nome: 'Ana', preferencias: { tema: 'escuro' } })))
  await teste('usuário NÃO cria perfil de outro', () =>
    assertFails(setDoc(doc(userA, 'usuarios', 'user_b'), { nome: 'Fake' })))
  await teste('usuário NÃO altera plano', () =>
    assertFails(updateDoc(doc(userA, 'usuarios', 'user_a'), { plano: 'pro' })))
  await teste('usuário lê o próprio perfil', () =>
    assertSucceeds(getDoc(doc(userA, 'usuarios', 'user_a'))))
  await teste('usuário NÃO lê perfil alheio', () =>
    assertFails(getDoc(doc(userB, 'usuarios', 'user_a'))))

  // ---------- Favoritos ----------
  await teste('usuário adiciona favorito', () =>
    assertSucceeds(setDoc(doc(userA, 'usuarios', 'user_a', 'favoritos', 'time_1'), {
      tipo: 'time', refId: '1', criadoEm: serverTimestamp(),
    })))
  await teste('usuário lê próprios favoritos', () =>
    assertSucceeds(getDoc(doc(userA, 'usuarios', 'user_a', 'favoritos', 'time_1'))))
  await teste('usuário NÃO lê favoritos alheios', () =>
    assertFails(getDoc(doc(userB, 'usuarios', 'user_a', 'favoritos', 'time_1'))))
  await teste('favorito com tipo inválido é negado', () =>
    assertFails(setDoc(doc(userA, 'usuarios', 'user_a', 'favoritos', 'x'), {
      tipo: 'hacker', refId: '1',
    })))

  // ---------- Dispositivos ----------
  await teste('usuário salva token FCM', () =>
    assertSucceeds(setDoc(doc(userA, 'usuarios', 'user_a', 'dispositivos', 'tok1'), {
      token: 'abc123', plataforma: 'web',
    })))
  await teste('usuário NÃO escreve dispositivos alheios', () =>
    assertFails(setDoc(doc(userB, 'usuarios', 'user_a', 'dispositivos', 'tok2'), { token: 'x' })))
} finally {
  await env.cleanup()
}

console.log(`\n${passou} passaram, ${falhou} falharam`)
process.exit(falhou ? 1 : 0)
