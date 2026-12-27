<template>
  <div class="card">
    <h2>Cadastro</h2>
    <form @submit.prevent="submit">
      <label for="nome">Nome completo</label>
      <input id="nome" v-model="name" autocomplete="name" required />
      <label for="email">E-mail</label>
      <input id="email" v-model="email" type="email" autocomplete="email" required />
      <label for="senha">Senha (mínimo de 6 caracteres)</label>
      <input id="senha" v-model="password" type="password" minlength="6" autocomplete="new-password" required />
      <button :disabled="busy">{{ busy ? 'Criando…' : 'Criar conta' }}</button>
      <p v-if="error" class="erro" role="alert">{{ error }}</p>
    </form>
    <p>Já tem conta? <router-link to="/login">Entrar</router-link></p>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import api, { errorMessage } from '../services/api'
import { useRouter } from 'vue-router'
const router = useRouter()
const name = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
async function submit(){
  if (busy.value) return
  busy.value = true
  error.value = ''
  try{
    await api.post('/auth/register', { name: name.value, email: email.value, password: password.value })
    router.push({ path: '/login', query: { novo: 1 } })
  }catch(e){
    error.value = errorMessage(e)
  }finally{
    busy.value = false
  }
}
</script>
