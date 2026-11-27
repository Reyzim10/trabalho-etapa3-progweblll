import { jsonDatabase } from './jsonDatabase.js';

export const appointmentModel = {
  findAllByUser(userId) {
    return jsonDatabase.read((database) =>
      database.appointments.filter((appointment) => appointment.userId === userId),
    );
  },

  findByIdForUser(id, userId) {
    return jsonDatabase.read((database) =>
      database.appointments.find(
        (appointment) => appointment.id === id && appointment.userId === userId,
      ) ?? null,
    );
  },

  create(appointment) {
    return jsonDatabase.update((database) => {
      const isBooked = database.appointments.some(
        (existing) =>
          existing.doctorName.toLowerCase() === appointment.doctorName.toLowerCase()
          && existing.startsAt === appointment.startsAt,
      );

      if (isBooked) {
        return null;
      }

      database.appointments.push(appointment);
      return appointment;
    });
  },

  update(id, userId, changes) {
    return jsonDatabase.update((database) => {
      const appointment = database.appointments.find(
        (item) => item.id === id && item.userId === userId,
      );

      if (!appointment) {
        return { kind: 'not-found' };
      }

      const isBooked = database.appointments.some(
        (existing) =>
          existing.id !== id
          && existing.doctorName.toLowerCase() === changes.doctorName.toLowerCase()
          && existing.startsAt === changes.startsAt,
      );

      if (isBooked) {
        return { kind: 'conflict' };
      }

      Object.assign(appointment, changes, { updatedAt: new Date().toISOString() });
      return { kind: 'updated', appointment };
    });
  },

  delete(id, userId) {
    return jsonDatabase.update((database) => {
      const index = database.appointments.findIndex(
        (item) => item.id === id && item.userId === userId,
      );

      if (index === -1) {
        return false;
      }

      database.appointments.splice(index, 1);
      return true;
    });
  },
};
