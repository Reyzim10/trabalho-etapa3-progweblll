import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const testDirectory = await mkdtemp(path.join(os.tmpdir(), 'clinic-api-'));
process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DATA_FILE = path.join(testDirectory, 'clinic.json');

const { default: app } = await import('../index.js');

beforeEach(async () => {
  await rm(process.env.DATA_FILE, { force: true });
});

after(async () => {
  await rm(testDirectory, { recursive: true, force: true });
});

async function createUser(email = 'ana@example.com') {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ana Silva', email, password: 'senha-segura-123' })
    .expect(201);
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'senha-segura-123' })
    .expect(200);
  return response.body.token;
}

test('cadastra usuário, autentica e protege rotas contra tokens ausentes ou inválidos', async () => {
  const registration = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ana Silva', email: 'ana@example.com', password: 'senha-segura-123' })
    .expect(201);

  assert.equal(registration.body.user.email, 'ana@example.com');
  assert.equal('passwordHash' in registration.body.user, false);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'ana@example.com', password: 'senha-segura-123' })
    .expect(200);
  assert.equal(login.body.tokenType, 'Bearer');

  await request(app).get('/api/appointments').expect(401);
  await request(app).get('/api/health').expect(401);
  await request(app)
    .get('/api/appointments')
    .set('Authorization', 'Bearer token-invalido')
    .expect(401);
});

test('permite operações CRUD e impede acesso às consultas de outro usuário', async () => {
  const token = await createUser();
  const otherToken = await createUser('outra@example.com');
  const startsAt = new Date(Date.now() + 86_400_000).toISOString();
  const appointmentResponse = await request(app)
    .post('/api/appointments')
    .set('Authorization', `Bearer ${token}`)
    .send({ doctorName: 'Dr. João', startsAt, reason: 'Consulta de rotina' })
    .expect(201);
  const { id } = appointmentResponse.body.appointment;

  await request(app)
    .get('/api/appointments')
    .set('Authorization', `Bearer ${token}`)
    .expect(200)
    .expect((response) => assert.equal(response.body.appointments.length, 1));
  await request(app)
    .get(`/api/appointments/${id}`)
    .set('Authorization', `Bearer ${otherToken}`)
    .expect(404);
  await request(app)
    .put(`/api/appointments/${id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      doctorName: 'Dra. Maria',
      startsAt: new Date(Date.now() + 172_800_000).toISOString(),
      reason: 'Retorno',
    })
    .expect(200);
  await request(app)
    .delete(`/api/appointments/${id}`)
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
});

test('valida dados, impede horários duplicados e rejeita token expirado', async () => {
  const token = await createUser();
  const startsAt = new Date(Date.now() + 86_400_000).toISOString();
  const validAppointment = {
    doctorName: 'Dr. João',
    startsAt,
    reason: 'Consulta de rotina',
  };

  await request(app)
    .post('/api/appointments')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...validAppointment, startsAt: 'ontem' })
    .expect(400);
  await request(app)
    .post('/api/appointments')
    .set('Authorization', `Bearer ${token}`)
    .send(validAppointment)
    .expect(201);
  await request(app)
    .post('/api/appointments')
    .set('Authorization', `Bearer ${token}`)
    .send(validAppointment)
    .expect(409);

  const expiredToken = jwt.sign(
    { sub: 'usuario-teste' },
    process.env.JWT_SECRET,
    { expiresIn: -1 },
  );
  await request(app)
    .get('/api/appointments')
    .set('Authorization', `Bearer ${expiredToken}`)
    .expect(401);
});
