import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export const authRequired = async (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Token ausente' })

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'Token inválido' })
  }

  try {
    const user = await User.findById(payload.id).select('-passwordHash').lean()
    if (!user) return res.status(401).json({ error: 'Usuário não encontrado' })
    req.user = user
    next()
  } catch (e) {
    next(e)
  }
}

export const role = (roles = []) => (req, res, next) => {
  if (roles.length && !roles.includes(req.user?.role)) {
    return res.status(403).json({ error: 'Acesso negado' })
  }
  next()
}
