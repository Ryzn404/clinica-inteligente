<template>
  <div class="card">
    <h2>Cadastro</h2>
    <form @submit.prevent="submit">
      <input v-model="name" placeholder="Nome completo" required />
      <input v-model="email" type="email" placeholder="E-mail" required />
      <input v-model="password" type="password" minlength="6" placeholder="Senha (mín. 6)" required />
      <button>Criar conta</button>
    </form>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import api from '../services/api'
import { useRouter } from 'vue-router'
const router = useRouter()
const name = ref('')
const email = ref('')
const password = ref('')
async function submit(){
  try{
    await api.post('/auth/register', { name: name.value, email: email.value, password: password.value })
    alert('Conta criada! Faça login.')
    router.push('/login')
  }catch(e){
    alert(e.response?.data?.error || e.message)
  }
}
</script>
