# API de agendamento de consultas

API RESTful em Node.js e Express para cadastro/autenticação de usuários e gerenciamento de consultas. As senhas são armazenadas com hash bcrypt; as rotas de consulta exigem JWT no cabeçalho `Authorization`.

## Requisitos

- Node.js 20 ou superior
- npm

## Instalação e execução

```bash
npm install
```

Copie `.env.example` para `.env` e configure pelo menos uma chave secreta aleatória com 32 ou mais caracteres:

```env
PORT=3000
JWT_SECRET=coloque-aqui-uma-chave-aleatoria-com-pelo-menos-32-caracteres
JWT_EXPIRES_IN=1h
DATA_FILE=./data/clinic.json
```

O arquivo `.env` e os dados locais não são versionados. O diretório e o arquivo JSON de dados são criados automaticamente quando necessário.

Inicie o servidor:

```bash
npm start
```

Para desenvolvimento com reinicialização automática:

```bash
npm run dev
```

A API fica disponível em `http://localhost:3000`. Verifique o serviço em `GET /api/health`.

## Rotas

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Público | Cadastra usuário (`name`, `email`, `password`) |
| POST | `/api/auth/login` | Público | Autentica e devolve JWT |
| GET | `/api/appointments` | JWT | Lista as consultas do usuário autenticado |
| POST | `/api/appointments` | JWT | Agenda uma consulta |
| GET | `/api/appointments/:id` | JWT | Consulta um agendamento do usuário |
| PUT | `/api/appointments/:id` | JWT | Atualiza os dados do agendamento |
| DELETE | `/api/appointments/:id` | JWT | Cancela o agendamento |
| GET | `/api/health` | JWT | Verifica a disponibilidade da API |

O corpo de criação/atualização da consulta deve incluir `doctorName`, `startsAt` e `reason`. `startsAt` precisa ser uma data futura ISO 8601 com fuso horário, por exemplo `2030-05-10T14:30:00-03:00`. Não é permitido reservar o mesmo horário para o mesmo profissional mais de uma vez.

Após o login, envie o token nas rotas protegidas (incluindo `/api/health`):

```http
Authorization: Bearer <token>
```

As consultas pertencem ao usuário autenticado e não podem ser lidas ou alteradas por outra conta. Respostas de erro usam JSON no formato `{ "error": "..." }`; erros de validação podem incluir `details`. A API utiliza `400` para dados inválidos, `401` para autenticação inválida/ausente, `404` para rotas ou consultas não encontradas, `409` para conflito, `201` para criação, `200` para sucesso e `500` para erros internos.

## Coleção Postman

Importe [`postman/clinic-api.postman_collection.json`](postman/clinic-api.postman_collection.json) no Postman. A coleção inclui exemplos de todas as rotas, guarda automaticamente o JWT após o login e o ID após a criação da consulta. Defina `baseUrl` como `http://localhost:3000`; rode primeiro **Cadastrar usuário** e **Login**.

## Testes

```bash
npm test
```

Os testes de integração usam um arquivo temporário e cobrem autenticação, expiração/invalidez de token, validação, isolamento de dados por usuário e operações CRUD.

## Organização

- `routes/`: definição dos endpoints
- `controllers/`: validação de entrada e respostas HTTP
- `middlewares/`: autenticação e tratamento centralizado de erros
- `models/`: acesso e persistência dos dados
- `index.js`: configuração da aplicação Express e ponto de entrada do servidor
