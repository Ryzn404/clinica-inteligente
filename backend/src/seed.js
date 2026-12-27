import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import User from './models/User.js'

if (process.env.NODE_ENV === 'production') {
  console.error('As contas de demonstração têm senha pública: não rode o seed em produção.')
  process.exit(1)
}

const demo = [
  { name: 'Secretária Demo', email: 'secretaria@clinic.com', role: 'secretary' },
  { name: 'Paciente Demo', email: 'paciente@clinic.com', role: 'patient' },
]

await mongoose.connect(process.env.MONGO_URI)
const passwordHash = await bcrypt.hash('123456', 10)
for (const user of demo) {
  await User.findOneAndUpdate({ email: user.email }, { ...user, passwordHash }, { upsert: true })
}
console.log('Contas criadas:', demo.map((u) => u.email).join(', '))
await mongoose.disconnect()
