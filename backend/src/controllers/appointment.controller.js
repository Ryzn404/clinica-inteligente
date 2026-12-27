import mongoose from 'mongoose'
import { z } from 'zod'
import Appointment from '../models/Appointment.js'
import User from '../models/User.js'
import { findAddress, findForecast } from '../services/external.js'

const HALF_HOUR = 30 * 60 * 1000

const apptSchema = z.object({
  patientId: z.string().optional(),
  date: z.iso.datetime('Data inválida').transform((d) => new Date(d)),
  reason: z.string().trim().max(200, 'Motivo longo demais').optional(),
  cep: z.string().trim().optional(),
})

// Fila por paciente: sem ela, dois pedidos juntos passam pela checagem de horário e marcam em dobro.
// Fica na memória, então vale enquanto a API roda em um processo só.
const queues = new Map()
const inTurn = (patient, task) => {
  const key = String(patient)
  const result = (queues.get(key) ?? Promise.resolve()).then(task)
  const tail = result.catch(() => {}).then(() => {
    if (queues.get(key) === tail) queues.delete(key)
  })
  queues.set(key, tail)
  return result
}

export const create = async (req, res, next) => {
  const parsed = apptSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message })
  const { patientId, date, reason, cep } = parsed.data
  if (date <= new Date()) return res.status(400).json({ error: 'Escolha um horário no futuro' })

  try {
    // Só a secretaria marca em nome de outra pessoa.
    let patient = req.user._id
    if (req.user.role === 'secretary' && patientId) {
      if (!mongoose.isValidObjectId(patientId) || !(await User.exists({ _id: patientId }))) {
        return res.status(400).json({ error: 'Paciente não encontrado' })
      }
      patient = patientId
    }

    // Endereço e clima são extras: se o serviço externo falhar, a consulta é marcada mesmo assim.
    const address = cep ? await findAddress(cep).catch(() => null) : null
    const weather = await findForecast(address?.localidade, date).catch(() => null)

    const near = { $gt: new Date(date.getTime() - HALF_HOUR), $lt: new Date(date.getTime() + HALF_HOUR) }
    const appointment = await inTurn(patient, async () => {
      if (await Appointment.exists({ patient, date: near })) return null
      return Appointment.create({
        patient,
        date,
        reason,
        addressSnapshot: address,
        weatherSnapshot: weather,
        createdBy: req.user._id,
      })
    })
    if (!appointment) return res.status(409).json({ error: 'Já existe consulta próxima a esse horário' })
    res.status(201).json(appointment)
  } catch (e) {
    next(e)
  }
}

export const list = async (req, res, next) => {
  try {
    res.json(await Appointment.find().populate('patient', 'name email role').sort({ date: 1 }))
  } catch (e) {
    next(e)
  }
}

export const mine = async (req, res, next) => {
  try {
    res.json(await Appointment.find({ patient: req.user._id }).sort({ date: 1 }))
  } catch (e) {
    next(e)
  }
}

export const remove = async (req, res, next) => {
  try {
    const found = mongoose.isValidObjectId(req.params.id) && (await Appointment.findByIdAndDelete(req.params.id))
    if (!found) return res.status(404).json({ error: 'Agendamento não encontrado' })
    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
}
