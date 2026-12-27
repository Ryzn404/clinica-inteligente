import { findAddress } from '../services/external.js'

export const cepLookup = async (req, res) => {
  try {
    const address = await findAddress(req.params.cep)
    if (!address) return res.status(404).json({ error: 'CEP não encontrado' })
    res.json(address)
  } catch {
    res.status(502).json({ error: 'Não foi possível consultar o CEP agora' })
  }
}
