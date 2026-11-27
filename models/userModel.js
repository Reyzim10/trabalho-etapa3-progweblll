import { jsonDatabase } from './jsonDatabase.js';

export const userModel = {
  findByEmail(email) {
    return jsonDatabase.read((database) =>
      database.users.find((user) => user.email === email) ?? null,
    );
  },

  create(user) {
    return jsonDatabase.update((database) => {
      if (database.users.some((existing) => existing.email === user.email)) {
        return null;
      }

      database.users.push(user);
      return user;
    });
  },
};
