import { randomUUID } from 'node:crypto';
import { appointmentModel } from '../models/appointmentModel.js';
import { HttpError } from './httpError.js';

function validateAppointment(body) {
  const errors = [];
  const doctorName = typeof body.doctorName === 'string' ? body.doctorName.trim() : '';
  const startsAt = typeof body.startsAt === 'string' ? body.startsAt : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(startsAt);
  const timestamp = Date.parse(startsAt);

  if (doctorName.length < 2 || doctorName.length > 100) {
    errors.push('doctorName deve conter entre 2 e 100 caracteres.');
  }
  if (!hasTimezone || Number.isNaN(timestamp) || timestamp <= Date.now()) {
    errors.push('startsAt deve ser uma data futura válida em formato ISO 8601 com fuso horário.');
  }
  if (reason.length < 3 || reason.length > 500) {
    errors.push('reason deve conter entre 3 e 500 caracteres.');
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Dados da consulta inválidos.', errors);
  }

  return {
    doctorName,
    startsAt: new Date(timestamp).toISOString(),
    reason,
  };
}

function getId(req) {
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  if (!id) {
    throw new HttpError(400, 'Identificador da consulta inválido.');
  }
  return id;
}

export async function listAppointments(req, res) {
  const appointments = await appointmentModel.findAllByUser(req.auth.userId);
  res.status(200).json({ appointments });
}

export async function getAppointment(req, res) {
  const appointment = await appointmentModel.findByIdForUser(
    getId(req),
    req.auth.userId,
  );

  if (!appointment) {
    throw new HttpError(404, 'Consulta não encontrada.');
  }

  res.status(200).json({ appointment });
}

export async function createAppointment(req, res) {
  const fields = validateAppointment(req.body ?? {});
  const appointment = await appointmentModel.create({
    id: randomUUID(),
    userId: req.auth.userId,
    ...fields,
    createdAt: new Date().toISOString(),
  });

  if (!appointment) {
    throw new HttpError(409, 'O horário solicitado já está ocupado para este profissional.');
  }

  res.status(201).json({ message: 'Consulta agendada com sucesso.', appointment });
}

export async function updateAppointment(req, res) {
  const result = await appointmentModel.update(
    getId(req),
    req.auth.userId,
    validateAppointment(req.body ?? {}),
  );

  if (result.kind === 'not-found') {
    throw new HttpError(404, 'Consulta não encontrada.');
  }
  if (result.kind === 'conflict') {
    throw new HttpError(409, 'O horário solicitado já está ocupado para este profissional.');
  }

  res.status(200).json({
    message: 'Consulta atualizada com sucesso.',
    appointment: result.appointment,
  });
}

export async function deleteAppointment(req, res) {
  const deleted = await appointmentModel.delete(getId(req), req.auth.userId);

  if (!deleted) {
    throw new HttpError(404, 'Consulta não encontrada.');
  }

  res.status(200).json({ message: 'Consulta cancelada com sucesso.' });
}
