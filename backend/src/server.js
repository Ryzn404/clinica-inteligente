import 'dotenv/config'
import mongoose from 'mongoose'

for (const name of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`${name} não definido. Copie backend/.env.example para backend/.env e preencha.`)
    process.exit(1)
  }
}

// importado depois do dotenv, porque lê o ambiente ao carregar
const { default: app } = await import('./app.js')

await mongoose.connect(process.env.MONGO_URI)
const port = process.env.PORT || 4000
app.listen(port, () => console.log(`API em http://localhost:${port}`))
