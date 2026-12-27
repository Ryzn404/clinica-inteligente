<template>
  <div class="card">
    <h2>Painel Administrativo</h2>
    <p>Consultas de todos os pacientes.</p>
    <p v-if="error" class="erro" role="alert">{{ error }}</p>
    <div class="tabela" tabindex="0" role="region" aria-label="Consultas de todos os pacientes">
      <table>
        <thead><tr><th>Paciente</th><th>Data</th><th>Motivo</th><th>Previsão</th><th>Ações</th></tr></thead>
        <tbody>
          <tr v-for="a in items" :key="a._id">
            <td>{{ a.patient?.name }} ({{ a.patient?.email }})</td>
            <td>{{ formatDate(a.date) }}</td>
            <td>{{ a.reason || '—' }}</td>
            <td>{{ formatWeather(a.weatherSnapshot) }}</td>
            <td><button :aria-label="`Excluir a consulta de ${a.patient?.name} em ${formatDate(a.date)}`" @click="remover(a._id)">Excluir</button></td>
          </tr>
          <tr v-if="loaded && !items.length"><td colspan="5">Nenhuma consulta marcada.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { errorMessage } from '../services/api'
import { formatDate, formatWeather } from '../services/format'
const items = ref([])
const loaded = ref(false)
const error = ref('')
async function carregar(){
  try{
    const { data } = await api.get('/appointments')
    items.value = data
    loaded.value = true
  }catch(e){
    error.value = errorMessage(e)
  }
}
async function remover(id){
  if(!confirm('Remover agendamento?')) return
  error.value = ''
  try{
    await api.delete(`/appointments/${id}`)
  }catch(e){
    error.value = errorMessage(e)
  }
  await carregar()
}
onMounted(carregar)
</script>
