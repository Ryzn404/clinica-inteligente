import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import { corsOptions } from './config/cors.js'
import authRoutes from './routes/auth.routes.js'
import apptRoutes from './routes/appointment.routes.js'
import utilRoutes from './routes/utils.routes.js'

const app = express()

app.use(helmet())
app.use(cors(corsOptions))
app.use(express.json({ limit: '20kb' }))
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'))

app.use('/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }))

app.get('/', (_, res) => res.json({ ok: true, name: 'Clinica Inteligente API' }))
app.use('/auth', authRoutes)
app.use('/appointments', apptRoutes)
app.use('/utils', utilRoutes)

app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada' }))

app.use((err, req, res, next) => {
  const status = err.status || 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: status >= 500 ? 'Erro interno' : err.message })
})

export default app
