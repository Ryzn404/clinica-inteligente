<template>
  <div class="card">
    <h2>Entrar</h2>
    <p v-if="$route.query.novo" class="sucesso" role="status">Conta criada. Agora é só entrar.</p>
    <form @submit.prevent="submit">
      <label for="email">E-mail</label>
      <input id="email" v-model="email" type="email" autocomplete="email" required />
      <label for="senha">Senha</label>
      <input id="senha" v-model="password" type="password" autocomplete="current-password" required />
      <button :disabled="busy">{{ busy ? 'Entrando…' : 'Entrar' }}</button>
      <p v-if="error" class="erro" role="alert">{{ error }}</p>
    </form>
    <p>Ainda não tem conta? <router-link to="/register">Cadastre-se</router-link></p>
    <p v-if="dev"><strong>Contas de demonstração:</strong> secretaria@clinic.com e paciente@clinic.com, senha 123456</p>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useAuth } from '../store/auth'
import { useRouter } from 'vue-router'
import { errorMessage } from '../services/api'
const dev = import.meta.env.DEV
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const auth = useAuth()
const router = useRouter()
async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try{
    await auth.login(email.value, password.value)
    router.push('/dashboard')
  }catch(e){
    error.value = errorMessage(e)
  }finally{
    busy.value = false
  }
}
</script>
