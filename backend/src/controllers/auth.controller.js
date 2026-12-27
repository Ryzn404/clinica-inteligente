import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import User from '../models/User.js'

const email = z.string().trim().toLowerCase().pipe(z.email('E-mail inválido'))

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome completo'),
  email,
  password: z.string().min(6, 'A senha precisa de pelo menos 6 caracteres').max(72, 'Senha longa demais'),
})

const loginSchema = z.object({ email, password: z.string().min(1, 'Informe a senha') })

const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role })

export const register = async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { name, email, password } = parsed.data

  try {
    // Cadastro público só cria paciente. Contas da secretaria nascem no seed ou direto no banco.
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10), role: 'patient' })
    res.status(201).json(publicUser(user))
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'E-mail já cadastrado' })
    next(e)
  }
}

export const login = async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })

  try {
    const user = await User.findOne({ email: parsed.data.email })
    const ok = user && (await bcrypt.compare(parsed.data.password, user.passwordHash))
    if (!ok) return res.status(401).json({ error: 'E-mail ou senha incorretos' })
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '8h' })
    res.json({ token, user: publicUser(user) })
  } catch (e) {
    next(e)
  }
}

export const me = (req, res) => res.json(publicUser(req.user))
