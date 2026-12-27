<template>
  <div class="card">
    <h2>Meu Painel</h2>
    <form @submit.prevent="agendar">
      <label for="data">Data e hora</label>
      <input id="data" v-model="date" type="datetime-local" required />
      <label for="cep">CEP (opcional)</label>
      <input id="cep" v-model="cep" placeholder="00000-000" inputmode="numeric" autocomplete="postal-code" @change="buscarCEP" />
      <p v-if="address"><strong>Endereço:</strong> {{ [address.logradouro, address.bairro, `${address.localidade}/${address.uf}`].filter(Boolean).join(', ') }}</p>
      <p v-if="cepError" class="erro" role="alert">{{ cepError }}</p>
      <label for="motivo">Motivo</label>
      <input id="motivo" v-model="reason" placeholder="Ex.: Retorno" maxlength="200" />
      <button :disabled="busy">{{ busy ? 'Agendando…' : 'Agendar' }}</button>
      <p v-if="error" class="erro" role="alert">{{ error }}</p>
      <p v-if="done" class="sucesso" role="status">{{ done }}</p>
    </form>

    <h3>Meus Agendamentos</h3>
    <div class="tabela" tabindex="0" role="region" aria-label="Meus agendamentos">
      <table>
        <thead><tr><th>Data</th><th>Previsão</th><th>Motivo</th></tr></thead>
        <tbody>
          <tr v-for="a in mine" :key="a._id">
            <td>{{ formatDate(a.date) }}</td>
            <td>{{ formatWeather(a.weatherSnapshot) }}</td>
            <td>{{ a.reason || '—' }}</td>
          </tr>
          <tr v-if="loaded && !mine.length"><td colspan="3">Nenhuma consulta marcada.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api, { errorMessage } from '../services/api'
import { formatDate, formatWeather } from '../services/format'
const date = ref('')
const cep = ref('')
const reason = ref('')
const mine = ref([])
const loaded = ref(false)
const address = ref(null)
const cepError = ref('')
const error = ref('')
const done = ref('')
const busy = ref(false)

async function buscarCEP(){
  address.value = null
  cepError.value = ''
  const asked = cep.value
  if(!asked) return
  try{
    const { data } = await api.get(`/utils/cep/${encodeURIComponent(asked)}`)
    if (asked === cep.value) address.value = data
  }catch(e){
    if (asked === cep.value) cepError.value = errorMessage(e)
  }
}

async function carregar(){
  try{
    const { data } = await api.get('/appointments/mine')
    mine.value = data
    loaded.value = true
  }catch(e){
    error.value = errorMessage(e)
  }
}
async function agendar(){
  if (busy.value) return
  busy.value = true
  error.value = ''
  done.value = ''
  try{
    const { data } = await api.post('/appointments', { date: new Date(date.value).toISOString(), reason: reason.value, cep: cep.value || undefined })
    done.value = `Consulta marcada para ${formatDate(data.date)}.`
    if (cep.value && !data.addressSnapshot) done.value += ' Não encontramos o endereço desse CEP.'
    date.value = cep.value = reason.value = cepError.value = ''
    address.value = null
    await carregar()
  }catch(e){
    error.value = errorMessage(e)
  }finally{
    busy.value = false
  }
}
onMounted(carregar)
</script>
