import { randomUUID } from "crypto";

const jobs = new Map();

export const createJob = (total) => {
  const id = randomUUID();
  jobs.set(id, { id, status: "pending", total, completed: 0, filePath: null, error: null });
  return id;
};

export const updateJob = (id, updates) => {
  const job = jobs.get(id);
  if (!job) return null;
  Object.assign(job, updates);
  jobs.set(id, job);
  return job;
};

export const getJob = (id) => jobs.get(id) || null;