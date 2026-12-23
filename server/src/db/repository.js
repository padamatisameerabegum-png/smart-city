import { v4 as uuidv4 } from 'uuid';
import { getDbMode, getLocalStore, saveLocalStore } from './connect.js';
import {
  UserModel,
  ComplaintModel,
  NotificationModel,
  ApprovalActionModel,
  PasswordResetModel,
} from './models.js';

function clone(obj) {
  return obj ? JSON.parse(JSON.stringify(obj)) : obj;
}

function matchesFilter(doc, filter = {}) {
  return Object.entries(filter).every(([key, expected]) => {
    if (expected === undefined) return true;
    const actual = doc[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
      if ('$in' in expected) return expected.$in.includes(actual);
      if ('$ne' in expected) return actual !== expected.$ne;
      if ('$gt' in expected) return new Date(actual) > new Date(expected.$gt);
    }
    return actual === expected;
  });
}

function sortDocs(docs, sortField = 'createdAt', dir = -1) {
  return [...docs].sort((a, b) => {
    const va = a[sortField] ? new Date(a[sortField]).getTime() : 0;
    const vb = b[sortField] ? new Date(b[sortField]).getTime() : 0;
    return (va - vb) * dir;
  });
}

function createRepo(collectionKey, Model) {
  return {
    async findAll(filter = {}, { sortBy = 'createdAt', sortDir = -1 } = {}) {
      if (getDbMode() === 'mongo') {
        const docs = await Model.find(filter).sort({ [sortBy]: sortDir }).lean();
        return docs;
      }
      const list = getLocalStore()[collectionKey].filter((d) => matchesFilter(d, filter));
      return clone(sortDocs(list, sortBy, sortDir));
    },

    async findOne(filter = {}) {
      if (getDbMode() === 'mongo') {
        return Model.findOne(filter).lean();
      }
      const found = getLocalStore()[collectionKey].find((d) => matchesFilter(d, filter));
      return clone(found || null);
    },

    async findById(id) {
      return this.findOne({ id });
    },

    async count(filter = {}) {
      if (getDbMode() === 'mongo') {
        return Model.countDocuments(filter);
      }
      return getLocalStore()[collectionKey].filter((d) => matchesFilter(d, filter)).length;
    },

    async create(data) {
      const now = new Date().toISOString();
      const doc = {
        id: data.id || uuidv4(),
        ...data,
        createdAt: data.createdAt || now,
        updatedAt: data.updatedAt || now,
      };
      if (getDbMode() === 'mongo') {
        const created = await Model.create(doc);
        return created.toObject();
      }
      getLocalStore()[collectionKey].push(clone(doc));
      saveLocalStore();
      return clone(doc);
    },

    async updateById(id, patch) {
      const now = new Date().toISOString();
      if (getDbMode() === 'mongo') {
        return Model.findOneAndUpdate(
          { id },
          { $set: { ...patch, updatedAt: now } },
          { new: true }
        ).lean();
      }
      const list = getLocalStore()[collectionKey];
      const idx = list.findIndex((d) => d.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...clone(patch), updatedAt: now };
      saveLocalStore();
      return clone(list[idx]);
    },

    async updateMany(filter, patch) {
      const now = new Date().toISOString();
      if (getDbMode() === 'mongo') {
        const res = await Model.updateMany(filter, { $set: { ...patch, updatedAt: now } });
        return res.modifiedCount;
      }
      const list = getLocalStore()[collectionKey];
      let count = 0;
      for (let i = 0; i < list.length; i++) {
        if (matchesFilter(list[i], filter)) {
          list[i] = { ...list[i], ...clone(patch), updatedAt: now };
          count++;
        }
      }
      if (count > 0) saveLocalStore();
      return count;
    },

    async deleteById(id) {
      if (getDbMode() === 'mongo') {
        const res = await Model.findOneAndDelete({ id }).lean();
        return Boolean(res);
      }
      const list = getLocalStore()[collectionKey];
      const idx = list.findIndex((d) => d.id === id);
      if (idx === -1) return false;
      list.splice(idx, 1);
      saveLocalStore();
      return true;
    },
  };
}

export const usersRepo = createRepo('users', UserModel);
export const complaintsRepo = createRepo('complaints', ComplaintModel);
export const notificationsRepo = createRepo('notifications', NotificationModel);
export const approvalsRepo = createRepo('approvalActions', ApprovalActionModel);
export const passwordResetsRepo = createRepo('passwordResets', PasswordResetModel);
