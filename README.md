# Clínica Inteligente

Agendamento de consultas com dois perfis: o paciente marca e acompanha as próprias consultas, e a secretaria vê e cancela as de todos. Se o paciente informa o CEP, o sistema busca o endereço e, para os próximos dias, a previsão de chuva no horário marcado.

Projeto de estudo de 2025, revisado em 2026: corrigi falhas de permissão, atualizei as dependências e adicionei testes.

## Tecnologias

- **Frontend:** Vue 3, Vue Router, Pinia e Vite
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT e Zod
- **APIs externas:** ViaCEP e OpenWeather (opcional)

## Como rodar

Precisa de Node.js 22 ou mais novo e de um MongoDB. Com Docker, `docker compose up -d` sobe o banco.

```bash
cd backend
cp .env.example .env     # preencha o JWT_SECRET
npm install
npm run seed             # cria as contas de demonstração
npm run dev              # http://localhost:4000
```

Em outro terminal:

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Contas de demonstração: `secretaria@clinic.com` e `paciente@clinic.com`, senha `123456`.

## Regras

- O cadastro público só cria pacientes. A conta da secretaria vem do seed ou do banco.
- O paciente só marca consulta para si. A secretaria pode marcar para qualquer paciente.
- Não há duas consultas do mesmo paciente com menos de 30 minutos de diferença, nem consulta no passado.
- Se o ViaCEP ou o OpenWeather estiver fora do ar, a consulta é marcada sem o endereço ou a previsão.

## Testes

Os testes da API usam um MongoDB real, em um banco que é apagado no início:

```bash
cd backend
MONGO_URI_TEST=mongodb://localhost:27017/clinica_test npm test
```

## Licença

[MIT](LICENSE)
