const createConnection = (overrides = {}) => {
  const query = overrides.query || jest.fn(async () => [[]]);
  const release = overrides.release || jest.fn();
  const beginTransaction = overrides.beginTransaction || jest.fn(async () => {});
  const commit = overrides.commit || jest.fn(async () => {});
  const rollback = overrides.rollback || jest.fn(async () => {});
  return { query, release, beginTransaction, commit, rollback };
};

module.exports = {
  _createConnection: createConnection,
  getConnection: jest.fn(async () => createConnection()),
};
