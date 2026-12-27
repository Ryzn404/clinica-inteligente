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

    const near = { $gt: new Date(date.getTime() - HALF_HOUR), $lt: new Date(date.getTime() + HALF_HOUR) }
    if (await Appointment.exists({ patient, date: near })) {
      return res.status(409).json({ error: 'Já existe consulta próxima a esse horário' })
    }

    // Endereço e clima são extras: se o serviço externo falhar, a consulta é marcada mesmo assim.
    const address = cep ? await findAddress(cep).catch(() => null) : null
    const weather = await findForecast(address?.localidade, date).catch(() => null)

    const appointment = await Appointment.create({
      patient,
      date,
      reason,
      addressSnapshot: address,
      weatherSnapshot: weather,
      createdBy: req.user._id,
    })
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
