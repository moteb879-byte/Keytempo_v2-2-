export function adaptTrainer(source, rows) {
  // Adapt the uncompressed source before bundling. The HTTP distribution is minified.
  const trainer = source
    // The adapter matches source blocks across lines on Windows and Unix.
    .replace(/\r\n?/g, "\n")
    .replace(
      /const response = await fetch\("library\/"[\s\S]+?const rows = await response.json\(\);/,
      () => "const rows = " + JSON.stringify(rows) + "[lang];",
    )
    .replace(
      /  const pendingSpeed = new Map\(\);[\s\S]+?\n  }\n  \/\/ Keep normal actions/,
      "  const ensureSpeed = ensureLibrary;\n  // Keep normal actions",
    )
    .replace('a.dataset.page + "/"', 'a.dataset.page + "/index.html"')
    .replace('let preferred = "en";', 'let preferred = "ar";');
  if (
    trainer.includes("fetch(") ||
    !trainer.includes("const ensureSpeed = ensureLibrary;") ||
    !trainer.includes('a.dataset.page + "/index.html"') ||
    !trainer.includes(rows.ar[0].id)
  )
    throw Error("Check the offline trainer adapter");
  return trainer;
}
