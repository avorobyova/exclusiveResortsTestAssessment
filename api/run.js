const newman = require('newman');
const { createMock } = require('./mock');

const server = createMock();
server.listen(43127, '127.0.0.1', () => {
  newman.run(
    {
      collection: require('./collection.json'),
      environment: require('./environment.json'),
      reporters: ['cli'],
      ignoreRedirects: true,
      timeoutRequest: 5000,
    },
    (error, summary) => {
      server.close();
      if (error) console.error(error);
      if (
        error ||
        summary.run.failures.length ||
        summary.run.stats.requests.total !== 10 ||
        summary.run.stats.assertions.total < 40
      )
        process.exitCode = 1;
    },
  );
});
