const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export const formatDate = (iso) => dateTime.format(new Date(iso))

const conditions = {
  Clear: 'Céu limpo',
  Clouds: 'Nublado',
  Rain: 'Chuva',
  Drizzle: 'Garoa',
  Thunderstorm: 'Tempestade',
  Snow: 'Neve',
}

export const formatWeather = (w) =>
  w ? `${conditions[w.weatherMain] || w.weatherMain}, ${(w.rainVolume || 0).toLocaleString('pt-BR')} mm em 3 h` : '—'
