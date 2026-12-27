import { Router } from 'express'
import { authRequired } from '../middlewares/auth.js'
import { cepLookup } from '../controllers/utils.controller.js'

const r = Router()
r.get('/cep/:cep', authRequired, cepLookup)

export default r
