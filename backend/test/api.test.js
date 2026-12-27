import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

// Precisa de um MongoDB de teste: MONGO_URI_TEST=mongodb://localhost:27017/clinica_test npm test
const uri = process.env.MONGO_URI_TEST
const options = { skip: uri ? false : 'defina MONGO_URI_TEST' }

let base, server
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json() }
}
const login = async (email, password = 'segredo1') =>
  (await call('POST', '/auth/login', { body: { email, password } })).body.token
const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString()

before(async () => {
  if (!uri) return
  process.env.NODE_ENV = 'test'
  process.env.JWT_SECRET = 'segredo-de-teste'
  const { default: app } = await import('../src/app.js')
  const { default: User } = await import('../src/models/User.js')
  await mongoose.connect(uri)
  await mongoose.connection.dropDatabase()
  await User.init()
  await User.create({ name: 'Secretária', email: 'sec@teste.com', role: 'secretary', passwordHash: await bcrypt.hash('segredo1', 4) })
  server = app.listen(0)
  base = `http://localhost:${server.address().port}`
  for (const name of ['ana', 'bia']) {
    await call('POST', '/auth/register', { body: { name, email: `${name}@teste.com`, password: 'segredo1' } })
  }
})

after(async () => {
  server?.close()
  await mongoose.disconnect()
})

test('cadastro público não cria conta de secretaria', options, async () => {
  const { status, body } = await call('POST', '/auth/register', {
    body: { name: 'Invasor', email: 'x@teste.com', password: 'segredo1', role: 'secretary' },
  })
  assert.equal(status, 201)
  assert.equal(body.role, 'patient')
})

test('e-mail repetido é recusado mesmo com outra caixa', options, async () => {
  const { status } = await call('POST', '/auth/register', { body: { name: 'Ana', email: 'ANA@teste.com', password: 'segredo1' } })
  assert.equal(status, 409)
})

test('senha errada responde 401', options, async () => {
  const { status } = await call('POST', '/auth/login', { body: { email: 'ana@teste.com', password: 'errada' } })
  assert.equal(status, 401)
})

test('paciente não marca consulta em nome de outro', options, async () => {
  const [ana, bia] = [await login('ana@teste.com'), await login('bia@teste.com')]
  const other = (await call('GET', '/auth/me', { token: bia })).body.id
  const { status } = await call('POST', '/appointments', { token: ana, body: { patientId: other, date: inDays(1) } })
  assert.equal(status, 201)
  assert.equal((await call('GET', '/appointments/mine', { token: bia })).body.length, 0)
  assert.equal((await call('GET', '/appointments/mine', { token: ana })).body.length, 1)
})

test('horário no passado ou perto de outra consulta é recusado', options, async () => {
  const token = await login('bia@teste.com')
  const date = inDays(2)
  assert.equal((await call('POST', '/appointments', { token, body: { date: inDays(-1) } })).status, 400)
  assert.equal((await call('POST', '/appointments', { token, body: { date } })).status, 201)
  assert.equal((await call('POST', '/appointments', { token, body: { date } })).status, 409)
})

test('pedidos ao mesmo tempo marcam uma consulta só', options, async (t) => {
  // atrasa a checagem de horário, para que todos os pedidos cheguem antes da primeira gravação
  const { default: Appointment } = await import('../src/models/Appointment.js')
  const exists = Appointment.exists.bind(Appointment)
  t.mock.method(Appointment, 'exists', async (filter) => {
    const found = await exists(filter)
    await sleep(100)
    return found
  })
  const token = await login('bia@teste.com')
  const before = (await call('GET', '/appointments/mine', { token })).body.length
  const date = inDays(4)
  const answers = await Promise.all([1, 2, 3].map(() => call('POST', '/appointments', { token, body: { date } })))
  assert.deepEqual(answers.map((a) => a.status).sort(), [201, 409, 409])
  assert.equal((await call('GET', '/appointments/mine', { token })).body.length, before + 1)
})

test('só a secretaria lista e exclui agendamentos', options, async () => {
  const [ana, sec] = [await login('ana@teste.com'), await login('sec@teste.com')]
  assert.equal((await call('GET', '/appointments', { token: ana })).status, 403)
  const { body } = await call('GET', '/appointments', { token: sec })
  assert.ok(body.length > 0)
  assert.equal((await call('DELETE', `/appointments/${body[0]._id}`, { token: ana })).status, 403)
  assert.equal((await call('DELETE', `/appointments/${body[0]._id}`, { token: sec })).status, 200)
  assert.equal((await call('DELETE', '/appointments/nao-existe', { token: sec })).status, 404)
})

test('sem token ou com token inválido responde 401', options, async () => {
  assert.equal((await call('GET', '/appointments/mine')).status, 401)
  assert.equal((await call('GET', '/appointments/mine', { token: 'abc' })).status, 401)
})
