const allowed = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim())

export const corsOptions = {
  // sem origin: chamadas fora do navegador (curl, testes)
  origin: (origin, cb) => cb(null, !origin || allowed.includes(origin)),
}
