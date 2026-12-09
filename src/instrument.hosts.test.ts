describe('where errors are reported from', () => {
  it('reports from the production build on the live site only', async () => {
    const {reportsErrors} = await import('instrument');

    expect(reportsErrors('production', 'thenewboston.net')).toBe(true);
    // A production build checked locally, and the development server, keep their errors to themselves
    expect(reportsErrors('production', '127.0.0.1')).toBe(false);
    expect(reportsErrors('production', 'localhost')).toBe(false);
    expect(reportsErrors('development', 'thenewboston.net')).toBe(false);
  });
});
