import axios from 'axios'

const http = axios.create({ timeout: 5000 })

/** Endereço do ViaCEP, ou null se o CEP não existe. */
export async function findAddress(cep) {
  const digits = cep.replace(/\D/g, '')
  if (digits.length !== 8) return null
  const { data } = await http.get(`https://viacep.com.br/ws/${digits}/json/`)
  return data.erro ? null : data
}

/** Previsão mais próxima do horário. O plano gratuito cobre só os próximos 5 dias; fora disso, null. */
export async function findForecast(city, date) {
  const key = process.env.OWM_KEY
  if (!key || !city) return null
  const { data } = await http.get('https://api.openweathermap.org/data/2.5/forecast', {
    params: { q: `${city},BR`, appid: key, units: process.env.OWM_UNITS || 'metric' },
  })
  const distance = (item) => Math.abs(item.dt * 1000 - date.getTime())
  const best = (data.list || []).reduce((a, b) => (!a || distance(b) < distance(a) ? b : a), null)
  if (!best || distance(best) > 3 * 60 * 60 * 1000) return null
  return { at: best.dt, rainVolume: best.rain?.['3h'] || 0, weatherMain: best.weather?.[0]?.main || 'Clear' }
}
