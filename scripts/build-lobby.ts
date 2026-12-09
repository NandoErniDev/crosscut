const result = await Bun.build({
  entrypoints: ['./src/worker/lobby.ts'],
  outdir: './dist/lobby',
  target: 'browser',
  minify: true,
})
if (!result.success) {
  console.error(result.logs)
  process.exit(1)
}
